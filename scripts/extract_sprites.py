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
MORNING_ART_DIR = Path("/home/hatch/workspace/proactivity/morning-20270101")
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
DISK4 = make_disk(4)
DISK5 = make_disk(5)
DISK10 = make_disk(10)
DISK16 = make_disk(16)
DISK20 = make_disk(20)


def find_sheet(prefix: str, search_dir: Path = ART_DIR) -> Path:
    matches = sorted(search_dir.glob(f"{prefix}*.webp"))
    if not matches:
        raise FileNotFoundError(f"Missing sprite sheet matching {prefix}*.webp in {search_dir}")
    return matches[0]


def slice_walk_sheet_voronoi(im_walk: np.ndarray, prefix_name: str) -> list[tuple[str, np.ndarray, str]]:
    lum = im_walk.max(axis=2)
    h, w = lum.shape
    row_fg = (lum > 8).sum(axis=1)
    mid_y = int(np.argmin(row_fg[h // 2 - 80 : h // 2 + 80]) + (h // 2 - 80))
    frames: list[tuple[str, np.ndarray, str]] = []

    for r, (y0, y1) in enumerate([(0, mid_y), (mid_y, h)]):
        band_rgb = im_walk[y0:y1, :]
        band_fg = band_rgb.max(axis=2) > 10
        lbl, n = ndimage.label(ndimage.binary_dilation(band_fg, iterations=4))
        sizes = sorted([(int((lbl == i).sum()), i) for i in range(1, n + 1)], reverse=True)[:4]
        if len(sizes) < 4:
            raise ValueError(f"Expected 4 character components in row {r} of {prefix_name}, got {len(sizes)}")

        comp_masks: list[tuple[float, np.ndarray]] = []
        for _, idx in sizes:
            m = (lbl == idx) & band_fg
            xs = np.where(m)[1]
            comp_masks.append((float(np.median(xs)), m))
        comp_masks.sort(key=lambda t: t[0])

        dists = np.stack([ndimage.distance_transform_edt(~m) for _, m in comp_masks], axis=0)
        owner = np.argmin(dists, axis=0)

        for c in range(4):
            owned = owner == c
            ys_c, xs_c = np.where(owned & (band_rgb.max(axis=2) > 2))
            cx0 = max(0, int(xs_c.min()) - 10)
            cx1 = min(w, int(xs_c.max()) + 11)
            crop = band_rgb[:, cx0:cx1].copy()
            crop[~owned[:, cx0:cx1]] = 0
            frames.append((f"{prefix_name}_{r * 4 + c}", crop, "walk"))

    return frames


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

    walk_sheets = [
        ("media-generation-using-the-character-in-the-fir-0-582075a7", "player_walk"),
        ("media-generation-using-the-character-in-the-fir-0-04819445", "player_walk_back"),
        ("media-generation-using-the-character-in-the-fir-0-899ab9c9", "player_walk_side"),
        ("media-generation-using-the-character-in-the-fir-0-a62372c9", "player_walk_front_diag"),
        ("media-generation-using-the-character-in-the-fir-0-e7bb3532", "player_walk_back_diag"),
    ]
    for sheet_prefix, sprite_prefix in walk_sheets:
        im_walk = np.array(Image.open(find_sheet(sheet_prefix)).convert("RGB"))
        frames.extend(slice_walk_sheet_voronoi(im_walk, sprite_prefix))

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

    im_boss = np.array(
        Image.open(find_sheet("media-generation-realistic-aaa-dark-fantasy-arp-0-e7e7d0e8")).convert("RGB")
    )
    boss_slices = [
        ("boss_act1", im_boss[0:676, 0:595].copy()),
        ("boss_act2", im_boss[0:676, 595:1216].copy()),
        ("boss_act3", im_boss[0:676, 1216:1792].copy()),
        ("boss_act4", im_boss[676:1344, 0:604].copy()),
        ("boss_act5", im_boss[676:1344, 604:1175].copy()),
        ("boss_act6", im_boss[676:1344, 1175:1792].copy()),
    ]
    for nm, crop in boss_slices:
        frames.append((nm, crop, "boss"))

    im_boss_late = np.array(
        Image.open(find_sheet("media-generation-create-a-new-2x2-sprite-sheet-0-d5d89087", MORNING_ART_DIR)).convert("RGB")
    )
    late_boss_slices = [
        ("boss_act7", im_boss_late[0:679, 0:896].copy()),
        ("boss_act8", im_boss_late[0:679, 896:1792].copy()),
        ("boss_act9", im_boss_late[679:1344, 0:874].copy()),
        ("boss_act10", im_boss_late[679:1344, 874:1792].copy()),
    ]
    for nm, crop in late_boss_slices:
        frames.append((nm, crop, "boss"))

    return frames


def slice_raw_floors() -> list[tuple[str, np.ndarray]]:
    floors: list[tuple[str, np.ndarray]] = []
    sheet_specs = [
        ("media-generation-seamless-top-down-dark-fantasy-0-35ed5a94", ["floor_act1", "floor_act2", "floor_act3", "floor_act4"]),
        ("media-generation-seamless-top-down-dark-fantasy-0-368ef470", ["floor_act5", "floor_act6", "floor_act7", "floor_act8"]),
    ]
    for prefix, names in sheet_specs:
        arr = np.array(Image.open(find_sheet(prefix)).convert("RGB"))
        idx = 0
        for r in range(2):
            for c in range(2):
                crop = arr[r * 800 + 6 : (r + 1) * 800 - 6, c * 800 + 6 : (c + 1) * 800 - 6].copy()
                floors.append((names[idx], crop))
                idx += 1

    arr_late = np.array(
        Image.open(find_sheet("media-generation-create-a-new-image-with-two-se-0-011c283e", MORNING_ART_DIR)).convert("RGB")
    )
    desert_crop = arr_late[406:1194, 6:794].copy().astype(np.float32)
    # Tone-map bright desert sandstone into nocturnal fractured-time desert ruins for crisp combat readability
    desert_norm = desert_crop / 255.0
    desert_dark = np.clip((desert_norm ** 1.28) * np.array([0.52, 0.50, 0.54], dtype=np.float32) * 255.0, 0.0, 255.0)
    floors.append(("floor_act9", np.round(desert_dark).astype(np.uint8)))

    abyss_crop = arr_late[406:1194, 806:1594].copy()
    floors.append(("floor_act10", abyss_crop))
    return floors


def quilt_horizontal_periodic(src: np.ndarray, overlap: int, feather: int = 12) -> np.ndarray:
    h, w, ch = src.shape
    tw = w - overlap
    left = src[:, :overlap, :]
    right = src[:, tw : tw + overlap, :]

    margin = feather + 4
    diff = np.sum((left.astype(np.float32) - right.astype(np.float32)) ** 2, axis=2)
    x_idx = np.arange(overlap)[None, :]
    center_bias = ((x_idx - overlap * 0.5) / (overlap * 0.5)) ** 2 * 180.0
    cost = diff + center_bias
    cost[:, :margin] = 1e12
    cost[:, overlap - margin :] = 1e12

    dp = cost.copy()
    back = np.zeros((h, overlap), dtype=np.int32)
    for y in range(1, h):
        prev = dp[y - 1]
        p_left = np.empty_like(prev)
        p_left[0] = 1e15
        p_left[1:] = prev[:-1]
        p_right = np.empty_like(prev)
        p_right[-1] = 1e15
        p_right[:-1] = prev[1:]
        choices = np.vstack([p_left, prev, p_right])
        best = np.argmin(choices, axis=0)
        dp[y] += choices[best, np.arange(overlap)]
        back[y] = best - 1

    seam = np.zeros(h, dtype=np.int32)
    seam[-1] = int(np.argmin(dp[-1]))
    for y in range(h - 2, -1, -1):
        seam[y] = np.clip(seam[y + 1] + back[y + 1, seam[y + 1]], margin, overlap - margin - 1)

    seam_f = ndimage.gaussian_filter1d(seam.astype(np.float32), sigma=3.0)
    t = np.clip((x_idx - (seam_f[:, None] - feather)) / (2.0 * feather), 0.0, 1.0)
    w_left = (0.5 - 0.5 * np.cos(np.pi * t))[..., None]
    blended = right * (1.0 - w_left) + left * w_left

    out = np.empty((h, tw, ch), dtype=np.float32)
    out[:, :overlap, :] = blended
    out[:, overlap:, :] = src[:, overlap:tw, :]
    return out


def synthesize_seamless_floor_tile(raw_crop: np.ndarray, out_size: int = 512) -> Image.Image:
    arr = raw_crop.astype(np.float32)
    lum = 0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]
    low = ndimage.gaussian_filter(lum, sigma=105.0, mode="reflect")
    mean_lum = float(np.mean(low))
    gain = np.clip((mean_lum / np.maximum(low, 8.0)) ** 0.55, 0.72, 1.38)
    leveled = np.clip(arr * gain[..., None], 0.0, 255.0)

    overlap = 136
    h_periodic = quilt_horizontal_periodic(leveled, overlap=overlap, feather=12)
    hv_periodic = np.transpose(
        quilt_horizontal_periodic(np.transpose(h_periodic, (1, 0, 2)), overlap=overlap, feather=12),
        (1, 0, 2),
    )
    pil = Image.fromarray(np.round(np.clip(hv_periodic, 0, 255)).astype(np.uint8), mode="RGB")
    return pil.resize((out_size, out_size), Image.Resampling.LANCZOS)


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

    shadow_band_h = 112 if "walk" in sprite_name else 28
    shadow_lum_max = 21.0 if "walk" in sprite_name else 16.0
    shadow_std_max = 2.9 if "walk" in sprite_name else 2.2
    floor_shadow = (yy >= bot_y - shadow_band_h) & (lum < shadow_lum_max) & (std_l < shadow_std_max) & (sat <= 7.5)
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
    elif sprite_name == "boss_act1":
        trim_structure = ndimage.binary_opening(lum >= 8.0, structure=DISK1)
        fg_sealed = fg_raw | ndimage.binary_closing(trim_structure, structure=DISK10)
    elif sprite_name == "boss_act3":
        censer_zone = (yy < top_y + int(0.36 * h_span)) & (xx < int(w * 0.42))
        censer_haze = censer_zone & (lum < 85.0) & (std_l < 11.0)
        ambient_haze = (lum < 18.0) & (std_l < 2.6)
        fg_clean = fg_raw & (~censer_haze) & (~ambient_haze)
        robe_structure = ndimage.binary_opening((lum >= 8.5) & (~censer_zone), structure=DISK1)
        fg_sealed = fg_clean | ndimage.binary_closing(robe_structure, structure=DISK20)
    elif sprite_name == "boss_act4":
        lava_haze = ((lum < 54.0) & (std_l < 6.0)) | ((yy >= bot_y - 36) & (lum < 62.0) & (std_l < 6.8))
        fg_clean = (lum > 14.0) & (~lava_haze)
        fire_spark = (arr_f[..., 0] > 65.0) & ((arr_f[..., 0] - arr_f[..., 2]) > 40.0)
        rock_structure = ndimage.binary_opening(fg_clean & (~fire_spark), structure=DISK2)
        fg_sealed = fg_clean | ndimage.binary_closing(rock_structure, structure=DISK5)
    elif sprite_name == "boss_act5":
        ice_floor = ((yy >= bot_y - 24) & (lum < 38.0) & (std_l < 4.6)) | ((lum < 22.0) & (std_l < 2.8))
        fg_clean = fg_raw & (~ice_floor)
        armor_structure = ndimage.binary_opening(lum >= 10.0, structure=DISK1)
        fg_sealed = fg_clean | ndimage.binary_closing(armor_structure, structure=DISK4)
    elif sprite_name == "boss_act6":
        sea_haze = (lum < 42.0) & (std_l < 5.0)
        fg_clean = (lum > 10.0) & (~sea_haze)
        trident_zone = (xx < int(w * 0.31)) & (yy < top_y + int(0.45 * h_span))
        body_structure = ndimage.binary_opening(fg_clean & (~trident_zone), structure=DISK1)
        fg_sealed = fg_clean | ndimage.binary_closing(body_structure, structure=DISK5)
    elif sprite_name == "boss_act7":
        spider_mist = (lum < 26.0) & (std_l < 3.4) & (sat < 14.0)
        fg_clean = (lum > 8.0) & (~spider_mist)
        silk_threads = (sat >= 15.0) & (lum >= 22.0)
        body_structure = ndimage.binary_opening(fg_clean & (~silk_threads), structure=DISK1)
        fg_sealed = fg_clean | ndimage.binary_closing(body_structure, structure=DISK4)
    elif sprite_name == "boss_act8":
        ash_floor = (yy >= bot_y - 24) & (lum < 28.0) & (std_l < 3.5)
        fg_clean = (lum > 7.5) & (~ash_floor)
        cape_structure = ndimage.binary_opening(lum >= 11.0, structure=DISK1)
        fg_sealed = fg_clean | ndimage.binary_closing(cape_structure, structure=DISK5)
    elif sprite_name == "boss_act9":
        sand_dust = ((lum < 24.0) & (std_l < 3.0)) | ((yy >= bot_y - 18) & (lum < 46.0) & (std_l < 4.2) & ( np.abs(xx - w * 0.5) > w * 0.16 ))
        fg_clean = (lum > 8.5) & (~sand_dust)
        stone_structure = ndimage.binary_opening(fg_clean, structure=DISK1)
        fg_sealed = fg_clean | ndimage.binary_closing(stone_structure, structure=DISK5)
    elif sprite_name == "boss_act10":
        cx_void = w * 0.5
        cy_void = top_y + h_span * 0.50
        radial_norm = np.hypot((xx - cx_void) / (w * 0.31), (yy - cy_void) / (h_span * 0.46))
        hood_face_void = (
            ((xx - cx_void) / (w * 0.088)) ** 2 + ((yy - (top_y + h_span * 0.165)) / (h_span * 0.115)) ** 2
        ) <= 1.0
        hood_and_torso_shell = ((radial_norm <= 0.62) & (yy >= top_y) & (lum >= 7.5)) | hood_face_void
        sealed_core = ndimage.binary_fill_holes(ndimage.binary_closing(hood_and_torso_shell, structure=DISK10))
        crisp_pages_and_tendrils = (
            ((sat >= 15.0) & (lum >= 24.0))
            | ((lum >= 48.0) & (std_l >= 5.5))
            | ((radial_norm <= 0.80) & (lum >= 18.0) & (std_l >= 4.6))
        ) & (yy >= pad + 8)
        void_structure = ndimage.binary_opening(sealed_core | crisp_pages_and_tendrils, structure=DISK1)
        fg_sealed = sealed_core | crisp_pages_and_tendrils | ndimage.binary_closing(void_structure, structure=DISK5)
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
    if "walk" in sprite_name:
        trapped_floor_shadow = (yy >= bot_y - 108) & (lum < 18.0) & (std_l < 2.7) & (sat <= 7.0)
        solid_mask = solid_mask & (~trapped_floor_shadow)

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

    if sprite_name == "boss_act3":
        censer_zone = (yy < top_y + int(0.32 * h_span)) & (xx < int(w * 0.38))
        warm = np.maximum(0.0, arr_f[..., 0] - arr_f[..., 2])
        smoke_rim = censer_zone & (lum < 90.0) & (std_l < 12.0)
        flame_a = np.clip((lum + 0.55 * warm - 38.0) / (115.0 - 38.0), 0.0, 1.0)
        alpha[smoke_rim] = np.minimum(alpha[smoke_rim], flame_a[smoke_rim])

    outside = ~solid_mask
    if sprite_name in ("boss_act3", "boss_act4"):
        warm = np.maximum(0.0, arr_f[..., 0] - arr_f[..., 2])
        fire_glow = np.clip((lum + 0.6 * warm - 58.0) / (155.0 - 58.0), 0.0, 0.86)
        dist_out = ndimage.distance_transform_edt(~solid_mask)
        near_body = np.clip(1.0 - dist_out / 22.0, 0.0, 1.0)
        alpha[outside] = np.maximum(alpha[outside], fire_glow[outside] * near_body[outside])
    elif sprite_name == "boss_act6":
        eff_lum = lum + 0.5 * sat
        dist_out = ndimage.distance_transform_edt(~solid_mask)
        outside_alpha = np.clip((eff_lum - 42.0) / (82.0 - 42.0), 0.0, 1.0) * np.clip(1.0 - dist_out / 5.0, 0.0, 1.0)
        alpha[outside] = np.maximum(alpha[outside], outside_alpha[outside])
    elif sprite_name == "boss_act10":
        dist_out = ndimage.distance_transform_edt(~solid_mask)
        near_a = np.clip(1.0 - dist_out / 34.0, 0.0, 1.0)
        eff_lum = lum + 0.85 * sat
        smoke_a = np.clip((eff_lum - 16.0) / (78.0 - 16.0), 0.0, 0.88) * (near_a ** 0.75)
        edge_top = np.clip((yy - (pad + 2)) / 26.0, 0.0, 1.0)
        edge_bot = np.clip(((h - pad - 2) - yy) / 18.0, 0.0, 1.0)
        edge_x = np.clip(np.minimum(xx - (pad + 2), (w - pad - 2) - xx) / 22.0, 0.0, 1.0)
        border_fade = edge_top * edge_bot * edge_x
        alpha[outside] = np.maximum(alpha[outside], smoke_a[outside] * border_fade[outside])
        alpha = alpha * np.where(solid_mask & (dist_in > 4.0), 1.0, np.maximum(0.15, border_fade))
    elif sprite_name in ("boss_act7", "boss_act9"):
        dist_out = ndimage.distance_transform_edt(~solid_mask)
        near_a = np.clip(1.0 - dist_out / 7.0, 0.0, 1.0)
        eff_lum = lum + 0.75 * sat
        outside_alpha = np.clip((eff_lum - 24.0) / (78.0 - 24.0), 0.0, 0.85) * near_a
        if sprite_name == "boss_act7":
            silk_glow = np.clip((lum + 1.1 * sat - 28.0) / 42.0, 0.0, 0.92) * np.clip(1.0 - dist_out / 18.0, 0.0, 1.0)
            outside_alpha = np.maximum(outside_alpha, silk_glow)
        alpha[outside] = np.maximum(alpha[outside], outside_alpha[outside])
    else:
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

    # Horizontal spine center: for walk cycles, use head + thick core body distance transform
    # so billowing cloak tails and extended swords never pull the character off-axis.
    if category == "walk":
        hy0 = y_min + int(0.04 * bbox_h)
        hy1 = max(hy0 + 1, y_min + int(0.20 * bbox_h))
        head_band = rgba[hy0:hy1, :, 3] >= 160
        h_xs = np.where(head_band)[1]
        head_cx = float(np.median(h_xs)) if len(h_xs) else 0.5 * (x_min + x_max)

        filled = ndimage.binary_fill_holes(ndimage.binary_closing(rgba[..., 3] >= 150, iterations=2))
        dt_core = ndimage.distance_transform_edt(filled)
        cy_band0 = y_min + int(0.08 * bbox_h)
        cy_band1 = max(cy_band0 + 1, y_min + int(0.80 * bbox_h))
        weights = np.maximum(0.0, dt_core[cy_band0:cy_band1, :] - 14.0) ** 2
        if float(weights.sum()) > 0.0:
            x_grid = np.arange(rgba.shape[1], dtype=np.float32)[None, :]
            spine_cx = float((weights * x_grid).sum() / weights.sum())
        else:
            spine_cx = head_cx
        torso_cx = 0.5 * head_cx + 0.5 * spine_cx
    else:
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
    cols = 8
    rows = max(1, (len(saved_paths) + cols - 1) // cols)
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

    for name, raw_floor in slice_raw_floors():
        tile = synthesize_seamless_floor_tile(raw_floor, out_size=512)
        out_path = OUT_DIR / f"{name}.jpg"
        tile.save(out_path, format="JPEG", quality=90, subsampling=0, optimize=True)
        sz = out_path.stat().st_size
        total_bytes += sz
        manifest[name] = {
            "file": f"{name}.jpg",
            "width": tile.width,
            "height": tile.height,
            "bytes": sz,
        }
        print(f"  {name:20s} -> {tile.width}x{tile.height} ({sz / 1024:.1f} KB)")

    if os.environ.get("SPRITE_QA_OUT"):
        build_qa_sheet(saved)
        print(f"QA sheet written to: {QA_OUT_PATH}")
    floor_count = sum(1 for v in manifest.values() if str(v.get("file", "")).endswith(".jpg"))
    print(
        f"Total sprites: {len(saved)} + {floor_count} floors, Total asset size: {total_bytes / 1024:.1f} KB ({total_bytes / (1024*1024):.2f} MB)"
    )
    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
