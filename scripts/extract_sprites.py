#!/usr/bin/env python3
"""
Extract realistic character and monster sprites from source sheets in ~/workspace/ashen-covenant-art/.
Applies border flood-fill + alpha matting with black-background color decontamination,
aligns feet to a common baseline, normalizes human/monster proportions, and generates a
dark/light dual-background boundary QA sheet.
"""

import json
import os
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT_DIR = Path(__file__).resolve().parent.parent
ART_DIR = Path("/home/hatch/workspace/ashen-covenant-art")
OUT_DIR = ROOT_DIR / "src" / "assets" / "sprites"
QA_OUT_PATH = Path(
    os.environ.get(
        "SPRITE_QA_OUT",
        str(ROOT_DIR / "scripts" / "sprite_alpha_qa.png"),
    )
)


def make_disk(radius: int) -> np.ndarray:
    y, x = np.ogrid[-radius : radius + 1, -radius : radius + 1]
    return (x * x + y * y) <= (radius * radius)


DISK1 = make_disk(1)
DISK2 = make_disk(2)
DISK5 = make_disk(5)
DISK16 = make_disk(16)


def find_sheet(prefix: str) -> Path:
    matches = sorted(ART_DIR.glob(f"{prefix}*.webp"))
    if not matches:
        raise FileNotFoundError(f"Missing sprite sheet matching {prefix}*.webp in {ART_DIR}")
    return matches[0]


def slice_raw_frames() -> list[tuple[str, np.ndarray, str]]:
    """Return list of (sprite_name, rgb_crop, category)."""
    frames: list[tuple[str, np.ndarray, str]] = []

    im_actions = np.array(
        Image.open(find_sheet("media-generation-realistic-aaa-dark-fantasy-arp-0-c4deace6")).convert("RGB")
    )
    xs_act = [0, 577, 1194, 1792]
    ys_act = [[0, 687, 1344], [0, 721, 1344], [0, 702, 1344]]
    act_names = [["player_idle", "player_move", "player_attack"], ["player_cast", "player_dodge", "player_hit"]]
    for r in range(2):
        for c in range(3):
            crop = im_actions[ys_act[c][r] : ys_act[c][r + 1], xs_act[c] : xs_act[c + 1]].copy()
            frames.append((act_names[r][c], crop, "action"))

    im_walk = np.array(
        Image.open(find_sheet("media-generation-using-the-character-in-the-fir-0-582075a7")).convert("RGB")
    )
    walk_rows = [(0, 683), (683, 1344)]
    walk_cols = [[0, 429, 895, 1362, 1792], [0, 436, 884, 1360, 1792]]
    for r in range(2):
        y0, y1 = walk_rows[r]
        for c in range(4):
            crop = im_walk[y0:y1, walk_cols[r][c] : walk_cols[r][c + 1]].copy()
            frames.append((f"player_walk_{r * 4 + c}", crop, "walk"))

    im_wpn = np.array(
        Image.open(find_sheet("media-generation-using-the-character-in-the-fir-0-781a5dc8")).convert("RGB")
    )
    sword = im_wpn[0:690, 0:896].copy()
    sword[655:, 445:] = 0
    bow = im_wpn[0:700, 896:1792].copy()
    staff = im_wpn[650:1344, 0:896].copy()
    staff[:35, :445] = 0
    dagger = im_wpn[700:1344, 896:1792].copy()
    for nm, crop in [
        ("weapon_sword", sword),
        ("weapon_bow", bow),
        ("weapon_staff", staff),
        ("weapon_dagger", dagger),
    ]:
        frames.append((nm, crop, "weapon"))

    im_arm = np.array(
        Image.open(find_sheet("media-generation-using-the-character-in-the-fir-0-702a1c7e")).convert("RGB")
    )
    xs_arm = [0, 896, 1792]
    ys_arm = [[0, 693, 1344], [0, 691, 1344]]
    arm_names = [["armor_cloth", "armor_leather"], ["armor_chain", "armor_plate"]]
    for r in range(2):
        for c in range(2):
            crop = im_arm[ys_arm[c][r] : ys_arm[c][r + 1], xs_arm[c] : xs_arm[c + 1]].copy()
            frames.append((arm_names[r][c], crop, "armor"))

    im_mon = np.array(
        Image.open(find_sheet("media-generation-realistic-aaa-dark-fantasy-arp-0-708a99d6")).convert("RGB")
    )
    xs_mon = [0, 784, 1600]
    ys_mon = [[0, 802, 1600], [0, 793, 1600]]
    mon_names = [["monster_skeleton", "monster_plague"], ["monster_cultist", "monster_bonelord"]]
    for r in range(2):
        for c in range(2):
            cat = "boss" if mon_names[r][c] == "monster_bonelord" else "monster"
            crop = im_mon[ys_mon[c][r] : ys_mon[c][r + 1], xs_mon[c] : xs_mon[c + 1]].copy()
            frames.append((mon_names[r][c], crop, cat))

    return frames


