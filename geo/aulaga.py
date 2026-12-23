"""Pavement, tapers and painted island north of Germán Pirez.

All inputs use the local coordinates of the school crossing and the same
SCNE frames as school_walk.py. Guides are read from the images, not OSM
turn restrictions. Keep a separate transverse fit per flight.
"""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from mall_walk import Survey, grid, peaks, rounded

u = np.arange(166.0, 265.01, 0.05)
q = np.arange(-27.0, 20.01, 0.05)

# Endpoints are manual guides in metres. The masks use separate widths
# because the thin paint is narrower than the 20 cm sampling interval.
island = [
    (188.04, 2.65, 191.42, -1.47, 0.18),
    (191.42, -1.47, 192.34, 0.04, 0.17),
    (192.34, 0.04, 193.52, 1.66, 0.17),
    (193.52, 1.66, 195.39, 2.55, 0.17),
    (188.04, 2.65, 192.09, 2.64, 0.17),
    (188.69, 1.85, 188.83, 2.62, 0.35),
    (192.09, 2.64, 195.33, 2.57, 0.14),
    (195.33, 2.57, 199.31, 2.29, 0.138),
    (189.81, 0.59, 190.59, 2.61, 0.39),
    (190.76, -0.62, 192.0, 2.61, 0.39),
    (191.15, 0.42, 192.48, 0.42, 0.37),
    (191.67, 1.76, 193.7, 1.76, 0.39),
    (186.67, -1.35, 190.31, -0.07, 0.27),
    (186.3, 0.01, 187.49, 1.43, 0.34),
    (186.31, 0.04, 185.73, 0.79, 0.19),
    (185.73, 0.79, 186.72, 1.49, 0.18),
    (186.72, 1.49, 187.4, 1.4, 0.2),
    (198.67, -0.16, 198.41, 1.29, 0.34),
    (198.67, -0.16, 195.91, -0.21, 0.16),
    (195.91, -0.21, 198.41, 1.29, 0.16),
    (201.25, -0.39, 200.94, 0.37, 0.31),
    (200.47, 0.58, 199.94, 1.28, 0.31),
    (199.62, 1.47, 199.27, 2.24, 0.31),
]
# Long solid lines and the beginning of the parking bays.
solid = [
    (177.6, 0.32, 180.17, 0.16, 0.144),
    (180.17, 0.16, 183.17, -0.41, 0.144),
    (183.17, -0.41, 186.61, -1.39, 0.144),
    (201.18, -0.46, 205.56, 0.54, 0.144),
    (205.56, 0.54, 209, 0.68, 0.144),
    (209, 0.68, 228, 0.77, 0.144),
    (228, 0.77, 249.85, 0.89, 0.144),
    (174.62, -5.51, 187.36, -5.54, 0.133),
    (171.6, 6.055, 201.15, 6.19, 0.11),
    (201.15, 6.19, 213.91, 4.68, 0.112),
    (205.53, -5.1, 223.04, -3.15, 0.115),
]


def trace(m, guide):
    a, b, c, d, w = guide
    t = np.linspace(0.13, 0.87, max(15, round(np.hypot(c - a, d - b) * 6)))
    z = (c - a) + 1j * (d - b)
    h = a + 1j * b + z * t
    normal = 1j * z / abs(z)
    offsets = np.arange(-0.22, 0.221, 0.02)[:, None]

    def scan(k):
        p = h + normal * (offsets + k)
        return map_coordinates(
            m, ((p.real - u[0]) / 0.05, (p.imag - q[0]) / 0.05), order=1
        )

    mid = scan(0)
    margin = 0.27 + w * 0.54
    signal = mid - 0.5 * (scan(-margin) + scan(margin))
    values = np.median(signal, axis=1)
    i = np.argmax(values)
    shift = offsets[i, 0]
    n = int((signal[i] > 11).sum())
    return dict(
        delta=shift,
        contrast=values[i],
        n=n,
        total=len(t),
        ok=bool(values[i] >= 13 and n >= 0.53 * len(t) and abs(shift) < 0.215),
    )


def lines(images, guides):
    rows = []
    for g in guides:
        checks = [trace(m, g) for m in images]
        ok = [v["delta"] for v in checks if v["ok"]]
        a, b, c, d, w = g
        shift = np.median(ok) if ok else 0
        z = complex(c - a, d - b)
        v = 1j * shift * z / abs(z)
        rows.append(
            dict(
                a=[a + v.real, b + v.imag],
                b=[c + v.real, d + v.imag],
                width=w,
                checks=checks,
            )
        )
    return rows


def matches(rows, x, r):
    hit = [p for p in rows if abs(p[0] - x) < r]
    if not hit:
        return None
    a, b, c = max(hit, key=lambda p: p[2])
    return dict(x=a, length=b, contrast=c)


def panels(images, t, start, end):
    rows = [
        peaks(
            u,
            -np.median(m[:, abs(q - t) < 0.31], axis=1),
            prominence=32,
            width=(27, 47),
        )
        for m in images
    ]
    out = [[matches(r, x, 0.48) for r in rows] for x in range(start, end, 4)]
    assert all(row[1] for row in out)
    return out


def dots(images, x, y, r, s, lo, hi):
    result = []
    # Follow a narrow guide and locate individual longitudinal peaks first.
    for m in images:
        i = (u >= lo - 1) & (u <= hi + 1)
        refs = np.interp(u[i], [x, y], [r, s])
        test = m[i].copy()
        test[np.abs(refs[:, None] - q) > 0.35] = -10
        rows = []
        for a, size, c in peaks(u[i], test.max(axis=1), prominence=22, width=(6, 26)):
            if a < lo or a > hi:
                continue
            region = abs(u[i] - a) < 0.17
            b = np.median(q[test[region].argmax(axis=1)])
            rows.append((a, size, c, b))
        result.append(rows)
    out = []
    for a, _, _, b in result[1]:

        def partner(row):
            ok = [v for v in row if abs(v[0] - a) < 0.39 and abs(v[3] - b) < 0.32]
            return min(ok, key=lambda v: abs(v[0] - a)) if ok else None

        data = [partner(row) for row in result]
        selected = data[0] or data[1]
        out.append(
            dict(
                x=selected[0],
                length=selected[1],
                q=selected[3],
                source=int(data[0] is None),
                checks=data,
            )
        )
    return out


def kerb(m, side, lo, hi):
    z = m[(u > lo) & (u <= hi)][::2]
    k = np.where(abs(q - (-5.07 if side < 0 else 6.65)) < 0.36)[0]
    g = side * (z[:, k + 2] - z[:, k - 3])
    i = np.argmax(g, axis=1)
    ok = g.max(axis=1) > 34
    value = np.median(q[k[i[ok]]])
    return dict(q=value, n=int(ok.sum()), total=len(z))


def lamps(images, x):
    rows = []
    for m in images:
        # Narrow highlights protruding over the western margin.
        v = np.median(m[:, (q > -3.49) & (q < -2.9)], axis=1)
        rows.append(matches(peaks(u, v, prominence=30, width=(2, 13)), x, 0.74))
    return rows


def bank(m):
    # One strongest bright edge per profile behind the east pavement.
    k = (u > 179) & (u < 250)
    z = m[k][::4]
    r = np.where((q >= 9.15) & (q < 10.35))[0]
    a = z[:, r]
    i = a.argmax(axis=1)
    good = a.max(axis=1) - z[:, abs(q - 10.87) < 0.2].mean(axis=1) > 29
    return dict(q=np.median(q[r[i[good]]]), n=int(good.sum()), total=len(i))


def clumps(photos, site):
    # Proxy for the location of broken ground, not a classification of species.
    out = []
    for low, high in [(10, 26), (-30, -8)]:
        data = []
        for photo in photos:
            a = photo.grid(
                np.arange(184, 252, 0.2),
                np.arange(low, high, 0.2),
                complex(site["x"], site["z"]),
                np.exp(1j * site["yaw"]),
            ).astype(float)
            z = a.mean(axis=0).reshape(34, 10, (high - low) // 2, 10)
            data.append(z.std(axis=(1, 3)))
        for i, j in zip(*np.where(data[0] > 21)):
            x, y = int(185 + 2 * i), int(low + 2 * j + 1)
            if (low < 0 and (x < 209 or y > -11)) or (low > 0 and y < 13):
                continue
            out.append([x, y, *[float(a[i, j]) for a in data]])
    return out


def measure():
    p, r = [
        complex(*v) for v in json.loads(Path("core/transit.json").read_text())["axis"]
    ]
    site = dict(x=p.real, z=p.imag, yaw=np.angle(r - p))
    photos = [Survey("saramago" + s + ".jpg") for s in ("", "21", "18")]
    images = [grid(img, site, u, q) for img in photos]
    return rounded(
        dict(
            bank=[bank(m) for m in images],
            clumps=clumps(photos, site),
            island=lines(images, island),
            solid=lines(images, solid),
            edges=[
                [kerb(m, s, lo, hi) for m in images]
                for s, lo, hi in [(1, 178, 205), (1, 206, 250), (-1, 206, 250)]
            ],
            tiles=[panels(images, 7.5, 181, 250), panels(images, -6.5, 207, 250)],
            lamps=[lamps(images, x) for x in [211.35, 249.2]],
            rows=[
                dots(images, *args)
                for args in [
                    (177, 186, 1.3, 2.7, 176.37, 187.15),
                    (192.3, 201.1, -1.6, -0.5, 192.43, 200.65),
                    (224, 250, -3.12, -2.81, 223.25, 250),
                    (213, 250, 4.59, 4.65, 214.48, 250),
                ]
            ],
        )
    )


if __name__ == "__main__":
    Path("core/aulaga.json").write_text(
        json.dumps(measure(), sort_keys=True, separators=(",", ":")) + "\n"
    )
