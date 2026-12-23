"""Crossing, one-way inlet, island and stop 76 on Diego Betancor Suárez."""

import json
from pathlib import Path
import numpy as np
from pyproj import Transformer
import osmium as osm
from parque import source
from diego_norte import origin, axis
from diego import pick
from mall_walk import peaks
from central_walk import Survey
from feria_walk import rounded


def survey():
    tr = Transformer.from_crs(4326, 4083, always_xy=True)
    buildings = [672894257, 672906858, 672906859, 1303573535, 1303573537, 1303573539]
    waste = list(range(12078341704, 12078341711))
    stop, cross, street, arm, island, route = (
        4281948289,
        4281947782,
        158895455,
        158895487,
        1304250005,
        7908208,
    )

    def uv(p):
        x, y = tr.transform(p.lon, p.lat)
        return (complex(x - 410000, 3120000 - y) - origin) / axis

    data = dict(arm=arm, street=street, route=route, island=island, waste=[], blocks=[])
    ways = {}
    ids = buildings + waste + [stop, cross, street, arm, island, route]
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids))
    ):
        if o.is_relation():
            assert o.tags["ref"] == "24"
            stops = [m.ref for m in o.members if m.type == "n"]
            assert stops[stops.index(stop) + 1] == 12066970159
            assert street in [m.ref for m in o.members if m.type == "w"]
            data["next"] = 12066970159
        if o.is_node():
            p = uv(o.location)
            if o.id == stop:
                assert o.tags["shelter"] == "yes" and o.tags["ref"] == "76"
                x, y = tr.transform(o.location.lon, o.location.lat)
                data["stop"] = dict(
                    id=o.id,
                    x=round(x - 410000, 1),
                    z=round(3120000 - y, 1),
                    shelter="yes",
                    ref=76,
                    name=o.tags["name"],
                )
            elif o.id == cross:
                assert (
                    o.tags["crossing"] == "uncontrolled"
                    and o.tags["tactile_paving"] == "no"
                )
                data["cross"] = dict(node=cross, u=p.real, q=p.imag)
            else:
                assert o.tags["amenity"] == "waste_disposal"
                data["waste"].append(dict(node=o.id, u=p.real, q=p.imag))
        if o.is_way():
            if o.id in buildings:
                a = o.nodes[0].location
                x, y = tr.transform(a.lon, a.lat)
                data["blocks"].append(
                    dict(
                        way=o.id,
                        origin=[round(10 * (x - 410000)), round(10 * (3120000 - y))],
                        number=int(o.tags["addr:housenumber"]),
                        storeys=int(o.tags["building:levels"]),
                    )
                )
            elif o.id == island:
                assert o.tags["highway"] == "pedestrian" and o.tags["area"] == "yes"
                data["lip"] = [
                    [p.real, p.imag]
                    for p in (uv(n.location) for n in o.nodes)
                    if p.real > 300
                ]
            else:
                ways[o.id] = [n.ref for n in o.nodes]
                if o.id == arm:
                    assert o.tags["oneway"] == "yes"
    assert cross in ways[street] and ways[arm][0] in ways[street] and data["next"]
    assert (
        len(data["blocks"]) == 6 and len(data["waste"]) == 7 and len(data["lip"]) == 9
    )
    return data


def measure(s):
    img = Survey("diego-giro" + s + ".jpg", 0.1)

    def v(u, q):
        return img.grid(u, q, origin, axis).mean(0)

    u = np.arange(351, 366, 0.03)
    q = np.arange(-2, 16, 0.03)
    prof = v(np.arange(357.4, 359.4, 0.08), q).mean(0)
    maxima = peaks(q, prof, prominence=9, width=(8, 24))
    bands = [pick(maxima, 0.69 + j, 0.21) for j in range(14)]
    assert sum(bool(b) for b in bands) == (12 if s else 14)
    # Follow the same central six strips, away from cars and the western shadow.
    signal = np.median(
        [
            v(u, np.arange(bands[j][0] - 0.13, bands[j][0] + 0.14, 0.06)).mean(1)
            for j in range(4, 10)
        ],
        axis=0,
    )
    run = pick(peaks(u, signal, prominence=12, width=(90, 224)), 359, 0.65)
    assert run and (run[1] > 5.8 if s else 3.8 < run[1] < 4.3)
    bars = []
    for left, right, target in [
        (2.85, 5.25, 363.6 if s else 362.75),
        (6.1, 9.3, 354.9 if s else 354.3),
    ]:
        profile = np.percentile(v(u, np.arange(left, right, 0.05)), 35, axis=1)
        bars.append(pick(peaks(u, profile, prominence=14, width=(8, 20)), target, 0.25))
    assert all(bars)
    u = np.arange(374, 392, 0.025)
    q = np.arange(-5, 1, 0.025)
    rgb = img.grid(u, q, origin, axis).astype(float)
    c = rgb[1] - rgb[0]
    roof = [
        pick(
            peaks(
                u,
                np.median(c[:, abs(q + 1.9) < 0.51], 1),
                prominence=6,
                width=(114, 210),
            ),
            383,
            0.6,
        ),
        pick(
            peaks(
                q, np.median(c[abs(u - 382.6) < 1.6], 0), prominence=6, width=(42, 85)
            ),
            -1.55,
            0.36,
        ),
    ]
    if s != "18":
        assert all(roof)
    # Track the painted axis independently on either side of the crossing.
    centre = []
    for station in [
        299,
        305,
        312,
        315,
        324,
        330,
        335,
        342,
        350,
        367,
        371,
        380,
        387,
        393,
        400,
    ]:
        q = np.arange(3.8, 7.7, 0.025)
        peak = pick(
            peaks(
                q,
                np.median(v(np.arange(station - 1.3, station + 1.3, 0.05), q), 0),
                prominence=11,
                width=(3, 14),
            ),
            5.08 + 0.012 * (station - 299) if not s else 5.3,
            0.52,
        )
        if peak:
            centre.append([station, *peak])
    return dict(bands=bands, bars=bars, run=run, roof=roof, centre=centre)


if __name__ == "__main__":
    data = survey()
    data["flights"] = [measure(s) for s in ("", "21", "18")]
    for j in range(12):
        assert np.ptp([r["bands"][j][0] for r in data["flights"]]) < 0.24
    for r in data["flights"]:
        print(r["run"], r["roof"], np.round(r["centre"], 2).tolist())
    Path("core/diego-giro.json").write_text(
        json.dumps(rounded(data), sort_keys=True, separators=(",", ":")) + "\n"
    )
