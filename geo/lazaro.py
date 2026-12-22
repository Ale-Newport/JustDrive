"""Measure the Siete Palmas roundabout and check stripes against PNOA-MA."""

import hashlib
import json
from pathlib import Path
import sys
import urllib.request
import warnings

import numpy as np
import rasterio as rio
from scipy.ndimage import map_coordinates
from scipy.signal import find_peaks
from scipy.optimize import least_squares

URL = (
    "https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap"
    "&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4083&BBOX=455620,3108240,455860,3108480"
    "&WIDTH=1200&HEIGHT=1200&FORMAT=image/jpeg"
)
SHA = "eedca6c48c2bfb5634a9475ef2df8ac43269512a37e55713cf557c44f7d0f67d"
path = Path(".cache/san-lazaro.jpg")


def measure(fetch=False):
    if fetch and not path.exists():
        with urllib.request.urlopen(URL, timeout=90) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != SHA:
            raise ValueError("Revisar el nuevo vuelo antes de cambiar las medidas")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA:
        raise ValueError("Revisar la versión de san-lazaro.jpg")
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", category=rio.errors.NotGeoreferencedWarning)
        with rio.open(path) as img:
            assert img.shape == (1200, 1200)
            gray = img.read().mean(axis=0)

    # Manual centre and orientation on the image. Positive u to the driver's
    # right on the approach from Hoya, v towards the southern arm.
    centre = 582.9 + 717.4j

    def sample(u, v):
        q = centre + 5 * np.exp(2j * np.pi / 3) * (v + 1j * u)
        return map_coordinates(gray, [q.imag - 0.5, q.real - 0.5], order=1)

    radii = np.arange(45, 70) / 10
    rays = radii[:, None] * np.exp(2j * np.pi * np.arange(240) / 240)
    medians = np.median(sample(rays.imag, rays.real), axis=1)
    rim = radii[medians > 110]
    if not len(rim) or not 5.3 <= rim.mean() <= 5.7:
        raise ValueError("Revisar el radio de la isleta")

    # Manual bounds of the six crossings. Estimate spacing from visible
    # paint, including rows partially obscured by trees and vehicles.
    crossings = []
    for side, station, first, last in [
        ("N", -33.6, -5, 4),
        ("S", 33.7, -4.4, 4.6),
        ("W", 27.5, -12.8, -5.8),
        ("W", 27.5, 2.8, 8.8),
        ("E", -30.8, -8.6, 0.4),
        ("E", -30, 5.8, 12.8),
    ]:
        d = station + np.arange(-14, 15)[:, None] / 10
        w = np.arange(first - 0.6, last + 0.7, 0.2)
        pixels = sample(w, d) if side in "NS" else sample(d, w)
        peaks = find_peaks(pixels.mean(axis=0), height=115, prominence=26, distance=4)[
            0
        ]
        if len(peaks) < 3 or not 0.89 < np.median(np.diff(w[peaks])) < 1.11:
            raise ValueError(f"Revisar paso {side} {first} {w[peaks]}")
        crossings.append(
            dict(
                side=side,
                station=station,
                first=first,
                last=last,
                visible=w[peaks].round(1).tolist(),
            )
        )

    # Fit the two distinct arcs of the plaza to the south-west. On the
    # north-west arc follow the light/dark boundary. On the other side
    # the edge is dark enough to track a local intensity minimum.
    def sector(c, r, a, b, dark):
        direction = np.exp(1j * np.linspace(a, b, 140))
        pts = c + (r + np.arange(-6, 7)[:, None]) * direction
        values = map_coordinates(gray, [pts.imag - 0.5, pts.real - 0.5], order=1)
        score = -values if dark else -np.diff(values, axis=0)
        pixels = pts[score.argmax(axis=0), np.arange(140)]
        pixels = pixels[score.max(axis=0) > (-67 if dark else 14)]
        if len(pixels) < 120:
            raise ValueError("Revisar el sector de la plaza")

        def residual(q):
            return abs(pixels - complex(q[0], q[1])) - q[2]

        fit = least_squares(residual, [c.real, c.imag, r], loss="soft_l1")
        x, y, radius = fit.x
        delta = (complex(x, y) - centre) / (5 * np.exp(2j * np.pi / 3))
        return dict(
            u=round(delta.imag, 1),
            v=round(delta.real, 1),
            r=round(float(radius) / 5, 1),
        )

    plaza = dict(
        front=sector(211 + 900j, 74, 2.62, 5.51, False),
        rear=sector(248 + 950j, 74, -0.45, 2.1, True),
        inner=sector(248 + 950j, 45, -0.4, 2, True),
    )
    return dict(
        plaza=plaza,
        x=45620 + centre.real / 5,
        z=11520 + centre.imag / 5,
        radius=round(float(rim.mean()), 1),
        crossings=crossings,
    )


if __name__ == "__main__":
    result = measure("--fetch" in sys.argv)
    Path("core/lazaro.json").write_text(json.dumps(result, indent=2) + "\n")
