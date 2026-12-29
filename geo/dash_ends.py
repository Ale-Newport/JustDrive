"""Cross-flight limits of the broken centre lines on Hoya and Felo Monzón.

Sample the existing EPSG:4083 mosaics. All distances are metres along
the local survey axes. Retain the prior where the two edges disagree.
"""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from patios import read


def load(name):
    return json.loads(Path("core", name + ".json").read_text())


def profiles(name, origin, axis, ends, q):
    # The pixel centres are half a 20 cm pixel inside the WMS envelope.
    step = 0.05
    source = json.loads(Path("geo/north.json").read_text())[name][0]
    x, _, _, z = map(float, source.split("&BBOX=")[1].split("&")[0].split(","))
    corner = complex(x - 410000, 3120000 - z)
    offset = np.arange(-12, 13) * step
    u = np.arange(*ends, step)
    pts = origin - corner + axis * (u[:, None] + 1j * (q(u)[:, None] + offset))
    gray = read("north.json", name).mean(axis=0)
    a = map_coordinates(gray, [pts.imag * 5 - 0.5, pts.real * 5 - 0.5], order=1)
    # A bright ridge over BOTH verges of the stripe. The median rejects
    # a transverse bright line. The scale of the blur is half a pixel.
    background = np.maximum(np.median(a[:, :5], 1), np.median(a[:, -5:], 1))
    v = gaussian_filter1d(a[:, 8:17].max(axis=1) - background, 2)
    return u, v


def interval(profile, center, size):
    u, v = profile
    # Local half contrast between adjacent dark gaps and the upper
    # quartile in the expected mark. Both ends must be visible.
    d = u - center
    short = size < 1.5
    gap = (0.76, 0.93) if short else (2.15, 2.64)
    reach = 0.46 if short else 1.2
    flanks = (abs(d) >= gap[0]) & (abs(d) <= gap[1])
    dark = max(np.median(v[flanks & (d < 0)]), np.median(v[flanks & (d > 0)]))
    bright = np.percentile(v[abs(d) < reach], 75)
    if bright < 20 or bright - dark < 18:
        return
    indices = np.flatnonzero((v > (bright + dark) / 2) & (abs(d) < gap[1]))
    runs = np.split(indices, np.flatnonzero(np.diff(indices) > 1) + 1)
    fits = []
    for r in runs:
        lo, hi = u[r[0]] - 0.025, u[r[-1]] + 0.025
        if not ((0.5 <= hi - lo <= 1.45) if short else (1.3 <= hi - lo <= 3.05)):
            continue
        if abs(0.5 * (lo + hi) - center) <= (0.26 if short else 1.0):
            fits.append([round(float(lo), 2), round(float(hi), 2)])
    if len(fits) == 1:
        return fits[0]


def compare(samples, prior):
    rows = []
    for i, (center, size) in enumerate(prior):
        old, recent = (interval(p, center, size) for p in samples)
        if old is None or recent is None:
            continue
        if max(abs(x - y) for x, y in zip(old, recent)) > 0.30001:
            continue
        rows.append([i, *old, *recent])
    print(
        len(rows),
        "/",
        len(prior),
        "paired, median endpoint discrepancy (m)",
        round(float(np.median(abs(np.array(rows)[:, 1:3] - np.array(rows)[:, 3:]))), 3)
        if rows
        else "-",
    )
    return rows


def derive():
    s = load("signals")["sites"][0]
    dashes = load("hoya-axis")["dashes"]
    mid = [(a + b) / 2 for a, b, _ in dashes]
    samples = [
        profiles(
            name,
            complex(s["x"], s["z"]),
            np.exp(1j * s["yaw"]),
            (-157, -28),
            lambda u: np.interp(u, mid, [q for _, _, q in dashes]),
        )
        for name in ("hoya-central21.jpg", "hoya-central.jpg")
    ]
    result = {s["way"]: compare(samples, [(u, 1) for u in mid])}
    for r, survey in zip(load("mall"), load("commercial"), strict=True):
        assert r["way"] == survey["way"]
        origin = complex(r["x"], r["z"])
        d = complex(*r["end"]) - origin
        m = survey["middle"]
        samples = [
            profiles(
                name, origin, d / abs(d), (0, abs(d)), lambda u: m["q"] + m["slope"] * u
            )
            for name in ("mall21.jpg", "mall.jpg")
        ]
        p = survey["pattern"]
        prior = [
            (u, p["size"])
            for u in np.arange(p["first"], abs(d) - 6 + p["size"] / 2, p["step"])
        ]
        result[r["way"]] = compare(samples, prior)
    return result


if __name__ == "__main__":
    Path("core/dash-ends.json").write_text(
        json.dumps(derive(), separators=(",", ":")) + "\n"
    )
