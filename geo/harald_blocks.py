"""Match the three blocks around Harald Flick to cadastral parts."""

import gzip
import json
from pathlib import Path
import numpy as np
from pyproj import Transformer
import shapely as sh
import osmium as osm
from city import buildings
from parque import source
from alferez_sur import wall_rings

sites = {
    756936025: ("school", [1, 2, 2, 2, 3, 4]),
    757056620: ("hospital", [1, 3]),
    843259254: ("residential", [4, 6, 6, 6, 7, 7, 7]),
}


def contours(sites=sites, tile="45_11"):
    rows = json.loads(
        gzip.decompress(Path(f"public/world/tiles/{tile}.bin").read_bytes())
    )
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    found = {}
    for w in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(list(sites)))
    ):
        if not w.is_way():
            continue
        assert w.is_closed() and w.tags["building"] == sites[w.id][0]
        xy = np.array([tr(n.lon, n.lat) for n in w.nodes][:-1])
        xy = (xy - [410000, 3120000]) * [1, -1]
        xy = np.round(xy * 10).astype(int)
        row = [int(w.tags["building:levels"]) * 31, *xy.flatten().tolist()]
        assert row in rows
        found[w.id] = (row, sh.Polygon(xy / 10))
    assert found.keys() == sites.keys()
    return found


def blocks():
    rows = contours()
    tr = Transformer.from_crs(32628, 4083, always_xy=True).transform
    groups = {key: [] for key in sites}
    for pts, h in buildings(source("palmas.json", "35017.zip")):
        if not (455810 < pts[0, 0] < 456040 and 3108290 < pts[0, 1] < 3108530):
            continue
        x, y = tr(*pts.T)
        p = sh.Polygon(np.column_stack((x - 410000, 3120000 - y)))
        if not p.is_valid:
            continue
        for key, (_, q) in rows.items():
            if q.intersection(p).area > 1:
                assert q.intersection(p).area > 0.98 * p.area
                groups[key].append((p, h))
    out = []
    for key, items in groups.items():
        row, q = rows[key]
        kind, levels = sites[key]
        union = sh.union_all([p for p, h in items])
        overlap = sum(p.area for p, h in items) - union.area
        ratio = union.intersection(q).area / q.area
        print(
            kind,
            len(items),
            round(q.area, 2),
            round(union.area, 2),
            round(overlap, 2),
            round(100 * ratio, 3),
        )
        assert ratio > 0.995 and sorted(h for p, h in items) == levels
        # The small seventh storey sits above an overlapping six-storey
        # part. Retain the lower roof and begin its walls on that roof.
        if kind == "residential":
            assert 8 < overlap < 8.2
        else:
            assert abs(overlap) < 0.001
        origin = np.round([q.centroid.x, q.centroid.y]).astype(int)
        parts = wall_rings(items, origin)
        for part, (p, h) in zip(parts, items):
            below = [
                n
                for other, n in items
                if n < h and p.intersection(other).area > 0.98 * p.area
            ]
            part["support"] = max(below, default=0)
        assert sum(part["support"] for part in parts) == (
            6 if kind == "residential" else 0
        )
        if kind == "school":
            school = json.loads(Path("core/hoya-sur.json").read_text())["school"]
            assert school[0]["ring"] == row
            for level in [2, 3, 4]:
                observed = sh.union_all([p for p, h in items if h >= level])
                near = sh.union_all(
                    [
                        sh.Polygon(np.reshape(p["ring"][1:], (-1, 2)) / 10)
                        for p in school
                        if p["ring"][0] >= 31 * level
                    ]
                )
                score = observed.intersection(near).area / observed.union(near).area
                print(level, "school IoU", round(score, 5))
                assert score > 0.96
        out.append(
            dict(id=key, kind=kind, origin=origin.tolist(), source=row, parts=parts)
        )
    return out


if __name__ == "__main__":
    Path("core/harald-blocks.json").write_text(
        json.dumps(blocks(), separators=(",", ":")) + "\n"
    )
