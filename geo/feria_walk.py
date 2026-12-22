"""Measure La Feria in four radial frames and the next section of Hoya."""

import json
from pathlib import Path
import numpy as np
import shapely as sh
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.signal import find_peaks
from central_walk import Survey

plan = json.loads(Path("core/feria.json").read_text())
ctr = complex(plan["x"], plan["z"])


def interval(t, props, k):
    return np.interp(
        [props["left_ips"][k], props["right_ips"][k]], np.arange(len(t)), t
    )


def crossing(arm, sheets):
    # Reject isolated highlights from vehicles. Measure across the stripes,
    # then look for an unbroken run of paint along each candidate.
    r = arm["station"]
    heading = np.exp(1j * arm["yaw"])
    u = np.arange(-65, 76) * 0.1 + r
    q = np.arange(-172, 173) * 0.05
    labels = np.arange(arm["first"], arm["last"] + 0.01, 1)
    found, bars = {}, {}
    for year, source in sheets.items():
        v = source.grid(u, q, ctr, heading).mean(0)
        across = v[abs(u - r) < 1.6].mean(0)
        peaks, spans = find_peaks(
            gaussian_filter1d(across, 1),
            height=60,
            prominence=24,
            width=(5, 16),
            distance=13,
        )
        for j, k in enumerate(peaks):
            slot = int(np.argmin(abs(labels - q[k])))
            if slot in found or abs(labels[slot] - q[k]) > 0.25:
                continue
            profile = v[:, abs(q - q[k]) <= 0.15].mean(1)
            _, lengths = find_peaks(
                gaussian_filter1d(profile, 1.3), prominence=45, width=(25, 48)
            )
            for i in range(len(lengths["widths"])):
                a, b = interval(u, lengths, i)
                if abs((a + b) / 2 - r) > 0.6 or not 3.1 < b - a < 4.85:
                    continue
                left, right = interval(q, spans, j)
                found[slot] = [a, b, (left + right) * 0.5, right - left, year]
                break
        for side in [-1, 1]:
            offset = side * (q - arm["axis"])
            track = v[:, (offset > 0.5) & (offset < 3.1)].mean(1)
            ix, spans = find_peaks(track, prominence=32, width=(1.5, 9))
            for k, idx in enumerate(ix):
                if abs(u[idx] - r + 4.15 * side) > 0.4 or side in bars:
                    continue
                a, b = interval(u, spans, k)
                bars[side] = [side, (a + b) * 0.5, b - a, year]
    # Adjacent paint supplies lengths in shadow. Use the independent
    # crossing grid for the missing centres. Keep provenance per stripe.
    typical = np.median([s[:4] for s in found.values()], axis=0)
    stripes = []
    for j, label in enumerate(labels):
        a, b, y, w, source = found.get(
            j, [typical[0], typical[1], label, typical[3], "model"]
        )
        # Shadow and partial occlusion truncate several stripe profiles.
        # Keep the lateral measurement and flag each repaired interval.
        partial = source != "model" and (
            abs(a - typical[0]) > 0.3 or abs(b - typical[1]) > 0.3
        )
        if partial:
            a, b = typical[:2]
        stripes.append(
            dict(start=a, end=b, q=y, width=w, source=source, partial=bool(partial))
        )
    assert min(np.diff([s["q"] for s in stripes])) > 0.68
    if bars:
        for side in [-1, 1]:
            if side not in bars:
                bars[side] = [side, r - side * 4.15, 0.45, "model"]
    return dict(
        stripes=stripes,
        bars=[dict(side=d, u=u, width=w, source=s) for d, u, w, s in bars.values()],
    )


def transverse(sheet):
    a = plan["arms"][3]
    q = np.arange(2.7, 6.41, 0.1)
    u = np.arange(12, 22, 0.05)
    v = sheet.grid(u, q, ctr, np.exp(1j * a["yaw"])).mean(0)
    lines = []
    for window in (15, 18.55):
        hits = []
        for k, x in enumerate(q):
            ix, span = find_peaks(v[:, k], prominence=60, width=(8, 18))
            for j, idx in enumerate(ix):
                if abs(u[idx] - window) < 0.7:
                    hits.append((x, u[idx], span["widths"][j] * 0.05))
        assert len(hits) >= 34
        X, Y, W = np.array(hits).T
        m, b = np.polyfit(X, Y, 1)
        assert np.std(Y - (m * X + b)) < 0.1
        lines.append(dict(m=m, b=b, width=np.median(W) / np.hypot(m, 1)))
    return lines


def hatch(arm, image, outline, sections):
    u = np.arange(12.5, 23.5, 0.05)
    q = np.arange(-4.0, 4.0, 0.05)
    v = image.grid(u, q, ctr, np.exp(1j * arm["yaw"])).mean(0)
    out = []
    for lo, hi, start, end in sections:
        hits = []
        for j, t in enumerate(u):
            if t < lo or t > hi:
                continue
            target = start + (end - start) * (t - lo) / (hi - lo)
            ix, ps = find_peaks(
                gaussian_filter1d(v[j], 1.3), prominence=58, width=(6, 19)
            )
            for k, idx in enumerate(ix):
                if abs(q[idx] - target) < 0.32 and v[j, idx] > 154:
                    a, b = interval(q, ps, k)
                    hits.append((t, (a + b) * 0.5, b - a))
        X, Y, W = np.array(hits).T
        m, b = np.polyfit(X, Y, 1)
        w = np.median(W) / np.hypot(m, 1)
        assert len(X) >= 15 and np.std(Y - m * X - b) < 0.08
        cut = sh.Polygon(outline).intersection(
            sh.LineString([(x, m * x + b) for x in (11, 25)])
        )
        assert cut.geom_type == "LineString" and cut.length > 1
        out.append(dict(start=cut.coords[0], end=cut.coords[-1], width=w))
    return dict(border=outline, marks=out)


