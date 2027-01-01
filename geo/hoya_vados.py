"""Evaluate the crosswalk spacing on Calle de la Hoya del Enamorado."""

import numpy as np
from scipy.ndimage import map_coordinates
from scipy.signal import find_peaks, peak_widths

from patios import read


def measure():
    # 20 cm per pixel, REGCAN95 / UTM 28N. Stations increase northwards
    # from OSM 497649493 and positive offsets point towards the vacant plot.
    south = 45449.9 + 12130.9j
    vector = 45520 + 11914.9j - south
    axis = vector / abs(vector)
    for name in ("hoya-vados.jpg", "hoya-vados21.jpg"):
        grey = read("north.json", name).mean(axis=0)

        def sample(s, q):
            pixel = (south + axis * (s + 1j * q) - (45360 + 11830j)) * 5
            return map_coordinates(grey, [pixel.imag - 0.5, pixel.real - 0.5], order=1)

        for location, station, offset in (("sur", 0, 0), ("norte", abs(vector), 1.2)):
            q = np.arange(-5, 5, 0.01) + offset
            profile = sample(station + np.arange(-1.32, -0.68, 0.1)[:, None], q).mean(0)
            peaks = find_peaks(profile, distance=75, prominence=40, height=125)[0]
            print(name, location, len(peaks), "centros", q[peaks].round(2))
            if name.endswith("21.jpg") and location == "sur":
                # Partial detection on the worn paint. Do not infer missing peaks.
                continue
            assert len(peaks) == 10
            step, shift = np.polyfit(np.arange(10) - 4.5, q[peaks], 1)
            assert abs(step - 1) < 0.04 and abs(shift - offset) < 0.2
            width = np.median(peak_widths(profile, peaks)[0]) * 0.01
            # Estimate the length from the contrast of the central stripes
            # against the intervening gaps. Precision is limited by the GSD.
            u = np.arange(-3, 3, 0.02)
            stripe = sample(station + u[:, None], q[peaks[1:-1]])
            gap = sample(station + u[:, None], q[peaks[1:-2]] + step / 2)
            contrast = stripe.mean(1) - gap.mean(1)
            bright = u[contrast > 0.5 * contrast.max()]
            print(
                f"paso {step:.2f} m, centro {shift:+.2f} m, ancho {width:.2f} m, largo {np.ptp(bright):.2f} m"
            )


if __name__ == "__main__":
    measure()
