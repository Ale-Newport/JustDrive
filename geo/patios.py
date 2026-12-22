"""Clearance checks on the shared street and the east courtyards in Hoya."""

import gzip
import json
from pathlib import Path
import warnings

import numpy as np
import osmium as osm
from pyproj import Transformer
import rasterio as rio
import shapely as sh
from scipy.ndimage import map_coordinates

from city import buildings
from parque import source, north, axis

trees = [4384066825, 4384066830, 4384066855]
street = 312943847
garden = 1209560437
court_ids = [[21, 20, 30, 29], [53, 52, 44, 43]]


def project():
    t = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes = {}
    for o in (
        osm.FileProcessor(
            source("sources.json", "canarias.pbf"), osm.osm.NODE | osm.osm.WAY
        )
        .with_locations()
        .with_filter(osm.filter.IdFilter(trees + [street, garden]))
    ):

        def pt(p):
            x, y = t(p.lon, p.lat)
            return complex(x - 410000, 3120000 - y)

        if o.is_way():
            nodes[o.id] = [pt(n) for n in o.nodes]
            if o.id == street:
                assert (
                    o.tags.get("highway") == "living_street"
                    and o.tags.get("surface") == "concrete"
                )
        elif o.id in trees:
            assert o.tags["natural"] == "tree"
            nodes[o.id] = pt(o.location)
    return nodes


def read(manifest, name):
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", category=rio.errors.NotGeoreferencedWarning)
        with rio.open(source(manifest, name)) as src:
            return src.read().astype(float)


def patios(nodes):
    points = np.array([(p - north) / axis for p in nodes[garden][:-1]])
    out = np.column_stack([points.real, -points.imag]).round(2)
    image = read("palmas.json", "hoya.jpg")
    assert image.shape == (3, 1500, 750)
    # The outer garden boundary wraps around the two rectangular enclosures.
    for ids in court_ids:
        region = out[ids]
        (a, u), (b, v) = region.min(axis=0), region.max(axis=0)
        assert 23 < b - a < 25 and 11 < v - u < 13, (region, ids)
        p = north + axis * (
            np.arange(a + 0.4, b - 0.4, 0.22)[:, None]
            - 1j * np.arange(u + 0.4, v - 0.4, 0.22)
        )
        colors = np.array(
            [
                map_coordinates(
                    c,
                    [(p.imag - 11250) / 0.22 - 0.5, (p.real - 45735) / 0.22 - 0.5],
                    order=1,
                )
                for c in image
            ]
        )
        print(
            "Recinto",
            ids,
            "m",
            b - a,
            v - u,
            "RGB mediana",
            np.median(colors, axis=(1, 2)),
        )
        assert np.median(colors[1] - colors[0]) > 4
    return dict(boundary=out.tolist(), courts=court_ids, garden=garden)


def clearance(nodes):
    start, end = nodes[street]
    p = complex(round(start.real, 1), round(start.imag, 1))
    e = complex(round(end.real, 1), round(end.imag, 1)) - p
    length = abs(e)
    e /= length
    tree_points = []
    for i in trees:
        a = nodes[i]
        q = (complex(round(a.real, 1), round(a.imag, 1)) - p) / e
        tree_points.append([i, round(q.real, 2), round(q.imag, 2)])
    t = Transformer.from_crs(32628, 4083, always_xy=True).transform
    walls = []

    # The conservative island-wide matcher rejects a whole volume even
    # when only a sliver touches OSM. Clip to the actual neighbouring rings.
    def decode(path):
        return json.loads(gzip.decompress(Path(path).read_bytes()))

    existing = decode("public/world/tiles/48_9.bin")
    for group in decode("public/palmas/city.bin")["additions"].values():
        existing.extend(
            v for v in group if abs(v[1] - 483530) < 1800 and abs(v[2] - 95750) < 1800
        )
    neighbours = sh.union_all(
        [
            sh.Polygon(np.asarray(row[1:]).reshape(-1, 2) / 10)
            for row in existing
            if abs(row[1] - 483530) < 1800 and abs(row[2] - 95750) < 1800
        ]
    ).buffer(0.16)
    parts = []
    occupied = sh.Polygon()
    removed = 0
    for raw, levels in buildings(source("palmas.json", "35017.zip")):
        if abs(raw[0, 0] - 458353) > 180 or abs(raw[0, 1] - 3110425) > 180:
            continue
        x, y = t(raw[:, 0], raw[:, 1])
        ring = (x - 410000 + 1j * (3120000 - y) - p) / e
        walls.append(sh.Polygon(np.column_stack((ring.real, ring.imag))))
        if not walls[-1].intersects(sh.box(6, 1, 50, 12)) or walls[-1].area < 6:
            continue
        part = sh.Polygon(np.column_stack((x - 410000, 3120000 - y)))
        cut = part.difference(neighbours)
        removed += part.area - cut.area
        assert (
            cut.geom_type == "Polygon"
            and not cut.interiors
            and cut.area > 0.95 * part.area
        )
        shape = sh.set_precision(cut, 0.1)
        assert not shape.intersects(neighbours.buffer(-0.15))
        assert shape.intersection(occupied).area < 0.01
        occupied = occupied.union(shape)
        parts.append(
            [
                31 * levels,
                *np.rint(np.asarray(shape.exterior.coords)[:-1].flatten() * 10)
                .astype(int)
                .tolist(),
            ]
        )
    assert len(parts) == 5
    print("Partes", len(parts), "superficie", occupied.area, "recorte", removed)
    # Clearance test only. This orthoimage is strongly occluded by roofs.
    aerial = read("north.json", "quince.jpg")
    assert aerial.shape == (3, 1200, 1200)
    width = 3.2
    offset = -1.15
    section = sh.box(7, offset - width / 2, length, offset + width / 2)
    gap = min(section.distance(w) for w in walls)
    assert gap > 0.8
    print(
        "Calle",
        round(length, 2),
        "m. Separación a fachadas",
        round(gap, 2),
        "m. Árboles",
        tree_points,
    )
    assert (
        len(tree_points) == 3
        and min(q for _, _, q in tree_points) > offset + width / 2 + 0.4
    )
    return dict(way=street, trees=tree_points, offset=offset, width=width, parts=parts)


if __name__ == "__main__":
    items = project()
    result = {"east": patios(items), "lugo": clearance(items)}
    Path("core/patios.json").write_text(json.dumps(result, sort_keys=True) + "\n")
