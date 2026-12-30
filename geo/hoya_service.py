"""Cross sections along OSM 158895500 from node 11456618118 in Hoya."""

import json
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.signal import find_peaks
from patios import read


# EPSG:4083, local origin (410000, 3120000), south positive.
origin = complex(45842.8, 11301.7)
delta = complex(45887.9, 11311.3) - origin
direction = delta / abs(delta)


def sample(name, u, q):
    image = read("north.json", name).mean(axis=0)
    # Both pinned mosaics share their bbox and 20 cm per pixel.
    p = (origin + direction * (u + 1j * q) - (45720 + 11110j)) * 5 - (0.5 + 0.5j)
    return map_coordinates(image, [p.imag, p.real], order=1)


def edge(name):
    # Maximal rising contrast after the dark linear strip. Ignore the
    # north facade, which projects over the opposite side of the road.
    q = np.arange(2.4, 4.5, 0.05)
    u = np.arange(0, 46, 0.1)
    profiles = sample(name, u[:, None], q[None, :])
    rows = []
    for m in range(2, 46, 4):
        grey = np.median(profiles[abs(u - m) < 1.99], axis=0)
        gradient = gaussian_filter1d(grey, 2, order=1)
        k = gradient.argmax()
        if 2.8 < q[k] < 4.1 and gradient[k] > 4:
            rows.append([m, round(float(q[k]), 2)])
    return dict(rows)


def bands(name):
    # Repeated transverse bands across the pale apron. A few dark
    # features are vehicles or seams in a single flight. Keep matches.
    u = np.arange(0, 46, 0.1)
    p = sample(name, u[:, None], np.arange(4.1, 7.3, 0.1)[None, :])
    grey = np.median(p, axis=1)
    k = find_peaks(-gaussian_filter1d(grey, 2), prominence=6, distance=52)[0]
    return [round(float(u[i]), 2) for i in k]


def survey():
    names = ("hoya-central21.jpg", "hoya-central.jpg")
    a, b = map(edge, names)
    edges = [
        [u, a[u], b[u]] for u in sorted(a.keys() & b.keys()) if abs(a[u] - b[u]) <= 0.21
    ]
    # The tree at about 30 m darkens both mosaics. Also reject locally
    # inconsistent samples, even if the two individual peaks agree.
    edges = [
        row
        for i, row in enumerate(edges)
        if not 0 < i < len(edges) - 1
        or abs(np.mean(row[1:]) - np.mean([edges[i - 1][1:], edges[i + 1][1:]])) < 0.3
    ]
    old, new = map(bands, names)
    joints = [[x, y] for x in old for y in new if abs(x - y) < 0.55]
    if len(edges) < 8 or len(joints) < 2:
        raise ValueError((edges, old, new))
    return dict(
        origin=[origin.real, origin.imag],
        delta=[round(delta.real, 1), round(delta.imag, 1)],
        edges=edges,
        bands=joints,
    )


if __name__ == "__main__":
    data = survey()
    print(data)
    Path("core/hoya-service.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )
