"""Measure the three transverse blue roofs facing Guillermo's car park.

The flights show parallax above the OSM ground outlines. Estimate each
length independently and anchor the median to its projecting wall.
"""

import gzip
import json
from pathlib import Path
import sys
import numpy as np
from scipy.ndimage import binary_closing
from central_walk import Survey
from guillermo_access import intervals


def length(photo, a, b):
    # Find the bluest continuous 80 cm strip across the roof. A seam in
    # the southern roof splits the strip in two in the latest flight.
    u = np.arange(-44, 46) * 0.1
    q = np.arange(-120, 51) * 0.1
    r, g, blue = photo.grid(u, q, (a + b) / 2, (b - a) / abs(b - a))
    metal = (blue - r > 18) & (blue > 150) & (g > r + 6)
    score = metal[:, (q >= -6) & (q < 1)].sum(1)
    first = np.argmax(np.convolve(score, np.ones(8), "valid"))
    signal = metal[first : first + 8].mean(0)
    mask = np.convolve(signal, [0.25, 0.5, 0.25], "same") > 0.46
    runs = intervals(q, binary_closing(mask, np.ones(4)), 5)
    assert len(runs) == 1 and runs[0][0] < -5 < 0 < runs[0][1]
    return round(float(runs[0][1] - runs[0][0]), 1)


def measure():
    with gzip.open("public/world/tiles/46_10.bin") as f:
        (row,) = [r for r in json.load(f) if r[:3] == [155, 463816, 101744]]
    assert len(row) == 305
    points = [complex(x, z) / 10 for x, z in zip(row[1::2], row[2::2])]
    photos = [
        Survey("guillermo-acceso" + suffix + ".jpg", 0.1) for suffix in ("", "21", "18")
    ]
    roofs = []
    for side in (88, 98, 110):
        lengths = [length(photo, points[side], points[side + 1]) for photo in photos]
        roofs.append(dict(side=side, flights=lengths, length=sorted(lengths)[1]))
    # Keep the decimetre vertices of every affected panel as a guard
    # against applying the measurements after a footprint edit.
    return dict(first=87, outline=row[175:239], roofs=roofs)


if __name__ == "__main__":
    target = Path("core/guillermo-roof.json")
    text = json.dumps(measure(), sort_keys=True, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert target.read_text() == text
    else:
        target.write_text(text)
    print(text, end="")
