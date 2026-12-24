"""Rotonda Doctor Gregorio Toledo Rodríguez. EPSG 4083, local z south."""

import json
from pathlib import Path
import sys
import numpy as np
import osmium as osm
from pyproj import Transformer
from parque import source
from scipy import ndimage as nd
from scipy.optimize import least_squares
from central_walk import Survey
from palms import polar
from reina_sur import span

# The first six frames use OSM crossing nodes. The seventh is a local
# registration to the zebra itself. Bearings measured clockwise from east.
anchors = [
    (1716712430, 45756.1, 10238.5, 124),
    (1716712633, 45770.9, 10248.9, -55),
    (361069830, 45689.1, 10261.9, 34),
    (1716711815, 45702.9, 10243.7, -146),
    (4278024263, 45738.9, 10334.3, -79),
    (4278024266, 45717.1, 10329.3, 101),
    (0, 45695.38, 10321.72, -54),
]


def runs(mask):
    return np.flatnonzero(np.diff(np.r_[False, mask, False])).reshape(-1, 2)


def rnd(v):
    return round(float(v), 3)


def rim(img):
    angles = np.arange(1440) * np.pi / 720
    radius = np.arange(23, 25.25, 0.025)
    ring = 45737.9 + 10281.85j + np.exp(1j * angles[:, None]) * radius
    m = polar(img, ring).mean(0)
    peaks = np.argmax(m, axis=1)
    sel = (m.max(1) > 107) & (peaks > 3) & (peaks < len(radius) - 4)
    spots = ring[np.where(sel)[0], peaks[sel]]

    def err(par):
        return np.abs(spots - complex(*par[:2])) - par[2]

    fit = least_squares(err, [45737.9, 10281.85, 24.0], loss="soft_l1", f_scale=0.1)

    assert fit.success
    center = complex(*fit.x[:2])
    return center, dict(
        x=rnd(center.real),
        z=rnd(center.imag),
        radius=rnd(fit.x[2]),
        count=int(sel.sum()),
        residuals=list(map(rnd, np.quantile(np.abs(fit.fun), [0.5, 0.95]))),
    )


def beds(img, center):
    # Four sectors with a dark core between the pale edging and the lawn.
    d = np.arange(-37, 37, 0.25)
    sectors = []
    for i in range(4):
        a = i * 90 + d
        f = polar(
            img,
            center + np.exp(1j * np.deg2rad(a[:, None])) * np.arange(21.1, 23, 0.05),
        ).mean((0, 2))
        sectors.append(span(-nd.gaussian_filter1d(f, 3), a, -42))
    return sectors


def dividers(img, center, radii=(28.7, 33.3)):
    out = []
    a = np.arange(3600) * np.pi / 1800
    r = np.arange(np.floor(radii[0]) - 2, np.floor(radii[-1]) + 3, 0.05)
    m = polar(img, center + np.exp(1j * a[:, None]) * r).mean(0)
    edge = nd.gaussian_filter(
        m, (1.2, 0.72), mode=("wrap", "nearest")
    ) - nd.gaussian_filter(m, (4, 6), mode=("wrap", "nearest"))
    for rad in radii:
        active = np.abs(r - rad) < 0.39
        c = edge[:, active]
        mask = np.max(c, axis=1) > 11
        z = np.argmin(nd.uniform_filter1d(mask.astype(float), size=91, mode="wrap"))
        bands = nd.binary_closing(np.roll(mask, -z), iterations=4)
        spans = np.flatnonzero(np.diff(np.r_[False, bands, False])).reshape(-1, 2)
        parts = []
        for i, j in spans:
            if not 19 <= j - i <= 85:
                continue
            ids = np.arange(i + z, j + z) % 3600
            median = np.median(r[active][c[ids].argmax(1)])
            if abs(median - rad) > 0.23:
                continue
            start = (i + z) % 3600
            parts.append([rnd(start * 0.1), rnd((start + j - i) * 0.1), rnd(median)])

        out.append(sorted(parts))
    return out


def give(img, center):
    # Narrow search windows on the four visible give-way lines. An
    # occlusion on the west approach is wider than a painted rectangle.
    paths = [
        (1145, 642, 1256, 685),
        (736, 811, 690, 950),
        (793, 1284, 767, 1261),
        (1466, 1126, 1396, 1224),
    ]
    marks = []
    for x, z, x2, z2 in paths:
        origin = img.corner + 0.1 * complex(x, z)
        v = complex(x2 - x, z2 - z) * 0.1
        u = np.arange(-0.5, abs(v) + 0.5, 0.025)
        q = np.arange(-0.6, 0.6, 0.025)
        grid = img.grid(u, q, origin, v / abs(v)).mean(0)
        profile = nd.gaussian_filter(grid, (1, 0.9))
        strip = abs(q) < 0.28
        row = []
        for i, j in runs(profile[:, strip].max(1) > 166):
            a = u[i] - 0.0125
            b = u[j - 1] + 0.0125
            if not 0.4 < b - a < 1.01:
                continue
            cross = span(profile[i:j].mean(0), q, 152)
            if not cross or not 0.18 < cross[1] - cross[0] < 0.6:
                continue
            start, end = (
                origin - center + v / abs(v) * (np.array([a, b]) + 1j * np.mean(cross))
            )
            row.append(
                list(
                    map(
                        rnd,
                        [
                            start.real,
                            start.imag,
                            end.real,
                            end.imag,
                            cross[1] - cross[0],
                        ],
                    )
                )
            )
        marks.append(row)
    return marks


