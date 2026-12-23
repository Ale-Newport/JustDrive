"""Measure the painted mini-roundabout and the shaded northern crossing in Hoya."""

from pathlib import Path
from pyproj import Transformer
import json
import numpy as np
from scipy.optimize import least_squares
from scipy.ndimage import map_coordinates
import osmium as osm
from central_walk import Survey
from diego import start, bearing, pick
from parque import source
from mall_walk import peaks
from feria_walk import rounded


def topology():
    node = 1710195287
    crossing = 4281947762
    streets = [158895455, 158895478, 429074819]
    found = {}
    for o in osm.FileProcessor(source("sources.json", "canarias.pbf")).with_filter(
        osm.filter.IdFilter([node, crossing, *streets])
    ):
        found[o.id] = dict(o.tags)
        if o.is_way():
            assert node in [n.ref for n in o.nodes]
    assert (
        found[node]["highway"] == "mini_roundabout"
        and found[crossing]["highway"] == "crossing"
    )
    assert [found[i]["oneway"] for i in streets] == ["no", "yes", "no"]

    ids = [672906866, 1303573525, 1303573526, 1303573527]
    tr = Transformer.from_crs(4326, 4083, always_xy=True)
    blocks = []
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids))
    ):
        if not o.is_way():
            continue
        p = o.nodes[0].location
        x, y = tr.transform(p.lon, p.lat)
        blocks.append(
            dict(
                way=o.id,
                origin=[round(10 * (x - 410000)), round(10 * (3120000 - y))],
                storeys=int(o.tags["building:levels"]),
                street=o.tags["addr:street"],
                number=int(o.tags["addr:housenumber"]),
            )
        )
    assert len(blocks) == 4
    return dict(node=node, crossing=crossing, streets=streets, blocks=blocks)


def raster(suffix):
    img = Survey("parada" + suffix + ".jpg", 0.1)

    def sample(x, y):
        p = (start + bearing * (x + 1j * y) - img.corner) / img.pixel
        return np.stack(
            [map_coordinates(c, [p.imag - 0.5, p.real - 0.5], order=1) for c in img.rgb]
        ).mean(0)

    return sample


def centre(sample):
    a = np.deg2rad(np.arange(-180.0, 180.0, 1.0))
    r = np.arange(2.4, 4, 0.02)
    x, y, R = 127.87, 1.76, 3.2
    for _ in range(4):
        X = x + np.outer(np.cos(a), r)
        Y = y + np.outer(np.sin(a), r)
        v = sample(X, Y)
        pts = []
        for j, row in enumerate(v):
            p = pick(peaks(r, row, prominence=32, width=(5, 25)), R, 0.23)
            # Omit the car covering the western rim.
            if p and not -127 < j - 180 < -79:
                pts.append((x + p[0] * np.cos(a[j]), y + p[0] * np.sin(a[j]), p[1]))
        u, q, w = np.array(pts).T
        x, y, R = least_squares(
            lambda v: np.hypot(u - v[0], q - v[1]) - v[2],
            [x, y, R],
            loss="soft_l1",
            f_scale=0.03,
        ).x
    scatter = np.std(np.hypot(u - x, q - y))
    assert scatter < 0.06 and len(w) > 235 and 3 < R < 3.4
    a = np.arange(-200.0, 200.0, 0.25)
    r = np.arange(0.79, 2.1, 0.02)
    signal = np.median(
        sample(
            x + np.outer(np.cos(np.deg2rad(a)), r),
            y + np.outer(np.sin(np.deg2rad(a)), r),
        ),
        1,
    )
    angles = peaks(a, signal, prominence=60, width=(18, 95))
    rays = [pick(angles, j * 45 + 4, 3) for j in range(-4, 4)]
    assert all(rays)
    return dict(
        u=float(x),
        q=float(y),
        radius=float(R),
        width=float(np.median(w)),
        points=len(w),
        scatter=float(scatter),
        rays=rays,
    )


def bars(sample):
    # Approximate ends read from the 5 cm resampled preview of the latest flight.
    axes = [
        ((209, 552), (179, 657)),
        ((341, 352), (449, 380)),
        ((578, 418), (583, 506)),
        ((332, 684), (401, 736)),
    ]
    result = {}
    for name, ((s, t), (S, T)), count in zip("SWNE", axes, [4, 4, 3, 3]):
        a = np.arange(-0.4, 0.05 * np.hypot(S - s, T - t) + 0.4, 0.015)
        q = np.arange(-0.61, 0.61, 0.015)
        x = 108 + s * 0.05
        y = t * 0.05 - 25
        ang = np.arctan2(T - t, S - s)
        c = np.cos(ang)
        d = np.sin(ang)
        v = sample(
            x + c * a[None, :] - d * q[:, None], y + d * a[None, :] + c * q[:, None]
        )
        strokes = []
        for u, w, _ in peaks(a, np.percentile(v, 80, 0), prominence=30, width=(18, 75)):
            if w < 0.54:
                continue
            offset, width = pick(
                peaks(
                    q,
                    np.median(v[:, abs(a - u) < 0.24], 1),
                    prominence=26,
                    width=(8, 39),
                ),
                0,
                0.29,
            )

            def pt(m):
                return [float(x + c * m - d * offset), float(y + d * m + c * offset)]

            strokes.append(dict(a=pt(u - w / 2), b=pt(u + w / 2), width=width))
        assert len(strokes) == count
        result[name] = strokes
    return result


def walk(sample, latest):
    u = np.arange(142.0, 157, 0.02)
    q = np.arange(-4.8, 7.9, 0.02)
    v = sample(
        u[None, :] - 0.046 * (q[:, None] - 1.32),
        q[:, None] + 0.046 * (u[None, :] - 150),
    )
    cuts = peaks(
        q,
        np.percentile(v[:, abs(u - (150 if latest else 149)) < 1.6], 50, 1),
        prominence=6,
        width=(14, 43),
        distance=35,
    )
    bands = [pick(cuts, i - 0.17, 0.13) for i in range(-3, 7)]
    assert sum(bool(row) for row in bands) >= (10 if latest else 8)
    runs = []
    for a, b in [(-2.01, 0.5), (1.6, 5.84)]:
        row = peaks(
            u, np.percentile(v[(q > a) & (q < b)], 74, 0), prominence=7, width=(14, 365)
        )
        runs.append(pick([p for p in row if p[1] > 3], 150 if latest else 149, 0.21))
    assert all(runs)
    bar = pick(row, 146 if latest else 144.35, 0.2)
    assert bar and 0.38 < bar[1] < 0.7
    return dict(bands=bands, runs=runs, bar=bar)


if __name__ == "__main__":
    sample = raster("")
    data = dict(
        **topology(),
        circle=centre(sample),
        bars=bars(sample),
        flights=[
            walk(sample, True),
            walk(raster("21"), False),
            walk(raster("18"), False),
        ],
    )
    Path("core/mini.json").write_text(
        json.dumps(rounded(data), sort_keys=True, separators=(",", ":")) + "\n"
    )
