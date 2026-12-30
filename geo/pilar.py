"""Painted mini-roundabout at the north end of Diego Betancor Suárez.

Coordinates in metres east/south of E 456365.48 N 3109871.40 (EPSG 4083).
MA has a different paint layout from the historical flights.
"""

import json
import sys
from pathlib import Path
import osmium as osm
from pyproj import Transformer
from parque import source
from feria_walk import rounded
from central_walk import Survey
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
from mall_walk import peaks
from diego import pick
import numpy as np

anchor = complex(46365.48, 10128.6)


def sampler(img):
    def sample(x, z):
        p = (anchor + x + 1j * z - img.corner) / img.pixel
        return np.stack(
            [map_coordinates(c, [p.imag - 0.5, p.real - 0.5], order=1) for c in img.rgb]
        ).mean(0)

    return sample


def centre(sample):
    a = np.deg2rad(np.arange(-180.0, 180.0, 1.0))
    r = np.arange(2.89, 4.18, 0.02)
    x, y, R = 0, 0, 3.43
    for _ in range(4):
        X = x + np.outer(np.cos(a), r)
        Y = y + np.outer(np.sin(a), r)
        v = sample(X, Y)
        pts = []
        for j, row in enumerate(v):
            p = pick(peaks(r, row, prominence=30, width=(4, 24)), R, 0.42)
            if p:
                pts.append((x + p[0] * np.cos(a[j]), y + p[0] * np.sin(a[j]), p[1]))
        u, q, w = np.array(pts).T
        x, y, R = least_squares(
            lambda v: np.hypot(u - v[0], q - v[1]) - v[2],
            [x, y, R],
            loss="soft_l1",
            f_scale=0.025,
        ).x
    keep = abs(np.hypot(u - x, q - y) - R) < 0.09
    scatter = np.std(np.hypot(u[keep] - x, q[keep] - y))
    a = np.arange(-208.0, 204.0, 0.25)
    r = np.arange(1.3, 2.94, 0.04)
    signal = np.median(
        sample(
            x + np.outer(np.cos(np.deg2rad(a)), r),
            y + np.outer(np.sin(np.deg2rad(a)), r),
        ),
        1,
    )
    angles = peaks(a, signal, prominence=48, width=(11, 88))

    rays = [[v, w] for v, w, h in angles if -180 <= v < 180]
    assert scatter < 0.055 and keep.sum() > 215 and 3.32 < R < 3.48
    return dict(
        x=x,
        z=y,
        radius=R,
        width=np.median(w[keep]),
        samples=int(keep.sum()),
        scatter=scatter,
        rays=rays,
    )


def survey():
    tr = Transformer.from_crs(4326, 4083, always_xy=True)
    node = 480987700
    stop = 12047756777
    roads = [158895455, 1300774484, 190433498, 158895469, 429074824]
    ends = {}
    data = dict(node=node, ways=roads)
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter([node, stop, *roads]))
    ):
        if o.is_way():
            ends[o.id] = [n.ref for n in o.nodes]
            assert o.tags["oneway"] == ("yes" if o.id == roads[3] else "no")
            if o.id != roads[-1]:
                assert o.tags["maxspeed"] == "40" and o.tags["surface"] == "asphalt"
            else:
                assert o.tags["service"] == "parking_aisle"
        if o.is_node() and o.id == stop:
            assert o.tags["highway"] == "stop" and o.tags["direction"] == "forward"
            x, y = tr.transform(o.lon, o.lat)
            data["stop"] = dict(node=stop, x=x - 456365.48, z=3109871.40 - y)
        if o.is_node() and o.id == node:
            assert o.tags["highway"] == "mini_roundabout"
            x, y = tr.transform(o.lon, o.lat)
            data["osm"] = [x - 456365.48, 3109871.40 - y]
    assert ends[roads[0]][-1] == ends[roads[1]][-1] == ends[roads[2]][0] == node
    assert ends[roads[-1]][-1] == ends[roads[0]][-2]
    assert ends[roads[3]][-2:] == [stop, ends[roads[0]][-3]]
    data["inlet"] = ends[roads[0]][-2]
    return data