def zebra(img, i):
    node, x, z, yaw = anchors[i]
    u = np.arange(-5.4, 3.2, 0.025)
    q = np.arange(-6.5, 6.5, 0.025)
    grid = img.grid(u, q, complex(x, z), np.exp(1j * np.deg2rad(yaw))).mean(0)
    # Compare each sample with both gaps at half the pitch. The ratio
    # retains paint in the shadow of the buildings on Pintor Felo Monzón.
    f = nd.gaussian_filter(grid, (2, 2))
    gaps = (np.roll(f, 20, 1) + np.roll(f, -20, 1)) / 2
    contrast = (f - gaps) / (f + gaps + 12)
    level = np.median(contrast[abs(u) < 1.5], axis=0)
    mid = [-0.075, 0.415, -0.625, 0.325, -0.095, 0.225, 0][i]
    n = 7 if not node else 10
    stripes = []
    for k in range(n):
        group = abs(q - (mid + k - (n - 1) / 2)) < 0.41
        bounds = span(level[group], q[group], 0.015)
        if not bounds or not 0.25 < bounds[1] - bounds[0] < 0.72:
            continue
        t = np.mean(bounds)
        # Reject bright vehicle edges on the western pair of crossings.
        if abs(t - (mid + k - (n - 1) / 2)) > 0.13:
            continue
        longitudinal = abs(u) < (2.94 if 2 <= i <= 5 else 2.45)
        profile = np.median(contrast[longitudinal][:, abs(q - t) < 0.1], axis=1)
        mask = nd.binary_closing(profile > 0.135, iterations=4)
        parts = [
            [rnd(u[longitudinal][a]), rnd(u[longitudinal][b - 1])]
            for a, b in runs(mask)
            if b - a > 28
        ]
        if parts:
            stripes.append(
                dict(q=rnd(t), width=rnd(bounds[1] - bounds[0]), parts=parts)
            )
    bars = []
    if i < 4:
        pos = [-4.35, -3.93, -4.5, -4.27][i]
        group = abs(u - pos) < 0.54
        along = span(np.median(grid[group][:, abs(q) < 3], axis=1), u[group], 140)
        if along:
            t = np.mean(along)
            mask = (np.median(grid[abs(u - t) < 0.085], axis=0) > 153) & (
                abs(q - mid) < 5
            )
            for a, b in runs(mask):
                if b - a > 20:
                    bars.append(
                        [rnd(t), rnd(q[a]), rnd(q[b - 1]), rnd(along[1] - along[0])]
                    )
    return dict(node=node, x=x, z=z, yaw=yaw, mid=mid, stripes=stripes, bars=bars)


def register(walks, trees=tuple(range(11170773684, 11170773688))):
    transform = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes = {w["node"]: w for w in walks if w["node"]}
    trees = list(trees)
    found = []
    for n in osm.FileProcessor(
        source("sources.json", "canarias.pbf"), osm.osm.NODE
    ).with_filter(osm.filter.IdFilter(list(nodes) + trees)):
        x, y = transform(n.location.lon, n.location.lat)
        point = complex(x - 410000, 3120000 - y)
        if n.id in nodes:
            w = nodes.pop(n.id)
            assert abs(point - complex(w["x"], w["z"])) < 0.08
            assert n.tags.get("highway") == "crossing"
            w["tactile"] = n.tags.get("tactile_paving") == "yes"
        else:
            assert n.tags.get("natural") == "tree"
            found.append(dict(node=n.id, x=rnd(point.real), z=rnd(point.imag)))
    assert not nodes and len(found) == len(trees)
    return sorted(found, key=lambda row: row["node"])


def main():
    flights = []
    for tag in ("", "21", "18"):
        img = Survey("gregorio" + tag + ".jpg", 0.1)
        center, ring = rim(img)
        circles = dividers(img, center)
        print(tag or "MA", ring, list(map(len, circles)))
        flights.append(dict(**ring, dividers=circles))
        if not tag:
            sectors = beds(img, center)
            marks = give(img, center)
            walks = [zebra(img, i) for i in range(len(anchors))]
            print(sectors, list(map(len, marks)))
            print(
                "stripes",
                [len(w["stripes"]) for w in walks],
                "bars",
                [len(w["bars"]) for w in walks],
            )
    trees = register(walks)
    result = dict(flights=flights, beds=sectors, give=marks, walks=walks, trees=trees)
    content = json.dumps(result, separators=(",", ":")) + "\n"
    file = Path("core/gregorio.json")
    if "--check" in sys.argv:
        assert file.read_text() == content
    else:
        file.write_text(content)


if __name__ == "__main__":
    main()
