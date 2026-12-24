"""Archivero above the stops on line 35. Coordinates in the lower crossing frame."""

from pathlib import Path
import json
import sys
import numpy as np
from scipy.ndimage import gaussian_filter1d, binary_closing
from scipy.optimize import minimize
import osmium as osm
from pyproj import Transformer
from archivero import origin, axis, crossing, Survey, intervals
from parque import source

nodes = [1709963727, 4278326029]
anchors = [45764.8 + 10318.4j, 45779.1 + 10302.5j]


def corridor():
    project = Transformer.from_crs(4326, 4083, always_xy=True).transform
    trees = []
    tactile = []
    for n in osm.FileProcessor(
        source("sources.json", "canarias.pbf"), osm.osm.NODE
    ).with_filter(osm.filter.TagFilter(("highway", "crossing"), ("natural", "tree"))):
        x, y = project(n.location.lon, n.location.lat)
        point = complex(round(x - 410000, 1), round(3120000 - y, 1))
        p = (point - origin) / axis
        if n.id in nodes:
            assert point == anchors[nodes.index(n.id)]
            if n.tags.get("tactile_paving") == "yes":
                tactile.append(n.id)
        if (
            -177 < p.real < -25
            and -16.3 < p.imag < -4.2
            and n.tags.get("natural") == "tree"
        ):
            trees.append([n.id, point.real, point.imag])
    assert sorted(tactile) == nodes
    return dict(trees=sorted(trees), tactile=tactile)


# Two pairs of diagonals. The small and large diamonds alternate, so
# using only the strongest harmonic as a tile pitch would add false joints.
def grid(img):
    u = np.arange(-165, -64, 0.1)
    q = np.arange(-15.3, -5.45, 0.1)
    a = img.grid(u, q, origin, axis).mean(0)
    b = np.maximum(a, 120)
    b = b - gaussian_filter1d(b, 6, axis=0)
    out = []
    for sign in (-1, 1):

        def wave(t):
            phi, pitch = t
            z = u[:, None] * np.cos(phi) + q * np.sin(phi)
            return z, -np.mean(b * np.exp((2j * np.pi / pitch) * z))

        fit = minimize(
            lambda t: -abs(wave(t)[1]),
            (0.785 * sign, 1.601),
            method="Nelder-Mead",
            options={"xatol": 1e-7},
        )
        angle, d = fit.x
        z, amp = wave(fit.x)

        assert fit.success
        w = 6 * d
        x = (z / w % 1 * 128).astype(int).flatten()
        profile = np.bincount(x, b.flatten()) / np.bincount(x)
        first = int(profile.argmin())
        other = int(
            np.where(
                abs((np.arange(128) - first + 64) % 128 - 64) > 29, profile, np.inf
            ).argmin()
        )
        assert max(profile[first], profile[other]) < -16
        phases = sorted(((i + 0.5) * w / 128) for i in [first, other])
        out.append(np.round([angle, w, *phases, abs(amp)], 4).tolist())
    return out


# Locate the narrow ridge above the local road colour. Do not join the
# peaks across cars. Short fragments remain shorter than the template.
def dashes(img):
    u = np.arange(-170, -23, 0.05)
    out = []
    for q0 in [-0.16, -19.7, -23.1]:
        q = np.arange(-0.92, 0.93, 0.025)
        a = img.grid(u, q + q0, origin, axis).mean(0)
        c = gaussian_filter1d(a, 1.3, axis=1) - gaussian_filter1d(a, 10, axis=1)
        m = q[abs(q) < 0.55]
        v = c[:, abs(q) < 0.55]
        peak = gaussian_filter1d(v.max(axis=1), 1.7)
        p = q0 + m[v.argmax(axis=1)]
        lines = []
        for i, j in np.flatnonzero(np.diff(np.r_[False, peak > 14, False])).reshape(
            -1, 2
        ):
            if 14 <= j - i < 92 and np.std(p[i:j]) < 0.17:
                lines.append(
                    [
                        round(float(u[i]), 2),
                        round(float(u[j - 1]), 2),
                        round(float(np.median(p[i:j])), 2),
                    ]
                )
        out.append(lines)
    return out


def beds(img):
    u = np.arange(-167, -42, 0.05)
    bands = []
    for mid in [7.44, -28.03]:
        q = np.arange(mid - 0.54, mid + 0.54, 0.05)
        grey = np.median(img.grid(u, q, origin, axis).mean(0), axis=1)
        low = binary_closing(gaussian_filter1d(grey, 4) < 94, iterations=17)
        bands.append([[a, b] for a, b in intervals(low, u, 0.5) if b - a > 4])
    return bands


def measure(tag):
    img = Survey("archivero" + tag + ".jpg", 0.1)
    return dict(
        entries=[
            crossing(img, anchors[0], axis, -3.55, -3.1, window=(-1.5, 3.2)),
            crossing(
                img, anchors[1], -axis, -4.35, -5.1, window=(-3.38, 1.7), support=0.3
            ),
        ],
        grid=grid(img),
        dashes=dashes(img),
        beds=beds(img),
    )


if __name__ == "__main__":
    data = dict(
        nodes=nodes,
        origins=[[p.real, p.imag] for p in anchors],
        **corridor(),
        flights=[measure(t) for t in ("", "21", "18")],
    )
    path = Path("core/archivero-alto.json")
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == data
    else:
        path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(len(data["trees"]))
    for f in data["flights"]:
        print(f["grid"], list(map(len, f["dashes"])))
        print(f["beds"])
        for w in f["entries"]:
            print(
                "".join(str(len(s["parts"])) if s else "-" for s in w["stripes"]),
                w["bar"],
                w["spans"],
            )
