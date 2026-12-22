"""Reconstruct the steps and paving at the southern end of the palm court."""

import json
from pathlib import Path
import numpy as np
import rasterio as rio
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.signal import find_peaks
from parque import source, north, axis
from parque_history import history
from patios import read


def sample(rgb, u, q):
    p = north + axis * (u[:, None] + 1j * q)
    return np.stack(
        [
            map_coordinates(
                image,
                [(p.imag - 11400) * 5 - 0.5, (p.real - 45740) * 5 - 0.5],
                order=1,
            )
            for image in rgb
        ]
    )


def heights():
    # Keep only original 5 m grid centres, avoiding samples on the flight
    # itself. A shifted control window shows the sensitivity to placement.
    with rio.open(source("palmas.json", "mdt5.tif")) as src:
        assert src.crs.to_epsg() == 4083 and src.res == (5, 5)
        window = src.window(455725, 3108465, 455820, 3108590)
        h = src.read(1, window=window)
        x, y = rio.transform.xy(src.window_transform(window), *np.indices(h.shape))
    p = (
        np.array(x).flatten() - 410000 + 1j * (3120000 - np.array(y).flatten()) - north
    ) / axis

    def median(lo, hi):
        sel = (lo < p.real) & (p.real < hi) & (21 < p.imag) & (p.imag < 41)
        z = h.flatten()[sel]
        print("MDT", lo, hi, z, np.median(z))
        assert len(z) >= 4
        return float(np.median(z))

    lower, upper = median(155, 160), median(168, 175)
    assert 3 <= upper - lower <= 5
    print("wider windows", median(168, 176) - median(150, 160))
    return [lower, upper]


def survey():
    u = np.arange(15940, 16850, 5) / 100
    q = np.arange(1640, 4560, 5) / 100
    previous = history(u[:, None], q[None, :])
    older, current = [
        read("north.json", name) for name in ["hoya-sur21.jpg", "hoya-sur.jpg"]
    ]
    grids = [previous] + [sample(rgb, u, q).mean(0) for rgb in (older, current)]
    flights = []
    for grid in grids:
        centres, edges = [], []
        for start in [21, 33]:
            t = grid[:, (q > start) & (q < start + 7)].mean(1)
            ix = find_peaks(t, distance=12, prominence=5)[0]
            ix = ix[(u[ix] > 160.6) & (u[ix] < 167.86)]
            print("side", start, u[ix])
            centres.append(u[ix])
            if len(ix) < 9:
                continue
            # Search for a loss of contrast in the middle of the steps.
            # Estimate the width with each side's own peak positions.
            assert len(ix) == 9
            contrast = (grid[ix] - (grid[ix + 8] + grid[ix - 8]) * 0.5).mean(0)
            smooth = gaussian_filter1d(contrast, 3)
            limit = sum(np.median(smooth[(q > j) & (q < j + 6)]) for j in [21, 33]) / 4
            gap = q[(q > 27) & (q < 34) & (smooth < limit)]
            runs = np.split(gap, np.where(np.diff(gap) > 0.06)[0] + 1)
            middle = next(g for g in runs if g[0] < 30.5 < g[-1])
            edges.append([middle.min() - 0.025, middle.max() + 0.025])
        print("centre", np.round(edges, 2))
        t = grid[:, (q > 29.5) & (q < 31.6)].mean(1)
        ix = find_peaks(t, distance=6, prominence=4)[0]
        print("intermediate peaks", u[ix[(u[ix] > 160.6) & (u[ix] < 167.86)]])
        flights.append((centres, edges))

    positions, edges = flights[-1]
    assert np.shape(positions) == (2, 9) and np.shape(edges) == (2, 2)
    for past, widths in flights[:-1]:
        assert widths
        for line, ref in zip(past, positions):
            errors = np.min(abs(line[:, None] - ref), axis=1)
            print("registration", len(errors), np.max(errors))
            assert len(errors) >= 8 and max(errors) < 0.5
    # Reddish lozenges along the upper landing. Retain the three matches
    # and store the fourth (2021 only, uncertain under trees) separately.
    centres, inlays, rails, gardens = [], [], [], []
    for rgb in [older, current]:
        a, b = np.arange(1670, 1760) / 10, np.arange(160, 504) / 10
        red, green, _ = sample(rgb, a, b)
        profile = gaussian_filter1d(np.maximum(red - green - 15, 0).sum(axis=0), 4)
        ix = find_peaks(profile, distance=56, prominence=100)[0]
        peaks = b[ix]
        print("lozenges", peaks)
        centres.append(peaks)
        # Cross bands in the lower square, independent of the palm spacing.
        a, b = np.arange(1210, 1610) / 10, np.arange(213, 406) / 10
        light = sample(rgb, a, b).mean(0)
        line = gaussian_filter1d(light[:, 81:108].mean(1), 1.2)
        ix, props = find_peaks(-line, distance=18, prominence=16, width=(3, 14))
        ok = (a[ix] > 138) & (a[ix] < 153)
        inlays.append(np.stack([a[ix][ok], props["widths"][ok] / 10], axis=1))

        # Cross-profile of the two dark ribbons framing the central aisle.
        def transitions(line, distance):
            grad = gaussian_filter1d(line, 1.2, order=1)
            peaks = find_peaks(abs(grad), prominence=6, distance=4)[0]
            return distance[peaks], grad[peaks]

        t, d = transitions(light[(a >= 138) & (a < 156)].mean(0), b)
        band = (t > 26) & (t < 35)
        assert np.array_equal(np.sign(d[band]), [-1, 1, -1, 1])
        rails.append(t[band])
        # Bright edges separate the landing and the exercise area.
        # The middle portion is obscured by a crown. Use both flanks.
        a = np.arange(1730, 1830) / 10
        for start in [19, 39]:
            b = start + np.arange(80) / 10
            t, d = transitions(sample(rgb, a, b).mean((0, 2)), a)
            near, far = np.argmin(d), np.argmax(d)
            assert d[near] < -20 and d[far] > 20 and 3 < t[far] - t[near] < 5
            gardens.append([t[near], t[far]])

    print("ribbons", rails, "garden", gardens)
    assert np.max(np.ptp(rails, axis=0)) < 0.2 and np.max(np.ptp(gardens, axis=0)) < 0.2
    assert len(centres[0]) == 4 and len(centres[1]) == 3
    assert np.allclose(centres[0][:3], centres[1], atol=0.25)
    assert (
        np.shape(inlays) == (2, 4, 2)
        and np.max(abs(inlays[0][:, 0] - inlays[1][:, 0])) < 0.3
    )
    return dict(
        edges=np.mean(edges, axis=0).round(3).tolist(),
        stations=np.round(positions, 2).tolist(),
        levels=heights(),
        ribbons=np.mean(rails, axis=0).round(2).tolist(),
        garden=np.mean(gardens, axis=0).round(2).tolist(),
        inlays=np.mean(inlays, axis=0).round(2).tolist(),
        shaded=float(np.round(centres[0][3], 2)),
        lozenges=np.mean([p[:3] for p in centres], axis=0).round(2).tolist(),
    )


if __name__ == "__main__":
    data = survey()
    Path("core/park-plaza.json").write_text(json.dumps(data, sort_keys=True) + "\n")
