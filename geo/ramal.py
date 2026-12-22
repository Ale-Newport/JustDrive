"""Paint observations for the GC-23 southbound on-ramp. See docs/palmas.md."""

from scipy.interpolate import LSQUnivariateSpline
from scipy.signal import find_peaks
import json
from pathlib import Path
from patios import read
import numpy as np
from scipy.ndimage import map_coordinates, label
from scipy.interpolate import PchipInterpolator

s = [
    [11700, 46395.0],
    [11726.2, 46393.8],
    [11806, 46388.4],
    [11896, 46381.8],
    [11918, 46380.6],
    [11957.4, 46377],
    [11994, 46372.65],
    [12047, 46363.0],
    [12075, 46355.95],
    [12122, 46339],
    [12165, 46317.6],
    [12200, 46294],
    [12237, 46266],
]
center = PchipInterpolator(*np.array(s).T)


def sample(img, x, z):
    x, z = np.broadcast_arrays(x, z)
    return map_coordinates(img, [(z - 11670) * 5 - 0.5, (x - 46210) * 5 - 0.5], order=1)


# Search windows, not control points. Offsets in the projected x coordinate.
outer = [
    [11716, -14.5],
    [11810, -14.7],
    [11835, -13.1],
    [11850, -12.7],
    [11865, -12.15],
    [11880, -11.35],
    [11895, -10.8],
    [11910, -10.35],
    [11925, -9.75],
    [11942, -8.75],
    [11956, -8.15],
    [11963, -7.9],
    [12005, -7.05],
    [12023, -6.8],
    [12041, -6.85],
    [12059, -7.2],
    [12077, -7.55],
    [12095, -7.65],
    [12113, -7.85],
    [12131, -8.25],
    [12149, -8.4],
    [12167, -8.45],
    [12185, -7.85],
    [12203, -7.5],
    [12221, -8.05],
    [12236, -9.55],
]
inner = [
    [11716, -8.7],
    [11820, -8.7],
    [11850, -8.55],
    [11865, -7.9],
    [11880, -7.8],
    [11895, -7.3],
    [11910, -6.4],
    [11925, -6.1],
    [11935, -5.35],
]
median = [
    [11806, 5.35],
    [11835, 5.4],
    [11865, 5.65],
    [11895, 5.65],
    [11925, 5.35],
    [11935, 5.55],
    [11949, 5.9],
    [11970, 6.45],
    [12005, 7.2],
    [12041, 7.6],
    [12077, 7.3],
    [12113, 7.3],
    [12149, 7.55],
    [12167, 7.8],
    [12185, 9],
    [12203, 9.85],
    [12221, 10],
    [12239, 9.4],
]
right = [
    [11806, -5.35],
    [11820, -5.35],
    [11835, -5.2],
    [11850, -5.05],
    [11865, -4.95],
    [11880, -4.9],
    [11895, -5],
    [11910, -5.25],
    [11925, -5.4],
    [11935, -5.35],
    [11942, -5.05],
    [11949, -4.8],
    [11956, -4.55],
    [11963, -4.25],
]


def scan(im, seeds, lo, hi):
    z = np.arange(lo + 0.1, hi, 0.2)
    z = z[(z < 11960) | (z > 12002)]
    ref = center(z) + np.interp(z, *np.array(seeds).T)
    x = ref + np.arange(-0.5, 0.51, 0.025)[:, None]
    score = sample(im, x, z) - 0.5 * (sample(im, x - 0.42, z) + sample(im, x + 0.42, z))
    ok = score.max(0) > 19
    return z[ok], x[score.argmax(0), np.arange(len(z))][ok]


def fit(ims, seeds, lo, hi):
    z, x = scan(ims[0], seeds, lo, hi)
    v, y = scan(ims[1], seeds, lo, hi)
    k = np.arange(lo + 23, hi - 14, 24)
    k = k[(k < 11961) | (k > 12002)]
    ok = np.ones(len(z), bool)
    for r in [0.43, 0.29, 0.24]:
        f = LSQUnivariateSpline(z[ok], x[ok], k)
        ok = abs(x - f(z)) < r
    print(
        lo,
        hi,
        ok.sum(),
        len(v),
        np.round([np.median(abs(x[ok] - f(z[ok]))), np.median(abs(y - f(v)))], 3),
    )
    return f


