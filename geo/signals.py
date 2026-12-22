"""Cross-check five OSM crossings against PNOA-MA and the 2021 mosaic."""

import json
import gzip
import shapely as sh
from city import buildings
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import find_peaks
import osmium as osm
from pyproj import Transformer
from patios import read
from parque import source

# Way, control, photo, stop search centres, row estimates for obscured paint
cases = [
    (32196776, 4278325383, "hoya-central", -3, 5.3, None),
    (820950676, 4278024226, "felo", -4, None, [-1.6, 1.5]),
    (158857616, 4278024225, "felo", -4, None, [-1.6, 2]),
    (543644103, 1868115745, "escaleritas", -3.3, None, [-2, 2.2]),
    (175999094, 1868115706, "escaleritas", -3.3, None, [-2, 2.2]),
]
plaza, walk, door, drive = 849844178, 158811043, 935899165, 158806402


def survey():
    ways = [c[0] for c in cases] + [plaza, walk, door, drive]
    controls = [c[1] for c in cases]
    tx = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes = {}
    for o in (
        osm.FileProcessor(
            source("sources.json", "canarias.pbf"), osm.osm.NODE | osm.osm.WAY
        )
        .with_locations()
        .with_filter(osm.filter.IdFilter(ways + controls))
    ):
        if o.is_way() and o.id in ways:

            def coords(n):
                e, north = tx(n.lon, n.lat)
                return complex(round(e - 410000, 1), round(3120000 - north, 1))

            nodes[o.id] = {n.ref: coords(n) for n in o.nodes}
        elif o.is_node() and o.id in controls:
            assert o.tags.get("crossing") == "traffic_signals"
            nodes[o.id] = True
    relations = iter(
        osm.FileProcessor(
            source("sources.json", "canarias.pbf"), osm.osm.RELATION
        ).with_filter(osm.filter.IdFilter([16898312]))
    )
    relation = next(relations)
    assert (
        relation.tags.get("building") == "residential"
        and relation.tags.get("building:levels") == "2"
    )
    assert [m.ref for m in relation.members if m.role == "outer"] == [door]
    assert len([m for m in relation.members if m.role == "inner"]) == 6
    assert len(nodes) == len(ways + controls)
    return nodes


def residences(outline):
    # Recover the parts lost to the global 1.3 m clearance test, retaining
    # the existing northern wing. Clip to the OSM outer hull to avoid overlap
    # with the neighbouring service road. No cadastral references or addresses.
    border = sh.Polygon([(v.real, v.imag) for v in outline])

    def decode(path):
        return json.loads(gzip.decompress(Path(path).read_bytes()))

    existing = decode("public/world/tiles/45_11.bin")
    for group in decode("public/palmas/city.bin")["additions"].values():
        existing.extend(
            v for v in group if abs(v[1] - 458380) < 1300 and abs(v[2] - 112730) < 1300
        )
    overlaps = []
    for row in existing:
        if abs(row[1] - 458380) > 1300 or abs(row[2] - 112730) > 1300:
            continue
        shape = sh.Polygon(np.asarray(row[1:]).reshape(-1, 2) / 10)
        if shape.intersects(border):
            overlaps.append((shape, row))
    assert len(overlaps) == 1 and 133 < overlaps[0][0].area < 140
    t = Transformer.from_crs(32628, 4083, always_xy=True).transform
    candidates = []
    for raw, levels in buildings(source("palmas.json", "35017.zip")):
        if abs(raw[0, 0] - 455838) > 130 or abs(raw[0, 1] - 3108727) > 130:
            continue
        x, y = t(raw[:, 0], raw[:, 1])
        part = sh.Polygon(np.column_stack((x - 410000, 3120000 - y)))
        cut = part.intersection(border)
        if cut.area > 4 and cut.intersection(overlaps[0][0]).area < 0.5 * cut.area:
            candidates.append((levels, cut))
    occupied = sh.set_precision(overlaps[0][0], 0.1)
    parts = []
    # The GML reader returns only exterior rings. Store the four fully
    # embedded one-storey roofs separately for the stepped mesh. The two
    # additional end roofs are disjoint from the two-storey shell.
    patios = []
    for levels, cut in sorted(candidates, key=lambda v: -v[1].area):
        if cut.area < 12 and cut.intersection(occupied).area > cut.area * 0.93:
            assert levels == 1
            pts = np.asarray(cut.exterior.coords)[:-1]
            patios.append(np.rint(pts.flatten() * 10).astype(int).tolist())
            continue
        shape = sh.difference(sh.set_precision(cut, 0.1), occupied, grid_size=0.1)
        if shape.geom_type == "MultiPolygon":
            shape = max(shape.geoms, key=lambda v: v.area)
        assert not shape.interiors and shape.area > 0.92 * cut.area
        assert shape.intersection(occupied).area < 0.05
        occupied = sh.union(occupied, shape, grid_size=0.1)
        parts.append(
            [
                31 * levels,
                *np.rint(np.asarray(shape.exterior.coords)[:-1].flatten() * 10)
                .astype(int)
                .tolist(),
            ]
        )
    assert [row[0] for row in parts] == [62, 31, 31, 31] and len(patios) == 4
    print("Hoya east", len(parts), round(occupied.area, 1), round(border.area, 1))
    return dict(parts=parts, front=overlaps[0][1], patios=patios)


