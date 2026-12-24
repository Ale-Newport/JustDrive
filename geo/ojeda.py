"""Doctor Domingo Rodríguez Ojeda. PNOA, EPSG:4083, local z south."""

import json
from pathlib import Path
import sys

import numpy as np
import shapely as sh
from scipy import ndimage as nd
from scipy.optimize import least_squares

from central_walk import Survey
from gregorio import dividers, register, rnd, runs
from palms import polar
from reina_sur import span

# OSM anchors, measured bearings, search centres for the zebra, number
# of stripes and windows for the approach bars, in the same frame.
frames = [
    (4278485231, 45920.1, 10032.5, -55.65, -0.13, -0.44, 10, -4.65),
    (4278485233, 45904.6, 10022, 124.34, -0.11, 0.39, 10, -3.85),
    (4278485238, 45903.3, 9961, 34, -0.50, 0.4, 6, -3.85),
    (1913352426, 45958.5, 9954.9, 134.56, -0.35, 0.67, 10, -3.54),
    (3972386417, 45971.3, 9967.6, -45.28, 0.78, -0.7, 10, -4.95),
    (4281948331, 45979.8, 10012.9, -150, -0.16, -0.58, 6, None),
]


def rim(img):
    center = 45935.01 + 9992.15j
    rays = np.exp(1j * np.deg2rad(np.arange(-180, 180, 0.1)))[:, None]
    rows = []
    for initial in (22.2, 25.86, 29.93, 34.02):
        radius = np.arange(initial - 0.99, initial + 1, 0.02)
        p = center + rays * radius
        m = polar(img, p).mean(0)
        peaks = m.argmax(1)
        keep = (m.max(1) > (105 if initial < 23 else 133)) & (peaks >= 6) & (peaks < 94)
        spots = p[np.where(keep)[0], peaks[keep]]

        def err(par):
            return abs(spots - complex(*par[:2])) - par[2]

        fit = least_squares(
            err, [center.real, center.imag, initial], loss="soft_l1", f_scale=0.065
        )
        assert fit.success
        if initial < 23:
            center = complex(*fit.x[:2])
        rows.append(
            dict(
                x=rnd(fit.x[0]),
                z=rnd(fit.x[1]),
                radius=rnd(fit.x[2]),
                count=int(keep.sum()),
                residuals=list(map(rnd, np.quantile(abs(fit.fun), [0.5, 0.9]))),
            )
        )
    return center, rows


def zebra(img, i):
    node, x, z, yaw, mid, offset, n, bar = frames[i]
    u = np.arange(-6, 4, 0.025)
    q = np.arange(-6, 6, 0.025)
    grid = img.grid(u, q, complex(x, z), np.exp(1j * np.deg2rad(yaw))).mean(0)
    f = nd.gaussian_filter(grid, (2, 2))
    gaps = (np.roll(f, 20, 1) + np.roll(f, -20, 1)) / 2
    contrast = (f - gaps) / (f + gaps + 12)
    level = np.median(contrast[abs(u - offset) < 1.4], axis=0)
    stripes = []
    for k in range(n):
        seed = mid + k - (n - 1) / 2
        group = abs(q - seed) < 0.41
        bounds = span(level[group], q[group], 0.015)
        if not bounds or not 0.26 < bounds[1] - bounds[0] < 0.72:
            continue
        t = np.mean(bounds)
        if abs(t - seed) > 0.138:
            continue
        window = abs(u - offset) < 2.57
        row = np.median(contrast[window][:, abs(q - t) < 0.1], axis=1)
        parts = [
            [rnd(u[window][a]), rnd(u[window][b - 1])]
            for a, b in runs(nd.binary_closing(row > 0.135, iterations=4))
            if b - a > 28
        ]
        if parts:
            stripes.append(
                dict(q=rnd(t), width=rnd(bounds[1] - bounds[0]), parts=parts)
            )
    bars = []
    if bar:
        use = abs(u - bar) < 0.45
        traces = grid[use][:, abs(q - mid) < n / 2 - 0.5]
        along = span(np.quantile(traces, 0.78, axis=1), u[use], 149)
        if along:
            t = np.mean(along)
            painted = (np.median(grid[abs(u - t) < 0.07], axis=0) > 153) & (
                abs(q - mid) < n / 2
            )
            for a, b in runs(painted):
                if b - a > 22:
                    bars.append(
                        [rnd(t), rnd(q[a]), rnd(q[b - 1]), rnd(along[1] - along[0])]
                    )
    return dict(
        node=node, x=x, z=z, yaw=yaw, mid=mid, offset=offset, stripes=stripes, bars=bars
    )


