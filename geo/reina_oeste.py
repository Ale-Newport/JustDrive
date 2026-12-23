"""Short zebras, painted bends and roof volumes at Plaza Barranco La Ballena."""

import json
from pathlib import Path
import sys
import osmium as osm
from pyproj import Transformer
import numpy as np
from parque import source
from central_walk import Survey
from pilar_west import bands
from pilar import anchor

poses = [(-268.68, -12.8, 2.32), (-249.18, 0, -0.619)]
parking = 623585855
aisle = 429074833
building = 1300774471
stop = 4281948325
parts = list(range(building + 1, building + 6))
gardens = [552400949, 1300774478, 1300774479, 1300774480]


def extract():
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform

    def loc(p):
        x, y = tr(p.lon, p.lat)
        return [round(x - 456365.48, 2), round(3109871.40 - y, 2)]

    ids = [
        parking,
        aisle,
        building,
        stop,
        13591443828,
        2532314737,
        *parts,
        *gardens,
        1327124568,
        40014592,
    ]
    rows = {}
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids))
    ):
        if o.is_way():
            if o.id == aisle:
                assert (
                    o.tags["oneway"] == "yes"
                    and o.tags["service"] == "parking_aisle"
                    and len(o.nodes) == 9
                )
            if o.id == parking:
                assert o.tags["amenity"] == "parking" and o.tags["fee"] == "no"
            if o.id == building or o.id in parts:
                assert int(o.tags["building:levels"]) == (
                    11 if o.id == building else 12
                )
            if o.id in gardens:
                assert o.tags["leisure"] in ("garden", "park")
            if o.id in (1327124568, 40014592):
                assert o.tags["maxspeed"] == "40"
            rows[o.id] = [loc(p) for p in o.nodes]
        if o.is_node():
            if o.id == stop:
                assert (
                    o.tags["ref"] == "558"
                    and o.tags["shelter"] == "yes"
                    and o.tags["tactile_paving"] == "yes"
                )
            if o.id == 13591443828:
                assert o.tags["amenity"] == "post_box"
            if o.id == 2532314737:
                assert o.tags["power"] == "tower"
            rows[o.id] = loc(o)
    assert len(rows) == len(ids)
    return rows


def crossing(img, site):
    x, z, yaw = site
    v = np.arange(-65, 66) * 0.1
    q = np.arange(-40, 41) * 0.1
    a = img.grid(v, q, anchor + complex(x, z), np.exp(1j * yaw)).mean(0)
    stripes = []
    for lo, hi in bands(np.median(a[51:80], axis=0), -4.05, 168):
        if not 0.32 < hi - lo < 0.82 or abs(lo + hi) > 3.6:
            continue
        j = round((lo + hi) * 5 + 40)
        ends = next(
            (
                [p, r]
                for p, r in bands(np.median(a[:, j - 1 : j + 2], axis=1), -6.55, 145)
                if p < -1.7 and r > 1.7 and r - p < 4.6
            ),
            None,
        )
        stripes.append([round((lo + hi) * 0.5, 2), round(hi - lo, 2), ends])
    bar = next(
        (
            [p, r]
            for p, r in bands(np.median(a[:, 26:55], axis=1), -6.55, 145)
            if -3.25 > p > -3.85 and -0.8 < p - r < -0.4
        ),
        None,
    )
    return dict(stripes=stripes, bar=bar)


def arc(img):
    # transverse profiles near the visible centre of each bend
    def sample(x, z, a):
        u = np.arange(-15, 16) * 0.05
        offsets = np.arange(-3, 4) * 0.06
        m = img.grid(offsets, u, anchor + complex(x, z), np.exp(1j * a)).mean(0)
        p = np.median(m, axis=0)
        j = np.argmax(p)
        if p[j] < 90 or p[j] - np.median(p) < 18 or j < 3 or j > 27:
            return None
        d = np.exp(1j * a) * u[j] * 1j
        return [round(x + d.real, 3), round(z + d.imag, 3)]

    return [[sample(x, z, a) for x, z, a in curve] for curve in guides]


guides = [
    [
        (-265.9, -37, 1.8),
        (-266.3, -34, 1.68),
        (-266.5, -31, 1.56),
        (-266.3, -28, 1.47),
        (-265.5, -25, 1.25),
        (-264.3, -22, 1),
        (-262.5, -19, 0.87),
        (-260.5, -16.5, 0.71),
        (-257, -14, 0.56),
        (-254, -12.6, 0.47),
        (-251, -11, 0.38),
        (-248, -10.4, 0.25),
        (-245, -9.6, 0.17),
        (-242, -9.4, 0.14),
    ],
    [
        (-248, 48, -0.77),
        (-251, 51, -0.82),
        (-253.6, 54, -0.88),
        (-255.75, 57, -0.98),
        (-257.75, 60, -1.03),
        (-259.5, 63, -1.08),
        (-261.05, 66, -1.15),
        (-262.3, 69, -1.21),
        (-263.45, 72, -1.25),
        (-264.45, 75, -1.31),
        (-265.1, 78, -1.4),
        (-265.65, 81, -1.47),
        (-265.85, 84, -1.51),
        (-266.05, 87, -1.56),
        (-266.05, 90, -1.58),
        (-266.05, 93, -1.61),
        (-265.8, 96, -1.63),
        (-265.7, 99, -1.625),
        (-265.6, 102, -1.62),
    ],
]


def palette(img, roof):
    # Central strips across each stretch of roof. The top-floor parts
    # use the PBF coordinates, independent of the apparent image lean.
    samples = []
    for p, r in zip(roof[1:5], roof[2:6]):
        d = complex(*r) - complex(*p)
        grid = img.grid(
            np.arange(2, abs(d) - 2, 0.1),
            np.arange(3, 10, 0.1),
            anchor + complex(*p),
            d / abs(d),
        )
        samples.append(np.median(grid, axis=(1, 2)).round().astype(int).tolist())
    return samples


def measure():
    geo = extract()
    flights = []
    for tag in ("", "21", "18"):
        img = Survey("reina-oeste" + tag + ".jpg", 0.1)
        zebra = [crossing(img, p) for p in poses]
        if tag != "18":
            assert all(
                len(c["stripes"]) == 4 and all(k[2] for k in c["stripes"])
                for c in zebra
            )
        assert zebra[1]["bar"]
        curves = arc(img)
        assert all(sum(p is not None for p in c) >= n for c, n in zip(curves, [8, 12]))
        flights.append(
            dict(zebra=zebra, curves=curves, rgb=palette(img, geo[building]))
        )
    return dict(
        poses=poses,
        parking=geo[parking][:-1],
        aisle=geo[aisle],
        stop=geo[stop],
        post=geo[13591443828],
        tower=geo[2532314737],
        roofs=[geo[i][:-1] for i in parts],
        gardens=[geo[i][:-1] for i in gardens],
        flights=flights,
    )


if __name__ == "__main__":
    data = measure()
    path = Path("core/reina-oeste.json")
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
    for f in data["flights"]:
        print(
            [len(k["stripes"]) for k in f["zebra"]],
            f["zebra"][1]["bar"],
            [sum(p is not None for p in c) for c in f["curves"]],
            f["rgb"],
        )
