"""Bake local metre grids and material masks. No network access at runtime."""

import argparse
import gzip
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from rasterio import Affine
from rasterio.warp import Resampling, reproject, transform, transform_bounds
from scipy import ndimage as ndi

from cog import dem_url, read_cog, sentinel_url
from materials import build_materials
from relief import relief, fluting, moraine
from stars import build_stars

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / "src" / "content" / "mountains.json"
OUTPUT = ROOT / "public" / "landscape"


def pixel_grid(width, height, spacing):
    return Affine(spacing, 0, -width * spacing / 2, 0, -spacing, height * spacing / 2)


def project(raster, crs, matrix, shape, method=Resampling.bilinear):
    pixels, affine, source = raster
    field = np.empty(shape, np.float32)
    reproject(
        pixels.astype("float32").filled(np.nan),
        field,
        src_crs=source,
        src_transform=affine,
        src_nodata=np.nan,
        dst_crs=crs,
        dst_transform=matrix,
        dst_nodata=np.nan,
        resampling=method,
    )
    return field


def elevation(bounds, cache):
    west, south, east, north = bounds
    sources = [
        read_cog(dem_url(lat, lon), bounds, cache)
        for lat in range(math.floor(south), math.ceil(north))
        for lon in range(math.floor(west), math.ceil(east))
    ]
    # Mosaic the native 1 arc second point samples before resampling so that
    # the cubic stencil crosses the tile edges (especially 28 N) intact.
    step = sources[0][1].a
    if not all(abs(t.a - step) < 1e-10 and abs(t.e + step) < 1e-10 for _, t, _ in sources):
        raise ValueError("The source GLO-30 tiles do not share a sampling interval")
    left = min(t.c for _, t, _ in sources)
    top = max(t.f for _, t, _ in sources)
    right = max(t.c + step * a.shape[1] for a, t, _ in sources)
    bottom = min(t.f - step * a.shape[0] for a, t, _ in sources)
    mosaic = np.full((round((top - bottom) / step), round((right - left) / step)), np.nan, "f")
    for tile, affine, _ in sources:
        x, y = round((affine.c - left) / step), round((top - affine.f) / step)
        mosaic[y:y + tile.shape[0], x:x + tile.shape[1]] = tile.filled(np.nan)
    return np.ma.masked_invalid(mosaic), Affine(step, 0, left, 0, -step, top), "EPSG:4326"


def fill_small_voids(field):
    holes = ~np.isfinite(field) | (field < 1)
    if not holes.any():
        return field
    distances, nearest = ndi.distance_transform_edt(holes, return_indices=True)
    if distances.max() > 4 or holes.mean() > 0.001:
        raise ValueError("Missing coverage. Refusing to fabricate terrain.")
    field[holes] = field[tuple(nearest[:, holes])]
    field[holes] = ndi.gaussian_filter(field, 1)[holes]
    return field


def visibility(field, cell):
    """Integrate blocked sky in eight azimuths over local ribs and distant ridges."""
    pad = 64
    height, width = field.shape
    padded = np.pad(field, pad, mode="edge")
    blocked = np.zeros_like(field)
    for az in np.arange(8) * np.pi / 4:
        horizon = np.zeros_like(field)
        for radius in (1, 2, 4, 8, 16, 32, 64):
            x, y = round(np.sin(az) * radius), round(np.cos(az) * radius)
            neighbor = padded[pad+y:pad+y+height, pad+x:pad+x+width]
            slope = (neighbor - field) / (cell * math.hypot(x, y))
            np.maximum(horizon, slope, out=horizon)
        blocked += horizon / np.sqrt(1 + horizon**2)
    return np.clip(1 - blocked / 8, 0, 1)


def surface(peak, field, crs, bounds, cache):
    cols, rows, cell = peak["grid"]
    scale = 3 if "lake" in peak else 2
    matrix = pixel_grid(cols * scale, rows * scale, cell / scale)
    shape = (rows * scale, cols * scale)
    ao = ndi.zoom(visibility(field, cell), (shape[0] / field.shape[0], shape[1] / field.shape[1]), order=1)
    item = peak.get("sentinel")
    if item:
        def band(key):
            data = read_cog(sentinel_url(item, key), bounds, cache)
            return project(data, crs, matrix, shape)

        green, swir = band("B03"), band("B11")
        good = np.isfinite(green) & np.isfinite(swir) & (green > 0) & (swir > 0)
        if good.mean() < 0.97:
            raise ValueError(f"Insufficient Sentinel-2 coverage for {peak['name']}")
        # Earth Search has already applied the radiometric offsets. Ratio
        # indices cancel the common reflectance scale. Reduce shadow errors.
        green = np.where(good, green, 1000)
        swir = np.where(good, swir, 1000)
        ndsi = (green - swir) / (green + swir + 100)
        snow = np.clip((ndsi - 0.17) * 2.05, 0, 1)
        strength = np.clip((green - 130) / 1100, 0, 1)
        snow *= 0.4 + 0.6 * strength
        # Suppress illumination at scales larger than ~60 m. The original RGB
        # image is never used as albedo, so sunrise shadows can move freely.
        log = np.log(green + 260)
        detail = np.clip(0.5 + (log - ndi.gaussian_filter(log, 55 * scale / cell)) * 0.66, 0, 1)
        snow = np.where(good, snow, 0.5)
    else:
        snow = detail = np.full(shape, 0.5, "f")
    data = np.rint(np.dstack((snow, detail, ao)) * 255).astype("uint8")
    Image.fromarray(data).save(OUTPUT / (peak["terrain"] + ".webp"), quality=90, method=5)


