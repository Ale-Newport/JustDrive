"""Triangulación local de detecciones autorizadas, sin imágenes ni datos personales."""

import sys
import json
import math
from collections import defaultdict
import numpy as np
from pyproj import Transformer
from shapely import LineString, Point, STRtree
from pathlib import Path
from review import package

project = Transformer.from_crs(4326, 4083, always_xy=True).transform


def locate(records):
    # Azimuth is clockwise from grid north. Fit normal equations of bearing lines.
    if len(records) < 2:
        return
    xy = np.array([project(r["lon"], r["lat"]) for r in records])
    theta = np.radians([r["bearing_grid_deg"] for r in records])
    normals = np.column_stack([np.cos(theta), -np.sin(theta)])
    if not np.all(np.isfinite(normals)) or not np.all(np.isfinite(xy)):
        return
    if np.linalg.cond(normals) > 12 or np.max(np.linalg.norm(xy - xy[0], axis=1)) < 3:
        return
    origin = xy.mean(axis=0)
    pos = (
        np.linalg.lstsq(normals, ((xy - origin) * normals).sum(axis=1), rcond=None)[0]
        + origin
    )
    distances = np.linalg.norm(pos - xy, axis=1)
    if distances.max() > 100 or distances.min() < 0.5:
        return
    if np.any(
        np.sum((pos - xy) * np.column_stack([np.sin(theta), np.cos(theta)]), axis=1)
        <= 0
    ):
        return
    residual = float(np.max(np.abs(np.sum((pos - xy) * normals, axis=1))))
    if residual > 2:
        return
    return {
        "east": round(float(pos[0]), 2),
        "north": round(float(pos[1]), 2),
        "maxResidualM": round(residual, 2),
        "n": len(xy),
    }


def propose(rows):
    groups = defaultdict(list)
    for rec in rows:
        if (
            rec.get("authorized") is not True
            or not rec.get("source")
            or not rec.get("date")
        ):
            raise ValueError("Observación sin permiso, fecha o procedencia")
        groups[rec["object"], rec["code"]].append(rec)
    result = []
    for (_, code), samples in groups.items():
        p = locate(samples)
        if p is None:
            continue
        if any(
            q["code"] == code
            and math.hypot(p["east"] - q["east"], p["north"] - q["north"]) < 1.5
            for q in result
        ):
            continue
        result.append(
            dict(
                **p,
                code=code,
                dates=sorted({r["date"] for r in samples}),
                sources=sorted({r["source"] for r in samples}),
                status="pendiente",
            )
        )
    return result


def match(candidates, root):
    import gzip
    import struct

    package(root)

    def read(name):
        f = root / (name + ".bin")
        return gzip.decompress((f if f.exists() else f.with_suffix(".gz")).read_bytes())

    db = json.loads(read("network"))
    points = [
        (410000 + x / 10, 3120000 - y / 10)
        for x, y in struct.iter_unpack("<ii", read("positions"))
    ]
    edges = list(struct.iter_unpack("<III", read("edges")))
    tree = STRtree([LineString([points[a], points[b]]) for a, b, _ in edges])
    for p in candidates:
        nearby = tree.query(
            Point(p["east"], p["north"]), predicate="dwithin", distance=14
        )
        p["candidateWays"] = sorted({db["roads"][edges[e][2]][0] for e in nearby})
    return candidates


if __name__ == "__main__":
    print(
        json.dumps(
            match(propose(json.load(open(sys.argv[1]))), Path("public/world")), indent=2
        )
    )
