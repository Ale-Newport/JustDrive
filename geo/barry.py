"""Cruce con Doctor Julio Barry Rodríguez. Ejes locales de Virgen del Pilar."""

import json
from pathlib import Path
import sys
import numpy as np
import osmium as osm
from pyproj import Transformer
from central_walk import Survey
from parque import source
from pilar import anchor
from pilar_west import bands

pilar, barry, bend = 231532686, 159554250, 1327124568
junction, stop = 1716712272, 13591443813
east, west = 1716712127, 4281948329


def controls():
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    coords, ways = {}, {}
    ids = [pilar, barry, bend, junction, stop, east, west]
    for o in osm.FileProcessor(source("sources.json", "canarias.pbf")).with_filter(
        osm.filter.IdFilter(ids)
    ):
        if o.is_way():
            assert o.tags["oneway"] == "no" and o.tags["lanes"] == "2"
            assert o.tags["maxspeed"] == ("30" if o.id == pilar else "40")
            ways[o.id] = [n.ref for n in o.nodes]
        elif o.is_node():
            if o.id in (east, west):
                assert o.tags["highway"] == "crossing"
                assert o.tags["crossing"] == "uncontrolled"
                assert o.tags["tactile_paving"] == "yes"
            if o.id == stop:
                assert o.tags["highway"] == "stop" and o.tags["direction"] == "backward"
            x, y = tr(o.location.lon, o.location.lat)
            coords[o.id] = [round(x - 456365.48, 3), round(3109871.40 - y, 3)]
    assert ways[barry][:3] == [junction, stop, west]
    assert ways[pilar][-4] == east
    assert ways[pilar][-1] == ways[bend][0] == junction
    assert len(coords) == 4
    return coords


def zebra(img, point, seed, half):
    # Fit the rotation against the approximately one-metre transverse repeat.
    def score(yaw):
        m = img.grid(
            np.arange(-10, 11) * 0.1, np.arange(-32, 33) * 0.1, point, np.exp(1j * yaw)
        ).mean((0, 1))
        return abs(np.dot(m - m.mean(), np.exp(1j * np.pi * np.arange(len(m)) / 5)))

    yaw = round(float(max(np.arange(seed - 0.23, seed + 0.231, 0.005), key=score)), 3)
    a = img.grid(
        np.arange(-60, 61) * 0.1, np.arange(-60, 61) * 0.1, point, np.exp(1j * yaw)
    ).mean(0)
    stripes = []
    for lo, hi in bands(np.median(a[50:71], axis=0), -6.05, 148):
        if abs(lo + hi) / 2 >= half or not 0.15 < hi - lo < 0.92:
            continue
        j = round((lo + hi) * 5 + 60)
        # Keep a null result rather than bridging shadows on the current flight.
        ends = next(
            (
                [u, v]
                for u, v in bands(np.median(a[:, j - 1 : j + 2], axis=1), -6.05, 147)
                if u < -1.6 and v > 1.25 and 3.65 < v - u < 4.5
            ),
            None,
        )
        stripes.append([round((lo + hi) / 2, 2), round(hi - lo, 2), ends])
    bars = []
    if half == 3:
        # Only part of each approach stripe remains bright in the current flight.
        for side in (1, -1):
            area = a[:, 60 + side * np.arange(4, 27)]
            row = []
            for j, profile in enumerate(area.T):
                for lo, hi in bands(profile, -6.05, 145):
                    if -4.65 < side * (lo + hi) / 2 < -3.25 and 0.14 < hi - lo < 1:
                        row.append([lo, hi, side * (j + 4) * 0.1])
            assert len(row) >= 5
            bars.append(
                dict(
                    count=len(row),
                    span=np.median(row, axis=0)[:2].round(2).tolist(),
                    lateral=np.round(
                        [min(s[2] for s in row), max(s[2] for s in row)], 2
                    ).tolist(),
                )
            )
    return dict(yaw=yaw, stripes=stripes, bars=bars)


def line(img, point):
    # Positive u follows the reverse direction of the way, towards the junction.
    a = img.grid(
        np.arange(-65, 66) * 0.1, np.arange(-60, 61) * 0.1, point, np.exp(0.574j)
    ).mean(0)
    found = []
    for side in (1, -1):
        hits = []
        for profile in a[:, 60 + side * np.arange(4, 27)].T:
            for lo, hi in bands(profile, -6.55, 145):
                if 2.8 < lo < 4.2 and 0.15 < hi - lo < 1.1:
                    hits.append([lo, hi])
                    break
        found.append(hits)
    assert len(found[0]) == 23 and len(found[1]) <= 2
    ends = next(
        (
            [lo, hi]
            for lo, hi in bands(np.median(a[100:104], axis=0), -6.05, 145)
            if -0.3 < lo < 0.3 and 3 < hi < 4
        ),
        None,
    )
    return dict(
        span=np.median(found[0], axis=0).round(2).tolist(),
        lateral=ends,
        profiles=[len(r) for r in found],
    )


