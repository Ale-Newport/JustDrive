"""Fit the circular paving at Hoya / La Feria and audit the four crossings."""

import cmath
import json
from pathlib import Path
import numpy as np
import osmium as osm
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.optimize import minimize
from scipy.signal import find_peaks
from pyproj import Transformer
from parque import source
from patios import read

# In clockwise order, looking outwards. Survey windows are in metres,
# measured along and to the right of each radial approach.
arms = [
    (32196767, 361069187, 29, -6.57, 3.43),
    (32196776, 4278325998, 32, -5.7, 3.3),
    (44886892, 1716712174, 33, -3, 5),
    (1248256105, 4278326006, 26, -3.25, 5.75),
]
plots = list(range(831408133, 831408163))
lot = 1211372200
ring = [1327239084, 1327239085, 1327239086, 32005955]


def anchors():
    tx = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes, beds = {}, []

    def pos(p):
        x, y = tx(p.lon, p.lat)
        return complex(round(x - 410000, 1), round(3120000 - y, 1))

    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ring + [a[0] for a in arms] + plots + [lot]))
    ):
        if not o.is_way():
            continue
        if o.id in plots:
            assert o.tags.get("allotments") == "plot" and len(o.nodes) == 5
            points = [pos(n) for n in o.nodes][:-1]
            # Follow the long side for the irrigation lines.
            if abs(points[0] - points[1]) < abs(points[1] - points[2]):
                points = points[1:] + points[:1]
            beds.append(
                dict(
                    id=o.id,
                    pts=[[round(p.real * 10), round(p.imag * 10)] for p in points],
                )
            )
        elif o.id == lot:
            assert (
                o.tags.get("access") == "private" and o.tags.get("amenity") == "parking"
            )
            boundary = [pos(n) for n in o.nodes]
        elif o.id in ring:
            assert o.tags.get("junction") == "roundabout"
        else:
            nodes[o.id] = [(n.ref, pos(n)) for n in o.nodes]
    assert len(beds) == len(plots) and len(boundary) == 16
    return nodes, beds, boundary


def survey(file):
    image = read("north.json", file).mean(axis=0)

    def sample(p):
        return map_coordinates(
            image, [(p.imag - 10800) * 5 - 0.5, (p.real - 45760) * 5 - 0.5], order=1
        )

    rays = np.exp(1j * np.arange(0, 6.28, 0.015))

    def contrast(v):
        x, z, r = v
        p = complex(x, z)
        return (
            sample(p + (r + 0.21) * rays).mean() - sample(p + (r - 0.21) * rays).mean()
        )

    fit = minimize(
        contrast,
        [45903.1, 10931.3, 4.9],
        method="Powell",
        bounds=((45901.9, 45904.4), (10929.5, 10932.3), (4.2, 5.55)),
    )
    assert fit.success and fit.fun < -85
    x, z, gravel = fit.x
    radius = np.arange(570, 701) / 100
    origin = complex(x, z)
    levels = sample(origin + radius[:, None] * rays).mean(axis=1)
    kerb = radius[np.argmax(levels)]
    assert 6 < kerb < 6.65 and levels.max() - levels.min() > 30
    print(file, *np.round(fit.x, 3), round(kerb, 2))
    return origin, gravel, kerb, sample


def main():
    a, g, k, photo = survey("feria21.jpg")
    b, g2, k2, recent = survey("feria.jpg")
    assert max(abs(a - b), abs(g - g2), abs(k - k2)) < 0.3
    center = (a + b) / 2
    center = complex(round(center.real, 2), round(center.imag, 2))
    data = dict(
        x=round(center.real, 2),
        z=round(center.imag, 2),
        gravel=round((g + g2) / 2, 2),
        kerb=round((k + k2) / 2, 2),
        ring=ring,
        arms=[],
    )
    graph, data["beds"], boundary = anchors()
    origin = boundary[1]
    yaw = cmath.phase(boundary[0] - origin)
    u = np.arange(100, 890) / 20
    v = np.arange(3.9, 4.2, 0.05)
    profile = photo(origin + cmath.exp(1j * yaw) * (u[:, None] - 1j * v)).mean(axis=1)
    ticks = u[find_peaks(profile, prominence=14, distance=34)[0]]
    assert len(ticks) == 14 and np.all(abs(np.diff(ticks) - 2.5) < 0.2)
    print("Private parking", lot, "southern row", ticks)
    data["lot"] = dict(
        id=lot,
        x=origin.real,
        z=origin.imag,
        yaw=round(yaw, 7),
        ticks=ticks.tolist(),
        boundary=[[round(t.real * 10), round(t.imag * 10)] for t in boundary[:-1]],
    )

    for way, node, seed, first, last in arms:
        points = graph[way]
        i, p = next((i, p) for i, (n, p) in enumerate(points) if n == node)
        assert i > 0 and i + 1 < len(points)
        end = max((points[i - 1][1], points[i + 1][1]), key=lambda v: abs(v - center))
        yaw = cmath.phase(end - p)
        axis = cmath.exp(1j * yaw)
        u = np.arange(seed * 20 - 90, seed * 20 + 90) / 20
        q = np.arange(-160, 160) / 20
        window = center + axis * (u[:, None] + 1j * q)
        # Repeated white bars have a strong first harmonic near one metre.
        # The western crossing is under trees. Retain its OSM anchor.
        span = (q >= first - 0.38) & (q <= last + 0.38)
        values = photo(window)
        amp = abs(
            (
                (values[:, span] - values[:, span].mean(axis=1)[:, None])
                * np.exp(2j * np.pi * q[span])
            ).mean(axis=1)
        )
        score = np.convolve(amp, np.ones(74) / 74, mode="same")
        station = u[score.argmax()] if way != 44886892 else ((p - center) / axis).real

        def peaks(pic):
            v = pic(window)[abs(u - station) < 1.76].mean(axis=0)
            idx = find_peaks(gaussian_filter1d(v, 1.4), prominence=24, distance=14)[0]
            return q[idx[span[idx]]]

        old, now = peaks(photo), peaks(recent)
        print(way, round(station, 2), round(score.max(), 2), old, now)
        assert abs(station - seed) < 1 and score.max() > 10
        assert min(len(old), len(now)) >= 3
        if way in (32196767, 1248256105):
            assert len(old) == len(now) == round(last - first) + 1
            first = round(
                float(
                    np.median(
                        np.r_[old - np.arange(len(old)), now - np.arange(len(now))]
                    )
                ),
                2,
            )
            last = round(first + len(now) - 1, 2)
        data["arms"].append(
            dict(
                way=way,
                node=node,
                yaw=round(yaw, 7),
                axis=round(((p - center) / axis).imag, 3),
                length=round(abs(end - p), 4),
                origin=round(((p - center) / axis).real, 3),
                station=round(float(station), 2),
                first=first,
                last=last,
            )
        )
    Path("core/feria.json").write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    main()
