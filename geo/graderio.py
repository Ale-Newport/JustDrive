"""Tie the switchback, steps and sports court to the same local datum.

The raster grid is 10 cm per cell. It does not resolve individual risers.
Coordinates from the published OSM extract are in decimetres.
"""

import gzip
import json
from pathlib import Path
import numpy as np
from scipy.signal import find_peaks
from alferez_norte import path
from central_walk import Survey
from feria_walk import rounded


def point(pair):
    return complex(*pair) / 10


def peak(axis, signal, near, minimum, window=0.44):
    candidates, properties = find_peaks(signal, prominence=minimum)
    valid = [
        (axis[i], prominence)
        for i, prominence in zip(candidates, properties["prominences"])
        if abs(axis[i] - near) < window
    ]
    return max(valid, key=lambda a: a[1], default=None)


def extract(key, pitch, walk, wall):
    name = "graderio" + key + ".jpg"
    img = Survey(name, 0.1)

    def grid(u, q, a, b):
        bearing = (b - a) / abs(b - a)
        return img.grid(u, q, a, bearing).mean(0)

    u = np.arange(0, 40, 0.05)
    q = np.arange(-20, 0, 0.05)
    v = grid(u, q, point(pitch[2]), point(pitch[3]))
    axis = np.mean(v[:, (q > -13) & (q < -7)], axis=1)
    rim = np.mean(v[(u > 11) & (u < 28)], axis=0)
    vertical = [peak(u, axis, i, 11) for i in [1.25, 7.25, 20.25, 33.25, 39.25]]
    horizontal = [peak(q, rim, i, 9) for i in [-19.2, -1.5]]
    # The long dark joint south of the court changes sides close to
    # a gap. Keep both pieces separate and reject edge shadows.
    q = np.arange(-2, 2, 0.05)
    u = np.arange(0, 39, 0.1)
    surface = grid(u, q, point(walk[0]), point(walk[-1]))
    seams = []
    for mid in range(1, 38, 2):
        section = np.median(surface[np.abs(u - mid) < 0.51], axis=0)
        ref = 0.31 if mid < 17 else -0.48
        seams.append(peak(q, -section, ref, 33, 0.38))

    # Paired edges in the cross flight. Strong shadow in the latest
    # views. Do not copy the older measurement into those records.
    u = np.arange(-4, -2, 0.1)
    q = np.arange(-5, 1.1, 0.05)
    a, b = map(point, wall)
    cross = np.median(grid(u, q, b, b + 1j * (a - b)), axis=0)
    sides = [peak(q, -cross, i, 38, 0.44) for i in (-3, -0.74)]
    return dict(image=name, u=vertical, q=horizontal, seams=seams, sides=sides)


def combine(group):
    result = []
    for peaks in zip(*group):
        valid = [p[0] for p in peaks if p is not None]
        if len(valid) >= 2 and np.ptp(valid) < 0.39:
            result.append(float(np.median(valid)))
        else:
            result.append(None)
    return result


def build():
    stairs = path("steps", 1308916962, (460882, 107013), (460945, 106959))
    route = path("footway", 1308916963, (460945, 106959), (461409, 106928))
    walk = path("footway", 429074825, (460993, 106861), (461409, 106928))
    with gzip.open("public/world/tiles/46_10.bin") as f:
        building = next(b for b in json.load(f) if b[1:3] == [461127, 108034])
    sides = list(zip(building[1::2], building[2::2]))
    i = sides.index((460951, 106976))
    wall = sides[i : i + 2]
    with gzip.open("public/palmas/detail.bin") as f:
        pitch = next(
            row
            for group in json.load(f).values()
            for row in group
            if row[:2] == ["pitch", 1303693447]
        )
    ring = list(zip(pitch[2::2], pitch[3::2]))
    views = [extract(k, ring, walk["path"], wall) for k in ("", "21", "18")]
    fits = {k: combine(v[k] for v in views) for k in ["u", "q", "seams"]}
    return rounded(
        dict(
            stairs=stairs,
            route=route,
            walk=walk,
            wall=wall,
            court=dict(id=pitch[1], path=ring),
            views=views,
            fit=fits,
        )
    )


if __name__ == "__main__":
    Path("core/graderio.json").write_text(
        json.dumps(build(), separators=(",", ":"), sort_keys=True) + "\n"
    )
