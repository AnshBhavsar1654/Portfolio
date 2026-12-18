"""Pack the diffuse and resolved components of the NASA SVS celestial flux data."""

import numpy as np
import OpenEXR
from PIL import Image
from scipy.ndimage import map_coordinates, maximum_filter, gaussian_filter1d

from cog import fetch

BASE = "https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004800/a004851"


def load(layer, cache):
    name = f"{layer}_2020_4k.exr"
    data = fetch(f"{BASE}/{name}", cache / name)
    with OpenEXR.File(str(data)) as source:
        return source.channels()["RGB"].pixels.astype("f")


def octahedral(sky, side):
    """Store flux by direction without the singularities at the celestial poles."""
    height, width, _ = sky.shape
    for i in range(height):
        # Smooth only the compressed longitude dimension near the poles.
        sigma = min(24., .42 / np.sin(np.pi * (i + .5) / height))
        if sigma > .55:
            sky[i] = gaussian_filter1d(sky[i], sigma, axis=0, mode="wrap")
    result = np.empty((side, side, 3), "uint8")
    axis = (np.arange(side, dtype="f") + .5) * (2 / side) - 1
    for row in range(0, side, 128):
        x, y = np.meshgrid(axis, axis[row:row + 128])
        z = 1 - abs(x) - abs(y)
        x, y = np.where(z < 0, (1 - abs(y)) * np.sign(x), x), np.where(z < 0, (1 - abs(x)) * np.sign(y), y)
        ra = np.arctan2(y, x)
        dec = np.arctan2(z, np.hypot(x, y))
        u = (.5 - ra / (2 * np.pi)) * width - .5
        v = (.5 - dec / np.pi) * height - .5
        for c in range(3):
            band = map_coordinates(sky[:, :, c], [v, u], order=1, mode="nearest")
            result[row:row+128, :, c] = np.rint(255 * np.cbrt(band))
    return result


def build_stars(cache, target):
    # The diffuse catalog is in linear RGB radiance. A cube root leaves
    # enough precision in the dark dust lanes after WebP quantization.
    sky = load("milkyway", cache)
    diffuse = octahedral(np.clip(sky, 0, 1), 2048)
    Image.fromarray(diffuse).save(target / "galaxy.webp", quality=83, method=6)
    # Keep the strongest local Hipparcos/Tycho maximum in each angular bin.
    # RG stores the subcell direction. B stores compressed flux.
    light = load("hiptyc", cache).mean(axis=2)
    i, j = np.where((light == maximum_filter(light, 3)) & (light > .012))
    flux = light[i, j]
    dec = (.5 - (i + .5) / light.shape[0]) * np.pi
    ra = (.5 - (j + .5) / light.shape[1]) * 2 * np.pi
    x, y, z = np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)
    scale = abs(x) + abs(y) + abs(z)
    x, y = x / scale, y / scale
    x, y = np.where(z < 0, (1 - abs(y)) * np.sign(x), x), np.where(z < 0, (1 - abs(x)) * np.sign(y), y)
    u, v = (x + 1) * 256, (y + 1) * 256
    s, t = u.astype(int), v.astype(int)
    # Resolve coincident samples deterministically.
    order = np.argsort(-flux, kind="stable")
    _, first = np.unique((s + 512*t)[order], return_index=True)
    keep = order[first]
    stars = np.zeros((512, 512, 3), "uint8")
    points = np.stack([u - s, v - t, np.sqrt(flux)], axis=-1)
    stars[t[keep], s[keep]] = np.rint(points[keep] * 255)
    print(len(keep), "catalogued star maxima")
    Image.fromarray(stars).save(target / "stars.png", optimize=True)
