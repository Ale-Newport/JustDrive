"""Measure longitudinal paint on Pintor Felo Monzón and align the six courts."""

from pathlib import Path
import json
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.optimize import least_squares
from scipy.signal import find_peaks
from shapely import Polygon
from patios import read
from parque import source
from pyproj import Transformer
import osmium as osm

# Approximate lateral search windows from visual inspection, positive = right.
# The left side of the first carriageway abuts the median.
seeds = [
    [None, -1.85, 1.4],
    [-2.6, 0, 2.65],
    [-3.65, -0.5, 2.6],
    [-2.6, 0.54, 3.7],
]
origin = 45226 + 11944j
axis = np.exp(0.376j)


def sample(image, pos):
    return map_coordinates(
        image,
        [(pos.imag - 11720) * 5 - 0.5, (pos.real - 44940) * 5 - 0.5],
        order=1,
    )


def band(r, image):
    start = complex(r["x"], r["z"])
    d = complex(*r["end"]) - start
    u = np.arange(0, abs(d), 0.1)
    q = np.arange(-7.0, 7.05, 0.1)
    v = sample(image, start + d / abs(d) * (u[None, :] + 1j * q[:, None]))
    return np.maximum(v[4:-4] - (v[:-8] + v[8:]) * 0.5, 0)


def line(values, hint):
    if hint is None:
        return None
    samples = []
    for row in values:
        for i in range(60, row.shape[1] - 140, 120):
            col = np.minimum(row[:, i : i + 120], 50).mean(axis=1)
            peaks = find_peaks(col, prominence=2, height=5.0)[0]
            options = [k for k in peaks if abs((k - 66) / 10 - hint) <= 0.52]
            if not options:
                continue
            peak = max(options, key=lambda k: col[k])
            k = np.arange(peak - 2, peak + 3)
            q = np.average((k - 66) / 10, weights=col[k])
            samples.append(((i + 60) / 10, q))
    u, q = np.array(samples).T
    fit = least_squares(
        lambda p: p[0] + p[1] * u - q,
        [hint, 0],
        loss="soft_l1",
        f_scale=0.07,
    )
    good = np.abs(fit.fun) < 0.24
    assert good.sum() >= 5 and np.ptp(u[good]) > 50
    return dict(
        q=round(float(fit.x[0]), 3),
        slope=round(float(fit.x[1]), 6),
        samples=int(good.sum()),
        total=len(samples),
    )


def cadence(values, middle):
    # The 2021 acquisition is less affected by shadow. Discard outliers from
    # vehicle roofs, turn arrows, pedestrian crossings and transverse joints.
    u = np.arange(values.shape[1])
    center = np.rint(66 + 10 * middle["q"] + middle["slope"] * u).astype(int)
    profile = gaussian_filter1d(
        values[center + np.arange(-3, 4)[:, None], u].max(axis=0), 2.6
    )
    peaks, props = find_peaks(
        profile, height=13, prominence=10, width=(13, 30), distance=38, wlen=105
    )
    valid = (peaks > 95) & (peaks < len(u) - 105)
    x = peaks[valid] * 0.1
    lengths = props["widths"][valid] * 0.1
    periods = np.arange(6.7, 8.4, 0.005)
    phases = np.exp(2j * np.pi * x[:, None] / periods).mean(axis=0)
    k = np.abs(phases).argmax()
    period = periods[k]
    offset = np.angle(phases[k]) / (2 * np.pi) * period % period
    error = x - offset - np.rint((x - offset) / period) * period
    use = np.abs(error) < 1.15
    assert use.sum() >= 10 and abs(phases[k]) > 0.64
    return dict(
        first=round(float(offset), 2),
        step=round(float(period), 3),
        size=round(float(np.median(lengths[use])), 2),
        dashes=int(use.sum()),
        mad=round(float(np.median(abs(error[use]))), 2),
    )


