"""Estimate the eastern lip of the parking row next to Juan Pablo II."""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from homes import ortho


def section(year):
    # Positive distances east from the reference axis. The first derivative
    # of brightness has a ridge where dark pavement meets the light gutter.
    u = np.arange(2000) / 10
    e = np.arange(60, 151) / 20
    img = ortho(u[None, :], -e[:, None], year)
    gradient = gaussian_filter1d(img, 2, axis=0, order=1)
    band = (e > 4.0) & (e < 6.8)
    peaks = []
    for lo in range(0, 200, 20):
        col = (u >= lo) & (u < lo + 20)
        profile = np.median(gradient[band][:, col], axis=1)
        k = profile.argmax()
        pos = e[band][k]
        contrast = np.median(
            img[(e > pos + 0.11) & (e < pos + 0.36)][:, col]
        ) - np.median(img[(e > pos - 0.36) & (e < pos - 0.11)][:, col])
        if profile[k] >= 3 and contrast >= 22:
            peaks.append([lo, round(pos, 2), round(contrast, 2)])
    print(year or "latest", len(peaks), peaks)
    return peaks


if __name__ == "__main__":
    old = section("21")
    new = section("")
    marks = json.loads(Path("core/homes.json").read_text())["marks"]
    assert len(old) >= 7 and len(marks) == 79
    curb = round(float(np.median(np.array(old)[:, 1])), 3)
    paint = round(-float(np.median(np.array(marks)[:, 2])), 3)
    assert 2.12 < curb - paint < 2.26
    data = dict(curb=curb, paint=paint, samples=old, latest=new)
    print("Curb", curb, "paint", paint, "width", curb - paint)
    Path("core/park-edge.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )
