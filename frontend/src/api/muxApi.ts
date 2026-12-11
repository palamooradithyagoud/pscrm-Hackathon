export interface MuxLessonItem {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  durationLabel: string;
  playbackId: string;
}

export interface MuxConfigResponse {
  envKey: string;
  videoApiConfigured: boolean;
  defaultPlaybackId: string;
  lessons: MuxLessonItem[];
}

export interface MuxAssetSummary {
  id: string;
  status: string;
  duration?: number;
  aspect_ratio?: string;
  created_at?: string;
  passthrough?: string;
  playback_id: string | null;
}

export interface MuxAssetsResponse {
  configured: boolean;
  envKey: string;
  items: MuxAssetSummary[];
  message?: string;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      typeof (data as { detail?: unknown })?.detail === 'string'
        ? (data as { detail: string }).detail
        : `Request failed (${res.status})`;
    throw new Error(detail);
  }
  return data as T;
}

export async function fetchMuxConfig(): Promise<MuxConfigResponse> {
  const res = await fetch('/api/mux/config');
  return parseJsonOrThrow<MuxConfigResponse>(res);
}

export async function fetchMuxAssets(): Promise<MuxAssetsResponse> {
  const res = await fetch('/api/mux/assets');
  return parseJsonOrThrow<MuxAssetsResponse>(res);
}

export async function createMuxDirectUpload(title?: string): Promise<{
  id: string;
  url: string;
  status: string;
}> {
  const res = await fetch('/api/mux/uploads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cors_origin: window.location.origin,
      title,
    }),
  });
  const payload = await parseJsonOrThrow<{
    data: { id: string; url: string; status: string };
  }>(res);
  return payload.data;
}

export async function getMuxUploadStatus(uploadId: string): Promise<{
  id: string;
  status: string;
  asset_id?: string;
}> {
  const res = await fetch(`/api/mux/uploads/${encodeURIComponent(uploadId)}`);
  const payload = await parseJsonOrThrow<{
    data: { id: string; status: string; asset_id?: string };
  }>(res);
  return payload.data;
}

export async function createMuxAssetFromUrl(
  url: string,
  title?: string,
): Promise<MuxAssetSummary> {
  const res = await fetch('/api/mux/assets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, title }),
  });
  const payload = await parseJsonOrThrow<{ data: MuxAssetSummary }>(res);
  return payload.data;
}
