"""Outer edge of four shopping frontages, using matching contrasts in two PNOA mosaics."""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks
from commercial import sample, read


def profile(r, image):
    start = complex(r["x"], r["z"])
    d = complex(*r["end"]) - start
    u = np.arange(60, int((abs(d) - 6) * 10)) * 0.1
    q = np.arange(160) * 0.05
    img = sample(image, start + d / abs(d) * (u[None, :] + 1j * q[:, None]))
    gradient = gaussian_filter1d(img, 2, axis=0, order=1)
    result = {}
    for i in range(0, len(u) - 119, 120):
        # Median along twelve metres suppresses individual car roofs.
        a = np.median(gradient[:, i : i + 120], axis=1)
        peaks = [k for k in find_peaks(a, height=2.2)[0] if 3.9 < q[k] < 6.7]
        if peaks:
            pos = max(peaks, key=lambda k: a[k])
            result[round(u[i] + 6)] = round(float(q[pos]), 2)
    return result


def estimate(a, b):
    # Reject positions affected by a different edge in the later flight.
    both = [[int(u), a[u], b[u]] for u in a if u in b and abs(a[u] - b[u]) <= 0.18001]
    if len(both) < 5 or both[-1][0] - both[0][0] < 60:
        return both, None
    centers = np.mean(np.array(both)[:, 1:], axis=1)
    if np.max(abs(centers - np.median(centers))) > 0.18:
        return both, None
    return both, round(float(np.median(centers)), 3)


if __name__ == "__main__":
    data = []
    images = [read("north.json", f).mean(axis=0) for f in ("mall21.jpg", "mall.jpg")]
    for r in json.loads(Path("core/mall.json").read_text()):
        samples, curb = estimate(*(profile(r, img) for img in images))
        print(r["way"], samples, curb)
        data.append(dict(way=r["way"], samples=samples, curb=curb))
    Path("core/mall-edge.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )
