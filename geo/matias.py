"""Measure the Arena track and the three crossings in the local road frame."""

import json
from pathlib import Path

import numpy as np
import osmium as osm
from pyproj import Transformer
from scipy.ndimage import map_coordinates

from arena_marks import survey
from parque import source
from patios import read

road = 822224350
crossing = 4275735105
track_way = 756948385
wall = 834348985
buildings = [
    834348960,
    834348982,
    834348983,
    834349092,
    834349093,
    834349094,
    834349095,
    834349097,
    834349124,
    834349125,
    834349147,
]
features = [
    wall,
    1299806910,
    1046957684,
    1046957685,
    1046957686,
    1046957687,
    1214576057,
    1299806909,
]
# Search windows chosen on PNOA. Each contains the two red half-lanes
# and a pale dashed line. Avoid taking the garden for part of the track.
profiles = [
    (46, 10.8),
    (51, 9.2),
    (54, 8.8),
    (60, 7.7),
    (69, 7.5),
    (95, 7.5),
    (142, 7.5),
    (171, 7.5),
    (180, 7.5),
    (185, 7.8),
    (194, 8.6),
    (203, 9.5),
    (212, 10.2),
    (221, 10.5),
    (240, 10.6),
    (258, 10.6),
    (263, 10.6),
    (307, 6.5),
    (314, 6.0),
    (324, 6.0),
    (341, 6.1),
    (354, 6.2),
    (375, 6.3),
    (420, 6.7),
    (460, 7.1),
    (470, 7.1),
    (490, 6.7),
    (505, 5.8),
    (523, 4.2),
    (540, 2.2),
]


def extract():
    transform = Transformer.from_crs(4326, 4083, always_xy=True).transform
    paths = {}
    nodes = []
    for w in (
        osm.FileProcessor(
            source("sources.json", "canarias.pbf"), osm.osm.NODE | osm.osm.WAY
        )
        .with_locations()
        .with_filter(osm.filter.IdFilter(features + buildings + [road, track_way]))
    ):
        if not w.is_way():
            continue

        def position(pt):
            x, y = transform(pt.lon, pt.lat)
            return complex(round(x - 410000, 1), round(3120000 - y, 1))

        paths[w.id] = [position(n) for n in w.nodes]
        if w.id == track_way:
            assert (
                w.tags.get("segregated") == "yes"
                and w.tags.get("cycleway:oneway") == "no"
            )
        if w.id == road:
            nodes = [n.ref for n in w.nodes]
            assert [nodes[i] for i in [3, 4, 8]] == [2927179394, crossing, 2927179400]
            assert w.nodes[4].ref == crossing and w.tags["lanes"] == "2"
            assert w.tags.get("cycleway:left:oneway") == "no"
            assert w.tags.get("maxspeed") == "40"
    a, b = paths[road][3:5]
    assert a == 44966.4 + 11725.5j and b == 45018 + 11393.5j
    axis = (b - a) / abs(b - a)

    def pair(p):
        return [round(p.real, 2), round(p.imag, 2)]

    outlines = {str(i): [pair((p - a) / axis) for p in paths[i]] for i in features}

    rgb = read("north.json", "matias.jpg")
    assert rgb.shape == (3, 3650, 2000)

    def sample(u, v):
        p = a + axis * (u[:, None] + 1j * v)
        at = [(p.imag - 11110) * 5 - 0.5, (p.real - 44882) * 5 - 0.5]
        return np.array([map_coordinates(c, at, order=1) for c in rgb])

    path = [(p - a) / axis for p in paths[track_way][16:25]]
    track = []
    widths = []
    for u, q in profiles:
        v = q + np.arange(-12, 13) / 10
        r, g, _ = np.median(sample(u + np.arange(-8, 9) * 0.2, v), axis=1)
        red = (r - g > 14) & (r > 77) & (g < 126)
        values = v[red]
        assert len(values) >= 11, (u, values)
        lo, hi = values[0], values[-1]
        assert 1.55 < hi - lo < 2.5
        widths.append(hi - lo)
        track.append([u, round((lo + hi) / 2, 2)])
    markings = survey(paths[road], rgb, track, nodes)
    # Independent comparison at the nine OSM nodes on the western frontage.
    errors = [abs(p.imag - np.interp(p.real, *zip(*track))) for p in path]
    print("OSM nodes", len(path), "max deviation (m)", max(errors))
    assert max(errors) < 1.45
    width = round(float(np.median(widths)), 2)
    u = np.arange(3300, 3421) / 10
    v = np.arange(-33, 38) / 10
    gray = sample(u, v).mean(axis=0)
    rows = u[(gray > 152).sum(axis=1) > 21]
    assert 3.7 < np.ptp(rows) < 4.4
    cols = v[gray[(u >= 335) & (u <= 337)].mean(axis=0) > 166]
    bands = np.split(cols, np.where(np.diff(cols) > 0.17)[0] + 1)
    centres = [round(float(row.mean()), 2) for row in bands if len(row) > 2]
    assert len(centres) == 7 and np.allclose(np.diff(centres), 1, atol=0.12)
    middle = markings["crossings"][1]
    assert np.allclose([q for q, _ in middle["stripes"]], centres, atol=0.15)
    assert abs(middle["u"] + middle["lo"] - rows.min()) < 0.25
    assert abs(middle["u"] + middle["hi"] - rows.max()) < 0.25
    print("Station", abs(b - a), "width", width, "track", track)
    # Dark, nearly neutral surface between the northern forecourt and gardens.
    # Retain only the uninterrupted span away from palms and cast shadows.
    q = np.arange(60, 140, 0.5)
    r, g, blue = sample(np.arange(524, 550, 2), q)
    mask = (
        (np.maximum.reduce([r, g, blue]) < 130)
        & (np.abs(r - g) < 12)
        & (np.abs(r - blue) < 16)
    )
    band = q[mask.mean(axis=0) > 0.8]
    assert 70 <= band[0] <= 73 and 128 <= band[-1] <= 131
    print("Northern court", band[0], band[-1])
    return dict(
        rows=[
            [round(d * 10) for p in paths[key][:-1] for d in (p.real, p.imag)]
            for key in buildings
        ],
        north=[band[0].item(), band[-1].item()],
        west=[round(d * 10) for p in paths[wall][:-1] for d in (p.real, p.imag)],
        way=road,
        bike=track_way,
        start=pair(a),
        end=pair(b),
        track=track,
        markings=markings,
        width=width,
        paths=outlines,
    )


if __name__ == "__main__":
    data = extract()
    Path("core/matias.json").write_text(json.dumps(data, sort_keys=True) + "\n")
