"""GC-340 at the western edge of Siete Palmas. Plan coordinates only."""

import json
from pathlib import Path
import numpy as np
from scipy.interpolate import CubicSpline, LSQUnivariateSpline
from scipy.ndimage import map_coordinates
import gzip
import osmium as osm
from scipy.ndimage import label, find_objects
from pyproj import Transformer
import shapely as sh
from city import buildings
from parque import source
from patios import read

start, end = 11437.4, 11805.8
# Only a search window. The actual three lines are found separately.
search = CubicSpline(
    np.array(
        [
            310,
            450,
            590,
            730,
            870,
            975,
            1045,
            1115,
            1220,
            1325,
            1395,
            1465,
            1570,
            1710,
            1815,
            1920,
            2060,
            2200,
        ]
    )
    * 0.2
    + 11370.1,
    np.array(
        [
            325,
            344,
            362,
            377,
            390,
            405,
            424,
            460,
            521,
            583,
            617,
            637,
            650,
            663,
            671,
            672,
            663,
            657,
        ]
    )
    * 0.2
    + 44490.1,
)


def scan(im, x, z):
    return map_coordinates(
        im, np.broadcast_arrays((z - 11370) * 5 - 0.5, (x - 44490) * 5 - 0.5), order=1
    )


def track(im, side):
    z = np.arange(start + 0.1, end, 0.2)
    ref = search(z) + side * np.hypot(1, search(z, 1)) * 3.24
    x = ref + np.arange(-0.69, 0.7, 0.03)[:, None]
    score = scan(im, x, z) - 0.5 * (scan(im, x - 0.42, z) + scan(im, x + 0.42, z))
    valid = score.max(0) > 19
    return z[valid], x[score.argmax(0), np.arange(len(z))][valid]


def fit(ims, side):
    z, x = track(ims[0], side)
    v, y = track(ims[1], side)
    knots = np.arange(11457, 11797, 17.0)
    ok = np.ones(len(x), bool)
    for r in [0.43, 0.25, 0.19, 0.16]:
        f = LSQUnivariateSpline(z[ok], x[ok], knots)
        ok = np.abs(x - f(z)) < r
    print(
        side,
        len(z),
        ok.sum(),
        len(v),
        "mediana por vuelo",
        np.round([np.median(abs(x[ok] - f(z[ok]))), np.median(abs(y - f(v)))], 3),
    )
    return f


def coefficients(f):
    z = np.r_[start, f.get_knots()[1:-1], end]
    return np.round(np.column_stack([z, f(z), f(z, 1)]), 6).tolist()


def electricity():
    # Keep only verified tower nodes on the connected length of way 429078993.
    ids = [4281983439, 4281983438, 4281983437, 4281983436, 4281983435]
    transform = Transformer.from_crs(4326, 4083, always_xy=True).transform
    towers = {}
    for o in osm.FileProcessor(
        source("sources.json", "canarias.pbf"), osm.osm.NODE | osm.osm.WAY
    ).with_filter(osm.filter.IdFilter(ids + [429078993])):
        if o.is_way():
            if o.id != 429078993:
                continue
            assert o.tags.get("power") == "line"
            assert [n.ref for n in o.nodes if n.ref in ids] == ids[::-1]
            break
        if o.id in ids:
            assert o.tags.get("power") == "tower"
            x, y = transform(o.lon, o.lat)
            towers[o.id] = [round(x - 410000, 1), round(3120000 - y, 1)]
    else:
        raise ValueError("Revisar el trazado")
    return [towers[k] for k in ids]


