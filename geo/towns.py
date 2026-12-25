"""Buildings of the island outside the city layer, from the INSPIRE cadastre.

Only geometry and storeys. No addresses, owners, parcel or building IDs.
Usage: python geo/towns.py [--fetch] [--check]
"""

import gzip
import hashlib
import json
import sys
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
import requests
import shapely as sh
from pyproj import Transformer

from city import buildings

cache = Path(".cache/catastro")
out = Path("public/towns")
sources = json.loads(Path("geo/towns.json").read_text())
# Area of the older layer. It only has the buildings of its own municipality.
box = (380000, 0, 540000, 180000)
# Siete Palmas has buildings, kerbs and gates of its own that lean on the map.
measured = sh.box(442900, 95500, 467300, 124300)


def path(code):
    return Path(".cache/35017.zip") if code == "35017" else cache / f"{code}.zip"


def fetch():
    cache.mkdir(parents=True, exist_ok=True)
    for code, (url, digest) in sources.items():
        file = path(code)
        if "--fetch" in sys.argv and not file.exists():
            r = requests.get(url, timeout=300)
            r.raise_for_status()
            file.write_bytes(r.content)
        if hashlib.sha256(file.read_bytes()).hexdigest() != digest:
            raise ValueError(f"{file} ha cambiado. Revisar fecha y licencia.")


def parts(code):
    """Polygons in decimetres of the local grid, and storeys above ground."""
    rows = buildings(path(code))
    points = np.concatenate([p for p, _ in rows])
    x, y = Transformer.from_crs(32628, 4083, always_xy=True).transform(
        points[:, 0], points[:, 1]
    )
    points = np.column_stack(((x - 410000) * 10, (3120000 - y) * 10)).round()
    index = np.repeat(np.arange(len(rows)), [len(p) for p, _ in rows])
    polys = sh.polygons(sh.linearrings(points, indices=index))
    storeys = np.array([n for _, n in rows])
    good = sh.is_valid(polys) & (sh.area(polys) > 1100)
    return sh.to_wkb(polys[good]), storeys[good]


def read(name):
    return gzip.decompress(Path("public/world", name + ".bin").read_bytes())


def streets():
    """Axes at ground level with the half width of the carriageway."""
    vertices = np.frombuffer(read("positions"), dtype="<i4").reshape(-1, 2)
    edges = np.frombuffer(read("edges"), dtype="<u4").reshape(-1, 3)
    roads = json.loads(read("network"))["roads"]
    measured = json.loads(Path("core/paint.json").read_text())["widths"]
    seen = dict(zip(measured[::2], measured[1::2]))
    half = np.zeros(len(roads))
    for i, w in enumerate(roads):
        lanes = w[5] or ((2 if w[3] <= 1 else 1) if w[4] else (1 if w[3] == 8 else 2))
        wide = lanes * (35 if w[3] < 4 else 39 if w[3] == 8 else 31.2)
        half[i] = np.clip(w[6] or seen.get(i) or wide, 26, 320) / 2
    ground = np.array([not w[8] for w in roads])[edges[:, 2]]
    edges = edges[ground]
    return sh.linestrings(vertices[edges[:, :2]]), half[edges[:, 2]]


def whole(shape):
    """The same polygon in pieces without holes. Rows only have one ring."""
    parts = [g for g in sh.get_parts(shape) if g.geom_type == "Polygon"]
    for g in parts:
        if not g.interiors:
            yield g
            continue
        x = g.interiors[0].centroid.x
        _, z0, _, z1 = g.bounds
        yield from whole(g.difference(sh.box(x - 1, z0 - 1, x + 1, z1 + 1)))


def clear(shapes, lines, room):
    """Buildings of the map that stand on a carriageway, and what is left.

    Where a street goes right through a block, the map drew several houses as
    one and the cadastre has them apart. It gives them back in their place.
    """
    i, j = sh.STRtree(shapes).query(lines, predicate="dwithin", distance=room - 7)
    touched = defaultdict(list)
    for line, part in zip(i, j):
        touched[part].append(line)
    res = {}
    for part, near in touched.items():
        shape = shapes[part]
        if shape.intersects(measured) or not shape.area:
            continue
        way = sh.union_all(sh.buffer(lines[near], room[near] - 4, quad_segs=4))
        # A corner that only touches the kerb stays as it was.
        if shape.intersection(sh.buffer(way, -6)).area < 60:
            continue
        rest = shape.difference(way)
        through = sh.length(sh.intersection(lines[near], shape)).sum()
        res[part] = (
            [g for g in whole(rest) if g.area > 900],
            through > 50 or rest.area < 0.5 * shape.area,
        )
    return res


