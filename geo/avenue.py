"""Measure the Siete Palmas traffic lanes in PNOA 2021 and locate their platforms."""

import cmath
import json
from pathlib import Path
import numpy as np
import osmium as osm
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.signal import find_peaks
from pyproj import Transformer
from parque import source
from patios import read

sites = json.loads(Path("core/signals.json").read_text())["sites"]
stops = [4278024229, 4278024224]
lines = [18180527, 18180526]
zebras = [[1721571396, 4278024228, 4278024223], [4278024222, 4278024227, 4278024230]]
footways = [820950665, 820950678, 820950679, 820950680, 820950677]
islands = [764590834, 764590833, 772964160]


def geo():
    ways = [31545156] + [s["way"] for s in sites[1:3]] + footways + islands + [32004980]
    nodes = stops + sum(zebras, []) + [4301852127]
    tx = Transformer.from_crs(4326, 4083, always_xy=True).transform

    def pos(p):
        x, y = tx(p.lon, p.lat)
        return complex(round(x - 410000, 1), round(3120000 - y, 1))

    found, tags = {}, {}
    for o in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ways + nodes + lines))
    ):
        if o.is_way() and o.id in ways:
            found[o.id] = {n.ref: pos(n) for n in o.nodes}
        elif o.is_node() and o.id in nodes:
            found[o.id] = pos(o.location)
        elif o.is_relation() and o.id in lines:
            found[o.id] = [m.ref for m in o.members]
        else:
            continue
        tags[o.id] = dict(o.tags)
    assert len(found) == len(ways + nodes + lines)
    return found, tags


def local(s, p):
    a = (p - complex(s["x"], s["z"])) * cmath.exp(-1j * s["yaw"])
    return [round(a.real, 2), round(a.imag, 2)]


def stripes(pic, s, i):
    box = (
        json.loads(Path("geo/north.json").read_text())["felo21.jpg"][0]
        .split("&BBOX=")[1]
        .split("&")[0]
    )
    x0, _, _, y1 = map(float, box.split(","))
    u = np.arange(-1300, 1300) / 10
    q = np.arange(-84, 90) / 10
    axis = cmath.exp(1j * s["yaw"])

    def sample(offset):
        p = complex(s["x"], s["z"]) + axis * (u[:, None] + 1j * offset)
        return map_coordinates(
            pic,
            [(p.imag - 3120000 + y1) * 5 - 0.5, (p.real + 410000 - x0) * 5 - 0.5],
            order=1,
        )

    image = sample(q)
    # Seed near the continuous separator. Reject shadows, crossings and cars.
    points = []
    for a in range(-130, 130, 10):
        mid = a + 5
        guess = 0.8 - 0.017 * mid if not i else 3.2 + 0.003 * mid
        window = image[(u >= a) & (u < a + 10)].mean(axis=0)
        k = np.argmax(np.where(abs(q - guess) < 0.46, window, 0))
        if window[k] > 115 and min(abs(mid), abs(abs(mid) - 80)) > 6:
            points.append((mid, q[k]))
    x, y = np.array(points).T
    fit = np.polyfit(x, y, 1)
    mask = abs(y - np.polyval(fit, x)) < 0.16
    assert mask.sum() >= 12
    slope, offset = np.polyfit(x[mask], y[mask], 1)
    centred = sample(np.polyval([slope, offset], u[:, None]) + q[None, :])
    signal = np.clip(centred - gaussian_filter1d(centred, 5, axis=1) - 10, 0, 110).mean(
        axis=0
    )
    # Subpixel estimate of the centre of the intermittent marking.
    k = np.argmax(np.where((q > -3.1) & (q < -2.4), signal, 0))
    gap = -q[k] + 0.05 * (signal[k + 1] - signal[k - 1]) / (
        signal[k - 1] + signal[k + 1] - 2 * signal[k]
    )
    assert 2.5 < gap < 2.95 and signal[k] > 9
    crossings = []
    u = np.arange(-1500, 1500) / 10
    image = sample(q)
    for mid in [-80, 80, 145] if i else [-145, -80, 80]:
        profile = image[abs(u - mid) < 1.9].mean(axis=0)
        peaks = q[find_peaks(profile, distance=7, prominence=30)[0]]
        peaks = peaks[(peaks > -6) & (peaks < offset + slope * mid + 3.25)]
        assert len(peaks) >= 8 and 0.91 < np.median(np.diff(peaks)) < 1.09
        crossings.append(peaks.tolist())
    print(
        s["way"],
        mask.sum(),
        "profiles",
        round(float(np.std(y[mask] - slope * x[mask] - offset)), 3),
        "m residual",
        crossings,
    )
    return dict(
        slope=round(float(slope), 6),
        offset=round(float(offset), 3),
        gap=round(float(gap), 3),
        peaks=crossings,
    )


def main():
    pic = read("north.json", "felo21.jpg").mean(axis=0)
    data, tags = geo()
    routes = []
    tracks = []
    for i, site in enumerate(sites[1:3]):
        key = site["way"]
        assert tags[key]["oneway"] == "yes" and tags[key]["maxspeed"] == "40"
        sid = stops[i]
        p = data[sid]
        relation = lines[i]
        assert (
            tags[relation]["ref"] == "26"
            and key in data[relation]
            and sid in data[relation]
        )
        stop = dict(
            id=sid,
            ref=int(tags[sid]["ref"]),
            x=p.real,
            z=p.imag,
            shelter=tags[sid]["shelter"],
            name=tags[sid]["name"],
        )
        routes.append(
            dict(
                id=relation, destination=tags[relation]["to"], stops=[stop], ways=[key]
            )
        )
        nodes = list(data[key])
        centre = nodes.index(site["node"])
        axis = [local(site, data[key][k]) for k in nodes[centre - 2 : centre + 3]]
        if i == 0:
            previous = 31545156
            assert previous in data[relation]
            routes[-1]["ways"].insert(0, previous)
            assert nodes[centre - 2] in data[previous]
            axis.insert(0, local(site, list(data[previous].values())[-2]))
        else:
            axis.append(local(site, data[key][nodes[centre + 3]]))
        for j, k in enumerate(zebras[i]):
            assert (
                tags[k]["crossing:markings"] == "zebra"
                and tags[k]["tactile_paving"] == "yes"
            )
            assert (
                k in data[key]
                and k in data[footways[([3, 1, 4] if i else [4, 1, 3])[j]]]
            )
        assert site["node"] in data[footways[2]]
        median = [local(site, p) for p in list(data[footways[0]].values())[1:7]]
        tracks.append(
            dict(
                way=key,
                axis=axis,
                median=sorted(median),
                zebras=zebras[i],
                **stripes(pic, site, i),
            )
        )
    assert all(tags[k]["highway"] == "pedestrian" for k in islands)
    assert (
        list(data[32004980])[1] == 4301852127
        and tags[4301852127]["crossing"] == "traffic_signals"
    )
    east = sites[4]
    refuges = [[local(east, p) for p in data[k].values()] for k in islands]
    corner = [p for p in refuges[2] if -84 < p[0] < 0 and p[1] < 20]
    result = dict(
        routes=routes,
        tracks=tracks,
        walks=footways,
        islands=islands,
        refuges=refuges[:2],
        corner=corner,
        ramp=[local(east, p) for p in data[32004980].values()],
    )
    Path("core/avenue.json").write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    main()
