"""Las Ramblas. Cadastre, three PNOA flights and first-coverage surface models."""

import json
from pathlib import Path
import sys
import numpy as np
from pyproj import Transformer
import rasterio as rio
from scipy import ndimage as nd
import shapely as sh
from shapely import affinity as af
from archivero_bloques import poly, read, ring, tone
from juan_carlos import axes, Survey
from parque import source
from vilela import exact

origin = complex(*axes[1][:2])
axis = np.exp(1j * axes[1][2])


def local(p):
    return af.rotate(
        af.translate(p, -origin.real, -origin.imag),
        -np.angle(axis),
        (0, 0),
        use_radians=True,
    )


class Surface:
    def __init__(self, layer):
        with rio.open(source("north.json", layer + "-siete.tif")) as raster:
            # The normalised products advertise Northing/Easting. Rasterio's
            # affine already gives east then north. Keep xy order throughout.
            assert raster.crs.to_epsg() in (3042, 25830)
            j, i = np.indices(raster.shape)
            e, n = raster.transform * (i + 0.5, j + 0.5)
            x, y = Transformer.from_crs(raster.crs, 4083, always_xy=True).transform(
                e, n
            )
            self.x, self.z = x - 410000, 3120000 - y
            self.values = raster.read(1)

    def inside(self, p):
        return self.values[sh.contains_xy(p, self.x, self.z)]


def interval(img, centre, yaw, start, end, left, right, band):
    # Coherent modulation along the scan, irrespective of phase in
    # adjoining strips. No imagery is stored in the building asset.
    field = img.grid(
        np.arange(start, end, 0.1), np.arange(left, right, 0.2), centre, yaw
    ).mean(0)
    periods = np.arange(*band, 0.002)
    waves = np.exp(2j * np.pi * np.arange(len(field))[None, :] * 0.1 / periods[:, None])
    scores = np.mean(abs(waves @ (field - field.mean(0))), axis=1) / len(field)
    i = np.argmax(scores)
    return [round(float(periods[i]), 3), round(float(scores[i]), 2)]


def roof_marks(img):
    # Compact bright patches with a neighbouring dark shadow. Keep only
    # their centroids and areas. This does not identify their function.
    value = img.rgb.mean(0)
    labels, _ = nd.label(nd.uniform_filter(value, 4) > 145)
    marks = []
    for j, (v, u) in enumerate(nd.find_objects(labels)):
        h, w = v.stop - v.start, u.stop - u.start
        if min(h, w) < 6 or max(h, w) > 48:
            continue
        patch = labels[v, u] == j + 1
        area = int(patch.sum())
        if area < 52 or area < h * w * 0.31 or min(v.start, u.start) < 12:
            continue
        if np.percentile(value[v.start - 10 : v.stop, u.start - 10 : u.stop], 8) > 50:
            continue
        z, x = nd.center_of_mass(patch)
        c = img.corner + img.pixel * complex(u.start + x + 0.5, v.start + z + 0.5)
        marks.append((round(c.real, 1), round(c.imag, 1), area))
    return marks


def trees():
    # Use the same extract, already projected to dm, as the street layer.
    vegetation = Surface("mdsn_v025")
    nodes = set(range(11188367731, 11188367740)) | set(range(12051716450, 12051716465))
    layers = read("public/palmas/detail.bin")
    result = []
    for layer in layers.values():
        for kind, node, x, z, *_ in layer:
            if node in nodes and kind == "tree":
                p = sh.Point(x / 10, z / 10)
                height = int(vegetation.inside(p.buffer(3)).max())
                result.append([node, height])
    assert len(result) == len(nodes) == len({p[0] for p in result})
    return sorted(result)


