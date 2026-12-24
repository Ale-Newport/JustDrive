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


def outer_rim(image, point):
    # The brightest point is often the back of the footway. Work only on
    # uninterrupted sections and find the first high-contrast narrow ridge.
    a = np.arange(720) * np.pi / 360
    r = np.arange(22.5, 30, 0.05)
    light = polar(image, point + np.exp(1j * a[:, None]) * r).mean(0)
    smooth = ndi.gaussian_filter(light, (0.85, 1.3), mode=("wrap", "nearest"))
    ground = ndi.gaussian_filter(light, (3, 6), mode=("wrap", "nearest"))
    contrast = smooth - np.minimum(
        ground, np.median(smooth[:, r < 23.25], axis=1, keepdims=True) + 12
    )
    result = []
    for lo, hi in ((-30, 50), (100, 170), (200, 240), (270, 280)):
        hits = []
        for j in range(lo, hi, 2):
            band = np.median(contrast[np.arange(j * 2, j * 2 + 4) % 720], axis=0)
            peaks = np.flatnonzero(
                (band == ndi.maximum_filter1d(band, 11))
                & (band > 21)
                & (r > 25.3)
                & (r < 26.2)
            )
            if peaks.size:
                hits.append(r[peaks[0]])
        assert len(hits) >= (hi - lo) / 4
        low, middle, high = np.percentile(hits, [10, 50, 90])
        result.append([lo, hi, len(hits), *np.round([low, middle, high], 3).tolist()])
    return result


# Endpoints of the search windows in the common 10 cm crop. The stop
# markings on Archivero are oblique, not circular arcs around the island.
windows = (
    (640 + 883j, 710 + 912j, 0, 0.029),
    (296 + 1127j, 344 + 1014j, 0.11, 0),
    (675 + 1379j, 718 + 1375j, 0.035, 0),
)


def give_way(image, origin):
    result = []
    for start, end, offset, slope in windows:
        axis = (end - start) / abs(end - start)
        p = image.corner + start * image.pixel
        u = np.arange(-0.4, abs(end - start) * image.pixel + 0.4, 0.025)
        q = np.arange(-0.6, 0.601, 0.025)
        values = polar(image, p + (u[:, None] + 1j * q[None, :]) * axis).mean(0)
        light = ndi.gaussian_filter(values, (1.6, 1.9))
        beam = np.abs(q[None, :] - slope * u[:, None] - offset) < 0.105
        profile = np.max(np.where(beam, light, 0), 1)
        active = profile > 176
        bounds = np.flatnonzero(np.diff(np.r_[False, active, False])).reshape(-1, 2)
        bars = []
        for i, j in bounds:
            if not 0.2 < (j - i) * 0.025 < 1.2 or i == 0 or j == len(active):
                continue
            shift = float(np.median(q[light[i:j].argmax(1)] - slope * u[i:j]))
            pts = []
            for t in (u[i] - 0.0125, u[j - 1] + 0.0125):
                v = p + (t + 1j * (shift + t * slope)) * axis - origin
                pts.extend([round(v.real, 3), round(v.imag, 3)])
            bars.append(pts)
        result.append(bars)
    return result


def extract():
    flights = []
    for tag in ("", "21", "18"):
        image = Survey("reina-talud" + tag + ".jpg", 0.1)
        result = rim(image)
        result["arcs"] = dashes(image, complex(*result["centre"]))
        result["outer"] = outer_rim(image, complex(*result["centre"]))
        if not flights:
            origin = complex(*result["centre"])
        result["give"] = give_way(image, origin)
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
            flight["outer"],
            list(map(len, flight["give"])),
        )
    print(data["matches"])
    path = Path("core/profesor-ring.json")
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert path.read_text() == text
    else:
        path.write_text(text)
