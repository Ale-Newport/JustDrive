"""Cross-check Germán Pirez with three flights in the frame of Albahaca."""

from pathlib import Path
import json
import numpy as np
import shapely as sh
from scipy import ndimage as ndi
from mall_walk import Survey, grid, peaks, rounded

u = np.arange(138.0, 194.01, 0.05)
q = np.arange(-10.0, 40.01, 0.05)


def maximum(axis, y, near, span, widths, threshold=25):
    found = peaks(axis, y, prominence=threshold, width=widths)
    match = max(
        (p for p in found if abs(p[0] - near) < span), default=None, key=lambda p: p[2]
    )
    if match is None:
        return None
    x, w, h = match
    return dict(x=x, width=w, contrast=h)


def stripe(w, expected):
    # The centre of the north half is obscured by a vehicle in PNOA-MA.
    # Require a full longitudinal run in addition to the transverse peak.
    hit = maximum(
        u,
        np.median(w[:, (q > 19.65) & (q < 21.95)], axis=1),
        expected,
        0.22,
        (6, 14),
        60,
    )
    if hit is None:
        return None
    delta = abs(u - hit["x"])
    y = np.median(w[delta < 0.12], axis=0) - np.median(
        w[abs(delta - 0.5) < 0.1], axis=0
    )
    k = (q > 17.5) & (q < 24)
    run = maximum(q[k], y[k], 21.0, 0.32, (70, 90), 68)
    if run is None:
        return None
    return dict(
        **hit, lo=run["x"] - 0.5 * run["width"], hi=run["x"] + 0.5 * run["width"]
    )


def bar(w, target, lo, hi, main=False):
    axis, side, sheet = (u, q, w) if main else (q, u, w.T)
    rows = []
    for y in np.arange(lo, hi, 0.1):
        m = maximum(
            axis, sheet[:, abs(side - y) < 0.09].mean(1), target, 0.37, (6, 17), 37
        )
        if m:
            rows.append([m["x"], m["width"]])
    if len(rows) < 12:
        return None
    x, width = np.median(rows, axis=0)
    return dict(x=x, width=width, n=len(rows))


def corners(w):
    # Find road to footway transitions in clear profiles either side of
    # the crossing. Ignore shadows at the junction and the marked bars.
    out = []
    for sign in (-1, 1):
        samples = []
        for x in np.arange(15.1, 26, 0.1):
            if min(abs(x - k) for k in (16.7, 25.2)) < 0.8 or abs(x - 21) < 2.35:
                continue
            y = w[:, abs(q - x) < 0.11].mean(1)
            g = sign * (y[5:] - y[:-5])
            i = np.argmax(
                np.where(abs(u[2:-3] - (157.4 + sign * 3.5)) < 0.6, g, -np.inf)
            )
            if g[i] > 27:
                samples.append(u[i + 2])
        assert len(samples) > 12
        out.append(dict(u=np.median(samples), n=len(samples)))
    return out


def triangle(w):
    # Limits measured independently on each sheet. The narrow end does
    # not resolve the two sides, so retain it as one merged peak.
    def bounds(axis, y, lo, hi):
        k = axis[(axis > lo) & (axis < hi) & (y > 113)]
        return min(k), max(k)

    a, b = bounds(q, np.median(w[(u > 159.05) & (u < 159.48)], axis=0), 8.35, 12.85)
    c, d = bounds(u, np.median(w[:, (q > 8.85) & (q < 9.20)], axis=1), 158.35, 160.2)
    return [a, b, c, d]


def lamp(w):
    t = np.arange(-0.95, 4.14, 0.1)
    delta = np.arange(-2, 2, 0.02)
    ux = np.rint((181.95 + delta[:, None] - 0.7 * t - u[0]) / 0.05).astype(int)
    y = w[ux, np.rint((t - q[0]) / 0.05).astype(int)]
    shadow = np.median(y, axis=0) - y
    i = np.argmax(np.median(shadow, axis=1))
    n = int((shadow[i] > 9).sum())
    assert n >= 35
    return dict(u=181.95 + delta[i] - 0.7 * 6.96, n=n)


def boundary(img, site):
    # Search for a long, narrow dark line across the western property.
    q = np.arange(-56.0, -9.9, 0.2)
    u = np.arange(158.0, 201, 0.1)
    w = grid(img, site, u, q)
    a = np.arange(159.0, 166, 0.05)
    trials = []
    for slope in np.arange(-0.66, -0.48, 0.0025):
        stations = a[:, None] + slope * q
        k = np.rint((stations - u[0]) / 0.1).astype(int).clip(9, len(u) - 11)
        i = np.arange(len(q))
        y = (w[k - 9, i] + w[k + 9, i]) / 2 - w[k, i]
        z = np.median(y, axis=1)
        t = np.argmax(z)
        trials.append((z[t], a[t], slope, int((y[t] > 19).sum())))
    contrast, intercept, slope, n = max(trials)
    assert n >= 225
    return dict(contrast=contrast, intercept=intercept, slope=slope, n=n)