def survey():
    images = [Survey(f"ramblas{tag}.jpg", 0.1) for tag in ("", "21", "18")]
    tiles = read("public/world/tiles/45_10.bin")
    window = sh.box(-88, 13, 129, 104)
    # OSM buildings 685983240, 1301150279–80 and three separate elevated
    # roofs 1301157586–88. Preserve the small detached kiosk in the court.
    rows = [r for r in tiles if len(r) >= 7 and local(poly(r)).within(window)]
    assert len(rows) == 7
    blocks = [
        r for r in rows if any(abs(poly(r).area - a) < 1 for a in (5783, 208, 108))
    ]
    arcades = [
        r for r in rows if any(abs(poly(r).area - a) < 1 for a in (813, 121, 483))
    ]
    assert len(blocks) == len(arcades) == 3
    selected = [
        (r[0] // 31, sh.geometry.polygon.orient(p, sign=1))
        for r, p in exact(455850, 3109860, 0)
        if local(p).within(window)
        and any(p.intersection(poly(b)).area > 0.75 * p.area for b in blocks)
    ]
    assert len(selected) == 37
    cover = sh.union_all([p for _, p in selected])
    assert abs(sum(p.area for _, p in selected) - cover.area) < 1e-6
    assert all(p.is_valid and not p.interiors for _, p in selected)
    for group in [tiles, *read("public/palmas/city.bin")["additions"].values()]:
        for row in group:
            if (
                len(row) >= 7
                and abs(row[1] - 458500) < 3000
                and abs(row[2] - 101400) < 3000
                and row not in blocks + arcades
            ):
                assert cover.intersection(poly(row)).area < 1e-6

    surface, buildings = Surface("mds05"), Surface("mdsn_e025")
    absolute = [surface.inside(p.buffer(-1)) for _, p in selected]
    relative = [buildings.inside(p.buffer(-0.85)) for _, p in selected]

    # Adjacent parts which form a single slab share one horizontal datum.
    # This avoids spurious steps from mixed roof-edge cells at the towers.
    def datum(floor, samples):
        values = np.concatenate(
            [v for v, (f, _) in zip(samples, selected) if f == floor]
        )
        return float(np.median(values))

    levels = {k: datum(k, absolute) for k in (1, 2, 3, 9)}
    assert 189 <= levels[9] <= 195 and 161 <= levels[2] < levels[3] <= 169
    marks = roof_marks(images[0])
    parts = []
    for i, (floors, p) in enumerate(selected):
        base = 9 if floors >= 7 else floors
        top = levels[base] + (floors - base) * 3.1
        # Fallback above-ground height if no terrain is loaded. Ignore
        # thin ledges and old zero cells in the building classification.
        v = relative[i]
        h = float(np.median(v)) if len(v) >= 6 else 0
        if h < base * 2 or h > base * 6:
            h = datum(base, relative) + (floors - base) * 3.1
        shared = []
        points = list(p.exterior.coords)
        for a, b in zip(points, points[1:]):
            edge = sh.LineString([a, b])
            shared.append(
                next(
                    (
                        j
                        for j, (_, other) in enumerate(selected)
                        if i != j
                        and other.boundary.intersection(edge).length
                        > edge.length * 0.95
                    ),
                    -1,
                )
            )
        parts.append(
            dict(
                raw=[round(10 * h), *ring(points)],
                floors=floors,
                top=round(top, 1),
                shared=shared,
                light=tone(p, images),
                cells=[len(absolute[i]), len(relative[i])],
                marks=[
                    [x, z, a]
                    for x, z, a in marks
                    if sh.contains_xy(p.buffer(-1.45), x, z)
                ],
            )
        )
    for row in arcades:
        p = sh.geometry.polygon.orient(poly(row), sign=1)
        v = surface.inside(p)
        assert len(v) >= 3 and 160 <= np.median(v) <= 168
        parts.append(
            dict(
                raw=[0, *ring(p.exterior.coords)],
                floors=0,
                top=float(np.median(v)),
                shared=[],
                light=tone(p, images),
                cells=[len(v), 0],
                marks=[],
            )
        )
    ribs = [interval(img, origin, axis, -3, 58, 26, 31, (1.2, 1.8)) for img in images]
    assert all(1.47 < p < 1.53 for p, _ in ribs)
    paving = [
        interval(
            img,
            origin + axis * (80 + 21j),
            axis * np.exp(-0.305j),
            -16,
            15,
            -6,
            6,
            (7, 13),
        )
        for img in images
    ]
    # 2018 lacks agreement. Retain the observation, exclude from the fit.
    assert abs(paving[0][0] - paving[1][0]) < 0.4
    print(len(selected), round(cover.area, 2), levels, ribs, paving)
    return dict(
        source=blocks + arcades, parts=parts, ribs=ribs, paving=paving, trees=trees()
    )


if __name__ == "__main__":
    data = survey()
    path = Path("core/ramblas.json")
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == data
    else:
        path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
