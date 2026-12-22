"""Measure four crossings on La Feria and Alférez in REGCAN95, zone 28N."""

from pathlib import Path
import json
import numpy as np
import osmium as osm
import shapely as sh
from pyproj import Transformer
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.signal import find_peaks
from parque import source
from patios import read

# Search windows, approximate centres in the 20 cm WMS grid. The first
# axis is along the *walk*, which is oblique to the street at the STOP.
windows = [
    (4281947727, 678, 298, -0.40, 11.25),
    (3449217385, 653, 536, -2.96, 5.55),
    (4280347988, 1134, 128, 1.14, 4.35),
    (0, 889, 241, 1.15, 4.35),
]
ways = [32196767, 158895473, 158805039]


# Parts above the one-level podium, plus both upper wings of the civic
# centre. Ordinary building extraction imports only the footprint below.
towers = [
    1302946829,
    1302946830,
    *range(1309028607, 1309028629),
    1309104749,
    1309104768,
]
podiums = [1302946827, 1308915838, 1308915839, 1308915840, 1308915841]


def anchors():
    tx = Transformer.from_crs(4326, 4083, always_xy=True).transform
    nodes = {}
    parts = []
    bases = []
    ids = {w[0] for w in windows if w[0]}
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ways + list(ids) + towers + podiums))
    ):
        if o.is_node() and o.id in ids:
            assert o.tags.get("highway") == "crossing"
        if o.is_way() and o.id in towers + podiums:
            pts = []
            for n in o.nodes:
                x, y = tx(n.lon, n.lat)
                pts.append((round(x - 410000, 1), round(3120000 - y, 1)))
            assert pts[0] == pts[-1]
            geom = sh.Polygon(pts)
            assert geom.is_valid
            if o.id in podiums:
                bases.append((o.id, geom))
            else:
                assert o.tags.get("building:part") == "yes"
                parts.append((o.id, int(o.tags["building:levels"]), geom))
            continue
        if not o.is_way() or o.id not in ways:
            continue
        assert o.tags.get("maxspeed") == "40"
        for p in o.nodes:
            x, y = tx(p.lon, p.lat)
            nodes.setdefault(
                p.ref, [complex(round(x - 410000, 1), round(3120000 - y, 1)), []]
            )[1].append(o.id)
    (centre,) = (p for p, ls in nodes.values() if set(ls) == set(ways))
    assert len(parts) == len(towers) and len(bases) == len(podiums)
    area = sh.union_all([g for _, g in bases])
    allparts = sh.union_all([g for _, _, g in parts])
    print("plan", len(parts), allparts.area, allparts.difference(area).area)
    assert allparts.difference(area).area < 0.36
    assert abs(sum(g.area for _, _, g in parts) - allparts.area) < 0.01
    result = []
    for i, levels, g in parts:
        assert 2 <= levels <= 9
        base = max(bases, key=lambda row: g.intersection(row[1]).area)[0]
        pts = sh.orient_polygons(g)
        result.append(
            dict(
                id=i,
                base=base,
                levels=levels,
                outline=np.rint(np.asarray(pts.exterior.coords)[:-1] * 10)
                .astype(int)
                .flatten()
                .tolist(),
            )
        )
    return centre, {i: nodes[i][0] for i in ids}, result


def measure(image, x, y, theta, r, origin=(45910, 10840)):
    # Contrast at the fundamental of the stripes (one cycle per metre).
    # Fit the rotation before estimating the walk edges and peak positions.
    q = np.arange(-r, r, 0.05)
    u = np.arange(-4, 4, 0.1)
    harmonic = np.exp(2j * np.pi * q)

    def score(yaw):
        delta = 5 * np.exp(1j * yaw) * (q[None, :] + 1j * u[:, None])
        values = map_coordinates(
            image, [y + delta.imag - 0.5, x + delta.real - 0.5], order=1
        )
        return values, np.abs(values @ harmonic) / len(q)

    yaw = max(theta + np.arange(-6, 7) * 0.01, key=lambda a: sum(score(a)[1][22:58]))
    mat, strength = score(yaw)
    if strength.max() < 20:
        return None
    active = u[strength > strength.max() * 0.4]
    profile = gaussian_filter1d(mat[strength > strength.max() * 0.5].mean(axis=0), 2)
    peaks = q[find_peaks(profile, distance=15, prominence=14)[0]]
    assert max(abs(np.diff(peaks) - 1)) < 0.17
    centre = complex(origin[0] + x / 5, origin[1] + y / 5) + np.exp(1j * yaw) * complex(
        np.mean(peaks), np.mean(active[[0, -1]])
    )
    return dict(
        x=round(centre.real, 3),
        z=round(centre.imag, 3),
        yaw=round(yaw - np.pi / 2, 6),
        count=len(peaks),
        length=round(active[-1] - active[0], 2),
    )


def main():
    centre, nodes, parts = anchors()
    result = dict(x=centre.real, z=centre.imag, ways=ways, stripes=[])
    for file in ("alferez.jpg", "alferez21.jpg"):
        img = read("north.json", file).mean(axis=0)
        for node, *w in windows:
            measure_at = measure(img, *w)
            print(file, node, measure_at)
            if file == "alferez.jpg":
                assert measure_at and 3.7 <= measure_at["length"] <= 4.4
                if node:
                    assert (
                        abs(nodes[node] - complex(measure_at["x"], measure_at["z"])) < 7
                    )
                result["stripes"].append(dict(node=node, **measure_at))
            elif node:
                old = next(a for a in result["stripes"] if a["node"] == node)
                assert (
                    measure_at
                    and np.hypot(measure_at["x"] - old["x"], measure_at["z"] - old["z"])
                    < 1.1
                )
    Path("core/alferez-buildings.json").write_text(
        json.dumps(parts, separators=(",", ":")) + "\n"
    )
    Path("core/alferez.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    main()