def remove_black_background(rgb_crop: np.ndarray, sprite_name: str) -> np.ndarray:
    pad = 20
    arr = np.pad(rgb_crop, ((pad, pad), (pad, pad), (0, 0)), mode="constant", constant_values=0)
    arr_f = arr.astype(np.float32)
    lum = arr_f.max(axis=2)
    mn = arr_f.min(axis=2)
    sat = lum - mn

    mean_l = ndimage.uniform_filter(lum, size=5)
    sq_l = ndimage.uniform_filter(lum * lum, size=5)
    std_l = np.sqrt(np.maximum(0.0, sq_l - mean_l * mean_l))

    h, w = lum.shape
    ys_hi, xs_hi = np.where(lum >= 35.0)
    top_y = int(ys_hi.min()) if len(ys_hi) else 0
    bot_y = int(ys_hi.max()) if len(ys_hi) else h
    h_span = max(1, bot_y - top_y)
    yy = np.arange(h)[:, None]
    xx = np.arange(w)[None, :]

    fg_raw = lum > 3.5

    floor_shadow = (yy >= bot_y - 20) & (lum < 16.0) & (std_l < 2.2) & (sat <= 6.0)
    fg_raw = fg_raw & (~floor_shadow)

    if sprite_name == "armor_plate":
        plate_aura = (lum < 40.0) & (std_l < 3.8)
        fg_raw = fg_raw & (~plate_aura)
    elif sprite_name == "weapon_staff":
        orb_haze = (yy < top_y + int(0.45 * h_span)) & (xx > int(w * 0.55)) & (lum < 34.0) & (std_l < 4.2)
        fg_raw = fg_raw & (~orb_haze)
    elif sprite_name == "monster_bonelord":
        ember_haze = (xx > int(w * 0.72)) & (lum < 26.0) & (std_l < 3.6)
        fg_raw = fg_raw & (~ember_haze)

    if "cultist" in sprite_name:
        trim_structure = ndimage.binary_opening(lum >= 12.0, structure=DISK1)
        fg_sealed = fg_raw | ndimage.binary_closing(trim_structure, structure=DISK16)
    else:
        fire_spark = (arr_f[..., 0] > 60.0) & ((arr_f[..., 0] - arr_f[..., 2]) > 35.0)
        cloth_structure = ndimage.binary_opening((lum >= 10.0) & (~fire_spark), structure=DISK2)
        fg_sealed = fg_raw | ndimage.binary_closing(cloth_structure, structure=DISK5)

    flood_barrier = ndimage.binary_opening(fg_sealed, structure=DISK1)
    bg_lbl, _ = ndimage.label(~flood_barrier)
    bg_reach = bg_lbl == bg_lbl[0, 0]

    if sprite_name == "player_attack":
        # Strictly above the diagonal sword blade so flowing cloak tips underneath remain 100% solid
        sword_line_y = int(h * 0.34) + (xx - w * 0.54) * 0.24
        slash_crescent_zone = (xx > int(w * 0.54)) & (yy < sword_line_y)
        passable_atk = (~flood_barrier) | (slash_crescent_zone & (lum <= 26.0))
        atk_lbl, _ = ndimage.label(passable_atk)
        bg_reach = atk_lbl == atk_lbl[0, 0]

    solid_mask = ~bg_reach

    sm_lbl, sm_n = ndimage.label(solid_mask)
    if sm_n > 0:
        sizes = ndimage.sum(solid_mask, sm_lbl, range(1, sm_n + 1))
        keep = [i + 1 for i, s in enumerate(sizes) if s >= 90]
        solid_mask = np.isin(sm_lbl, keep)

    dist_in = ndimage.distance_transform_edt(solid_mask)

    alpha = np.zeros_like(lum, dtype=np.float32)
    interior = dist_in > 2.4
    alpha[interior] = 1.0

    rim = (dist_in > 0) & (~interior)
    rim_lum_a = np.clip((lum - 3.5) / (24.0 - 3.5), 0.0, 1.0)
    rim_dist_a = np.clip((dist_in - 0.35) / 2.05, 0.0, 1.0)
    alpha[rim] = np.minimum(1.0, rim_dist_a[rim] * np.clip((lum[rim] - 2.5) / 14.0, 0.25, 1.0))
    alpha[rim] = np.maximum(alpha[rim], rim_lum_a[rim] * 0.85)

    if sprite_name == "player_attack":
        sword_line_y = int(h * 0.34) + (xx - w * 0.54) * 0.24
        slash_vfx = (xx > int(w * 0.55)) & (yy < sword_line_y) & (lum < 64.0)
        slash_a = np.clip((lum + 0.75 * sat - 6.0) / (54.0 - 6.0), 0.0, 1.0)
        alpha[slash_vfx] = np.minimum(alpha[slash_vfx], slash_a[slash_vfx])

    if sprite_name == "player_cast":
        # Upper-body smoky ember haze around burning hand & shoulders only (legs/cloak below 54% stay 100% solid)
        cx_hood = int(np.median(xs_hi)) if len(xs_hi) else w // 2
        in_hood = (
            (yy >= top_y)
            & (yy <= top_y + int(0.27 * h_span))
            & (xx >= cx_hood - 68)
            & (xx <= cx_hood + 78)
            & (dist_in > 8.0)
        )
        cast_smoke = (yy < top_y + int(0.54 * h_span)) & (dist_in <= 36.0) & (~in_hood) & (lum < 36.0)
        smoke_a = np.clip((lum + 0.65 * sat - 6.0) / (44.0 - 6.0), 0.0, 1.0)
        alpha[cast_smoke] = np.minimum(alpha[cast_smoke], smoke_a[cast_smoke])

    outside = ~solid_mask
    eff_lum = np.where(sat >= 8.0, lum + 0.85 * sat, lum * 0.9)
    outside_alpha = np.clip((eff_lum - 13.0) / (54.0 - 13.0), 0.0, 1.0)
    alpha[outside] = np.maximum(alpha[outside], outside_alpha[outside])

    out_rgb = arr_f.copy()
    semi = (alpha > 0.01) & (alpha < 0.99)
    denom = np.maximum(alpha[semi], 0.42)[:, None]
    out_rgb[semi] = np.clip(arr_f[semi] / denom, 0.0, 255.0)

    rgba = np.zeros((arr.shape[0], arr.shape[1], 4), dtype=np.uint8)
    rgba[..., :3] = np.round(out_rgb).astype(np.uint8)
    rgba[..., 3] = np.round(alpha * 255.0).astype(np.uint8)
    return rgba[pad:-pad, pad:-pad]