def buildings_missing():
    # Keep the area and storey count of the smaller parts discarded by the
    # city-wide 24 m² threshold. Remove overlaps after coordinate rounding.
    def decode(path):
        return json.loads(gzip.decompress(Path(path).read_bytes()))

    existing = decode("public/world/tiles/44_11.bin")
    for group in decode("public/palmas/city.bin")["additions"].values():
        existing.extend(
            v for v in group if abs(v[1] - 446000) < 2000 and abs(v[2] - 116000) < 2900
        )
    taken = sh.union_all(
        [
            sh.Polygon(np.asarray(row[1:]).reshape(-1, 2)).buffer(0)
            for row in existing
            if abs(row[1] - 446000) < 1900 and abs(row[2] - 116000) < 2600
        ]
    )
    transform = Transformer.from_crs(32628, 4083, always_xy=True).transform
    rows = []
    for points, h in buildings(source("palmas.json", "35017.zip")):
        if not (454520 < points[0, 0] < 454680 and 3108200 < points[0, 1] < 3108570):
            continue
        x, y = transform(points[:, 0], points[:, 1])
        ring = np.round(np.column_stack([x - 410000, 3120000 - y]) * 10)
        p = sh.Polygon(ring)
        if (
            not p.is_valid
            or p.area < 680
            or len(p.interiors)
            or p.intersection(taken).area > 0.5
        ):
            continue
        rows.append([31 * h, *ring[:-1].ravel().astype(int).tolist()])
        taken = taken.union(p)
    print("partes recuperadas", len(rows))
    return sorted(rows)


def lamps(ims, east):
    # Short bright reflectors over the east lane. Longer gaps are left
    # as estimates. The projections are not coordinates of pole bases.
    found = []
    for im in ims:
        i, j = np.indices(im.shape)
        d = j - ((east(np.arange(len(im)) * 0.2 + 11370.1) - 44490) * 5 - 0.5)[:, None]
        groups, n = label((i >= 338) & (i <= 2185) & (d < -1) & (d > -11) & (im > 125))
        for a, b in find_objects(groups):
            if (
                1 <= a.stop - a.start <= 4
                and 3 <= b.stop - b.start <= 8
                and im[a, b].max() > 225
            ):
                z = round(11370 + (a.start + a.stop) * 0.1, 1)
                # Mask the bicycle glyph and moving cars.
                if 11585 < z < 11640 or any(abs(z - x) < 6 for x in found):
                    continue
                found.append(z)
    print("candidatas", sorted(found))
    return sorted(found)


def transverse(im, axis, west):
    z = np.arange(11781, 11805.8, 0.1)
    q = np.arange(0.12, 0.89, 0.035)[:, None]
    x = q * west(z) + (1 - q) * axis(z)
    v = scan(im, x, z)
    regions, n = label((v > 111).mean(0) > 0.55)
    bars = []
    for k in range(n):
        span = z[regions == k + 1]
        if span[-1] - span[0] > 0.24:
            bars.append(round(float(span.mean()), 2))
    assert len(bars) == 2
    print("bandas", bars)
    return bars


def generate():
    ims = [read("north.json", f"tamaraceitesur{y}.jpg").mean(0) for y in ("", "21")]
    west, axis, east = [fit(ims, d) for d in (-1, 0, 1)]
    z = np.arange(start, end, 0.1)
    w = np.hypot(1, axis(z, 1))
    print(
        "rango de anchos",
        np.percentile((axis(z) - west(z)) / w, [0, 50, 100]),
        np.percentile((east(z) - axis(z)) / w, [0, 50, 100]),
    )
    print(
        "longitud", np.trapezoid(w, z), "radio mínimo", 1 / max(abs(axis(z, 2) / w**3))
    )
    assert abs(np.trapezoid(w, z) - 380.85) < 0.2
    assert min((axis(z) - west(z)) / w) > 2.9 and min((east(z) - axis(z)) / w) > 2.86
    data = dict(
        west=coefficients(west),
        axis=coefficients(axis),
        east=coefficients(east),
        lamps=lamps(ims, east),
        bars=transverse(ims[0], axis, west),
        buildings=buildings_missing(),
        towers=electricity(),
    )
    Path("core/tamaraceite.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    generate()
