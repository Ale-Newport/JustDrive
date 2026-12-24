"""Crossings and exit bars of Reina Mercedes in the three Profesor Reina windows."""

from pathlib import Path
import json
import sys
import numpy as np
from central_walk import Survey
from pilar import anchor
from reina_sur import span
from alferez_sur import wall_rings
from harald_blocks import contours
from city import buildings
from parque import source
from pyproj import Transformer
import shapely as sh

# Windows in the common requested WMS pixel grid. Only the search centres,
# directions and window lengths are manual. Allow for the skew at both exits.
rows = [
    (
        4281948291,
        -0.07,
        [
            (723, 922, 34),
            (718, 932, 34),
            (713, 943, 34),
            (710, 953, 34),
            (707, 963, 34),
            (704, 973, 34),
            (700, 983, 34),
            (701, 993, 25),
            (699, 1003, 20),
            (700, 1013, 10),
        ],
    ),
    (
        12055575431,
        1.35,
        [
            (496, 1252, 37),
            (505, 1245, 36),
            (513, 1236, 34),
            (521, 1227, 31),
            (530, 1219, 31),
        ],
    ),
    (
        4281947785,
        -0.738,
        [
            (325, 1136, 43),
            (332, 1143, 43),
            (338, 1151, 43),
            (345, 1158, 43),
            (352, 1165, 42),
            (359, 1173, 42),
        ],
    ),
]
bars = [(722, 999, -0.92, 75), (512, 1262, -0.79, 66)]


def trace(image, x, y, a, length):
    p = image.corner + complex(x, y) * image.pixel
    direction = np.exp(1j * a)
    extent = length * 0.05
    u = np.arange(-extent - 0.35, extent + 0.36, 0.025)
    q = np.arange(-0.395, 0.40, 0.01)
    field = image.grid(u, q, p, direction).mean(0)
    profile = np.median(field[np.abs(u) < extent * 0.67], axis=0)
    limits = span(profile, q, 155)
    if not limits or not 0.22 <= limits[1] - limits[0] <= 0.69:
        return None
    centre = np.mean(limits)
    brightness = np.median(field[:, np.abs(q - centre) < 0.10], axis=1)
    ends = span(brightness, u, 151)
    if not ends or not 0.6 * length * 0.1 < ends[1] - ends[0] < length * 0.1 + 0.52:
        return None
    start, end = [p - anchor + direction * complex(t, centre) for t in ends]
    return np.round(
        [start.real, start.imag, end.real, end.imag, limits[1] - limits[0]], 3
    ).tolist()


def measure(tag):
    img = Survey("reina-sur" + tag + ".jpg", 0.1)
    stripes = [
        [trace(img, x, y, a, length) for x, y, length in windows]
        for _, a, windows in rows
    ]
    stops = [trace(img, *row) for row in bars]
    return dict(stripes=stripes, bars=stops)


def residence():
    # The outer OSM ring gives a single storey for the entire block.
    # Require the tiled ring and the component footprints to coincide.
    key = 1301563622
    levels = [1] * 12 + [12, 12, 13]
    row, q = contours({key: ("yes", levels)}, "45_10")[key]
    assert row[0] == 31
    tx = Transformer.from_crs(32628, 4083, always_xy=True).transform
    items = []
    for pts, h in buildings(source("palmas.json", "35017.zip")):
        if not (455900 < pts[0, 0] < 456090 and 3109600 < pts[0, 1] < 3109780):
            continue
        x, y = tx(*pts.T)
        p = sh.Polygon(np.column_stack((x - 410000, 3120000 - y)))
        if not p.is_valid:
            continue
        area = q.intersection(p).area
        if area > 1:
            assert area > 0.96 * p.area
            items.append((p, h))
    assert sorted(h for p, h in items) == levels
    union = sh.union_all([p for p, h in items])
    ratio = union.intersection(q).area / union.union(q).area
    print("1301563622", len(items), q.area, union.area, ratio)
    assert ratio > 0.99 and abs(sum(p.area for p, h in items) - union.area) < 0.001
    origin = np.rint([q.centroid.x, q.centroid.y]).astype(int)
    parts = wall_rings(items, origin)
    for part in parts:
        part["support"] = 0
    return dict(
        id=key, kind="residential", origin=origin.tolist(), source=row, parts=parts
    )


if __name__ == "__main__":
    flights = [measure(t) for t in ["", "21", "18"]]
    result = dict(
        nodes=[node for node, _, _ in rows], flights=flights, block=residence()
    )
    path = Path("core/mercedes.json")
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == result
    else:
        path.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    for f in flights:
        print(["".join("+" if s else "-" for s in r) for r in f["stripes"]], f["bars"])
