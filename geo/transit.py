"""Reproduce the two local sections of line 35 and the Albahaca measurements."""

import json
import sys
from pathlib import Path
import warnings

import numpy as np
import osmium as osm
from pyproj import Transformer
import rasterio as rio
from scipy.ndimage import map_coordinates, binary_closing, find_objects, label
from scipy.signal import find_peaks

from parque import source


def depot(gray):
    # Detect long bright roof candidates only within the western yard.
    # This is an impression of parked vehicles in one flight, not a census.
    pixels = gray[500:1440, 60:674] > 169
    components, _ = label(binary_closing(pixels, iterations=2))
    hits = []
    for i, window in enumerate(find_objects(components)):
        rows, cols = np.where(components[window] == i + 1)
        if len(rows) < 260:
            continue
        coords = (
            np.array([cols + window[1].start + 60.5, rows + window[0].start + 500.5]).T
            / 5
        )
        axes = np.linalg.eigh(np.cov(coords.T))[1]
        width, length = np.ptp(coords @ axes, axis=0)
        if 1.65 < width < 3.6 and 9 < length < 15:
            x, z = np.mean(coords, axis=0)
            yaw = np.arctan2(axes[1, 1], axes[0, 1]) % np.pi
            hits.append(
                dict(
                    x=round(x + 45800, 1),
                    z=round(z + 10500, 1),
                    yaw=round(yaw, 4),
                    length=round(length, 1),
                )
            )
    if len(hits) != 14:
        raise ValueError(f"Revisar los {len(hits)} candidatos del recinto")
    return hits


def measure():
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", category=rio.errors.NotGeoreferencedWarning)
        with rio.open(source("north.json", "saramago.jpg")) as img:
            assert img.shape == (2200, 1500)
            gray = img.read().mean(axis=0)
    start, end = 45929.7 + 10801.7j, 45946.1 + 10662.5j
    e = (end - start) / abs(end - start)
    # Metres north along the centreline, east across the carriageway.
    d = np.arange(-60, 1450) / 10
    q = np.arange(-70, 71) / 10
    p = start + e * (d[:, None] + q * 1j)
    g = map_coordinates(
        gray, [(p.imag - 10500) * 5 - 0.5, (p.real - 45800) * 5 - 0.5], order=1
    )
    crossings = []
    luminance = g[:, abs(q) < 5.5].mean(axis=1)
    for a, b in [(-5, 3), (136, 143)]:
        rows = np.flatnonzero((d > a) & (d < b) & (luminance > 108))
        if not 44 <= len(rows) <= 56 or np.diff(rows).max() != 1:
            raise ValueError("Revisar el paso de Albahaca")
        peaks = find_peaks(g[rows].mean(axis=0), distance=8, prominence=30)[0]
        if len(peaks) != 12 or not np.allclose(np.diff(q[peaks]), 1, atol=0.11):
            raise ValueError("Revisar las franjas")
        crossings.append(dict(lo=d[rows[0]], hi=d[rows[-1]], stripes=q[peaks].tolist()))
    median = g[(d > 65) & (d < 92)].mean(axis=0)
    limits = [q[abs(q - t) < 0.6] for t in [-4, 0, 4]]
    lines = [u[median[abs(q - t) < 0.6].argmax()] for u, t in zip(limits, [-4, 0, 4])]
    if not np.allclose(np.diff(lines), 4, atol=0.15):
        raise ValueError("Revisar las bandas de estacionamiento")
    return dict(
        yard=depot(gray),
        crossings=crossings,
        lines=lines,
        axis=[[p.real, p.imag] for p in (start, end)],
    )


def extract():
    pbf = source("sources.json", "canarias.pbf")
    stops = {}
    routes = []
    t = Transformer.from_crs(4326, 4083, always_xy=True).transform
    for node in osm.FileProcessor(pbf, osm.osm.NODE).with_filter(
        osm.filter.TagFilter(("highway", "bus_stop"))
    ):
        ref = node.tags.get("ref")
        if ref not in (
            "663",
            "670",
            "597",
            "606",
            "595",
            "608",
            "403",
            "404",
            "454",
            "506",
        ):
            continue
        x, y = t(node.location.lon, node.location.lat)
        if not (45700 < x - 410000 < 46200 and 9900 < 3120000 - y < 10940):
            continue
        stops[node.id] = dict(
            ref=int(ref),
            x=round(x - 410000, 1),
            z=round(3120000 - y, 1),
            shelter=node.tags.get("shelter"),
        )
    for rel in osm.FileProcessor(pbf, osm.osm.RELATION).with_filter(
        osm.filter.IdFilter([18196120, 18196121])
    ):
        assert rel.tags["route"] == "bus" and rel.tags["ref"] == "35"
        ways = [m.ref for m in rel.members if m.type == "w"]
        platforms = [
            dict(id=m.ref, **stops[m.ref])
            for m in rel.members
            if m.type == "n" and m.ref in stops
        ]
        north = rel.id == 18196120
        assert [p["ref"] for p in platforms] == (
            [595, 663, 597, 404, 454] if north else [506, 403, 606, 670, 608]
        )
        mimosa = platforms[-1 if north else 0]
        assert mimosa["id"] == (4278485232 if north else 12278667900)
        assert mimosa["shelter"] == "yes"
        outer = platforms[-2 if north else 1]
        assert outer["id"] == (4278485226 if north else 4278485220)
        assert outer["shelter"] == "no"
        # Include every platform between the limits, even if a future
        # extract adds another stop outside the current filter.
        nodes = [m.ref for m in rel.members if m.type == "n"]
        a, b = nodes.index(platforms[0]["id"]), nodes.index(platforms[-1]["id"])
        assert nodes[a : b + 1] == [p["id"] for p in platforms]
        start, end = (158895473, 159437280) if north else (159437280, 158895473)
        section = ways[ways.index(start) : ways.index(end) + 1]
        assert (1327239083 if north else 1326103772) in section
        assert 44886592 in section and 1248256105 in section
        routes.append(
            dict(id=rel.id, destination=rel.tags["to"], ways=section, stops=platforms)
        )
    assert len(routes) == 2
    features = {}
    selected = {
        1482039264: "west",
        1482039265: "centre",
        1482039266: "east",
        204598962: "garden",
    }
    for way in (
        osm.FileProcessor(pbf, osm.osm.NODE | osm.osm.WAY)
        .with_locations()
        .with_filter(osm.filter.EntityFilter(osm.osm.WAY))
        .with_filter(osm.filter.IdFilter(list(selected)))
    ):
        points = []
        for n in way.nodes:
            x, y = t(n.location.lon, n.location.lat)
            points.append([round(x - 410000, 1), round(3120000 - y, 1)])
        features[selected[way.id]] = dict(id=way.id, points=points)
    assert len(features) == len(selected)
    return dict(**measure(), routes=sorted(routes, key=lambda r: r["id"]), **features)


if __name__ == "__main__":
    path = Path("core/transit.json")
    data = json.dumps(extract(), ensure_ascii=False, indent=2) + "\n"
    if "--check" in sys.argv:
        assert data == path.read_text()
    else:
        path.write_text(data)
