"""Cut the official orthophoto into 5 m ground tiles for the whole island.

PNOA-MA (CC BY 4.0 scne.es), web level 15, about 4.2 m per pixel. The tiles
follow the local grid of the game: 2560 m and 512 pixels each. Sources stay in
.cache/orto/t15, outside the repository.
Usage: .venv/bin/python geo/aerial.py [--fetch]
"""

from concurrent.futures import ThreadPoolExecutor
import gzip
import hashlib
import json
import math
from pathlib import Path
import sys
import threading
import time

import numpy as np
import rasterio as rio
from pyproj import Transformer
import requests
from scipy.ndimage import binary_dilation, distance_transform_edt
from scipy.ndimage import gaussian_filter, map_coordinates

raw = Path(".cache/orto/t15")
raw.mkdir(parents=True, exist_ok=True)
out = Path("public/aerial")
out.mkdir(exist_ok=True)
side, pixels = 2560, 512
level = 15
turn = 2 * math.pi * 6378137
step = turn / 2**level
project = Transformer.from_crs(4083, 3857, always_xy=True).transform
height = np.frombuffer(
    gzip.decompress(Path("public/world/height.bin").read_bytes()), "<u2"
).reshape(2241, 2241)
# 25 m samples. Keep a strip of sea around the coast.
land = binary_dilation(height > 0, iterations=6)
offshore = distance_transform_edt(height == 0) * 25
water = np.array([24, 52, 66])[:, None, None]


def web(x, z):
    e, n = project(410000 + np.asarray(x), 3120000 - np.asarray(z))
    return (e + turn / 2) / step * 256, (turn / 2 - n) / step * 256


tiles = []
for i in range(22):
    for j in range(22):
        k = side // 25
        if land[
            j * side // 25 : (j + 1) * side // 25 + 1,
            i * side // 25 : (i + 1) * side // 25 + 1,
        ].any():
            tiles.append((i, j))
