"""Street-side paint and stepped housing opposite the stadium, pinned to lp-1."""

import gzip
import json
from pathlib import Path
import re
from zipfile import ZipFile

import numpy as np
from pyproj import Transformer
from scipy import ndimage as ndi
from scipy.signal import find_peaks
import shapely as sh

from fondos import fronts
from parque import source
from patios import read

plan = json.loads(Path("core/fondos.json").read_text())
origin = complex(*plan["start"])
delta = complex(*plan["end"]) - origin
axis = delta / abs(delta)
parcels = [sh.Polygon(plan["paths"][str(i)]) for i in fronts]


def profiles(year):
    data = read("north.json", "fondos" + year + ".jpg").mean(axis=0)
    assert data.shape == (3100, 1900)
    u = np.arange(2750) / 10
    q = np.arange(-120, 121) / 20
    xy = origin + axis * (
        u[:, None] + 1j * (q + plan["origin"] + plan["slope"] * u[:, None])
    )
    image = ndi.map_coordinates(
        data, [(xy.imag - 11380) * 5 - 0.5, (xy.real - 45110) * 5 - 0.5], order=1
    )

    def peak(side):
        band = np.abs(q - side) < 0.35
        streak = ndi.gaussian_filter1d(image[:, band], 1.3, axis=0)

        # Compare with the lane (60%) and parking (40%). A parked car can
        # hide a mark, so do not extrapolate a period through missing runs.
        def sample(offset):
            return image[:, np.abs(q - side + np.sign(side) * offset) < 0.14].mean(1)

        bg = 0.6 * sample(0.57) + 0.4 * sample(-0.57)
        score = streak.max(1) - ndi.gaussian_filter1d(bg, 1.3)
        idx, props = find_peaks(
            score, height=21, width=(3.5, 17), prominence=15, distance=11
        )
        return np.column_stack(
            [
                u[idx],
                q[band][streak[idx].argmax(1)],
                props["widths"] * 0.1,
                streak.max(1)[idx],
            ]
        )

    return peak(plan["widths"][1])


def bands():
    a, b, c = [profiles(y) for y in ("2018", "2021", "")]
    marks = []
    delta = (a[:, None, :2] - b[None, :, :2]) * [1, 1.12]
    dist = np.linalg.norm(delta, axis=2)
    i, j = np.where(dist < 0.435)
    assert len(set(i)) == len(i) == len(set(j))
    pairs = (a[i] + b[j]) * 0.5
    use = (pairs[:, 2] >= 0.5) & (pairs[:, 2] <= 1.35) & (pairs[:, 3] > 128)
    use &= np.abs(pairs[:, 1] - plan["widths"][1]) < 0.24
    stations = pairs[use]
    assert len(stations) == 92 and np.min(np.diff(stations[:, 0])) > 1.18
    count = 0
    for u, q, w, _ in stations:
        if np.min(np.linalg.norm(c[:, :2] - [u, q], axis=1)) < 0.435:
            count += 1
        marks.append([round(u - w / 2, 2), round(u + w / 2, 2), round(q, 2)])
    print(
        "East",
        len(pairs),
        "pairs",
        len(stations),
        "accepted",
        count,
        "latest peaks",
        np.median(stations[:, 1:3], axis=0),
    )
    return marks


def slant(year, toes):
    data = read("north.json", "fondos" + year + ".jpg").mean(axis=0)
    # Match the extension of a painted end against both flanks, for
    # every candidate skew and longitudinal registration correction.
    slopes = np.arange(20, 43) / 50
    offsets = np.arange(-16, 17) / 20
    depth = np.arange(3, 32) * 0.15
    u = (
        toes[:, None, None, None]
        + offsets[None, None, :, None]
        + slopes[None, :, None, None] * depth
    )

    def at(m):
        xy = origin + axis * (
            u + m + 1j * (-depth + plan["origin"] + plan["slope"] * (u + m))
        )
        return ndi.map_coordinates(
            data, [(xy.imag - 11380) * 5 - 0.5, (xy.real - 45110) * 5 - 0.5], order=1
        )

    score = np.clip(at(0) - 0.5 * (at(0.38) + at(-0.38)), -18, 50)
    i, j = np.unravel_index(score.mean(axis=(0, 3)).argmax(), score.shape[1:3])
    hit = score[:, i, j, :].mean(-1) >= 12
    print(year, "skew", slopes[i], "shift", offsets[j], "matches", hit.sum())
    assert hit.sum() > 56
    return slopes[i], offsets[j], hit, score[:, i, j, :].mean(0), depth


