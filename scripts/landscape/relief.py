"""Slope-dependent drainage and small rock facets for the DEM and surface material."""

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates


def drainage(heights, grade=0, iterations=13):
    """Route run-off to the downhill neighbors, weighting by local slope."""
    shifts = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    falls = []
    for y, x in shifts:
        drop = heights - np.roll(heights, (-y, -x), (0, 1)) + grade * y
        falls.append(np.maximum(0, drop) ** 2)
    total = np.maximum(sum(falls), 1e-6)
    weights = [fall / total for fall in falls]
    flow = np.ones_like(heights)
    for _ in range(iterations):
        flow = 1 + sum(
            np.roll(flow * weight, shift, (0, 1))
            for weight, shift in zip(weights, shifts)
        )
    return np.log(flow)


def relief(heights, spacing, limit, seed):
    """Sub-cell displacement only. Leave flat water and the outer border alone."""
    rng = np.random.default_rng(seed)
    dz, dx = np.gradient(heights / spacing)
    grade = np.hypot(dz, dx)
    broken = np.clip(grade * 2.6, 0, 1)
    # Restore some contrast lost to filtering the DSM at ridge crests.
    sharp = heights - blur(heights, 1.45)
    fracture = rng.standard_normal(heights.shape).astype("f")
    creases = drainage(heights / spacing + fracture * .12)
    gullies = blur(creases, 1.65) - creases
    delta = sharp * .69 + spacing * (.092 * gullies + .044 * fracture)
    delta *= broken
    delta[:2, :] = delta[-2:, :] = delta[:, :2] = delta[:, -2:] = 0
    return heights + np.clip(delta, -limit, limit)


def fluting(path, target):
    """Erode a repeatable patch of the scanned rock down a unit slope.

    R and G store gradients across/down the fall line, B stores the local
    height residual. Derivatives use periodic boundaries to match GPU repeat.
    """
    with Image.open(path) as image:
        raw = np.asarray(image.resize((768, 768)), dtype="f") / 255
    rng = np.random.default_rng(7823)
    ground = np.zeros_like(raw)
    for sigma, amplitude in [(48, 16), (21, 8), (9, 4.3), (4, 2.3), (1.9, 1), (.6, .36)]:
        shape = blur(rng.standard_normal(raw.shape, dtype="f"), (1.65 * sigma, sigma), mode="wrap")
        ground += amplitude * (np.abs(shape / shape.std()) - .7)
    ground += 9 * (raw - .5)
    for i in range(6):
        flow = drainage(ground, 1.24, 18)
        erosion = (flow - blur(flow, 4., mode="wrap")) * (.45 + .45 * raw)
        ground -= .89 * erosion
        ground = blur(ground, .61, mode="wrap")
    across, down = [
        (np.roll(ground, 1, ax) - np.roll(ground, -1, ax)) * .5
        for ax in (1, 0)
    ]
    prominence = ground - blur(ground, 11, mode="wrap")
    relief_map = np.dstack([across * 69, down * 84, prominence * 20])
    pixels = np.clip(128 + relief_map, 0, 255).astype("uint8")
    Image.fromarray(pixels).save(target / "drainage.webp", quality=94, method=6)


def moraine(lake, values, camera, focus):
    """Sub-grid detail on a short stretch of bank near the lakeside camera.

    The 10 m NDWI observation constrains location. The grit, boulders and
    exact waterline are artistic detail, not individual surveyed features.
    """
    rng = np.random.default_rng(1399)
    direction = np.array(focus)[::2] - camera
    center = np.array(camera) + direction / np.linalg.norm(direction) * 14
    x, z = (int(round(v / 10) * 10) for v in center)
    extent, step = 20, .125
    axis = np.arange(-extent, extent + step / 2, step)
    xx, zz = np.meshgrid(axis, axis)
    u = (x + xx - lake["x"]) / lake["cell"] + (lake["size"] - 1) / 2
    v = (z + zz - lake["z"]) / lake["cell"] + (lake["size"] - 1) / 2
    if min(u.min(), v.min(), lake["size"] - u.max(), lake["size"] - v.max()) < 1:
        raise ValueError("Shoreline detail outside lake inset")
    bank = map_coordinates(values, [v, u], order=3) - lake["level"]
    blend = np.clip((extent - np.maximum(abs(xx), abs(zz))) / 4, 0, 1)
    land = np.clip((bank + 1.45) / 1.25, 0, 1)
    surface = bank.copy()
    for scale, weight in ((8, .16), (2.8, .075), (.55, .046)):
        relief = blur(rng.standard_normal(bank.shape), scale)
        surface += relief / relief.std() * weight
    # Eroded, fractured blocks. Randomly tilted planes trim the facets.
    for count, radius in ((48, 1.06), (290, .46), (2250, .19)):
        for _ in range(count):
            i, j = rng.integers(20, len(axis) - 20, size=2)
            if bank[i, j] < -1.1:
                continue
            r = radius * rng.uniform(.45, 1.4)
            angle = rng.random() * np.pi
            size = int(np.ceil(1.02 * r / step))
            area = np.s_[i-size:i+size+1, j-size:j+size+1]
            a = (xx[area] - xx[i, j]) / r
            b = (zz[area] - zz[i, j]) / r
            u = a * np.cos(angle) - b * np.sin(angle)
            v = (a * np.sin(angle) + b * np.cos(angle)) * rng.uniform(1.1, 2.1)
            d = np.abs(u)**3 + np.abs(v)**3
            h = np.cbrt(np.maximum(0, 1 - d)) * rng.uniform(.5, 1.05)
            for _ in range(3):
                h = np.minimum(h, rng.uniform(.4, .95) + u * rng.normal(0, .35) + v * rng.normal(0, .45))
            rock = surface[i, j] + r * (h - .23)
            surface[area] = np.where(d < 1, np.maximum(rock, surface[area]), surface[area])
    bed = bank + (surface - bank) * land * blend
    return {"x": x, "z": z, "size": len(axis), "cell": step}, lake["level"] + bed