def compute_reference_body_height(sprite_name: str, bbox_h: int) -> float:
    """
    Reference full-standing human height in source pixels for consistent scale across poses/equipment.
    Prevents crouching poses (dodge/attack) from inflating or tall weapons (bow/staff) from shrinking the character.
    """
    if sprite_name == "player_attack":
        return 660.0
    if sprite_name in ("player_dodge", "player_hit"):
        return 628.0
    if sprite_name == "player_cast":
        return 630.0
    if sprite_name == "weapon_bow":
        return 642.0
    if sprite_name == "weapon_staff":
        return 624.0
    if sprite_name == "weapon_dagger":
        return 648.0
    return float(bbox_h)


def normalize_and_align(rgba: np.ndarray, sprite_name: str, category: str) -> Image.Image:
    solid = rgba[..., 3] >= 24
    ys, xs = np.where(solid)
    if len(ys) == 0:
        raise ValueError(f"Empty alpha mask for {sprite_name}")

    y_min, y_max = int(ys.min()), int(ys.max())
    x_min, x_max = int(xs.min()), int(xs.max())
    bbox_h = y_max - y_min + 1

    # Horizontal torso center (25%..65% of vertical span, using high-opacity body pixels)
    ty0 = y_min + int(0.25 * bbox_h)
    ty1 = y_min + int(0.65 * bbox_h)
    body_band = rgba[ty0 : max(ty0 + 1, ty1), :, 3] >= 180
    b_xs = np.where(body_band)[1]
    torso_cx = float(np.median(b_xs)) if len(b_xs) else 0.5 * (x_min + x_max)

    if category == "boss":
        canvas_w, canvas_h = 384, 384
        foot_y = 376
        target_h = 352.0
        scale = target_h / float(bbox_h)
    elif category == "monster":
        canvas_w, canvas_h = 320, 304
        foot_y = 298
        target_h = 268.0
        scale = target_h / float(bbox_h)
    else:
        canvas_w, canvas_h = 288, 304
        foot_y = 298
        ref_h = compute_reference_body_height(sprite_name, bbox_h)
        scale = 262.0 / ref_h

    # Include full soft-alpha glow bounds when cropping
    ys_soft, xs_soft = np.where(rgba[..., 3] >= 4)
    cy0, cy1 = int(ys_soft.min()), int(ys_soft.max()) + 1
    cx0, cx1 = int(xs_soft.min()), int(xs_soft.max()) + 1
    cropped = rgba[cy0:cy1, cx0:cx1]

    pil_crop = Image.fromarray(cropped, mode="RGBA")
    new_w = max(1, int(round(pil_crop.width * scale)))
    new_h = max(1, int(round(pil_crop.height * scale)))
    resized = pil_crop.resize((new_w, new_h), Image.Resampling.LANCZOS)

    # Align torso_cx to canvas_w / 2 and foot bottom (y_max) to foot_y
    scaled_torso_dx = (torso_cx - cx0) * scale
    scaled_foot_dy = (y_max + 1 - cy0) * scale

    paste_x = int(round(canvas_w * 0.5 - scaled_torso_dx))
    paste_y = int(round(foot_y - scaled_foot_dy))
    paste_x = max(2, min(canvas_w - new_w - 2, paste_x))
    paste_y = max(2, min(canvas_h - new_h - 1, paste_y))

    canvas = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    canvas.alpha_composite(resized, (paste_x, paste_y))
    return canvas


