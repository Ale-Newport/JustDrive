"""Probable lamp heads on the two carriageways of Pintor Felo Monzón.

Manual search windows along the existing lane axes. A transverse white
bar at a crossing is not enough: require the return to a darker surface
at both ends of a compact head as well as either side. Use the other
flights as a check, never the offset of a roof as the base of its pole.
"""

import gzip
import json
from pathlib import Path
import numpy as np
from mall_walk import Survey, grid, rounded

sites = json.loads(Path("core/signals.json").read_text())["sites"][1:3]
tracks = json.loads(Path("core/avenue.json").read_text())["tracks"]
seeds = [
    [-265.2, -245.1, -206, -165, -124, -84, -44, -4, 35, 76, 117, 148, 178.3],
    [-178, -148, -123, -76, -35, 3.5, 44, 85, 125, 165, 206.5, 245],
]
images = [Survey("pintor" + t + ".jpg") for t in ["18", "21", ""]]


def find(image, site, x, y):
    u = np.arange(-35, 36) * 0.05 + x
    q = np.arange(-34, 35) * 0.05 + y
    v = grid(image, site, u, q)

    def box(a, b):
        return np.mean(
            [
                v[35 + a + i - 18 : 35 + a + i + 19, 34 + b + j - 9 : 34 + b + j + 10]
                for i in range(-2, 3)
                for j in range(-3, 4)
            ],
            axis=0,
        )

    body = (box(0, -4) + box(0, 0) + box(0, 4)) / 3
    along = body - np.maximum(box(11, 0), box(-11, 0))
    across = body - np.maximum(box(0, 16), box(0, -16))
    score = np.minimum(along, across) + 0.25 * (along + across)
    good = (along > 75) & (across > 30) & (body > 122)
    if not good.any():
        return
    a, b = np.unravel_index(np.where(good, score, -1).argmax(), good.shape)
    return [u[17 + a], q[25 + b], along[a, b], across[a, b]]


def measure(i, year, shift):
    tr = tracks[i]
    return [
        find(
            images[year],
            sites[i],
            s + shift[0],
            tr["offset"]
            + tr["slope"] * s
            + (2.39 if i else 1.99 if s < -260 else 0.99)
            + shift[1],
        )
        for s in seeds[i]
    ]


def survey(i):
    # Approximate parallax from paired spots in the three flights. Refine
    # the translation with the median without moving the historical row.
    prev, ref = [measure(i, k, [0, 0]) for k in (0, 1)]
    recent = measure(i, 2, [-1.65, -0.7] if i else [1.65, 0.7])
    pairs = [np.subtract(c[:2], b[:2]) for c, b in zip(recent, ref) if c and b]
    shift = np.median(pairs, axis=0)
    records = []
    site = sites[i]
    anchor = complex(site["x"], site["z"])
    axis = np.exp(1j * site["yaw"])
    data = json.loads(gzip.decompress(Path("public/palmas/detail.bin").read_bytes()))
    trees = {
        key: (complex(x, z) / 10 - anchor) / axis
        for items in data.values()
        for kind, key, x, z, *_ in items
        if kind == "tree"
    }
    for seed, a, b, c in zip(seeds[i], prev, ref, recent):
        if a and b:
            assert np.linalg.norm(np.subtract(a[:2], b[:2])) < 0.24
            u = b[0]
            source = "pair"
        elif c:
            u = c[0] - shift[0]
            source = "single"
        else:
            # Eastern crosswalk. Keep the plausible continuation of
            # the row across from the west head, explicitly unconfirmed.
            assert i == 1 and seed == -76
            u = seed
            source = "estimated"
        near = [
            [key, p.real, p.imag]
            for key, p in trees.items()
            if abs(p.real - u) < 6 and 0 < p.imag < 13
        ]
        records.append(dict(u=u, source=source, flights=[a, b, c], trees=sorted(near)))
    return dict(way=site["way"], shift=shift.tolist(), heads=records)


if __name__ == "__main__":
    result = rounded([survey(i) for i in [0, 1]])
    Path("core/avenue-lamps.json").write_text(
        json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n"
    )
