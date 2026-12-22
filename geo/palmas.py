"""Generate versioned local layers independently of the island network IDs."""

from collections import Counter, defaultdict
from pathlib import Path
import gzip, hashlib, json, sys
import requests
from city import enrich
import osmium as osm
import numpy as np
from pyproj import Transformer
import rasterio as rio
from scipy.ndimage import gaussian_filter

cache = Path(".cache")
out = Path("public/palmas")
out.mkdir(parents=True, exist_ok=True)
files = {}
counts = Counter()
src = json.loads(Path("geo/palmas.json").read_text())
for name, (url, digest) in src.items():
    path = cache / name
    if "--fetch" in sys.argv and not path.exists():
        r = requests.get(url, timeout=180)
        r.raise_for_status()
        if hashlib.sha256(r.content).hexdigest() != digest:
            raise ValueError(
                f"{name} ha cambiado. Revisar fecha y licencia antes de actualizar."
            )
        path.write_bytes(r.content)
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest, name
assert (
    hashlib.sha256((cache / "canarias.pbf").read_bytes()).hexdigest()
    == json.loads(Path("geo/sources.json").read_text())["canarias.pbf"][1]
)


def write(name, data):
    if not isinstance(data, bytes):
        data = json.dumps(
            data, ensure_ascii=False, separators=(",", ":"), sort_keys=True
        ).encode()
    payload = gzip.compress(data, 6, mtime=0) if name.endswith(".bin") else data
    (out / name).write_bytes(payload)
    files[name] = hashlib.sha256(payload).hexdigest()


def dem():
    # WCS supplies integer metres. Smooth quantisation before bilinear sampling.
    mosaic = np.zeros((4000, 3200), dtype=np.float32)
    for name in ["mdt5", "norte", "este", "noreste"]:
        with rio.open(cache / (name + ".tif")) as t:
            assert t.crs.to_epsg() == 4083 and t.res == (5, 5)
            x = int((t.bounds.left - 448000) / 5)
            y = int((3122000 - t.bounds.top) / 5)
            mosaic[y : y + t.height, x : x + t.width] = t.read(1)
    mosaic[mosaic == -32768] = 0
    assert mosaic.min() >= 0 and 160 <= mosaic[2670, 1564] <= 180
    values = np.rint(gaussian_filter(mosaic[400:], 1.32) * 20).astype("<i2")
    # Horizontal differences make the sea and shallow slopes cheap to transfer.
    write(
        "mdt.bin",
        np.diff(
            values, axis=1, prepend=np.zeros((len(values), 1), dtype="<i2")
        ).tobytes(),
    )


dem()
write("palmas.jpg", (cache / "palmas.jpg").read_bytes())
project = Transformer.from_crs(4326, 4083, always_xy=True).transform


def xy(n):
    x, y = project(n.lon, n.lat)
    return (round((x - 410000) * 10), round((3120000 - y) * 10))


def local(n):
    return n.location.valid() and -15.535 < n.lon < -15.385 and 28.0 < n.lat < 28.195


sectors = defaultdict(list)


def emit(kind, i, p):
    x, z = p[0]
    if not (380000 <= x < 540000 and 0 <= z < 180000):
        return
    counts[kind] += 1
    sectors[str((x // 1600) * 512 + z // 1600)].append(
        [kind, i, *[v for pair in p for v in pair]]
    )


points = {
    "natural": {"tree"},
    "highway": {"street_lamp", "bus_stop"},
    "amenity": {
        "bench",
        "waste_disposal",
        "recycling",
        "waste_basket",
        "bicycle_parking",
    },
    "barrier": {"bollard"},
}
ways = {
    "leisure": {"garden", "playground", "pitch", "swimming_pool"},
    "natural": {"water"},
    "highway": {"footway", "steps", "pedestrian", "cycleway", "path"},
    "amenity": {"parking"},
    "barrier": {"fence", "hedge", "wall", "retaining_wall", "handrail"},
    "landuse": {"grass"},
}


def pick(tags, d):
    for k, options in d.items():
        value = tags.get(k)
        if value in options:
            return value


for obj in osm.FileProcessor(
    cache / "canarias.pbf", osm.osm.NODE | osm.osm.WAY
).with_locations():
    if obj.is_node():
        if obj.tags and local(obj):
            k = pick(obj.tags, points)
            if k:
                if k == "tree" and ("phoenix" in str(obj.tags).lower()):
                    k = "palm"
                emit(k, obj.id, [xy(obj)])
    elif len(obj.nodes) >= 2 and local(obj.nodes[0]) and "building" not in obj.tags:
        k = pick(obj.tags, ways)
        if (
            not k
            or obj.tags.get("tunnel") == "yes"
            or obj.tags.get("parking") in {"underground", "multi-storey"}
        ):
            continue
        if k == "pitch" and obj.tags.get("sport") == "soccer":
            k = "football"
        if k == "pedestrian" and obj.tags.get("area") == "yes":
            k = "square"
        p = [xy(n) for n in obj.nodes]
        if k in (
            "garden",
            "playground",
            "pitch",
            "football",
            "swimming_pool",
            "water",
            "parking",
            "grass",
            "square",
        ):
            if p[0] == p[-1] and len(p) > 3:
                emit(k, obj.id, p[:-1])
        else:
            for a, b in zip(p, p[1:]):
                if a != b:
                    emit(k, obj.id, [a, b])
write("detail.bin", sectors)
write("city.bin", enrich(cache, counts))
print(counts)
(out / "manifest.json").write_text(
    json.dumps(
        {"version": "lp-1", "files": files, "counts": counts}, sort_keys=True, indent=2
    )
    + "\n"
)
