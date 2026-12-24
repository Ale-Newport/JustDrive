"""Hatched island where Hortensia splits, with Cocotero and Gómez Bosch."""

import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as nd
from central_walk import Survey
from gregorio import rnd
from reina_sur import span

# Offsets east and south of OSM node 34668, which falls on the island.
origin = [45994, 9786.7]
centre = complex(*origin)
# First reading of every stroke, on the 2021 flight. The refinement can
# move each one sideways by half a metre and look for its two ends.
strokes = dict(
    west=[-6.96, -1.3, -3.2, -1.35, 0.4],
    east=[4.25, 5.5, 2, 9.3, 0.4],
    h0=[-3.0, -0.1, -1.2, 4.1, 0.4],
    h1=[-1.8, -1.4, 0.2, 4.2, 0.4],
    h2=[-0.4, -1.45, 1.9, 4.4, 0.4],
    h3=[1.1, -1.7, 3.6, 5.1, 0.4],
    h4=[2.1, -2.1, 4.5, 2.6, 0.4],
    split=[-8, 7.9, -5.3, 5.6, 0.15],
    rimA=[-3.17, -0.9, -3.95, 3.3, 0.18],
    rimB=[5.35, -3.6, 4.35, 4.9, 0.18],
    cocoBar=[-7.6, -3.9, -5, -6.2, 0.3],
    boschBar=[3.7, 12.8, 9.5, 12.8, 0.4],
    coco0=[-10.5, -10.5, -6.7, -7, 0.4],
    coco1=[-11.2, -9.8, -7.5, -6.3, 0.4],
    coco2=[-11.9, -9.1, -8.2, -5.6, 0.4],
    bosch0=[4.08, 14.75, 4.08, 19.7, 0.5],
    bosch1=[5, 14.75, 5, 19.7, 0.5],
    bosch2=[6.04, 14.75, 6.04, 19.7, 0.5],
    bosch3=[7.1, 14.75, 7.1, 19.7, 0.5],
    bosch4=[8.08, 14.75, 8.08, 19.7, 0.5],
    bosch5=[9.0, 14.75, 9.0, 19.7, 0.5],
)
# Points along the two curved edges of the island.
curves = dict(
    north=[
        [-2.2, -1.6],
        [-1.3, -1.62],
        [-0.4, -1.66],
        [0.5, -1.78],
        [1.4, -2],
        [2.3, -2.3],
        [3.1, -2.75],
        [3.9, -3.25],
        [4.7, -3.9],
    ],
    south=[
        [-4.6, 5.4],
        [-3.8, 5],
        [-2.9, 4.6],
        [-2, 4.36],
        [-1, 4.22],
        [0, 4.25],
        [1, 4.36],
        [2, 4.6],
        [3, 4.9],
        [3.8, 5.2],
    ],
)
# Kerb readings. The pavement is on the right-hand side of the direction
# of each list, except along the eastern side of Gomez Bosch.
kerbs = dict(
    bosch=[
        [15.6, -40.2],
        [14, -37],
        [12.5, -33.4],
        [11.0, -30.4],
        [11.75, -26.9],
        [10.75, -24.2],
        [9.75, -21.7],
        [8.8, -18.95],
        [8.2, -16.45],
        [7.75, -13.95],
        [7.4, -12],
        [6.25, -10.45],
        [4.5, -8.7],
        [2.5, -6.8],
        [1.4, -6.25],
        [0, -6.05],
        [-2.8, -6],
        [-4, -6.3],
        [-5, -6.75],
        [-6.6, -8.1],
        [-8, -9.5],
        [-10, -11.2],
        [-13, -14],
        [-16.5, -17.3],
        [-19.8, -20.1],
        [-24.2, -23.9],
    ],
    corner=[
        [-29.3, -20.7],
        [-24.1, -16.1],
        [-20, -12.7],
        [-12, -8.4],
        [-10, -6.7],
        [-8.3, -5.2],
        [-7.6, -4.1],
        [-7.2, -2.7],
        [-7, -1.1],
        [-7.1, 1.3],
        [-7.4, 3.2],
        [-8.2, 4.4],
        [-9.6, 5.9],
        [-11.4, 7.7],
        [-13.2, 9.5],
    ],
    south=[
        [-10.6, 15.1],
        [-8, 12.2],
        [-6.9, 11.1],
        [-5.8, 10],
        [-4, 8.5],
        [-3.1, 8.05],
        [-2, 8],
        [-0.8, 8.3],
        [0.8, 9],
        [2, 9.65],
        [3, 10.6],
        [3.45, 11.8],
        [3.55, 13.3],
        [3.45, 15],
        [3.4, 17],
        [3.4, 19.4],
    ],
    far=[
        [16.5, -21.9],
        [15.25, -18.7],
        [14.25, -16.2],
        [13.75, -13.95],
        [13, -10.7],
        [12.25, -7.7],
        [11.6, -5.2],
        [11.3, -3.1],
    ],
    bay=[[9.65, 12.6], [9.65, 14], [9.65, 16], [9.65, 18], [9.65, 19.4]],
)


