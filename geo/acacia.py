"""Hortensia from Nardo to its second zebra and the single lane of Acacia."""

import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as nd
from central_walk import Survey
from gregorio import rnd
from reina_sur import span

# Origin on OSM node 4278485252, looking down the one-way street.
axis = [45939.1, 9844.4, 73, -75.7]
origin = complex(*axis[:2])
bearing = complex(*axis[2:]) / abs(complex(*axis[2:]))
# Node of Acacia and the direction of its last 50 m, towards Hortensia.
mouth = origin + bearing * complex(11.75, -0.35)
lane = mouth - (origin + bearing * complex(13.43, -50.32))
lane /= abs(lane)
sites = [(4278485252, 0, 0.45), (4278485255, 65.5, 0.05)]
# Stations clear of parked cars in at least two flights.
stations = [-84, -60, -40, -20, -14, -9, -3, 3, 21, 40, 50, 60, 62.5, 69, 71]


def soft(img, u, q, anchor=origin, along=bearing):
    return nd.gaussian_filter(img.grid(u, q, anchor, along).mean(0), (2, 1.3))


def crossing(img, s, mid):
    u = np.arange(-7, 4, 0.025)
    q = np.arange(-6, 6, 0.025)
    field = soft(img, u + s, q)
    gaps = (np.roll(field, 20, 1) + np.roll(field, -20, 1)) / 2
    contrast = (field - gaps) / (field + gaps + 2)
    # Use the half of the stripes outside the building's shadow in MA.
    row = np.median(contrast[(u > 0.2) & (u < 1.6)], axis=0)
    stripes = []
    for i in range(-3, 3):
        band = abs(q - i - mid) < 0.45
        limits = span(row[band], q[band], 0.045)
        if not limits or row[band].max() < 0.11:
            continue
        if not 0.3 < limits[1] - limits[0] < 0.66:
            continue
        t = np.mean(limits)
        profile = np.median(contrast[:, abs(q - t) < 0.1], axis=1)
        ends = span(nd.binary_closing(profile > 0.13, iterations=6), u, 0.5)
        if ends and 3.4 < ends[1] - ends[0] < 5.6:
            stripes.append([i, rnd(t), rnd(limits[1] - limits[0]), *ends])
    group = (u > -6) & (u < -2.95)
    level = np.median(field[group][:, abs(q + 1.4) < 1.1], axis=1)
    back = np.percentile(level, 15)
    bounds = span(level, u[group], back + 0.48 * np.ptp(level))
    bar = None
    if bounds and np.ptp(level) > 35 and 0.3 < bounds[1] - bounds[0] < 0.72:
        t = np.mean(bounds)
        ink = np.median(field[abs(u - t) < 0.085], axis=0)
        base = np.median(field[abs(abs(u - t) - 0.66) < 0.09], axis=0)
        limits = span(nd.binary_closing(ink > 1.35 * base, iterations=5), q, 0.5)
        if limits and limits[1] - limits[0] > 1:
            bar = [rnd(t), rnd(bounds[1] - bounds[0]), *limits]
    return dict(stripes=stripes, bar=bar)


def stop(img):
    """Bar across the whole mouth of Acacia, and the centre of the word."""
    s = np.arange(-14, -1.6, 0.025)
    q = np.arange(-5.5, 5, 0.025)
    field = soft(img, s, q, mouth, lane)
    near = (s > -4.2) & (s < -2)
    level = np.median(field[near][:, abs(q + 0.6) < 1.5], axis=1)
    bounds = span(level, s[near], np.percentile(level, 15) + 0.48 * np.ptp(level))
    t = np.mean(bounds)
    ink = np.median(field[abs(s - t) < 0.07], axis=0)
    base = np.median(field[abs(abs(s - t) - 0.55) < 0.08], axis=0)
    limits = span(nd.binary_closing(ink > 1.3 * base, iterations=5), q, 0.5)
    zone = (s > -7.6) & (s < -4.4)
    text = field[zone][:, abs(q) < 1.5]
    hot = text > np.median(text) + 0.5 * (text.max() - np.median(text))
    a, b = np.where(hot)
    word = [rnd(s[zone][a].min()), rnd(s[zone][a].max())]
    word += [rnd(q[abs(q) < 1.5][b].min()), rnd(q[abs(q) < 1.5][b].max())]
    return dict(bar=[rnd(t), rnd(bounds[1] - bounds[0]), *limits], word=word)


def edge(q, level, lo, hi, sign, cut):
    slope = np.gradient(level, 0.025) * sign * ((q > lo) & (q < hi))
    i = np.argmax(slope)
    # Reject a peak against the limits of the window or on a bodywork edge.
    return rnd(q[i]) if cut < slope[i] < 420 and lo + 0.1 < q[i] < hi - 0.1 else None


def kerbs(img):
    q = np.arange(-9, 6.5, 0.025)
    rows = []
    for s in stations:
        u = np.arange(s - 0.8, s + 0.8, 0.1)
        level = np.median(img.grid(u, q, origin, bearing).mean(0), axis=0)
        level = nd.gaussian_filter1d(level, 5)
        left = edge(q, level, -5.75, -2.75, -1, 60)
        rows.append([s, left, edge(q, level, 2.25, 3.9, 1, 60)])
    return rows


def boxes(img):
    """Ends of the worn yellow boxes at the three vehicle entrances."""
    u = np.arange(-72, 12, 0.05)
    q = np.arange(1.35, 2.45, 0.05)
    red, green, blue = img.grid(u, q, origin, bearing)
    tint = nd.gaussian_filter((red + green) / 2 - blue, (3, 1))
    level = np.median(tint, axis=1)
    out = []
    for mid in (-64.1, -28.6, 5.4):
        ends = []
        for side in (-1, 1):
            zone = (side * (u - mid) > 1.8) & (side * (u - mid) < 3.4)
            i = np.argmax(level[zone])
            inner = level[abs(u - mid) < 1.2].min()
            # A car hides the line, or leaves the maximum at a limit.
            good = 1.5 < level[zone][i] - inner < 14 and 3 < i < zone.sum() - 4
            ends.append(rnd(u[zone][i]) if good else None)
        out.append(ends)
    return out


def main():
    flights = []
    for k in ("", "21", "18"):
        img = Survey("acacia" + k + ".jpg", 0.1)
        flights.append(
            dict(
                walks=[crossing(img, s, mid) for _, s, mid in sites],
                stop=stop(img),
                kerbs=kerbs(img),
                boxes=boxes(img),
            )
        )
    data = dict(axis=axis, sites=sites, flights=flights)
    text = json.dumps(data, separators=(",", ":")) + "\n"
    path = Path("core/acacia.json")
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
        for f in flights:
            for key, value in f.items():
                print(key, json.dumps(value))


if __name__ == "__main__":
    main()
