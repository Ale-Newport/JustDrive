"""Measure two details on PNOA-MA and match five park buildings in map-261220."""

import gzip
import hashlib
import json
from pathlib import Path
import sys
import urllib.request
import warnings

import numpy as np
import rasterio as rio
from parque import axis, north, source


def fetch():
    for name, (url, sha) in json.loads(Path("geo/north.json").read_text()).items():
        target = Path(".cache", name)
        if not target.exists():
            with urllib.request.urlopen(url, timeout=90) as response:
                data = response.read()
            if hashlib.sha256(data).hexdigest() != sha:
                raise ValueError(f"Revisar el nuevo vuelo de {name}")
            target.parent.mkdir(exist_ok=True)
            target.write_bytes(data)
        source("north.json", name)


def measure():
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", category=rio.errors.NotGeoreferencedWarning)
        with rio.open(source("north.json", "estanques.jpg")) as img:
            assert img.shape == (1840, 1040)
            rgb = img.read().astype(float)

    # Manual windows in the lower pond. A compact bright return and the
    # orientation of a less cyan rectangular patch are visible in the water.
    patch = rgb[:, 573:620, 497:544].mean(axis=0)
    z, x = np.unravel_index(patch.argmax(), patch.shape)
    if patch.max() < 220:
        raise ValueError("Revisar la fuente")
    jet = [45705 + (x + 497.5) * 0.25, 10890 + (z + 573.5) * 0.25]
    cols = rgb[:, 487:534, 523:570]
    z, x = np.nonzero(cols[1] - cols[0] < 14)
    eig, v = np.linalg.eigh(np.cov(x, z))
    if not 600 < len(x) < 960:
        raise ValueError("Revisar el rectángulo interior")
    pad = dict(
        x=round(45705 + (523.5 + x.mean()) * 0.25, 2),
        z=round(10890 + (487.5 + z.mean()) * 0.25, 2),
        yaw=round(float(np.arctan2(v[1, 1], v[0, 1]) % np.pi), 3),
        size=(np.sqrt(12 * eig) * 0.25).round(2).tolist(),
    )
    return {"jet": jet, "pad": pad}


def footprints():
    plan = json.loads(Path("core/parque.json").read_text())
    rows = []
    for tile in ("45_10", "45_11"):
        rows.extend(
            json.loads(
                gzip.decompress(Path("public/world/tiles", tile + ".bin").read_bytes())
            )
        )
    keys = {}
    for key in ["hutA", "hutB", "cafe", "east", "west"]:
        coords = [north + axis * complex(*q) for q in plan[key]["points"]]
        xy = [u * 10 for p in coords for u in (p.real, p.imag)]
        match = [
            row
            for row in rows
            if len(row) == 9 and all(abs(a - b) < 0.65 for a, b in zip(row[1:], xy))
        ]
        if len(match) != 1:
            raise ValueError(f"Revisar la huella de {key}")
        keys[",".join(map(str, match[0][1:]))] = plan[key]["id"]
    return keys


if __name__ == "__main__":
    if "--fetch" in sys.argv:
        fetch()
    data = measure()
    data["keys"] = footprints()
    Path("apps/web/ponds.json").write_text(
        json.dumps(data, sort_keys=True, indent=2) + "\n"
    )