def inlay(sheets):
    # The tips are not diametrically opposed. Intersect the two diagonals.
    a = np.deg2rad(np.arange(-40, 320))
    r = np.arange(3.9, 4.4, 0.05)
    angles = []
    for image in sheets:
        p = (ctr + np.exp(1j * a[:, None]) * r[None, :] - image.corner) / image.pixel
        gray = map_coordinates(image.rgb.mean(0), [p.imag - 0.5, p.real - 0.5], order=1)
        v = gray.mean(1).reshape(4, 90)
        angles.append(np.argmin(v, 1) + np.arange(4) * 90 - 40)
    assert np.max(np.ptp(angles, axis=0)) <= 3
    tips = np.mean(angles, axis=0)
    points = 4.15 * np.exp(1j * np.deg2rad(tips))
    normal = 1j * (points[2:] - points[:2])
    centre = np.linalg.solve(
        np.stack([normal.real, normal.imag], axis=1),
        (normal * np.conj(points[:2])).real,
    )
    return dict(tips=tips.tolist(), centre=centre.tolist())


def north(image, historical):
    t = np.arange(-308, -149, 0.05)
    q = np.arange(-5, 5.1, 0.1)
    v = image.grid(t, q).mean(0)
    w = (q > 0.05) & (q < 0.75)
    y = v[:, w].max(1) - np.median(v[:, abs(q - 0.3) < 0.91], axis=1)
    y = gaussian_filter1d(y, 1)
    use = np.flatnonzero((y > 35) & (t > -206) & (t < -154.7))
    runs = np.split(use, np.flatnonzero(np.diff(use) > 1) + 1)
    dashes = []
    for run in runs:
        if len(run) < 10:
            continue
        x = np.median(q[w][np.argmax(v[run][:, w], axis=1)])
        dashes.append([t[run[0]], t[run[-1]] + 0.05, x])
    assert len(dashes) == 27
    solid = []
    for start, end in [(-270, -245), (-235, -217), (-215, -206)]:
        use = (y > 35) & (t > start) & (t < end)
        assert use.sum() > 80
        solid.append([end, np.median(q[w][np.argmax(v[use][:, w], axis=1)])])
    # Historic transverse paint under the current canopy. The southern
    # stripe is partially worn. Retain the detectable length only.
    v = historical.grid(t, q).mean(0)
    z = v[:, (q > -2.4) & (q < -0.14)].mean(1)
    idx, m = find_peaks(gaussian_filter1d(z, 1.3), prominence=45, width=(3, 39))
    bands = []
    for expected in [-297, -281.4, -265.9, -250.5]:
        j = np.argmin(abs(t[idx] - expected))
        k = idx[j]
        assert abs(t[k] - expected) < 0.3
        start, end = interval(t, m, j)
        ix, p = find_peaks(v[k], prominence=40, width=(10, 36))
        assert len(ix) == 1
        a, b = interval(q, p, 0)
        bands.append([(start + end) * 0.5, a, b, end - start])
    return dict(solid=solid, dashes=dashes, bands=bands)


def measure():
    new, old, past = [Survey(f + ".jpg") for f in ("feria", "feria21", "hoya-feria18")]
    arms = []
    for i, a in enumerate(plan["arms"]):
        sheets = {"MA": new, "2021": old}
        if i == 1:
            sheets["2018"] = past
        arms.append(crossing(a, sheets))
    islands = []
    # Windows and boundaries traced in the radial frames of the two visible arms.
    for i, outline, sections in [
        (
            0,
            [[13, -3.45], [13.15, 3.35], [17.75, 0.48], [21, -0.85], [23.25, -1.45]],
            [
                (13.5, 14.95, -1.7, -2.91),
                (13.6, 16.5, 0.14, -2.37),
                (13.6, 18.3, 1.92, -1.99),
                (16.6, 20.05, 0.96, -1.68),
            ],
        ),
        (
            3,
            [[13.4, -1.91], [13.2, 2.54], [17.85, 1.8], [23.3, 1.08], [23.3, 0.51]],
            [
                (13.5, 14.85, 0.78, 2.04),
                (13.6, 16.4, -1.1, 1.69),
                (15.65, 18.3, -1.05, 1.47),
                (21, 21.8, 0.26, 1.01),
            ],
        ),
    ]:
        islands.append(dict(arm=i, **hatch(plan["arms"][i], new, outline, sections)))
    return dict(
        islands=islands,
        arms=arms,
        diagonals=transverse(new),
        inlay=inlay([new, old]),
        north=north(Survey("estanques.jpg", 0.25), past),
    )


def rounded(x):
    if isinstance(x, (list, tuple)):
        return [rounded(a) for a in x]
    if isinstance(x, dict):
        return {k: rounded(a) for k, a in x.items()}
    if isinstance(x, float):
        return round(float(x), 3)
    return x


if __name__ == "__main__":
    result = rounded(measure())
    Path("core/feria-walk.json").write_text(
        json.dumps(result, sort_keys=True, separators=(",", ":")) + "\n"
    )
