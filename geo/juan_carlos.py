"""Crossings, carriageway dividers and furniture at stops 403 and 404."""

import json
from pathlib import Path
import sys
import numpy as np
import osmium as osm
from pyproj import Transformer
from scipy.signal import find_peaks
from central_walk import Survey
from parque import source

# EPSG 4083. Origins at the graph nodes at Camelia and at the eastern light.
axes = [(45812.6, 10155.4, 2.1679071521029405), (45844.0, 10143.0, -0.9673628493566173)]
nodes = [4278485224, 4278485223]
platforms = [4278485220, 4278485226]


def runs(mask):
    return np.flatnonzero(np.diff(np.r_[False, mask, False])).reshape(-1, 2)


def rnd(v):
    return round(float(v), 3)


def measure(img, i, suffix):
    x, z, yaw = axes[i]
    u = np.arange(-710 if not i else -1120, 900 if not i else 880) / 10
    q = np.arange(-135, 136) / 20
    m = img.grid(u, q, complex(x, z), np.exp(1j * yaw)).mean(0)
    signal = 0 if i else -28.15
    a = m[:, abs(q) < 4.8].mean(1)
    bars = []
    for j, k in runs((abs(u - signal) < 5.4) & (a > 113)):
        if k - j > 2:
            bars.append([rnd(u[j] - 0.05), rnd(u[k - 1] + 0.05)])
    assert (
        len(bars) == 2 and 0.35 < np.ptp(bars[0]) < 0.9 and 3.8 < np.ptp(bars[1]) < 4.5
    ), bars
    cross = m[abs(u - np.mean(bars[1])) < 1.6].mean(0)
    peaks = find_peaks(cross, distance=16, prominence=35)[0]
    stripes = q[peaks[(cross[peaks] > 145) & (abs(q[peaks]) < 5.4)]]
    # A bright obstruction breaks the central pair in the 2018 east
    # crossing. Record only the peaks we actually resolve.
    if suffix == "18" and i:
        assert len(stripes) == 9 and 2 < stripes[5] - stripes[4] < 2.5
    else:
        assert len(stripes) == 10 and np.max(np.abs(np.diff(stripes) - 1)) < 0.17, (
            stripes
        )
    result = dict(bar=bars[0], zebra=bars[1], stripes=stripes.tolist())
    if suffix:
        return result

    # Find the two longitudinal bands independently. Short discontinuous
    # traces, arrows and stripes obscured by stopped vehicles are excluded.
    dividers = []
    for j, target in enumerate([-1.67, 1.88] if i else [-2.35, 1.21]):
        slope = -0.002 if i else 0.005
        close = np.abs(q[None, :] - target - slope * u[:, None]) < 0.29
        y = (m * close).argmax(1)
        bg = np.median(m[:, abs(q - target) < 1], axis=1)
        peak = m[np.arange(len(u)), y]
        sel = (peak > bg + 23) & (peak > 85) & (abs(u - signal) > 5)
        segments = []
        centres = []
        for start, end in runs(sel):
            size = end - start
            if size < 10 or (size > 25 and not (i and j)):
                continue
            marks = q[y[start:end]]
            if np.std(marks) > 0.15:
                continue
            segments.append([rnd(u[start] - 0.05), rnd(u[end - 1] + 0.05)])
            centres.extend(range(start, end))
        assert len(centres) > 220
        fit = np.polyfit(u[centres], q[y[centres]], 1)
        error = np.abs(np.polyval(fit, u[centres]) - q[y[centres]])
        assert np.median(error) < 0.065
        dividers.append(
            dict(
                line=[round(float(v), 6) for v in fit],
                error=rnd(np.median(error)),
                marks=segments,
            )
        )
    result["dividers"] = dividers
    return result


def furniture():
    ids = [
        *nodes,
        *platforms,
        4546692966,
        13116623418,
        11188367693,
        11188367697,
        11188367699,
        11188367701,
        *range(11188367712, 11188367717),
        *range(11188367724, 11188367729),
    ]
    points = []
    t = Transformer.from_crs(4326, 4083, always_xy=True).transform
    for n in osm.FileProcessor(
        source("sources.json", "canarias.pbf"), osm.osm.NODE
    ).with_filter(osm.filter.IdFilter(ids)):
        x, y = t(n.location.lon, n.location.lat)
        if n.id in nodes:
            assert (
                n.tags["crossing"] == "traffic_signals"
                and n.tags["button_operated"] == "yes"
            )
        elif n.id in platforms:
            assert (
                int(n.tags["ref"]) == 403 + platforms.index(n.id)
                and n.tags["shelter"] == "no"
            )
        elif n.id == 4546692966:
            assert n.tags["amenity"] == "bench" and n.tags["backrest"] == "yes"
        elif n.id == 13116623418:
            assert n.tags["emergency"] == "fire_hydrant"
        else:
            assert n.tags["natural"] == "tree"
        points.append([n.id, round(x - 410000, 2), round(3120000 - y, 2)])
    assert len(points) == len(ids)
    return points


def main():
    flights = []
    for suffix in ["", "21", "18"]:
        im = Survey(f"juan-carlos{suffix}.jpg", 0.1)
        rows = [measure(im, i, suffix) for i in range(2)]
        flights.append(rows)
        print(suffix or "MA", [(w["bar"], w["zebra"], w["stripes"]) for w in rows])
    for w in flights[0]:
        print([(d["line"], d["error"], len(d["marks"])) for d in w["dividers"]])
    output = dict(
        axes=axes,
        nodes=nodes,
        platforms=platforms,
        points=furniture(),
        current=flights[0],
        prior=flights[1:],
    )
    path = Path("core/juan-carlos.json")
    text = json.dumps(output, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)


if __name__ == "__main__":
    main()
