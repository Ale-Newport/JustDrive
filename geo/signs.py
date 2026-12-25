"""Signs of the open road that OpenStreetMap knows: destinations of the exits,
kilometre posts, speed cameras and guard rails.

Only names, numbers and positions. Usage: python geo/signs.py [--check]
"""

import gzip
import json
import sys
from pathlib import Path

import osmium
from pyproj import Transformer

out = Path("core/signs.json")
box = (-15.9, 27.7, -15.3, 28.25)
project = Transformer.from_crs(4326, 4083, always_xy=True).transform


def inside(p):
    return p.valid() and box[0] < p.lon < box[2] and box[1] < p.lat < box[3]


def place(p):
    x, y = project(p.lon, p.lat)
    return [round((x - 410000) * 10), round((3120000 - y) * 10)]


def names(value):
    return [v.strip() for v in (value or "").split(";") if v.strip()][:3]


class Signs(osmium.SimpleHandler):
    def __init__(self, ways):
        super().__init__()
        self.ways = ways
        self.exits, self.numbers = {}, []
        self.posts, self.cameras, self.rails = [], [], []

    def node(self, n):
        if not n.tags or not inside(n.location):
            return
        kind = n.tags.get("highway")
        if kind == "motorway_junction" and n.tags.get("ref"):
            self.numbers.append([*place(n.location), n.tags["ref"]])
        elif kind == "milestone":
            at = n.tags.get("distance") or n.tags.get("railway:position")
            try:
                km = float(at.replace(",", ".").split()[0])
            except (AttributeError, ValueError, IndexError):
                return
            self.posts.append([*place(n.location), km])
        elif kind == "speed_camera":
            self.cameras.append(place(n.location))

    def way(self, w):
        if not w.nodes or not inside(w.nodes[0].location):
            return
        t = w.tags
        if t.get("barrier") == "guard_rail":
            line = [place(n.location) for n in w.nodes if n.location.valid()]
            self.rails.append([v for p in line for v in p])
        if w.id not in self.ways:
            return
        signs = []
        for way in ("", ":forward", ":backward"):
            to = names(t.get("destination" + way))
            refs = names(t.get("destination:ref" + way))
            if to or refs:
                signs.append([-1 if way == ":backward" else 1, to, refs])
        if signs:
            number = t.get("junction:ref", "")
            self.exits[str(w.id)] = [number, signs]


roads = json.loads(gzip.decompress(Path("public/world/network.bin").read_bytes()))
found = Signs({r[0] for r in roads["roads"]})
found.apply_file(".cache/canarias.pbf", locations=True)
data = {
    "exits": dict(sorted(found.exits.items(), key=lambda e: int(e[0]))),
    "numbers": sorted(found.numbers),
    "posts": sorted(found.posts),
    "cameras": sorted(found.cameras),
    "rails": sorted(found.rails),
}
text = json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
if "--check" in sys.argv:
    if json.loads(out.read_text()) != json.loads(text):
        sys.exit("core/signs.json no corresponde al mapa.")
else:
    out.write_text(text)
print({k: len(v) for k, v in data.items()}, len(text))