def give(img, center):
    # Local tangent strips. Keep disconnected rectangles. Never fill
    # gaps under vehicles from a regular pitch.
    groups = []
    for lo, hi, r1, r2 in [
        (93, 114, 34.84, 33.26),
        (14.6, 21.5, 34.71, 34.26),
        (288, 308, 34.3, 33.55),
        (216.5, 227, 34.42, 34.15),
    ]:
        a = np.arange(lo, hi, 0.04)
        base = np.interp(a, [lo, hi], [r1, r2])
        d = np.arange(-0.56, 0.57, 0.025)
        p = np.exp(1j * np.deg2rad(a[:, None])) * (base[:, None] + d)
        m = nd.gaussian_filter(polar(img, center + p).mean(0), (1.2, 1.3))
        row = []
        for i, j in runs(m.max(1) > 164):
            if not 0.76 < (j - i) * 0.04 < 1.78:
                continue
            bounds = span(m[i:j].mean(0), d, 151)
            if not bounds or not 0.18 < bounds[1] - bounds[0] < 0.57:
                continue
            s, e = [
                np.exp(1j * np.deg2rad(a[k])) * (base[k] + np.mean(bounds))
                for k in [i, j - 1]
            ]
            row.append(
                list(map(rnd, [s.real, s.imag, e.real, e.imag, bounds[1] - bounds[0]]))
            )
        groups.append(row)
    return groups


def ground(img, center):
    # Interpreted limits of disturbed soil. Exclude the retaining wall
    # and road margins. Store only a shade class per two-metre cell.
    lots = [
        [
            (1862, 1171),
            (2047, 1118),
            (2327, 1300),
            (2264, 1466),
            (2261, 1596),
            (2290, 1683),
            (2159, 1887),
            (1669, 1511),
        ],
        [
            (1670, 1543),
            (2141, 1916),
            (1972, 2150),
            (1621, 1935),
            (1516, 1855),
            (1532, 1783),
        ],
        [
            (2473, 2059),
            (2624, 1899),
            (2794, 1857),
            (2954, 1749),
            (3281, 1921),
            (3216, 2094),
            (3095, 2253),
            (2714, 2138),
        ],
    ]
    cells = []
    for ring in lots:
        points = [(img.corner + 0.1 * complex(x, z) - center) for x, z in ring]
        parcel = sh.Polygon([(p.real, p.imag) for p in points])
        for x in range(-114, 64, 2):
            for z in range(-44, 90, 2):
                if not parcel.contains(sh.box(x, z, x + 2, z + 2)):
                    continue
                q = center + complex(x, z) - img.corner
                i, j = round(q.imag * 10), round(q.real * 10)
                level = np.median(img.rgb[:, i : i + 20, j : j + 20])
                cells.append([x, z, int(np.clip((level - 37) / 15, 0, 9))])
    return cells


def main():
    flights = []
    for tag in ("", "21", "18"):
        img = Survey("mimosa" + tag + ".jpg", 0.1)
        center, rows = rim(img)
        circles = dividers(img, center, [r["radius"] for r in rows[1:3]])
        print(
            tag or "MA", rows[0], [r["radius"] for r in rows], list(map(len, circles))
        )
        flights.append(dict(**rows[0], outer=rows[1:], dividers=circles))
        if not tag:
            walks = [zebra(img, i) for i in range(len(frames))]
            marks = give(img, center)
            lots = ground(img, center)
            print("soil", len(lots))
        elif tag == "21":
            # A car covers the departing lane of Julio Barry in MA.
            # Only recover the obscured side, with its source identified.
            walks[5]["stripes"] = [s for s in walks[5]["stripes"] if s["q"] >= -0.2]
            for stripe in zebra(img, 5)["stripes"]:
                if stripe["q"] < -0.2:
                    walks[5]["stripes"].append(dict(**stripe, flight=2021))
    trees = register(walks, range(11170773681, 11170773684))
    print(
        "give",
        list(map(len, marks)),
        "stripes",
        [len(w["stripes"]) for w in walks],
        "bars",
        [len(w["bars"]) for w in walks],
    )
    result = dict(flights=flights, give=marks, walks=walks, trees=trees, lots=lots)
    content = json.dumps(result, separators=(",", ":")) + "\n"
    file = Path("core/ojeda.json")
    if "--check" in sys.argv:
        assert file.read_text() == content
    else:
        file.write_text(content)


if __name__ == "__main__":
    main()
