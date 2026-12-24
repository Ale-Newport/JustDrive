"""Crossing 4281947777 and the next four painted bands on Profesor Reina."""

from pathlib import Path
import sys
import json
import numpy as np
from scipy.ndimage import label, find_objects
from central_walk import Survey
from pilar import anchor
from reina_sur import span

origin = complex(46008.5, 10367.4)
yaw = np.arctan2(-35.8, 36.2)
axis = np.exp(1j * yaw)


def bands(image):
    # Disconnected, elongated white components in the downhill approach.
    # Limit the search to this lane, without imposing their separation.
    mask, _ = label(image.rgb.mean(0) > 155)
    rows = []
    for j, section in enumerate(find_objects(mask)):
        if section[0].start < 1320 or section[1].start > 550:
            continue
        y, x = np.where(mask[section] == j + 1)
        if not 135 <= x.size <= 310:
            continue
        v = x + section[1].start + 0.5 + 1j * (y + section[0].start + 0.5)
        p = (image.corner + image.pixel * v - origin) / axis
        centre = p.mean()
        if not (9 < centre.real < 42 and -3 < centre.imag < 0):
            continue
        d = p - centre
        angle = np.angle(np.mean(d * d)) / 2
        if angle < 0:
            angle += np.pi
        length = np.ptp((d / np.exp(1j * angle)).real) + image.pixel
        width = x.size * image.pixel**2 / length
        if not (1.32 < angle < 1.84 and 3 < length < 4.5 and 0.4 < width < 0.8):
            continue
        rows.append(
            np.round([centre.real, centre.imag, angle, length, width], 3).tolist()
        )
    return sorted(rows)


def measure(tag):
    img = Survey("reina-sur" + tag + ".jpg", 0.1)
    u = np.arange(-4.3, 3.5, 0.025)
    q = np.arange(-5.65, 6.65, 0.025)
    f = img.grid(u, q, origin, axis).mean(0)
    stripes = []
    for i in range(-5, 7):
        # The western ends lie under foliage. On these two only, locate
        # the stripe by its bright tips; keep the two intervals separate.
        mask = np.abs(q - i) < 0.49
        samples = np.abs(u + 0.4) < 1.85
        if i < -3:
            samples = (np.abs(u + 1.46) < 0.22) | (np.abs(u - 1.35) < 0.22)
        section = np.median(f[samples][:, mask], axis=0)
        bounds = span(section, q[mask], 155)
        if not bounds or not 0.24 < bounds[1] - bounds[0] < 0.79:
            stripes.append(None)
            continue
        centre = np.mean(bounds)
        level = np.median(f[:, np.abs(q - centre) < 0.10], axis=1)
        windows = [(-2.66, 0), (0, 1.96)] if i < -3 else [(-2.78, 1.99)]
        ends = []
        for a, b in windows:
            part = (u > a) & (u < b)
            bright = span(level[part], u[part], 155)
            if bright and bright[1] - bright[0] >= (0.45 if i < -3 else 3.0):
                ends.append(bright)
        stripes.append(
            [round(float(centre), 3), round(bounds[1] - bounds[0], 3), ends]
            if ends
            else None
        )
    bars = []
    for along, lo, hi in [(-3.66, 0.33, 6.56), (2.8, -5.51, 0.86)]:
        here = np.abs(u - along) < 0.53
        across = (q > lo) & (q < hi)

        level = np.median(f[np.abs(u - along) < 0.125], axis=0)
        ends = span(level[across], q[across], 155)
        assert ends
        middle = (q > ends[0] + 0.3) & (q < ends[1] - 0.3)
        thickness = span(np.median(f[here][:, middle], axis=1), u[here], 155)
        bars.append([*thickness, *ends] if thickness and ends else None)
    return dict(stripes=stripes, bars=bars, bands=bands(img))


if __name__ == "__main__":
    flights = [measure(t) for t in ("", "21", "18")]
    local = origin - anchor
    result = dict(
        node=4281947777,
        point=np.round([local.real, local.imag], 2).tolist(),
        yaw=yaw,
        flights=flights,
    )
    path = Path("core/reina-recta.json")
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == result
    else:
        path.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    for f in flights:
        print("".join("+" if s else "-" for s in f["stripes"]), f["bars"], f["bands"])