def roof(img, site):
    # Fit the near-square red patch separately in each flight. Do not
    # infer building use, floor count or height from colour.
    u = np.arange(128, 204, 0.16)
    q = np.arange(-64, 0, 0.16)
    r, g, b = img.grid(
        u, q, complex(site["x"], site["z"]), np.exp(1j * site["yaw"])
    ).astype(float)
    mask = (r > 93) & (r > g * 1.35) & (g < 123)
    regions, n = ndi.label(ndi.binary_closing(mask, iterations=2))
    for j in range(1, n + 1):
        a, v = np.nonzero(regions == j)
        if len(a) < 600 or abs(u[a].mean() - 172) > 4 or abs(q[v].mean() + 24) > 4:
            continue
        shape = sh.MultiPoint(list(zip(u[a], q[v]))).minimum_rotated_rectangle
        return dict(
            n=len(a),
            area=shape.area,
            outline=np.array(shape.exterior.coords)[:4].tolist(),
        )
    return None


def cover(images, site):
    # Visible-green fraction in two-metre cells, retaining the historical
    # measurements separately in a patch that changed between flights.
    u = np.arange(164, 184, 0.2)
    q = np.arange(10, 38, 0.2)
    bins = []
    for img in images:
        r, g, b = img.grid(
            u, q, complex(site["x"], site["z"]), np.exp(1j * site["yaw"])
        ).astype(float)
        green = (g - (r + b) * 0.5 > 5.5) & (g > 42) & (g < 116)
        bins.append(green.reshape(10, 10, 14, 10).mean((1, 3)))
    cells = []
    for i, j in zip(*np.where(bins[0] > 0.24)):
        if i < 2 and j < 2:
            continue
        cells.append(
            [int(165 + i * 2), int(11 + j * 2), *[float(m[i, j]) for m in bins]]
        )
    return cells


def measure():
    p, r = [
        complex(*v) for v in json.loads(Path("core/transit.json").read_text())["axis"]
    ]
    site = dict(x=p.real, z=p.imag, yaw=np.angle(r - p))
    images = [
        grid(Survey("saramago" + s + ".jpg"), site, u, q) for s in ("", "21", "18")
    ]
    stripes = [[stripe(w, x + 0.4) for w in images] for x in range(154, 161)]
    assert all(row[1] and row[2] for row in stripes)
    bars = [
        [bar(w, *a) for w in images]
        for a in [(16.7, 154.35, 157.22), (25.2, 157.65, 160.52)]
    ]
    bands = [
        [bar(w, x, -5.24, 0.16, True) for w in images]
        for x in (159.9, 163.5, 167, 170.5)
    ]
    assert all(all(row) for row in bars) and all(row[0] for row in bands)
    give = [
        [
            maximum(
                u,
                np.median(w[:, (q > 6.47) & (q < 6.85)], axis=1),
                x,
                0.22,
                (7, 23),
                37,
            )
            for w in images
        ]
        for x in (158.62, 159.85, 161.06, 162.28, 163.48, 164.61)
    ]
    assert all(all(row) for row in give)
    dashes = [
        [
            maximum(
                u,
                np.median(w[:, (q > 0.22) & (q < 0.55)], axis=1),
                x,
                0.45,
                (22, 46),
                20,
            )
            for w in images
        ]
        for x in (154.75, 157.25, 159.75)
    ]
    tiles = [
        [
            maximum(
                u,
                -np.median(w[:, (q > 7.2) & (q < 8.22)], axis=1),
                x,
                0.31,
                (28, 48),
                27,
            )
            for w in images
        ]
        for x in (169.0, 173.0, 177.0)
    ]
    sources = [Survey("saramago" + s + ".jpg") for s in ("", "21", "18")]
    return rounded(
        dict(
            wall=[boundary(img, site) for img in sources],
            roof=[roof(img, site) for img in sources],
            cover=cover(sources, site),
            stripes=stripes,
            bars=bars,
            bands=bands,
            give=give,
            triangle=[triangle(w) for w in images],
            dashes=dashes,
            tiles=tiles,
            lamp=lamp(images[0]),
            edges=[corners(w) for w in images],
        )
    )


if __name__ == "__main__":
    Path("core/pirez.json").write_text(
        json.dumps(measure(), sort_keys=True, separators=(",", ":")) + "\n"
    )
