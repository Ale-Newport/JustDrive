"""Valeriano García Vilela. Fit the inner stripe independently in each flight."""

import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from scipy.ndimage import map_coordinates
from avenue_ends import images
from mall_walk import peaks, rounded

# Approximate positions of the 21 interruptions of the divider in metres.
seeds = [
    0,
    8,
    15,
    22.4,
    30,
    37.4,
    44.5,
    52,
    59.2,
    66.6,
    74.2,
    81.4,
    89,
    96.8,
    104.2,
    111.4,
    118.7,
    127.3,
    136.7,
    144.4,
    151.4,
]


def polar(img, centre, theta, r):
    p = (centre - img.corner + np.exp(1j * theta[:, None]) * r) / img.pixel
    return map_coordinates(img.rgb.mean(axis=0), [p.imag - 0.5, p.real - 0.5], order=1)


def fit(img):
    t = np.arange(360) * np.pi / 180
    r = np.arange(18, 23, 0.05)
    centre = 45468 + 11484j
    v = polar(img, centre, t, r)
    xy = []
    for y, a in zip(v, t):
        pts = [
            p
            for p in peaks(r, y, distance=11, prominence=30, width=(2, 13))
            if abs(p[0] - 20.4) < 1.6
        ]
        if pts:
            xy.append(centre + np.exp(1j * a) * max(pts, key=lambda x: x[2])[0])
    xy = np.array(xy)

    def res(v):
        x, z, d = v
        return np.abs(xy - (x + 1j * z)) - d

    f = least_squares(
        res, [centre.real, centre.imag, 20.4], loss="soft_l1", f_scale=0.06
    )
    x, z, d = f.x
    assert sum(abs(f.fun) < 0.16) > 285
    t = np.arange(-120, 3721) * 2 * np.pi / 3600
    r = np.arange(23, 31, 0.05)
    samples = polar(img, x + 1j * z, t, r)

    def radius(percentile, start):
        profile = np.percentile(samples, percentile, axis=0)
        return max(
            (
                p
                for p in peaks(r, profile, prominence=7, width=(2, 21))
                if abs(p[0] - start) < 0.4
            ),
            key=lambda p: p[2],
        )[0]

    middle = radius(88, 25.25)
    edge = radius(55, 30)

    def band(offset):
        return samples[:, abs(r - middle - offset) < 0.102].mean(axis=1)

    strength = band(0) - 0.5 * (band(-0.43) + band(0.43))
    opts = peaks(middle * t, strength, prominence=24, width=(12, 85), distance=12)
    dashes = []
    for seed in seeds:
        pool = [p for p in opts if abs(p[0] - seed) < 1.05]
        peak = max(pool, key=lambda p: p[2] * min(1, p[1] / 1.8)) if pool else None
        dashes.append(peak)
    return dict(
        x=x,
        z=z,
        inner=d,
        rays=int(sum(abs(f.fun) < 0.16)),
        residual=np.median(abs(f.fun)),
        middle=middle,
        edge=edge,
        dashes=dashes,
    )


def survey():
    flights = [fit(img) for img in images]
    for key in ["x", "z", "inner", "middle", "edge"]:
        assert np.ptp([row[key] for row in flights]) < 0.17
    assert all(a or b for a, b in zip(flights[0]["dashes"], flights[1]["dashes"]))
    return rounded(flights)


if __name__ == "__main__":
    Path("core/valeriano.json").write_text(
        json.dumps(survey(), sort_keys=True, separators=(",", ":")) + "\n"
    )