def build_qa_sheet(saved_paths: list[tuple[str, Path]]) -> None:
    cols = 7
    rows = 4
    cell_w, cell_h = 200, 215
    w = cols * cell_w
    h_half = rows * cell_h
    qa = Image.new("RGBA", (w, h_half * 2 + 24), (18, 16, 24, 255))

    dark_bg = Image.new("RGBA", (w, h_half), (20, 17, 27, 255))
    light_bg = Image.new("RGBA", (w, h_half), (224, 218, 206, 255))
    draw_d = ImageDraw.Draw(dark_bg)
    draw_l = ImageDraw.Draw(light_bg)

    for idx, (name, path) in enumerate(saved_paths):
        im = Image.open(path).convert("RGBA")
        scale = min((cell_w - 12) / im.width, (cell_h - 24) / im.height)
        nw = max(1, int(round(im.width * scale)))
        nh = max(1, int(round(im.height * scale)))
        thumb = im.resize((nw, nh), Image.Resampling.LANCZOS)

        gx = (idx % cols) * cell_w + (cell_w - nw) // 2
        gy = (idx // cols) * cell_h + (cell_h - 18 - nh)
        dark_bg.alpha_composite(thumb, (gx, gy))
        light_bg.alpha_composite(thumb, (gx, gy))

        lx = (idx % cols) * cell_w + 6
        ly = (idx // cols) * cell_h + cell_h - 15
        draw_d.text((lx, ly), name, fill=(196, 186, 170, 255))
        draw_l.text((lx, ly), name, fill=(40, 34, 48, 255))

    qa.alpha_composite(dark_bg, (0, 0))
    qa.alpha_composite(light_bg, (0, h_half + 24))
    QA_OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    qa.convert("RGB").save(QA_OUT_PATH, optimize=True)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    raw_frames = slice_raw_frames()
    saved: list[tuple[str, Path]] = []
    manifest: dict[str, dict[str, int | str]] = {}

    total_bytes = 0
    for name, crop, category in raw_frames:
        rgba = remove_black_background(crop, name)
        aligned = normalize_and_align(rgba, name, category)
        out_path = OUT_DIR / f"{name}.png"
        # Save RGBA PNG; also test quantized 256-color RGBA if needed, first check true RGBA size
        aligned.save(out_path, format="PNG", optimize=True)
        sz = out_path.stat().st_size
        total_bytes += sz
        saved.append((name, out_path))
        manifest[name] = {
            "file": f"{name}.png",
            "width": aligned.width,
            "height": aligned.height,
            "footY": 376 if category == "boss" else 298,
            "bytes": sz,
        }
        print(f"  {name:20s} -> {aligned.width}x{aligned.height} ({sz / 1024:.1f} KB)")

    build_qa_sheet(saved)
    print(f"Total sprites: {len(saved)}, Total PNG size: {total_bytes / 1024:.1f} KB ({total_bytes / (1024*1024):.2f} MB)")
    print(f"QA sheet written to: {QA_OUT_PATH}")
    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
