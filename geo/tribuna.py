"""Measure the east entrance and the adjacent crossing in three PNOA layers."""

import json
from pathlib import Path
import numpy as np
from scipy import ndimage as ndi
from scipy.signal import find_peaks
from segura import plan, origin, axis, read


def sample(data, p):
    xy = origin + axis * (p + 1j * (plan["origin"] + plan["slope"] * p.real))
    return ndi.map_coordinates(
        data, [(xy.imag - 11380) * 5 - 0.5, (xy.real - 45110) * 5 - 0.5], order=1
    )


def crossing(data):
    u = np.arange(975, 1201) / 10
    q = np.arange(-108, 111) / 20
    m = sample(data, u[:, None] + 1j * q)
    # Detect ten complete belts. The western kerb produces another,
    # narrow and intermittent peak under the crowns. Do not retain it.
    profile = m[np.abs(u - 115) < 1.55].mean(0)
    peaks, props = find_peaks(profile, prominence=10, width=4, distance=14)
    take = abs(q[peaks]) < 5
    k = peaks[take]
    assert len(k) == 10 and np.all(abs(np.diff(q[k]) - 1) < 0.16)
    width = np.median(props["widths"][take]) / 20
    # Contrast with the troughs half a period on either side. Require a
    # majority of stripes longitudinally, keeping peak width at half height.
    contrast = m[:, k] - 0.5 * (m[:, k - 10] + m[:, k + 10])
    score = np.median(contrast, axis=1)
    i = u[(abs(u - 115) < 3) & (score > 0.5 * score[abs(u - 115) < 1.5].mean())]
    assert 3.75 < i[-1] - i[0] < 4.55
    # The first flight is the only one with an unobstructed forward arrow.
    shaft = m[(u > 101) & (u < 103)].mean(axis=0)
    mid = q[np.argmax(shaft * (abs(q - 1.7) < 0.55))]
    line = np.median(m[:, abs(q - 1.7) < 1.45], axis=1)
    j = np.argmax(line * (abs(u - 110.8) < 0.45))
    print(
        "centres",
        q[k],
        "width",
        round(width, 3),
        "ends",
        i[[0, -1]],
        "bar",
        u[j],
        "shaft",
        mid,
    )
    return q[k], width, i[[0, -1]], u[j]


def facade():
    # The eastern vertices of the southern and northern gate buildings.
    outlines = json.loads(Path("apps/web/venues.json").read_text())

    def front(key, j):
        points = next(row for row, k in outlines.items() if k == key)
        a = np.array(points.split(","), float).reshape(-1, 2)[j] / 10
        p = (complex(*a) - origin) / axis
        return p - 1j * (plan["origin"] + p.real * plan["slope"])

    return front(838329843, 6), front(838329834, 5)


def square(data, a, b):
    # Project parallel to the gate face, independently of the street grid.
    t = np.arange(510) / 10
    d = np.arange(111) / 10
    m = sample(data, a + (b - a) / abs(b - a) * (t[:, None] + 1j * d))
    profile = np.median(m[t > 22], axis=0)
    steps = []
    for low, high in [(2.8, 4.4), (6.3, 7.7)]:
        k = d[(d >= low) & (d <= high)]
        steps.append(k[np.argmin(profile[(d >= low) & (d <= high)])])
    # Persistent transverse seams. There is partial occlusion to the south.
    level = m[:, (d > 2.3) & (d < 8.9)].mean(1)
    i, _ = find_peaks(-level, distance=30, prominence=13)
    seams = t[i][t[i] > 15]
    assert len(seams) == 3 and np.all(abs(np.diff(seams) - 12.9) < 0.35)
    print("plaza", steps, seams)
    return steps, seams


def main():
    a, b = facade()
    profiles = []
    fronts = []
    for year in ["2018", "2021", ""]:
        data = read("north.json", "fondos" + year + ".jpg").mean(0)
        profiles.append(crossing(data))
        fronts.append(square(data, a, b))

    def combine(rows):
        return [np.round(np.median(col, axis=0), 2).tolist() for col in zip(*rows)]

    centres, width, ends, bar = combine(profiles)
    bands, seams = combine(fronts)
    result = dict(
        centres=centres,
        width=width,
        ends=ends,
        bar=bar,
        front=[[round(x.real, 3), round(x.imag, 3)] for x in [a, b]],
        bands=bands,
        seams=seams,
    )
    Path("core/tribuna.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    main()
