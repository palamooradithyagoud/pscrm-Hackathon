"""Curated visual media registry and validated parametric renderer specs for Rankiee Mentor."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal

from pydantic import BaseModel, Field


@dataclass(frozen=True)
class CuratedMediaAsset:
    asset_id: str
    subject: str
    visual_kind: Literal["diagram", "animation", "comparison"]
    asset_url: str
    static_asset_url: str
    alt_text: str
    default_caption: str
    description: str


CURATED_MEDIA_REGISTRY: dict[str, CuratedMediaAsset] = {
    "projectile_trajectory_diagram": CuratedMediaAsset(
        asset_id="projectile_trajectory_diagram",
        subject="Physics",
        visual_kind="diagram",
        asset_url="/mentor-media/projectile_trajectory.png",
        static_asset_url="/mentor-media/projectile_trajectory.png",
        alt_text="Labeled parabolic projectile trajectory showing launch velocity u at angle theta, horizontal range R, and maximum height H_max where v_y = 0.",
        default_caption="Look at how u splits into horizontal u cos(theta) and vertical u sin(theta), with v_y = 0 at the peak H_max.",
        description="Static labeled trajectory diagram showing launch vector u, components u_x and u_y, maximum height H_max, and horizontal range R.",
    ),
    "projectile_motion_gif": CuratedMediaAsset(
        asset_id="projectile_motion_gif",
        subject="Physics",
        visual_kind="animation",
        asset_url="/mentor-media/projectile_motion.gif",
        static_asset_url="/mentor-media/projectile_motion_static.png",
        alt_text="Animated projectile moving along a parabola while horizontal shadow moves at constant speed and vertical shadow accelerates under gravity.",
        default_caption="Notice the bottom x-dot moves at constant spacing while the side y-dot slows down rising and speeds up falling.",
        description="Animated GIF demonstrating simultaneous constant horizontal velocity and gravity-accelerated vertical motion.",
    ),
    "dimensional_comparison_diagram": CuratedMediaAsset(
        asset_id="dimensional_comparison_diagram",
        subject="Physics",
        visual_kind="comparison",
        asset_url="/mentor-media/dimensional_comparison.png",
        static_asset_url="/mentor-media/dimensional_comparison.png",
        alt_text="Comparison diagram of fundamental dimensions [M], [L], [T], derived dimensional formulas, and LHS = RHS dimensional homogeneity verification.",
        default_caption="Compare how base dimensions [M], [L], [T] combine into derived quantities and verify LHS equals RHS dimensionally.",
        description="Static comparison chart of fundamental dimensions, derived quantities, and dimensional homogeneity checks.",
    ),
    "free_body_incline_diagram": CuratedMediaAsset(
        asset_id="free_body_incline_diagram",
        subject="Physics",
        visual_kind="diagram",
        asset_url="/mentor-media/free_body_incline.png",
        static_asset_url="/mentor-media/free_body_incline.png",
        alt_text="Free-body diagram on an inclined plane of angle theta showing Normal reaction N, mg cos(theta), mg sin(theta), and friction f.",
        default_caption="Track how gravity mg resolves into mg sin(theta) along the slope and mg cos(theta) balancing Normal N.",
        description="Labeled free-body diagram of a block on an inclined plane.",
    ),
    "orbital_shapes_diagram": CuratedMediaAsset(
        asset_id="orbital_shapes_diagram",
        subject="Chemistry",
        visual_kind="diagram",
        asset_url="/mentor-media/orbital_shapes.png",
        static_asset_url="/mentor-media/orbital_shapes.png",
        alt_text="Labeled orbital shapes comparing spherical s, dumbbell p_x/p_y/p_z, and cloverleaf d orbitals with nodal planes.",
        default_caption="Notice the spherical symmetry of s, single nodal plane in each p orbital, and two nodal planes in d orbitals.",
        description="Static comparison diagram of s, p, and d atomic orbital shapes and phases.",
    ),
    "shm_phasor_gif": CuratedMediaAsset(
        asset_id="shm_phasor_gif",
        subject="Physics",
        visual_kind="animation",
        asset_url="/mentor-media/shm_phasor.gif",
        static_asset_url="/mentor-media/shm_phasor_static.png",
        alt_text="Animated rotating phasor vector on a reference circle projecting onto sinusoidal SHM displacement x(t).",
        default_caption="Watch the rotating phasor tip project vertically to trace the sine curve of SHM.",
        description="Animated GIF connecting uniform circular motion to simple harmonic oscillation.",
    ),
    "galvanic_cell_diagram": CuratedMediaAsset(
        asset_id="galvanic_cell_diagram",
        subject="Chemistry",
        visual_kind="diagram",
        asset_url="/mentor-media/galvanic_cell.png",
        static_asset_url="/mentor-media/galvanic_cell.png",
        alt_text="Labeled Zn-Cu galvanic cell diagram showing oxidation at anode, reduction at cathode, salt bridge, and electron flow.",
        default_caption="Follow electron flow from the Zn anode (-) to Cu cathode (+) while salt bridge ions maintain neutrality.",
        description="Labeled galvanic / Daniell electrochemical cell schematic.",
    ),
    "photoelectric_setup_diagram": CuratedMediaAsset(
        asset_id="photoelectric_setup_diagram",
        subject="Physics",
        visual_kind="diagram",
        asset_url="/mentor-media/photoelectric_setup.png",
        static_asset_url="/mentor-media/photoelectric_setup.png",
        alt_text="Photoelectric vacuum tube diagram and linear K_max vs frequency graph showing threshold frequency nu_0 and slope h.",
        default_caption="Look at the linear K_max vs frequency plot: its x-intercept is threshold frequency nu_0 and slope equals Planck's constant h.",
        description="Labeled photoelectric experiment setup and kinetic energy vs frequency graph.",
    ),
    "function_calculus_gif": CuratedMediaAsset(
        asset_id="function_calculus_gif",
        subject="Mathematics",
        visual_kind="animation",
        asset_url="/mentor-media/function_calculus.gif",
        static_asset_url="/mentor-media/function_calculus_static.png",
        alt_text="Animated curve showing moving tangent slope and shaded definite integral area changing across x.",
        default_caption="Watch how the tangent slope changes sign at local extrema while the shaded integral accumulates area.",
        description="Animated GIF showing derivative tangent slope and integral area accumulation along a curve.",
    ),
    "wave_superposition_gif": CuratedMediaAsset(
        asset_id="wave_superposition_gif",
        subject="Physics",
        visual_kind="animation",
        asset_url="/mentor-media/wave_superposition.gif",
        static_asset_url="/mentor-media/wave_superposition_static.png",
        alt_text="Animated standing wave showing fixed nodes and oscillating antinodes from opposing waves.",
        default_caption="Observe how nodes remain stationary with zero amplitude while antinodes oscillate maximally.",
        description="Animated GIF illustrating wave superposition / standing wave nodes and antinodes.",
    ),
}


class ProjectileRendererParams(BaseModel):
    angle_deg: float = Field(default=45.0, ge=5.0, le=85.0)
    speed_mps: float = Field(default=28.0, ge=5.0, le=80.0)
    gravity: float = Field(default=9.8, ge=1.0, le=25.0)


class DimensionalComparisonRow(BaseModel):
    quantity: str = Field(..., min_length=1, max_length=60)
    formula: str = Field(default="", max_length=60)
    dimension: str = Field(..., min_length=1, max_length=60)


class DimensionalComparisonParams(BaseModel):
    left_title: str = Field(default="Quantity / Expression", min_length=1, max_length=50)
    right_title: str = Field(default="Dimensional Formula", min_length=1, max_length=50)
    rows: list[DimensionalComparisonRow] = Field(default_factory=list, max_length=8)
    equation_check: str = Field(default="[v^2] = [u^2 + 2as] => [L^2 T^-2]", max_length=120)


class OrbitalRendererParams(BaseModel):
    orbitals: list[Literal["s", "px", "py", "pz", "dxy", "dx2-y2", "dz2"]] = Field(
        default_factory=lambda: ["s", "px", "dxy"],
        min_length=1,
        max_length=5,
    )
    highlight: str = Field(default="px", max_length=20)


class FbdRendererParams(BaseModel):
    angle_deg: float = Field(default=30.0, ge=5.0, le=75.0)
    mu: float = Field(default=0.25, ge=0.0, le=1.5)
    show_components: bool = True


class FunctionGraphRendererParams(BaseModel):
    preset: Literal["parabola_shift", "sine_phase", "exp_decay", "king_symmetry", "tangent_slope"] = "parabola_shift"
    param_a: float = Field(default=1.0, ge=-5.0, le=5.0)
    param_b: float = Field(default=0.0, ge=-5.0, le=5.0)
    x_label: str = Field(default="x", max_length=12)
    y_label: str = Field(default="f(x)", max_length=12)


class ShmPhasorRendererParams(BaseModel):
    amplitude: float = Field(default=2.0, ge=0.5, le=5.0)
    omega: float = Field(default=2.0, ge=0.5, le=8.0)
    phase_deg: float = Field(default=0.0, ge=0.0, le=360.0)


RENDERER_PARAM_MODELS: dict[str, tuple[Literal["diagram", "animation", "comparison"], type[BaseModel]]] = {
    "projectile_trajectory": ("diagram", ProjectileRendererParams),
    "projectile_motion_anim": ("animation", ProjectileRendererParams),
    "dimensional_comparison": ("comparison", DimensionalComparisonParams),
    "orbital_diagram": ("diagram", OrbitalRendererParams),
    "fbd_diagram": ("diagram", FbdRendererParams),
    "function_graph_anim": ("animation", FunctionGraphRendererParams),
    "shm_phasor_anim": ("animation", ShmPhasorRendererParams),
}


def validate_and_resolve_visual(raw_block: dict[str, Any]) -> dict[str, Any]:
    """Validate a visual block against curated assets, deterministic renderers, or dynamic Gemini visuals."""
    mode = str(raw_block.get("mode") or "").strip().lower()
    caption = str(raw_block.get("caption") or "").strip()
    alt_text = str(raw_block.get("alt_text") or "").strip()
    visual_id = str(raw_block.get("visual_id") or "").strip() or None
    prompt_hint = str(raw_block.get("prompt_hint") or "").strip() or None
    svg_markup = raw_block.get("svg_markup") if isinstance(raw_block.get("svg_markup"), str) else None
    raw_status = raw_block.get("status")
    raw_source = raw_block.get("visual_source")

    if mode == "asset":
        asset_id = str(raw_block.get("asset_id") or "").strip()
        asset = CURATED_MEDIA_REGISTRY.get(asset_id)
        if asset is None:
            raise ValueError(f"Unknown curated asset_id: {asset_id!r}")
        return {
            "type": "visual",
            "visual_id": visual_id,
            "mode": "asset",
            "visual_kind": asset.visual_kind,
            "asset_id": asset.asset_id,
            "renderer": None,
            "params": {},
            "caption": caption or asset.default_caption,
            "alt_text": alt_text or asset.alt_text,
            "asset_url": asset.asset_url,
            "static_asset_url": asset.static_asset_url,
            "prompt_hint": prompt_hint,
            "svg_markup": svg_markup,
            "status": raw_status if raw_status in {"pending", "ready", "fallback"} else "ready",
            "visual_source": raw_source if raw_source in {"asset", "renderer", "gemini"} else "asset",
        }

    if mode == "renderer":
        renderer_name = str(raw_block.get("renderer") or "").strip()
        spec = RENDERER_PARAM_MODELS.get(renderer_name)
        if spec is None:
            raise ValueError(f"Unknown parametric renderer: {renderer_name!r}")
        kind, model_cls = spec
        raw_params = raw_block.get("params") if isinstance(raw_block.get("params"), dict) else {}
        validated_params = model_cls.model_validate(raw_params).model_dump()
        if not caption:
            raise ValueError("Visual block requires a non-empty caption.")
        if not alt_text:
            alt_text = caption
        return {
            "type": "visual",
            "visual_id": visual_id,
            "mode": "renderer",
            "visual_kind": str(raw_block.get("visual_kind") or kind),
            "asset_id": None,
            "renderer": renderer_name,
            "params": validated_params,
            "caption": caption,
            "alt_text": alt_text,
            "asset_url": None,
            "static_asset_url": None,
            "prompt_hint": prompt_hint,
            "svg_markup": svg_markup,
            "status": raw_status if raw_status in {"pending", "ready", "fallback"} else "ready",
            "visual_source": raw_source if raw_source in {"asset", "renderer", "gemini"} else "renderer",
        }

    if mode == "gemini_dynamic":
        if not caption:
            raise ValueError("Dynamic visual block requires a non-empty caption.")
        if not alt_text:
            alt_text = caption
        v_kind = str(raw_block.get("visual_kind") or "diagram").strip().lower()
        if v_kind not in {"diagram", "animation", "comparison"}:
            v_kind = "diagram"
        return {
            "type": "visual",
            "visual_id": visual_id,
            "mode": "gemini_dynamic",
            "visual_kind": v_kind,
            "asset_id": None,
            "renderer": None,
            "params": {},
            "caption": caption,
            "alt_text": alt_text,
            "asset_url": None,
            "static_asset_url": None,
            "prompt_hint": prompt_hint or alt_text,
            "svg_markup": svg_markup,
            "status": raw_status if raw_status in {"pending", "ready", "fallback"} else ("ready" if svg_markup else "pending"),
            "visual_source": "gemini",
        }

    raise ValueError(f"Invalid visual mode: {mode!r}")


def format_registry_prompt_catalog() -> str:
    """Compact summary of curated assets, deterministic renderers, and Gemini dynamic visuals."""
    asset_lines = [
        f"- mode=\"asset\", asset_id=\"{a.asset_id}\" ({a.visual_kind}, {a.subject}): {a.description}"
        for a in CURATED_MEDIA_REGISTRY.values()
    ]
    renderer_lines = [
        '- mode="renderer", renderer="projectile_trajectory" (diagram): params={angle_deg: 5..85, speed_mps: 5..80, gravity: 9.8}',
        '- mode="renderer", renderer="projectile_motion_anim" (animation): params={angle_deg: 5..85, speed_mps: 5..80, gravity: 9.8} — animates horizontal + vertical motion together',
        '- mode="renderer", renderer="dimensional_comparison" (comparison): params={left_title, right_title, rows:[{quantity, formula, dimension}], equation_check}',
        '- mode="renderer", renderer="orbital_diagram" (diagram): params={orbitals:["s","px","py","pz","dxy","dx2-y2","dz2"], highlight}',
        '- mode="renderer", renderer="fbd_diagram" (diagram): params={angle_deg: 5..75, mu: 0..1.5, show_components: true}',
        '- mode="renderer", renderer="function_graph_anim" (animation): params={preset:"parabola_shift"|"sine_phase"|"exp_decay"|"king_symmetry"|"tangent_slope", param_a, param_b, x_label, y_label}',
        '- mode="renderer", renderer="shm_phasor_anim" (animation): params={amplitude: 0.5..5, omega: 0.5..8, phase_deg: 0..360}',
        '- mode="gemini_dynamic", visual_kind="diagram"|"comparison"|"animation": use whenever NO curated asset or deterministic renderer above directly matches the topic (e.g., Optics ray diagrams, Wheatstone bridge, Carnot PV cycle, Organic reaction mechanisms, Torque wrench, Rotational wheel, Thermodynamics, Vectors); provide prompt_hint describing what to draw or animate.',
    ]
    return (
        "Curated Media Assets:\n"
        + "\n".join(asset_lines)
        + "\n\nParametric & Dynamic Gemini Visuals:\n"
        + "\n".join(renderer_lines)
    )
