"""Measure both sides of the oblique STOP and the road towards Los Tarahales."""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks
from central_walk import Survey
from feria_walk import rounded

plan = json.loads(Path("core/alferez.json").read_text())
south = dict(x=46040.9, z=10946.5, yaw=1.79402451)
west = dict(**plan, yaw=2.577127)
east = dict(**plan, yaw=-0.41615136)
north = dict(**plan, yaw=1.71096)


def grid(img, s, u, q):
    return img.grid(u, q, complex(s["x"], s["z"]), np.exp(1j * s["yaw"])).mean(0)


def spans(t, p):
    return np.interp([p["left_ips"], p["right_ips"]], np.arange(len(t)), t).T


def bar(u, q, v, station, lo, hi):
    # Regress the line against individual profiles, not a single lane average.
    samples = []
    for x in np.arange(lo + 0.2, hi - 0.19, 0.1):
        row = v[:, abs(q - x) < 0.105].mean(1)
        ix, p = find_peaks(
            gaussian_filter1d(row, 1), height=105, prominence=40, width=(4, 14)
        )
        for k, (a, b) in zip(ix, spans(u, p)):
            if abs(u[k] - station) < 0.48:
                samples.append((x, (a + b) * 0.5, b - a))
    assert len(samples) > (hi - lo) * 5
    x, y, width = np.array(samples).T
    m, b = np.polyfit(x, y, 1)
    assert np.std(y - m * x - b) < 0.11
    return dict(m=m, b=b, left=lo, right=hi, width=np.median(width) / np.hypot(m, 1))


def walk(i, s, new, old):
    u = np.arange(-6, 6, 0.05)
    q = np.arange(-13, 13, 0.05)
    origins = np.arange(s["count"]) - (s["count"] - 1) / 2
    stripes = []
    for image in [new, old]:
        v = grid(image, s, u, q)
        y = v[abs(u) < 1.48].mean(0)
        idx, p = find_peaks(
            gaussian_filter1d(y, 1.3),
            prominence=24,
            height=65,
            width=(5, 16),
            distance=13,
        )
        centres = []
        for a, b in spans(q, p):
            if np.min(abs(origins - (a + b) / 2)) < 0.38:
                centres.append((a + b) / 2)
        if image is old:
            matches = sum(
                min((abs(x - st["q"]) for x in centres), default=1.0) < 0.38
                for st in stripes
            )
            break
        for j, x in enumerate(origins):
            # The westernmost zebra stripe is a short wedge. Its centre
            # sample falls outside the pavement, so use its southern end.
            transverse_peaks = p
            if i == 0 and j == 0:
                short = v[(u > -1.42) & (u < -0.95)].mean(0)
                idx, transverse_peaks = find_peaks(
                    gaussian_filter1d(short, 1.2),
                    prominence=26,
                    height=86,
                    width=(5, 16),
                    distance=13,
                )
            a, b = min(
                spans(q, transverse_peaks), key=lambda pair: abs(np.mean(pair) - x)
            )
            centre = (a + b) * 0.5
            assert abs(centre - x) < 0.23, (i, j, centre)
            row = v[:, abs(q - centre) < 0.13].mean(1)
            _, lengths = find_peaks(
                gaussian_filter1d(row, 1), height=90, prominence=35, width=(10, 95)
            )
            # Compare the interval with the skew visible in the long rows.
            goal = -0.035 * x if i == 0 else 0
            start, end = min(
                spans(u, lengths),
                key=lambda ab: abs(ab.mean() - goal) + abs((ab[1] - ab[0]) - 4) * 0.5,
            )
            assert 0.5 < end - start < 4.6, (i, j, start, end)
            stripes.append(dict(start=start, end=end, q=centre, width=b - a))
        windows = [
            [(3.75, -3.1, 4.29), (-2.55, -11.75, 1.07)],
            [(-4.15, -0.27, 3.34), (4.15, -3.04, -0.1)],
            [(-3.1, 0.24, 3.64), (3.1, -3.56, -0.26)],
            [],
        ][i]
        bars = [bar(u, q, v, *coords) for coords in windows]
    return dict(stripes=stripes, bars=bars, matches=int(matches))


def parking(v, u, q, side):
    centres = np.arange(2.6, 3.8, 0.025) * side
    targets = abs(q[None, :] - centres[:, None]) < 0.078
    profiles = v @ targets.T / targets.sum(1)
    periods = np.arange(1.95, 2.035, 0.001)
    amp = (
        np.exp(2j * np.pi * u[None, :] / periods[:, None])
        @ np.clip(profiles - 91, 0, 45)
    ) / len(u)
    r, c = np.unravel_index(abs(amp).argmax(), amp.shape)
    pitch = periods[r]
    phase = (np.angle(amp[r, c]) / (2 * np.pi) % 1) * pitch
    assert abs(amp[r, c]) > 4
    dots = []
    signal = gaussian_filter1d(profiles[:, c], 1.2)
    for x in phase + pitch * np.arange(1, 63):
        if x < 5 or x > 124:
            continue
        middle = signal[abs(u - x) < 0.28]
        outer = signal[(abs(u - x) > 0.72) & (abs(u - x) < 0.95)]
        dots.append(bool(middle.mean() > outer.mean() + 26))
    return dict(q=centres[c], pitch=pitch, phase=phase, seen=sum(dots), total=len(dots))


