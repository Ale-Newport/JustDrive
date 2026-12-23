"""Crossing, centre line and island north of the Alférez/Germán Pirez fork.

MA is in deep shadow. Keep thresholds low, but require repeated observations
in the transverse direction and measure widths at half prominence.
"""

import json
from pathlib import Path
import numpy as np
from mall_walk import Survey, grid, peaks, rounded

site = dict(x=46059, z=10797.8, yaw=1.7115432956496452, node=1710195274)


def pick(values, center, tolerance):
    eligible = [r for r in values if abs(r[0] - center) < tolerance]
    return min(eligible, key=lambda x: abs(x[0] - center), default=None)


def extract(image):
    u = np.arange(-72, 10.01, 0.05)
    q = np.arange(-6.0, 6.01, 0.05)
    v = grid(image, site, u, q)
    m = v[abs(u) < 1.25].mean(0)
    row = peaks(q, m, prominence=17, width=(5, 16), distance=13)
    stripes = []
    for j in range(-4, 5):
        peak = pick(row, j - 0.2, 0.28)
        if peak is None:
            stripes.append(None)
            continue
        x, w, p = peak
        mask = abs(u) < 5
        a = v[:, abs(q - x) < 0.13].mean(1)
        extent = peaks(u[mask], a[mask], prominence=15, width=(52, 94))
        stripes.append(dict(q=x, width=w, contrast=p, run=pick(extent, -0.45, 0.81)))

    def lengthwise(center):
        a = v[:, abs(q - center) < 0.09].mean(1)
        return peaks(u, a, prominence=14, width=(6, 19))

    # Intersect the diagonal strokes with four parallel survey lines.
    hatch = []
    for pos in [-9.34, -7.24, -5.23, -3.32]:
        points = []
        for x in [-0.42, -0.22, 0, 0.2]:
            match = pick(lengthwise(x), pos + x, 0.32)
            if match:
                points.append([x, *match])
        fit = None
        if len(points) >= 3:
            slope, start = np.polyfit(*np.array(points).T[:2], 1)
            if 0.47 < slope < 1.53:
                fit = [
                    start,
                    slope,
                    np.median(np.array(points)[:, 2]) / np.hypot(slope, 1),
                ]
        hatch.append(dict(points=points, fit=fit))

    # The 2018 and 2021 flights show diverging painted borders where the
    # later image shows a single stripe leading into a shorter hatched area.
    lines = []
    arrows = [[], []]
    for station in range(-68, -3):
        data = v[abs(u - station) < 0.38].mean(0)
        run = peaks(q, data, prominence=8, width=(2, 11))
        central = pick(run, 0.14, 0.29)
        outside = [
            pick(run, c, 0.25)
            for c in (-1.6 - 0.046 * (station + 4), 1.31 + 0.02 * (station + 4))
        ]
        lines.append(dict(u=station, center=central, flanks=outside))
    for j in range(10):
        s = -31.5 + j * 0.5
        run = peaks(q, v[abs(u - s) < 0.15].mean(0), prominence=8, width=(2, 19))
        for group, x in zip(arrows, [-1.24, 1.54]):
            group.append(pick(run, x, 0.28))
    # Locate oval paint. This is not a classification of the digits inside.
    ovals = []
    for x in [-1.29, 1.55]:
        ring = []
        for t in np.arange(0.0, 2 * np.pi, np.pi / 16):
            r = np.linspace(0.4, 1.65, 26)
            i = np.rint((-33.94 + 1.23 * r * np.cos(t) - u[0]) / 0.05).astype(int)
            k = np.rint((x + 0.73 * r * np.sin(t) - q[0]) / 0.05).astype(int)
            prof = v[i, k]
            run = peaks(r, prof, prominence=4, width=(2, 16))
            ring.append(pick(run, 1, 0.28))
        ovals.append(ring)
    return dict(stripes=stripes, hatch=hatch, arrows=arrows, lines=lines, ovals=ovals)


def measure():
    flights = [
        extract(Survey("saramago" + suffix + ".jpg")) for suffix in ("", "21", "18")
    ]
    return rounded(dict(site=site, flights=flights))


if __name__ == "__main__":
    Path("core/palm-crossing.json").write_text(
        json.dumps(measure(), sort_keys=True, separators=(",", ":")) + "\n"
    )
