"""Parking area and school wall on the bend of Germán Pirez.

The frame follows the long plaza joint. Coordinates and all offsets are
local estimates in metres. Keep the image measurements and misses separate
from the regular spacing used to fill the occlusions.
"""

import json
from pathlib import Path
import numpy as np
from mall_walk import Survey, grid, peaks, rounded

site = dict(x=46000, z=10650, yaw=0.165)
u = np.arange(-26.0, 56.01, 0.05)
q = np.arange(-30.0, 56.01, 0.05)


def bays(m, east):
    # Compare each possible division with the flanks, suppressing the
    # large flat highlights from parked vehicles. The east side is shaded.
    zone = (11.52, 15.46) if east else (1.22, 5.08)
    values = m[(u > zone[0]) & (u < zone[1])]
    scores = values - 0.5 * (np.roll(values, 7, axis=1) + np.roll(values, -7, axis=1))
    y = np.median(scores, axis=0)
    out = []
    for i in range(18 if east else 12):
        expected = (-24.6 if east else -25.62) + 2.5 * i
        at = (q > expected - 0.24) & (q < expected + 0.24)
        j = int(np.argmax(np.where(at, y, -999)))
        contrast = y[j]
        n = int((scores[:, j] > (5 if east else 16)).sum())
        ok = contrast >= (5 if east else 17) and n >= 0.54 * len(values)
        out.append(dict(q=q[j], contrast=contrast, n=n, total=len(values), ok=bool(ok)))
    return out


def paving(m):
    # Light transverse joints, in the unshaded portions of the old frames.
    row = np.median(m[(u > 18) & (u < 24)], axis=0)
    pk = peaks(q, row, prominence=17, width=(3, 13))
    out = []
    for x in np.arange(-21.34, 25.25, 5.16):
        choice = [a for a in pk if abs(a[0] - x) < 0.35]
        if choice:
            z, w, c = max(choice, key=lambda t: t[2])
            out.append(dict(q=z, width=w, contrast=c))
        else:
            out.append(None)
    samples = []
    for z in np.arange(-22, 20, 6):
        y = np.median(m[:, abs(q - z) < 1.9], axis=1)
        s = (u > 19.5) & (u < 22.5)
        signal = y[s].max() - np.median(y[s])
        if signal > 18:
            samples.append(u[s][np.argmax(y[s])])
    return dict(rows=out, samples=samples, x=np.median(samples) if samples else None)


def limits(m):
    # Pick a positive step from asphalt to the raised plaza. Sample
    # every 20 cm, whether the corresponding parking bay is occupied or not.
    z = m[:, (q >= -24) & (q < 21)][:, ::4]
    r = np.where((u >= 15.45) & (u < 16.75))[0]
    slope = z[r + 3] - z[r - 2]
    ok = slope.max(axis=0) > 23
    x = u[r[slope.argmax(axis=0)[ok]]]
    return dict(x=np.median(x) if ok.any() else None, n=int(ok.sum()), total=len(ok))


def wall(m):
    # The crown is a thin bright line seen against a different shadow
    # in each flight. Sample the line, not the moving edge of the shadow.
    x = np.where((u > 4) & (u <= 42))[0][::4]
    predicted = 20.25 + 0.616 * u[x]
    k = np.rint((predicted - q[0]) / 0.05).astype(int)[:, None] + np.arange(-12, 13)
    a = m[x[:, None], k]
    i = k[np.arange(len(x)), a.argmax(axis=1)]
    contrast = m[x, i] - 0.5 * (m[x, i - 10] + m[x, i + 10])
    ok = contrast > 39
    slope, offset = np.polyfit(u[x[ok]], q[i[ok]], 1)
    error = np.median(abs(u[x[ok]] * slope + offset - q[i[ok]]))
    return dict(slope=slope, offset=offset, error=error, n=int(ok.sum()), total=len(ok))


def stripe(m):
    # Candidate for a directional arrow visible in maximum actuality.
    t = np.linspace(29.8, 32.4, 22)
    y = 35.56 + 0.505 * (t - 29.8)
    from scipy.ndimage import map_coordinates

    def line(d):
        return map_coordinates(m, ((t - u[0]) / 0.05, (y + d - q[0]) / 0.05), order=1)

    profiles = []
    for d in np.arange(-0.5, 0.51, 0.05):
        contrast = line(d) - 0.5 * (line(d - 0.46) + line(d + 0.46))
        profiles.append(
            dict(
                delta=d,
                contrast=np.median(contrast),
                n=int((contrast > 22).sum()),
                total=len(t),
            )
        )
    return max(profiles, key=lambda p: p["contrast"])


def edge_cover(photos):
    # Reuse the green fraction of the neighbouring patch in pirez.py.
    xs = np.arange(-14, 18, 0.2)
    zs = np.arange(-48, 0, 0.2)
    bins = []
    red = []
    from scipy.ndimage import label, find_objects

    for img in photos:
        r, g, b = img.grid(
            xs, zs, complex(site["x"], site["z"]), np.exp(1j * site["yaw"])
        ).astype(float)
        green = (g - (r + b) * 0.5 > 5.5) & (g > 42) & (g < 116)
        bins.append(green.reshape(16, 10, 24, 10).mean((1, 3)))
        mask = (
            (r > 80)
            & (r > 1.41 * g)
            & (r > 1.45 * b)
            & (xs[:, None] < 0)
            & (abs(zs + 24) < 5)
        )
        lab, n = label(mask)
        parts = []
        for i, k in enumerate(find_objects(lab), 1):
            count = int((lab[k] == i).sum())
            if count > 24:
                a, c = k
                parts.append(
                    dict(
                        x=xs[a.start] - 0.1,
                        z=zs[c.start] - 0.1,
                        X=xs[a.stop - 1] + 0.1,
                        Z=zs[c.stop - 1] + 0.1,
                        count=count,
                    )
                )
        red.append(parts)
    cells = []
    for i, j in zip(*np.where(bins[0] > 0.24)):
        x, z = int(2 * i - 13), int(2 * j - 47)
        if z > -29 and (x > -3 or z > -5 or z < -20 and x > -7):
            continue
        cells.append([x, z, *[float(t[i, j]) for t in bins]])
    return dict(cells=cells, red=red)


def measure():
    photos = [Survey("saramago" + s + ".jpg") for s in ("", "21", "18")]
    images = [grid(img, site, u, q) for img in photos]
    slots = []
    for east in (False, True):
        views = [bays(m, east) for m in images]
        valid = [(i, r["q"]) for i, r in enumerate(views[0]) if r["ok"]]
        assert len(valid) >= 4
        pitch, start = np.polyfit(*np.array(valid).T, 1)
        slots.append(dict(start=start, pitch=pitch, views=views))
    return rounded(
        dict(
            site=site,
            garden=edge_cover(photos),
            slots=slots,
            plaza=[paving(m) for m in images],
            edge=[limits(m) for m in images],
            wall=[wall(m) for m in images],
            arrow=[stripe(m) for m in images],
        )
    )


if __name__ == "__main__":
    Path("core/pirez-court.json").write_text(
        json.dumps(measure(), sort_keys=True, separators=(",", ":")) + "\n"
    )
