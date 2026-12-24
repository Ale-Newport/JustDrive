"""Centre, kerb and visible lane dashes where Profesor Reina meets Albahaca."""

import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as ndi
from scipy.optimize import least_squares
from central_walk import Survey
from palms import polar


def rim(image):
    # Starting window from the network. The centre itself is a free parameter.
    angles = np.arange(720) * np.pi / 360
    radius = np.arange(15, 18.6, 0.02)
    points = 45937.5 + 10453.7j + np.exp(1j * angles[:, None]) * radius
    light = polar(image, points).mean(0)
    index = light.argmax(axis=1)
    bright = (index > 15) & (index < 175) & (light.max(1) > 120)
    samples = points[np.arange(len(index)), index][bright]

    def error(params):
        x, z, r = params
        return abs(samples - complex(x, z)) - r

    fit = least_squares(error, [45937.5, 10453.7, 17.2], loss="soft_l1", f_scale=0.1)
    assert fit.success and len(samples) >= 680
    return dict(
        centre=fit.x[:2].round(3).tolist(),
        radius=round(float(fit.x[2]), 3),
        rays=len(samples),
        p95=round(float(np.percentile(abs(fit.fun), 95)), 3),
    )


def dashes(image, point):
    # Unwrap with the seam at 315 degrees in a gap. Use relative contrast
    # because illumination and contrast vary between the three flights.
    a = np.arange(3600) * np.pi / 1800
    r = np.arange(19, 23, 0.05)
    light = polar(image, point + np.exp(1j * a[:, None]) * r).mean(0)
    smooth = ndi.gaussian_filter(light, (1.6, 0.7), mode=("wrap", "nearest"))
    ground = ndi.gaussian_filter(light, (6, 7), mode=("wrap", "nearest"))
    contrast = smooth - np.minimum(
        ground, np.median(smooth, axis=1, keepdims=True) + 12
    )
    lane = (r > 21.13) & (r < 21.76)
    peaks = np.argmax(contrast[:, lane], axis=1)
    active = np.max(contrast[:, lane], axis=1) > 10
    runs = ndi.binary_closing(np.roll(active, 450), iterations=6)
    bounds = np.flatnonzero(np.diff(np.r_[False, runs, False])).reshape(-1, 2) - 450
    rows = []
    for i, j in bounds:
        # Exclude short flecks and the broad footprint of the white car.
        if 43 <= j - i <= 107:
            mid = np.median(r[lane][peaks[np.arange(i, j) % 3600]])
            rows.append([int(i) / 10, int(j) / 10, round(float(mid), 3)])
    return rows


def extract():
    flights = []
    for tag in ("", "21", "18"):
        image = Survey("reina-talud" + tag + ".jpg", 0.1)
        result = rim(image)
        result["arcs"] = dashes(image, complex(*result["centre"]))
        flights.append(result)

    # The 2021 flight has the unobstructed sequence. Retain the newest
    # identifiable interval on each axis. Reject ambiguous alternatives.
    def where(row):
        return (row[0] + row[1]) / 2

    selection = []
    for ref in flights[1]["arcs"]:
        indices = []
        for flight in flights:
            matches = [
                i
                for i, arc in enumerate(flight["arcs"])
                if abs(where(arc) - where(ref)) < 3
            ]
            assert len(matches) <= 1
            indices.append(matches[0] if matches else None)
        assert indices[0] is not None or indices[2] is not None
        selection.append(indices)
    return dict(flights=flights, matches=selection)


if __name__ == "__main__":
    data = extract()
    for flight in data["flights"]:
        print(
            flight["centre"],
            flight["radius"],
            flight["rays"],
            flight["p95"],
            len(flight["arcs"]),
        )
    print(data["matches"])
    path = Path("core/profesor-ring.json")
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
