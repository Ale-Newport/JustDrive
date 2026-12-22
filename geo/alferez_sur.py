"""Reconstruct the southern approach of Alférez Provisional above Hoya."""

import gzip
import json
from pathlib import Path
import numpy as np
from pyproj import Transformer
from scipy import ndimage as ndi
from scipy.signal import find_peaks, correlate
import shapely as sh
import osmium as osm
from city import buildings
from parque import source
from patios import read

road = 158805039
house = 935899176
crossing = 1709357613
knots = np.array(
    [
        45953.7 + 11333.4j,
        45940 + 11419.4j,
        45928.5 + 11513.6j,
        45921.3 + 11549.6j,
        45912.5 + 11580.7j,
        45905.1 + 11600.7j,
    ]
)
dist = np.r_[0, np.cumsum(abs(np.diff(knots)))]
u = np.arange(-100, 2670) / 10
q = np.arange(-180, 181) / 20


def anchors():
    tr = Transformer.from_crs(4326, 4083, always_xy=True).transform
    seen = {}
    for w in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter([road, house, crossing]))
    ):
        if w.is_node() and w.id == crossing:
            assert w.tags.get("highway") == "crossing"
            seen[crossing] = True
        if not w.is_way() or w.id not in (road, house):
            continue

        def position(pt):
            x, y = tr(pt.lon, pt.lat)
            return round(x - 410000, 1) + 1j * round(3120000 - y, 1)

        pts = np.array([position(pt) for pt in w.nodes])
        if w.id == road:
            start = np.argmin(abs(pts - knots[0]))
            assert list(w.nodes)[start + 4].ref == crossing
            assert np.max(abs(pts[start : start + len(knots)] - knots)) < 0.01
            assert w.tags.get("maxspeed") == "40"
            seen[road] = True
        else:
            assert w.is_closed() and w.tags.get("building:levels") == "1"
            xy = np.column_stack((pts.real[:-1], pts.imag[:-1]))
            row = [31, *(xy * 10).round().astype(int).flatten().tolist()]
            assert row in json.loads(
                gzip.decompress(Path("public/world/tiles/45_11.bin").read_bytes())
            )
            seen[house] = row
    assert len(seen) == 3
    return seen[house]


def project(d, side):
    k = np.clip(np.searchsorted(dist, d, side="right") - 1, 0, len(dist) - 2)
    return knots[k] + (knots[k + 1] - knots[k]) / (dist[k + 1] - dist[k]) * (
        d - dist[k] + 1j * side
    )


def contrast(a, sigma=1.35, shift=9):
    w = ndi.gaussian_filter1d(a, sigma, axis=-1)
    return w - np.maximum(np.roll(w, shift, axis=-1), np.roll(w, -shift, axis=-1))


def south_paint(axis):
    """Test both dates on a single tangent through the bend at the OSM node."""

    # Project onto the fitted centreline in core/alferez-sur.ts. The old
    # extraction changed basis half way through this crossing.
    def centre(d):
        t = d + np.arange(-15, 16)
        offsets = np.interp(t, np.arange(len(axis)) * 5, axis)
        return np.average(
            project(t, offsets), weights=np.exp(-0.5 * ((t - d) / 5) ** 2)
        )

    anchor = 251.55
    origin = centre(anchor)
    tangent = centre(anchor + 0.1) - centre(anchor - 0.1)
    tangent /= abs(tangent)
    lateral = np.arange(-232, 233) / 40
    inner = np.arange(-9, 10)[:, None] / 5
    outer = np.r_[np.arange(-19, -11), np.arange(12, 20)][:, None] / 5

    def inspect(year):
        photo = read("north.json", "alferez-sur" + year + ".jpg").mean(axis=0)

        def sample(t, side):
            world = origin + tangent * (t + 1j * side)
            p = (world - 45868 - 11305j) * 5 - 0.5 - 0.5j
            return ndi.map_coordinates(photo, [p.imag, p.real], order=1)

        # Estimate a local lateral registration from the approach and
        # departure stripes, without using the crossing bars themselves.
        gate = np.arange(-26, 27) / 40
        estimates = []
        for sign in (-1, 1):
            t = sign * np.arange(23, 41)[:, None] / 5
            v = sample(t, gate) - np.maximum(
                sample(t, gate - 0.43), sample(t, gate + 0.43)
            )
            score = v.mean(axis=0)
            assert score.max() > 5
            estimates.append(gate[score.argmax()])
        shift = np.mean(estimates)
        mean = sample(inner, lateral).mean(axis=0)
        hits, props = find_peaks(mean, prominence=22, distance=30, width=(14, 28))
        keep = abs(lateral[hits] - shift) <= 5.2
        peaks = lateral[hits[keep]]

        def diff(d):
            return sample(d, peaks) - 0.5 * (
                sample(d, peaks - 0.5) + sample(d, peaks + 0.5)
            )

        # Require a local peak both across and along the street. A
        # continuous kerb or edge line also shows up outside the crossing.
        centre_hits = (diff(inner) >= 16).sum(axis=0)
        advantage = diff(inner).mean(axis=0) - diff(outer).mean(axis=0)
        valid = (centre_hits >= 15) & (advantage >= 25)
        offsets = peaks[valid] - shift
        widths = props["widths"][keep][valid] / 40
        assert np.max(abs(np.diff(offsets) - 1)) < 0.08
        print("south", year or "MA", estimates, "hits", centre_hits[valid])
        print(
            "offsets",
            offsets,
            "widths",
            widths.round(3),
            "contrast",
            advantage[valid].round(1),
        )
        return [
            [round(float(c), 2), round(float(w), 2)] for c, w in zip(offsets, widths)
        ]

    old = inspect("21")
    recent = inspect("")
    assert len(old) == 10 and len(recent) == 11
    return recent


