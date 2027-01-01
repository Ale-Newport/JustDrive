"""Measure the tracks and scrub opposite the north crossing of Hoya.

Use the two pinned EPSG:4083 rasters. Only the latest orthophoto supplies
the digitised centrelines. The older one provides an independent brightness
check on the same patches. No heights or species are inferred.
"""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from patios import read


# Visible changes of direction at 20 cm per pixel, from the same top-left
# corner as hoya_vados.py. The two arms meet at the same junction.
arms = [
    [(824, 546), (926, 631)],
    [(936, 499), (983, 409), (998, 356), (1020, 262), (1118, 187)],
    [(998, 356), (1042, 393), (1144, 441), (1196, 494), (1283, 357)],
]
# Outer contour of contiguous dark vegetation south of the fork, two
# isolated crowns and smaller patches on either side of the tracks.
patches = [
    (858, 546, 16),
    (880, 450, 13),
    (916, 497, 20),
    (972, 507, 28),
    (933, 562, 31),
    (988, 574, 31),
    (1033, 542, 20),
    (1054, 641, 21),
    (1103, 648, 25),
    (961, 329, 14),
    (921, 361, 16),
    (1067, 313, 20),
    (1091, 356, 20),
    (1136, 388, 14),
    (1191, 421, 13),
    (1102, 122, 20),
    (1177, 109, 13),
    (1083, 179, 13),
]


def measure():
    images = [
        read("north.json", name).mean(axis=0)
        for name in ("hoya-vados.jpg", "hoya-vados21.jpg")
    ]
    assert all(a.shape == (1800, 1300) for a in images)
    origin = 45449.9 + 12130.9j
    axis = 45520 + 11914.9j - origin
    axis /= abs(axis)

    def point(x, y):
        z = (45360 + 11830j + 0.2 * complex(x, y) - origin) / axis
        return [round(z.real, 2), round(z.imag, 2)]

    def sample(x, y):
        return [
            float(np.median(map_coordinates(a, [y - 0.5, x - 0.5], order=1)))
            for a in images
        ]

    cover = []
    for x, y, radius in patches:
        yy, xx = np.mgrid[-radius:radius:2, -radius:radius:2]
        within = xx * xx + yy * yy < radius**2
        values = sample(x + xx[within], y + yy[within])
        if values[0] < 100:
            cover.append([*point(x, y), round(radius * 0.2, 1), *map(round, values)])
    paths = []
    for arm in arms:
        paths.append([point(*p) for p in arm])
        contrast = []
        for a, b in zip(arm, arm[1:]):
            a, b = complex(*a), complex(*b)
            normal = (b - a) * 1j / abs(b - a)
            pos = a + (b - a) * np.linspace(0.18, 0.82, 50)
            flank = pos + normal * np.array([[-19], [19]])
            contrast.append(
                np.array(sample(pos.real, pos.imag)) - sample(flank.real, flank.imag)
            )
        print("arm", paths[-1], "contrast", np.round(np.median(contrast, axis=0), 1))
    print(len(cover), "patches,", sum(p[-1] < 100 for p in cover), "below 100 in 2021")
    return {"paths": paths, "cover": cover}


if __name__ == "__main__":
    Path("core/hoya-spur.json").write_text(json.dumps(measure(), indent=2) + "\n")
