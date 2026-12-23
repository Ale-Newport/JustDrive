"""Sample the painted wedge and the side arm at Alférez / Germán Pirez.

The main origin is the OSM intersection. Positive station follows Alférez
south and positive q points west. The second frame starts at the lower
crossing and follows the last straight OSM segment of Germán Pirez.
"""

from pathlib import Path
import numpy as np
import json
from mall_walk import Survey, grid, peaks, rounded

site = dict(x=46055.1, z=10831.6, yaw=float(np.arctan2(33.8, -3.9)))
branch = dict(x=46041.5, z=10796.3, yaw=float(np.arctan2(35.3, 13.6)))


def nearest(rows, pos, tolerance):
    cand = [p for p in rows if abs(p[0] - pos) <= tolerance]
    return min(cand, key=lambda a: abs(a[0] - pos), default=None)


def extract(img):
    u = np.arange(-26.0, 33.01, 0.05)
    q = np.arange(-7.0, 16.01, 0.05)
    v = grid(img, site, u, q)

    def stripe(a):
        return peaks(u, a, prominence=6, width=(7, 16), distance=22)

    # Detect each diagonal independently. Use at least three transverse
    # profiles, excluding the borders as they converge at the southern end.
    cross = [
        (x, stripe(v[:, abs(q - x) < 0.065].mean(1))) for x in [-0.4, -0.2, 0, 0.2, 0.4]
    ]
    stripes = []
    for j in range(19):
        guess = -21.88 + 1.66 * j + 0.0055 * j * j
        samples = []
        for x, row in cross:
            p = nearest(row, guess + 0.82 * x, 0.4)
            if p is not None:
                samples.append([x, *p])
        fit = None
        if len(samples) >= 3:
            slope, center = np.polyfit(*np.array(samples).T[:2], 1)
            if 0.49 < slope < 1.24:
                fit = [
                    center,
                    slope,
                    np.median(np.array(samples)[:, 2]) / np.hypot(slope, 1),
                ]
        stripes.append(dict(fit=fit, samples=samples))
    # Cross the line that separates the western parking row from the lane.
    ii = np.rint((4.78 - 0.04 * u - q[0]) / 0.05).astype(int)
    ink = np.mean([v[np.arange(len(u)), ii + j] for j in range(-2, 3)], axis=0)
    cuts = peaks(u, ink, prominence=6, width=(14, 31), distance=29)
    dashes = [nearest(cuts, 0.71 + 2 * i, 0.35) for i in range(14)]
    # Only accept a bright, continuous kerb on the outside of the east lane.
    # Retain holes from deep building shadow on the latest flight.
    east = []
    for z in range(-23, 26):
        section = v[abs(u - z) < 0.24].mean(0)
        edges = np.flatnonzero((section[1:] < 106) & (section[:-1] >= 106))
        obs = nearest([(q[i],) for i in edges], -4.3 + 0.02 * z, 0.45)
        east.append([z, obs[0] if obs else None])
    t = np.arange(13.0, 31.01, 0.05)
    w = grid(img, branch, t, q)

    def along(x):
        return w[:, abs(q - x) < 0.11].mean(1)

    # Do not mistake the white letters or the much obliquer late line for
    # a bar. Look only for support at the transverse historical location.
    stop = [
        nearest(peaks(t, along(x), width=(5, 14), prominence=40), 25.43, 0.25)
        for x in np.arange(1.6, 2.81, 0.2)
    ]

    # Transverse brightness profiles through the two direction symbols.
    # Measure the shaft (clear of the branch) and the tip independently.
    def arrow(image, axis, xs, start, end):
        result = []
        for x in xs:
            line = image[np.abs(axis - x) < 0.075].mean(0)
            valid = np.flatnonzero((q >= start) & (q <= end) & (line >= 135))
            if len(valid) < 2:
                result.append(None)
            else:
                result.append([x, q[valid[0]], q[valid[-1]]])
        return result

    spur_arrow = arrow(
        w, t, [18.4, 19.3, 20, 20.55, 20.95, 21.2, 21.7, 22.2, 22.5], 1.34, 3.18
    )
    main_arrow = arrow(
        v, u, [10.55, 9.52, 8.52, 8.08, 7.77, 7.46, 7, 6.5, 6.15], -3.08, -1.03
    )
    # The word moved between flights. Retain the brightness maximum in
    # the projected letter band, excluding the narrow separator and bar.
    band = np.mean(w[:, (q >= 1.55) & (q <= 3.81)], axis=1)
    response = np.convolve(band, np.ones(22) / 22, mode="same")
    mask = (t >= 23.3) & (t <= 27.5) & (abs(t - 25.43) > 0.88)
    peak = np.argmax(response * mask)
    return dict(
        hatch=stripes,
        parking=dashes,
        east=east,
        stop=stop,
        spur_arrow=spur_arrow,
        main_arrow=main_arrow,
        lettering=[t[peak], response[peak]],
    )


def measure():
    flights = [
        extract(Survey("saramago" + suffix + ".jpg")) for suffix in ("", "21", "18")
    ]
    return rounded(dict(site=site, branch=branch, flights=flights))


if __name__ == "__main__":
    Path("core/pirez-fork.json").write_text(
        json.dumps(measure(), sort_keys=True, separators=(",", ":")) + "\n"
    )