def local(crs, lat, lon):
    east, north = transform("EPSG:4326", crs, [lon], [lat])
    return [round(east[0], 2), round(-north[0], 2)]


def lake_inset(peak, crs, raster, cache):
    """An inlaid, denser grid. Infer underwater depths only inside the observed lake."""
    lat, lon, water = peak["lake"]
    x, z = local(crs, lat, lon)
    cell = peak["grid"][2]
    x, z = (round(v / (cell * 2)) * cell * 2 for v in (x, z))
    extent, step = cell * 20, cell / 6
    bounds = transform_bounds(crs, "EPSG:4326", x - extent, -z - extent, x + extent, -z + extent)
    n = round(extent * 2 / step) + 1
    matrix = Affine.translation(x, -z) * pixel_grid(n, n, step)
    dem = project(raster, crs, matrix, (n, n), Resampling.cubic)

    def band(key):
        return project(read_cog(sentinel_url(peak["sentinel"], key), bounds, cache), crs, matrix, (n, n))

    green, nir = band("B03"), band("B08")
    ndwi = (green - nir) / (green + nir + 1)
    surface = ndi.binary_closing((ndwi > 0.25) & (abs(dem - water) < 12), iterations=2)
    groups, _ = ndi.label(surface)
    lake = groups[n // 2, n // 2]
    if not lake:
        raise ValueError("The lake seed is outside the satellite water mask")
    surface = ndi.binary_fill_holes(groups == lake)
    signed = (ndi.distance_transform_edt(surface) - ndi.distance_transform_edt(~surface)) * step
    bed = water - np.clip(signed * 0.19, 0, 27)
    # Account for metre-scale height variation on the nominally flat water
    # returns and blend back into the measured shore within a few DEM cells.
    bank = np.maximum(dem, water + np.minimum(-signed * 0.085, 3.8))
    fade = np.clip((signed + 70) / 42, 0, 1)
    adjusted = dem + (np.where(surface, bed, bank) - dem) * fade
    displaced = relief(adjusted, step, 1.65, 692)
    adjusted += (displaced - adjusted) * np.clip((-signed - 3) / 36, 0, 1)
    print("Water area", round(surface.sum() * step**2 / 1e6, 3), "sq km")
    return {"x": x, "z": z, "level": water, "size": n, "cell": step}, adjusted


def skyline(field, origin, focus, cell):
    """Perspective sampling of the visible horizon for the atlas index."""
    x, y, z = origin
    bearing = math.atan2(focus[0] - x, z - focus[2])
    lateral = np.linspace(-0.59, 0.59, 65)[:, None]
    distance = np.arange(2 * cell, max(field.shape) * cell * 1.42, cell * 0.5)
    u = x + (math.sin(bearing) + lateral * math.cos(bearing)) * distance
    v = z + (lateral * math.sin(bearing) - math.cos(bearing)) * distance
    row = v / cell + (field.shape[0] - 1) / 2
    col = u / cell + (field.shape[1] - 1) / 2
    heights = ndi.map_coordinates(field, [row, col], order=1, cval=np.nan)
    ridge = np.nanmax((heights - y) / distance, axis=1)
    # Independent scales fit the different scenes into small line drawings.
    samples = np.rint(2 + (ridge.max() - ridge) * 23 / max(0.1, np.ptp(ridge)))
    return "M" + " ".join(f"{i} {round(n)}" for i, n in enumerate(samples))


def build(peak, cache):
    lat, lon = peak["center"]
    crs = f"+proj=aeqd +lat_0={lat} +lon_0={lon} +datum=WGS84 +units=m +no_defs"
    cols, rows, cell = peak["grid"]
    w, h = (cols / 2 + 1) * cell, (rows / 2 + 1) * cell
    bounds = transform_bounds(crs, "EPSG:4326", -w, -h, w, h)
    print("Baking", peak["name"], bounds, flush=True)
    raster = elevation(bounds, cache)
    field = fill_small_voids(project(
        raster, crs, pixel_grid(cols + 1, rows + 1, cell), (rows + 1, cols + 1), Resampling.cubic
    ))
    summit = local(crs, peak["latitude"], peak["longitude"])
    px, pz = round(summit[0] / cell + cols / 2), round(summit[1] / cell + rows / 2)
    radius = math.ceil(750 / cell)
    if min(px, pz, cols - px, rows - pz) < radius:
        raise ValueError("Summit outside terrain")
    vicinity = field[pz-radius:pz+radius+1, px-radius:px+radius+1].copy()
    j, i = np.ogrid[-radius:radius+1, -radius:radius+1]
    vicinity[i*i + j*j > radius*radius] = -np.inf
    error = float(vicinity.max()) - peak["elevation"]
    print("Highest return within summit window", round(vicinity.max()), "residual", round(error), "m")
    # Makalu's radar return is 242 m below its published summit. Retain the
    # measured surface and reject larger mismatches, including wrong tiles.
    if abs(error) > 0.03 * peak["elevation"]:
        raise ValueError("Verify the summit or data source")
    iy, ix = np.unravel_index(vicinity.argmax(), vicinity.shape)
    # Use the highest measured point near the published coordinate for aiming.
    # Never inflate an averaged DEM cell to the surveyed summit height.
    focus = [(px + int(ix) - radius - cols / 2) * cell, round(float(vicinity.max())), (pz + int(iy) - radius - rows / 2) * cell]
    region = {
        "grid": peak["grid"],
        "focus": focus,
        "camera": local(crs, *peak["camera"][:2]),
    }
    x, z = region["camera"]
    alt = peak["camera"][2]
    if abs(x) >= cols * cell / 2 or abs(z) >= rows * cell / 2:
        raise ValueError("Camera outside terrain")
    ground = ndi.map_coordinates(field, [[z/cell + rows/2], [x/cell + cols/2]])[0]
    if "lake" not in peak and alt < ground + 50:
        raise ValueError("Camera too close to the surface")
    layers = [relief(field, cell, 12, 1723)]
    if "lake" in peak:
        region["lake"], inset = lake_inset(peak, crs, raster, cache)
        layers.append(inset)
        region["shore"], shore = moraine(region["lake"], inset, region["camera"], focus)
        layers.append(shore)
    surface(peak, field, crs, bounds, cache)
    meta = json.dumps(region, separators=(",", ":")).encode()
    header = b"DEM1" + struct.pack("<I", len(meta)) + meta
    body = bytearray()
    for index, data in enumerate(layers):
        # Preserve 1/4 m on the DEM. The near bank needs finer precision,
        # encoded relative to the water surface in units of 1/512 m.
        levels = (data - region["lake"]["level"] + 64) * 512 if index == 2 else data * 4
        if levels.min() < 0 or levels.max() > 65535:
            raise ValueError("Height does not fit packed range")
        values = np.rint(levels).astype("<u2")
        body.extend(np.diff(values, axis=1, prepend=np.zeros_like(values[:, :1])).astype("<u2").tobytes())
    output = OUTPUT / (peak["terrain"] + ".dem")
    output.write_bytes(gzip.compress(header + body, compresslevel=9, mtime=0))
    print(output.name, output.stat().st_size, region, flush=True)
    return skyline(layers[0], (x, alt, z), focus, cell)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("regions", nargs="*", help="Only bake these terrain identifiers")
    parser.add_argument("--materials", action="store_true", help="Also build shared surface maps")
    parser.add_argument("--cache", type=Path, default=Path.home() / ".cache" / "eight-thousanders")
    args = parser.parse_args()
    peaks = json.loads(REGISTRY.read_text(encoding="utf-8"))
    OUTPUT.mkdir(exist_ok=True, parents=True)
    if args.materials:
        scan = build_materials(args.cache, OUTPUT)
        build_stars(args.cache, OUTPUT)
        fluting(scan, OUTPUT)
    if set(args.regions).difference(peak["terrain"] for peak in peaks):
        parser.error("Unknown region")
    profiles_path = REGISTRY.with_name("mountain-profiles.json")
    profiles = {}
    if args.regions and profiles_path.exists():
        profiles = json.loads(profiles_path.read_text(encoding="utf-8"))
    for peak in peaks:
        if not args.regions or peak["terrain"] in args.regions:
            profiles[peak["terrain"]] = build(peak, args.cache)
    profiles_path.write_text(json.dumps(profiles, indent=2, sort_keys=True) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
