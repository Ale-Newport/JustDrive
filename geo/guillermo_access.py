"""Guillermo Santana Rivero. Paint at the car park access, EPSG:4083.

Use the same crossing frame as guillermo.py. Distances are in metres.
The archived layers have continuous paint where the latest has dashes.
"""

import json
from pathlib import Path
import sys

import numpy as np
from central_walk import Survey
from feria_walk import rounded

origin = 46472.10 + 10199.80j
axis = np.exp(0.624j)


def intervals(u, mask, minimum):
    """Interior runs only. Reject the two clipped ends and small specks."""
    edges = np.flatnonzero(np.diff(mask.astype(int))) + 1
    return [
        [u[a], u[b]]
        for a, b in zip(edges, edges[1:])
        if mask[a] and u[b] - u[a] >= minimum
    ]


def measure(suffix):
    img = Survey("guillermo-acceso" + suffix + ".jpg", 0.1)
    u = np.arange(4.5, 35.01, 0.02)
    q = np.arange(-0.45, 0.16, 0.025)
    centre = img.grid(u, q, origin, axis).mean(0)
    peak = centre.max(1)
    # The fourth gap is ambiguous. Keep the eight stable gaps and
    # distinguish the interpolated one from measured endpoints.
    gaps = intervals(u, peak < 101, 0.5)
    if not suffix:
        for threshold in (92, 110):
            alt = intervals(u, peak < threshold, 0.5)
            assert len(gaps) == 8
            for gap in gaps:
                assert (
                    min(np.max(np.abs(np.subtract(gap, other))) for other in alt) < 0.18
                )
    else:
        assert not gaps
    mask = peak > 119
    slope, offset = np.polyfit(u[mask], q[centre[mask].argmax(1)], 1)
    # Sample the paving to asphalt transition at 2 m intervals. Keep the
    # contrast to identify measurements affected by the palm shadows.
    q = np.arange(-4.9, -3.29, 0.025)
    edge = img.grid(u, q, origin, axis).mean(0)
    kerb = []
    for t in range(5, 36, 2):
        section = np.median(edge[np.abs(u - t) < 0.33], axis=0)
        diff = section[:-12] - section[12:]
        j = diff.argmax()
        if diff[j] > 28 and -4.5 < q[j + 6] < -3.8:
            kerb.append([t, q[j + 6], diff[j]])
    assert len(kerb) >= 8
    return dict(gaps=gaps, slope=slope, offset=offset, kerb=kerb)


def entry():
    img = Survey("guillermo-acceso.jpg", 0.1)
    u = np.arange(13, 23.01, 0.025)
    q = np.arange(3, 4.6, 0.025)
    cross = img.grid(u, q, origin, axis).mean(0)
    (bar,) = intervals(u, cross.max(1) > 165, 1)
    assert 4.9 < bar[1] - bar[0] < 5.3
    centre, width = [], []
    for line in cross[(u > bar[0] + 0.3) & (u < bar[1] - 0.3)]:
        for a, b in intervals(q, line > 165, 0.2):
            centre.append((a + b) / 2)
            width.append(b - a)
    assert len(width) > 120
    return [*bar, np.median(centre), np.median(width)]


if __name__ == "__main__":
    rows = [measure(suffix) for suffix in ("", "21", "18")]
    gaps = np.array(rows[0]["gaps"])
    missing = np.flatnonzero(np.diff(gaps[:, 0]) > 2.5)
    assert missing.tolist() == [2]
    fourth = gaps[2:4].mean(0).tolist()
    data = rounded(dict(flights=rows, entry=entry(), fourth=fourth))
    path = Path("core/guillermo-access.json")
    buf = json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == buf
    else:
        path.write_text(buf)
    for row in rows:
        print(len(row["gaps"]), len(row["kerb"]), row["slope"], row["offset"])
    print(data["entry"])
