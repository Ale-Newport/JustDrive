"""Crossings on Calle Mimosa from Calle Nardo past Calle Gardenia."""

import sys
import json
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from central_walk import Survey
from gregorio import runs, rnd
from reina_sur import span

axis = [45805.6, 9911.6, 128.72]
origin = complex(*axis[:2])
bearing = np.exp(1j * np.deg2rad(axis[2]))
sites = [
    (11186718409, 0, -0.453),
    (11186718410, 73.65, -0.01),
    (11186718411, 106.32, 0.154),
]


def crossing(img, node, s, mid):
    u = np.arange(-6, 6, 0.025) + s
    q = np.arange(-6, 6, 0.025)
    values = img.grid(u, q, origin, bearing).mean(0)
    field = nd.gaussian_filter(values, (2, 1.3))
    gaps = (np.roll(field, 20, 1) + np.roll(field, -20, 1)) / 2
    contrast = (field - gaps) / (field + gaps + 2)
    level = np.median(contrast[abs(u - s) < 1.5], axis=0)
    stripes = []
    for i in range(-4, 5):
        zone = abs(q - mid - i) < 0.42
        edge = span(level[zone], q[zone], 0.04)
        if not edge or not 0.26 < edge[1] - edge[0] < 0.69:
            continue
        t = np.mean(edge)
        lo = abs(u - s) < 2.57
        row = np.median(contrast[lo][:, abs(q - t) < 0.12], axis=1)
        parts = [
            [rnd(u[lo][a]), rnd(u[lo][b - 1])]
            for a, b in runs(nd.binary_closing(row > 0.116, iterations=4))
            if b - a > 26
        ]
        if parts:
            stripes.append(
                [rnd(t), rnd(edge[1] - edge[0]), *max(parts, key=lambda p: p[1] - p[0])]
            )
    bars = []
    for side in [1, -1]:
        group = abs(u - s + 4.2 * side) < 0.6
        band = (q * side > 0.34) & (q * side < 3.32)
        row = np.median(field[group][:, band], axis=1)
        # Work relative to the background to recover low contrast stripes.
        limit = np.percentile(row, 15) + 0.48 * np.ptp(row)
        cross = span(row, u[group], limit)
        if not cross or not 0.29 < cross[1] - cross[0] < 0.7:
            continue
        d = np.mean(cross)
        slice_ = np.median(field[abs(u - d) < 0.07], axis=0)
        base = np.minimum(
            field[np.argmin(abs(u - d - 0.42))], field[np.argmin(abs(u - d + 0.42))]
        )
        mask = (slice_ > 1.3 * base) & (q * side > -0.33) & (q * side < 4.2)
        for a, b in runs(nd.binary_closing(mask, iterations=3)):
            if b - a > 20:
                bars.append(
                    [rnd(d), rnd(cross[1] - cross[0]), rnd(q[a]), rnd(q[b - 1])]
                )
    return dict(node=node, u=s, mid=mid, stripes=stripes, bars=bars)


def main():
    flights = []
    for tag in ("", "21", "18"):
        img = Survey("mimosa" + tag + ".jpg", 0.1)
        rows = [crossing(img, *args) for args in sites]
        print(tag or "MA", [(len(w["stripes"]), w["bars"]) for w in rows])
        flights.append(rows)
    out = Path("core/mimosa.json")
    text = json.dumps(dict(axis=axis, flights=flights), separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert out.read_text() == text
    else:
        out.write_text(text)


if __name__ == "__main__":
    main()
