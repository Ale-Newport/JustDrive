"""Parts, courtyards and roof tone on the Camelia side of Juan Carlos I."""

import json
from pathlib import Path
import sys
import numpy as np
import shapely as sh
from shapely import affinity as af
from archivero_bloques import poly, read, ring, tone
from juan_carlos import axes, Survey
from vilela import exact


def local(p):
    x, z, yaw = axes[0]
    return af.rotate(af.translate(p, -x, -z), -yaw, (0, 0), use_radians=True)


def measure():
    # Keep both long slabs and the stepped building between Cerraja
    # and Camelia. Select by footprint, independent of GML record order.
    window = sh.box(-52, 9, 109, 73)
    tiles = read("public/world/tiles/45_10.bin")
    source = [row for row in tiles if len(row) >= 7 and local(poly(row)).within(window)]
    assert len(source) == 5
    buildings = sh.union_all([poly(row) for row in source])
    selected = [
        (r[0], sh.geometry.polygon.orient(p, sign=1))
        for r, p in exact(455827, 3109850, 0)
        if local(p).within(window) and p.intersection(buildings).area > 0.9 * p.area
    ]
    assert len(selected) == 19
    # The decimetre grid leaves two tiny overlaps where the endpoint of
    # one party wall falls just off the next. Insert the same vertices
    # in both rings, keeping all original corner coordinates.
    vertices = sh.MultiPoint([pt for _, p in selected for pt in p.exterior.coords])
    selected = [(h, sh.snap(p, vertices, 0.07)) for h, p in selected]
    assert all(p.is_valid for _, p in selected)
    cover = sh.union_all([p for _, p in selected])
    assert abs(sum(p.area for _, p in selected) - cover.area) < 1e-6
    assert all(p.intersection(buildings).area > p.area * 0.9 for _, p in selected)
    assert sum(len(p.interiors) for _, p in selected) == 14
    neighbours = []
    for rows in [tiles, *read("public/palmas/city.bin")["additions"].values()]:
        for row in rows:
            if (
                len(row) >= 7
                and abs(row[1] - 457900) < 2500
                and abs(row[2] - 101600) < 2500
                and row not in source
            ):
                if cover.intersects(poly(row)):
                    neighbours.append(poly(row))
    # Two adjoining rows remain on their OSM outlines. Cut only the
    # rear contact, allowing half a grid diagonal for rounding back to dm.
    adjoining = sh.union_all(neighbours)
    assert len(neighbours) == 2 and cover.intersection(adjoining).area < 1.01

    def trim(p):
        if not p.intersects(adjoining):
            return p
        clip = sh.set_precision(
            p.difference(adjoining.buffer(0.072, join_style="mitre")), 0.1
        )
        assert clip.geom_type == "Polygon" and clip.is_valid
        return sh.geometry.polygon.orient(clip, sign=1)

    selected = [(h, trim(p)) for h, p in selected]
    new_cover = sh.union_all([p for _, p in selected])
    assert new_cover.intersection(adjoining).area < 0.001
    assert 0 < cover.area - new_cover.area < 5, cover.area - new_cover.area
    assert abs(sum(p.area for _, p in selected) - new_cover.area) < 1e-6
    cover = new_cover
    images = [Survey(f"juan-carlos{tag}.jpg", 0.1) for tag in ("", "21", "18")]
    # Preserve the shared segments of adjoining parts. A long wall may
    # abut several shorter ones, each with a different floor count.
    parts = []
    for h, p in selected:
        points = list(p.exterior.coords)
        shared = []
        for a, b in zip(points, points[1:]):
            edge = sh.LineString([a, b])
            neighbours = [
                height
                for height, other in selected
                if other is not p
                and edge.intersection(other.boundary).length > edge.length * 0.95
            ]
            shared.append(max(neighbours, default=0))
        light = tone(p, images)
        # A small core does not reliably separate a roof from its shadow.
        # An empty series requests the unmeasured roof finish in the renderer.
        if light:
            assert np.isfinite(light).all()
        parts.append(
            dict(
                raw=[h, *ring(p.exterior.coords)],
                wells=[ring(hole.coords) for hole in p.interiors],
                shared=shared,
                light=light,
                spots=[],
            )
        )
    print(
        len(source),
        len(parts),
        round(cover.area, 2),
        sum(bool(p["light"]) for p in parts),
    )
    return dict(source=source, parts=parts)


if __name__ == "__main__":
    data = measure()
    path = Path("core/juan-bloques.json")
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == data
    else:
        path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
