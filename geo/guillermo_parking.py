"""Two crossings inside the Guillermo car park, local east/south axes (m).

The OSM nodes are the routing anchors, not the centres of the stripes.
The newer photograph is fitted independently in each drive aisle.
"""

import json
from pathlib import Path
import sys

import numpy as np
from feria_walk import rounded
from guillermo_access import Survey, intervals

sites = (
    (12047756773, 56623, 46486.2 + 10221.5j, -2.175, 5),
    (12047756772, 188703, 46477.4 + 10227.8j, -2.226, 4),
)
u = np.arange(-5, 3.01, 0.025)
q = np.arange(-3.6, 3.61, 0.025)


def extract(frames, node, edge, centre, yaw, n):
    def read(frame):
        return frame.grid(u, q, centre, np.exp(1j * yaw)).mean(0)

    gray, *older = [read(frame) for frame in frames]

    def bands(im, threshold):
        profile = np.median(im[(u > -1.32) & (u < 0.72)], axis=0)
        return np.array(intervals(q, profile > threshold, 0.29))

    stripes = bands(gray, 170)
    assert len(stripes) == n
    for level in (160, 180):
        assert np.max(np.abs(bands(gray, level) - stripes)) < 0.13
    # In the inner aisle the edge stripe joins a longitudinal stripe.
    # Retain the observed right edge and infer only its width.
    joined = np.flatnonzero(np.diff(stripes).ravel() > 0.67).tolist()
    assert joined == ([0] if n == 4 else [])
    if joined:
        stripes[0, 0] = stripes[0, 1] - np.median(np.diff(stripes[1:]))
    rows = []
    for a, b in stripes:
        mid = (a + b) / 2
        profile = np.median(gray[:, abs(q - mid) < 0.13], axis=1)
        # A utility cover cuts across one stripe in each pass.
        parts = [
            (lo, hi)
            for lo, hi in intervals(u, profile > 155, 0.21)
            if lo > -2.5 and hi < 1.8
        ]
        assert parts and parts[-1][1] - parts[0][0] > 2.8
        rows.append([parts[0][0], parts[-1][1], mid, b - a])
    bar = np.median(gray[:, abs(q) < 1], axis=1)
    (seg,) = [p for p in intervals(u, bar > 165, 0.25) if p[1] < -2.6]
    station = np.mean(seg)
    row = np.median(gray[abs(u - station) < 0.1], axis=0)
    (edges,) = [p for p in intervals(q, row > 165, 2.9)]
    assert 0.35 < seg[1] - seg[0] < 0.52
    # Older photos may show unrelated bright surfaces here. Compare only
    # runs in the same window and never substitute them for current paint.
    flights = [len(bands(frame, 170)) for frame in older]
    return dict(
        node=node,
        edge=edge,
        x=centre.real,
        z=centre.imag,
        yaw=yaw,
        bands=rows,
        inferred=joined,
        bar=[*edges, station, seg[1] - seg[0]],
        olderRuns=flights,
    )


if __name__ == "__main__":
    frames = [
        Survey("guillermo-acceso" + suffix + ".jpg", 0.1) for suffix in ("", "21", "18")
    ]
    data = rounded([extract(frames, *site) for site in sites])
    target = Path("core/guillermo-parking.json")
    text = json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert target.read_text() == text
    else:
        target.write_text(text)
    print(text, end="")
