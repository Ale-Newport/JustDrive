"""Reconstruct the upper oval over the GC-23 from the pinned PBF and two PNOA flights."""

from pathlib import Path
import json

import numpy as np
import osmium as osm
from pyproj import Transformer
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.optimize import least_squares
from scipy.signal import find_peaks
from parque import source
from patios import read

ring = [
    158806403,
    1326143062,
    1326143063,
    1326143064,
    1327272332,
    1327272337,
    1330241008,
]
# Clockwise, starting at the northbound exit. Signed counts select the
# first (outbound) or last (inbound) edges replaced at each mouth.
arms = {
    203236857: 2,
    1327272328: -2,
    1327272338: 1,
    763979020: -3,
    158806400: 1,
    179223597: -1,
    179223608: 1,
    158806399: -2,
    820510172: -2,
}
slips = {203236851: 2, 245973130: 4}
origin = 46405 + 11667j


def grid(x, y):
    # Plot coordinates on a crop of the 20 cm per pixel WMS image,
    # offset 2710 pixels from the top of the original request.
    return (x - 425 + 1j * (y - 425)) / 5


def pair(p):
    return [round(float(p.real), 4), round(float(p.imag), 4)]


def survey():
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    roads = {}
    controls = []
    ids = ring + list(arms) + list(slips)
    for way in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids))
    ):
        if not way.is_way() or way.id not in ids:
            continue
        if way.id in ring:
            assert way.tags["junction"] == "roundabout" and way.tags["lanes"] == "2"
        else:
            assert way.tags["oneway"] == "yes"
        nodes = []
        for n in way.nodes:
            x, y = tr(n.lon, n.lat)
            p = round(x - 410000, 1) + 1j * round(3120000 - y, 1) - origin
            if not nodes or abs(nodes[-1] - p) > 0.01:
                nodes.append(p)
        roads[way.id] = nodes
        if way.id in ring:
            controls += nodes[:-1]
    assert len(set(controls)) == len(controls) == 28
    assert {p for k in ring for p in roads[k][1:]} == set(controls)
    for k, count in arms.items():
        assert roads[k][0 if count > 0 else -1] in controls
    return roads, np.array(controls)


def intensity(flight, points):
    return map_coordinates(
        flight, [points.imag * 5 + 3134.5, points.real * 5 + 424.5], order=1
    )


