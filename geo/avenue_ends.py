"""Crossings at the ends of the Pintor Felo promenade and the southern hatch.

Coordinates in the carriageway frames, except diagonal paint on the median.
Images are ordered by year: 2018, 2021, maximum currency. Keep the independent
observations, including missing edges and interrupted runs of diagonal paint.
"""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from avenue import geo, local, sites
from mall_walk import Survey, grid, peaks, rounded
from paseo import axis

images = [Survey("pintor" + t + ".jpg") for t in ("18", "21", "")]
# Approximate longitudinal centre, first visible stripe, count, transverse bar.
# Two more stripes under the canopy in the NW cannot be confirmed.
windows = [
    [(4278024232, -240.05, 0.42, 8, -243.74), (4278024221, 175.06, -8.56, 10, 171.4)],
    [(4278024220, -174.36, -4.00, 10, -178.57), (4278024231, 240.49, -2.70, 10, 236.3)],
]
adjacent = [
    [(31545156, 4278024235), (820950676, 4278024219)],
    [(158857616, 4278024218), (158857616, 1709963606)],
]


def bar(v, u, q, seed):
    readings = []
    for j in range(0, len(q), 2):
        section = v[:, abs(q - q[j]) < 0.08].mean(axis=1)
        options = [
            p
            for p in peaks(u, section, prominence=24, width=(6, 15))
            if abs(p[0] - seed) < 0.38 and 0.32 < p[1] < 0.69
        ]
        if options:
            readings.append((q[j], *max(options, key=lambda p: p[2])))
    if len(readings) < 15:
        return
    row = np.array(readings)
    valid = row[abs(row[:, 1] - np.median(row[:, 1])) < 0.15]
    if len(valid) < 15:
        return
    return dict(
        u=np.median(valid[:, 1]),
        width=np.median(valid[:, 2]),
        n=len(valid),
        first=valid[0, 0],
        last=valid[-1, 0],
    )


def crossing(site, node, centre, first, count, stop):
    q = np.arange(-2, count + 1.01, 0.05) + first
    u = np.arange(-6, 4.01, 0.05) + centre
    views = [grid(image, site, u, q) for image in images]
    profiles = [
        peaks(
            q,
            np.median(v[abs(u - centre) < 1.07], axis=0),
            prominence=15,
            distance=14,
            width=(6, 15),
        )
        for v in views
    ]
    rows = []
    for j in range(count):
        matches = []
        for profile in profiles:
            options = [
                p
                for p in profile
                if abs(p[0] - first - j) < 0.20 and 0.34 < p[1] < 0.65
            ]
            matches.append(max(options, key=lambda p: p[2]) if options else None)
        assert matches[0] or matches[1], (node, j)
        source = max((i for i in [0, 1] if matches[i]), key=lambda i: matches[i][2])
        x, w, _ = matches[source]
        rows.append(dict(q=x, width=w, source=source, flights=matches))
    for sign, key in [(-1, "lo"), (1, "hi")]:
        found = []
        for row in rows:
            x = row["q"]
            scores = []
            for year, v in enumerate(views):
                contrast = v[:, abs(q - x) < 0.13].mean(axis=1) - np.median(
                    v[:, abs(abs(q - x) - 0.5) < 0.081], axis=1
                )
                y = gaussian_filter1d(contrast, 1.8)
                delta = -sign * (y[6:] - y[:-6])
                j = np.argmax(
                    np.where(abs(u[3:-3] - centre - 2 * sign) < 0.55, delta, -np.inf)
                )
                if delta[j] > 23 and y[j + 3 - 3 * sign] > 21:
                    scores.append((delta[j], u[j + 3], year))
            if scores:
                _, m, k = max(scores)
                found.append(m)
                row[key] = m
                row[key + "Source"] = k
        assert len(found) >= 5, (node, key)
        m = np.median(found)
        for row in rows:
            if key not in row or abs(row[key] - m) > 0.32:
                row[key] = m
                row[key + "Source"] = -1
    if stop is None:
        return dict(node=node, stripes=rows, bars=[])

    bars = [bar(v, u, q, stop) for v in views]
    a, b, _ = bars
    assert a and b and min(a["n"], b["n"]) > 30 and abs(a["u"] - b["u"]) < 0.15
    return dict(node=node, stripes=rows, bars=bars)


def diagonals(image):
    u = np.arange(178.3, 189.45, 0.1)
    q = np.arange(-10, 10, 0.05)
    v = grid(image, axis, u, q)
    profiles = [peaks(q, s, distance=11, prominence=46, width=(7, 18)) for s in v]
    result = []
    for k in range(-6, 6):
        matches = []
        for x, profile in zip(u, profiles):
            estimate = x - 184 + 2 * k
            if (
                estimate < -8.57
                or estimate > 7.45
                or x > 188.6 + 0.018 * (estimate + 1) ** 2
            ):
                continue
            for y, w, _ in profile:
                if abs(y - estimate) < 0.31 and 0.42 < w < 0.85:
                    matches.append((x, y, w))
        # Isolated responses above the planted nose are not part of the stripe.
        runs = np.split(
            np.array(matches), np.where(np.diff(np.array(matches)[:, 0]) > 0.52)[0] + 1
        )
        x, y, w = max(runs, key=len).T
        assert len(x) >= 4
        result.append(
            dict(
                lo=x.min(),
                hi=x.max(),
                offset=np.median(y - x),
                width=np.median(w) / np.sqrt(2),
                n=len(x),
            )
        )
    return result


def survey():
    data, _ = geo()
    tracks = []
    for i, site in enumerate(sites[1:3]):
        edges = [local(site, data[way][node]) for way, node in adjacent[i]]
        tracks.append(
            dict(
                way=site["way"],
                edges=edges,
                walks=[crossing(site, *args) for args in windows[i]],
            )
        )
    flights = [diagonals(im) for im in images]
    for a, b, c in zip(*flights):
        assert abs(b["offset"] - a["offset"]) < 0.17
        assert abs(b["offset"] - c["offset"]) < 0.24
    return rounded(dict(tracks=tracks, diagonals=flights))


if __name__ == "__main__":
    Path("core/avenue-ends.json").write_text(
        json.dumps(survey(), sort_keys=True, separators=(",", ":")) + "\n"
    )