def field(img, p, along, s, t):
    """Mean brightness on a grid along and across a direction."""
    return nd.gaussian_filter(img.grid(s, t, p, along).mean(0), (2, 1))


def stroke(img, x, z, X, Z, width):
    p, q = centre + complex(x, z), centre + complex(X, Z)
    along = (q - p) / abs(q - p)
    length = abs(q - p)
    s = np.arange(-1.2, length + 1.2, 0.025)
    t = np.arange(-1, 1, 0.025)
    level = field(img, p, along, s, t)
    offsets = []
    for lo in np.linspace(0.12, 0.72, 5) * length:
        row = np.median(level[(s > lo) & (s < lo + 0.16 * length)], axis=0)
        near = abs(t) < 0.5
        back = np.percentile(row, 25)
        top = row[near].max()
        if top < 1.18 * back:
            continue
        cut = back + 0.5 * (top - back)
        limits = span(np.where(near, row, 0), t, cut)
        if limits and limits[1] - limits[0] < width + 0.35:
            offsets.append([lo + 0.08 * length, *limits])
    if len(offsets) < 3:
        return
    offsets = np.array(offsets)
    mid = offsets[:, 1:].mean(1)
    slope, shift = np.polyfit(offsets[:, 0], mid, 1)
    if np.ptp(mid - slope * offsets[:, 0]) > 0.24:
        return
    # Follow the fitted axis to its two ends.
    k = np.arange(len(s))
    core = np.array(
        [np.median(level[i][abs(t - shift - slope * s[i]) < 0.07]) for i in k]
    )
    side = np.array(
        [
            np.median(
                level[i][abs(abs(t - shift - slope * s[i]) - width / 2 - 0.2) < 0.06]
            )
            for i in k
        ]
    )
    ends = span(nd.binary_closing(core > 1.16 * side, iterations=8), s, 0.5)
    if not ends or ends[1] - ends[0] < 0.55 * length:
        return
    a, b = [p + along * complex(v, shift + slope * v) - centre for v in ends]
    wide = np.median(offsets[:, 2] - offsets[:, 1])
    return [rnd(v) for v in (a.real, a.imag, b.real, b.imag, wide)]


def trace(img, points, sign, reach, limits):
    """Move each point across the line to the strongest edge of one sign."""
    line = np.array([complex(*p) for p in points])
    out = []
    for i, p in enumerate(line):
        along = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
        along /= abs(along)
        s = np.arange(-0.3, 0.31, 0.05)
        t = np.arange(-1.5, 1.5, 0.025)
        rgb = img.grid(s, t, centre + p, along)
        row = nd.gaussian_filter1d(np.median(rgb.mean(0), axis=0), 3)
        slope = sign * np.gradient(row, 0.025) * (abs(t) < reach)
        j = np.argmax(slope)
        # Bodywork and roofs give much steeper edges than a kerb.
        good = limits[0] < slope[j] < limits[1] and abs(t[j]) < reach - 0.06
        v = t[j] if good else None
        if v is None:
            out.append(None)
            continue
        z = p + along * 1j * v
        out.append([rnd(z.real), rnd(z.imag)])
    return out


def word(img, x, z, yaw):
    """Extent of the word STOP, in the frame of its own lane."""
    along = np.exp(1j * np.deg2rad(yaw))
    s = np.arange(-2, 2, 0.025)
    level = nd.gaussian_filter(
        img.grid(s, s, centre + complex(x, z), along).mean(0), 1.5
    )
    back = np.median(level)
    hot = level > back + 0.45 * (np.percentile(level, 99.5) - back)
    near = nd.binary_opening(hot, iterations=1)
    near &= (abs(s)[:, None] < 1.2) & (abs(s) < 1.4)
    a, b = np.where(near)
    return [rnd(v) for v in (s[a].min(), s[a].max(), s[b].min(), s[b].max())]


def main():
    flights = []
    for k in ("", "21", "18"):
        img = Survey("acacia" + k + ".jpg", 0.1)
        flights.append(
            dict(
                strokes={n: stroke(img, *v) for n, v in strokes.items()},
                # The outer edge of each line, on the side of the lane.
                curves={
                    n: trace(img, v, 1 if n == "north" else -1, 0.45, (90, 900))
                    for n, v in curves.items()
                },
                kerbs={
                    n: trace(img, v, -1 if n in ("far", "bay") else 1, 0.75, (38, 420))
                    for n, v in kerbs.items()
                },
                words=[word(img, -5.3, 1.35, -90), word(img, 1.2, 6.4, 30.5)],
            )
        )
    data = dict(origin=origin, flights=flights)
    text = json.dumps(data, separators=(",", ":")) + "\n"
    path = Path("core/cocotero.json")
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
        for key in ("strokes", "curves", "kerbs"):
            for n in flights[0][key]:
                print(n)
                for f in flights:
                    print("   ", json.dumps(f[key][n]))
        print([f["words"] for f in flights])


if __name__ == "__main__":
    main()
