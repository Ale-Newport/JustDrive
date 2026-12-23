"""Cross-check paving bands on the OSM 820950665 promenade in Siete Palmas."""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks
from central_walk import Survey
from mall_walk import grid, rounded

# Fit the six OSM points in the existing west signal frame. Use a single
# coordinate system for the two halves of the walk, even at sector edges.
site = json.loads(Path("core/signals.json").read_text())["sites"][1]
track = json.loads(Path("core/avenue.json").read_text())["tracks"][0]
m = np.array(track["median"])
slope, offset = np.polyfit(m[:, 0], m[:, 1], 1)
base = complex(site["x"], site["z"]) + 1j * offset * np.exp(1j * site["yaw"])
axis = dict(x=base.real, z=base.imag, yaw=site["yaw"] + np.arctan(slope))
u = np.arange(-155, 132, 0.05)
q = np.arange(-6.5, 6.51, 0.05)


def darkness(v):
    w = gaussian_filter1d(v, 2, axis=0)
    return 0.5 * (w[:-22] + w[22:]) - w[11:-11]


def measure(filename):
    v = grid(Survey(filename), axis, u, q)
    diff = darkness(v[:, abs(q) < 1.5])
    strength = np.median(diff, axis=1)
    peaks = find_peaks(strength, height=8, prominence=6, distance=44)[0]
    # Require support across most of the centre strip. Isolated patches of
    # canopy and the shadows of poles also produce dark local minima.
    bands = [
        [u[i + 11], strength[i], np.mean(diff[i] > 5)]
        for i in peaks
        if np.mean(diff[i] > 5) >= 0.6
    ]
    edges = []
    x = q[11:-11]
    response = darkness(v.T).T
    for start, end in [(-145, -83), (-78, -15), (19, 75)]:
        signal = np.percentile(response[(u > start) & (u < end)], 65, axis=0)
        edges.append(
            [x[np.argmax(np.where(abs(x - c) < 0.62, signal, 0))] for c in (-2.5, 2)]
        )
    return dict(name=filename, bands=bands, edges=edges)


def survey():
    flights = [measure("felo" + suffix + ".jpg") for suffix in ("18", "21", "")]
    matches = []
    # Keep both observations, plus a third reading if the shadow allows it.
    for a, *_ in flights[0]["bands"]:

        def match(f):
            return next((x for x, *_ in f["bands"] if abs(a - x) <= 0.21), None)

        b = match(flights[1])
        if b is not None:
            matches.append([a, b, match(flights[2])])
    return dict(
        offset=round(float(offset), 6),
        slope=round(float(slope), 9),
        flights=rounded(flights),
        matches=rounded(matches),
    )


if __name__ == "__main__":
    Path("core/paseo.json").write_text(
        json.dumps(survey(), sort_keys=True, separators=(",", ":")) + "\n"
    )
