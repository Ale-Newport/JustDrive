"""Calibrate the commercial roundabout against two 20 cm PNOA orthophotos."""

from pathlib import Path
import json
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
from pyproj import Transformer
import osmium as osm
import shapely as sh
from alferez import measure
from patios import read
from parque import source

origin = (45156, 11968)
ring = [
    31538821,
    1325863146,
    1325863147,
    1325863148,
    1326043833,
    1326155754,
    1326155767,
    1330241011,
]
arms = [
    31545092,
    31545102,
    824199619,
    38062339,
    197021776,
    1332411819,
    1415458139,
    32005844,
    824199620,
]
lights = [7695291168, 1709963671, 1709963680]
crossings = [[1709963721, 352930539], [447597840]]
# Photointerpretation in the common 940 x 740 window. Clockwise from NE.
# Carriageway cuts in the north and south coincide with the boulevard ramps.
corners = [
    [
        (621, 205),
        (604, 247),
        (601, 263),
        (604, 286),
        (612, 319),
        (616, 349),
        (616, 383),
        (615, 412),
        (621, 438),
        (634, 459),
        (652, 478),
        # Follow the northeast flare past the end of the east zebra
        # and the eastern stop bar visible between parked cars in 2021.
        (671, 486),
        (686, 496),
        (699, 504),
    ],
    [
        (677, 548),
        (646, 534),
        (628, 522),
        (611, 513),
        (588, 509),
        (570, 509),
        (543, 517),
        (514, 532),
        (490, 543),
        (480, 553),
        (455, 616),
    ],
    [
        (306, 556),
        (320, 518),
        (324, 494),
        (324, 467),
        (317, 425),
        (315, 390),
        (312, 371),
        (306, 358),
        (293, 344),
        (269, 331),
        (238, 318),
        (205, 305),
    ],
    [
        (238, 222),
        (279, 239),
        (325, 257),
        (346, 261),
        (360, 260),
        (372, 255),
        (396, 242),
        (425, 229),
        (435, 221),
        (449, 202),
        (472, 146),
    ],
]
# Paint, not raised medians. Parts underneath canopies are interpolated.
hatches = [
    ([(482, 241), (510, 198), (531, 218), (574, 215), (558, 267), (521, 249)], -0.294),
    ([(578, 479), (596, 448), (625, 489), (606, 483)], 1.21),
    (
        [
            (374, 495),
            (417, 515),
            (457, 527),
            (423, 587),
            (410, 550),
            (389, 540),
            (368, 541),
        ],
        -0.34,
    ),
    ([(278, 280), (347, 304), (334, 327)], 1.12),
]


def anchors():
    ids = lights + sum(crossings, [])
    tx = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes = {}
    seen = set()
    for o in osm.FileProcessor(source("sources.json", "canarias.pbf")).with_filter(
        osm.filter.IdFilter(ids + ring + arms)
    ):
        if o.is_node() and o.id in ids:
            assert o.tags.get("highway") == (
                "traffic_signals" if o.id in lights else "crossing"
            )
            x, y = tx(o.lon, o.lat)
            nodes[o.id] = complex(x - 410000, 3120000 - y)
        if o.is_way() and o.id in ring + arms:
            if o.id in ring:
                assert o.tags.get("junction") == "roundabout"
                assert o.tags.get("lanes") == "2"
            seen.add(o.id)
    assert seen == set(ring + arms)
    return nodes


def fit(img, radius):
    # Reject rays without a bright edge. The robust fit discounts cars,
    # shadows, and the flower bed inside the kerb.
    angles = np.exp(1j * np.linspace(0, 2 * np.pi, 720, endpoint=False))
    grid = np.arange(radius - 6, radius + 6, 0.2)
    p = 465 + 382j + angles[:, None] * grid
    v = map_coordinates(img, [p.imag - 0.5, p.real - 0.5], order=1)
    valid = (np.ptp(v, axis=1) > 35) & (v.max(axis=1) > 109)
    pts = p[np.arange(len(v)), v.argmax(axis=1)][valid]

    def error(r):
        return abs(pts - complex(*r[:2])) - r[2]

    best = least_squares(error, [465, 382, radius], loss="cauchy").x
    hits = abs(error(best)) < 2
    print("Radio, rayos a menos de 40 cm", best.round(3), sum(hits))
    assert hits.sum() >= (500 if radius == 102 else 165)
    return best


