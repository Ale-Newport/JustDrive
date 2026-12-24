"""Pedestrian crossing on Hortensia beyond Nardo, in the Mimosa PNOA crops."""

import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as nd
from central_walk import Survey
from gregorio import rnd, runs
from mimosa import origin, bearing, axis
from reina_sur import span

site = [-31.66, -52.68, 0.086]
anchor = origin + bearing * complex(*site[:2])
along = bearing * np.exp(1j * site[2])


def measure(img):
    u = np.arange(-4.5, 6, 0.025)
    q = np.arange(-5, 5, 0.025)
    field = nd.gaussian_filter(img.grid(u, q, anchor, along).mean(0), (2, 1.3))
    gaps = (np.roll(field, 20, 1) + np.roll(field, -20, 1)) / 2
    contrast = (field - gaps) / (field + gaps + 2)
    row = np.median(contrast[(u > 0.45) & (u < 1.6)], axis=0)
    stripes = []
    for i in range(-3, 4):
        band = abs(q - i - 0.11) < 0.45
        limits = span(row[band], q[band], 0.045)
        if (
            not limits
            or row[band].max() < 0.19
            or not 0.32 < limits[1] - limits[0] < 0.65
        ):
            continue
        t = np.mean(limits)
        profile = np.median(contrast[:, abs(q - t) < 0.1], axis=1)
        ends = span(nd.binary_closing(profile > 0.13, iterations=5), u, 0.5)
        # Reject the long bright edge merged with the pavement.
        if ends and ends[0] < 1 < ends[1] and 1 < ends[1] - ends[0] < 5:
            stripes.append([i, rnd(t), rnd(limits[1] - limits[0]), *ends])
    # Measure just the visible line, not the lettering or kerb.
    group = (u > 3.1) & (u < 4.65)
    zone = (q > -2.4) & (q < 0.45)
    level = np.median(field[group][:, zone], axis=1)
    back = np.percentile(level, 15)
    bounds = span(level, u[group], back + 0.48 * np.ptp(level))
    bar = None
    if bounds and np.ptp(level) > 40 and 0.3 < bounds[1] - bounds[0] < 0.69:
        t = np.mean(bounds)
        ink = np.median(field[abs(u - t) < 0.085], axis=0)
        base = np.median(field[abs(abs(u - t) - 0.62) < 0.08], axis=0)
        limits = span(nd.binary_closing(ink > 1.35 * base, iterations=5), q, 0.5)
        if limits and limits[1] - limits[0] > 1:
            bar = [rnd(t), rnd(bounds[1] - bounds[0]), *limits]
    return dict(stripes=stripes, bar=bar, divider=nardo(img))


def nardo(img):
    # Positive distances point towards Domingo Rodríguez Ojeda. Keep
    # only high contrast, isolated dashes before the edge of its deck.
    start = complex(45856.2, 9928.3)
    vector = complex(27.3, 18.9)
    u = np.arange(-22, 42, 0.05)
    q = np.arange(-1, 1, 0.05)
    field = img.grid(u, q, start, vector / abs(vector)).mean(0)
    field = nd.gaussian_filter(field, (0.9, 0.6))
    hot = np.where(abs(q[None, :] + 0.004 * u[:, None]) < 0.14, field, -1).max(1)
    ref = np.median(field[:, (0.36 < abs(q)) & (abs(q) < 0.54)], axis=1)
    marks = []
    for a, b in runs(nd.binary_closing(hot > 1.41 * ref, iterations=3)):
        if not 28 <= b - a <= 50:
            continue
        row = np.median(field[a + 4 : b - 4], axis=0)
        base = np.median(row[(abs(q) > 0.37) & (abs(q) < 0.6)])
        peak = max(row[abs(q) < 0.3])
        limits = span(row[abs(q) < 0.48], q[abs(q) < 0.48], (peak + base) / 2)
        if limits and peak - base > 60 and limits[1] - limits[0] < 0.46:
            marks.append([rnd(u[a]), rnd(u[b - 1]), rnd(np.mean(limits)), *limits])
    return marks


def main():
    flights = [measure(Survey("mimosa" + k + ".jpg", 0.1)) for k in ("", "21", "18")]
    data = dict(axis=axis, site=site, node=4278485246, flights=flights)
    text = json.dumps(data, separators=(",", ":")) + "\n"
    path = Path("core/hortensia.json")
    print(text)
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)


if __name__ == "__main__":
    main()
