"""Empaqueta el extracto OSM. Sin llamadas de red, sin credenciales."""

from pathlib import Path
from collections import Counter, defaultdict
import hashlib
import gzip
import json
import math
import re
import sys
import struct
import osmium as osm
import numpy as np
from pyproj import Transformer
import shapely as sh
import rasterio as rio
from rasterio.features import rasterize
from rasterio.warp import reproject, Resampling
from scipy.ndimage import gaussian_filter, distance_transform_edt
from affine import Affine

src = Path(".cache")
out = Path(sys.argv[1] if len(sys.argv) > 1 else "public/world")
(out / "tiles").mkdir(exist_ok=True, parents=True)
pbf = str(src / "canarias.pbf")
stamp = osm.io.Reader(pbf).header().get("osmosis_replication_timestamp")
files = {}


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(key, data):
    if not isinstance(data, bytes):
        data = json.dumps(
            data, ensure_ascii=False, separators=(",", ":"), sort_keys=True
        ).encode()
    if key.endswith(".gz"):
        data = gzip.compress(data, 6, mtime=0)
    files[key] = hashlib.sha256(data).hexdigest()
    f = out / key
    if not f.exists() or sha(f) != files[key]:
        f.write_bytes(data)


to = Transformer.from_crs(4326, 4083, always_xy=True).transform


def inside(p):
    return p.valid() and -15.855 < p.lon < -15.34 and 27.715 < p.lat < 28.19


def xy(p):
    x, y = to(p.lon, p.lat)
    return round((x - 410000) * 10), round((3120000 - y) * 10)


def number(v, default=0):
    m = re.match(r"^(\d+([.,]\d+)?)\s*m?$", v or "")
    return float(m[1].replace(",", ".")) if m else default


factory = osm.geom.GeoJSONFactory()
towns = {}
for a in (
    osm.FileProcessor(pbf)
    .with_locations()
    .with_areas()
    .with_filter(osm.filter.EntityFilter(osm.osm.AREA))
    .with_filter(osm.filter.TagFilter(("admin_level", "8")))
):
    try:
        g = sh.from_geojson(factory.create_multipolygon(a))
        if not inside(osm.osm.Location(*g.representative_point().coords[0])):
            continue
        towns[a.tags["name"]] = sh.transform(
            g,
            lambda X, Y: np.array(
                [np.array(to(X, Y)[0]) - 410000, 3120000 - np.array(to(X, Y)[1])]
            ),
            interleaved=False,
        )
    except (RuntimeError, ValueError, KeyError) as err:
        print(err)
print("Municipios", len(towns), sorted(towns), flush=True)
names = sorted(towns)
townIndex = sh.STRtree([towns[k] for k in names])
assert len(names) == 21
types = "motorway trunk primary secondary tertiary unclassified residential living_street service motorway_link trunk_link primary_link secondary_link tertiary_link road track".split()
roads = []
points = {}
coords = []
ways = set()
controls = {}
places = []
tiles = defaultdict(list)
coast = []
restrictions = []
counts = Counter()


def index(n):
    if n.ref not in points:
        points[n.ref] = len(coords)
        coords.append(xy(n.location))
    return points[n.ref]


def control(n):
    t = n.tags
    if (
        t.get("highway") in ("stop", "give_way", "traffic_signals", "crossing")
        or "traffic_sign" in t
    ):
        controls[n.id] = [
            n.id,
            t.get("highway", "sign"),
            t.get("traffic_sign", ""),
            t.get("direction", t.get("traffic_signals:direction", "")),
            n.timestamp.date().isoformat(),
            t.get("crossing", ""),
        ]
    if (
        t.get("place")
        in ("city", "town", "village", "suburb", "hamlet", "neighbourhood", "locality")
        or t.get("tourism") == "attraction"
        or t.get("natural") == "peak"
        or t.get("amenity") in ("hospital", "university")
        or t.get("man_made") == "lighthouse"
    ) and "name" in t:
        places.append([t["name"], *xy(n.location), t.get("place", "poi")])