def main():
    fetch()
    with ProcessPoolExecutor(4) as pool:
        found = list(pool.map(parts, sources))
    polys = np.concatenate([sh.from_wkb(p) for p, _ in found])
    storeys = np.concatenate([n for _, n in found])
    city = np.repeat([c == "35017" for c in sources], [len(p) for p, _ in found])
    counts = Counter(parts=len(polys))
    mapped = []
    for f in sorted(Path("public/world/tiles").glob("*.bin")):
        mapped += [p for p in json.loads(gzip.decompress(f.read_bytes())) if len(p) > 6]
    shapes = sh.make_valid(
        np.array([sh.Polygon(np.reshape(p[1:], (-1, 2))) for p in mapped])
    )
    lines, half = streets()
    room = half + 7
    cut = clear(shapes, lines, room)
    tree = sh.STRtree(shapes)
    a, b = tree.query(polys, predicate="intersects")
    shared = sh.area(sh.intersection(polys[a], shapes[b]))
    # Blocks that the cadastre can replace, house by house.
    fill = np.zeros(len(shapes))
    np.add.at(fill, b, shared)
    gone = np.zeros(len(shapes), bool)
    for part, (_, through) in cut.items():
        gone[part] = through and fill[part] > 0.35 * shapes[part].area
    counts["cut"], counts["replaced"] = len(cut), int(gone.sum())
    # Storeys that cover most of each mapped building without a height.
    votes = defaultdict(Counter)
    for i, j, m in zip(a, b, shared):
        if not mapped[j][0]:
            votes[j][int(storeys[i])] += m
    heights = {}
    for j, c in votes.items():
        if sum(c.values()) >= shapes[j].area * 0.4:
            heights[j] = c.most_common(1)[0][0]
    counts["heights"] = len(heights)
    # The two sources differ by a few decimetres. A sliver is not the same house.
    covered, freed = np.zeros(len(polys)), np.zeros(len(polys))
    np.add.at(covered, a, np.where(gone[b], 0, shared))
    np.add.at(freed, a, np.where(gone[b], shared, 0))
    # The older layer already has the houses that touch nothing on the map.
    freed = freed > 0.3 * sh.area(polys)
    x, y = sh.get_x(sh.centroid(polys)), sh.get_y(sh.centroid(polys))
    inside = (x >= box[0]) & (x < box[2]) & (y >= box[1]) & (y < box[3])
    new = (covered < 0.3 * sh.area(polys)) & (sh.area(polys) > 2000)
    new &= ~city | freed
    counts["mapped"] = int((~new & ~city).sum())
    polys, storeys, inside = polys[new], storeys[new], inside[new]
    # Keep the carriageway and a hand of air free. Most of these overlaps are
    # a few decimetres. A building in the middle of a street is left out.
    i, j = sh.STRtree(polys).query(lines, predicate="dwithin", distance=room)
    touched = defaultdict(list)
    for line, part in zip(i, j):
        touched[part].append(line)
    keep = np.ones(len(polys), bool)
    for part, near in touched.items():
        way = sh.union_all(sh.buffer(lines[near], room[near], quad_segs=4))
        rest = sh.difference(polys[part], way)
        if rest.geom_type != "Polygon" or rest.area < 0.72 * polys[part].area:
            keep[part] = False
            continue
        polys[part] = rest
        counts["trimmed"] += 1
    counts["onStreets"] = int((~keep).sum())
    tiles = defaultdict(
        lambda: {"additions": defaultdict(list), "heights": {}, "cut": {}}
    )
    tile = lambda x, y: f"{int(x // 10000)}_{int(y // 10000)}"  # noqa: E731
    for shape, n in zip(sh.simplify(polys[keep], 3), storeys[keep]):
        ring = np.asarray(shape.exterior.coords).round().astype(int)[:-1]
        if not 3 <= len(ring) <= 80 or ring.min() < 0:
            continue
        key = str((ring[0][0] // 1600) * 512 + ring[0][1] // 1600)
        tiles[tile(*ring[0])]["additions"][key].append(
            [int(n) * 31, *ring.flatten().tolist()]
        )
        counts["additions"] += 1
    for j, n in heights.items():
        p = mapped[j]
        inside = box[0] <= p[1] < box[2] and box[1] <= p[2] < box[3]
        if not inside:
            tiles[tile(p[1], p[2])]["heights"][",".join(map(str, p[1:5]))] = n
    # What replaces each building of the map that stood on a street.
    for j, (rest, _) in cut.items():
        p, rows = mapped[j], []
        for g in [] if gone[j] else rest:
            ring = np.asarray(sh.simplify(g, 2).exterior.coords).round().astype(int)
            if len(ring) > 3:
                rows.append(
                    [p[0] or heights.get(j, 0) * 31, *ring[:-1].flatten().tolist()]
                )
        tiles[tile(p[1], p[2])]["cut"][",".join(map(str, p[1:5]))] = rows
    files = {}
    old = (
        json.loads((out / "manifest.json").read_text()) if "--check" in sys.argv else 0
    )
    out.mkdir(parents=True, exist_ok=True)
    for key in sorted(tiles):
        data = json.dumps(tiles[key], separators=(",", ":"), sort_keys=True).encode()
        payload = gzip.compress(data, 9, mtime=0)
        files[key + ".bin"] = hashlib.sha256(payload).hexdigest()
        if not old:
            (out / (key + ".bin")).write_bytes(payload)
    meta = dict(source="Catastro INSPIRE", counts=dict(counts), files=files)
    if old:
        assert old["counts"] == meta["counts"] and old["files"].keys() == files.keys()
    else:
        for f in out.glob("*.bin"):
            if f.name not in files:
                f.unlink()
        (out / "manifest.json").write_text(json.dumps(meta, separators=(",", ":")))
    print(dict(counts), len(files), "piezas")


if __name__ == "__main__":
    main()
