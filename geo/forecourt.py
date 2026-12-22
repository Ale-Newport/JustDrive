"""Measure the parking grid beside Hoya de la Gallina in two PNOA flights."""

import gzip
import json
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
from pyproj import Transformer
import osmium as osm
from parque import source
from patios import read

# Local pixel window of the two sources in geo/north.json.
offset = complex(45088, 11984)
pivot = complex(450, 240)
axis = complex(5, 2) / np.hypot(5, 2)
ids = [924135969, 1415458135, 1415458137, 1415458143, 1415458144]
aisles = [
    824199613,
    824199614,
    824199615,
    824199616,
    824199617,
    824199618,
    1415458141,
    1415458142,
]


def structures():
    project = Transformer.from_crs(4326, 4083, always_xy=True).transform
    shapes = {}
    seen = set()
    rows = json.loads(
        gzip.decompress(Path("public/world/tiles/45_12.bin").read_bytes())
    )
    for w in (
        osm.FileProcessor(source("sources.json", "canarias.pbf"))
        .with_locations()
        .with_filter(osm.filter.IdFilter(ids + aisles + [1415458136]))
    ):
        if not w.is_way():
            continue
        if w.id in aisles:
            assert w.tags.get("highway") == "service"
            if w.id == 824199614:
                assert (
                    w.tags.get("oneway") == "yes"
                    and w.tags.get("service") == "parking_aisle"
                )
            seen.add(w.id)
            continue
        assert w.is_closed()
        if w.id == 1415458136:
            assert w.tags.get("amenity") == "fuel"
            seen.add(w.id)
            continue
        if w.id in (924135969, 1415458143):
            assert w.tags.get("building") == "roof"
        ring = [0]
        for n in list(w.nodes)[:-1]:
            x, y = project(n.lon, n.lat)
            ring.extend([round((x - 410000) * 10), round((3120000 - y) * 10)])
        assert ring in rows
        shapes[w.id] = dict(id=w.id, ring=ring)
    assert seen == set(aisles + [1415458136])
    return [shapes[i] for i in ids]


def measure(image):
    # Compare each painted line with both flanks to suppress slow illumination
    # changes. The fixed search windows locate the same dividers in both flights.
    def sample(u, v):
        p = pivot + (u + 1j * v) * axis * 5 - (0.5 + 0.5j)
        return map_coordinates(image, [p.imag, p.real], order=1)

    def detect(u, v, normal):
        t = np.arange(-0.49, 0.5, 0.02)
        p = (u + 1j * v)[..., None, None] + normal * (
            t[:, None] + np.array([-0.33, 0, 0.33])
        )
        a, b, c = np.moveaxis(sample(p.real, p.imag), 2, 0)
        score = b - 0.5 * (a + c)
        j = score.argmax(1)
        keep = (score.max(1) > 16) & (abs(t[j]) < 0.475)
        return t[j], keep

    i, y = np.meshgrid(np.arange(7), np.arange(6.7, 16, 0.22))
    i = i.ravel()
    y = y.ravel()
    x = 11.54 + 2.615 * i
    shift, keep = detect(x, y, 1)
    x = x + shift
    first, pitch, lean = least_squares(
        lambda p: (x - p[0] - i * p[1] - (y - 11.35) * p[2])[keep],
        [11.54, 2.615, 0],
        loss="soft_l1",
        f_scale=0.052,
    ).x
    yaw = np.angle(axis) - np.arctan(lean)
    q = np.arange(11.9, 27, 0.12)
    z = np.full_like(q, 11.35)
    d, ok = detect(q, z, 1j)
    eps = (z + d + (q - first) * lean)[ok]
    centre = np.median(eps)
    p = (
        offset
        + (pivot + (first + (centre - 11.35) * lean + 1j * centre) * axis * 5) / 5
    )
    width = pitch / np.hypot(1, lean)
    inliers = keep & (np.abs(x - first - i * pitch - (y - 11.35) * lean) < 0.15)
    counts = np.bincount(i[inliers], minlength=7)
    print(
        "Separadores",
        counts,
        "transversal",
        int(ok.sum()),
        "origen",
        p.round(3),
        "ancho",
        round(width, 3),
        "ángulo",
        round(np.rad2deg(yaw), 3),
    )
    assert min(counts) >= 5 and 2.45 < width < 2.8 and ok.sum() >= 16
    # Estimate the end of each northern divider at half contrast, relative
    # to the approach and the continuation of the same line into the aisle.
    # Work in the independently fitted frame for each flight. Reject
    # occlusions and ambiguous transitions instead of picking the last one.
    d = np.arange(3.2, 6.1, 0.01)
    z = np.arange(7) * width - 1j * d[:, None]

    def field(q):
        c = (p - offset + q * np.exp(1j * yaw)) * 5 - (0.5 + 0.5j)
        return map_coordinates(image, [c.imag, c.real], order=1)

    score = field(z) - 0.5 * (field(z - 0.36) + field(z + 0.36))
    ref = np.median(score[d < 4.2], axis=0)
    tail = np.median(score[(d > 5.38) & (d < 5.9)], axis=0)
    bright = score > (ref + tail) * 0.5
    stop = (d[1:, None] > 4.55) & bright[:-1] & ~bright[1:]
    valid = (ref > 20) & (abs(tail) < 15) & (stop.sum(0) == 1)
    ends = np.where(valid, d[1:][stop.argmax(0)], np.nan)
    print("Extremos norte", ends.round(2))
    return p, width, yaw, ends


