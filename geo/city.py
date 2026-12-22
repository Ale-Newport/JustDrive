"""Non-personal geometry and storey counts only. No addresses, parcel or building IDs."""

import gzip
import json
from pathlib import Path
import re
from zipfile import ZipFile
from collections import defaultdict, Counter

import numpy as np
from pyproj import Transformer
import shapely as sh


def buildings(path):
    existing = []
    with ZipFile(path) as src:
        with src.open(
            next(n for n in src.namelist() if n.endswith(".buildingpart.gml"))
        ) as f:
            exterior = False
            poly = []
            for line in f:
                if b"<gml:Surface " in line:
                    assert b"EPSG::32628" in line
                elif b"<gml:exterior>" in line:
                    exterior = True
                elif b"<gml:posList " in line and exterior:
                    exterior = False
                    poly.append(
                        np.fromstring(
                            line.split(b">")[1].split(b"<")[0].decode(), sep=" "
                        ).reshape(-1, 2)
                    )
                elif b":numberOfFloorsAboveGround>" in line:
                    levels = int(re.search(rb">(\d+)<", line)[1])
                    if 1 <= levels <= 50:
                        existing.extend((p, levels) for p in poly if len(p) >= 4)
                    poly = []
    return existing


def enrich(cache, counts):
    rows = buildings(cache / "35017.zip")
    transform = Transformer.from_crs(32628, 4083, always_xy=True).transform
    points = np.concatenate([p for p, _ in rows])
    x, y = transform(points[:, 0], points[:, 1])
    points = np.column_stack(((x - 410000) * 10, (3120000 - y) * 10)).round()
    indices = np.repeat(np.arange(len(rows)), [len(p) for p, _ in rows])
    heights = np.array([v for _, v in rows])
    polys = sh.polygons(sh.linearrings(points, indices=indices))
    mask = sh.is_valid(polys) & (sh.area(polys) > 1100)
    polys = polys[mask]
    heights = heights[mask]
    counts["parts"] = len(polys)
    storeys = {}
    osm = []
    raw = []
    for f in Path("public/world/tiles").glob("*.bin"):
        for p in json.loads(gzip.decompress(f.read_bytes())):
            if not (320000 < p[1] < 550000 and 0 < p[2] < 250000):
                continue
            if len(p) < 7:
                continue
            osm.append(sh.Polygon(np.asarray(p[1:]).reshape(-1, 2)))
            raw.append(p)
    osm = np.asarray(osm)
    idx, ref = sh.STRtree(osm).query(sh.point_on_surface(polys), predicate="within")
    votes = defaultdict(Counter)
    for i, j in zip(idx, ref):
        if not raw[j][0]:
            votes[j][int(heights[i])] += polys[i].area
    for j, c in votes.items():
        p = raw[j]
        if sum(c.values()) >= osm[j].area * 0.4:
            storeys[",".join(map(str, p[1:5]))] = c.most_common(1)[0][0]
    counts["estimates"] = len(storeys)
    # Reject overlap, excessive simplification and duplicates. Keep the two sources separate.
    skip = sh.STRtree(osm).query(polys, predicate="intersects")[0]
    new = sh.area(polys) > 2400
    new[skip] = False

    def read(name):
        return gzip.decompress(Path("public/world", name + ".bin").read_bytes())

    vertices = np.frombuffer(read("positions"), dtype="<i4").reshape(-1, 2)
    edges = np.frombuffer(read("edges"), dtype="<u4").reshape(-1, 3)
    roads = json.loads(read("network"))["roads"]
    edges = edges[[not roads[i][8] for i in edges[:, 2]]]
    lines = sh.linestrings(vertices[edges[:, :2]])

    def clearance(w):
        lanes = w[5] or ((2 if w[3] <= 1 else 1) if w[4] else (1 if w[3] == 8 else 2))
        return 2 + min(
            160,
            max(
                13,
                (w[6] or lanes * (35 if w[3] < 4 else 39 if w[3] == 8 else 31.2)) / 2,
            ),
        )

    clearance_dm = np.asarray([clearance(roads[i]) for i in edges[:, 2]])
    hits = sh.STRtree(polys).query(lines, predicate="dwithin", distance=clearance_dm)[1]
    counts["roadConflicts"] = int(new.sum())
    new[hits] = False
    counts["roadConflicts"] -= int(new.sum())
    additions = defaultdict(list)
    for geom, n in zip(sh.simplify(polys[new], 3), heights[new]):
        p = np.asarray(geom.exterior.coords, dtype=int)[:-1].flatten().tolist()
        if (
            len(p) < 6
            or len(p) > 160
            or not (380000 <= p[0] < 540000 and 0 <= p[1] < 180000)
        ):
            continue
        additions[str((p[0] // 1600) * 512 + p[1] // 1600)].append([int(n) * 31, *p])
        counts["additions"] += 1
    return {"heights": storeys, "additions": additions}
