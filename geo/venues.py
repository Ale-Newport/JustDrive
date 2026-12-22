"""Rejoin sport structures in map-261220 with their OSM IDs, without changing map IDs."""

import gzip
import hashlib
import json
from pathlib import Path

import osmium as osm
from pyproj import Transformer

source = Path(".cache/canarias.pbf")
pin = json.loads(Path("geo/sources.json").read_text())[source.name][1]
if hashlib.sha256(source.read_bytes()).hexdigest() != pin:
    raise ValueError("Revisar el extracto de referencia")
project = Transformer.from_crs(4326, 4083, always_xy=True).transform
tile = Path("public/world/tiles/45_11.bin")
rows = {tuple(row[1:]) for row in json.loads(gzip.decompress(tile.read_bytes()))}
index = {}
for obj in (
    osm.FileProcessor(source, osm.osm.WAY | osm.osm.NODE)
    .with_locations()
    .with_filter(osm.filter.TagFilter(("building", "stadium"), ("building", "roof")))
):
    if not obj.is_way() or not obj.is_closed():
        continue
    n = obj.nodes[0]
    if not n.location.valid() or not (
        -15.46 < n.lon < -15.452 and 28.09 < n.lat < 28.11
    ):
        continue
    x, y = project(n.lon, n.lat)
    if not (455000 < x < 455265 and 3108200 < y < 3108800):
        continue
    if obj.tags["building"] == "roof" and obj.id != 838660717:
        continue
    coords = []
    for node in list(obj.nodes)[:-1]:
        x, y = project(node.lon, node.lat)
        coords.extend([round((x - 410000) * 10), round((3120000 - y) * 10)])
    if tuple(coords) not in rows:
        raise ValueError(f"Vía ausente del sector 45_11: {obj.id}")
    index[",".join(map(str, coords))] = obj.id
if not {289163235, 838329801, 838660717}.issubset(index.values()):
    raise ValueError("Revisar estadio, tribuna y pabellón en este extracto")
print(len(index), "componentes")
Path("apps/web/venues.json").write_text(
    json.dumps(index, indent=2, sort_keys=True) + "\n"
)
