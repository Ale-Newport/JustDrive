"""Crossing 2532314765 and transverse paint between the roundabout and 4281947777."""

import json
from pathlib import Path
import sys
import numpy as np
from central_walk import Survey
from pilar import anchor
from reina_sur import span

origin = complex(45963.3, 10414.9)
yaw = -0.92
axis = np.exp(1j * yaw)


def measure(tag):
    img = Survey("reina-talud" + tag + ".jpg", 0.1)
    u = np.arange(-6.0, 4.7, 0.025)
    q = np.arange(-5.65, 6.6, 0.025)
    f = img.grid(u, q, origin, axis).mean(0)
    stripes = []
    for i in range(-5, 7):
        mask = np.abs(q - i) < 0.46
        profile = np.median(f[np.abs(u + 0.85) < 2.41][:, mask], axis=0)
        bounds = span(profile, q[mask], 166)
        if not bounds or not 0.26 < bounds[1] - bounds[0] < 0.76:
            stripes.append(None)
            continue
        mid = np.mean(bounds)
        level = np.median(f[:, np.abs(q - mid) < 0.125], axis=1)
        window = (u > -4.46) & (u < 2.77)
        ends = span(level[window], u[window], 161)
        stripes.append(
            [round(float(mid), 3), round(bounds[1] - bounds[0], 3), ends]
            if ends and ends[1] - ends[0] > 4.9
            else None
        )
    bars = []
    for centre, a, b in ((-5.04, 0.15, 6.52), (3.8, -5.51, 0.83)):
        window = np.abs(u - centre) < 0.54
        across = (q > a) & (q < b)
        level = np.median(f[np.abs(u - centre) < 0.115], axis=0)
        ends = span(level[across], q[across], 155)
        if not ends:
            bars.append(None)
            continue
        inner = (q > ends[0] + 0.37) & (q < ends[1] - 0.37)
        limits = span(np.median(f[window][:, inner], axis=1), u[window], 155)
        bars.append([*limits, *ends] if limits else None)
    # A parked car touches a band. Use a central brightness profile to
    # find disconnected bands rather than tracing the combined outline.
    start = complex(45975.1, 10400.4)
    turn = np.arctan2(-33, 33.4)
    vector = np.exp(1j * turn)
    s = np.arange(-3, 34, 0.025)
    v = np.arange(-5, 5.2, 0.025)
    r = img.grid(s, v, start, vector).mean(0)
    bands = []
    for side in (-1, 1):
        brightness = np.median(r[:, np.abs(v - 1.6 * side) < 1.07], axis=1)
        indices = np.flatnonzero(
            np.diff(np.r_[False, brightness > 155, False])
        ).reshape(-1, 2)
        for i, j in indices:
            if not 0.38 < (j - i) * 0.025 < 0.77:
                continue
            limits = span(brightness[i:j], s[i:j], 155)
            station = np.mean(limits)
            lane = (v * side > -0.46) & (v * side < (4.11 if side < 0 else 4.92))
            profile = np.median(r[np.abs(s - station) < 0.13][:, lane], axis=0)
            ends = span(profile, v[lane], 155)
            if ends and 3.04 < ends[1] - ends[0] <= 4.31:
                bands.append([*limits, *ends])
    return dict(stripes=stripes, bars=bars, bands=bands)


if __name__ == "__main__":
    flights = [measure(t) for t in ("", "21", "18")]
    p = origin - anchor
    result = dict(
        node=2532314765,
        point=np.round([p.real, p.imag], 2).tolist(),
        yaw=yaw,
        flights=flights,
    )
    path = Path("core/reina-talud.json")
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == result
    else:
        path.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    for f in flights:
        print("".join("+" if s else "-" for s in f["stripes"]), f["bars"], f["bands"])