def play_lines(img):
    # The long sides face the strip of palms and the neighbouring block.
    # Measure each bright peak relative to a pair of flanking profiles.
    start = anchor + complex(-244.48, -43.8)
    yaw = 0.536
    u, q = np.arange(-12, 236) * 0.1, np.arange(-12, 161) * 0.1
    field = img.grid(u, q, start, np.exp(yaw * 1j)).mean(0)

    def peak(values, axis, runs, guess):
        samples = np.concatenate([values[:, a:b] for a, b in runs], axis=1)
        ids = np.where(abs(axis - guess) < 0.44)[0]
        contrast = samples[ids] - (samples[ids + 3] + samples[ids - 3]) / 2
        scores = np.median(contrast, axis=1)
        j = scores.argmax()
        return [round(float(axis[ids[j]]), 2), round(float(scores[j]), 1)]

    return dict(
        along=[peak(field, u, [(16, 59), (113, 144)], g) for g in (0, 11, 22)],
        across=[peak(field.T, q, [(22, 111)], g) for g in (0, 15)],
        boxes=[
            [
                peak(field, u, [(69, 103)], x),
                *(peak(field.T, q, [(lo, hi)], g) for g in (5, 9.5)),
            ]
            for x, lo, hi in [(2.6, 15, 36), (19.6, 211, 231)]
        ],
    )


def scrub(img):
    # Dark patches in loose ground. Within the lot, separated from
    # the retaining wall and the shadow of the residential block.
    import shapely as sh

    lot = sh.Polygon(
        [
            (-300, -85),
            (-248, -85),
            (-265, -60),
            (-269, -60),
            (-280, -66),
            (-295, -74),
            (-300, -77),
        ]
    )
    bank = sh.Polygon(
        [
            (-306, -58),
            (-300, -54),
            (-292, -48.9),
            (-287, -45.9),
            (-280, -41.8),
            (-282, -39.4),
            (-291, -44.3),
            (-298, -48.6),
            (-307, -53.7),
        ]
    )
    xx, zz = np.arange(-307, -248), np.arange(-85, -39)
    values = img.grid(
        xx[0] + np.arange(xx.size * 10) / 10 + 0.05,
        zz[0] + np.arange(zz.size * 10) / 10 + 0.05,
        anchor,
        1,
    ).mean(0)
    fraction = (values < 90).reshape(xx.size, 10, zz.size, 10).mean((1, 3))
    inside = sh.contains_xy(lot.union(bank), xx[:, None] + 0.5, zz[None, :] + 0.5)
    return [
        [int(xx[i]), int(zz[j]), round(100 * float(fraction[i, j]))]
        for i, j in np.argwhere(inside & (fraction >= 0.24))
    ]


def measure():
    coords = controls()
    flights = []
    for tag in ("", "21", "18"):
        img = Survey("reina-oeste" + tag + ".jpg", 0.1)
        crossings = [
            zebra(img, anchor + complex(*coords[node]), yaw, half)
            for node, yaw, half in [(east, 2.39, 4.5), (west, 0.543, 3)]
        ]
        assert [len(c["stripes"]) for c in crossings] == [9, 6]
        if tag == "21":
            assert all(e for c in crossings for _, _, e in c["stripes"])
        bar = line(img, anchor + complex(*coords[stop]))
        assert tag == "18" or bar["lateral"]
        court = play_lines(img)
        if not tag:
            patches = scrub(img)
        flights.append(dict(crossings=crossings, bar=bar, court=court))
    return dict(
        ways=[pilar, barry],
        nodes=[east, west],
        stop=stop,
        points=[coords[n] for n in (east, west, stop, junction)],
        flights=flights,
        scrub=patches,
    )


if __name__ == "__main__":
    data = measure()
    path = Path("core/barry.json")
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
    for f in data["flights"]:
        print(
            [
                (c["yaw"], len(c["stripes"]), sum(bool(s[2]) for s in c["stripes"]))
                for c in f["crossings"]
            ],
            f["crossings"][1]["bars"],
            f["bar"],
            f["court"],
        )
