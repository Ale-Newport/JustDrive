"""Court markings and adjacent service road. Local axes in EPSG 4083.
Order of observations is 2018, 2021 and maximum currency. Do not copy
colours from the source raster. Keep each contrast reading separately.
"""

import json
import gzip
from scipy.stats import theilslopes
from scipy.signal import find_peaks
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from central_walk import Survey
from mall_walk import peaks, rounded
from statistics import median

with gzip.open("public/palmas/detail.bin") as f:
    paths = {
        str(r[1]): list(zip(r[2::2], r[3::2]))
        for group in json.load(f).values()
        for r in group
        if r[0] == "pitch" and 1303693447 <= r[1] <= 1303693449
    }
assert len(paths) == 3
# Neighboring one-storey sports hall 1303693450 shares a complete side.
with gzip.open("public/world/tiles/46_10.bin") as f:
    (hall,) = [
        r
        for r in json.load(f)
        if r[1:3] == list(paths["1303693449"][1])
        and r[-2:] == list(paths["1303693449"][2])
    ]
a, b = (complex(*p) / 10 for p in paths["1303693447"][2:4])
# Imported OSM nodes 1710195334, 1710195205 and 1710195201, in dm.
way = 158895456
spine = [[462272, 107077], [461498, 106977], [461449, 107013]]
start, end = (complex(*p) / 10 for p in spine[:2])
with gzip.open("public/palmas/detail.bin") as f:
    plots = {
        r[1]: list(zip(r[2::2], r[3::2]))
        for group in json.load(f).values()
        for r in group
        if r[0] == "garden" and r[1] in (1302946823, 1302946822)
    }


def street(p):
    z = (complex(*p) / 10 - end) * abs(start - end) / (start - end)
    return [z.real, z.imag]


west, east = plots[1302946823], plots[1302946822]
garden = [street(p) for p in west[-9:] + west[:1] + east[16:19]]
assert all(b[0] > a[0] for a, b in zip(garden, garden[1:]))
landing = [street(p) for p in [west[0], west[1], east[15], east[16]]]
images = [
    [Survey(name + t + ".jpg", 0.1) for t in ("18", "21", "")]
    for name in ("patioalto", "fondosaco")
]


def grid(i, j, u, q):
    centre, direction = [(a, b - a), (end, start - end)][i]
    return (
        images[i][j].grid(u, q, centre, direction / abs(direction)).transpose(2, 1, 0)
    )


def court(j):
    u = np.arange(-2, 41, 0.04)
    q = np.arange(-42, -19, 0.04)
    v = grid(0, j, u, q)[:, :, 1:].mean(-1)

    def marks(axis, y, windows):
        options = peaks(axis, y, prominence=12, width=(3, 14))
        return [
            max(
                (t for t in options if abs(t[0] - x) < 0.29),
                key=lambda p: p[2],
                default=None,
            )
            for x in windows
        ]

    col = np.percentile(v[(q > -38.5) & (q < -22.25)], 62, 0)
    lines = marks(
        u,
        col,
        [2.3, 3.33, 6.35, 10.22, 13.2, 14.24, 15.8, 16.84, 19.82, 23.75, 26.7, 27.8],
    )
    rows = []
    for mid in (8.6, 22):
        contrast = np.percentile(v[:, abs(u - mid) < 5], 70, 1)
        rows.append(marks(q, contrast, [-39.19, -34.7, -30.51, -26.44, -21.89]))
    roof = np.median(v[abs(q + 30) < 6], 0)
    samples = u[(roof > 182) & (u > 28)]
    assert len(samples) > 150
    return dict(lines=lines, rows=rows, roof=[samples[0], samples[-1]])


def combine(views):
    return [
        median(vals) if len(vals := [p[0] for p in hits if p]) >= 2 else None
        for hits in zip(*views)
    ]