def way(w):
    t = w.tags
    hw = t.get("highway")
    ns = w.nodes
    if len(ns) < 2 or not inside(ns[0].location):
        return
    if t.get("natural") == "coastline":
        coast.append(sh.LineString([xy(n.location) for n in ns]))
    if (
        t.get("leisure") == "stadium"
        or t.get("aeroway") == "aerodrome"
        or t.get("amenity") in ("hospital", "theatre")
        or t.get("shop") == "mall"
    ):
        if "name" in t:
            places.append([t["name"], *xy(ns[0].location), "poi"])
    if "building" in t and w.is_closed() and len(ns) > 3:
        pts = [xy(n.location) for n in list(ns)[:-1]]
        x, z = pts[0]
        h = number(t.get("height")) or 3.1 * number(t.get("building:levels"))
        tiles[f"{x // 10000}_{z // 10000}"].append(
            [round(min(h, 180) * 10), *[v for p in pts for v in p]]
        )
        counts["buildings"] += 1
        counts["knownHeight"] += int(h > 0)
    if hw not in types or t.get("area") == "yes":
        return
    access = next(
        (t[k] for k in ("motorcar", "motor_vehicle", "vehicle", "access") if k in t), ""
    )
    if (
        access not in ("", "yes", "permissive", "designated", "destination", "public")
        or t.get("service") in ("driveway", "emergency_access", "drive-through")
        or (
            hw == "track"
            and access not in ("yes", "designated", "public", "permissive")
        )
    ):
        return
    ids = [index(n) for n in ns]
    circle = t.get("junction") == "roundabout"
    direction = t.get(
        "oneway:motorcar",
        t.get("oneway", "yes" if circle or hw == "motorway" else "no"),
    )
    if direction == "-1":
        ids.reverse()
    if direction not in ("yes", "1", "true", "-1", "no", "false", "0"):
        return
    single = direction in ("yes", "1", "true", "-1")
    structure = (
        1
        if t.get("bridge", "no") != "no"
        else -1
        if t.get("tunnel", "no") != "no"
        else 0
    )
    lanes = int(number(t.get("lanes")))
    speed = int(number(t.get("maxspeed")))
    width = round(number(t.get("width")) * 10)
    detail = {
        k: v
        for k, v in t
        if k
        in (
            "surface",
            "lanes:forward",
            "lanes:backward",
            "turn:lanes",
            "turn:lanes:forward",
            "turn:lanes:backward",
            "maxspeed:forward",
            "maxspeed:backward",
            "layer",
            "sidewalk",
            "access:conditional",
            "motor_vehicle:conditional",
            "oneway:conditional",
            "bus:lanes",
            "lit",
            "lanes:bus",
        )
    }
    roads.append(
        [
            w.id,
            t.get("name", ""),
            t.get("ref", ""),
            types.index(hw),
            int(single),
            lanes,
            width,
            speed,
            structure,
            int(circle),
            ids,
            detail,
            access,
            w.timestamp.date().isoformat(),
        ]
    )
    ways.add(w.id)


def restriction(r):
    if r.tags.get("type") != "restriction":
        return
    members = {m.role: m.ref for m in r.members}
    if members.get("from") in ways:
        if (
            len(r.members) != 3
            or members.get("via") not in points
            or "to" not in members
            or r.tags.get("restriction:conditional")
        ):
            counts["unsupportedTurns"] += 1
            return
        restrictions.append(
            [
                members["from"],
                points[members["via"]],
                members["to"],
                r.tags.get("restriction", ""),
            ]
        )


for o in osm.FileProcessor(pbf).with_locations():
    if o.is_node():
        if len(o.tags) and inside(o.location):
            control(o)
    elif o.is_way():
        way(o)
    elif o.is_relation():
        restriction(o)
