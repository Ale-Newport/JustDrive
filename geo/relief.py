"""Build the island terrain in the local EPSG:4083 grid from pinned WCS blocks."""

import gzip
import hashlib
import json
from pathlib import Path
import sys
import time
from zipfile import ZipFile, ZipInfo

import numpy as np
import rasterio as rio
import requests
from scipy.ndimage import gaussian_filter

raw = Path(".cache")
raw.mkdir(exist_ok=True)
out = Path("public/relief")
out.mkdir(parents=True, exist_ok=True)
sources = json.loads(Path("geo/island.json").read_text())
mosaic = np.zeros((10800, 9200), dtype="<i2")
valid = np.zeros_like(mosaic, dtype=bool)
for name, (url, digest) in sources.items():
    path = raw / name
    if not path.exists() and "--fetch" in sys.argv:
        time.sleep(2)
        response = requests.get(url, timeout=180)
        response.raise_for_status()
        if hashlib.sha256(response.content).hexdigest() != digest:
            raise ValueError(
                f"{name} ha cambiado. Revisar la fuente antes de actualizar."
            )
        path.write_bytes(response.content)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, name
    with rio.open(path) as r:
        assert r.crs.to_epsg() == 4083 and r.res == (5, 5)
        x = int((r.bounds.left - 418000) / 5)
        y = int((3120000 - r.bounds.top) / 5)
        block = r.read(1)
        if y < 0:
            block = block[-y:]
            y = 0
        mask = block != -32768
        tile = np.s_[y : y + len(block), x : x + r.width]
        mosaic[tile] = np.where(mask, np.maximum(block, 0), 0)
        valid[tile] = mask
assert 1900 < mosaic.max() < 2100
# No road vertex should be left outside a downloaded coverage.
positions = Path("public/world/positions.gz")
if not positions.exists():
    positions = positions.with_suffix(".bin")
coords = np.frombuffer(gzip.decompress(positions.read_bytes()), "<i4").reshape(-1, 2)
cols, rows = (coords[:, 0] - 80000) // 50, coords[:, 1] // 50
assert cols.min() >= 0 and rows.min() >= 0 and cols.max() < 9200 and rows.max() < 10800
missing = int((~valid[rows, cols]).sum())
print("Nodos fuera de datos válidos", missing, "de", len(coords))
assert missing == 0
# Use the same filter on both sides of a boundary. Include the first sample
# of the following sector to interpolate without waiting for its download.
heights = gaussian_filter(mosaic.astype("f"), 0.85)
grid = np.pad(np.rint(heights * 10).astype("<i2"), ((0, 201), (0, 801)), mode="edge")
meta = {"version": "gc-mdt-1", "files": {}, "nodes": len(coords), "missing": missing}
for j in range(11):
    for i in range(10):
        tile = grid[1000 * j : 1000 * j + 1001, 1000 * i : 1000 * i + 1001]
        if tile.max() == 0:
            continue
        data = np.diff(tile, axis=1, prepend=np.zeros((1001, 1), dtype="<i2"))
        payload = gzip.compress(data.tobytes(), 6, mtime=0)
        key = f"{i}-{j}.bin"
        (out / key).write_bytes(payload)
        meta["files"][key] = hashlib.sha256(payload).hexdigest()
(out / "manifest.json").write_text(json.dumps(meta, sort_keys=True, indent=2) + "\n")
with ZipFile(raw / "gc-mdt-1.zip", "w") as archive:
    for key in ["manifest.json", *sorted(meta["files"])]:
        archive.writestr(ZipInfo("relief/" + key), (out / key).read_bytes())
print(
    len(meta["files"]), hashlib.sha256((raw / "gc-mdt-1.zip").read_bytes()).hexdigest()
)