def lids(j, x, z):
    # A bright centre surrounded by a dark ring in both historical images.
    if j == 2:
        # A vehicle obscures the first location. The second gives no clear
        # response in the recent flight. Do not infer the outlines from it.
        return None
    u = np.arange(x - 1, x + 1, 0.025)
    q = np.arange(z - 1, z + 1, 0.025)
    v = grid(1, j, u, q).mean(-1)
    options = []
    for X in u[30:51:2]:
        for Z in q[30:51:2]:
            r = np.hypot(u - X, q[:, None] - Z)
            core = np.mean(v[r < 0.18])
            ring = np.mean(v[(r > 0.41) & (r < 0.61)])
            options.append((core - ring, X, Z))
    strength, X, Z = max(options)
    r = np.hypot(u - X, q[:, None] - Z)
    y = [np.mean(v[abs(r - d) < 0.018]) for d in np.arange(0, 0.66, 0.025)]
    radius = np.interp(
        (y[0] + np.min(y)) * 0.5,
        np.minimum.accumulate(y)[::-1],
        np.arange(0, 0.66, 0.025)[::-1],
    )
    return [X, Z, radius, strength]


def service(j):
    u = np.arange(-15, 69, 0.1)
    q = np.arange(-6, 13, 0.05)
    v = grid(1, j, u, q).mean(-1)

    def edge(y, x, sign):
        s = gaussian_filter1d(y, 1.3)
        delta = sign * (s[6:] - s[:-6])
        k = np.argmax(np.where(abs(q[3:-3] - x) < 0.41, delta, -np.inf))
        if delta[k] > 24:
            return [q[k + 3], delta[k]]

    sides = []
    for k in range(8, 63, 5):
        y = np.median(v[:, (u >= k) & (u < k + 5)], 1)
        sides.append([edge(y, -2.62, -1), edge(y, 3.55, 1)])
    # Resolve repeated bands across the gap between the two gardens.
    # Preserve missing observations instead of assuming every band is real.
    z = np.arange(6.7, 15.4, 0.025)
    stairs = grid(1, j, np.arange(43.5, 46.2, 0.025), z).mean(-1)
    y = np.median(stairs, 1)
    lows, _ = find_peaks(-y, distance=9, prominence=5)
    bands = [
        min(
            (z[i] for i in lows if abs(z[i] - k) < 0.155),
            key=lambda p: abs(p - k),
            default=None,
        )
        for k in np.linspace(7.617, 14.8, 18)
    ]
    return dict(bands=bands, kerbs=sides, lids=[lids(j, -3, 3.2), lids(j, -0.8, 1.3)])


views = [court(j) for j in range(3)]
lines = combine(t["lines"] for t in views)
rows = [combine(t["rows"][i] for t in views) for i in [0, 1]]
road = [service(j) for j in range(3)]

assert all(v is not None for v in lines + rows[0] + rows[1])
# Robust slopes through individual 5 m bins. Pool both sides for a
# parallel fit (cars mask many of the transitions, especially in MA).
clouds = [
    [
        (10.5 + 5 * i, p[0])
        for v in road
        for i, row in enumerate(v["kerbs"])
        if (p := row[j])
    ]
    for j in [0, 1]
]
assert min(map(len, clouds)) >= 18
slope = round(
    float(median(theilslopes(*zip(*[(y, x) for x, y in c])).slope for c in clouds)), 3
)
edges = [median(y - slope * x for x, y in c) for c in clouds]
assert 6 < edges[1] - edges[0] < 6.5
covers = []
for i in [0, 1]:
    hits = [v["lids"][i] for v in road if v["lids"][i]]
    assert len(hits) >= 2 and min(h[3] for h in hits) > 30
    assert all(max(a) - min(a) < 0.1 for a in list(zip(*hits))[:3])
    covers.append([median(a) for a in list(zip(*hits))[:3]])
bands = combine([[x] if x is not None else None for x in t["bands"]] for t in road)
observed = [(x, i) for i, x in enumerate(bands) if x is not None]
fit = theilslopes(*zip(*observed), method="joint")
assert len(observed) >= 12 and 0.39 < fit.slope < 0.45
data = rounded(
    dict(
        paths=paths,
        garden=garden,
        landing=landing,
        bands=bands,
        stairFit=[fit.intercept, fit.slope],
        hall=hall,
        way=way,
        spine=spine,
        views=views,
        lines=lines,
        rows=rows,
        road=road,
        slope=slope,
        edges=edges,
        covers=covers,
    )
)
Path("core/patio-alto.json").write_text(
    json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
)
