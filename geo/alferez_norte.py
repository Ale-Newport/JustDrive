"""Crossing and northern stop line on Calle Alférez Provisional.

Coordinates follow OSM 158805039, increasing southwards from the fork.
Profiles are resampled at 5 cm, with 20 cm per source pixel.
"""

import gzip
import json
from pathlib import Path
import numpy as np
from pirez_fork import Survey, grid, nearest, peaks, rounded

site = dict(x=46079.7, z=10651.7, yaw=float(np.arctan2(146.1, -20.7)))
u = np.arange(-33.0, 56.01, 0.05)
q = np.arange(-14.9, 10.01, 0.05)


def measure(key):
    image = "saramago" + key + ".jpg"
    v = grid(Survey(image), site, u, q)

    def row(x, half=0.119):
        return np.median(v[np.abs(u - x) < half], axis=0)

    # Seven expected stripes. The western end lies under the trees.
    centres = peaks(q, v[np.abs(u + 22.1) < 1.02].mean(0), prominence=24, width=(5, 16))
    zebra = []
    for j in range(-4, 3):
        band = nearest(centres, j, 0.24)
        if band is None:
            zebra.append(None)
            continue
        col = v[:, abs(q - band[0]) < 0.115].mean(1)
        full = nearest(
            peaks(u, col, height=120, prominence=45, width=(68, 93)), -22.1, 0.35
        )
        zebra.append(dict(band=band, full=full))

    # The line lies almost along Alférez rather than perpendicular to
    # the OSM road segment that carries the STOP node.
    bar = []
    for t in np.arange(-8, 10.51, 0.5):
        peak = nearest(
            peaks(q, row(t), height=123, prominence=40, width=(6, 15)),
            -4.18 + 0.023 * t,
            0.37,
        )
        bar.append([t, *peak] if peak is not None else None)

    # Centre of ink within the stencil window. Do not infer the word
    # from brightness alone. The direction comes from OSM 12047756781.
    def stencil():
        a = (u > 5.1) & (u < 9.5)
        b = (q > -7.15) & (q < -4.72)
        patch = v[a][:, b]
        i, j = np.where(patch > 154)
        if len(i) < 150:
            return None
        return [np.mean(u[a][i]), np.mean(q[b][j]), len(i)]

    # Stop near the point at which the island is obscured by the first
    # parked car. Require a bright upper and lower rim with a dark return.
    island = []
    for t in np.arange(12.0, 20.01, 0.5):
        a = row(t)
        mask = (q > -6.68 - 0.21 * (t - 12)) & (q < -3.32)
        r = q[mask & (a > 111)]
        if len(r) > 6 and r[-1] - r[0] > 1 and np.min(a[(q > r[0]) & (q < r[-1])]) < 68:
            island.append([t, r[0], r[-1]])
        else:
            island.append(None)
    nose = []
    for w in np.arange(-5.3, -4.51, 0.1):
        col = v[:, abs(q - w) < 0.09].mean(1)
        high = u[(u > 10.23) & (u < 11.95) & (col > 110)]
        if len(high) and high[0] > 10.3:
            nose.append([w, high[0]])

    # White dashes beside the uphill parking strip. The window follows
    # the bend of the visible line (not the OSM centreline).
    offset = np.interp(
        u,
        [-11, 3, 14, 21, 26, 31, 43, 51],
        [-5.54, -7.42, -9.6, -10.97, -11.28, -11.4, -11.47, -11.47],
    )
    ix = np.rint((offset - q[0]) / 0.05).astype(int)
    ink = np.mean([v[np.arange(len(u)), ix + j] for j in range(-2, 3)], axis=0)
    hits = peaks(u, ink, height=92, prominence=6, width=(10, 30), distance=28)
    parking = [nearest(hits, t, 0.51) for t in np.arange(-10.2, 28, 1.9)]
    return dict(
        image=image,
        zebra=zebra,
        bar=bar,
        island=island,
        nose=nose,
        letters=stencil(),
        parking=parking,
    )


def path(kind_name, osm, start, end):
    with gzip.open("public/palmas/detail.bin") as data:
        layers = json.load(data)
    links = {
        (x, z): (a, b)
        for group in layers.values()
        for kind, key, x, z, a, b, *_ in (r for r in group if r[:2] == [kind_name, osm])
    }
    path = [start]
    while path[-1] != end:
        nxt = links[path[-1]]
        assert nxt not in path
        path.append(nxt)
    return dict(id=osm, path=path)


def gardens():
    with gzip.open("public/palmas/detail.bin") as data:
        layers = json.load(data)
    origin = complex(site["x"], site["z"])
    axis = np.exp(1j * site["yaw"])
    grid_u = np.arange(-39.9, 30, 0.2)
    grid_q = np.arange(-23.9, -6, 0.2)
    bins = []
    # Some of the outer wall lies beyond the eastern limit of the image.
    # Require all 100 source positions of a cell to lie within the raster.
    x = (origin + axis * (grid_u[:, None] + 1j * grid_q[None, :])).real
    valid = (x < 46099.89).reshape(35, 10, 9, 10).all((1, 3))
    for key in ["", "21", "18"]:
        image = Survey("saramago" + key + ".jpg")
        table = np.zeros_like(valid, dtype=float)
        for i, j in zip(*np.where(valid)):
            r, g, b = image.grid(
                grid_u[i * 10 : i * 10 + 10], grid_q[j * 10 : j * 10 + 10], origin, axis
            ).astype(float)
            green = (g - (r + b) * 0.5 > 4) & (g > 31) & (g < 122)
            table[i, j] = green.mean()
        bins.append(table)
    for osm in (1309330389, 1309330390):
        outline = next(
            r[2:]
            for group in layers.values()
            for r in group
            if r[:2] == ["garden", osm]
        )
        points = (np.asarray(outline[::2]) + 1j * np.asarray(outline[1::2])) / 10
        local = (points - origin) / axis
        cells = []
        for i, j in zip(*np.where(valid)):
            x, y = -39 + 2 * int(i), -23 + 2 * int(j)
            hits = 0
            for a, b in zip(local, np.roll(local, 1)):
                if (a.imag > y) != (b.imag > y) and x < a.real + (y - a.imag) * (
                    b.real - a.real
                ) / (b.imag - a.imag):
                    hits += 1
            if hits % 2:
                cells.append([x, y, *[float(v[i, j]) for v in bins]])
        yield dict(id=osm, path=[[p.real, p.imag] for p in local], cells=cells)


if __name__ == "__main__":
    data = dict(
        site=site,
        stop=12047756781,
        gardens=list(gardens()),
        wall=path("wall", 1303693441, (460996, 106150), (461006, 106841)),
        walk=path("footway", 429074825, (460882, 107013), (460993, 106861)),
        crossing=1710195357,
        flights=[measure(k) for k in ["", "21", "18"]],
    )
    Path("core/alferez-norte.json").write_text(
        json.dumps(rounded(data), separators=(",", ":"), sort_keys=True) + "\n"
    )