def depot():
    # Rectify the diagonal row to count long blue roofs independently
    # of the dark vehicle shadows. The split roof has a pale rooftop unit.
    x, y = np.meshgrid(np.arange(46352.1, 46374, 0.2), np.arange(11742.1, 11833, 0.2))
    z = y + (x - 46362) * 0.1
    im = read("north.json", "ramal.jpg").astype(float)
    r, g, b = [sample(a, x, z) for a in im]
    blue = (b - r > 63) & (b - g > 7) & (g - r > 25)
    groups, n = label(blue.sum(axis=1) > 24)
    candidates = []
    for k in range(n):
        mask = blue & (groups[:, None] == k + 1)
        low, high = y[mask].min(), y[mask].max()
        a, c = np.percentile(x[mask], [5, 95])
        if candidates and low - candidates[-1][1] < 1.1:
            low = candidates.pop()[0]
        if c - a > 9:
            candidates.append((low, high, float((a + c) / 2)))
    roofs = [[u, 0.5 * (lo + hi) + (u - 46362) * 0.1] for lo, hi, u in candidates]
    # Visible empty stalls south of the parked coaches.
    x = np.arange(46356.5, 46365.5, 0.2)[:, None]
    y = np.arange(11793, 11834, 0.1)
    z = y + (x - 46362) * 0.11
    val = im.mean(0)
    d = sample(val, x, z) - 0.5 * (sample(val, x, z + 0.55) + sample(val, x, z - 0.55))
    bars = y[find_peaks(np.median(d, axis=0), height=34, distance=29)[0]]
    assert len(roofs) == 6 and len(bars) == 11
    return dict(roofs=roofs, bars=bars.tolist())


def run():
    ims = [read("north.json", n).mean(0) for n in ("ramal.jpg", "ramal21.jpg")]
    o = fit(ims, outer, 11716, 12239)
    i = fit(ims, inner, 11716, 11934)
    m = fit(ims, median, 11806, 12239)
    r = fit(ims, right, 11806, 11963)

    def vertices(im):
        z = np.arange(11826.1, 11920, 0.2)
        x = (i(z) + r(z)) / 2
        val = sample(im, x, z)
        peak = find_peaks(val, prominence=42, distance=22)[0]
        # Clipped whites may peak at either end of the stripe.
        return np.array([np.mean(z[(abs(z - z[k]) < 1.6) & (val > 145)]) for k in peak])

    a, b = map(vertices, ims)
    assert len(a) == len(b) == 14
    print(
        "Chevron centres", np.round(a, 1), "median displacement", np.median(abs(a - b))
    )

    def dashes(a, b, line):
        z = np.arange(a + 0.1, b, 0.2)
        x = line(z)
        val = sample(ims[0], x, z) - 0.5 * (
            sample(ims[0], x - 0.45, z) + sample(ims[0], x + 0.45, z)
        )
        peaks = find_peaks(
            np.convolve(val, np.ones(16) / 16, mode="same"), distance=40, height=12
        )[0]

        def dash(k):
            active = z[(abs(z - z[k]) < 4.2) & (val > 17)]
            return [active[0] - 0.1, active[-1] + 0.1] if len(active) > 7 else []

        return [v for k in peaks if (v := dash(k))]

    rows = []
    for j in range(3):
        ahead = (
            dashes(11806, 11962, lambda z: r(z) + (m(z) - r(z)) * j / 3) if j else []
        )
        after = dashes(12003, 12237, lambda z: o(z) + (m(z) - o(z)) * (1 + j) / 4)
        print(j, "dashes", len(ahead), len(after), np.round(after, 1).tolist())
        rows.append(ahead + after)

    def curve(f, start, end):
        return [[z, float(f(z)), float(f(z, 1))] for z in [*range(start, end, 8), end]]

    data = dict(
        outer=curve(o, 11712, 12237),
        inner=curve(i, 11712, 11935),
        median=curve(m, 11806, 12237),
        right=curve(r, 11806, 11962),
        chevrons=a.tolist(),
        dashes=rows,
        depot=depot(),
    )

    def tidy(x):
        if isinstance(x, dict):
            return {k: tidy(v) for k, v in x.items()}
        if isinstance(x, list):
            return [tidy(v) for v in x]
        return round(float(x), 5)

    (Path(__file__).resolve().parents[1] / "core" / "ramal.json").write_text(
        json.dumps(tidy(data), separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    run()
