"""Planting on the Valeriano island and the west pavement of Diego.

Crown evidence is planar. A tree tag alone cannot identify a species.
"""

from pathlib import Path
import gzip
import json
import sys
import numpy as np
from scipy import ndimage as ndi
from central_walk import Survey
from feria_walk import rounded


def polar(image, p):
    pixel = (p - image.corner) / image.pixel
    z, x = pixel.imag - 0.5, pixel.real - 0.5
    assert min(x.min(), z.min()) >= 0
    assert z.max() < image.rgb.shape[1] - 1 and x.max() < image.rgb.shape[2] - 1
    return np.stack(
        [ndi.map_coordinates(channel, [z, x], order=1) for channel in image.rgb]
    ).astype(float)


def grass(rgb):
    r, g, b = rgb
    return (2 * g > r + b + 7) & (g > r * 1.03) & (g > b * 0.94) & (g > 18)


def radial(views, centres, pts):
    """Estimate visible reach on rays pointing away from neighbours."""
    u = np.arange(0.2, 6.12, 0.1)
    directions = np.exp(1j * np.arange(0, 2 * np.pi, np.pi / 48))
    result = []
    for k, p in sorted(pts.items()):
        free = np.ones(len(directions), bool)
        for m, v in pts.items():
            if m != k:
                free &= abs(p + directions * 3.8 - v) > 4.4
        rays = []
        for i, image in enumerate(views):
            values = polar(image, centres[i] + p + directions[free, None] * u)
            score = ndi.gaussian_filter1d(grass(values).mean(0), 2)
            limit = u[score >= 0.41].max(initial=0)
            rays.append(None if limit < 1 or limit >= 6.05 else limit)
        assert sum(r is not None for r in rays) >= 2
        result.append(dict(node=k, retained=int(free.sum()), radii=rays))
    return result


def planting(views, centres):
    # Rows are concentric half-metre steps, clockwise from east in the
    # images, counterclockwise in the rendering mesh. Quantise the soft
    # edge rather than labelling every pixel under a tree as a bush.
    r = np.arange(0, 16.51, 0.1)
    d = np.exp(-1j * np.arange(768) * 2 * np.pi / 768)
    layers = []
    for image, c in zip(views, centres):
        samples = grass(polar(image, c + d[:, None] * r))
        layers.append(
            ndi.gaussian_filter(
                samples.astype(float), (4, 2.4), mode=("wrap", "nearest")
            )
        )
    vote = np.median(layers, axis=0)
    rows = []
    for row in vote[::8, ::5].T:
        rows.append("".join(format(v, "x") for v in np.rint(row * 15).astype(int)))
    area = [
        2 * np.pi / 768 * 0.1 * ((layer > 0.5) * r).sum() for layer in [*layers, vote]
    ]
    return dict(rows=rows, area=area)


def spokes(views, trees):
    """Angular contrast of the fronds against the Hoya pavement.

    The median absolute detail measures the reach of repeated edges
    without treating the edge of a single kerb as an entire crown.
    """
    u = np.arange(0.1, 6.12, 0.1)
    d = np.exp(1j * np.arange(360) * np.pi / 180)
    results = []
    for k, p in sorted(trees.items()):
        radii = []
        for image in views:
            v = polar(image, p + d[:, None] * u).mean(0)
            fine = ndi.gaussian_filter1d(v, 1, 0, mode="wrap")
            broad = ndi.gaussian_filter1d(v, 8, 0, mode="wrap")
            e = ndi.gaussian_filter1d(np.median(abs(fine - broad), axis=0), 2)
            j = np.argmax(e[:39])
            background = np.median(e[-9:])
            # Reject low contrast, an unresolved edge, or clipping.
            outside = u[(u > u[j]) & (e < background + 0.32 * (e[j] - background))]
            radii.append(
                outside[0]
                if len(outside) and e[j] - background >= 5 and 2 < outside[0] < 5.5
                else None
            )
        assert any(radii)
        results.append(dict(node=k, radii=radii))
    return results


def derive():
    data = json.loads(gzip.decompress(Path("public/palmas/detail.bin").read_bytes()))
    ref = json.loads(Path("core/valeriano.json").read_text())
    centres = [complex(a["x"], a["z"]) for a in ref]
    c = centres[1]
    trees = {
        k: complex(x, z) / 10
        for items in data.values()
        for kind, k, x, z, *_ in items
        if kind == "tree"
    }
    pts = {k: p - c for k, p in trees.items() if abs(p - c) < 20}
    assert sorted(pts) == list(range(11023361332, 11023361340))
    shots = ("18", "21", "")
    island = [Survey("pintor" + date + ".jpg") for date in shots]
    palms = [Survey("diego-palmas" + date + ".jpg", 0.1) for date in shots]
    west = {k: trees[k] for k in range(11188997295, 11188997303)}
    return rounded(
        dict(
            island=radial(island, centres, pts),
            beds=planting(island, centres),
            hoya=spokes(palms, west),
        )
    )


if __name__ == "__main__":
    result = derive()
    buf = json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n"
    dest = Path("core/palms.json")
    if "--check" in sys.argv:
        assert dest.read_text() == buf
    else:
        dest.write_text(buf)
    print(result["beds"]["area"])
    for site in ("island", "hoya"):
        print(site, [t["radii"] for t in result[site]])
