"""Fetch only intersecting full-resolution blocks of public cloud-optimized GeoTIFFs."""

import hashlib
import math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from time import sleep

import rasterio
import requests
from rasterio.warp import transform_bounds
from rasterio.windows import Window, from_bounds


def fetch(url: str, target: Path, byte_range=None):
    if target.exists() and target.stat().st_size and (
        byte_range is None or target.stat().st_size == byte_range[1]
    ):
        return target
    target.parent.mkdir(exist_ok=True, parents=True)
    headers = {}
    if byte_range:
        start, size = byte_range
        headers["Range"] = f"bytes={start}-{start + size - 1}"
    for attempt in range(4):
        try:
            result = requests.get(url, headers=headers, timeout=(12, 60))
            result.raise_for_status()
            if byte_range and (
                result.status_code != 206
                or not result.headers.get("Content-Range", "").startswith(
                    f"bytes {start}-{start + size - 1}/"
                )
                or len(result.content) != size
            ):
                raise ValueError(f"Invalid range {byte_range} from {url}")
            tmp = target.with_suffix(".part")
            tmp.write_bytes(result.content)
            tmp.replace(target)
            return target
        except (requests.RequestException, ValueError):
            if attempt == 3:
                raise
            sleep(2**attempt)


def read_cog(url: str, bounds, cache: Path):
    """Read band 1 inside WGS84 bounds with padding for later reprojection."""
    directory = cache / hashlib.sha256(url.encode()).hexdigest()[:20]
    header = fetch(url, directory / "header", (0, 65536))
    with rasterio.open(header) as src:
        area = from_bounds(
            *transform_bounds("EPSG:4326", src.crs, *bounds), src.transform
        )
        left = max(0, math.floor(area.col_off) - 3)
        top = max(0, math.floor(area.row_off) - 3)
        width = min(src.width, math.ceil(area.col_off + area.width) + 3) - left
        height = min(src.height, math.ceil(area.row_off + area.height) + 3) - top
        if min(width, height) <= 0:
            raise ValueError(f"Bounds outside {url}")
        window = Window(left, top, width, height)
        rows, cols = src.block_shapes[0]
        blocks = []
        for j in range(top // rows, math.ceil((top + height) / rows)):
            for i in range(left // cols, math.ceil((left + width) / cols)):
                offset, size = (
                    int(src.get_tag_item(f"BLOCK_{key}_{i}_{j}", "TIFF", bidx=1))
                    for key in ("OFFSET", "SIZE")
                )
                if offset and size:
                    blocks.append((offset, size))

    def download(block):
        return fetch(url, directory / str(block[0]), block)

    # Keep the original GDAL metadata and offsets without downloading overviews,
    # neighboring valleys, or the rest of a 100 km Sentinel granule.
    with TemporaryDirectory(dir=cache) as folder:
        path = Path(folder) / "crop.tif"
        with ThreadPoolExecutor(6) as pool, path.open("wb") as dest:
            dest.write(header.read_bytes())
            for (offset, _), data in zip(blocks, pool.map(download, blocks)):
                dest.seek(offset)
                dest.write(data.read_bytes())
        with rasterio.open(path) as src:
            return src.read(1, window=window, masked=True), src.window_transform(window), src.crs


def dem_url(lat: int, lon: int):
    key = f"Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM"
    return f"https://copernicus-dem-30m.s3.amazonaws.com/{key}/{key}.tif"


def sentinel_url(item: str, band: str):
    _, tile, date, _, _ = item.split("_")
    return (
        "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/"
        f"{tile[:2]}/{tile[2]}/{tile[3:]}/{date[:4]}/{int(date[4:6])}/{item}/{band}.tif"
    )
