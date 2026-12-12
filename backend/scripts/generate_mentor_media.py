"""Generate crisp curated PNG diagrams and animated GIFs (+ static frames) for Rankiee Mentor."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT_DIR = (
    Path(__file__).resolve().parent.parent.parent
    / "frontend"
    / "public"
    / "mentor-media"
)

BG = "#ffffff"
CARD_BG = "#fafafa"
BORDER = "#e4e4e7"
INK = "#171717"
MUTED = "#52525b"
MAGENTA = "#e6007e"
BLUE = "#2563eb"
GREEN = "#16a34a"
ORANGE = "#ea580c"
SOFT_PINK = "#fdf2f7"
SOFT_BLUE = "#eff6ff"


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"]
        if bold
        else ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
    )
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size=size)
            except OSError:
                pass
    return ImageFont.load_default(size=size)


def _arrow(
    draw: ImageDraw.ImageDraw,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    color: str,
    width: int = 4,
    head_len: float = 13,
) -> None:
    draw.line([(x0, y0), (x1, y1)], fill=color, width=width)
    ang = math.atan2(y1 - y0, x1 - x0)
    a1 = ang + math.pi * 0.82
    a2 = ang - math.pi * 0.82
    p1 = (x1 + head_len * math.cos(a1), y1 + head_len * math.sin(a1))
    p2 = (x1 + head_len * math.cos(a2), y1 + head_len * math.sin(a2))
    draw.polygon([(x1, y1), p1, p2], fill=color)


def _new_canvas(w: int = 800, h: int = 460) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGB", (w, h), BG)
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle([8, 8, w - 9, h - 9], radius=20, fill=BG, outline=BORDER, width=2)
    return img, draw


def gen_projectile_trajectory() -> None:
    img, d = _new_canvas(820, 460)
    f_title = _font(22, bold=True)
    f_lbl = _font(17, bold=True)
    f_sub = _font(15, bold=False)

    d.text((34, 24), "Projectile Trajectory (2D Motion under Gravity)", fill=INK, font=f_title)

    ox, oy = 96, 376
    rx = 710
    _arrow(d, ox - 20, oy, rx + 40, oy, MUTED, width=3, head_len=11)
    _arrow(d, ox, oy + 20, ox, 78, MUTED, width=3, head_len=11)
    d.text((rx + 18, oy + 10), "x", fill=MUTED, font=f_lbl)
    d.text((ox - 24, 72), "y", fill=MUTED, font=f_lbl)

    span = rx - ox
    h_peak = 215
    pts = []
    for i in range(81):
        t = i / 80.0
        px = ox + span * t
        py = oy - 4 * h_peak * t * (1 - t)
        pts.append((px, py))
    d.line(pts, fill=INK, width=4)

    # Initial launch vector u and components
    _arrow(d, ox, oy, ox + 135, oy - 135, MAGENTA, width=5)
    _arrow(d, ox, oy, ox + 135, oy, BLUE, width=4)
    _arrow(d, ox, oy, ox, oy - 135, ORANGE, width=4)
    d.text((ox + 72, oy - 150), "u (angle θ)", fill=MAGENTA, font=f_lbl)
    d.text((ox + 56, oy + 10), "uₓ = u cos θ (constant)", fill=BLUE, font=f_sub)
    d.text((ox + 10, oy - 98), "uᵧ = u sin θ", fill=ORANGE, font=f_sub)
    d.arc([ox - 45, oy - 45, ox + 45, oy + 45], start=315, end=360, fill=MAGENTA, width=3)
    d.text((ox + 50, oy - 26), "θ", fill=MAGENTA, font=f_lbl)

    # Apex H_max
    ax, ay = ox + span / 2, oy - h_peak
    for y_step in range(int(ay) + 8, oy, 12):
        d.line([(ax, y_step), (ax, min(oy, y_step + 6))], fill=ORANGE, width=2)
    d.ellipse([ax - 7, ay - 7, ax + 7, ay + 7], fill=MAGENTA)
    _arrow(d, ax, ay, ax + 90, ay, BLUE, width=4)
    d.text((ax - 78, ay - 46), "Peak: vᵧ = 0, vₓ = u cos θ", fill=INK, font=f_lbl)
    d.text((ax + 8, oy - h_peak / 2), "H_max", fill=ORANGE, font=f_lbl)

    # Horizontal Range R
    _arrow(d, ox, oy + 44, rx, oy + 44, GREEN, width=3, head_len=10)
    _arrow(d, rx, oy + 44, ox, oy + 44, GREEN, width=3, head_len=10)
    d.text((ox + span / 2 - 48, oy + 50), "Range (R)", fill=GREEN, font=f_lbl)

    img.save(OUT_DIR / "projectile_trajectory.png")


def gen_projectile_motion_gif() -> None:
    frames: list[Image.Image] = []
    f_title = _font(21, bold=True)
    f_lbl = _font(16, bold=True)
    f_sub = _font(15)
    ox, oy = 100, 365
    rx = 720
    span = rx - ox
    h_peak = 215
    total_frames = 36

    for idx in range(total_frames):
        img, d = _new_canvas(820, 450)
        d.text((34, 22), "Horizontal (vₓ = const) + Vertical (aᵧ = -g) Together", fill=INK, font=f_title)
        _arrow(d, ox - 20, oy, rx + 35, oy, MUTED, width=3, head_len=10)
        _arrow(d, ox, oy + 20, ox, 76, MUTED, width=3, head_len=10)

        # Full dashed parabola
        for i in range(40):
            t0, t1 = i / 40.0, (i + 0.5) / 40.0
            p0 = (ox + span * t0, oy - 4 * h_peak * t0 * (1 - t0))
            p1 = (ox + span * t1, oy - 4 * h_peak * t1 * (1 - t1))
            d.line([p0, p1], fill="#d4d4d8", width=3)

        u = idx / (total_frames - 1)
        px = ox + span * u
        py = oy - 4 * h_peak * u * (1 - u)

        # Projection lines
        d.line([(px, py), (px, oy)], fill="#93c5fd", width=2)
        d.line([(px, py), (ox, py)], fill="#fdba74", width=2)

        # X-shadow (constant speed) & Y-shadow (accelerated)
        d.ellipse([px - 8, oy - 8, px + 8, oy + 8], fill=BLUE)
        d.ellipse([ox - 8, py - 8, ox + 8, py + 8], fill=ORANGE)
        d.text((ox + 16, oy + 18), "x-projection moves at steady speed (aₓ = 0)", fill=BLUE, font=f_sub)
        d.text((ox + 16, 78), "y-projection slows up & accelerates down (aᵧ = -g)", fill=ORANGE, font=f_sub)

        # Velocity arrows on projectile
        vx_len = 72
        vy_val = (1 - 2 * u) * 95
        _arrow(d, px, py, px + vx_len, py, BLUE, width=4, head_len=10)
        if abs(vy_val) > 6:
            _arrow(d, px, py, px, py - vy_val, ORANGE, width=4, head_len=10)

        d.ellipse([px - 10, py - 10, px + 10, py + 10], fill=MAGENTA, outline="#ffffff", width=2)
        if idx == 12:
            d.text((px + 12, py - 34), "vₓ", fill=BLUE, font=f_lbl)
        frames.append(img)

    frames[12].save(OUT_DIR / "projectile_motion_static.png")
    frames[0].save(
        OUT_DIR / "projectile_motion.gif",
        save_all=True,
        append_images=frames[1:],
        duration=70,
        loop=0,
    )


def gen_dimensional_comparison() -> None:
    img, d = _new_canvas(820, 440)
    f_title = _font(22, bold=True)
    f_head = _font(17, bold=True)
    f_row = _font(16)

    d.text((34, 24), "Dimensional Analysis: Base vs Derived & Homogeneity", fill=INK, font=f_title)

    # Left card: Base vs Derived
    d.rounded_rectangle([32, 74, 412, 336], radius=14, fill=CARD_BG, outline=BORDER, width=2)
    d.text((48, 88), "Quantity -> Base Dimension Build", fill=MAGENTA, font=f_head)
    rows = [
        ("Force (F = ma)", "[M¹ L¹ T⁻²]"),
        ("Work / Energy (F·d)", "[M¹ L² T⁻²]"),
        ("Pressure (F / A)", "[M¹ L⁻¹ T⁻²]"),
        ("Power (W / t)", "[M¹ L² T⁻³]"),
        ("Planck's h (E / ν)", "[M¹ L² T⁻¹]"),
    ]
    y = 128
    for qty, dim in rows:
        d.text((48, y), qty, fill=INK, font=f_row)
        d.text((255, y), dim, fill=BLUE, font=f_head)
        d.line([(48, y + 30), (394, y + 30)], fill="#ededf0", width=1)
        y += 40

    # Right card: Homogeneity Verification
    d.rounded_rectangle([432, 74, 788, 336], radius=14, fill=SOFT_BLUE, outline="#bfdbfe", width=2)
    d.text((450, 88), "Principle of Homogeneity", fill=BLUE, font=f_head)
    d.text((450, 128), "Check:  v²  =  u²  +  2 a s", fill=INK, font=f_head)
    d.text((450, 174), "[v²]  =  (L T⁻¹)²  =  [L² T⁻²]", fill=MUTED, font=f_row)
    d.text((450, 210), "[u²]  =  (L T⁻¹)²  =  [L² T⁻²]", fill=MUTED, font=f_row)
    d.text((450, 246), "[2as] = (L T⁻²)(L) = [L² T⁻²]", fill=MUTED, font=f_row)
    d.rounded_rectangle([450, 286, 770, 322], radius=10, fill="#dcfce7", outline="#86efac", width=1)
    d.text((466, 294), "LHS = Every Term on RHS (Valid!)", fill=GREEN, font=f_head)

    # Bottom caution bar
    d.rounded_rectangle([32, 356, 788, 412], radius=12, fill=SOFT_PINK, outline="#fbcfe8", width=1)
    d.text(
        (50, 374),
        "Watch out: Dimensionless constants (2, π) & functions (sin θ, eˣ) cannot be found by dimensions.",
        fill=MAGENTA,
        font=_font(15, bold=True),
    )
    img.save(OUT_DIR / "dimensional_comparison.png")


def gen_free_body_incline() -> None:
    img, d = _new_canvas(820, 440)
    f_title = _font(22, bold=True)
    f_lbl = _font(17, bold=True)
    d.text((34, 24), "Free-Body Diagram on an Inclined Plane (Angle θ)", fill=INK, font=f_title)

    # Ramp triangle
    p1, p2, p3 = (130, 380), (680, 380), (680, 140)
    d.polygon([p1, p2, p3], fill="#f4f4f6", outline=INK)
    d.line([p1, p2, p3, p1], fill=INK, width=4)
    d.text((195, 348), "θ", fill=MAGENTA, font=f_lbl)

    # Block centered along slope
    cx, cy = 435, 247
    ang = math.atan2(140 - 380, 680 - 130)  # negative angle
    ux, uy = math.cos(ang), math.sin(ang)
    nx, ny = math.sin(ang), -math.cos(ang)  # outward normal (up-left)

    half = 36
    corners = [
        (cx - half * ux, cy - half * uy),
        (cx + half * ux, cy + half * uy),
        (cx + half * ux + 54 * nx, cy + half * uy + 54 * ny),
        (cx - half * ux + 54 * nx, cy - half * uy + 54 * ny),
    ]
    d.polygon(corners, fill=SOFT_BLUE, outline=BLUE)
    mx = cx + 27 * nx
    my = cy + 27 * ny
    d.ellipse([mx - 5, my - 5, mx + 5, my + 5], fill=INK)

    _arrow(d, mx, my, mx + 125 * nx, my + 125 * ny, GREEN, width=5)
    d.text((mx + 130 * nx - 12, my + 130 * ny - 10), "N = mg cos θ", fill=GREEN, font=f_lbl)

    _arrow(d, mx, my, mx, my + 135, MAGENTA, width=5)
    d.text((mx + 8, my + 122), "mg (Weight)", fill=MAGENTA, font=f_lbl)

    _arrow(d, mx, my, mx - 85 * ux, my - 85 * uy, ORANGE, width=4)
    d.text((mx - 120 * ux - 80, my - 95 * uy + 10), "mg sin θ", fill=ORANGE, font=f_lbl)

    _arrow(d, mx, my, mx + 75 * ux, my + 75 * uy, BLUE, width=4)
    d.text((mx + 82 * ux, my + 82 * uy - 12), "Friction f", fill=BLUE, font=f_lbl)

    img.save(OUT_DIR / "free_body_incline.png")


def gen_orbital_shapes() -> None:
    img, d = _new_canvas(820, 420)
    f_title = _font(22, bold=True)
    f_lbl = _font(17, bold=True)
    f_sub = _font(15)
    d.text((34, 24), "Atomic Orbital Shapes (s, p, d) & Nodal Planes", fill=INK, font=f_title)

    # s orbital
    d.rounded_rectangle([34, 78, 270, 380], radius=16, fill=CARD_BG, outline=BORDER, width=2)
    d.ellipse([94, 150, 210, 266], fill=SOFT_BLUE, outline=BLUE, width=4)
    d.text((130, 198), "+", fill=BLUE, font=f_lbl)
    d.text((76, 300), "s orbital (l = 0)", fill=INK, font=f_lbl)
    d.text((66, 330), "Spherical, 0 angular nodes", fill=MUTED, font=f_sub)

    # p orbital
    d.rounded_rectangle([292, 78, 528, 380], radius=16, fill=CARD_BG, outline=BORDER, width=2)
    d.ellipse([334, 174, 408, 244], fill=SOFT_PINK, outline=MAGENTA, width=4)
    d.ellipse([412, 174, 486, 244], fill=SOFT_BLUE, outline=BLUE, width=4)
    d.line([(410, 125), (410, 290)], fill=MUTED, width=2)
    d.text((366, 198), "-", fill=MAGENTA, font=f_lbl)
    d.text((444, 198), "+", fill=BLUE, font=f_lbl)
    d.text((334, 300), "p orbital (l = 1)", fill=INK, font=f_lbl)
    d.text((330, 330), "Dumbbell, 1 nodal plane", fill=MUTED, font=f_sub)

    # d orbital
    d.rounded_rectangle([550, 78, 786, 380], radius=16, fill=CARD_BG, outline=BORDER, width=2)
    d.ellipse([640, 122, 696, 196], fill=SOFT_BLUE, outline=BLUE, width=4)
    d.ellipse([640, 222, 696, 296], fill=SOFT_BLUE, outline=BLUE, width=4)
    d.ellipse([580, 182, 650, 236], fill=SOFT_PINK, outline=MAGENTA, width=4)
    d.ellipse([686, 182, 756, 236], fill=SOFT_PINK, outline=MAGENTA, width=4)
    d.text((592, 300), "d orbital (l = 2)", fill=INK, font=f_lbl)
    d.text((582, 330), "Double dumbbell, 2 nodes", fill=MUTED, font=f_sub)

    img.save(OUT_DIR / "orbital_shapes.png")


def gen_galvanic_cell() -> None:
    img, d = _new_canvas(820, 440)
    f_title = _font(22, bold=True)
    f_lbl = _font(17, bold=True)
    f_sub = _font(15)
    d.text((34, 24), "Daniell Galvanic Cell (Zn Anode → Cu Cathode)", fill=INK, font=f_title)

    # Two beakers
    d.rounded_rectangle([72, 180, 302, 370], radius=12, fill="#eff6ff", outline=INK, width=3)
    d.rounded_rectangle([518, 180, 748, 370], radius=12, fill="#dbeafe", outline=INK, width=3)
    # Electrodes
    d.rectangle([120, 130, 160, 330], fill="#94a3b8", outline=INK, width=2)
    d.rectangle([660, 130, 700, 330], fill="#ea580c", outline=INK, width=2)
    # Salt bridge
    d.line([(255, 270), (255, 130), (565, 130), (565, 270)], fill="#e4e4e7", width=26)
    d.text((345, 120), "KCl Salt Bridge", fill=INK, font=f_sub)
    # Electron wire
    d.line([(140, 130), (140, 78), (680, 78), (680, 130)], fill=MAGENTA, width=4)
    _arrow(d, 350, 78, 465, 78, MAGENTA, width=4)
    d.text((348, 52), "e⁻ flow (Anode → Cathode)", fill=MAGENTA, font=f_lbl)
    d.text((88, 382), "Zn → Zn²⁺ + 2e⁻ (Anode −)", fill=BLUE, font=f_sub)
    d.text((532, 382), "Cu²⁺ + 2e⁻ → Cu (Cathode +)", fill=ORANGE, font=f_sub)
    img.save(OUT_DIR / "galvanic_cell.png")


def gen_photoelectric_setup() -> None:
    img, d = _new_canvas(820, 430)
    f_title = _font(22, bold=True)
    f_lbl = _font(17, bold=True)
    f_sub = _font(15)
    d.text((34, 24), "Photoelectric Effect: Setup & K_max vs Frequency Graph", fill=INK, font=f_title)

    # Left: tube schematic
    d.rounded_rectangle([36, 86, 380, 370], radius=18, fill=CARD_BG, outline=BORDER, width=2)
    _arrow(d, 74, 126, 152, 204, ORANGE, width=4)
    d.text((54, 102), "Light (hν > φ₀)", fill=ORANGE, font=f_lbl)
    d.line([(140, 175), (140, 295)], fill=BLUE, width=8)
    d.line([(295, 175), (295, 295)], fill=GREEN, width=8)
    _arrow(d, 155, 235, 280, 235, MAGENTA, width=3)
    d.text((195, 206), "e⁻", fill=MAGENTA, font=f_lbl)
    d.text((76, 326), "Emitter (Cathode)", fill=BLUE, font=f_sub)
    d.text((238, 326), "Collector", fill=GREEN, font=f_sub)

    # Right: K_max vs frequency plot
    gx0, gy0 = 460, 330
    _arrow(d, gx0, gy0, 775, gy0, MUTED, width=3, head_len=10)
    _arrow(d, gx0, gy0 + 40, gx0, 94, MUTED, width=3, head_len=10)
    d.line([(565, gy0), (745, 130)], fill=MAGENTA, width=5)
    d.line([(gx0, 412), (565, gy0)], fill="#f9a8d4", width=3)
    d.ellipse([558, gy0 - 7, 572, gy0 + 7], fill=BLUE)
    d.text((552, gy0 + 12), "ν₀ (threshold)", fill=BLUE, font=f_sub)
    d.text((625, 178), "Slope = h", fill=MAGENTA, font=f_lbl)
    d.text((472, 96), "K_max = hν − φ₀", fill=INK, font=f_lbl)
    img.save(OUT_DIR / "photoelectric_setup.png")


def gen_shm_phasor_gif() -> None:
    frames: list[Image.Image] = []
    f_title = _font(21, bold=True)
    f_sub = _font(15)
    cx, cy, rad = 185, 250, 110
    wx0, w_span = 360, 410
    total_frames = 36

    for idx in range(total_frames):
        img, d = _new_canvas(820, 440)
        d.text((34, 22), "SHM from Uniform Circular Motion (Phasor Projection)", fill=INK, font=f_title)
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], outline="#d4d4d8", width=3)
        d.line([(cx - rad - 16, cy), (wx0 + w_span + 15, cy)], fill="#d4d4d8", width=2)
        d.line([(cx, cy - rad - 16), (cx, cy + rad + 16)], fill="#d4d4d8", width=2)

        # Sine wave curve
        wave_pts = []
        theta = (idx / total_frames) * 2 * math.pi
        for s in range(90):
            u = s / 89.0
            sx = wx0 + u * w_span
            sy = cy - rad * math.sin(theta - u * 2.2 * math.pi)
            wave_pts.append((sx, sy))
        d.line(wave_pts, fill=BLUE, width=4)

        px = cx + rad * math.cos(theta)
        py = cy - rad * math.sin(theta)
        _arrow(d, cx, cy, px, py, MAGENTA, width=5, head_len=11)
        d.line([(px, py), (wx0, py)], fill=ORANGE, width=2)
        d.ellipse([wx0 - 8, py - 8, wx0 + 8, py + 8], fill=ORANGE)
        d.text((360, 84), "x(t) = A sin(ωt + φ)", fill=BLUE, font=_font(18, bold=True))
        d.text((92, 386), "Rotating Phasor (A)", fill=MAGENTA, font=f_sub)
        frames.append(img)

    frames[6].save(OUT_DIR / "shm_phasor_static.png")
    frames[0].save(
        OUT_DIR / "shm_phasor.gif",
        save_all=True,
        append_images=frames[1:],
        duration=75,
        loop=0,
    )


def gen_function_calculus_gif() -> None:
    frames: list[Image.Image] = []
    f_title = _font(21, bold=True)
    gx0, gy0, span_x = 90, 355, 650
    total_frames = 32

    def f_y(u: float) -> float:
        # Smooth bell-cubic shape inside viewport
        return 220 * (0.25 + 0.75 * math.sin(u * math.pi))

    for idx in range(total_frames):
        img, d = _new_canvas(820, 440)
        d.text((34, 22), "Derivative Tangent Slope & Integral Area under f(x)", fill=INK, font=f_title)
        _arrow(d, gx0 - 20, gy0, gx0 + span_x + 30, gy0, MUTED, width=3, head_len=10)
        _arrow(d, gx0, gy0 + 20, gx0, 80, MUTED, width=3, head_len=10)

        u_cur = 0.12 + 0.76 * (idx / (total_frames - 1))
        # Shaded Riemann area up to u_cur
        poly = [(gx0, gy0)]
        for k in range(36):
            uk = u_cur * (k / 35.0)
            poly.append((gx0 + uk * span_x, gy0 - f_y(uk)))
        poly.append((gx0 + u_cur * span_x, gy0))
        d.polygon(poly, fill=SOFT_BLUE)

        # Full curve
        pts = [(gx0 + (k / 70.0) * span_x, gy0 - f_y(k / 70.0)) for k in range(71)]
        d.line(pts, fill=INK, width=4)

        # Tangent line at u_cur
        cx = gx0 + u_cur * span_x
        cy = gy0 - f_y(u_cur)
        slope = -220 * 0.75 * math.pi * math.cos(u_cur * math.pi) / span_x
        dx = 85
        d.line([(cx - dx, cy - slope * dx), (cx + dx, cy + slope * dx)], fill=MAGENTA, width=4)
        d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=MAGENTA)
        d.text((cx + 12, cy - 32), "Tangent f'(x)", fill=MAGENTA, font=_font(16, bold=True))
        frames.append(img)

    frames[10].save(OUT_DIR / "function_calculus_static.png")
    frames[0].save(
        OUT_DIR / "function_calculus.gif",
        save_all=True,
        append_images=frames[1:],
        duration=80,
        loop=0,
    )


def gen_wave_superposition_gif() -> None:
    frames: list[Image.Image] = []
    f_title = _font(21, bold=True)
    gx0, gy0, span = 80, 240, 660
    total_frames = 32

    for idx in range(total_frames):
        img, d = _new_canvas(820, 430)
        d.text((34, 22), "Standing Wave: Fixed Nodes (N) & Oscillating Antinodes (A)", fill=INK, font=f_title)
        d.line([(gx0, gy0), (gx0 + span, gy0)], fill="#d4d4d8", width=2)
        phase = (idx / total_frames) * 2 * math.pi
        amp_scale = math.cos(phase)
        pts = []
        for k in range(101):
            u = k / 100.0
            sx = gx0 + u * span
            sy = gy0 - 115 * math.sin(2 * math.pi * u) * amp_scale
            pts.append((sx, sy))
        d.line(pts, fill=BLUE, width=5)

        for n_u in (0.0, 0.5, 1.0):
            nx = gx0 + n_u * span
            d.ellipse([nx - 7, gy0 - 7, nx + 7, gy0 + 7], fill=MAGENTA)
            d.text((nx - 8, gy0 + 16), "N", fill=MAGENTA, font=_font(16, bold=True))
        frames.append(img)

    frames[0].save(OUT_DIR / "wave_superposition_static.png")
    frames[0].save(
        OUT_DIR / "wave_superposition.gif",
        save_all=True,
        append_images=frames[1:],
        duration=75,
        loop=0,
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    gen_projectile_trajectory()
    gen_projectile_motion_gif()
    gen_dimensional_comparison()
    gen_free_body_incline()
    gen_orbital_shapes()
    gen_galvanic_cell()
    gen_photoelectric_setup()
    gen_shm_phasor_gif()
    gen_function_calculus_gif()
    gen_wave_superposition_gif()
    files = sorted(p.name for p in OUT_DIR.iterdir())
    print(f"Generated {len(files)} curated mentor media files in {OUT_DIR}: {files}")


if __name__ == "__main__":
    main()