def extract():
    data = survey()
    manifest = json.loads(Path(__file__).with_name("north.json").read_text())
    out = []
    for way, node, photo, stop, opposite, estimates in cases:
        pts = data[way]
        pos = pts[node]
        prev = pts[list(pts)[list(pts).index(node) - 1]]
        axis = (pos - prev) / abs(pos - prev)
        u = np.arange(-90, 70) / 10
        q = np.arange(-60, 61) / 10
        p = pos + axis * (u[:, None] + 1j * q)

        def raster(year):
            name = photo + year + ".jpg"
            a, _, _, d = map(
                float, manifest[name][0].split("&BBOX=")[1].split("&")[0].split(",")
            )
            rgb = read("north.json", name).mean(axis=0)
            return map_coordinates(
                rgb,
                [(p.imag - 3120000 + d) * 5 - 0.5, (p.real + 410000 - a) * 5 - 0.5],
                order=1,
            )

        latest, old = raster(""), raster("21")

        def peak(m, k, lo, hi, r=0.46):
            s = m[:, (q >= lo) & (q <= hi)].mean(axis=1)
            i = np.argmax(s * (np.abs(u - k) < r))
            return float(u[i]), int(s[i])

        sample = dict(
            way=way,
            node=node,
            x=pos.real,
            z=pos.imag,
            yaw=round(float(np.angle(axis)), 6),
        )
        if opposite:
            sample["stop"], v = peak(latest, stop, 0.6, 2.7)
            sample["opposite"], w = peak(latest, opposite, -2.6, -0.6)
            assert min(v, w) > 170
            sample["rows"] = [peak(latest, k, -2.6, 2.6)[0] for k in (-0.6, 2.9)]
            response = latest[np.abs(u - sample["rows"][0]) < 0.14].mean(axis=0)
            idx, _ = find_peaks(response, distance=7, prominence=28)
            sample["dots"] = q[idx].tolist()
            assert len(idx) == 10 and min(np.diff(q[idx])) > 0.7
            print("Hoya 2021", peak(old, -2.6, 0.6, 2.7), peak(old, 5.1, -2.6, -0.6))

            def frame(r):
                v = (r - pos) / axis
                return [round(v.real, 2), round(v.imag, 2)]

            entry = next(iter(data[walk]))
            assert entry in data[plaza]
            face = list(data[door].values())
            plan = dict(
                residence=residences(face),
                square=plaza,
                boundary=[frame(r) for r in data[plaza].values()],
                entry=frame(data[walk][entry]),
                portal=[frame(r) for r in face[-2:]],
                driveway=frame(list(data[drive].values())[0]),
            )
        else:
            # Favour the 2021 mosaic for shadowed approaches; the extent and
            # spacing of the second row in these four mouths are inferred.
            a, b = peak(latest, stop, -2.65, 2.65), peak(old, stop, -2.65, 2.65)
            print(photo, node, a, b)
            assert b[1] > 130
            sample.update(
                stop=b[0], rows=estimates, dots=[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]
            )
        out.append(sample)
    return dict(sites=out, plan=plan)


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[1] / "core" / "signals.json"
    target.write_text(json.dumps(extract(), separators=(",", ":")) + "\n")
