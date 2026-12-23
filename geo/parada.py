"""Crossing and shelter on Diego Betancor Suárez, in the frame of diego.py."""

import json
from pathlib import Path
import numpy as np
from central_walk import Survey
from diego import grid, pick, start, bearing
import osmium as osm
from parque import source
from pyproj import Transformer
import shapely as sh
from feria_walk import rounded
from mall_walk import peaks


def mapping():
    src = source("sources.json", "canarias.pbf")
    tr = Transformer.from_crs(4326, 4083, always_xy=True)
    records = {}
    ids = [
        1302949176,
        1302949177,
        1302949178,
        1302949179,
        12066970159,
        4281947759,
        158895455,
        7908208,
    ]
    result = {}
    for o in (
        osm.FileProcessor(src).with_locations().with_filter(osm.filter.IdFilter(ids))
    ):
        if o.is_way() and o.id == 158895455:
            assert any(n.ref == 4281947759 for n in o.nodes)
            result["street"] = o.id
        elif o.is_way():
            points = []
            for n in list(o.nodes)[:-1]:
                x, y = tr.transform(n.location.lon, n.location.lat)
                v = (complex(x - 410000, 3120000 - y) - start) / bearing
                points.append([v.real, v.imag])
            records[o.id] = (dict(o.tags), points)
        elif o.is_node() and o.id == 12066970159:
            x, y = tr.transform(o.location.lon, o.location.lat)
            result["stop"] = dict(
                id=o.id,
                x=round(x - 410000, 1),
                z=round(3120000 - y, 1),
                name=o.tags["name"],
                ref=int(o.tags["ref"]),
                shelter=o.tags["shelter"],
            )
        elif o.is_node() and o.id == 4281947759:
            assert o.tags["tactile_paving"] == "yes"
            result["crossing"] = o.id
        elif o.is_relation():
            assert o.tags["ref"] == "24"
            assert {("n", 12066970159), ("w", 158895455)} <= {
                (m.type, m.ref) for m in o.members
            }
            result["route"] = o.id
    tags, part = records[1302949179]
    assert tags["building:levels"] == "2" and tags["building:part"] == "retail"
    assert all(
        records[k][0]["building:levels"] == "1" for k in (1302949177, 1302949178)
    )
    # Check that the part stays on the parent. Rounding the OSM vertices
    # to tenths of metres for the game can move a shared edge by a few cm.
    assert sh.Polygon(records[1302949178][1]).buffer(0.1).covers(sh.Polygon(part))
    result["retail"] = dict(
        upper=part,
        id=1302949179,
        land=1302949176,
        name=records[1302949176][0]["name"],
        edge=records[1302949176][1][10:24],
    )
    assert len(result) == 5
    return result


def rooflights(img):
    turn = complex(17.3, 30.4)
    turn /= abs(turn)
    a = np.arange(-3.8, 3.8, 0.04)
    spans = []
    for x, r in [(90, -42), (99, -27.3), (103.3, -20.6)]:
        centre = complex(x, r)
        c = (
            img.grid(a, a, start + bearing * centre, bearing * turn)
            .transpose(2, 1, 0)
            .mean(-1)
        )
        vals = [
            pick(
                peaks(
                    a, np.median(v[abs(a) < 0.75], 0), prominence=24, width=(46, 126)
                ),
                0,
                1.05,
            )
            for v in [c, c.T]
        ]
        if not all(vals):
            spans.append(None)
            continue
        p = centre + turn * complex(vals[0][0], vals[1][0])
        spans.append([p.real, p.imag, vals[0][1], vals[1][1]])
    return spans


def measure(suffix):
    img = Survey("parada" + suffix + ".jpg", 0.1)
    u = np.arange(88.0, 107, 0.02)
    q = np.arange(-7.0, 7, 0.02)
    v = grid(img, u, q).mean(-1)
    y = np.percentile(v[:, abs(u - 99) < 1.9], 45, 1)
    rows = peaks(q, y, prominence=4, width=(10, 39), distance=35)
    bands = [pick(rows, k + 0.2, 0.16) for k in range(-4, 6)]
    assert all(b and 0.41 < b[1] < 0.69 for b in bands)
    assert np.max(abs(np.diff([b[0] for b in bands]) - 1)) < 0.1
    bars = []
    for lo, hi, target in [
        (-4.3, 0.01, 104 if suffix else 103),
        (0.98, 5.32, 94 if suffix else 94.8),
    ]:
        y = np.percentile(v[(q > lo) & (q < hi)], 78, 0)
        p = peaks(u, y, prominence=3, width=(10, 427))
        bars.append(pick(p, target, 0.35))
        # The eastern side is shaded and partly occupied in the latest flight.
        if lo < 0:
            run = pick([b for b in p if b[1] > 3], 99, 0.32)
    assert run and all(b and 0.4 < b[1] < 0.7 for b in bars)

    u = np.arange(61.0, 71, 0.02)
    r = np.arange(-11.0, -7, 0.02)
    roof = grid(img, u, r)
    cyan = roof[:, :, 1] - roof[:, :, 0]

    def span(axis, signal, target):
        return pick(peaks(axis, signal, prominence=6, width=(32, 270)), target, 0.38)

    roof = [
        span(u, np.median(cyan[abs(r + 8.45) < 0.5], 0), 66.1),
        span(r, np.median(cyan[:, abs(u - 66) < 1.55], 1), -8.4),
    ]
    assert all(roof)
    data = dict(lights=rooflights(img), bands=bands, bars=bars, run=run, roof=roof)
    if not suffix:
        samples = []
        for x in [57, 66, 72, 81, 90, 105]:
            signal = grid(img, np.arange(x - 0.5, x + 0.5, 0.04), q).mean(-1)
            rows = peaks(q, np.median(signal, 1), prominence=5, width=(6, 32))
            samples.append([x, *pick(rows, 0.6, 0.16)])
            if x == 72:
                data["shafts"] = [pick(rows, k, 0.18) for k in (-1.9, 3.2)]
                assert all(data["shafts"])
        slope, zero = np.polyfit(*np.array(samples).T[:2], 1)
        assert all(abs(slope * x + zero - y) < 0.05 for x, y, _ in samples)
        data.update(
            axis=[float(zero), float(slope), float(np.median(np.array(samples)[:, 2]))],
            samples=samples,
        )
    return data


if __name__ == "__main__":
    flights = [measure(x) for x in ("", "21", "18")]
    assert 3.6 < flights[0]["run"][1] < 4.1 and all(
        7.2 < f["run"][1] < 7.9 for f in flights[1:]
    )
    for a, b in zip(flights[0]["lights"], flights[1]["lights"]):
        assert np.linalg.norm(np.subtract(a[:2], b[:2])) < 0.3
        assert np.max(np.abs(np.subtract(a[2:], b[2:]))) < 0.17
    data = dict(**mapping(), flights=flights)
    Path("core/parada.json").write_text(
        json.dumps(rounded(data), sort_keys=True, separators=(",", ":")) + "\n"
    )