def side_rows(img, frame, historic):
    # Work in each flight's own central frame. East and west use v(u)
    # while the row across the aisle uses u(v). Avoid sampling cars at
    # the exposed ends. The south search window differs between flights.
    p, _, yaw, _ = frame

    def sample(q):
        c = (p - offset + q * np.exp(1j * yaw)) * 5 - (0.5 + 0.5j)
        return map_coordinates(img, [c.imag, c.real], order=1)

    rows = {}
    for key, start, end, rise, initial, separation in [
        ("east", 23.96, 25.64, 0.117, 0.49, 2.50),
        ("south", 11.2, 15.46, 0, 0.86 if historic else -0.04, 2.615),
        ("west", -9.75, -5.7, 0, 0.28, 2.615),
    ]:
        south = key == "south"
        t = np.arange(start, end, 0.14)
        mid = (start + end) / 2
        d = 0.37 if south else 0.37j
        ds = np.arange(-0.50, 0.501, 0.01)
        j = np.arange(5)[:, None]
        marks = initial + separation * j
        v = marks[..., None] + ds[:, None] + (t - mid) * rise
        a = v + 1j * t if south else t + 1j * v
        contrast = sample(a) - 0.5 * (sample(a - d) + sample(a + d))
        change = ds[contrast.argmax(1)]
        q = marks + change + (t - mid) * rise
        # The south dividers are faint in the shadow of the current mosaic.
        threshold = 3.4 if south and not historic else 9
        valid = (abs(change) < 0.48) & (contrast.max(1) > threshold)

        def residual(params):
            return q - params[0] - params[1] * j - params[2] * (t - mid)

        fit = least_squares(
            lambda x: residual(x)[valid],
            [initial, separation, rise],
            loss="soft_l1",
            f_scale=0.046,
        ).x
        first, pitch, slope = fit
        counts = (valid & (abs(residual(fit)) < 0.15)).sum(1)
        assert np.min(counts) >= len(t) * 0.32 and 2.45 < pitch < 2.70
        assert abs(slope - rise) < 0.06
        print(
            key, "apoyos", counts, "de", len(t), "base, paso y pendiente", fit.round(3)
        )
        rows[key] = dict(
            first=round(first, 3),
            pitch=round(pitch, 3),
            slope=round(slope, 3),
            mid=round(mid, 3),
            support=counts.tolist(),
        )
    return rows


def main():
    buildings = structures()
    images = [
        read("north.json", name).mean(axis=0)[1320:1910, 740:1530]
        for name in ("mall.jpg", "mall21.jpg")
    ]
    first, second = [measure(img) for img in images]
    sides = side_rows(images[0], first, False)
    previous = side_rows(images[1], second, True)
    for k, row in sides.items():
        old = previous[k]
        deviation = old["first"] - row["first"]
        print(k, "diferencia en el arranque", round(deviation, 3))
        assert abs(old["pitch"] - row["pitch"]) < 0.06
        # The old south row has a substantial displacement. Do not mix
        # observations from different imagery into an artificial average.
        assert abs(deviation) < (0.30 if k != "south" else 1.10)

    def grid(row):
        p, w, a, _ = row
        return p + (np.arange(7) * w + np.array([-5j, 0, 5j])[:, None]) * np.exp(1j * a)

    deviation = abs(grid(first) - grid(second)).max()
    print("Diferencia máxima de la retícula", round(deviation, 3))
    assert deviation < 0.35
    p, width, yaw, north = first
    check = second[3]
    accepted = abs(north - check) <= 0.16
    assert accepted.sum() >= 4
    estimate = np.median((north[accepted] + check[accepted]) / 2)
    depth = round(float(estimate) * 10) / 10
    assert abs(depth - 5) <= 0.11
    # Use the main flight for the accepted ends; keep the common depth
    # at gaps and on the partly hidden opposite row.
    ends = np.where(accepted, np.rint(north * 20) / 20, depth)
    print("Extremos aceptados", np.flatnonzero(accepted), "mediana", round(estimate, 3))

    data = dict(
        x=round(p.real, 3),
        z=round(p.imag, 3),
        pitch=round(width, 4),
        yaw=round(yaw, 6),
        depth=depth,
        northEnds=ends.tolist(),
        observed=np.flatnonzero(accepted).tolist(),
        sides=sides,
        aisles=aisles,
        buildings=buildings,
    )
    Path("core/forecourt.json").write_text(json.dumps(data, indent=2) + "\n")


if __name__ == "__main__":
    main()
