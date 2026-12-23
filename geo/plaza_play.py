"""Visible blue and turquoise patches inside playground 1300774477.

Use native pixel centres, without upsampling or mixing flights. The mask
does not identify the type, height or usable area of a play structure.
"""

import json
from pathlib import Path
import sys
import numpy as np
from scipy import ndimage
from central_walk import Survey
from pilar import anchor


def measure(image):
    corner = image.corner - anchor
    step = image.pixel
    # Inner disc of the playground, clear of the pavement and kerb.
    h, w = image.rgb.shape[1:]
    x = (np.arange(w) + 0.5) * step + corner.real
    z = (np.arange(h) + 0.5) * step + corner.imag
    xi = np.where(abs(x + 240) < 6.5)[0]
    zi = np.where(abs(z - 10.4) < 6.5)[0]
    rgb = image.rgb[:, zi[:, None], xi].astype(float)
    x, z = x[xi], z[zi]
    inside = np.hypot((x + 240)[None, :], (z - 10.4)[:, None]) < 6.4
    red, _, blue = rgb
    components, n = ndimage.label(inside & (blue - red > 18) & (blue > 73))
    patches = []
    for i in range(1, n + 1):
        a, b = np.where(components == i)
        if len(a) < 75:
            continue
        patches.append(
            dict(
                centre=[round(float(t.mean()), 3) for t in (x[b], z[a])],
                span=[round(float(np.ptp(t) + step), 2) for t in (x[b], z[a])],
                cells=len(a),
                rgb=np.median(rgb[:, a, b], axis=1).astype(int).tolist(),
            )
        )
    return sorted(patches, key=lambda p: p["centre"][0])


if __name__ == "__main__":
    data = {}
    for year in ("", "21", "18"):
        name = "reina-oeste" + year + ".jpg"
        data[name] = measure(Survey(name, 0.1))
        print(name, data[name])
    assert [len(row) for row in data.values()] == [2, 2, 1]
    result = Path("core/plaza-play.json")
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert result.read_text() == text
    else:
        result.write_text(text)
