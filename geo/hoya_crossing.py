"""Re-estimate the crossing at the park on two pinned Hoya flights."""

import json
from pathlib import Path
import numpy as np
from scipy.signal import find_peaks, peak_widths
from homes import ortho

step = 0.025
u = np.arange(200, 218, step)
q = np.arange(-6, 6, step)


def intervals(y, grid, peaks):
    # Half prominence, not an absolute white threshold in tree shadow.
    _, _, a, b = peak_widths(y, peaks)
    return np.column_stack([grid[0] + step * a, grid[0] + step * b])


def runs(y):
    peaks = find_peaks(y, prominence=20, distance=30)[0]
    return intervals(y, u, peaks)


def lines(im):
    profile = im[(u > 207.1) & (u < 210.25)].mean(axis=0)
    peaks = find_peaks(profile, prominence=8, distance=26)[0]
    sides = intervals(profile, q, peaks)
    observed = []
    for k in peaks:
        lengths = runs(im[:, k - 3 : k + 4].mean(1))
        good = lengths[
            (lengths[:, 1] - lengths[:, 0] > 3.5)
            & (lengths[:, 1] - lengths[:, 0] < 4.5)
        ]
        observed.append(good[0] if len(good) == 1 else [np.nan, np.nan])
    return sides, np.array(observed)


def transverse(im, start, end, expected):
    segments = []
    for d in np.arange(start, end, 0.12):
        band = runs(im[:, abs(q - d) < 0.07].mean(1))
        for a, b in band:
            if abs((a + b) / 2 - expected) < 0.32 and 0.28 < b - a < 0.66:
                segments.append((a, b))
    assert len(segments) > 7
    print("Banda transversal", len(segments), np.median(segments, 0).round(2))
    return np.median(segments, 0).round(2).tolist()


def main():
    new = ortho(u[:, None], q[None, :], "")
    edges, spans = lines(new)
    previous, old = lines(ortho(u[:, None], q[None, :], "21"))
    assert len(previous) == 7 and len(edges) == 8
    assert np.isfinite(spans[:7]).all() and np.isnan(spans[7]).all()
    assert np.isfinite(old[:6]).all()
    for name, pairs, limits in [
        ("2021", previous, old),
        ("Máxima actualidad", edges, spans),
    ]:
        print(name, np.column_stack([pairs, limits]).round(2))
    lengths = np.nanmedian(spans, axis=0)
    centers = edges.mean(axis=1)
    pitch = round(float(np.median(np.diff(centers))), 2)
    width = round(float(np.median(np.diff(edges[:7]))), 2)
    assert 0.97 < pitch < 1.04 and 0.49 < width < 0.58
    a, b = lengths.round(2)
    rows = []
    for i, (left, right) in enumerate(edges):
        first, last = spans[i] if i < 7 else lengths
        rows.append([first, last, left, right])
    for j in (1, 2):
        x = centers[-1] + j * pitch
        rows.append([a, b, x - width / 2, x + width / 2])
    # Infer lateral extent of the stop lines where shadow masks the ends.
    north = transverse(new, -0.16, 1.56, 204.5)
    south = transverse(new, -3.1, -0.38, 212.95)
    result = dict(
        fromU=a,
        toU=b,
        previous=np.nanmedian(old, axis=0).round(2).tolist(),
        full=7,
        partial=1,
        bars=[north + [-0.23, 3.15], south + [-3.2, -0.27]],
        stripes=np.round(rows, 2).tolist(),
    )
    print("Paso", result["previous"], "->", a, b, pitch, width)
    Path("core/hoya-crossing.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    main()
