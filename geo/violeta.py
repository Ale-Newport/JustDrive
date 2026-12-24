"""Shadowed crossing in Violeta and the transverse strip in Gardenia.

All values use the local longitudinal/transverse axes of the Mimosa extract.
Return only the visible length of each stripe. Do not extrapolate in shade.
"""

import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as nd
from central_walk import Survey
from gregorio import rnd
from mimosa import origin, bearing, axis
from reina_sur import span


def crossing(img):
    u = np.arange(38.5, 46, 0.025)
    q = np.arange(-53, -45, 0.025)
    field = nd.gaussian_filter(img.grid(u, q, origin, bearing).mean(0), (2, 1.3))
    gaps = (np.roll(field, 20, 1) + np.roll(field, -20, 1)) / 2
    contrast = (field - gaps) / (field + gaps + 2)
    level = np.median(contrast[(u > 42.8) & (u < 44)], axis=0)
    stripes = []
    for i in range(-51, -46):
        zone = abs(q - i + 0.09) < 0.47
        if level[zone].max() < 0.12:
            continue
        limits = span(level[zone], q[zone], 0.04)
        if not limits or not 0.26 < limits[1] - limits[0] < 0.7:
            continue
        t = np.mean(limits)
        row = np.median(contrast[:, abs(q - t) < 0.115], axis=1)
        mask = nd.binary_closing(row > 0.105, iterations=4)
        along = span(mask, u, 0.5)
        if along and along[1] - along[0] > 1 and along[0] < 43.8 < along[1]:
            stripes.append([rnd(t), rnd(limits[1] - limits[0]), *along])
    return stripes


def gardenia(img):
    u = np.arange(87, 100, 0.025)
    q = np.arange(-53, -50, 0.025)
    field = nd.gaussian_filter(img.grid(u, q, origin, bearing).mean(0), (2, 1.3))
    row = np.median(field[(u > 91) & (u < 95)], axis=0)
    level = np.percentile(row, 15) + 0.48 * np.ptp(row)
    extent = span(row, q, level)
    assert extent and 0.25 < extent[1] - extent[0] < 0.7
    t = np.mean(extent)
    mid = np.median(field[:, abs(q - t) < 0.075], axis=1)
    base = np.median(field[:, abs(abs(q - t) - 0.53) < 0.075], axis=1)
    mask = nd.binary_closing(mid > 1.45 * base, iterations=4)
    along = span(mask, u, 0.5)
    assert along and along[0] < 92 < along[1]
    return [rnd(t), rnd(extent[1] - extent[0]), *along]


def main():
    flights = []
    for tag in ("", "21", "18"):
        image = Survey("mimosa" + tag + ".jpg", 0.1)
        sample = dict(stripes=crossing(image), bar=gardenia(image))
        print(tag or "MA", sample)
        flights.append(sample)
    path = Path("core/violeta.json")
    text = json.dumps(dict(axis=axis, node=4278485237, flights=flights), separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)


if __name__ == "__main__":
    main()
