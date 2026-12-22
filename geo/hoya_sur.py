"""Measure the roofs opposite the southern courts of Juan Pablo II."""

import gzip
import json
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, label, find_objects, center_of_mass
from scipy.spatial import cKDTree
from shapely.geometry import Polygon, Point
from scipy.signal import find_peaks
from pyproj import Transformer
import osmium as osm
from parque import source
from patios import read

homes = [935899144, 935899146, 935899129]
hall = 756936027
annex = 756936028
court = 756936026
fence = 158811045
school = 756936025
parts = list(range(1238377790, 1238377795))
ids = [*homes, hall, annex, court, fence, school, *parts]


def survey():
    project = Transformer.from_crs(4326, 4083, always_xy=True).transform
    rows = json.loads(
        gzip.decompress(Path("public/world/tiles/45_11.bin").read_bytes())
    )
    shapes = {}
    for w in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids))
    ):
        if not w.is_way():
            continue
        assert w.is_closed()
        if w.id == fence:
            assert w.tags.get("short_name") == "IES Los Tarahales"
            assert w.tags.get("barrier") == "fence"
        if w.id == court:
            assert w.tags.get("leisure") == "pitch"
        if w.id == hall:
            assert w.tags.get("leisure") == "sports_centre"
        if w.id in homes:
            assert w.tags.get("roof:shape") == "gabled"
        ring = [31 * int(w.tags.get("building:levels", "0"))]
        for n in list(w.nodes)[:-1]:
            x, y = project(n.lon, n.lat)
            ring.extend([round((x - 410000) * 10), round((3120000 - y) * 10)])
        if w.id == school:
            assert w.tags.get("building") == "school"
        if w.id in parts:
            assert w.tags.get("building:part") == "yes"
            assert ring[0] in (62, 93, 124)
        elif ring[0]:
            assert ring in rows, (w.id, ring)
        shapes[w.id] = dict(id=w.id, ring=ring)
    assert set(shapes) == set(ids)
    return shapes


def plane(green, origin, angle, width, depth):
    # Pixel centres in EPSG:4083. Positive transverse direction points south.
    x, z = np.meshgrid(np.arange(-10, width * 5) * 0.2, np.arange(-10, depth * 5) * 0.2)
    world = (origin + np.exp(1j * angle) * (x + 1j * z) - (45740 + 11400j)) * 5 - (
        0.5 + 0.5j
    )
    return map_coordinates(green, [world.imag, world.real], order=1)


def windows(green):
    # Bright isolated roof features, 3 to 8 samples on a side.
    axis = np.exp(1j * 0.354)
    origin = 45810.6 + 11526.4j + axis * (54 - 29j)
    g = plane(green, origin, 0.354, 48, 114)
    weights, n = label(g > 145)
    dots = []
    for i, (r, c) in enumerate(find_objects(weights)):
        if not (3 <= r.stop - r.start <= 8 and 3 <= c.stop - c.start <= 8):
            continue
        region = weights[r, c] == i + 1
        if region.sum() <= 7:
            continue
        y, x = center_of_mass(region)
        pt = origin + axis * ((x + c.start - 10) + 1j * (y + r.start - 10)) * 0.2
        dots.append([pt.real, pt.imag])
    return np.array(dots)


def school_roofs(shapes, results):
    roofs = [shapes[i] for i in [school, *parts]]
    polygons = [Polygon(np.array(r["ring"][1:]).reshape(-1, 2) / 10) for r in roofs]
    assert all(p.is_valid for p in polygons)
    for p, r in zip(polygons, roofs):
        assert p.difference(polygons[0]).area < 1.0
        r["dots"] = []
    a, b = [r[2] for r in results]
    a = a[[polygons[0].contains(Point(p)) for p in a]]
    distances, match = cKDTree(b).query(a)
    bias = np.median((b[match] - a)[distances < 1.2], axis=0)
    # Reject ambiguous neighbours, one-flight spots and objects on the rim.
    dist, match = cKDTree(b - bias).query(a)
    reverse = cKDTree(a).query(b - bias)[1]
    matches = []
    for i, d in enumerate(dist):
        if d > 0.35 or reverse[match[i]] != i:
            continue
        loc = ((a[i] + b[match[i]]) * 5).round().astype(int)
        pt = Point(loc / 10)
        owners = [k for k, p in enumerate(polygons) if p.contains(pt)]
        if not owners or any(p.boundary.distance(pt) < 0.91 for p in polygons):
            continue
        k = max(owners, key=lambda j: roofs[j]["ring"][0])
        roofs[k]["dots"].extend(loc.tolist())
        matches.append(d)
    print(
        "School",
        bias.round(3),
        len(matches),
        round(float(np.median(matches)), 3),
        [len(r["dots"]) // 2 for r in roofs],
    )
    assert len(matches) > 130
    return roofs


def measure(shapes, name):
    red, green, _ = read("north.json", name)
    assert green.shape == (1200, 1000)
    ridges = []
    for i in homes:
        _, x, z, a, b, *_ = shapes[i]["ring"]
        r = plane(red, complex(x, z) / 10, np.arctan2(b - z, a - x), 7, 14)
        # Displacement of an elevated object between orthophotos is not a
        # footprint shift. Place the break relative to the north eave.
        v = np.median(r[:, 15:], axis=1)
        edge = np.flatnonzero(v > 145)[0]
        center = edge + 25 + np.argmax(np.diff(v)[edge + 24 : edge + 40])
        assert v[center] - v[center - 1] > 10
        ridges.append((center - edge) / 5)
    _, _, _, _, _, x, z, a, b, *_ = shapes[hall]["ring"]
    g = plane(green, complex(x, z) / 10, np.arctan2(b - z, a - x), 49, 31)
    strips = []
    for j in [6, 17]:
        profile = g[10 + 5 * j : 25 + 5 * j].mean(axis=0)
        peaks, props = find_peaks(
            profile, prominence=20, height=185, width=2, distance=14, wlen=17
        )
        assert len(peaks) == 10, (peaks, profile[peaks])
        strips.append(((props["left_ips"] + props["right_ips"]) * 0.1 - 2).round(2))
    print(name, ridges, strips)
    return np.array(ridges), np.array(strips), windows(green)


def build():
    shapes = survey()
    results = [measure(shapes, name) for name in ["hoya-sur.jpg", "hoya-sur21.jpg"]]
    ridges = np.stack([r[0] for r in results])
    rows = np.vstack([r[1] for r in results])
    print("Maximum range (m)", np.ptp(rows, axis=0).max(), np.ptp(ridges, axis=0).max())
    assert np.ptp(rows, axis=0).max() < 0.8
    assert np.all((ridges > 5.6) & (ridges < 7.6))
    result = dict(
        homes=[
            dict(**shapes[i], ridge=round(float(r), 2))
            for i, r in zip(homes, ridges.mean(axis=0))
        ],
        school=school_roofs(shapes, results),
        hall=shapes[hall],
        annex=shapes[annex],
        court=shapes[court],
        fence=fence,
        lights=rows.mean(axis=0).round(2).tolist(),
    )
    Path("core/hoya-sur.json").write_text(
        json.dumps(result, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    build()
