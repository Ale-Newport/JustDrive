"""Two consecutive crossings on Diego Betancor Suárez and the parking aisle."""

import json
from pathlib import Path
import osmium as osm
from parque import source
from pyproj import Transformer
from diego import start, bearing, pick
from central_walk import Survey
from mall_walk import peaks
from feria_walk import rounded
import numpy as np

imgs = [Survey("diego-norte" + n + ".jpg", 0.1) for n in ("", "21", "18")]
k = 0.0335
axis = bearing * np.exp(1j * k)
origin = start + (bearing - axis) * (257.47 + 4.46j)


def v(i, u, q):
    return imgs[i].grid(u, q, origin, axis).mean(0)


def references():
    src = source("sources.json", "canarias.pbf")
    tr = Transformer.from_crs(4326, 4083, always_xy=True)
    ids = [158895455, 158895487, 1303736855, 1303574540, 4281947772, 739408535]
    buildings = [
        672906861,
        672906862,
        672906863,
        672906864,
        672906865,
        1303573523,
        1303573524,
        1303573529,
        1303573531,
        1303573533,
    ]
    bins = list(range(12078341711, 12078341721))
    stop = 12078341703
    blocks = []
    waste = []
    ways = {}
    nodes = {}
    for o in (
        osm.FileProcessor(src)
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids + buildings + bins + [stop]))
    ):
        if o.is_way() and o.id in buildings:
            p = o.nodes[0].location
            x, y = tr.transform(p.lon, p.lat)
            assert o.tags["addr:street"] == "Calle Diego Betancor Suárez"
            blocks.append(
                dict(
                    way=o.id,
                    origin=[round(10 * (x - 410000)), round(10 * (3120000 - y))],
                    storeys=int(o.tags["building:levels"]),
                    number=int(o.tags["addr:housenumber"]),
                )
            )
            continue
        if o.is_way():
            ways[o.id] = [n.ref for n in o.nodes]
            if o.id == 158895487:
                assert o.tags["oneway"] == "yes"
        if o.is_node():
            if o.id in bins:
                assert o.tags["amenity"] == "waste_disposal"
                x, y = tr.transform(o.location.lon, o.location.lat)
                p = (complex(x - 410000, 3120000 - y) - origin) / axis
                waste.append(dict(node=o.id, u=p.real, q=p.imag))
                continue
            if o.id == stop:
                assert o.tags["highway"] == "stop"
                continue
            assert o.tags["crossing"] == "uncontrolled"
            if o.id == 739408535:
                assert o.tags["tactile_paving"] == "no"
            x, y = tr.transform(o.location.lon, o.location.lat)
            p = (complex(x - 410000, 3120000 - y) - origin) / axis
            nodes[o.id] = [p.real, p.imag]
    assert (
        len(waste) == len(bins)
        and stop in ways[ids[1]]
        and len(blocks) == len(buildings)
    )
    for j in range(2):
        assert ids[-1 - j] in ways[ids[j]]
        assert set(ways[ids[j]]).intersection(ways[ids[3 - j]])
    return dict(
        stop=stop,
        blocks=blocks,
        waste=waste,
        ways=ids[:4],
        nodes=[dict(node=n, u=nodes[n][0], q=nodes[n][1]) for n in ids[-2:]],
    )


def measure(i):
    q = np.arange(-24, 14, 0.04)
    u = np.arange(246, 268, 0.03)
    raw = peaks(
        q, v(i, np.arange(255, 258, 0.12), q).mean(axis=0), prominence=24, width=(5, 18)
    )
    rows = []
    for j, pos in enumerate((-13.55, 2.52)):
        offsets = np.arange(pos - 7, pos + 7.5, 1.0)
        bands = [pick(raw, t, 0.18) for t in offsets]
        # Use the less obscured part of each crossing for its longitudinal extent.
        sample = offsets[:8] if i and not j else offsets[8:]
        p = [v(i, u, np.arange(d - 0.14, d + 0.145, 0.07)).mean(axis=1) for d in sample]
        run = pick(
            peaks(u, np.median(p, axis=0), prominence=28, width=(90, 245)),
            257 - 0.7 * j,
            0.5,
        )
        assert run
        rows.append(dict(bands=bands, run=run))
    bars = []
    u = np.arange(248, 265, 0.025)
    for a, b, guess in [(0, 4, 260.8), (4.9, 8.6, 252.0)]:
        p = np.percentile(v(i, u, np.arange(a, b, 0.05)), 28, axis=1)
        bars.append(pick(peaks(u, p, prominence=18, width=(4, 34)), guess, 0.33))
    assert all(bars)
    return dict(rows=rows, bars=bars)


if __name__ == "__main__":
    data = references()
    data["milliradians"] = k * 1000
    data["flights"] = [measure(i) for i in range(3)]
    for j in [0, 1]:
        a, b, c = [f["rows"][j] for f in data["flights"]]
        assert all(a["bands"]) and all(b["bands"])
        assert min(b["run"][1], c["run"][1]) > 6
        assert (a["run"][1] < 5) == bool(j)
        for group in zip(a["bands"], b["bands"], c["bands"]):
            assert np.ptp([r[0] for r in group if r]) < 0.17
    Path("core/diego-norte.json").write_text(
        json.dumps(rounded(data), sort_keys=True, separators=(",", ":")) + "\n"
    )
