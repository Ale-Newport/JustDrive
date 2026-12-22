"""Trace the open ground between the park housing and the row at Los Tarahales."""

from pathlib import Path
import json
import numpy as np
from scipy.ndimage import gaussian_filter1d, gaussian_filter
from scipy.stats import theilslopes
from homes import ortho

x = np.arange(100, 560) / 10
u = np.arange(1400, 1860) / 10


def rim(img, start):
    # Search windows are local to the two light bands bounding this site.
    ridge = gaussian_filter(img, (1, 4))
    # Align the sampling corridor approximately with the walls. A second
    # bright band in the south is the roof edge of the adjoining terrace.
    mask = abs(u[:, None] - start - 0.04 * x[None, :]) < 0.95
    peaks = np.where(mask, ridge, -np.inf).argmax(axis=0)
    cols = np.arange(10, len(x) - 10, 10)
    diff = ridge[peaks, np.arange(len(x))] - np.maximum(
        ridge[peaks - 6, np.arange(len(x))], ridge[peaks + 6, np.arange(len(x))]
    )
    cols = cols[diff[cols] > 10]
    fit = theilslopes(u[peaks[cols]], x[cols])
    keep = cols[abs(u[peaks[cols]] - fit.slope * x[cols] - fit.intercept) < 0.27]
    assert len(keep) > 19
    b, a = np.polyfit(x[keep], u[peaks[keep]], 1)
    return np.array([a, b]), len(keep)


def track(img):
    # Dynamic programming across one-metre transects. Keep each trace
    # independent and stop before the pale feature splits at the eastern end.
    cols = np.arange(10, 411, 10)
    rows = np.where((u >= 155) & (u <= 168))[0]
    v = gaussian_filter(img, (2.25, 4))[rows][:, cols]
    delta = u[rows, None] - u[rows]
    cost = np.where(abs(delta) <= 1.21, delta**2 * 9, np.inf)
    score = v[:, 0]
    prev = []
    for field in v.T[1:]:
        options = score[None, :] - cost
        prev.append(options.argmax(axis=1))
        score = field + options.max(axis=1)
    path = [score.argmax()]
    for back in reversed(prev):
        path.append(back[path[-1]])
    trace = u[rows[path[::-1]]]
    return trace


def survey():
    images = [ortho(u[:, None], -x[None, :], yr) for yr in ("21", "")]
    results = {}
    for name, start in [("north", 149), ("south", 178)]:
        pair = [rim(img, start) for img in images]
        a, b = [f for f, n in pair]
        error = float(abs((a[0] - b[0]) + (a[1] - b[1]) * x).max())
        print(name, pair, "residuo", error)
        assert error < 0.32
        results[name] = np.mean([a, b], axis=0).round(5).tolist()
    a, b = [track(img) for img in images]
    err = np.abs(a - b)
    print("traza", len(a), "diferencia", np.percentile(err, [50, 90, 100]))
    assert np.median(err) < 0.65 and (err <= 1).sum() >= 25
    # Interpolate ambiguous sections between reliable matches.
    good = np.flatnonzero(err <= 1)
    assert good[0] == 0 and good[-1] >= 33
    path = np.interp(np.arange(good[-1] + 1), good, (a[good] + b[good]) / 2)
    results["start"] = 11
    results["path"] = gaussian_filter1d(path, 0.72).round(2).tolist()
    results["matches"] = good.tolist()
    return results


if __name__ == "__main__":
    data = survey()
    Path("core/hoya-plot.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )
