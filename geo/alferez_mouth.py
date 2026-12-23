"""Sample the southern split of Alférez in the Germán Pirez local frame."""

import gzip
import json
from pathlib import Path
import numpy as np
from pirez_fork import Survey, grid, nearest, peaks, rounded, site

u = np.arange(12.0, 61, 0.05)
q = np.arange(-15.0, 8, 0.05)
# Windows traced on the 2021 ortho. Cars obscure sections of both rows.
curve = [
    [17, -11.26],
    [23, -10.07],
    [29, -8.40],
    [33, -7.35],
    [39, -5.75],
    [45, -4.41],
    [49, -3.55],
    [53, -2.67],
    [56, -2.77],
]


def measure(key):
    v = grid(Survey("saramago" + key + ".jpg"), site, u, q)

    def row(t):
        return np.median(v[abs(u - t) < 0.11], axis=0)

    # Locate the outer brightness transitions of the island, allowing for
    # a dark wall inside it. Discard low contrast sections under the roof shadow.
    island = []
    for t in np.arange(18, 26.51, 0.5):
        y = row(t)
        zones = (q > -8.0 + 0.229 * (t - 18)) & (q < -3.55)
        base = np.median(y[(q > -3.52) & (q < -2.37)])
        high = np.percentile(y[zones], 80)
        x = q[zones & (y >= (base + high) * 0.5)]
        island.append([t, x[0], x[-1]] if high > base + 26 and len(x) > 10 else None)
    toe = []
    for x in np.arange(-5.4, -4.49, 0.1):
        p = np.mean(v[:, abs(q - x) < 0.06], axis=1)
        low = np.median(p[(u > 27.6) & (u < 29)])
        high = np.percentile(p[(u > 25) & (u < 26.83)], 75)
        z = u[(u > 25.4) & (u < 27.6) & (p > (low + high) * 0.5)]
        if len(z) and high > low + 26:
            toe.append([x, z[-1]])
    centre = []
    for t in np.arange(26, 56, 0.25):
        m = nearest(
            peaks(q, row(t), prominence=18, width=(2, 10)), 0.59 - 0.009 * t, 0.28
        )
        if m is not None:
            centre.append([t, *m])

    def dashes(line, expected):
        i = np.rint((line - q[0]) / 0.05).astype(int)
        ink = np.mean([v[np.arange(len(u)), i + j] for j in range(-2, 3)], axis=0)
        hits = peaks(u, ink, prominence=6, width=(12, 32), distance=29)
        return [nearest(hits, t, 0.36) for t in expected]

    west = dashes(4.78 - 0.038 * u, 28.62 + np.arange(14) * 1.99)
    east = dashes(
        np.interp(u, *np.array(curve).T),
        [
            20.2,
            22.2,
            24.14,
            26.09,
            28,
            29.88,
            31.84,
            33.73,
            35.6,
            37.53,
            39.53,
            41.53,
            43.6,
            45.46,
            47.55,
            49.5,
            51.48,
            53.42,
            55.44,
        ],
    )
    return dict(
        image="saramago" + key + ".jpg",
        island=island,
        toe=toe,
        centre=centre,
        west=west,
        east=east,
    )


def garden():
    # Keep the OSM polygon, including the corner overlooking La Feria.
    with gzip.open("public/palmas/detail.bin") as data:
        layers = json.load(data)
    osm = 1309330388
    outline = next(
        r[2:] for group in layers.values() for r in group if r[:2] == ["garden", osm]
    )
    origin = complex(site["x"], site["z"])
    axis = np.exp(1j * site["yaw"])
    points = (np.asarray(outline[::2]) + 1j * np.asarray(outline[1::2])) / 10
    local = (points - origin) / axis
    grid_u = np.arange(28.1, 62, 0.2)
    grid_q = np.arange(-14.9, -7, 0.2)
    bins = []
    for key in ["21", "18", ""]:
        image = Survey("saramago" + key + ".jpg")
        r, g, b = image.grid(grid_u, grid_q, origin, axis).astype(float)
        green = (g - (r + b) * 0.5 > 4) & (g > 31) & (g < 122)
        bins.append(green.reshape(17, 10, 4, 10).mean((1, 3)))
    cells = []
    for i in range(17):
        for j in range(4):
            x, y = 29 + 2 * i, -14 + 2 * j
            # Keep cell centres inside the mapped area.
            hits = 0
            for a, b in zip(local, np.roll(local, 1)):
                if (a.imag > y) != (b.imag > y) and x < a.real + (y - a.imag) * (
                    b.real - a.real
                ) / (b.imag - a.imag):
                    hits += 1
            if hits % 2:
                cells.append([x, y, *[float(v[i, j]) for v in bins]])
    return dict(id=osm, path=[[p.real, p.imag] for p in local], cells=cells)


if __name__ == "__main__":
    data = dict(
        curve=curve, garden=garden(), flights=[measure(k) for k in ["21", "18", ""]]
    )
    Path("core/alferez-mouth.json").write_text(
        json.dumps(rounded(data), separators=(",", ":"), sort_keys=True) + "\n"
    )