print("Vías", len(roads), len(coords), counts, flush=True)
lengths = defaultdict(Counter)
coords = np.array(coords, dtype="<i4")
seg = struct.Struct("<III")
edges = bytearray()
deg = Counter()
for i, r in enumerate(roads):
    ids = r[10]
    p = coords[ids]
    center = p[len(p) // 2] / 10
    town = int(townIndex.nearest(sh.Point(*center)))
    stats = lengths[names[town]]
    for j in range(len(ids) - 1):
        a, b = ids[j : j + 2]
        d = math.dist(p[j], p[j + 1]) / 10
        if d < 0.1:
            counts["degenerate"] += 1
            continue
        edges.extend(seg.pack(a, b, i))
        deg[a] += 1
        deg[b] += 1
        stats["m"] += d
        for key, k in [
            ("lanes", 5),
            ("width", 6),
            ("limit", 7),
            ("structures", 8),
            ("roundabouts", 9),
        ]:
            if r[k]:
                stats[key] += d
    r[10] = town
    r.insert(11, len(edges) // 12)
    if "Hoya del Enamorado" in r[1]:
        print(r[:12], p[0], p[-1])
for k in lengths:
    for c in lengths[k]:
        lengths[k][c] = round(lengths[k][c])
for name, g in towns.items():
    if not any(n == name for n, *_ in places):
        pt = g.representative_point()
        places.append([name, round(pt.x * 10), round(pt.y * 10), "municipio"])
controls = [[points[k], *v] for k, v in controls.items() if k in points]
counts.update(Counter(c[2] for c in controls))
counts.update(
    junctions=sum(1 for v in deg.values() if v > 2),
    ends=sum(1 for v in deg.values() if v == 1),
    ways=len(roads),
    edges=len(edges) // 12,
    turns=len(restrictions),
)
print(counts, flush=True)
write("positions.gz", coords.tobytes())
write("edges.gz", bytes(edges))
write(
    "network.gz",
    dict(roads=roads, turns=restrictions, controls=controls, places=places),
)
for key, tile in tiles.items():
    write(f"tiles/{key}.gz", tile)

# Reproyección de dos geoceldas. La capa de altura permanece separada de OSM.
size = 2241
aff = Affine(25, 0, 410000 - 12.5, 0, -25, 3120000 + 12.5)
dem = np.zeros((size, size), dtype="float32")
for lat in [27, 28]:
    with rio.open(src / f"{lat}.tif") as ds:
        reproject(
            rio.band(ds, 1),
            dem,
            dst_crs="EPSG:4083",
            dst_transform=aff,
            resampling=Resampling.bilinear,
            init_dest_nodata=False,
        )
print("Altura máxima", dem.max())
assert 1900 < dem.max() < 2100
write(
    "height.gz",
    np.round(np.maximum(0, gaussian_filter(dem, 1.05)) * 10).astype("<u2").tobytes(),
)
# Sombreado cartográfico multidireccional del DSM con máscara de costa OSM.
land = max(sh.get_parts(sh.polygonize(coast)), key=lambda g: g.area)
print("Isla km²", land.area / 1e8)
assert 1500 < land.area / 1e8 < 1600
mask = rasterize(
    [land], out_shape=dem.shape, transform=Affine(250, 0, -125, 0, 250, -125)
).astype(bool)
dz, dx = np.gradient(dem / 25)
light = np.clip((0.7 * dx + dz + 0.5) / np.sqrt(1 + dx**2 + dz**2), -0.55, 1.15)
dist = distance_transform_edt(~mask)
rings = 2.2 * np.cos(2 * np.pi * dist / 15) ** 18 * np.exp(-dist / 170)
glow = 27 * np.exp(-dist / 17) + 14 * np.exp(-dist / 96)
rgb = []
for i, (base, relief, sea) in enumerate([(39, 47, 10), (63, 47, 26), (62, 36, 39)]):
    c = base + relief * (light - 0.35) + (dem / 2000) * (32 - i * 9)
    water = sea + glow * [0.22, 0.85, 1][i] + rings * 2
    rgb.append(np.clip(np.where(mask, c, water), 0, 255).astype("uint8"))
with rio.open(
    src / "relief.png",
    "w",
    driver="PNG",
    count=3,
    dtype="uint8",
    width=size,
    height=size,
    transform=aff,
    crs="EPSG:4083",
) as ds:
    ds.write(np.stack(rgb))
write("relief.png", (src / "relief.png").read_bytes())
meta = dict(
    schema=1,
    stamp=stamp,
    municipalities=lengths,
    stats=counts,
    types=types,
    inputs={k: sha(src / k) for k in ("canarias.pbf", "27.tif", "28.tif")},
    files=files,
)
write("manifest.json", meta)
print("Total", round(sum(v["m"] for v in lengths.values()) / 1000), "km")
