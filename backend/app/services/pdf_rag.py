"""PDF extraction, math-aware spatial reconstruction, chunking, and Upstash Vector sync."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
from pathlib import Path
import re
from typing import Any

try:
    import fitz  # PyMuPDF
except ImportError:  # pragma: no cover - only required for local PDF ingestion
    fitz = None  # type: ignore[assignment]
from upstash_vector import Vector

NARAYANA_NAMESPACE = "narayana_mlm"

_FOOTER_RE = re.compile(
    r"^(NARAYANA SCHOOLS\b.*|Minimum Learning Material\s*[·•].*|Page\s+\d+(\s+of\s+\d+)?)$",
    re.IGNORECASE,
)
_SECTION_RE = re.compile(
    r"^("
    r"Chapter\s+\d+\s*:.*|"
    r"[A-Z]\d+\.\s+.*|"
    r"\d+\.\s+[A-Z][^.!]{2,70}|"
    r"(Theorem|Lemma|Corollary|Proof|Result|Rule|Formula|Summary|Key concepts|Standard results)\b[:.]?.*"
    r")$"
)


@dataclass(frozen=True)
class PdfChunk:
    """Single semantic chunk extracted from a study PDF."""

    vector_id: str
    subject: str
    booklet: str
    file_name: str
    page_start: int
    page_end: int
    section: str
    text: str

    def to_embedding_text(self) -> str:
        page_label = (
            f"p.{self.page_start}"
            if self.page_start == self.page_end
            else f"pp.{self.page_start}-{self.page_end}"
        )
        header_parts = [
            f"Subject: {self.subject}",
            f"Source: {self.booklet} ({page_label})",
        ]
        if self.section:
            header_parts.append(f"Section: {self.section}")
        return " | ".join(header_parts) + "\n\n" + self.text


def infer_subject_and_booklet(file_name: str) -> tuple[str, str]:
    """Infer standardized subject and concise booklet name from the PDF filename."""
    lower = file_name.lower()
    if "chemistry" in lower:
        subject = "Chemistry"
    elif "mathematics" in lower or "maths" in lower:
        subject = "Mathematics"
    elif "physics" in lower:
        subject = "Physics"
    else:
        subject = "General"

    stem = Path(file_name).stem
    booklet = re.sub(rf"^Narayana\s+{subject}\s+MLM\s*[-–—]*\s*", "", stem, flags=re.IGNORECASE).strip()
    return subject, booklet or stem


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "_", value.lower()).strip("_")
    return slug[:64] or "doc"


def _collapse_stacked_fractions(
    row_spans: list[dict[str, Any]],
    row_rules: list[tuple[float, float, float]],
) -> list[dict[str, Any]]:
    """Combine vertically stacked numerator/denominator spans straddling a fraction bar."""
    if not row_rules:
        return sorted(row_spans, key=lambda z: z["x0"])

    used: set[int] = set()
    merged: list[dict[str, Any]] = []
    ordered = sorted(row_spans, key=lambda z: (z["x0"], z["cy"]))

    for idx, top in enumerate(ordered):
        if idx in used:
            continue
        match_pair: tuple[int, dict[str, Any]] | None = None
        for jdx, bottom in enumerate(ordered):
            if jdx == idx or jdx in used:
                continue
            overlap = min(top["x1"], bottom["x1"]) - max(top["x0"], bottom["x0"])
            min_width = max(1.0, min(top["x1"] - top["x0"], bottom["x1"] - bottom["x0"]))
            if overlap / min_width < 0.28 or bottom["cy"] - top["cy"] < 4.0:
                continue
            span_x0 = min(top["x0"], bottom["x0"]) - 4.0
            span_x1 = max(top["x1"], bottom["x1"]) + 4.0
            if any(
                rx0 >= span_x0 and rx1 <= span_x1 and (top["cy"] - 3.5 <= ry0 <= bottom["cy"] + 3.5)
                for rx0, ry0, rx1 in row_rules
            ):
                match_pair = (jdx, bottom)
                break

        if match_pair is not None:
            jdx, bottom = match_pair
            used.add(idx)
            used.add(jdx)
            num_txt = top["txt"].strip()
            den_txt = bottom["txt"].strip()
            frac_txt = f"({num_txt}/{den_txt})" if (len(num_txt) > 1 or len(den_txt) > 1) else f"{num_txt}/{den_txt}"
            merged.append(
                {
                    "x0": min(top["x0"], bottom["x0"]),
                    "x1": max(top["x1"], bottom["x1"]),
                    "cy": (top["cy"] + bottom["cy"]) / 2.0,
                    "sz": top["sz"],
                    "txt": frac_txt,
                }
            )
        else:
            used.add(idx)
            merged.append(top)

    merged.sort(key=lambda z: z["x0"])
    return merged


def extract_clean_page_text(page: fitz.Page) -> str:
    """Reconstruct visual reading-order text while filtering invisible KaTeX struts."""
    page_dict = page.get_text("dict", flags=0)
    h_rules: list[tuple[float, float, float, float]] = []
    for dr in page.get_drawings():
        rect = dr.get("rect")
        if rect and 4.0 <= rect.width <= 140.0 and rect.height <= 2.2:
            h_rules.append((rect.x0, rect.y0, rect.x1, rect.y1))

    spans: list[dict[str, Any]] = []
    for block in page_dict.get("blocks", []):
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            for span in line.get("spans", []):
                # KaTeX HTML PDFs emit hidden zero-alpha 'X' pstrut spans and 0.75pt ZWSP markers.
                if span.get("alpha", 255) <= 0 or span.get("size", 0.0) <= 2.0:
                    continue
                txt = span.get("text", "").replace("\u200b", "").replace("\xa0", " ")
                if not txt.strip():
                    continue
                x0, y0, x1, y1 = span["bbox"]
                spans.append(
                    {
                        "x0": float(x0),
                        "x1": float(x1),
                        "cy": (float(y0) + float(y1)) / 2.0,
                        "sz": float(span.get("size", 10.0)),
                        "txt": txt,
                    }
                )

    if not spans:
        return ""

    spans.sort(key=lambda s: (s["cy"], s["x0"]))
    rows: list[list[dict[str, Any]]] = []
    cur_row = [spans[0]]
    anchor_cy = spans[0]["cy"]
    anchor_cnt = 1 if spans[0]["sz"] >= 9.0 else 0

    for span in spans[1:]:
        row_tol = 9.0 if span["sz"] < 9.5 else 6.8
        if abs(span["cy"] - anchor_cy) <= row_tol:
            cur_row.append(span)
            if span["sz"] >= 9.0:
                anchor_cy = (
                    (anchor_cy * anchor_cnt + span["cy"]) / (anchor_cnt + 1)
                    if anchor_cnt
                    else span["cy"]
                )
                anchor_cnt += 1
        else:
            rows.append(cur_row)
            cur_row = [span]
            anchor_cy = span["cy"]
            anchor_cnt = 1 if span["sz"] >= 9.0 else 0
    if cur_row:
        rows.append(cur_row)

    out_lines: list[str] = []
    for row in rows:
        row_min_y = min(s["cy"] for s in row) - 5.0
        row_max_y = max(s["cy"] for s in row) + 5.0
        row_rules = [
            (rx0, ry0, rx1)
            for rx0, ry0, rx1, _ in h_rules
            if row_min_y <= ry0 <= row_max_y
        ]
        merged = _collapse_stacked_fractions(row, row_rules)
        parts: list[str] = []
        prev_x1: float | None = None
        for span in merged:
            txt = span["txt"]
            if prev_x1 is not None:
                gap = span["x0"] - prev_x1
                if gap > 18.0:
                    parts.append(" | " if not (parts[-1].endswith(" ") or txt.startswith(" ")) else "| ")
                elif (
                    gap > 1.5
                    and not parts[-1].endswith((" ", "("))
                    and not txt.startswith((" ", ")", ",", ".", ":", ";"))
                ):
                    parts.append(" ")
            parts.append(txt)
            prev_x1 = max(prev_x1 or 0.0, span["x1"])

        line_str = re.sub(r"[ \t]{2,}", " ", "".join(parts)).strip()
        if line_str and not _FOOTER_RE.match(line_str):
            out_lines.append(line_str)

    return "\n".join(out_lines)


def _split_long_block(text: str, max_chars: int) -> list[str]:
    if len(text) <= max_chars:
        return [text]
    sentences = re.split(r"(?<=[.!?])\s+|\n", text)
    parts: list[str] = []
    buf = ""
    for sent in sentences:
        sent = sent.strip()
        if not sent:
            continue
        if len(sent) > max_chars:
            if buf:
                parts.append(buf)
                buf = ""
            for start in range(0, len(sent), max_chars):
                parts.append(sent[start : start + max_chars])
            continue
        candidate = f"{buf} {sent}".strip() if buf else sent
        if len(candidate) <= max_chars:
            buf = candidate
        else:
            parts.append(buf)
            buf = sent
    if buf:
        parts.append(buf)
    return parts


def chunk_pdf_file(
    pdf_path: Path,
    max_chars: int = 1350,
    min_chars: int = 40,
    overlap_lines: int = 2,
) -> list[PdfChunk]:
    """Extract and section-aware chunk one PDF into embedding-ready PdfChunk items."""
    subject, booklet = infer_subject_and_booklet(pdf_path.name)
    file_slug = _slugify(pdf_path.stem)

    if fitz is None:
        raise RuntimeError("PyMuPDF (pymupdf) is required for local PDF chunk extraction.")

    doc = fitz.open(pdf_path)
    segments: list[tuple[int, str, bool]] = []  # (page_num, line_text, is_heading)
    try:
        for page_idx in range(len(doc)):
            page_text = extract_clean_page_text(doc[page_idx])
            if len(page_text.strip()) < 40:
                continue
            for raw_line in page_text.splitlines():
                line = raw_line.strip()
                if not line:
                    continue
                is_heading = bool(_SECTION_RE.match(line)) and len(line) <= 95
                segments.append((page_idx + 1, line, is_heading))
    finally:
        doc.close()

    if not segments:
        return []

    chunks: list[PdfChunk] = []
    cur_lines: list[tuple[int, str]] = []
    cur_len = 0
    active_section = ""

    def flush_chunk(chunk_idx: int) -> None:
        if not cur_lines:
            return
        body = "\n".join(line for _, line in cur_lines).strip()
        if len(body) < min_chars:
            return
        page_start = cur_lines[0][0]
        page_end = cur_lines[-1][0]
        chunks.append(
            PdfChunk(
                vector_id=f"{file_slug}__p{page_start:03d}_c{chunk_idx:03d}",
                subject=subject,
                booklet=booklet,
                file_name=pdf_path.name,
                page_start=page_start,
                page_end=page_end,
                section=active_section,
                text=body,
            )
        )

    for page_num, line, is_heading in segments:
        expanded = [line] if len(line) <= max_chars else _split_long_block(line, max_chars)
        for piece in expanded:
            piece_len = len(piece) + 1
            should_split = cur_lines and (
                cur_len + piece_len > max_chars
                or (is_heading and cur_len >= max_chars * 0.55)
            )
            if should_split:
                flush_chunk(len(chunks))
                carry = cur_lines[-overlap_lines:] if (overlap_lines > 0 and not is_heading) else []
                cur_lines = list(carry)
                cur_len = sum(len(t) + 1 for _, t in cur_lines)

            if is_heading:
                active_section = line
            cur_lines.append((page_num, piece))
            cur_len += piece_len

    flush_chunk(len(chunks))
    return chunks


def collect_folder_chunks(folder: Path, max_chars: int = 1350) -> tuple[list[PdfChunk], list[dict[str, Any]]]:
    """Parse and chunk all PDF files in `folder`, returning chunks plus per-file stats."""
    if not folder.exists() or not folder.is_dir():
        raise FileNotFoundError(f"PDF folder not found: {folder}")

    pdf_files = sorted(folder.glob("*.pdf"), key=lambda p: p.name.lower())
    all_chunks: list[PdfChunk] = []
    stats: list[dict[str, Any]] = []

    for pdf_path in pdf_files:
        file_chunks = chunk_pdf_file(pdf_path, max_chars=max_chars)
        subject, booklet = infer_subject_and_booklet(pdf_path.name)
        all_chunks.extend(file_chunks)
        stats.append(
            {
                "file_name": pdf_path.name,
                "subject": subject,
                "booklet": booklet,
                "chunk_count": len(file_chunks),
            }
        )

    return all_chunks, stats


async def sync_pdf_folder_to_upstash(
    folder: Path,
    namespace: str = NARAYANA_NAMESPACE,
    batch_size: int = 60,
    max_chars: int = 1350,
    dry_run: bool = False,
) -> dict[str, Any]:
    """Chunk all PDFs in `folder` and upsert into Upstash Vector inside `namespace`."""
    chunks, file_stats = await asyncio.to_thread(collect_folder_chunks, folder, max_chars)

    if dry_run:
        return {
            "dry_run": True,
            "namespace": namespace,
            "pdf_count": len(file_stats),
            "chunk_count": len(chunks),
            "files": file_stats,
        }

    from app.services.ai_rag import _get_vector_index

    index = _get_vector_index()
    total_upserted = 0

    for start in range(0, len(chunks), batch_size):
        batch = chunks[start : start + batch_size]
        vectors = [
            Vector(
                id=chunk.vector_id,
                data=chunk.to_embedding_text(),
                metadata={
                    "source_type": "narayana_mlm",
                    "subject": chunk.subject,
                    "booklet": chunk.booklet,
                    "file_name": chunk.file_name,
                    "page_start": chunk.page_start,
                    "page_end": chunk.page_end,
                    "section": chunk.section,
                },
            )
            for chunk in batch
        ]
        await asyncio.to_thread(index.upsert, vectors=vectors, namespace=namespace)
        total_upserted += len(vectors)

    info = await asyncio.to_thread(index.info)
    ns_info = (getattr(info, "namespaces", None) or {}).get(namespace)
    return {
        "dry_run": False,
        "namespace": namespace,
        "pdf_count": len(file_stats),
        "indexed_count": total_upserted,
        "namespace_vector_count": int(getattr(ns_info, "vector_count", total_upserted) or total_upserted),
        "total_vector_count": int(getattr(info, "vector_count", total_upserted) or total_upserted),
        "files": file_stats,
    }
