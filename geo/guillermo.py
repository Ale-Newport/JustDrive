"""Continuation of the park east of the Diego Betancor photo.
All positions are local metres east and south of the Pilar reference.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.signal import correlate
from central_walk import Survey
from feria_walk import rounded
from pilar import sampler, bright_strip


def translation(sample):
    # Match the adjacent roof in the same flight. Search in the local
    # E/S grid. Use normalized correlation to cope with exposure changes.
    x, z = np.meshgrid(np.arange(-7, 7.01, 0.1), np.arange(-5, 5.01, 0.1))
    first = sample(x + 69.28, z + 27.58)
    first -= first.mean()
    x, z = np.meshgrid(np.arange(-8.2, 8.21, 0.1), np.arange(-6.2, 6.21, 0.1))
    # Keep offsets within half a bay in each direction so the
    # periodic ribs do not match one bay too early or too late.
    search = sample(x + 85, z + 39)
    box = np.ones_like(first)
    def conv(image):
        return correlate(image, box, mode="valid")
    variance = conv(search**2) - conv(search)**2 / first.size
    score = correlate(search, first, mode="valid") / np.sqrt(variance * (first**2).sum())
    j, i = np.unravel_index(score.argmax(), score.shape)
    return [83.8 + i / 10, 37.8 + j / 10, score[j, i]]


def paving(sample):
    """Light apron between the salmon promenade and dark carriageway."""
    axis = np.exp(0.624j)
    q = np.arange(2.6, 10.1, 0.025)
    rows = []
    for t in range(-8, 17):
        p = 85.5 + 39.4j + axis * (t + np.arange(-.45, .46, .05)[:, None] + 1j * q)
        v = np.median(sample(p.real, p.imag), axis=0)
        gradient = np.roll(v, -5) - np.roll(v, 5)
        i = np.argmax(np.where((q > 3.42) & (q < 5.3), gradient, -np.inf))
        j = np.argmin(np.where((q > 8.44) & (q < 9.91), gradient, np.inf))
        if gradient[i] > 28 and gradient[j] < -35 and np.median(v[i:j]) > 155:
            rows.append([t, q[i], q[j]])
    return rows


def zebra(sample):
    """Measure each stripe and each stop bar separately in the road frame."""
    def profile(u, q):
        p = 106.62 + 71.2j + np.exp(.624j) * (u + 1j*q)
        return np.median(sample(p.real, p.imag), axis=0)

    def runs(track, v, threshold):
        # Linear interpolation at the same contrast level on both edges.
        # Reject any run still open at the end of the measurement window.
        edges = np.where(np.diff((v >= threshold).astype(int)))[0]
        left = None
        for i in edges:
            t = track[i] + (threshold-v[i]) * (track[i+1]-track[i]) / (v[i+1]-v[i])
            if v[i+1] >= threshold:
                left = t
            elif left is not None:
                yield left, t
                left = None

    offsets = np.arange(-4.8, 4.81, .025)
    stations = np.arange(-5.3, 5.31, .025)
    shift = np.arange(-.11, .12, .025)[:, None]
    v = profile(np.arange(-1, 1.01, .05)[:, None], offsets)
    bands = []
    for a, b in runs(offsets, v, 140):
        if not .32 < b - a < .78:
            continue
        q = (a + b) / 2
        longitudinal = profile(stations, q + shift)
        for start, end in runs(stations, longitudinal, 132):
            if 3.65 < end-start < 4.6 and start < 0 < end:
                bands.append([start, end, q, b-a])
    bars = []
    for side in (1, -1):
        edges = []
        for off in (.7, 1.2, 1.7, 2.2, 2.7):
            v = profile(stations, side*off + shift)
            for a, b in runs(stations, v, 132):
                if 3.1 < -side*(a+b)/2 < 4.7 and .29 < b-a < .74:
                    edges.append([a, b])
        assert len(edges) >= 4
        bars.append(np.median(edges, axis=0).tolist())
    assert len(bands) >= 6 and np.max(np.abs(np.diff(np.array(bands)[:, 2])-1)) < .1
    return dict(bands=bands, bars=bars)


def measure(suffix):
    sample = sampler(Survey("guillermo-east" + suffix + ".jpg", 0.1))
    strip = bright_strip(sample, range(75, 110))
    return dict(roof=translation(sample), strip=strip, paving=paving(sample), zebra=zebra(sample))


def extract():
    data = rounded([measure(suffix) for suffix in ("", "21", "18")])
    roof = np.median([r["roof"][:2] for r in data], axis=0)
    assert all(r["roof"][2] > .45 and np.linalg.norm(roof - r["roof"][:2]) < .2 for r in data)
    assert len(data[0]["zebra"]["bands"]) == 7
    bank = json.loads(Path("core/pilar.json").read_text())["banks"][0]
    for row in data:
        row["path"] = [
            p for p in row.pop("strip")
            if p[0] > 81.9 and abs(p[1] - bank["offset"] - bank["slope"]*p[0]) < .22
        ]
        assert len(row["path"]) >= 2
    end = max(p[0] for row in data for p in row["path"])
    assert 91 < end < 92
    # The median is taken over sections of the latest flight. Use
    # historical flights to check registration, not to move today's kerb.
    aprons = np.array([np.median(r["paving"], axis=0)[1:] for r in data])
    assert np.max(np.ptp(aprons, axis=0)) < .15
    return dict(roof=roof.tolist(), end=end, apron=rounded(aprons[0].tolist()), images=data)


if __name__ == "__main__":
    data = extract()
    for row in data["images"]:
        print(row["roof"], len(row["path"]), len(row["paving"]), np.median(row["paving"], axis=0))
    path = Path("core/guillermo.json")
    buf = json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == buf
    else:
        path.write_text(buf)