def diagonals():
    toes = np.mean(plan["dashes"], axis=1)
    a, b = [slant(y, toes) for y in ("2018", "2021")]
    assert abs(a[0] - b[0]) < 0.04 and abs(a[1] - b[1]) < 0.2
    k = (a[0] + b[0]) / 2
    du = (a[1] + b[1]) / 2
    # One common depth, stop before either profile fades into the gutter.
    depth = a[4][np.minimum(a[3], b[3]) >= 12].max()
    support = a[2].astype(int) + 2 * b[2]
    print(
        "depth",
        depth,
        "support in neither, first, second, both",
        np.bincount(support, minlength=4),
    )
    return dict(
        skew=round(k, 3),
        phase=round(du, 3),
        depth=round(depth, 2),
        support=support.tolist(),
    )


def local(x, y):
    p = (x + 1j * y - origin) / axis
    return np.column_stack([p.real, p.imag])


def parts():
    # Keep interiors of surfaces in addition to the exterior used for the
    # city-wide volume pass. Read only geometry and number of storeys.
    tx = Transformer.from_crs(32628, 4083, always_xy=True).transform
    with (
        ZipFile(source("palmas.json", "35017.zip")) as src,
        src.open(
            next(k for k in src.namelist() if k.endswith(".buildingpart.gml"))
        ) as f,
    ):
        for line in f:
            if b"<gml:Surface " in line:
                assert b"EPSG::32628" in line
                outline = None
                holes = []
                exterior = False
            elif b"<gml:exterior>" in line:
                exterior = True
            elif b"<gml:posList " in line:
                coords = line.split(b">")[1].split(b"<")[0]
                x0, y0 = coords.split(maxsplit=2)[:2]
                if not (455180 < float(x0) < 455480 and 3108150 < float(y0) < 3108660):
                    continue
                xy = np.fromstring(coords, sep=" ").reshape(-1, 2)
                x, y = tx(*xy.T)
                shape = sh.Polygon(local(x - 410000, 3120000 - y))
                if exterior:
                    outline = shape
                    exterior = False
                else:
                    holes.append(shape)
            elif b":numberOfFloorsAboveGround>" in line and outline is not None:
                level = int(re.search(rb">(\d+)<", line)[1])
                if level == 0:
                    continue
                for i, land in enumerate(parcels):
                    if outline.is_valid and outline.intersection(land).area > 1:
                        assert outline.intersection(land).area > 0.86 * outline.area
                        yield i, level, outline, holes


def ring(shape):
    u, v = np.asarray(shape.exterior.coords)[:-1].T
    p = origin + axis * (u + 1j * v)
    pairs = np.column_stack([p.real, p.imag]) * 10
    return np.rint(pairs).astype(int).flatten().tolist()


def blocks():
    base = json.loads(gzip.decompress(Path("public/palmas/city.bin").read_bytes()))
    existing = {}
    for x in range(282, 285):
        for z in range(71, 75):
            for row in base["additions"].get(str(x * 512 + z), []):
                x0, z0 = np.asarray(row[1:]).reshape(-1, 2).T / 10
                shape = sh.Polygon(local(x0, z0))
                if any(shape.intersection(p).area > 1 for p in parcels):
                    existing[tuple(row)] = shape
    missing = []
    high = []
    wells = []
    counts = [0] * 4
    old = set()
    for block, level, outline, holes in parts():
        counts[block] += 1
        match = [
            key
            for key, poly in existing.items()
            if key[0] == level * 31
            and poly.intersection(outline).area > 0.95 * outline.area
        ]
        if match:
            assert len(match) == 1
            matched = match[0]
            assert matched not in old
            old.add(matched)
            if holes:
                assert block == 3 and level == 6 and len(holes) == 4
                high = list(matched)
                for hole in holes:
                    coords = ring(hole)
                    rounded = sh.Polygon(
                        local(*(np.asarray(coords).reshape(-1, 2).T / 10))
                    )
                    assert rounded.is_valid and existing[matched].contains(rounded)
                    wells.append(coords)
                    print(
                        "Well",
                        round(hole.area, 3),
                        "m²",
                        round(rounded.area, 3),
                        "after rounding",
                    )
        else:
            assert not holes and outline.area < 25
            coords = ring(outline)
            geom = sh.Polygon(np.asarray(coords).reshape(-1, 2))
            assert geom.is_valid
            missing.append([level * 31, *coords])
    assert len(existing) == len(old) == 32 and len(wells) == 4
    assert len(missing) == 45
    print(
        counts,
        "parts per block,",
        len(missing),
        "recovered",
        round(
            sum(sh.Polygon(np.array(k[1:]).reshape(-1, 2)).area / 100 for k in missing),
            2,
        ),
        "m²",
    )
    return dict(infill=missing, high=high, wells=wells)


if __name__ == "__main__":
    data = dict(marks=bands(), **diagonals(), **blocks())
    Path("core/segura.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
