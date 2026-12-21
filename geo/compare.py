"""Prueba previa: precisión y coste de representación en GC."""

import math
import gzip
import json
import struct
import time
from pyproj import Transformer, Geod

a = Transformer.from_crs(4326, 4083, always_xy=True)
g = Geod(ellps="WGS84")
p = (-15.44, 28.13)
q = (-15.60, 27.74)
d = g.inv(*p, *q)[2]
for name, tr in [
    ("UTM", a.transform),
    ("Mercator", Transformer.from_crs(4326, 3857, always_xy=True).transform),
    ("local", lambda x, y: (x * 111320 * math.cos(math.radians(28)), y * 111320)),
]:
    print(name, round(math.dist(tr(*p), tr(*q)) - d, 2), "m de error en", round(d), "m")
pts = [
    a.transform(p[0] + (q[0] - p[0]) * i / 5000, p[1] + (q[1] - p[1]) * i / 5000)
    for i in range(5001)
]
for rep in [
    json.dumps(pts).encode(),
    json.dumps([(round(x * 10), round(y * 10)) for x, y in pts]).encode(),
    b"".join(struct.pack("<ii", round(x * 10), round(y * 10)) for x, y in pts),
]:
    t = time.perf_counter()
    print(
        len(rep),
        len(gzip.compress(rep, 6)),
        round(1000 * (time.perf_counter() - t), 2),
        "ms",
    )