def main():
    nodes = anchors()
    images = [
        read("north.json", name).mean(axis=0)[1240:1980, 1080:2020]
        for name in ("mall.jpg", "mall21.jpg")
    ]
    recent, older = [fit(img, 102) for img in images]
    assert np.linalg.norm(recent - older) < 1
    lane = fit(images[1], 123)
    x, z, k = (recent + older) * 0.1
    centre = complex(*origin) + complex(x, z)
    result = dict(
        x=round(centre.real, 3),
        z=round(centre.imag, 3),
        kerb=round(k, 3),
        lane=(lane / 5 + [*origin, 0]).round(3).tolist(),
        ring=ring,
        arms=arms,
        lights=lights,
        crossings=[],
    )
    for id in lights:
        assert 23 < abs(nodes[id] - centre) < 26
    for img, ids, w in zip(
        images, crossings, [(253, 278, -1.18, 8.35), (663, 513, -0.99, 5.25)]
    ):
        p = measure(img, *w, origin)
        assert p and p["count"] == (17 if len(ids) == 2 else 10)
        assert (
            abs(sum(nodes[i] for i in ids) / len(ids) - complex(p["x"], p["z"])) < 1.6
        )
        result["crossings"].append(dict(nodes=ids, **p))
    polygon = sh.Polygon(sum(corners, []))
    assert polygon.is_valid and polygon.contains(sh.Point(x * 5, z * 5).buffer(k * 5))
    result["corners"] = [
        (np.array(path) / 5 + origin).round(2).tolist() for path in corners
    ]
    paint = []

    def mark(a, b, width=0.16):
        paint.append(
            dict(
                a=(np.array(a) / 5 + origin).round(3).tolist(),
                b=(np.array(b) / 5 + origin).round(3).tolist(),
                width=width,
            )
        )

    for points, yaw in hatches:
        area = sh.Polygon(points)
        for a, b in zip(points, points[1:] + points[:1]):
            mark(a, b)
        direction = np.array([np.cos(yaw), np.sin(yaw)])
        for j in range(-10, 11):
            a = np.array(area.centroid.coords[0]) + j * 7.6 * direction[::-1] * [-1, 1]
            line = sh.LineString([a - 100 * direction, a + 100 * direction])
            for s in sh.get_parts(line.intersection(area.buffer(-0.4))):
                if s.length > 2:
                    mark(*s.coords, 0.44)

    # Three stop bars on the circulating carriageway. End points are
    # digitised independently of the OSM traffic light nodes.
    for a, b in [
        ((497, 284), (509, 244)),
        ((375, 330), (340, 309)),
        ((440, 483), (428, 523)),
        ((468, 209), (453, 202)),
        ((485, 218), (470, 210)),
        ((219, 308), (236, 269)),
        ((277, 280), (291, 247)),
        ((645, 500), (632, 521)),
        ((688, 501), (676, 521)),
        ((322, 537), (364, 553)),
        ((440, 624), (414, 614)),
    ]:
        mark(a, b, 0.32)
    for a, b in [
        ((473, 174), (456, 207)),
        ((501, 180), (484, 215)),
        ((569, 273), (587, 218)),
        ((459, 546), (430, 596)),
        ((476, 551), (451, 605)),
        ((353, 547), (360, 506)),
        ((300, 325), (267, 311)),
        ((575, 456), (596, 468)),
    ]:
        mark(a, b, 0.13)
    for a, b, c in [
        ((479, 201), (484, 190), (488, 192)),
        ((493, 207), (498, 196), (502, 198)),
        ((452, 552), (448, 564), (444, 562)),
        ((473, 554), (468, 566), (464, 564)),
        ((314, 322), (303, 314), (301, 318)),
        ((310, 337), (300, 328), (298, 332)),
    ]:
        mark(a, b)
        mark(b, c, 0.24)
        mark(a, c)
    for a, b in [
        ((453, 201), (485, 218)),
        ((492, 541), (454, 536)),
        ((335, 327), (319, 358)),
    ]:
        p, q = np.array(a), np.array(b)
        for t in np.arange(0, 1, 0.17):
            mark(p + (q - p) * t, p + (q - p) * (t + 0.1), 0.29)
    result["paint"] = paint
    print("Trazos", len(paint), "pasos", result["crossings"])
    Path("core/farinos.json").write_text(
        json.dumps(result, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    main()