def survey():
    photos = [
        read("north.json", "alferez-sur" + yr + ".jpg").mean(axis=0)
        for yr in ["21", ""]
    ]

    def picture(offset):
        p = (project(u[:, None], offset + q[None, :]) - 45868 - 11305j) * 5 - (
            0.5 + 0.5j
        )
        return np.array(
            [ndi.map_coordinates(im, [p.imag, p.real], order=1) for im in photos]
        )

    # Locate the centre stripe by contrast against both flanks, independently
    # per flight. Retain the 2021 position under heavy tree and building shade.
    c = np.clip(contrast(picture(0)) - 7, 0, 45)
    valid = abs(q + 0.18) < 0.56
    st = np.arange(0, 263, 5)
    ofs = np.array(
        [
            q[valid][
                np.argmax(c[:, abs(u - v) < 2.66, :][:, :, valid].sum(axis=1), axis=1)
            ]
            for v in st
        ]
    )
    keep = abs(ofs[:, 0] - ofs[:, 1]) <= 0.18
    print("axis", len(st), keep.sum(), np.median(abs(ofs[:, 0] - ofs[:, 1])))
    assert keep.sum() >= 45
    side = np.interp(u, st, ofs[:, 0])
    stripe = picture(side[:, None])
    gutters = []
    widths = []
    marks = []
    for j, r, reference in [(0, -1, -3.15), (1, 1, 3.3)]:
        raw = stripe[j]
        votes = []
        for start in range(0, 251, 20):
            for a in stripe[:, (u >= start) & (u < start + 20), :]:
                score = (r * ndi.gaussian_filter1d(a, 2, axis=1, order=1) > 4).sum(0)
                region = (r * q >= 5.1) & (r * q <= 6.1)
                if score[region].max() >= 65:
                    votes.append(abs(q[region][score[region].argmax()]))
        assert len(votes) > 7
        gutters.append(round(float(np.median(votes)), 2))
        w = contrast(raw, 1, 8)
        valid = (r * q >= 2.95) & (r * q <= 3.55)
        peak = q[valid][np.sum(w[:, valid] > 21, axis=0).argmax()]
        assert abs(peak - reference) < 0.11
        widths.append(float(peak))
        mask = ndi.gaussian_filter1d(w[:, abs(q - peak) <= 0.12].max(1), 1) > 13
        steps = np.diff(np.r_[0, mask, 0])
        candidates = []
        for a, b in zip(np.flatnonzero(steps == 1), np.flatnonzero(steps == -1)):
            mid = (u[a] + u[b - 1]) * 0.5
            if 12 < mid < 246 and abs(mid - 44) > 7 and 5 <= b - a <= 15:
                candidates.append([mid, (b - a) / 10])
        dashes = []
        for mid, length in candidates:
            if any(1.70 <= abs(v - mid) <= 2.37 for v, _ in candidates):
                dashes.append([round(float(mid), 2), length])
        print(
            "side",
            r,
            "gutters",
            len(votes),
            np.percentile(votes, [25, 50, 75]),
            "line",
            peak,
            "marks",
            len(dashes),
        )
        marks.append(dashes)
    raw = picture(0)
    # The upper crossing appears in MA only. Keep the eight unobscured
    # stripes instead of extrapolating behind the parked cars.
    zebra = []
    for j, start, end, limit, n in [
        (1, 41, 46.6, 45, 8),
        (0, 249.6, 253.55, 105, 10),
        (1, 249.65, 253.3, 25, 11),
    ]:
        mean = raw[j, (u > start) & (u < end)].mean(axis=0)
        hits, _ = find_peaks(mean, prominence=limit, width=(4, 16), distance=13)
        hits = q[hits[abs(q[hits]) < 5.3]]
        print("zebra", j, hits)
        assert len(hits) == n and np.max(np.abs(np.diff(hits) - 1)) <= 0.08
        zebra.append(hits.tolist())
    # Longitudinal contrast on the approaches. A speed roundel also gives
    # a peak, so keep broad bright strokes only in the inspected windows.
    bands = []
    for r, windows in [
        (-1, [51.5, 67.5, 82.5, 98, 113.4, 128.9, 255.7]),
        (1, [39.1, 202.1, 217.6, 247.2]),
    ]:
        a = ndi.gaussian_filter1d(
            stripe[1][:, (q * r > 0.45) & (q * r < 2.75)], 1.05, axis=0
        )
        c = a - np.maximum(np.roll(a, 6, axis=0), np.roll(a, -6, axis=0))
        score = np.clip(c, 0, 85).mean(1)
        for v in windows:
            gate = np.flatnonzero(abs(u - v) < 1.1)
            k = gate[np.argmax(score[gate])]
            assert score[k] > 20 and abs(u[k] - v) < 0.28
            bands.append([float(u[k]), r])
    result = dict(
        way=road,
        node=crossing,
        knots=[[p.real, p.imag] for p in knots],
        axis=[
            round(float(row.mean() if valid else row[0]), 3)
            for row, valid in zip(ofs, keep)
        ],
        paired=np.flatnonzero(keep).tolist(),
        curbs=gutters,
        side=widths,
        marks=marks,
        zebra=zebra,
        bands=bands,
    )
    result["southPaint"] = south_paint(result["axis"])
    return result


