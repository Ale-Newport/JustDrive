"""Pablo Rada and west car park in the frame used by Virgen del Pilar."""

import json
from pathlib import Path
import sys
import numpy as np
import osmium as osm
from pyproj import Transformer
from central_walk import Survey
from parque import source
from pilar import anchor
from pilar_west import bands

north = 394228320
stop = 13591443816
lot = 552402436
circuit = 246155242
towers = [2532314774, 2532314737, 2532314734, 2532314739, 2532314741, 2532314743]


def controls():
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    seen = set()
    bases = {}
    for o in osm.FileProcessor(source("sources.json", "canarias.pbf")).with_filter(
        osm.filter.IdFilter([north, stop, lot, circuit, *towers])
    ):
        if o.is_node() and o.id in towers:
            assert o.tags["power"] == "tower"
            x, y = tr(o.lon, o.lat)
            bases[o.id] = [round(x - 410000, 2), round(3120000 - y, 2)]
        elif o.is_way() and o.id == circuit:
            assert o.tags["power"] == "line"
            nodes = [n.ref for n in o.nodes][::-1]
            k = nodes.index(towers[0])
            assert nodes[k : k + len(towers)] == towers
        elif o.is_node() and o.id == stop:
            assert o.tags["highway"] == "stop" and o.tags["direction"] == "forward"
            x, y = tr(o.lon, o.lat)
            node = [round(x - 456365.48, 3), round(3109871.40 - y, 3)]
        elif o.is_way() and o.id == north:
            assert o.nodes[-2].ref == stop and o.tags["maxspeed"] == "40"
        elif o.is_way() and o.id == lot:
            assert o.tags["amenity"] == "parking"
        else:
            continue
        seen.add(o.id)
    assert seen == {north, stop, lot, circuit, *towers}
    return node, [bases[key] for key in towers]


def survey(suffix):
    img = Survey("pablo-rada" + suffix + ".jpg", 0.1)
    assert abs(img.corner - anchor - complex(-265.48, -188.6)) < 1e-5
    a = img.rgb.mean(0)

    # The stopping line on Pablo Rada and the one in the car park
    # run across the image. Compare the bright core on three flights.
    def bar(left, right, target):
        strip = np.median(a[:, left:right], axis=1)
        return next(
            (lo, hi) for lo, hi in bands(strip, -188.6, 149) if lo < target < hi
        )

    road = bar(1492, 1520, -13.21)
    parking = bar(1268, 1303, -16.17)
    assert 0.27 < road[1] - road[0] < 0.95 and 0.27 < parking[1] - parking[0] < 0.95
    # Follow bright pavement on the west side of the street. Omit
    # the open driveway. A median over 90 cm rejects narrow shadows.
    points = []
    for row in (836, 986, 1092, 1245, 1376, 1480, 1583, 1640):
        q = round(row * 0.1 - 188.6, 2)
        b = np.median(a[row - 4 : row + 5, 1390:1485], axis=0)
        x = round(float(-126.48 + 0.1 * (1 + np.flatnonzero(b > 119)[-1])), 2)
        if abs(x - (-116.04 + 0.052 * q)) < 0.75:
            points.append([x, q])
    assert len(points) >= 6
    m, b = np.polyfit(np.array(points)[:, 1], np.array(points)[:, 0], 1)
    error = max(abs(x - m * q - b) for x, q in points)
    assert 0.039 < m < 0.063 and error < 0.55
    return dict(
        stopBar=road,
        lotBar=parking,
        west=points,
        slope=round(float(m), 5),
        offset=round(float(b), 3),
        residual=round(float(error), 3),
    )


def measure():
    point, positions = controls()
    return dict(
        way=north,
        node=stop,
        parking=lot,
        point=point,
        line=circuit,
        towers=positions,
        flights=[survey(s) for s in ("", "21", "18")],
    )


if __name__ == "__main__":
    path = Path("core/pablo-rada.json")
    text = json.dumps(measure(), separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
    print(text)
