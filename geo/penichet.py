"""Crossing and staggered junction north of stop 76, in the Diego Norte frame."""

from pathlib import Path
import json
import numpy as np
from pyproj import Transformer
import osmium as osm
from parque import source
from diego_norte import axis, origin
from central_walk import Survey
from mall_walk import peaks
from diego import pick
from feria_walk import rounded


def survey():
    tr = Transformer.from_crs(4326, 4083, always_xy=True)
    street, inlet, outlet, drive = 158895455, 158895460, 429074814, 158895494
    cross, stop = 4281948312, 12047756778
    trees = [*range(11188997299, 11188997303), 12069589331, 12069589332]
    ids = [street, inlet, outlet, drive, cross, stop, *trees]
    data = dict(ways=ids[:4], trees=[])
    ways = {}
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids))
    ):
        if o.is_way():
            ways[o.id] = [n.ref for n in o.nodes]
            if o.id in [inlet, outlet]:
                assert o.tags["oneway"] == "yes"
            if o.id == outlet:
                assert o.tags["lanes"] == "2"
            continue
        if not o.is_node():
            continue
        x, y = tr.transform(o.lon, o.lat)
        p = (complex(x - 410000, 3120000 - y) - origin) / axis
        info = dict(node=o.id, u=p.real, q=p.imag)
        if o.id == cross:
            assert (
                o.tags["crossing"] == "uncontrolled"
                and o.tags["tactile_paving"] == "no"
            )
            data["cross"] = info
        elif o.id == stop:
            assert o.tags["highway"] == "stop" and o.tags["direction"] == "forward"
            data["stop"] = info
        elif o.id in trees:
            assert o.tags["natural"] == "tree"
            data["trees"].append(info)
    assert len(data["trees"]) == 6 and ways[inlet][-2] == stop
    j = ways[street].index(cross)
    assert ways[street][j - 3 : j] == [
        ways[inlet][-1],
        ways[outlet][0],
        ways[drive][-1],
    ]
    data["junctions"] = ways[street][j - 3 : j]
    return data


def heading(img, point):
    q = np.arange(-6, 7, 0.025)
    us = np.arange(-1.6, 1.61, 0.2)
    data = img.grid(us, q, point, axis * np.exp(0.3j)).mean(0)
    slopes = []
    for j in range(-4, 6):
        pairs = []
        for u, v in zip(us, data):
            hits = [
                b
                for b in peaks(q, v, prominence=37, width=(8, 31))
                if abs(b[0] - j - 0.12) < 0.32
            ]
            if len(hits) == 1:
                pairs.append([u, hits[0][0]])
        if len(pairs) >= 8:
            slopes.append(np.polyfit(*np.array(pairs).T, 1)[0])
    assert len(slopes) >= 8
    return np.arctan(np.median(slopes)) + 0.3


def measure(img, point, angle):
    q = np.arange(-6.5, 7.1, 0.025)
    u = np.arange(-8, 8, 0.025)
    data = img.grid(u, q, point, axis * np.exp(1j * angle)).mean(0)
    profile = data[np.abs(u) < 1].mean(0)
    stripes = peaks(q, profile, prominence=39, width=(12, 28))
    bands = [pick(stripes, j + 0.14, 0.21) for j in range(-4, 6)]
    signal = np.median(
        [data[:, np.abs(q - b[0]) < 0.15].mean(1) for b in bands if b], 0
    )
    run = pick(peaks(u, signal, prominence=35, width=(80, 320)), 0, 1)
    bars = []
    for left, right, target in [(-3.1, -0.3, 4), (0.8, 4.1, -3.6)]:
        prof = np.percentile(data[:, (q > left) & (q < right)], 35, axis=1)
        bars.append(pick(peaks(u, prof, prominence=50, width=(7, 24)), target, 1.05))
    assert all(bars) and run and 3.8 < run[1] < 4.2
    return dict(bands=bands, bars=bars, run=run)


def centre(img):
    points = []
    for u in [
        410,
        414,
        418,
        424,
        428,
        432,
        436,
        440,
        444,
        446,
        450,
        464,
        466,
        474,
        476,
        492,
    ]:
        ref = np.interp(u, [410, 435, 445, 480, 500], [6.3, 8.0, 9.5, 19.5, 25.9])
        q = np.arange(ref - 2, ref + 2, 0.025)
        prof = np.median(
            img.grid(np.arange(u - 0.45, u + 0.45, 0.05), q, origin, axis).mean(0), 0
        )
        hits = [
            b
            for b in peaks(q, prof, prominence=14, width=(7, 14))
            if abs(ref - b[0]) < 0.76
        ]
        assert hits
        points.append([u, *max(hits, key=lambda b: b[2])[:2]])
    return points


if __name__ == "__main__":
    data = survey()
    point = origin + axis * complex(data["cross"]["u"], data["cross"]["q"])
    imgs = [Survey("diego-giro" + n + ".jpg", 0.1) for n in ("", "21", "18")]
    angles = [heading(img, point) for img in imgs]
    assert np.ptp(angles) < 0.006
    angle = round(float(np.mean(angles)), 3)
    flights = [measure(img, point, angle) for img in imgs]
    assert [sum(bool(b) for b in f["bands"]) for f in flights] == [10, 9, 8]
    data.update(angles=angles, angle=angle, flights=flights, centre=centre(imgs[0]))
    print(angles, flights[0], data["centre"])
    Path("core/penichet.json").write_text(
        json.dumps(rounded(data), sort_keys=True, separators=(",", ":")) + "\n"
    )