def transverse(v, u, q, stations):
    bands = []
    for x in stations:
        line = v[:, (np.sign(x) * q > 0.75) & (np.sign(x) * q < 2.66)].mean(1)
        idx, m = find_peaks(
            gaussian_filter1d(line, 1), height=108, prominence=32, width=(5, 14)
        )
        j = np.argmin(abs(u[idx] - abs(x)))
        k = idx[j]
        assert abs(u[k] - abs(x)) < 0.2
        a, b = spans(u, m)[j]
        profile = v[abs(u - u[k]) < 0.1].mean(0)
        _, p = find_peaks(
            gaussian_filter1d(profile, 1), height=102, prominence=31, width=(9, 76)
        )
        lo, hi = min(spans(q, p), key=lambda ab: abs(ab.mean() - np.sign(x) * 1.75))
        assert lo * hi < 0 or x * (lo + hi) > 0
        bands.append([(a + b) / 2, lo, hi, b - a])
    return bands


def oval(s, image, x, y):
    # Trace the envelope of each oval. The number inside is schematic.
    angle = np.arange(72) * np.pi / 36
    u = np.arange(x - 2, x + 2, 0.05)
    q = np.arange(y - 1.6, y + 1.6, 0.05)
    v = grid(image, s, u, q)

    def score(p):
        a, b, r, h = p

        def value(t):
            i = np.rint((a + t * r * np.cos(angle) - u[0]) * 20).astype(int)
            j = np.rint((b + t * h * np.sin(angle) - q[0]) * 20).astype(int)
            return v[i, j].mean()

        return value(1) - 0.55 * value(1.36) - 0.45 * value(0.68)

    best = [x, y, 1.05, 0.73]
    for _ in range(2):
        for j, (a, b) in enumerate(
            [(x - 0.32, x + 0.32), (y - 0.25, y + 0.25), (0.86, 1.19), (0.58, 0.87)]
        ):
            best = max(
                [best[:j] + [t] + best[j + 1 :] for t in np.arange(a, b, 0.025)],
                key=score,
            )
    assert score(best) > 30
    return best


def paving(img):
    u = np.arange(12, 120, 0.05)
    q = np.arange(-11.2, -5.5, 0.05)
    v = np.clip(grid(img, south, u, q), 65, 215)
    z = v[:, (q > -10.4) & (q < -6.2)].mean(1)
    periods = np.arange(2.85, 3.151, 0.001)
    f = np.exp(2j * np.pi * u[None, :] / periods[:, None]) @ (z - z.mean()) / len(u)
    best = abs(f).argmax()
    pitch = periods[best]
    phase = np.angle(f[best]) * pitch / (2 * np.pi)
    lateral = gaussian_filter1d(v.mean(0), 1.25)
    peaks, p = find_peaks(lateral, prominence=9, width=(4, 20))
    edges = [q[peaks[np.argmin(abs(q[peaks] - x))]] for x in [-8.4, -5.92]]
    assert abs(edges[0] + 8.4) < 0.22 and abs(edges[1] + 5.92) < 0.22
    return dict(pitch=pitch, phase=phase, edges=edges)


def axis(s, image, lo, hi, slope, intercept):
    u = np.arange(lo, hi, 0.1)
    q = np.arange(-1.3, 1.3, 0.05)
    v = grid(image, s, u, q)
    z = np.where(abs(q[None, :] - slope * u[:, None] - intercept) < 0.31, v, 0)
    ok = (z.max(1) - np.median(v, axis=1) > 29) & (z.max(1) < 180)
    assert ok.mean() > 0.5
    m, b = np.polyfit(u[ok], q[np.argmax(z[ok], axis=1)], 1)
    return [lo, hi, m * lo + b, m * hi + b]


def measure():
    new, old = Survey("alferez.jpg"), Survey("alferez21.jpg")
    walks = [walk(i, s, new, old) for i, s in enumerate(plan["stripes"])]
    u = np.arange(4, 125, 0.05)
    q = np.arange(-5.4, 5.41, 0.05)
    v = grid(new, south, u, q)
    rows = [parking(v, u, q, side) for side in (-1, 1)]
    bands = transverse(v, u, q, [-41.35, -56.75, -72.05, -87.4, -102.8, 101.2, 116.55])
    w = np.arange(8, 86, 0.05)
    bands_east = transverse(grid(new, east, w, q), w, q, [-62, -78.75, 15.5, 28])
    rings = [
        oval(south, new, *p)
        for p in [
            (20.9, 1.4),
            (49.1, -1.8),
            (79.8, -1.8),
            (93.2, 1.4),
            (110.55, -1.8),
            (124.25, 1.4),
        ]
    ]
    axes = [
        axis(west, new, 15.5, 71, 0.009, 0.057),
        axis(east, new, 7.3, 42, -0.01, 0.92),
        axis(east, new, 47.5, 96, -0.01, 0.92),
        axis(south, new, 5, 125, 0, -0.2),
    ]
    ovals = [oval(west, new, 19.65, 2.4), oval(east, new, 10.5, 2.7)]
    paving_new, paving_old = paving(new), paving(old)
    assert abs(paving_new["pitch"] - paving_old["pitch"]) < 0.02
    return dict(
        walks=walks,
        rows=rows,
        bands=bands,
        east=bands_east,
        rings=rings,
        ovals=ovals,
        axes=axes,
        paving=[paving_new, paving_old],
    )


if __name__ == "__main__":
    result = rounded(measure())
    Path("core/alferez-walk.json").write_text(
        json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n"
    )
