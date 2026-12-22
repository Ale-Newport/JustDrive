"""Measure the three housing blocks and parking lane east of Juan Pablo II."""

import gzip
import json
from pathlib import Path

import numpy as np
from pyproj import Transformer
import shapely as sh
from scipy import ndimage as ndi
from scipy.signal import find_peaks

from city import buildings
from parque import source, north, axis
from patios import read


def frame(points):
    local = (points - north) / axis
    return np.column_stack([local.real, -local.imag])


def footprints():
    rows = json.loads(
        gzip.decompress(Path("public/world/tiles/45_11.bin").read_bytes())
    )
    result = []
    for row in rows:
        if len(row) != 73 or row[0] != 124:
            continue
        p = sh.Polygon(frame((np.array(row[1::2]) + 1j * np.array(row[2::2])) / 10))
        if 28 < p.centroid.x < 127 and 21 < p.centroid.y < 24:
            result.append((row, p, {}))
    assert len(result) == 3
    return sorted(result, key=lambda r: r[0][2])


def sections(homes):
    transform = Transformer.from_crs(32628, 4083, always_xy=True).transform
    for points, h in buildings(source("palmas.json", "35017.zip")):
        if not (455760 < points[0, 0] < 455950 and 3108450 < points[0, 1] < 3108750):
            continue
        x, y = transform(points[:, 0], points[:, 1])
        part = sh.Polygon(frame((x - 410000) + 1j * (3120000 - y)))
        for _, outline, layers in homes:
            if part.intersection(outline).area >= 1:
                assert h not in layers and h in (1, 3, 4)
                layers[h] = part
    for _, outline, layers in homes:
        merged = sh.union_all(list(layers.values()))
        assert (
            len(layers) == 3 and merged.intersection(outline).area > 0.96 * outline.area
        )
        assert outline.contains(layers[1]) and 37 < layers[1].area < 41


def ortho(station, q, year):
    p = north + axis * (station + 1j * q)
    dest = np.zeros(p.shape)
    for region, x, z in [("central", 45720, 11110), ("sur", 45740, 11400)]:
        mask = p.imag < 11402 if region == "central" else p.imag >= 11402
        gray = read("north.json", "hoya-" + region + year + ".jpg").mean(axis=0)
        dest[mask] = ndi.map_coordinates(
            gray, [(p.imag[mask] - z) * 5 - 0.5, (p.real[mask] - x) * 5 - 0.5], order=1
        )
    return dest


def bright(roof, gray, u, e):
    # Candidate small roof fittings. Exclude parapets, terraces and light wells.
    labels, _ = ndi.label(
        (gray > 210) & sh.contains_xy(roof.buffer(-0.65), u[None, :], e[:, None])
    )
    result = []
    for i, window in enumerate(ndi.find_objects(labels)):
        m = labels[window] == i + 1
        if 13 <= m.sum() <= 52:
            j, k = ndi.center_of_mass(m)
            result.append([u[window[1].start] + k * 0.1, e[window[0].start] + j * 0.1])
    return np.array(result)


def register(a, b, roof):
    # Parallax on upper floors differs between flights. Estimate a common
    # translation by consensus, then retain only mutual, isolated matches.
    delta = b[None, :, :] - a[:, None, :]
    gap = np.linalg.norm(delta, axis=2)
    candidates = delta[gap < 3]
    best = max(
        candidates, key=lambda d: np.sum(np.linalg.norm(candidates - d, axis=1) < 0.25)
    )
    close = candidates[np.linalg.norm(candidates - best, axis=1) < 0.25]
    shift = np.median(close, axis=0)
    error = np.linalg.norm(delta - shift, axis=2)
    # Centre the detected pattern on the four-storey frontage. The absolute
    # projected positions remain estimates, especially along the street.
    mid = (roof.bounds[0] + roof.bounds[2]) / 2
    west = a[(a[:, 1] > 17.55) & (a[:, 1] < 18.1), 0]
    assert 28 < np.ptp(west) < 31
    adjust = mid - (west.min() + west.max()) / 2
    matches = []
    for i, j in enumerate(error.argmin(axis=1)):
        if error[i, j] < 0.32 and error[:, j].argmin() == i:
            xy = (a[i] + b[j] - shift) * 0.5 + [adjust, 0]
            if roof.buffer(-0.5).contains(sh.Point(xy)):
                matches.append(xy.round(2).tolist())
    assert len(matches) >= 12
    print(
        len(matches),
        "remates, desplazamiento entre vuelos",
        shift.round(2),
        "ajuste longitudinal",
        round(adjust, 2),
    )
    return matches


def housing():
    homes = footprints()
    sections(homes)
    u = np.arange(100, 1450) / 10
    e = np.arange(90, 370) / 10
    images = [ortho(u[None, :], -e[:, None], year) for year in ("21", "")]
    result = []
    for row, _, layers in homes:
        roof = layers[4]
        points = [bright(roof, img, u, e) for img in images]
        caps = register(*points, roof)

        def ring(h):
            return np.array(layers[h].exterior.coords)[:-1].round(2).tolist()

        result.append(
            dict(ring=row, well=ring(1), terrace=ring(3), roof=ring(4), caps=caps)
        )
        print("m² por altura", [round(layers[h].area, 1) for h in (1, 3, 4)])
    return result


def road():
    u = np.arange(2050) / 10
    q = np.arange(-45, 6) / 10
    gray = ortho(u[None, :], q[:, None], "21")

    def profile(offset):
        i = np.abs(q - offset).argmin()
        return ndi.gaussian_filter1d(
            gray[i - 2 : i + 3].max(0)
            - 0.5 * (gray[i - 6 : i - 4].mean(0) + gray[i + 5 : i + 7].mean(0)),
            1.6,
        )

    # Use the clearer 2021 exposure for the parking lane. Do not extrapolate
    # through vehicles, side entrances or the bars at either pedestrian crossing.
    trace = profile(-3.45)
    hits, props = find_peaks(
        trace, height=24, distance=14, prominence=16, width=(4, 16)
    )
    marks = []
    for j, k in enumerate(hits):
        if not 10 < u[k] < 203 or not any(
            17 <= abs(hits[h] - k) <= 25 for h in (j - 1, j + 1) if 0 <= h < len(hits)
        ):
            continue
        centre = gray[8:14, k - 3 : k + 4].mean(axis=1).argmax() + 8
        length = round(float(np.clip(props["widths"][j] * 0.1, 0.68, 1.22)), 2)
        marks.append(
            [round(u[k] - length * 0.5, 2), round(u[k] + length * 0.5, 2), q[centre]]
        )
    assert len(marks) > 65
    centres = []
    for lo, hi in [(42, 45), (73, 76)]:
        # Midpoints of the bright extents of the two ovals in both axes.
        i = (u >= lo) & (u < hi)
        ring = gray[16:36, i]
        a, b = np.where(ring > 152)
        assert np.ptp(b) >= 18
        centres.append(
            [
                round(lo + (b.min() + b.max()) * 0.05, 2),
                round(q[16] + (a.min() + a.max()) * 0.05, 2),
            ]
        )
    # Join the previously surveyed south centre line. Interpolate worn sections.
    signal = profile(-0.4)
    assert np.mean(signal[700:910]) > 42 and np.mean(signal[1270:1400]) > 25
    print(len(marks), "trazos, óvalos", centres)
    return dict(marks=marks, ovals=centres)


if __name__ == "__main__":
    result = dict(homes=housing(), **road())
    Path("core/homes.json").write_text(json.dumps(result, separators=(",", ":")) + "\n")
