"""Cross-section of the crossing opposite the school on Diego Betancor Suárez.
Distances refer to the crossing node and the next OSM vertex, in metres.
"""

import json
from pathlib import Path
from feria_walk import rounded
from central_walk import Survey
from mall_walk import peaks
import numpy as np

start = 46231.6 + 10683.4j
north = 46235.5 + 10660.1j
bearing = (north - start) / abs(north - start)


def grid(img, u, q):
    return img.grid(u, q, start, bearing).transpose(2, 1, 0)


def pick(candidates, guess, tolerance):
    rows = [
        (float(x), float(w)) for x, w, _ in candidates if abs(x - guess) < tolerance
    ]
    return min(rows, key=lambda a: abs(a[0] - guess), default=None)


def roof(img):
    # Work on the OSM polygon's local frame. Only interior colour breaks
    # are used. The outline itself stays on the imported building.
    u = np.arange(-9, 14.01, 0.1)
    q = np.arange(-50, -18, 0.1)
    rgb = grid(img, u, q)

    def edge(axis, row, target):
        grad = np.max(abs(row[2:] - row[:-2]), 1) / 2
        peaks1 = peaks(axis[1:-1], grad, prominence=12, distance=10, width=(1, 15))
        result = pick(peaks1, target, 0.66)
        return result[0] if result else None

    def horizontal(lo, hi, x):
        return edge(q, np.median(rgb[:, (u > lo) & (u < hi)], 1), x)

    def vertical(lo, hi, x):
        return edge(u, np.median(rgb[(q > lo) & (q < hi)], 0), x)

    return dict(
        ridge=horizontal(-6, 6, -44.85),
        eaves=horizontal(-6, -1, -35.55),
        dark=horizontal(2, 6, -30.45),
        notch=horizontal(-6, -1, -27.1),
        corner=vertical(-26.8, -22, -0.33),
        step=vertical(-30, -28, 3.55),
    )


def measure(suffix):
    u = np.arange(-21, 22, 0.02)
    q = np.arange(-12, 10, 0.02)
    img = Survey("diego" + suffix + ".jpg", 0.1)
    v = grid(img, u, q).mean(-1)
    y = np.percentile(v[:, abs(u) < 1.36], 55, 1)
    rows = peaks(q, y, prominence=8, width=(11, 40), distance=28)
    # Only the inner fourteen stations are legible in the latest flight.
    # A vehicle and tree canopy obscure the western tip. Never infer an
    # extra band from a bright roof or the back of the pavement.
    bands = [pick(rows, k + 0.24, 0.14) for k in range(-9, 6)]
    runs = []
    bars = []
    for lo, hi, sign in [(-4.1, -0.17, 1), (0.65, 5.25, -1)]:
        a = np.percentile(v[(q > lo) & (q < hi)], 80, 0)
        p = peaks(u, a, prominence=9, width=(8, 370))
        runs.append(pick(p, 0, 0.24))
        bars.append(pick(p, 4.35 * sign, 0.38))
    assert all(r and 3.8 < r[1] < 6.3 for r in runs)
    assert all(r and 0.35 < r[1] < 0.72 for r in bars)
    stems = []
    for x in (-12, 12):
        y = np.median(v[:, abs(u - x) < 0.72], 1)
        p = peaks(q, y, prominence=8, width=(5, 25))
        stems.append([pick(p, k, 0.19) for k in (-2.2, 0.39, 2.9)])
    return dict(roof=roof(img), bands=bands, runs=runs, bars=bars, stems=stems)


if __name__ == "__main__":
    flights = [measure(x) for x in ("", "21", "18")]
    ma, prior, old = flights
    assert ma["bands"][0] is None and all(ma["bands"][1:]) and all(prior["bands"])
    assert abs(np.diff([r[0] for r in ma["bands"][1:]]) - 1).max() < 0.05
    assert all(ma["stems"][0])
    assert all(v is not None for v in ma["roof"].values())
    for k in ma["roof"]:
        values = [a["roof"][k] for a in flights if a["roof"][k] is not None]
        assert len(values) >= 2 and np.ptp(values) < 0.61, (k, values)
    data = dict(
        site=dict(x=start.real, z=start.imag),
        way=158895455,
        crossing=4281947739,
        flights=flights,
    )
    Path("core/diego.json").write_text(
        json.dumps(rounded(data), sort_keys=True, separators=(",", ":")) + "\n"
    )
