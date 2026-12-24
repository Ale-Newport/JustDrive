"""Match four full OSM footprints beside Archivero to measured cadastral parts."""

import gzip
import json
from pathlib import Path
import sys
import numpy as np
import shapely as sh
from scipy import ndimage as nd
from shapely import affinity as af
from archivero import origin, axis, Survey
from vilela import exact


def local(p):
    return af.rotate(
        af.translate(p, -origin.real, -origin.imag),
        -np.angle(axis),
        (0, 0),
        use_radians=True,
    )


def ring(coords):
    return np.rint(10 * np.asarray(coords)[:-1]).astype(int).flatten().tolist()


def read(path):
    return json.loads(gzip.decompress(Path(path).read_bytes()))


def poly(row):
    return sh.Polygon(np.asarray(row[1:]).reshape(-1, 2) / 10)


def tone(p, images):
    # The roof and the cadastral footprint do not have to align in a
    # non-vertical view. Sample only the eroded core and keep all flights.
    x, z, X, Z = p.bounds
    u, v = np.mgrid[x:X:0.4, z:Z:0.4]
    mask = sh.contains_xy(p.buffer(-1.3), u, v)
    if mask.sum() < 25:
        return []
    out = []
    for img in images:
        a = (u[mask] + 1j * v[mask] - img.corner) / img.pixel
        assert min(a.real.min(), a.imag.min()) > 0
        rgb = img.rgb[:, a.imag.astype(int), a.real.astype(int)]
        out.append(np.percentile(rgb.mean(0), [25, 50, 75]).round(1).tolist())
    return out


def details(img):
    # Recover the displacement of the visible parapets relative to the
    # footprint on the ground, independently for each cadastral part.
    value = img.rgb.mean(0)
    edge = nd.gaussian_filter(value, 1.3)
    peak = nd.gaussian_filter(value, 1.2)
    dark = nd.uniform_filter(value, 6)
    corner = np.array([img.corner.real, img.corner.imag])
    delta = np.stack(np.mgrid[-25:26, -25:26][::-1], axis=-1).reshape(-1, 2)

    def locate(p):
        pts = np.rint((sh.get_coordinates(sh.segmentize(p, 0.2)) - corner) / img.pixel)
        scan = pts.astype(int)[:, None] + delta
        scores = edge[scan[:, :, 1], scan[:, :, 0]].mean(0)
        offset = delta[np.argmax(scores)]
        assert abs(offset).max() < 25
        x, z, X, Z = np.rint(
            (np.array(p.bounds) - np.tile(corner, 2)) / img.pixel
        ).astype(int) + np.tile(offset, 2)
        field = peak[z:Z, x:X]
        rows, cols = np.where((field == nd.maximum_filter(field, 13)) & (field > 129))
        inside = p.buffer(-1.2)
        spots = []
        for j, i in zip(rows + z, cols + x):
            point = corner + (np.array([i, j]) - offset + 0.5) * img.pixel
            if not sh.contains_xy(inside, *point):
                continue
            # Keep compact light caps with a nearby north-west shadow.
            # Do not interpret them as particular equipment or use their
            # shadows as a height measurement.
            if dark[j - 11 : j - 3, i - 11 : i - 2].min() > 38:
                continue
            box = peak[j - 7 : j + 8, i - 7 : i + 8] > 124
            if box[[0, -1]].any() or box[:, [0, -1]].any() or box.sum() > 74:
                continue
            spots.append(np.round(point, 2).tolist())
        return dict(offset=offset.tolist(), spots=spots)

    return locate


def measure():
    # Use the original surveyed vertices, including collinear points where
    # a shared edge steps up. Simplifying adjacent polygons independently
    # produces a small wedge of overlap.
    selected = [
        (raw[0], p)
        for raw, p in exact(455810, 3109660, 0)
        if local(p).intersects(sh.box(-184, 5, -39, 88))
    ]
    plots = [p for _, p in selected]
    assert len(plots) == 8
    cover = sh.union_all(plots)
    assert abs(sum(p.area for p in plots) - cover.area) < 1e-6
    source = []
    for row in read("public/world/tiles/45_10.bin"):
        if len(row) < 7:
            continue
        p = poly(row)
        if cover.intersects(p):
            assert cover.intersection(p).area > p.area * 0.48
            source.append(row)
    assert len(source) == 4
    for group in read("public/palmas/city.bin")["additions"].values():
        for row in group:
            if abs(row[1] - 457850) < 1650 and abs(row[2] - 104000) < 1750:
                assert not cover.intersects(poly(row))
    images = [Survey("archivero" + tag + ".jpg", 0.1) for tag in ("", "21", "18")]
    locate = details(images[0])
    parts = []
    for height, p in selected:
        # Keep outer and inner faces wound in opposite directions.
        p = sh.geometry.polygon.orient(p, sign=1)
        shared = []
        pts = list(p.exterior.coords)
        for a, b in zip(pts, pts[1:]):
            edge = sh.LineString([a, b])
            shared.append(
                max(
                    (
                        h
                        for h, r in selected
                        if not r.equals(p)
                        and r.boundary.intersection(edge).length > edge.length * 0.95
                    ),
                    default=0,
                )
            )
        parts.append(
            dict(
                raw=[height, *ring(p.exterior.coords)],
                wells=[ring(h.coords) for h in p.interiors],
                shared=shared,
                light=tone(p, images),
                **(locate(p) if height >= 124 else dict(offset=[], spots=[])),
            )
        )
    return dict(source=source, parts=parts)


if __name__ == "__main__":
    data = measure()
    path = Path("core/archivero-bloques.json")
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == data
    else:
        path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    for p in data["parts"]:
        print(p["raw"][:3], len(p["wells"]), p["shared"], p["light"])
