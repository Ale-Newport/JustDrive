"""Reproject the Harald Flick junction and verify paint in both pinned flights."""

from pathlib import Path
import json
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.interpolate import CubicSpline
from scipy.signal import find_peaks
from pyproj import Transformer
import osmium as osm
from parque import source
from patios import read

origin = 45905.1 + 11600.7j
arms = [158805039, 158811042]
crossings = [4280347149, 1709431000]


def verify():
    expected = [45894.5 + 11626.6j, 45924.2 + 11616.8j]
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    ways = {}
    seen = set()
    for item in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(arms + crossings))
    ):
        if item.is_node() and item.id in crossings:
            assert item.tags["highway"] == "crossing"
            seen.add(item.id)
        if item.is_way() and item.id in arms:
            stations = {}
            for n in item.nodes:
                x, y = tr(n.lon, n.lat)
                stations[n.ref] = round(x - 410000, 1) + 1j * round(3120000 - y, 1)
            ways[item.id] = stations
    assert seen == set(crossings)
    (anchor,) = ways[arms[0]].keys() & ways[arms[1]].keys()
    for k, road in enumerate(arms):
        assert abs(ways[road][anchor] - origin) < 0.01
        assert abs(ways[road][crossings[k]] - expected[k]) < 0.01
    return anchor


def local(x, y):
    # Manual control points on a 920-pixel inspection grid. Crop starts
    # at row 1280 of a 770 x 1700 image, at 20 cm per source pixel.
    return 45868 + 11561j + (x + 1j * y) / 11.5 - origin


def pair(p):
    return [round(float(p.real), 3), round(float(p.imag), 3)]


def trace(points):
    return [pair(local(x, y)) for x, y in points]


def turns():
    # Design centre lines, in the same plotting grid as the traces.
    # End poses match the adjacent lanes at the three crossings.
    incoming = {
        "N": (494.92, 220.83, 1.89516),
        "S": (320.529, 762.936, -1.0749018),
        "E": (658.276, 628.342, -2.410686),
    }
    outgoing = {
        "N": (530.07, 232.65, -1.24644),
        "S": (288.971, 745.864, 2.066691),
        "E": (634.324, 655.058, 0.7309067),
    }
    knots = {
        "NS": [(467.44, 295.8), (427, 395), (400, 458), (357, 563), (315, 679)],
        "SN": [(348, 702), (394, 585), (442, 462), (472, 387), (502.13, 308.94)],
        "NE": [
            (467.44, 295.8),
            (444, 362),
            (438, 415),
            (459, 465),
            (516, 540),
            (567, 602),
            (601, 629),
        ],
        "SE": [(350, 696), (390, 634), (443, 606), (495, 593), (553, 604), (598, 626)],
        "EN": [(584, 565), (543, 523), (490, 452), (479, 391), (502.13, 308.94)],
        "ES": [(583, 565), (529, 524), (468, 486), (410, 486), (362, 529), (323, 672)],
    }
    result = {}
    for name, mids in knots.items():
        x, y, a = incoming[name[0]]
        X, Y, b = outgoing[name[1]]
        points = np.array([local(*p) for p in [(x, y), *mids, (X, Y)]])
        dist = abs(np.diff(points))
        t = np.r_[0, np.cumsum(dist)]
        curve = CubicSpline(
            t, points, bc_type=((1, np.exp(1j * a)), (1, np.exp(1j * b)))
        )
        # Clamped C2 spline, converted to cubic Bezier for the runtime arc table.
        result[name] = [
            [
                pair(p)
                for p in [
                    points[i],
                    points[i] + d * curve(t[i], 1) / 3,
                    points[i + 1] - d * curve(t[i + 1], 1) / 3,
                    points[i + 1],
                ]
            ]
            for i, d in enumerate(dist)
        ]
    return result


