"""Find the row of probable lamp heads along Hoya, independently of tree gaps."""

import gzip
import json
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi

from parque import axis, north
from patios import read
from homes import ortho
from parque_history import lamp_check


def candidates():
    result = []
    for name, lo, hi, x, z, pixel, old in [
        ("feria21", -356, -270, 45760, 10800, 0.2, True),
        ("feria", -356, -270, 45760, 10800, 0.2, False),
        ("estanques", -270, -190, 45705, 10890, 0.25, False),
        ("hoya", -190, 262, 0, 0, 0.2, False),
        ("hoya", -190, 262, 0, 0, 0.2, True),
    ]:
        u, q = np.meshgrid(np.arange(lo * 10, hi * 10) / 10, np.arange(15, 57) / 10)
        if name == "hoya":
            m = ortho(u, q, "21" if old else "")
        else:
            p = north + axis * (u + 1j * q)
            gray = read("north.json", name + ".jpg").mean(axis=0)
            m = ndi.map_coordinates(
                gray, [(p.imag - z) / pixel - 0.5, (p.real - x) / pixel - 0.5], order=1
            )
        # Compact high-contrast bright shapes, at least as long across as along
        # the road. Several road markings also pass this first filter.
        labels, _ = ndi.label(m > 130)
        for j, box in enumerate(ndi.find_objects(labels)):
            shape = labels[box] == j + 1
            h, w = shape.shape
            if not (8 <= shape.sum() <= 58 and w <= 7 and 5 <= h <= 11 and h >= w):
                continue
            weights = np.where(shape, m[box], 0)
            if weights.max() < 177:
                continue
            location = complex(
                np.average(u[box], weights=weights), np.average(q[box], weights=weights)
            )
            if 3.12 < location.imag < 4.2:
                result.append((old, location))
    return result


def detect():
    spots = candidates()

    # Find the longest periodic sequence in the historical flight.
    # A missing detection cannot change the spacing index of later points.
    def series(old, base, spacing):
        hits = {}
        for historic, p in spots:
            if old != historic:
                continue
            k = round((p.real - base) / spacing)
            err = abs(p.real - base - spacing * k)
            if err < 0.86 and (
                k not in hits or err < abs(hits[k].real - base - spacing * k)
            ):
                hits[k] = p
        return hits

    old = max(
        (
            series(True, p.real, pitch)
            for historic, p in spots
            if historic
            for pitch in np.arange(29, 31.01, 0.02)
        ),
        key=len,
    )
    pitch, base = np.polyfit(list(old), [p.real for p in old.values()], 1)
    old = series(True, base, pitch)
    # Match the same heads in the latest flight, not the posts on the
    # ground. Projected positions vary with camera angle and elevation.
    paired = [
        p - old[k]
        for historic, p in spots
        if not historic
        for k in old
        if abs(p - old[k]) < 1.9
    ]
    shift = complex(np.median(np.real(paired)), np.median(np.imag(paired)))
    new = series(False, base + shift.real, pitch)
    common = sorted(old.keys() & new.keys())
    residual = max(abs(new[k] - old[k] - shift) for k in common)
    print(
        "paso",
        round(pitch, 3),
        "desplazamiento",
        np.round(shift, 3),
        "residuo",
        round(residual, 3),
    )
    print("2021", len(old), "actualidad", len(new), "pares", len(common))
    assert 29.8 < pitch < 30.3 and len(common) >= 8 and residual < 0.45

    def point(p):
        return [round(p.real, 2), round(p.imag, 2)] if p is not None else None

    ids = sorted(old.keys() | new.keys())
    result = []
    for k in range(ids[0], ids[-1] + 1):
        a, b = old.get(k), new.get(k)
        matches = [p for p in [a, b - shift if b else None] if p is not None]
        if matches:
            center = sum(matches) / len(matches)
        else:
            # One gap under trees or between image windows.
            assert k - 1 in ids and k + 1 in ids
            center = complex(base + k * pitch, 3.5)
        result.append(dict(old=point(a), recent=point(b), center=point(center)))
    print(
        "cabezas por estación",
        [
            (r["center"][0], int(bool(r["old"])) + int(bool(r["recent"])))
            for r in result
        ],
    )
    return result


def sites(origin, direction):
    data = json.loads(gzip.decompress(Path("public/palmas/detail.bin").read_bytes()))
    trunks = {
        (complex(x, z) / 10 - north) / axis
        for items in data.values()
        for kind, _, x, z, *_ in items
        if kind == "tree"
        and abs(x / 10 - north.real) < 120
        and abs(z / 10 - north.imag) < 420
    }
    samples = detect()
    lamp_check(samples)
    lamps = []
    offsets = []
    clearances = []
    for item in samples:
        u, q = item["center"]

        def clearance(t):
            return min(abs(t + 6.46j - p) for p in trunks)

        # Put the post in a gap within the planting strip. Limit the
        # displacement of the inferred support from its overhead head.
        t = max(
            u + np.arange(-2, 2.01, 0.05),
            key=lambda x: min(3.2, clearance(x)) - 0.18 * abs(x - u),
        )
        clearances.append(clearance(t))
        offsets.append(abs(t - u))
        post = (north + (t + 6.46j) * axis - origin) / direction
        head = (north + (u + 1j * q) * axis - origin) / direction
        lamps.append(
            [round(x, 3) for x in [post.real, post.imag, head.real, head.imag]]
        )
    print(
        "luminarias",
        len(lamps),
        "distancia mínima a árboles",
        round(min(clearances), 2),
        "desplazamiento máx.",
        round(max(offsets), 2),
    )
    assert min(clearances) > 2.7
    return lamps, samples
