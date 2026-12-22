"""Reconstruct the mall frontages and eight zebra crossings on Pintor Felo Monzón."""

from pathlib import Path
import gzip
import json
import osmium as osm
import numpy as np
from pyproj import Transformer
import shapely as sh
from scipy.ndimage import map_coordinates
from alferez import measure
from city import buildings
from parque import source
from patios import read

origin = (44940, 11720)
sites = [31508308, 31508327]
parts = [1213924039, 1213924040]
roofs = [836830519, 1456731784]
# Pairs in order of travel, alternating carriageways.
roads = [
    (31545092, 4278024201, 2536323717),
    (31545102, 2536323723, 4278024200),
    (1332411819, 352988331, 4275734738),
    (197021776, 4275734737, 1942791751),
]


def geometry():
    project = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes = {}
    rings = {}
    ids = sites + parts + roofs + [x for r in roads for x in r]
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids))
    ):
        if not o.is_way() or o.id not in sites + parts + roofs + [r[0] for r in roads]:
            continue
        points = []
        for n in o.nodes:
            x, y = project(n.lon, n.lat)
            p = [round(x - 410000, 1), round(3120000 - y, 1)]
            nodes[n.ref] = p
            points.append(p)
        if o.id in sites + parts + roofs:
            assert o.is_closed()
            rings[o.id] = dict(
                id=o.id, outline=points[:-1], height=int(o.tags.get("height", "0"))
            )
        else:
            assert o.tags.get("lanes") == "2" and o.tags.get("oneway") == "yes"
            refs = [n.ref for n in o.nodes]
            _, a, b = next(r for r in roads if r[0] == o.id)
            assert refs.index(a) < refs.index(b)
    for i, key in enumerate(sites + roofs):
        shape = rings[key]
        rows = json.loads(
            gzip.decompress(
                Path(
                    "public/world/tiles/45_" + str(11 + min(i, 1)) + ".bin"
                ).read_bytes()
            )
        )
        assert [
            shape["height"] * 10,
            *np.rint(np.array(shape["outline"]).ravel() * 10).tolist(),
        ] in rows
    return rings, nodes


def footprints(rings):
    transform = Transformer.from_crs(32628, 4083, always_xy=True).transform
    mask = sh.Polygon(rings[sites[0]]["outline"])
    polys = {k: [] for k in range(2, 5)}
    for pts, n in buildings(source("palmas.json", "35017.zip")):
        if n < 2 or abs(pts[0, 0] - 455224) > 144 or abs(pts[0, 1] - 3108096) > 147:
            continue
        x, y = transform(*pts.T)
        geom = sh.Polygon(np.column_stack((x - 410000, 3120000 - y)))
        if not geom.is_valid or geom.intersection(mask).area < 12:
            continue
        for level in range(2, n + 1):
            polys[level].append(geom)
    # Nested tiers. Close narrow gaps, then clip to the exact OSM perimeter.
    result = []
    for level, items in polys.items():
        union = (
            sh.union_all(items)
            .buffer(0.4, join_style="mitre")
            .buffer(-0.4, join_style="mitre")
        )
        mask = mask.intersection(union).simplify(0.35)
        for part in sh.get_parts(mask):
            if part.area < 15:
                continue
            outline = np.array(part.exterior.coords)[:-1].round(1)
            assert sh.Polygon(outline).is_valid
            result.append(dict(level=level, outline=outline.tolist()))
        print("Planta", level, len(items), round(mask.area, 2))
    return result


def domes(img):
    # Fit centres to the bright outer ring, avoiding the asymmetric glint.
    a = np.linspace(0, 2 * np.pi, 100, endpoint=False)
    out = []
    for col, row in [(1107, 1927), (986, 2226)]:

        def score(t):
            dx, dy, r = t
            p = complex(col + dx, row + dy) + (r + np.array([-2, 2])[:, None]) * np.exp(
                1j * a
            )
            v = map_coordinates(img, [p.imag - 0.5, p.real - 0.5], order=1)
            return np.abs(v[1] - v[0]).mean()

        i, j, r = max(
            (
                (i, j, r)
                for i in range(-5, 6)
                for j in range(-5, 6)
                for r in range(31, 42)
            ),
            key=score,
        )
        out.append([origin[0] + (col + i) / 5, origin[1] + (row + j) / 5, r / 5])
    return out


def main():
    rings, nodes = geometry()
    tiers = footprints(rings)
    data = dict(
        plots=list(rings[i] for i in sites),
        wings=list(rings[i] for i in parts),
        roofs=[rings[i] for i in roofs],
        tiers=tiers,
    )
    streets = []
    sources = ["mall.jpg", "mall21.jpg"]
    images = [read("north.json", name).mean(axis=0) for name in sources]
    data["domes"] = domes(images[0])
    print("Cúpulas", data["domes"])
    for way, a, b in roads:
        x, z = nodes[a]
        line = dict(way=way, x=x, z=z, end=nodes[b], crossings=[])
        for node in [a, b]:
            u, v = nodes[node]
            obs = []
            for name, img in zip(sources, images):
                try:
                    p = measure(
                        img, (u - origin[0]) * 5, (v - origin[1]) * 5, 0.38, 5.1, origin
                    )
                except AssertionError:  # Irregular spacing (occlusion or shadow).
                    continue
                if (
                    p
                    and p["count"] >= 9
                    and 3.65 <= p["length"] <= 5.4
                    and np.hypot(p["x"] - u, p["z"] - v) < 1
                ):
                    obs.append(dict(node=node, source=name, **p))
            best = max(obs, key=lambda p: p["count"])
            line["crossings"].append(best)
            print(node, best["source"], best["count"], best["length"])
        streets.append(line)
    Path("core/mall.json").write_text(json.dumps(streets, indent=2) + "\n")
    Path("apps/web/mall.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    main()
