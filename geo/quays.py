"""Quays that were still sea when the terrain model was flown.

The model has 0 there and the streets of the port floated on the water. The
squares next to a road, inside the coast of OpenStreetMap, take the height of
the ground around them. The result is a list of changes to public/relief, that
stays as it was published.
Usage: python geo/quays.py [--check]
"""

import gzip
import json
import sys
from pathlib import Path

import numpy as np
import osmium as osm
import shapely as sh
from affine import Affine
from pyproj import Transformer
from rasterio.features import rasterize
from scipy.ndimage import binary_dilation, gaussian_filter, label, maximum_filter
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu

out = Path("core/quays.json")
size = 1000
shape = (11 * size, 10 * size)
grid = Affine(5, 0, 8000, 0, 5, 0)


class Shores(osm.SimpleHandler):
    """Coast and inland water of OpenStreetMap, in metres of the local grid."""

    def __init__(self):
        super().__init__()
        self.to = Transformer.from_crs(4326, 4083, always_xy=True)
        self.coast, self.water = [], []

    def way(self, w):
        t = w.tags
        sea = t.get("natural") == "coastline"
        if not sea and t.get("natural") != "water" and t.get("waterway") != "dock":
            return
        at = np.array([(n.lon, n.lat) for n in w.nodes if n.location.valid()])
        if len(at) < 2 or not (-15.9 < at[0][0] < -15.3 and 27.7 < at[0][1] < 28.25):
            return
        x, y = self.to.transform(at[:, 0], at[:, 1])
        ring = np.column_stack((x - 410000, 3120000 - y))
        if sea:
            self.coast.append(sh.LineString(ring))
        elif len(ring) > 3 and w.is_closed():
            self.water.append(sh.make_valid(sh.Polygon(ring)))


def world(name):
    return gzip.decompress(Path("public/world", name + ".bin").read_bytes())


def published():
    """Terrain of the island as it was published, in decimetres."""
    ground = np.zeros(shape, "<i4")
    for f in Path("public/relief").glob("*.bin"):
        i, j = map(int, f.stem.split("-"))
        tile = np.frombuffer(gzip.decompress(f.read_bytes()), "<i2")
        tile = np.cumsum(tile.reshape(size + 1, size + 1), axis=1)
        ground[j * size : (j + 1) * size, i * size : (i + 1) * size] = tile[:-1, :-1]
    return ground


def main():
    ground = published()
    shores = Shores()
    shores.apply_file(".cache/canarias.pbf", locations=True)
    land = sh.get_parts(sh.polygonize(shores.coast))
    dry = rasterize(land, out_shape=shape, transform=grid).astype(bool)
    dry &= ~rasterize(shores.water, out_shape=shape, transform=grid).astype(bool)
    coords = np.frombuffer(world("positions"), "<i4").reshape(-1, 2) / 10
    edges = np.frombuffer(world("edges"), "<u4").reshape(-1, 3)
    ways = json.loads(world("network"))["roads"]
    level = np.array([not w[8] for w in ways])[edges[:, 2]]
    # Only the streets by the sea.
    low = ground[
        np.minimum(coords[:, 1] // 5, shape[0] - 1).astype(int),
        ((coords[:, 0] - 8000) // 5).astype(int),
    ]
    level &= (low[edges[:, :2]] < 60).any(axis=1)
    lines = sh.linestrings(coords[edges[level][:, :2]])
    beside = rasterize(sh.buffer(lines, 45), out_shape=shape, transform=grid) > 0
    # The bank of a road is land even if the coast is drawn a little further in.
    bank = rasterize(sh.buffer(lines, 9), out_shape=shape, transform=grid) > 0
    empty = (ground < 5) & ((dry & beside) | bank)
    parts, _ = label(empty)
    count = np.bincount(parts.ravel())
    empty &= count[parts] >= 12
    rows, cols = np.nonzero(empty)
    order = np.full(shape, -1)
    order[rows, cols] = np.arange(len(rows))
    # Each square takes the mean of its neighbours. The sea does not count.
    i, j, v = [], [], []
    total = np.full(len(rows), 1e-3)
    right = total * 30
    # The filter lowers the last squares of land. Look a little further in.
    top = maximum_filter(ground, 5)
    for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        r, c = rows + dr, cols + dc
        near = order[r, c]
        inner = near >= 0
        i.append(np.nonzero(inner)[0])
        j.append(near[inner])
        v.append(-np.ones(inner.sum()))
        known = ~inner & (ground[r, c] >= 10)
        right[known] += top[r, c][known]
        total += inner | known
    k = np.arange(len(rows))
    at = (np.concatenate([*i, k]), np.concatenate([*j, k]))
    system = coo_matrix((np.concatenate([*v, total]), at)).tocsc()
    res = ground.astype("f")
    res[rows, cols] = np.maximum(splu(system).solve(right), 16)
    # The same filter as the rest of the terrain, only around the new ground.
    around = binary_dilation(empty, iterations=2)
    res = np.where(around, gaussian_filter(res, 0.85), ground)
    # A quay has a wall, not a beach: it does not go down towards the water.
    res[empty] = np.maximum(res[empty], 14)
    res = np.rint(res).astype(int)
    # Runs of squares by sector: first square and heights in decimetres. Each
    # sector has the first row and column of the next one.
    tiles = {}
    for r, c in zip(*np.nonzero(res != ground)):
        for tj in {r // size, max(0, r - 1) // size}:
            for ti in {c // size, max(0, c - 1) // size}:
                k = int((r - tj * size) * (size + 1) + c - ti * size)
                runs = tiles.setdefault(f"{ti}-{tj}.bin", [])
                if runs and runs[-1][0] + len(runs[-1]) - 1 == k:
                    runs[-1].append(int(res[r, c]))
                else:
                    runs.append([k, int(res[r, c])])
    data = json.dumps(tiles, separators=(",", ":"), sort_keys=True) + "\n"
    print(len(rows) * 25, "m2", int(res[empty].min()), int(res[empty].max()), len(data))
    if "--check" in sys.argv:
        assert out.read_text() == data
    else:
        out.write_text(data)


if __name__ == "__main__":
    main()