def survey():
    images = [
        read("north.json", "alferez-sur" + yr + ".jpg").mean(0) for yr in ("21", "")
    ]
    steps = []
    # Magnitude and orientation of the scan are independent of OSM direction.
    for index, (x, y, yaw) in enumerate([(294, 748, 1.976), (646, 648, 0.74)]):
        u, q = np.meshgrid(np.arange(-7, 7, 0.05), np.arange(-6, 6, 0.05))
        z = (x + 1j * y) / 11.5 * 5 + (u + 1j * q) * np.exp(1j * yaw) * 5
        centres = []
        for img in images:
            stripe = map_coordinates(img, [1279.5 + z.imag, z.real - 0.5], order=1)
            avg = stripe[:, 110:170].mean(1)
            peaks = find_peaks(avg, prominence=30, distance=14)[0]
            hits = q[peaks, 0]
            hits = hits[abs(hits) < 5.3]
            centres.append(hits)
        # Reconstruct the easternmost shadowed stripe on the south arm
        # only where it was visible in 2021. Discard outliers from a car.
        now = centres[1]
        expect = np.arange(-5 if index == 0 else -4, 5)
        fit = [float(t) for t in now if min(abs(expect - t)) < 0.2]
        assert len(fit) >= 8
        delta = np.median(np.array(fit) - np.rint(fit))
        assert abs(delta) < 0.16 and len(centres[0]) >= 9
        if not index:
            assert np.min(abs(centres[0] + 5)) < 0.17
        print(crossings[index], "peaks", [v.round(2).tolist() for v in centres])
        steps.append(
            dict(
                node=crossings[index],
                position=pair(
                    local(x, y) + (0.35 if index == 0 else -0.15) * np.exp(1j * yaw)
                ),
                yaw=yaw,
                offsets=(expect + delta).round(2).tolist(),
            )
        )
    # Markings below are traced from MA. The smaller 2021 triangle and
    # the current exclusion zone are two different layouts.
    lines = [
        (3.4, [(506, 359), (469, 458), (613, 612), (588, 639)]),
        (1.8, [(450, 501), (512, 567), (457, 579), (409, 599), (450, 501)]),
        (4, [(453, 506), (441, 514)]),
        (4, [(464, 519), (440, 535), (450, 577)]),
        (4, [(476, 529), (454, 544), (464, 575)]),
        (4, [(487, 541), (469, 551), (476, 572)]),
        (4, [(500, 553), (487, 558), (492, 569)]),
        (2.8, [(487, 512), (517, 535), (509, 543), (487, 512)]),
        (3.6, [(513, 565), (519, 560)]),
        (3.6, [(522, 558), (529, 552)]),
        (3.6, [(532, 549), (539, 543)]),
        (3.6, [(541, 541), (548, 536)]),
        (3.7, [(322, 711), (280, 696)]),
        (1.8, [(322, 711), (367, 600)]),
        (3.1, [(683, 677), (705, 653)]),
        (1.8, [(681, 678), (705, 700)]),
        (1.7, [(353, 530), (447, 284)]),
        (1.7, [(372, 568), (443, 393)]),
        (3.8, [(357, 536), (389, 549)]),
        (3.1, [(593, 657), (587, 661)]),
        (3.1, [(577, 648), (566, 655)]),
        (2.6, [(624, 572), (644, 574)]),
        (2.6, [(637, 584), (657, 587)]),
        (3.4, [(434, 389), (451, 340)]),
        (3.4, [(442, 350), (451, 340), (451, 355)]),
        (3.4, [(443, 362), (454, 356), (460, 343)]),
        (3.3, [(590, 560), (558, 528), (547, 526)]),
        (3.3, [(566, 536), (566, 522), (560, 514)]),
        (3.2, [(549, 533), (546, 525), (555, 522)]),
    ]
    # Widths in the inspection grid above. Points behind tree canopies,
    # pavement returns, corner fillets and vertical profiles are inferred.
    curbs = [
        [
            (529, 361),
            (512, 407),
            (512, 435),
            (521, 457),
            (548, 480),
            (606, 529),
            (658, 577),
            (696, 609),
            (724, 638),
        ],
        [
            (663, 707),
            (612, 670),
            (558, 637),
            (523, 620),
            (498, 617),
            (467, 621),
            (437, 630),
            (407, 646),
            (387, 667),
            (366, 705),
            (343, 762),
            (310, 823),
        ],
        [
            (236, 805),
            (252, 735),
            (273, 683),
            (304, 599),
            (327, 533),
            (368, 431),
            (400, 338),
        ],
    ]
    return dict(
        origin=pair(origin),
        node=verify(),
        ways=arms,
        turns=turns(),
        walks=steps,
        curbs=[trace(v) for v in curbs],
        marks=[[round(w / 11.5, 3), trace(v)] for w, v in lines],
        stop=pair(local(500, 458)),
        stopYaw=-2.72,
        island=trace([(450, 501), (512, 567), (457, 579), (409, 599)]),
    )


if __name__ == "__main__":
    data = survey()
    Path("core/harald.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    )
