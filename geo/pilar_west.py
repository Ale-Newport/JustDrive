"""West approach to Virgen del Pilar, metres east and south of the mini-roundabout.
All layers share the fixed 4083 grid. Historical markings differ from the latest.
"""

import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as nd
import osmium as osm
from pyproj import Transformer
from central_walk import Survey
from parque import source
from pilar import anchor

way = 1300774484
crossing = 12047756771
give_way = 13591443817


def controls():
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes = {}
    for o in osm.FileProcessor(source("sources.json", "canarias.pbf")).with_filter(
        osm.filter.IdFilter([way, crossing, give_way])
    ):
        if o.is_way():
            refs = [n.ref for n in o.nodes]
            assert (
                refs[refs.index(crossing) + 1] == give_way and o.tags["oneway"] == "no"
            )
            assert o.tags["lanes"] == "2" and o.tags["maxspeed"] == "40"
        elif o.is_node():
            if o.id == crossing:
                assert (
                    o.tags["highway"] == "crossing"
                    and o.tags["crossing"] == "uncontrolled"
                )
            else:
                assert (
                    o.tags["highway"] == "give_way" and o.tags["direction"] == "forward"
                )
            x, y = tr(o.lon, o.lat)
            nodes[str(o.id)] = [round(x - 456365.48, 3), round(3109871.40 - y, 3)]
    assert len(nodes) == 2 and len(refs) > 10
    return nodes


def bands(brightness, offset, level):
    labels, _ = nd.label(brightness > level)
    for (s,) in nd.find_objects(labels):
        yield tuple(round(float(offset + v * 0.1), 3) for v in (s.start, s.stop))


def measure(name):
    image = Survey("diego-palmas" + name + ".jpg", 0.1)
    start = image.corner - anchor
    assert abs(start - complex(-115.48, -68.60)) < 1e-5
    a = image.rgb.mean(0)
    # Detect independent bands from a common 2.9 m strip at road centre,
    # then measure their extent along the road from the bright core.
    rows = []
    for lo, hi in bands(np.median(a[:, 158:187], axis=1), start.imag, 148):
        if not (-15.1 <= (lo + hi) / 2 <= -3.52 and 0.34 < hi - lo < 0.89):
            continue
        v = round(((lo + hi) / 2 - start.imag) * 10)
        values = np.median(a[v - 2 : v + 2], axis=0)
        x, z = next((x, z) for x, z in bands(values, start.real, 145) if x < -98 < z)
        rows.append([x, z, round((lo + hi) / 2, 3), round(hi - lo, 3)])
    assert len(rows) == 12 and np.all(np.abs(np.diff(np.array(rows)[:, 2]) - 1) < 0.25)
    limits = np.median(np.array(rows)[:, :2], axis=0).round(3)
    assert 3.7 < limits[1] - limits[0] < 5.9
    return dict(extent=limits.tolist(), bands=rows), a


def markings(a):
    # Isolated transverse strokes across the two parking strips.
    def dividers(v, V, x, X):
        p = np.median(a[v:V], axis=0)
        return [
            round((left + r) / 2, 3)
            for left, r in bands(p, -115.48, 133)
            if 0.09 < r - left < 0.34 and x < (left + r) / 2 < X
        ]

    north = dividers(536, 551, -94, -31)
    south = dividers(628, 641, -55, -26)
    bar = next(
        (left, r)
        for left, r in bands(np.median(a[595:639], axis=0), -115.48, 145)
        if left < -102.28 < r
    )
    assert len(north) >= 7 and len(south) >= 5
    return dict(north=north, south=south, bar=bar)


def survey():
    data = []
    for name in ("", "21", "18"):
        row, a = measure(name)
        data.append(row)
        if not name:
            paint = markings(a)
    return dict(
        way=way,
        node=crossing,
        yieldNode=give_way,
        points=controls(),
        flights=data,
        **paint,
    )


if __name__ == "__main__":
    path = Path("core/pilar-west.json")
    result = json.dumps(survey(), separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == result
    else:
        path.write_text(result)
    print(result)