def fit(ref, flights):
    def residual(u):
        a, b, rx, rz, tilt = u
        p = (ref - a - 1j * b) * np.exp(-1j * tilt)
        return (np.hypot(p.real / rx, p.imag / rz) - 1) * np.sqrt(rx * rz)

    solution = least_squares(residual, [0, 0, 29, 44, 0]).x
    a, b, rx, rz, tilt = solution
    angle = np.arange(720) * np.pi / 360
    axis = (
        a + 1j * b + (rx * np.cos(angle) + 1j * rz * np.sin(angle)) * np.exp(1j * tilt)
    )
    n = (rz * np.cos(angle) + 1j * rx * np.sin(angle)) * np.exp(1j * tilt)
    n /= abs(n)
    q = np.arange(-170, 170) * 0.05
    offsets = axis + q[:, None] * n
    scores = []
    for image in flights:
        g = intensity(image, offsets)
        scores.append(g - np.maximum(np.roll(g, 8, axis=0), np.roll(g, -8, axis=0)))

    def locate(score, low, high):
        m = np.where(((q[:, None] >= low) & (q[:, None] <= high)), score, -255)
        return q[m.argmax(axis=0)], m.max(axis=0)

    (u, s), (v, t) = [locate(f, -7.5, -4.9) for f in scores]
    ok = (abs(u - v) < 0.21) & (np.minimum(s, t) > 30)
    assert ok.sum() > 610
    i = np.arange(720)

    def smooth(y, sigma):
        return gaussian_filter1d(y, sigma, mode="wrap")

    inner = smooth(np.interp(i, i[ok], (u[ok] + v[ok]) / 2, period=720), 6)
    # The 2021 lane divider is much easier to see. Approximate offsets
    # read at intervals constrain the search to avoid cars and shadows.
    guide = np.interp(
        i,
        [0, 53, 110, 184, 250, 276, 330, 410, 470, 540, 580, 640, 700, 720],
        [
            0.48,
            -0.58,
            -0.52,
            -1.58,
            -2.21,
            -2.16,
            -1.05,
            -1,
            -0.53,
            -0.08,
            0.04,
            -0.09,
            0.5,
            0.48,
        ],
    )
    d, strength = locate(scores[1], guide - 0.33, guide + 0.33)
    bars = find_peaks(smooth(strength, 0.78), distance=14, height=24)[0]
    assert len(bars) >= 31
    divider = smooth(np.interp(i, bars, d[bars], period=720), 11)
    recent = locate(scores[0], divider - 0.25, divider + 0.25)[1]
    # The two largest gaps are partly obscured. Interpolate one dash in each.
    gaps = np.flatnonzero(np.diff(bars) > 35)
    dashes = sorted([*bars, *((bars[gaps] + bars[gaps + 1]) // 2)])
    print(
        "Ellipse", solution, "OSM residual RMS", np.mean(residual(solution) ** 2) ** 0.5
    )
    print(
        "Inner",
        int(ok.sum()),
        "of 720, median / P95 inter-flight offset",
        np.percentile(abs(u[ok] - v[ok]), [50, 95]),
    )
    print(
        "Divider peaks 2021",
        len(bars),
        "MA within 0.25 m, contrast >30",
        int((recent[bars] > 30).sum()),
        "interpolated",
        len(gaps),
    )
    print("Inner lane, p05/50/95", np.percentile(divider - inner, [5, 50, 95]))
    return axis, n, inner, divider, dashes


def gardens(flights):
    # Radial intensity jump from dark planting bed to the lighter surround.
    out = []
    for x, y in [(379, 310), (486, 319), (363, 541), (471, 548)]:
        rays = np.exp(1j * np.arange(72) * np.pi / 36)
        trial = grid(x, y)
        r = np.arange(2.4, 3.8, 0.05)[:, None]
        fits = []
        for image in flights:
            c = intensity(image, trial + (r + 0.24) * rays) - intensity(
                image, trial + (r - 0.24) * rays
            )
            obs = trial + r[c.argmax(axis=0), 0] * rays
            pts = obs[c.max(axis=0) > 12]
            assert len(pts) >= 25
            fits.append(
                least_squares(
                    lambda v: abs(pts - v[0] - 1j * v[1]) - v[2],
                    [trial.real, trial.imag, 3],
                    loss="soft_l1",
                    f_scale=0.09,
                ).x
            )
        print("Bed", np.round(fits, 2).tolist())
        assert np.linalg.norm(fits[0][:2] - fits[1][:2]) < 0.4
        out.append(np.mean(fits, axis=0).round(3).tolist())
    return out


def routes(roads, axis, n, divider):
    """Cubic centre lines with a common tangent on both sides of each join."""
    # The outer lane narrows at the southern hatched nose.
    space = np.interp(
        np.arange(720),
        [0, 45, 80, 120, 166, 200, 248, 330, 530, 580, 616, 672, 720],
        [2.91, 2.25, 2.02, 2.4, 2.39, 2.44, 2.94, 3.01, 2.93, 2.27, 2.1, 2.78, 2.91],
    )
    path = gaussian_filter1d(axis + n * (divider + space), 8, mode="wrap")
    loop = CubicSpline(np.arange(721), np.r_[path, path[0]], bc_type="periodic")
    phases = {p: int(np.argmin(abs(axis - p))) for k in ring for p in roads[k]}
    # Shift merge points along the ring for a tangent transition, especially
    # at the two closely spaced turns into and out of the west approach.
    angles = [294, 318, 22, 44, 127, 130, 175, 216, 236]
    for (k, c), angle in zip(arms.items(), angles):
        phases[roads[k][0 if c > 0 else -1]] = 2 * angle
    edges = []

    def store(k, a, b, points):
        edges.append(dict(way=k, a=pair(a), b=pair(b), curve=[pair(p) for p in points]))

    def unit(p):
        return p / abs(p)

    def split(k, legs, curve):
        # Exact subdivision, preserving the original graph and its controls.
        times = np.r_[0, np.cumsum(abs(np.diff(legs)))]
        for a, b, lo, hi in zip(legs, legs[1:], times, times[1:]):

            def cut(u, v, w):
                p = curve
                for d in [u, v, w]:
                    p = p[:-1] * (1 - d) + p[1:] * d
                return p[0]

            low, high = lo / times[-1], hi / times[-1]
            store(
                k,
                a,
                b,
                [
                    cut(low, low, low),
                    cut(low, low, high),
                    cut(low, high, high),
                    cut(high, high, high),
                ],
            )

    for k in ring:
        for a, b in zip(roads[k], roads[k][1:]):
            i, j = phases[a], phases[b]
            h = ((i - j) % 720) / 3
            assert 0 < h < 17
            store(
                k,
                a,
                b,
                [loop(i), loop(i) - h * loop(i, 1), loop(j) + h * loop(j, 1), loop(j)],
            )

    for k, c in arms.items():
        road = roads[k]
        legs = road[: c + 1] if c > 0 else road[c - 1 :]
        t = phases[legs[0] if c > 0 else legs[-1]]
        join = loop(t)
        along = -unit(loop(t, 1))
        if k == 1327272338:
            # Follow the continuing way east at the fork.
            heading = unit(grid(635.5, 469) - legs[-1])
        elif k == 158806400:
            heading = np.exp(1.63j)  # tangent to the reconstructed on-ramp
        else:
            heading = unit(
                road[c + 1] - road[c] if c > 0 else road[c - 1] - road[c - 2]
            )
        right = 1.56 if k in [203236857, 179223597, 179223608, 820510172] else 0
        anchor = (legs[-1] if c > 0 else legs[0]) + 1j * heading * right
        if c < 0:
            join, anchor = anchor, join
            along, heading = heading, along
        # Chord fractions of the two tangent handles.
        u, v = {
            158806399: (0.29, 0.47),
            179223597: (0.45, 0.32),
            158806400: (0.45, 0.30),
            1327272328: (0.43, 0.44),
            763979020: (0.35, 0.32),
        }.get(k, (0.34, 0.34))
        length = abs(anchor - join)
        curve = np.array(
            [join, join + u * length * along, anchor - v * length * heading, anchor]
        )
        split(k, legs, curve)
    # The two right-turn bypasses feed the outgoing lanes. They share the
    # last part of the footprint without crossing an artificial kerb.
    for k, target, idx in [(203236851, 203236857, 1), (245973130, 1327272338, 1)]:
        legs = roads[k][-slips[k] - 1 :]
        piece = [e for e in edges if e["way"] == target][idx - 1]["curve"]
        end = complex(*piece[-1])
        tangent = unit(end - complex(*piece[-2]))
        assert legs[-1] == roads[target][idx]
        initial = (
            (legs[0] - grid(594.5, 257))
            if k == 203236851
            else (legs[0] - roads[k][-slips[k] - 2])
        )
        size = abs(legs[0] - end)
        split(
            k,
            legs,
            np.array(
                [
                    legs[0],
                    legs[0] + unit(initial) * (0.26 if k == 245973130 else 0.46) * size,
                    end - (0.20 if k == 245973130 else 0.41) * size * tangent,
                    end,
                ]
            ),
        )
    return edges


# Outer kerb traces between the nine mouths and two bypasses. Transverse cuts meet the
# neighbouring graph sections. The two sides of the southern gore meet
# the motorway models before the portal, with a continuous surface.
sides = [
    [
        (490.7, 153.9),
        (505, 175),
        (524, 196),
        (539, 214),
        (555, 232),
    ],
    [
        (548, 251),
        (562, 261),
        (581, 273),
        (590, 285),
        (611, 294),
        (626.4, 303.4),
    ],
    [
        (629.6, 318.6),
        (612, 330),
        (594, 330),
        (598, 355),
        (602, 389),
        (602, 422),
        (600, 458),
        (616, 470),
    ],
    [
        (623, 484),
        (606, 507),
        (591, 533),
        (565, 584),
        (529, 642),
    ],
    [
        (513, 636),
        (501, 655),
        (495.3, 675.7),
    ],
    [
        (479.7, 676.3),
        (482, 664),
        (461, 677),
        (441, 684),
        (417, 687),
        (389, 683),
        (365, 675),
        (334, 659),
        (336.01, 647.5),
    ],
    [(290.23, 647.5), (292, 622), (289, 606), (278.5, 586.3)],
    [(268.5, 556.7), (260, 530), (258, 514.5)],
    [
        (238, 490.5),
        (243, 466),
        (247, 428),
        (251, 390),
        (258, 355),
        (270, 320),
        (285, 285),
        (301, 253),
        (284, 217.8),
    ],
    [
        (299, 213.2),
        (311, 229),
        (323, 227),
        (344, 209),
        (365, 189),
        (380, 183),
        (392.3, 162.2),
    ],
    [(421.7, 172.8), (425, 178), (444, 178), (462, 181), (460.3, 161.1)],
]


def markings(axis, n, inner, divider, dashes):
    marks = []

    def line(a, b, w):
        marks.append(dict(a=pair(a), b=pair(b), width=w))

    def trace(points, w=0.15):
        for a, b in zip(points, points[1:]):
            line(grid(*a), grid(*b), w)

    inside = axis + n * inner
    for a, b in zip(inside[::4], np.roll(inside[::4], -1)):
        line(a, b, 0.17)
    for i in dashes:
        p = axis[i] + n[i] * divider[i]
        d = -1j * n[i]
        line(p - d * 1.04, p + d * 1.04, 0.16)
    for j in [2, 3, 8]:
        pts = [grid(*p) for p in sides[j][1:-1]]
        for a, b in zip(pts, pts[1:]):
            v = 0.29j * (b - a) / abs(b - a)
            line(a + v, b + v, 0.15)
    for start, end, count in [
        ((368, 189), (421, 177), 9),
        ((581, 291), (590, 325), 6),
        ((273, 561), (284, 589), 6),
        ((490, 643), (506, 631), 3),
    ]:
        a, b = grid(*start), grid(*end)
        for k in range(count):
            line(a + (b - a) * k / count, a + (b - a) * (k + 0.59) / count, 0.39)
    trace([(303, 252), (329, 229)], 0.43)
    trace([(582, 290), (595, 294), (613, 298), (617, 298)])
    trace([(591, 325), (608, 328), (618, 325)])
    trace([(406, 178), (414, 171), (412, 178), (406, 178)], 0.28)
    trace([(595, 304), (609, 303), (596, 300), (595, 304)], 0.27)
    trace([(596, 322), (610, 321), (597, 317), (596, 322)], 0.27)
    # End points of the southern diagonal strokes read from the 2021 flight.
    trace(
        [
            (335, 645),
            (359, 655),
            (386, 661),
            (413, 664),
            (438, 663),
            (463, 657),
            (489, 645),
        ],
        0.21,
    )
    for x, y, X, Y in [
        (337, 652, 342, 649),
        (337, 657, 350, 651),
        (344, 662, 361, 656),
        (352, 667, 373, 659),
        (360, 671, 385, 661),
        (369, 675, 396, 662),
        (378, 678, 407, 664),
        (388, 681, 418, 664),
        (398, 683, 429, 664),
        (409, 685, 441, 662),
        (420, 685, 454, 659),
        (432, 684, 469, 654),
        (446, 681, 485, 647),
        (462, 675, 485, 657),
        (474, 667, 481, 661),
    ]:
        trace([(x, y), (X, Y)], 0.45)
    return marks


def build():
    roads, ref = survey()
    flights = [
        read("north.json", f).mean(axis=0) for f in ("ballena.jpg", "ballena21.jpg")
    ]
    axis, n, inner, divider, dashes = fit(ref, flights)
    kerb = axis + n * (inner - 0.335)
    return dict(
        origin=pair(origin),
        ring=ring,
        arms=list(arms) + list(slips),
        beds=gardens(flights),
        sides=[[pair(grid(*p)) for p in row] for row in sides],
        island=[pair(p) for p in kerb[::4]],
        marks=markings(axis, n, inner, divider, dashes),
        edges=routes(roads, axis, n, divider),
    )


if __name__ == "__main__":
    data = build()
    print("Edges", len(data["edges"]), "strokes", len(data["marks"]))
    (Path(__file__).parents[1] / "core" / "diaz.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    )
