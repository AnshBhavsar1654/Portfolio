"""Build repeatable, tiled shader inputs from Poly Haven's CC0 scans."""

from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

from cog import fetch

SOURCE = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k"


def pack(name, size, cache, target):
    def load(tag):
        filename = f"{name}_{tag}_1k.jpg"
        path = fetch(f"{SOURCE}/{name}/{filename}", cache / filename)
        with Image.open(path) as image:
            return np.asarray(image.resize((size, size), Image.Resampling.LANCZOS), np.float32) / 255

    with ThreadPoolExecutor(5) as pool:
        color, ao, disp, normal, rough = pool.map(load, ["diff", "ao", "disp", "nor_gl", "rough"])
    # Store tangent X/Y in RG. Recenter the scan to avoid a net tilt when tiled.
    slopes = normal[:, :, :2] - normal[:, :, :2].mean(axis=(0, 1))
    albedo = color @ np.array([0.2126, 0.7152, 0.0722])
    value = (albedo / albedo.mean()) * (ao / ao.mean()) ** 0.48
    # Preserve the scanned relief and its correlation with cavities. Six bits
    # suffice for roughness when combined with the material's base response.
    value *= 0.5 + 0.44 * (disp - 0.5)
    packed = np.dstack((slopes + 0.5, value, np.round(rough * 63) / 63))
    texels = np.round(np.clip(packed, 0, 1) * 255).astype("uint8")
    Image.fromarray(texels).save(target / f"{name}.webp", quality=90, method=6)


def weather(target):
    # Periodic scalar fields shared by cirrus, valley mist, ripples and dust.
    rng = np.random.default_rng(8391)
    size = 512
    noise = rng.standard_normal((size, size))
    layers = []
    for scale in (32, 8, 2, 1):
        layer = gaussian_filter(noise, scale, mode="wrap")
        layers.append(layer / layer.std())
    fine = rng.standard_normal((size, size))
    clouds = sum(layer * w for layer, w in zip(layers, (0.56, 0.37, 0.24, 0.16)))
    packed = np.dstack((clouds, layers[2] * 0.58 + fine * 0.26, layers[0] * 0.64))
    data = np.clip(128 + packed * 53, 0, 255).astype("uint8")
    Image.fromarray(data).save(target / "weather.webp", quality=90, method=6)


def build_materials(cache, target):
    for name, size in [("cliff_side", 512), ("aerial_rocks_04", 512), ("snow_02", 256)]:
        pack(name, size, cache, target)
    weather(target)
    name = 'rock_face_disp_1k.jpg'
    return fetch(f"{SOURCE}/rock_face/{name}", cache / name)
