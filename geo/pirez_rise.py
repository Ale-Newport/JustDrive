"""Crossing and former sports pitches on the east side of Saramago.

Reference frames only locate the search windows. Keep missing responses as
null, and retain every survey separately, including inconclusive ones.
"""

import json
from pathlib import Path
import numpy as np
from mall_walk import Survey, grid, peaks, rounded

site = dict(x=46041.5, z=10796.3, yaw=1.29, node=1710195266)
pitch = dict(x=45963.55, z=10720.56, yaw=0.139)
origin = dict(x=46000, z=10700, yaw=0)


def closest(row, x, tol):
    a = [r for r in row if abs(r[0] - x) <= tol]
    return max(a, key=lambda r: r[2]) if a else None


def crossing(photo):
    u = np.arange(-8.0, 8.01, 0.05)
    q = np.arange(-5.0, 5.01, 0.05)
    m = grid(photo, site, u, q)
    row = peaks(
        q, m[abs(u - 0.7) < 1.17].mean(0), height=60, prominence=21, width=(4, 16)
    )
    stripes = []
    for z in np.arange(-3.3, 1.9, 1.0):
        p = closest(row, z, 0.21)
        if p is None:
            stripes.append(None)
            continue
        x, width, contrast = p
        bright = m[:, abs(q - x) < 0.15].mean(1)
        sides = m[:, abs(abs(q - x) - 0.50) < 0.13].mean(1)
        mask = (bright - sides > 31) & (abs(u - 1) < 2.5)
        ids = np.where(mask)[0]
        if len(ids) < 37:
            stripes.append(None)
            continue
        stripes.append(
            dict(
                q=x,
                width=width,
                contrast=contrast,
                n=len(ids),
                lo=u[ids[0]],
                hi=u[ids[-1]],
            )
        )
    bars = []
    for z, x in [(0.74, -3.1), (-2.32, 5.1)]:
        row = m[:, abs(q - z) < 0.94].mean(1)
        bars.append(closest(peaks(u, row, prominence=48, width=(4, 14)), x, 0.42))
    return dict(stripes=stripes, bars=bars)


def pitches(photo):
    u = np.arange(-4, 70, 0.05)
    q = np.arange(-3, 44, 0.05)
    m = grid(photo, pitch, u, q)
    long = peaks(
        u, np.median(m[:, abs(q - 20) < 19], axis=1), prominence=12, width=(2, 10)
    )
    courts = []
    for i in range(3):
        x = 10.1 + i * 22.44
        short = peaks(
            q, np.median(m[abs(u - x) < 9.7], axis=0), prominence=12, width=(2, 10)
        )
        courts.append(
            dict(
                limits=[closest(long, x + d, 0.42) for d in (-10, 10)],
                cross=[closest(short, d, 0.49) for d in (0.32, 20.32, 40.32)],
            )
        )
    return courts


def roadside(photo):
    x = np.arange(25, 52.01, 0.05)
    z = np.arange(14, 95.01, 0.2)
    m = grid(photo, origin, x, z)
    road = []
    for t in range(16, 93):
        centre = np.interp(t, [16, 28, 36, 64, 92], [40.9, 41.55, 41.35, 39.7, 37.9])
        row = np.median(m[:, abs(z - t) < 0.61], axis=1)
        ix = np.where(abs(x - centre) < 0.51)[0]
        drop = row[ix - 4] - row[ix + 4]
        j = np.argmax(drop)
        if drop[j] > 44:
            road.append([t, x[ix[j]], drop[j]])
    # Locate a bright shaft on the uphill half of the carriageway.
    window = (z > 58.9) & (z < 62.2)
    idx = np.where((x > 40.8) & (x < 41.9))[0]
    c = m[idx] - 0.5 * (m[idx - 10] + m[idx + 10])
    scores = np.median(c[:, window], axis=1)
    j = np.argmax(scores)
    arrow = dict(
        x=x[idx[j]],
        n=int((c[j, window] > 41).sum()),
        total=int(window.sum()),
        contrast=scores[j],
    )
    return dict(road=road, arrow=arrow)


def cover(photos):
    x = np.arange(48.1, 62, 0.2)
    z = np.arange(18.1, 94, 0.2)
    readings = []
    for photo in photos:
        r, g, b = photo.grid(x, z, 46000 + 10700j, 1).astype(float)
        green = (g - (r + b) * 0.5 > 4) & (g > 31) & (g < 122)
        readings.append(green.reshape(7, 10, 38, 10).mean((1, 3)))
    cells = []
    for i, j in zip(*np.where(readings[1] > 0.22)):
        a, t = 49 + int(2 * i), 19 + int(2 * j)
        if 48.5 - (t - 20) * 0.044 < a < 61.6 - (t - 20) * 0.14:
            cells.append([a, t, *[float(v[i, j]) for v in readings]])
    return cells


def scrub(photos):
    # Read dark clusters relative to the surrounding bright sports surface.
    # A mark is retained as a candidate, not an identified species.
    u = np.arange(0.1, 66, 0.2)
    q = np.arange(0.1, 40, 0.2)
    bins = []
    for photo in photos:
        r, g, b = photo.grid(
            u, q, complex(pitch["x"], pitch["z"]), np.exp(1j * pitch["yaw"])
        ).astype(float)
        dark = (g < 95) & (r < 94) & (b < 92) & (g > r * 0.96)
        bins.append(dark.reshape(33, 10, 20, 10).mean((1, 3)))
    cells = []
    for i, j in zip(*np.where(bins[0] > 0.24)):
        cells.append([int(i * 2 + 1), int(j * 2 + 1), *[float(v[i, j]) for v in bins]])
    return cells


def measure():
    images = [Survey("saramago" + s + ".jpg") for s in ("", "21", "18")]
    return rounded(
        dict(
            site=site,
            pitch=pitch,
            cells=cover(images),
            scrub=scrub(images),
            crossings=[crossing(p) for p in images],
            sidelines=[pitches(p) for p in images],
            kerbs=[roadside(p) for p in images],
        )
    )


if __name__ == "__main__":
    Path("core/pirez-rise.json").write_text(
        json.dumps(measure(), sort_keys=True, separators=(",", ":")) + "\n"
    )
