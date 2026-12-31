"""Fit the paint of the row facing Guillermo Santana Rivero.

Seeds are the heads of the dividers and approximate outward bearings
in the latest PNOA. Older flights show parking but lack these lines.
Retain the seed where a vehicle or canopy obscures the paint.
"""

import json
from pathlib import Path
import sys
import numpy as np
from scipy.ndimage import map_coordinates
from central_walk import Survey

# Decimetres east/south from the northwest corner and radians from east.
seeds = [
    (435, 588, -0.36),
    (443, 611, -0.33),
    (451, 633, -0.31),
    (457, 657, -0.25),
    (463, 681, -0.2),
    (466, 705, -0.18),
    (469, 729, -0.14),
    (471, 753, -0.1),
    (472, 777, -0.06),
    (472, 801, -0.04),
    (471, 825, -0.03),
    (469, 848, -0.01),
    (466, 871, 0.02),
    (463, 894, 0.08),
    (457, 917, 0.15),
    (451, 939, 0.2),
    (442, 961, 0.24),
    (433, 982, 0.31),
    (423, 1003, 0.37),
    (412, 1024, 0.42),
]


def fit(light, x, z, angle):
    # A bright, narrow line with darker pixels on both sides. Fit the
    # bearing and lateral offset together, preferring small changes.
    angles = angle + np.arange(-8, 9) * 0.01
    axis = np.exp(1j * angles[:, None, None])
    offsets = np.arange(-6, 7) * 0.5
    p = complex(x, z) + axis * (np.arange(46) + 1j * offsets[:, None])

    def sample(points):
        return map_coordinates(light, [points.imag - 0.5, points.real - 0.5], order=1)

    middle = sample(p)
    side = axis * 2.4j
    contrast = middle - np.maximum(sample(p + side), sample(p - side))
    signal = np.clip((contrast - 14) / 60, 0, 1) * np.clip((middle - 80) / 35, 0, 1)
    score = signal.sum(2) - abs(offsets) * 0.45 - abs(angles[:, None] - angle) * 12
    i, j = np.unravel_index(score.argmax(), score.shape)
    evidence = int((signal[i, j] > 0.5).sum())
    base = complex(x, z)
    if evidence >= 10:
        angle = angles[i]
        base += np.exp(1j * angle) * 1j * offsets[j]
    return [
        round(base.real / 10, 3),
        round(base.imag / 10, 3),
        round(float(angle), 3),
        evidence,
    ]


def measure():
    photo = Survey("guillermo-acceso.jpg", 0.1)
    assert photo.corner == complex(46450, 10170)
    light = photo.rgb.mean(axis=0)
    lines = [fit(light, *seed) for seed in seeds]
    assert sum(count >= 10 for _, _, _, count in lines) >= 10
    for a, b in zip(lines, lines[1:]):
        assert 2.0 < abs(complex(*a[:2]) - complex(*b[:2])) < 2.7
    return lines


if __name__ == "__main__":
    path = Path("core/guillermo-bays.json")
    text = json.dumps(measure(), separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
    print(text, end="")
