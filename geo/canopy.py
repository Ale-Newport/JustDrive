"""Estimate the extent of green cover *towards* the road at mapped trees.

The edge on the far side is unreliable at Juan Pablo II where the row joins
the planting in the park. Do not use it to infer a full crown diameter.
"""

import json
import gzip
from pathlib import Path
from scipy import ndimage as ndi
import numpy as np
from patios import read
from parque import axis, north
from segura import origin as fondos, axis as stadium


def tranches(points, direction, frames):
    # Seven parallel 20 cm transects, centred on the OSM trunk. A positive
    # position extends towards the road regardless of which row we sample.
    x = np.arange(-15, 46) * 0.2
    p = np.asarray([pt for _, pt, _ in points])
    sign = np.asarray([s for _, _, s in points])
    sample = p[:, None, None] + direction * (
        np.arange(-3, 4)[None, :, None] * 0.4
        - 1j * sign[:, None, None] * x[None, None, :]
    )
    color = np.zeros((3, *sample.shape))
    used = np.zeros(sample.shape, dtype=bool)
    for name, e, z in frames:
        img = read("north.json", name + ".jpg")
        row = (sample.imag - z) * 5 - 0.5
        col = (sample.real - e) * 5 - 0.5
        mask = (
            (row >= -0.5)
            & (col >= -0.5)
            & (col < img.shape[2] - 0.5)
            & (row < img.shape[1] - 0.5)
            & ~used
        )
        for chan, data in zip(color, img):
            chan[mask] = ndi.map_coordinates(
                data, [row[mask], col[mask]], order=1, mode="nearest"
            )
        used |= mask
    assert used.all()
    r, g, b = color
    leaf = (g > r + 3) & (g > b + 1) & (2 * g > r + b + 10)
    edges = []
    for group in leaf:
        offsets = []
        for line in group:
            # Close small gaps within a crown. Discard disconnected patches
            # (including the opposite row) and censored measurements.
            labels, count = ndi.label(ndi.binary_closing(line, np.ones(3)))
            runs = [x[labels == k] for k in range(1, count + 1)]
            near = [run for run in runs if len(run) >= 6 and abs(run).min() < 0.91]
            if not near:
                continue
            hit = max(near, key=len)
            if 0.6 < hit[-1] < 8.6:
                offsets.append(hit[-1] + 0.1)
        edges.append(
            round(float(np.median(offsets)), 2)
            if len(offsets) >= 4 and np.std(offsets) < 1.15
            else None
        )
    return edges


def layer(trees, start, direction, lo, hi, years):
    points = []
    for key, p in trees.items():
        local = (p - start) / direction
        if lo < local.real < hi and 4 < abs(local.imag) < 9:
            points.append((key, p, int(np.sign(local.imag))))
    return consensus(points, direction, years)


def consensus(points, direction, years):
    measurements = [tranches(points, direction, frames) for frames in years]
    rows = []
    for (key, _, sign), values in zip(points, zip(*measurements)):
        valid = [x for x in values if x is not None]
        if len(valid) < 2:
            continue
        agreed = [v for v in valid if abs(v - np.median(valid)) <= 1.05]
        if len(agreed) < 2 or max(agreed) - min(agreed) > 1.65:
            continue
        rows.append([key, sign, round(float(np.median(agreed)), 2), *values])
    print(
        "Candidatos",
        len(points),
        "consenso",
        len(rows),
        "por vuelo",
        [sum(x is not None for x in a) for a in measurements],
    )
    for sign in [-1, 1]:
        radii = [r[2] for r in rows if r[1] == sign]
        if radii:
            print(
                "lado",
                sign,
                len(radii),
                "min med max",
                np.round(np.percentile(radii, [0, 50, 100]), 2),
            )
    return sorted(rows)


def derive():
    data = json.loads(gzip.decompress(Path("public/palmas/detail.bin").read_bytes()))
    trees = {
        key: complex(x, z) / 10
        for items in data.values()
        for kind, key, x, z, *_ in items
        if kind == "tree"
    }
    hoya = layer(
        trees,
        north,
        axis,
        -106,
        214,
        [[("hoya-parque18", 45745, 11235), ("hoya-feria18", 45760, 10930)]]
        + [
            [("hoya-central" + year, 45720, 11110), ("hoya-sur" + year, 45740, 11400)]
            for year in ["21", ""]
        ],
    )
    segura = layer(
        trees,
        fondos,
        stadium,
        -54,
        325,
        [[("fondos" + year, 45110, 11380)] for year in ["2018", "2021", ""]],
    )
    # Each carriageway has its own direction. Use its fitted bus
    # separator to distinguish the two planted rows, excluding the
    # central path, the crossings and the ends of the aerial images.
    tracks = json.loads(Path("core/avenue.json").read_text())["tracks"]
    sites = json.loads(Path("core/signals.json").read_text())["sites"][1:3]
    surveys = json.loads(Path("core/avenue-walk.json").read_text())
    years = [[("felo" + y, 45385, 11105)] for y in ("18", "21", "")]
    avenida = []
    for track, site, survey in zip(tracks, sites, surveys):
        direction = np.exp(1j * site["yaw"])
        points = []
        steps = [
            (min(s["lo"] for s in w["stripes"]), max(s["hi"] for s in w["stripes"]))
            for w in survey["walks"]
        ]
        for key, p in trees.items():
            local = (p - complex(site["x"], site["z"])) / direction
            u = local.real
            if not (-144 < u < 144 and 11117 < p.imag < 11393):
                continue
            if any(lo - 0.32 < u < hi + 0.32 for lo, hi in steps):
                continue
            q = local.imag - track["offset"] - u * track["slope"]
            if 3.44 < q < 6.25 or -10.8 < q < -2 * track["gap"] - 2.04:
                points.append((key, p, int(np.sign(q))))
        avenida.extend(consensus(points, direction, years))
    assert len({key for key, *_ in avenida}) == len(avenida)
    # Each transect points radially towards the ring from the island
    # or the opposite pavement. Keep the 2021 registered centre.
    f = json.loads(Path("core/valeriano.json").read_text())[1]
    centre = complex(f["x"], f["z"])
    points = [
        (k, p, -1 if abs(p - centre) < 20 else 1)
        for k, p in trees.items()
        if abs(p - centre) < 34.3
    ]
    direction = np.array([-1j * (p - centre) / abs(p - centre) for _, p, _ in points])[
        :, None, None
    ]
    years = [[("pintor" + t, 45410, 10990)] for t in ("18", "21", "")]
    ring = consensus(points, direction, years)
    return dict(hoya=hoya, segura=segura, avenida=sorted(avenida), valeriano=ring)


if __name__ == "__main__":
    Path("core/canopy.json").write_text(
        json.dumps(derive(), separators=(",", ":")) + "\n"
    )