def axis(s):
    # Follow isolated peaks of the three lane dividers. Exclude the
    # discontinuities under vehicles, arrows and diverging hatched tips.
    pieces = {}
    for side, stations, guide in [
        (
            "south",
            [
                16,
                18,
                20,
                22,
                24,
                28,
                30,
                32,
                34,
                36,
                38,
                46,
                48,
                50,
                52,
                54,
                56,
                58,
                60,
                62,
            ],
            lambda z: np.interp(z, [16, 38, 50, 62], [-2.45, -8, -11.35, -15.39]),
        ),
        (
            "west",
            [-28, -26, -24, -22, -20, -18, -16, -14, -12],
            lambda x: -9.91 + 0.0109 * (x + 28) ** 2,
        ),
        ("east", [12, 14, 22, 24, 26, 28, 30, 32], lambda x: 0.711 * x - 6.49),
    ]:
        pts = []
        for t in stations:
            guess = guide(t)
            q = np.arange(guess - 1, guess + 1, 0.02)
            a, b = np.meshgrid(q, np.arange(t - 0.25, t + 0.26, 0.035))
            profile = np.median(s(a, b) if side == "south" else s(b, a), axis=0)
            hits = [
                p
                for p in peaks(q, profile, prominence=28, width=(5, 39))
                if abs(p[0] - guess) < 0.48
            ]
            if hits:
                v, w, _ = max(hits, key=lambda p: p[2])
                pts.append([t, v, w])
        pieces[side] = pts
    return pieces


def bright_strip(sample, stations):
    """Transverse profiles in metres. Reject obscured or ambiguous edges."""
    path = []
    bearing = (1 - 0.375j) / abs(1 - 0.375j)
    q = np.arange(-0.65, 2.35, 0.025)
    d = np.arange(-0.18, 0.2, 0.06)
    for x in stations:
        p = x + 1j * (-16.95 - 0.375 * (x - 24))
        grid = p + bearing * (d[:, None] + 1j * q)
        v = np.median(sample(grid.real, grid.imag), axis=0)
        # 20 cm derivative across a bright, continuous strip
        slope = np.roll(v, -4) - np.roll(v, 4)
        left = np.argmax(np.where((q > -0.25) & (q < 0.6), slope, -np.inf))
        right = np.argmin(np.where((q > 1.05) & (q < 2.07), slope, np.inf))
        w = q[right] - q[left]
        if min(slope[left], -slope[right]) < 22 or not 1.06 < w < 1.75:
            continue
        if (
            np.percentile(v[left + 4 : right - 4], 15)
            < max(v[left - 4], v[right + 4]) + 13
        ):
            continue
        c = p + 1j * bearing * (q[left] + q[right]) / 2
        path.append([c.real, c.imag, w])
    return path


def bank(sample):
    path = bright_strip(sample, range(25, 82))
    X, Z, W = np.array(path).T
    m, b = np.polyfit(X, Z, 1)
    residual = (Z - m * X - b) / np.hypot(1, m)
    keep = abs(residual) < 0.22
    m, b = np.polyfit(X[keep], Z[keep], 1)
    scatter = np.std((Z[keep] - m * X[keep] - b) / np.hypot(1, m))
    u = np.arange(2.42, 5.31, 0.08)
    q = np.arange(-0.4, 6.1, 0.025)
    grid = 8 - 25.8j + np.exp(0.61j) * (u[:, None] - 1j * q)
    v = np.median(sample(grid.real, grid.imag), axis=0)
    steps = []
    for mid in np.arange(0.35, 5.5, 1.24):
        i = np.argmin(np.where(abs(q - mid) < 0.39, v, np.inf))
        contrast = min(v[i - 18], v[i + 18]) - v[i]
        if contrast > 6:
            steps.append([q[i], contrast])
    return dict(
        path=np.array(path)[keep].tolist(),
        slope=m,
        offset=b,
        scatter=scatter,
        width=np.median(W[keep]),
        bands=steps,
    )


def extract():
    data = survey()
    imgs = [sampler(Survey("diego-palmas" + n + ".jpg", 0.1)) for n in ("", "21", "18")]
    flights = [centre(s) for s in imgs]
    assert [len(f["rays"]) for f in flights] == [8, 16, 16]
    banks = [bank(s) for s in imgs]
    assert all(len(b["path"]) >= 12 for b in banks) and len(banks[0]["bands"]) == 5
    data.update(flights=flights, lines=axis(imgs[0]), banks=banks)
    assert list(map(len, data["lines"].values())) == [19, 8, 7]
    return rounded(data)


if __name__ == "__main__":
    data = extract()
    print(data["lines"])
    buf = json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
    path = Path("core/pilar.json")
    if "--check" in sys.argv:
        assert path.read_text() == buf
    else:
        path.write_text(buf)
