"""Pasos en los accesos oeste, sur y este de Valeriano García Vilela.
El marco de cada paso apunta en sentido de la circulación.
"""

from math import pi
import numpy as np
from avenue_ends import grid, peaks, images
import json
from pathlib import Path
from avenue_ends import crossing, rounded

windows = [
    (
        -pi + 0.386,
        [
            (158806405, 4275735090, 42.33, -10.80, 46.56),
            (158806408, 4275735092, 42.48, 1.70, 38.22),
        ],
    ),
    (
        1.946,
        [
            (31545102, 4278024209, 45.26, -17.93, 49.60),
            (31545092, 4278024211, 45.03, 4.52, None),
        ],
    ),
    (
        0.589,
        [
            (40890543, 4278024214, 46.34, -10.98, 50.58),
            (40890552, 4278024212, 46.15, 1.50, 41.91),
        ],
    ),
]
# Rectified on the outgoing bearing. At u=31 the bands run through
# successive points on the transverse axis. Fit their pitch locally and
# keep only continuous intervals supported by each individual image.
hatching = [
    (1.0, -6.64, 2, 7, -4.1, 6.3),
    (0.623, -13.69, 1.65, 13, -10.75, 6.91),
    (0.398, -4.59, 1.51, 6, -5.34, 5.24),
]


def diagonals(image, angle, window):
    slope, first, pitch, count, left, right = window
    u = np.arange(28, 41, 0.1)
    q = np.arange(-13, 10, 0.05)
    v = grid(image, dict(x=45468.382, z=11483.694, yaw=angle), u, q)
    rows = [peaks(q, y, prominence=40, width=(6, 19), distance=18) for y in v]
    lines = []
    for i in range(count):
        offset = first + pitch * i
        samples = []
        for x, profile in zip(u, rows):
            for y, w, _ in profile:
                if (
                    left < y < right
                    and np.hypot(x, y) > 30.19
                    and abs(y - offset - slope * (x - 31)) < 0.205
                    and 0.36 < w / np.hypot(1, slope) < 0.65
                ):
                    samples.append((x, y, w))
        if not samples:
            lines.append(None)
            continue
        a = np.array(samples)
        x, y, w = max(np.split(a, np.where(np.diff(a[:, 0]) > 0.41)[0] + 1), key=len).T
        if len(x) < 6:
            lines.append(None)
            continue
        lines.append(
            dict(
                lo=x.min(),
                hi=x.max(),
                offset=np.median(y - slope * (x - 31)),
                width=np.median(w) / np.hypot(1, slope),
                n=len(x),
            )
        )
    return lines


def arrow(yaw, seed, guess):
    # The western shaft runs to the edge of this crop. Record the limit
    # rather than extending the tail into the neighbouring image.
    u = np.arange(guess - 4, 56.91 if yaw < 0 else guess + 4, 0.05)
    q = np.arange(seed - 0.95, seed + 0.95, 0.05)
    result = []
    for im in images:
        v = grid(im, dict(x=45468.382, z=11483.694, yaw=yaw), u, q)
        found = [
            p
            for p in peaks(
                q, np.percentile(v, 55, axis=0), prominence=24, width=(4, 11)
            )
            if abs(p[0] - seed) < 0.24
        ]
        if not found:
            result.append(None)
            continue
        x, w, _ = max(found, key=lambda p: p[2])
        row = v[:, abs(q - x) < 0.08].mean(1)
        far = v[:, abs(q - x) > 0.61].mean(1)
        spans = np.where(row > far + 30)[0]
        run = max(np.split(spans, np.where(np.diff(spans) > 6)[0] + 1), key=len)
        assert len(run) > 63
        result.append(
            dict(
                q=x,
                width=w,
                lo=u[run[0]],
                hi=u[run[-1]],
                clipped=bool(run[-1] == len(u) - 1),
            )
        )
    a, b, _ = result
    assert a and b and abs(a["q"] - b["q"]) < 0.05 and abs(a["lo"] - b["lo"]) < 0.18
    return result


arrows = [
    [arrow(windows[0][0], q, 53.8) for q in (-7.85, -4.7)],
    [],
    [arrow(windows[2][0], q, 57.8) for q in (-7.98, -4.8)],
]


def planting():
    """Only keep low cover. The eight trees come directly from OSM."""
    axis = np.arange(-20, 20, 0.2)
    x, z = np.meshgrid(axis, axis)
    r = np.hypot(x, z)
    angle = np.arctan2(z, x)
    green = []
    for im in images:
        red, g, b = (
            im.grid(axis, axis, 45468.382 + 11483.694j, 1 + 0j)
            .transpose(0, 2, 1)
            .astype(float)
        )
        green.append(
            (2 * g > red + b + 7) & (g > red * 1.03) & (g > b * 0.94) & (g > 18)
        )

    def fractions(mask):
        return [v[mask].mean() for v in green]

    cells = []
    for dx in range(-12, 13, 2):
        for dz in range(-12, 13, 2):
            if np.hypot(dx, dz) > 12:
                continue
            cover = fractions((abs(x - dx) < 0.98) & (abs(z - dz) < 0.98))
            if min(cover[1:]) >= 0.32:
                cells.append([dx, dz, *cover])
    # Four dark green arcs in the most recent image. Reject isolated
    # responses, trees outside the island and the shadow from the north.
    outer = []
    for i in range(72):
        f = fractions((r > 18) & (r < 19.52) & (np.floor((angle + pi) * 36 / pi) == i))
        outer.append(f)
    arcs = []
    for j in range(72):
        if outer[j][2] > 0.42 and max(outer[j - 1][2], outer[(j + 1) % 72][2]) > 0.42:
            arcs.append([j, *outer[j]])
    return dict(cells=cells, arcs=arcs)


data = []
for angle, pair in windows:
    for i, (way, node, u, q, stop) in enumerate(pair):
        s = 2 * i - 1
        site = dict(x=45468.382, z=11483.694, yaw=angle + (1 - i) * pi)
        row = crossing(
            site,
            node,
            s * u,
            q if i else -q - 9,
            10,
            s * stop if stop is not None else None,
        )
        data.append(dict(way=way, yaw=site["yaw"], sign=s, **row))
        assert all(t["flights"][1] for t in row["stripes"])

tips = []
for (yaw, _), window in zip(windows, hatching):
    flights = [diagonals(im, yaw, window) for im in images]
    tips.append(dict(slope=window[0], flights=flights))
    for a, b, c in zip(*flights):
        assert a and b and abs(a["offset"] - b["offset"]) < 0.08
        if c:
            assert abs(c["offset"] - b["offset"]) < 0.18
Path("core/radiales.json").write_text(
    json.dumps(
        rounded(dict(crossings=data, tips=tips, garden=planting(), arrows=arrows)),
        sort_keys=True,
        separators=(",", ":"),
    )
    + "\n"
)
