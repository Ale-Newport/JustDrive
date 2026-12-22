"""Measure historic paint where deep shadows obscure the current PNOA."""

from pathlib import Path
import json
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter1d
import osmium as osm
from pyproj import Transformer
from patios import read
from parque import source

road = 158857613
fronts = [830855571, 830855563, 830855555, 830855551]
walks = [838773569, 838773570, 1046957678, 831984821, 831984819, 159080690, 583836764]


def paths():
    tx = Transformer.from_crs(4326, 4083, always_xy=True).transform
    paths = {}
    for w in (
        osm.FileProcessor(
            source("sources.json", "canarias.pbf"), osm.osm.NODE | osm.osm.WAY
        )
        .with_locations()
        .with_filter(osm.filter.IdFilter(fronts + walks + [road]))
    ):
        if not w.is_way():
            continue

        def point(n):
            x, y = tx(n.lon, n.lat)
            return complex(round(x - 410000, 1), round(3120000 - y, 1))

        paths[w.id] = [point(n) for n in w.nodes]
        if w.id == road:
            assert w.tags.get("lanes") == "2" and w.tags.get("oneway") == "yes"
            assert w.nodes[7].ref == 4275734767 and w.tags.get("sidewalk") == "both"
    return paths


def measure(year, a, axis):
    rgb = read("north.json", "fondos" + year + ".jpg")
    assert rgb.shape == (3, 3100, 1900)
    # Road frame measured from node 8 of way 158857613, positive to the right.
    u = np.arange(-580, 3120) / 10
    q = np.arange(-128, 145) / 20
    p = a + axis * (u[:, None] + 1j * q)
    m = map_coordinates(
        rgb.mean(axis=0),
        [(p.imag - 11380) * 5 - 0.5, (p.real - 45110) * 5 - 0.5],
        order=1,
    )
    high = (m - gaussian_filter1d(m, 8, axis=1)) / np.maximum(
        25, gaussian_filter1d(m, 12, axis=1)
    )
    # Search for a persistent line in each window and reject isolated cars.
    points = []
    for mid in np.arange(20, 265, 12):
        rows = np.abs(u - mid) < 6
        score = np.mean(np.clip(high[rows] - 0.06, 0, 0.75), axis=0)
        centre = q[np.argmax(score * (np.abs(q - (0.65 - 0.007 * mid)) < 0.55))]

        def line(off):
            select = np.abs(q - centre - off) < 0.36
            k = np.argmax(score * select)
            return q[k]

        points.append([mid, centre, line(-3.1), line(3.45)])
    pts = np.array(points)
    slope, origin = np.polyfit(pts[:, 0], pts[:, 1], 1)
    assert np.max(np.abs(pts[:, 1] - origin - slope * pts[:, 0])) < 0.18
    widths = np.median(np.abs(pts[:, 2:] - pts[:, 1, None]), axis=0)
    # The median interval is robust to a few occluded or merged dashes.
    core = np.max(m * (np.abs(q[None, :] - origin - slope * u[:, None]) < 0.17), axis=1)
    t = u[(core > 115) & (u > 12.5) & (u < 265)]
    marks = np.split(t, np.flatnonzero(np.diff(t) > 0.41) + 1)
    bars = np.array([(b[0], b[-1]) for b in marks if 0.81 < b[-1] - b[0] < 2.1])
    phase = bars[0, 0]
    print(
        year,
        "fit",
        origin,
        slope,
        "widths",
        widths,
        "bars",
        len(bars),
        "median",
        np.median(np.diff(bars[:, 0])),
        np.median(bars[:, 1] - bars[:, 0]),
        "phase",
        phase,
    )
    print("ranges", np.round(bars[::10, 0], 2))
    assert 75 <= len(bars) <= 86 and np.isclose(np.median(np.diff(bars[:, 0])), 3)
    return pts, bars


def section():
    src = paths()
    a, b = src[road][8:10]
    assert a == 45226.2 + 11744.6j and b == 45329 + 11489.6j
    axis = (b - a) / abs(b - a)
    old, ob = measure("2018", a, axis)
    new, nb = measure("2021", a, axis)
    delta = np.abs(old[:, 1] - new[:, 1])
    print("Maximum paint centre difference", delta.max())
    assert delta.max() < 0.21
    m = (old + new) / 2
    slope, origin = np.polyfit(m[:, 0], m[:, 1], 1)
    widths = np.median(np.abs(m[:, 2:] - m[:, 1, None]), axis=0)
    # Merge observed runs when both editions agree. Keep the 2021 geometry
    # where available. Never extend through a gap without paint evidence.
    dashes = nb.tolist()
    for lo, hi in ob:
        if np.min(np.abs(nb.mean(axis=1) - (lo + hi) / 2)) > 1.8:
            dashes.append([float(lo), float(hi)])
    dashes.sort()
    assert np.min(np.diff(np.array(dashes).mean(axis=1))) > 1.8
    print(len(dashes), "runs", widths, origin, slope)
    # Check the latest image for local contrast over the same marks.
    raw = read("north.json", "fondos.jpg").mean(axis=0)
    stations = np.array(dashes).mean(axis=1)
    q = np.arange(-8, 9) * 0.1
    p = a + axis * (stations[:, None] + 1j * (origin + slope * stations[:, None] + q))
    y = map_coordinates(
        raw, [(p.imag - 11380) * 5 - 0.5, (p.real - 45110) * 5 - 0.5], order=1
    )
    lit = y[:, 8] > 60
    print(
        "lit at historic centres",
        sum(lit),
        "of",
        len(y),
        "others in shade or no light paint",
    )

    def local(p):
        t = (p - a) / axis
        return [round(t.real, 2), round(t.imag, 2)]

    def pair(p):
        return [p.real, p.imag]

    return dict(
        way=road,
        start=pair(a),
        end=pair(b),
        profiles=m.round(3).tolist(),
        origin=round(float(origin), 4),
        slope=round(float(slope), 6),
        widths=widths.round(2).tolist(),
        dashes=dashes,
        paths={k: [local(pt) for pt in src[k]] for k in walks + fronts},
    )


if __name__ == "__main__":
    data = section()
    Path("core/fondos.json").write_text(json.dumps(data, sort_keys=True) + "\n")
