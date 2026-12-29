"""Parking paint south of Guillermo Santana Rivero. Local Pilar frame, EPSG 4083."""

import json
from pathlib import Path
import sys
import numpy as np
import osmium as osm
from pilar import Survey, anchor, source, peaks, rounded

origin = 14.10 + 12.13j
yaw = 0.916
bearing = np.exp(1j * yaw)


def connection():
    aisle = 158895458
    street = 190433498
    roads = {}
    for way in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_filter(osm.filter.EntityFilter(osm.osm.WAY))
        .with_filter(osm.filter.IdFilter([aisle, street]))
    ):
        roads[way.id] = [p.ref for p in way.nodes]
        if way.id == aisle:
            assert way.tags["oneway"] == "no" and way.tags["service"] == "parking_aisle"
    assert roads[aisle][-1] == roads[street][3]
    return dict(way=aisle, connection=roads[aisle][-1])


def dividers(img, start, end, bands):
    # A car masks the head of many Ts. Search the last metre independently.
    u = np.arange(start - 0.5, end + 0.51, 0.025)
    hits = []
    for lo, hi in bands:
        grid = img.grid(u, np.arange(lo, hi, 0.05), anchor + origin, bearing)
        profile = np.median(grid.mean(0), axis=1)
        hits.extend(
            peaks(
                u,
                profile,
                prominence=32,
                width=(3, 16),
                distance=38,
                wlen=43,
                rel_height=0.36,
            )
        )
    # Assign at most one narrow crest to each expected station. The first
    # two slots in the long row differ from the main run. Don't fit them.
    stations = np.arange(start, end + 0.1, 2.5)
    points = []
    for station in stations:
        group = [p for p in hits if abs(station - p[0]) < 0.29]
        if group:
            x, w, _ = max(group, key=lambda p: p[2])
            points.append([x, w])
    return points


def extract():
    data = connection()
    imgs = [Survey("diego-palmas" + n + ".jpg", 0.1) for n in ("", "21", "18")]
    rows = []
    for start, end, bands in [
        (6.8, 79.3, [(0.15, 4.35), (3.45, 4.29)]),
        (43.7, 73.7, [(-11, -6.7), (-7.52, -6.56)]),
        (21.65, 31.65, [(20, 25.9), (23.9, 25.72)]),
    ]:
        flights = [dividers(i, start, end, bands) for i in imgs]
        # Never move a current line to match older paint. Retain the
        # historical candidate counts separately, including zero matches.
        xs, widths = np.array(flights[0]).T
        slots = np.rint((xs - start) / 2.5)
        step, base = np.polyfit(slots, xs, 1)
        good = abs(xs - base - step * slots) < 0.14
        slots, xs, widths = slots[good], xs[good], widths[good]
        step, base = np.polyfit(slots, xs, 1)
        residual = xs - base - step * slots
        assert 2.42 < step < 2.56 and abs(residual).max() < 0.14
        rows.append(
            dict(
                observed=xs.tolist(),
                peakWidth=np.median(widths),
                earlier=[len(p) for p in flights[1:]],
                scatter=np.std(residual),
                step=step,
                first=base,
                count=int(round((end - start) / 2.5)) + 1,
            )
        )
    assert all(len(r["observed"]) >= n for r, n in zip(rows, [22, 8, 3]))
    data.update(origin=[origin.real, origin.imag], yaw=yaw, rows=rows)
    return rounded(data)


if __name__ == "__main__":
    text = json.dumps(extract(), sort_keys=True, separators=(",", ":")) + "\n"
    path = Path("core/donante.json")
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
    print(text.strip())
