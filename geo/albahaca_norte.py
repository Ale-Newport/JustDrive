"""Crossing 4278326025 and the south arm of the Profesor Reina roundabout."""

import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage as ndi
import shapely as sh
from central_walk import Survey
from reina_sur import span, appearance
from pilar import anchor

origin = 45951 + 10499.6j
axis = (-8.8 - 26.6j) / np.hypot(8.8, 26.6)


def measure(tag):
    img = Survey("albahaca-glorieta" + tag + ".jpg", 0.1)
    u = np.arange(-4.4, 5, 0.025)
    q = np.arange(-6.3, 6.9, 0.025)
    f = img.grid(u, q, origin, axis).mean(0)
    stripes = []
    level = np.median(f[np.abs(u) < 1.45], axis=0)
    for i in range(-5, 7):
        window = np.abs(q - i + 0.12) < 0.46
        w = span(level[window], q[window], 158)
        stripe = None
        if w and 0.3 < w[1] - w[0] < 0.7:
            mid = np.mean(w)
            profile = np.median(f[:, np.abs(q - mid) < 0.085], axis=1)
            extent = span(profile, u, 158)
            if extent and 3.2 < extent[1] - extent[0] < 4.6:
                stripe = [round(float(mid), 3), round(w[1] - w[0], 3), extent]
        stripes.append(stripe)
    bars = []
    for mid, a, b in ((-3.39, -0.15, 4.65), (3.81, -4.13, 0.82)):
        sel = (q > a) & (q < b)
        profile = np.median(f[np.abs(u - mid) < 0.08], axis=0)
        extent = span(profile[sel], q[sel], 154)
        if not extent:
            bars.append(None)
            continue
        lane = (q > extent[0] + 0.4) & (q < extent[1] - 0.4)
        along = np.abs(u - mid) < 0.53
        w = span(np.median(f[along][:, lane], axis=1), u[along], 154)
        bars.append([*w, *extent] if w else None)
    # The approach turns. Find each whole band and fit its own principal
    # axis, keeping the orientation and the paint area of the component.
    ids, _ = ndi.label(img.rgb.mean(0) > 158)
    bands = []
    for k, obj in enumerate(ndi.find_objects(ids), 1):
        a, b = obj
        if (a.stop - a.start) * (b.stop - b.start) < 155:
            continue
        v, x = np.nonzero(ids[obj] == k)
        if not 155 <= len(x) <= 290:
            continue
        points = img.corner + 0.1 * (x + b.start + 0.5 + 1j * (v + a.start + 0.5))
        centre = points.mean()
        p = (centre - origin) / axis
        if not (-34 < p.real < -17 and 0.45 < p.imag < 2.45):
            continue
        direction = np.exp(0.5j * np.angle(np.mean((points - centre) ** 2)))
        along = ((points - centre) / direction).real
        lo, hi = np.percentile(along, [1, 99])
        if not 3.05 < hi - lo < 4.1 or abs(direction.imag) > 0.44:
            continue
        ends = [(centre + s * direction - origin) / axis for s in (lo, hi)]
        row = [v for end in ends for v in (end.real, end.imag)]
        bands.append(np.round([*row, 0.01 * len(x) / (hi - lo)], 3).tolist())
    return dict(stripes=stripes, bars=bars, bands=sorted(bands))


def banks():
    img = Survey("albahaca-glorieta.jpg", 0.1)
    # Interpret two open areas in image coordinates. Keep the tracks,
    # kerbs, mast footing, parking and previously sampled bank clear.
    east = [
        (869, 619),
        (951, 461),
        (941, 384),
        (1044, 320),
        (1093, 228),
        (1208, 111),
        (1168, 397),
        (1049, 647),
        (1025, 825),
        (1103, 1172),
        (991, 1214),
        (963, 1026),
        (866, 690),
    ]
    west = [
        (25, 173),
        (295, 340),
        (318, 457),
        (394, 563),
        (555, 659),
        (602, 681),
        (678, 998),
        (724, 1169),
        (650, 1294),
        (450, 1235),
        (435, 986),
        (221, 1002),
        (45, 827),
    ]
    cells = []
    for poly in (east, west):
        offset = img.corner - anchor
        outline = sh.Polygon(
            [(offset.real + 0.1 * x, offset.imag + 0.1 * z) for x, z in poly]
        )
        assert outline.is_valid
        cells.extend(
            appearance(img, outline, np.arange(-493, -365), np.arange(296, 429))
        )
    return sorted(cells)


if __name__ == "__main__":
    flights = [measure(t) for t in ("", "21", "18")]
    data = dict(
        node=4278326025,
        origin=[origin.real, origin.imag],
        yaw=float(np.angle(axis)),
        flights=flights,
    )
    cells = banks()
    for name, value in (("albahaca-norte", data), ("albahaca-talud", cells)):
        path = Path("core/" + name + ".json")
        if "--check" in sys.argv:
            assert json.loads(path.read_text()) == value
        else:
            path.write_text(json.dumps(value, separators=(",", ":")) + "\n")
    for f in flights:
        print("".join("+" if s else "-" for s in f["stripes"]), f["bars"], f["bands"])
    print(len(cells), "celdas")