def roof_colors(parts):
    # Compare warm red roof patches to the projected union, without moving
    # the facade footprints to follow displaced roofs in the photographs.
    group = sh.union_all([p for p, h in parts if h >= 3])
    x, z = np.meshgrid(45740.1 + np.arange(1000) * 0.2, 11400.1 + np.arange(1200) * 0.2)
    cut = np.s_[410:738, 561:938]
    x, z = x[cut], z[cut]
    inside = sh.contains_xy(group, x, z)
    for yr in ["21", ""]:
        rgb = read("north.json", "hoya-sur" + yr + ".jpg").astype(float)
        r, g, b = [v[cut] for v in rgb]
        warm = (r - g > 21) & (r > 97) & (b < g + 13)
        c = correlate(
            warm.astype(float), inside.astype(float), mode="same", method="fft"
        )
        i, j = np.array(np.unravel_index(c.argmax(), c.shape)) - np.array(c.shape) // 2
        share = np.sum(inside & warm) / inside.sum()
        print(
            "roof",
            yr or "ma",
            share,
            "best offset",
            j * 0.2,
            i * 0.2,
            c.max() / inside.sum(),
        )
        assert share > 0.6 and max(abs(i), abs(j)) <= 9


def blocks(row):
    outline = sh.Polygon(np.reshape(row[1:], (-1, 2)) / 10)
    tr = Transformer.from_crs(32628, 4083, always_xy=True).transform
    parts = []
    for pts, h in buildings(source("palmas.json", "35017.zip")):
        if not (455845 < pts[0, 0] < 455960 and 3108410 < pts[0, 1] < 3108560):
            continue
        x, y = tr(pts[:, 0], pts[:, 1])
        part = sh.Polygon(np.column_stack((x - 410000, 3120000 - y)))
        if not part.is_valid or part.intersection(outline).area < 1:
            continue
        assert part.intersection(outline).area > 0.98 * part.area
        parts.append((part, h))
    merged = sh.union_all([p for p, h in parts])
    print("block", outline.area, merged.area, merged.intersection(outline).area)
    assert abs(sum(p.area for p, h in parts) - merged.area) < 0.001
    assert merged.intersection(outline).area > 0.96 * outline.area
    assert sorted(h for p, h in parts) == [1, 1, 1, 2, 2, 3, 4, 4, 5]
    roof_colors(parts)
    origin = np.array([45890, 11510])
    return dict(
        id=house, source=row, origin=origin.tolist(), parts=wall_rings(parts, origin)
    )