def courts(image):
    # Axes of the white service lines. Search jointly so that the painted
    # central divider and both service lines must agree with the same shift.
    targets = [
        (-20.8, 12.1),
        (-4.1, 7),
        (-4.6, 18.4),
        (19.9, 6.36),
        (42.1, 5.9),
        (30, 17.45),
    ]
    top = json.loads(Path("apps/web/mall.json").read_text())["tiers"][1]
    slab = Polygon(top["outline"])
    result = []
    for i, (u, q) in enumerate(targets):
        v = np.arange(-4.6, 4.7, 0.1)
        w = np.arange(-6.7, 6.8, 0.1)
        a = np.r_[7j + v, -7j + v, 1j * w]
        d = np.r_[np.full(2 * len(v), 0.5j), np.full(len(w), 0.5)]
        if i == 0:
            a, d = a * 1j, d * 1j
        offsets = np.arange(-12, 13) * 0.1
        center = (q + offsets[None, :]) + 1j * (u + offsets[:, None])

        def value(t):
            return sample(image, origin + axis * (center[:, :, None] + a + t * d))

        contrast = np.clip(value(0) - (value(-1) + value(1)) * 0.5, -12, 32).mean(
            axis=2
        )
        h, k = np.unravel_index(contrast.argmax(), contrast.shape)
        ref = center[h, k]
        print("Court", i + 1, ref, round(float(contrast[h, k]), 2))
        # Register high objects back to the mapped third-storey slab.
        corrected = ref - 1.6 - 1.95j
        half = 10 + 5j if i == 0 else 5 + 10j
        corners = [
            origin + axis * (corrected + half.real * s + half.imag * t * 1j)
            for s, t in [(1, 1), (1, -1), (-1, -1), (-1, 1)]
        ]
        assert slab.contains(Polygon([(p.real, p.imag) for p in corners]))
        result.append(
            dict(
                u=round(float(corrected.imag), 2),
                q=round(float(corrected.real), 2),
                transverse=i == 0,
            )
        )
    return dict(
        x=int(origin.real),
        z=int(origin.imag),
        angle=float(np.angle(axis)),
        courts=result,
    )


def stops(roads):
    project = Transformer.from_crs(4326, 4083, always_xy=True).transform
    for r in roads:
        r["stops"] = []
    hydrants = []
    for node in osm.FileProcessor(
        source("sources.json", "canarias.pbf"), osm.osm.NODE
    ).with_filter(osm.filter.TagFilter(("highway", "bus_stop"), ("emergency", "fire_hydrant"))):
        x, z = project(node.location.lon, node.location.lat)
        if node.tags.get("emergency") == "fire_hydrant":
            if node.id in (12402983713, 12650413111):
                hydrants.append(dict(
                    id=node.id, x=round(x-410000, 2), z=round(3120000-z, 2),
                    colour=node.tags.get("colour"),
                    kind=node.tags.get("fire_hydrant:type"),
                    position=node.tags.get("fire_hydrant:position"),
                ))
            continue
        for r in roads:
            a = complex(r["x"], r["z"])
            d = complex(*r["end"]) - a
            p = (complex(x - 410000, 3120000 - z) - a) * abs(d) / d
            if 0 < p.real < abs(d) and 0 < p.imag < 10:
                tags = node.tags
                r["stops"].append(
                    dict(
                        id=node.id,
                        ref=int(tags["ref"]),
                        u=round(p.real, 2),
                        q=round(p.imag, 2),
                        shelter=tags.get("shelter") == "yes",
                        bench=tags.get("bench") == "yes",
                        name=tags.get("name"),
                        bin=tags.get("bin"),
                        lit=tags.get("lit"),
                        tactile=tags.get("tactile_paving"),
                    )
                )
    assert sum(len(r["stops"]) for r in roads) == 7
    assert len(hydrants) == 2
    return hydrants


def main():
    images = [read("north.json", f).mean(axis=0) for f in ("mall21.jpg", "mall.jpg")]
    result = []
    roads = json.loads(Path("core/mall.json").read_text())
    hydrants = stops(roads)
    for r, hints in zip(roads, seeds, strict=True):
        values = [band(r, img) for img in images]
        left, middle, right = [line(values, hint) for hint in hints]
        row = dict(
            way=r["way"],
            left=left,
            middle=middle,
            right=right,
            pattern=cadence(values[0], middle),
            stops=sorted(r["stops"], key=lambda p: p["u"]),
        )
        print(row)
        result.append(row)
    deck = courts(images[1])
    for name, obj in [
        ("core/commercial.json", result),
        ("apps/web/deck.json", deck),
        ("apps/web/hydrants.json", hydrants),
    ]:
        Path(name).write_text(json.dumps(obj, indent=2) + "\n")


if __name__ == "__main__":
    main()