needed = set()
rows, cols = np.nonzero(land)
X, Y = web(cols * 25.0, rows * 25.0)
for dx in (-8, 8):
    for dy in (-8, 8):
        needed |= set(zip(((X + dx) // 256).astype(int), ((Y + dy) // 256).astype(int)))
needed = {(int(c), int(r)) for c, r in needed}
local = threading.local()


def fetch(tile):
    c, r = tile
    path = raw / f"{c}_{r}.jpg"
    if path.exists():
        return 0
    if not hasattr(local, "session"):
        local.session = requests.Session()
        local.session.headers["User-Agent"] = "orthophoto-check/1.0"
    for attempt in range(4):
        try:
            answer = local.session.get(
                "https://www.ign.es/wmts/pnoa-ma",
                params={
                    "SERVICE": "WMTS",
                    "REQUEST": "GetTile",
                    "VERSION": "1.0.0",
                    "LAYER": "OI.OrthoimageCoverage",
                    "STYLE": "default",
                    "FORMAT": "image/jpeg",
                    "TILEMATRIXSET": "GoogleMapsCompatible",
                    "TILEMATRIX": level,
                    "TILEROW": r,
                    "TILECOL": c,
                },
                timeout=30,
            )
            if answer.ok and answer.headers.get("content-type", "").startswith(
                "image/"
            ):
                part = path.with_suffix(".part")
                part.write_bytes(answer.content)
                part.replace(path)
                return len(answer.content)
        except requests.RequestException:
            pass
        time.sleep(3 * (attempt + 1))
    raise OSError(f"Tesela {c},{r}")


missing = [t for t in needed if not (raw / f"{t[0]}_{t[1]}.jpg").exists()]
print("teselas de origen", len(needed), "faltan", len(missing), flush=True)
if missing:
    if "--fetch" not in sys.argv:
        raise SystemExit("Faltan teselas: añade --fetch para descargarlas")
    with ThreadPoolExecutor(6) as pool:
        print("MB", round(sum(pool.map(fetch, missing)) / 1e6), flush=True)

c0, r0 = min(c for c, _ in needed), min(r for _, r in needed)
c1, r1 = max(c for c, _ in needed) + 1, max(r for _, r in needed) + 1
mosaic = np.zeros((3, (r1 - r0) * 256, (c1 - c0) * 256), "uint8")
for c, r in needed:
    with rio.open(raw / f"{c}_{r}.jpg") as source:
        mosaic[
            :,
            (r - r0) * 256 : (r - r0 + 1) * 256,
            (c - c0) * 256 : (c - c0 + 1) * 256,
        ] = source.read()[:3]


def sample(x0, z0, size, count):
    """Colour at the centre of every pixel of a square of the local grid."""
    centre = (np.arange(count) + 0.5) * size / count
    X, Y = web(*np.meshgrid(x0 + centre, z0 + centre))
    at = [Y - r0 * 256 - 0.5, X - c0 * 256 - 0.5]
    return np.stack([map_coordinates(band, at, order=1) for band in mosaic])


def save(path, image, quality):
    with rio.open(
        path,
        "w",
        driver="WEBP",
        count=3,
        dtype="uint8",
        width=image.shape[2],
        height=image.shape[1],
        QUALITY=quality,
    ) as target:
        target.write(image)
    Path(str(path) + ".aux.xml").unlink(missing_ok=True)
    return path.read_bytes()


def survey(grid, x0, z0, size, count):
    """A figure of the 25 m survey at every pixel of a square."""
    centre = (np.arange(count) + 0.5) * size / count
    at = np.meshgrid((z0 + centre) / 25, (x0 + centre) / 25, indexing="ij")
    return map_coordinates(grid, at, order=1, mode="nearest")


def coloured(x0, z0, size, count):
    """Photograph up to the shallows and plain sea beyond them."""
    image = sample(x0, z0, size, count)
    deep = np.clip((survey(offshore, x0, z0, size, count) - 60) / 200, 0, 1)
    deep = np.where(image.max(0) < 6, 1, deep)
    return image * (1 - deep) + water * deep


def plants(image, level):
    """Trees, lawns or crops, and loose bushes in every square of 20 m.

    Green against dark tells a crown from the shade of a cliff, that is dark
    and slightly blue. One byte: four bits for the trees and two for each of
    the others.
    """
    r, g, b = image.astype("f4")
    green = (2 * g - r - b) / (r + g + b + 1)
    light = 0.3 * r + 0.59 * g + 0.11 * b
    around = gaussian_filter(light, 7)
    crown = np.clip((green - 0.006) / 0.02, 0, 1) * np.clip((94 - light) / 26, 0, 1)
    spot = np.clip((green - 0.004) / 0.01, 0, 1) * np.clip(
        (around - light - 9) / 9, 0, 1
    )
    crown = np.maximum(crown, spot * (light < 112))
    lawn = np.clip((green - 0.045) / 0.02, 0, 1) * (light >= 78)
    loose = np.clip(gaussian_filter(light, 2.5) - light, 0, 24) / 24
    dry = level > 2

    def square(v):
        v = (v * dry)[8:-8, 8:-8]
        return v.reshape(pixels // 4, 4, pixels // 4, 4).mean((1, 3))

    trees = np.rint(15 * square(crown)).astype("u1")
    lawns = np.rint(3 * square(lawn)).astype("u1")
    bushes = np.rint(
        3 * np.clip(3 * gaussian_filter(square(loose), 1.2) - 0.35, 0, 1)
    ).astype("u1")
    return trees << 4 | lawns << 2 | bushes


meta = {"version": "pnoa-5", "side": side, "pixels": pixels, "files": {}}


def cut(tile):
    i, j = tile
    size = side / pixels
    square = (i * side - 8 * size, j * side - 8 * size, side + 16 * size, pixels + 16)
    image = np.rint(coloured(*square)).astype("uint8")
    level = survey(height / 10.0, *square)
    res = []
    for key, data in [
        (f"{i}_{j}.webp", save(out / f"{i}_{j}.webp", image[:, 8:-8, 8:-8], 74)),
        (
            f"{i}_{j}.bin",
            gzip.compress(plants(image, level).tobytes(), 9, mtime=0),
        ),
    ]:
        if key.endswith(".bin"):
            (out / key).write_bytes(data)
        res.append((key, hashlib.sha256(data).hexdigest(), len(data)))
    return res


with ThreadPoolExecutor(6) as pool:
    done = [row for rows in pool.map(cut, tiles) for row in rows]
meta["files"] = {key: digest for key, digest, _ in done}
# The whole island at 55 m per pixel, for the far mountains.
mosaic = np.stack([gaussian_filter(b.astype("f4"), 5) for b in mosaic]).astype("uint8")
whole = np.rint(coloured(0, 0, 22 * side, 1024)).astype("uint8")
data = save(out / "island.webp", whole, 78)
meta["files"]["island.webp"] = hashlib.sha256(data).hexdigest()
(out / "manifest.json").write_text(json.dumps(meta, sort_keys=True, indent=1) + "\n")
print(
    "teselas",
    len(tiles),
    "MB",
    round(sum(n for *_, n in done) / 1e6, 1),
    "plantas",
    round(sum(n for k, _, n in done if k.endswith(".bin")) / 1e6, 1),
    "isla KB",
    len(data) // 1000,
)