def wall_rings(parts, origin):
    # Node all shared edges before writing. An edge next to a higher
    # terrace needs no duplicate wall, and no window in the party wall.
    result = []
    for p, h in parts:
        assert not p.interiors
        pts = np.array(sh.orient_polygons(p).exterior.coords)
        rows = []
        for a, b in zip(pts, pts[1:]):
            if np.linalg.norm(b - a) < 0.01:
                continue
            edge = sh.LineString([a, b])
            cuts = [0, edge.length]
            for f, _ in parts:
                if f is p:
                    continue
                for v in sh.get_coordinates(edge.intersection(f.boundary)):
                    cuts.append(edge.project(sh.Point(v)))
            cuts = sorted(set(cuts))
            for start, end in zip(cuts, cuts[1:]):
                if end - start < 0.01:
                    continue
                mid = edge.interpolate(0.5 * (start + end))
                neighbor = next(
                    (k for f, k in parts if f is not p and f.distance(mid) < 0.003), 0
                )
                rows.append(
                    [
                        *(np.array(edge.interpolate(start).coords[0]) - origin)
                        .round(3)
                        .tolist(),
                        neighbor,
                    ]
                )
        result.append(dict(floors=h, ring=rows))
    return result


def traces():
    # A separate continuity fit uphill. Keep discontinuities if the two
    # images diverge by over a metre and there are no adjacent matches.
    from homes import ortho

    x = np.arange(420, 1220) / 10
    along = np.arange(1200, 1850) / 10
    photos = [ortho(along[:, None], -x[None, :], yr) for yr in ["21", ""]]

    def track(img, anchor, wlo, whi, lo, hi):
        rows = np.flatnonzero((along >= lo) & (along < hi))
        cols = np.arange((wlo - 42) * 10, (whi - 42) * 10 + 1, 10)
        field = ndi.gaussian_filter(img, (2.25, 4))[rows][:, cols]
        delta = along[rows, None] - along[rows]
        cost = np.where(abs(delta) <= 1.21, delta**2 * 9, np.inf)
        score = field[:, 0] - 80 * (along[rows] - anchor) ** 2
        prev = []
        for sample in field.T[1:]:
            options = score[None, :] - cost
            prev.append(options.argmax(axis=1))
            score = sample + options.max(axis=1)
        path = [score.argmax()]
        for back in reversed(prev):
            path.append(back[path[-1]])
        return along[rows[path[::-1]]]

    lines = []
    for args in [
        (161.7, 45, 79, 148, 166),
        (152, 80, 118, 147, 166),
        (136, 88, 119, 124, 141),
    ]:
        a, b = [track(im, *args) for im in photos]
        diff = np.abs(a - b)
        good = np.flatnonzero(diff <= 1.00001)
        print("upper trail", len(a), len(good), np.median(diff))
        for group in np.split(good, np.where(np.diff(good) > 2)[0] + 1):
            if len(group) < 4:
                continue
            line = np.arange(group[0], group[-1] + 1)
            stations = np.interp(line, group, (a[group] + b[group]) * 0.5)
            lines.append(
                [
                    int(args[1] + line[0]),
                    ndi.gaussian_filter1d(stations, 0.96).round(2).tolist(),
                    len(group),
                ]
            )
    return lines


if __name__ == "__main__":
    row = anchors()
    street = survey()
    block = blocks(row)
    block["traces"] = traces()
    for name, obj in [("alferez-sur", street), ("hoya-alta", block)]:
        Path("core/" + name + ".json").write_text(
            json.dumps(obj, separators=(",", ":")) + "\n"
        )
