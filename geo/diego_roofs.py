"""Cross-check roof tones along Diego and the triangle beside Virgen del Pilar.
The rendered outline is kept as-is, in decimetres in the local EPSG:4083 grid.
"""

import gzip
import json
from pathlib import Path
import sys

import numpy as np
import osmium as osm
from pyproj import Transformer
import shapely as sh
from central_walk import Survey
from parque import source

WAY = 1482038866


def triangle():
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter([WAY]))
    ):
        if not o.is_way():
            continue
        assert o.tags["building"] == "ruins"
        pts = [tr(n.lon, n.lat) for n in o.nodes]
        assert len(pts) == 15 and pts[0] == pts[-1]
        return [0] + [
            v
            for x, y in pts[:-1]
            for v in (round((x - 410000) * 10), round((3120000 - y) * 10))
        ]
    raise ValueError(WAY)


def blocks():
    city = json.loads(gzip.decompress(Path("public/palmas/city.bin").read_bytes()))

    def rows():
        for k, b in sorted(city["additions"].items()):
            for r in b:
                yield "cat", r
        for f in sorted(Path("public/world/tiles").glob("*.bin")):
            for r in json.loads(gzip.decompress(f.read_bytes())):
                if len(r) >= 7:
                    yield "osm", r

    special = triangle()
    for origin, r in rows():
        if not (459000 < r[1] < 466000 and 99000 < r[2] < 109000):
            continue
        p = sh.Polygon(np.asarray(r[1:]).reshape(-1, 2) / 10)
        if r == special:
            assert origin == "osm" and city["heights"][",".join(map(str, r[1:5]))] == 1
            yield "triangle", r, p
        elif (
            r[0] >= 93
            and p.is_valid
            and p.area > 50
            and p.intersects(sh.box(46190, 10060, 46450, 10555))
        ):
            yield origin, r, p


def sample(p, images):
    # Exclude shadows near the wall, the parapet and the nearest metre of
    # adjoining buildings. Compare at the exact same pixels in all flights.
    x, z, X, Z = p.bounds
    v, u = np.mgrid[z:Z:0.4, x:X:0.4]
    inner = sh.contains_xy(p.buffer(-1.35), u, v)
    pix = ((u + 1j * v - images[0].corner) / 0.1)[inner]
    if len(pix) < 60:
        return
    h, w = images[0].rgb.shape[1:]
    inside = (pix.real >= 0) & (pix.real < w) & (pix.imag >= 0) & (pix.imag < h)
    if inside.mean() < 0.80:
        return
    coords = pix[inside]
    rgb = []
    for im in images:
        assert im.corner == images[0].corner and im.rgb.shape[1:] == (h, w)
        channels = im.rgb[:, coords.imag.astype(int), coords.real.astype(int)]
        rgb.append(np.median(channels, axis=1).round().astype(int).tolist())
    # Avoid copying deep occlusion into the albedo of an entire roof.
    if min(map(np.mean, rgb)) < 54:
        return
    return dict(count=len(coords), rgb=rgb)


def outline(r, images):
    points = np.array(r[1:]).reshape(-1, 2) / 10
    p = points[:, 0] + 1j * points[:, 1]
    result = []
    for i, j in [(0, 1), (1, 9), (9, 0)]:
        length = abs(p[j] - p[i])
        step = (p[j] - p[i]) / length
        u = np.arange(1, length - 1, 0.25)
        q = np.arange(-1.2, 1.21, 0.025)
        # Compare median profiles across each complete side, including
        # discontinuities at the three small projections of the building.
        bands = []
        for img in images:
            m = np.median(img.grid(u, q, p[i], step).mean(0), axis=0)
            k = m.argmax()
            threshold = (m[k] + m[-1]) / 2
            left = right = k
            while left > 0 and m[left - 1] >= threshold:
                left -= 1
            while right < len(m) - 1 and m[right + 1] >= threshold:
                right += 1
            assert m[k] > m[-1] + 45 and left < right
            # The west face in 2018 blends with the light band. An open
            # half-height interval does not measure a coping width.
            if left == 0 or right == len(m) - 1:
                bands.append(None)
                continue
            bands.append(
                [
                    round(float((q[left] + q[right]) / 2), 3),
                    round((right - left + 1) * 0.025, 3),
                ]
            )
        assert bands[0] and sum(bool(b) for b in bands) >= 2
        result.append(dict(edge=[i, j], length=round(float(length), 3), bands=bands))
    return result


def survey():
    data = list(blocks())
    seen = set()
    out = []
    for zone in ("palmas", "giro", "norte"):
        images = [Survey("diego-" + zone + k + ".jpg", 0.1) for k in ("", "21", "18")]
        for src, r, p in data:
            if tuple(r) in seen:
                continue
            result = sample(p, images)
            if result is None:
                continue
            if src == "triangle":
                rim = outline(r, images)
            seen.add(tuple(r))
            out.append(dict(src=src, zone=zone, key=r, **result))
    assert sum(o["src"] == "triangle" for o in out) == 1
    assert len(out) >= 20
    return dict(way=WAY, rim=rim, roofs=out)


if __name__ == "__main__":
    path = Path("core/diego-roofs.json")
    data = survey()
    print(len(data["roofs"]), sum(r["count"] for r in data["roofs"]), data["rim"])
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == data
    else:
        path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
