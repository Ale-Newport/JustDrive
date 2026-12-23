"""Albahaca between the two crossings at the IES José Saramago.

All measurements use the same local coordinates as geo/transit.py.
The input pixel size is 20 cm. Subpixel sampling is for fitting only.
"""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d
from mall_walk import Survey, grid, peaks, rounded

u = np.arange(-10.0, 159.01, 0.05)
q = np.arange(-10.0, 11.01, 0.05)


def zebra(views, region, node):
    mid = (region["lo"] + region["hi"]) / 2
    k = abs(u - mid) < 4
    x = u[k]
    crops = [v[k] for v in views]
    rows = [
        peaks(
            q,
            np.median(v[abs(x - mid) < 1.5], axis=0),
            prominence=9,
            width=(4, 16),
            distance=12,
        )
        for v in crops
    ]
    out = []
    for expected in region["stripes"]:
        candidates = [
            max(
                (p for p in row if abs(p[0] - expected) < 0.32),
                key=lambda p: p[2],
                default=None,
            )
            for row in rows
        ]
        centre, width, _ = candidates[0]
        assert 0.36 < width < 0.72
        stripe = dict(
            q=centre, width=width, checks=[p[0] if p else None for p in candidates[1:]]
        )
        for sign, key in [(-1, "lo"), (1, "hi")]:
            # Compare with the local gaps. Reject gradients that start in
            # darkness or continue into another bright object.
            edges = []
            for j, c in enumerate(candidates):
                if not c:
                    continue
                delta = abs(q - c[0])
                y = crops[j][:, delta < 0.14].mean(axis=1) - np.median(
                    crops[j][:, abs(delta - 0.5) < 0.081], axis=1
                )
                z = gaussian_filter1d(y, 1.8)
                score = -sign * (z[6:] - z[:-6])
                i = np.argmax(
                    np.where(abs(x[3:-3] - region[key]) < 0.54, score, -np.inf)
                )
                if score[i] > 24 and z[i + 3 - 3 * sign] > 20:
                    edges.append((x[i + 3], j))
            if edges:
                stripe[key], stripe[key + "Source"] = edges[0]
        out.append(stripe)
    for key in ["lo", "hi"]:
        seen = [s[key] for s in out if key in s]
        assert len(seen) >= 8
        m = np.median(seen)
        for s in out:
            if key not in s or abs(s[key] - m) > 0.34:
                s[key], s[key + "Source"] = m, -1
    return dict(node=node, stripes=out)


def band(views, centre, side, full):
    # Limit the fit to the selected lane. The rectangle is completed
    # at a shadowed edge rather than ending at the last bright pixel.
    limit = 5.88 if full else 3.73
    pos = np.arange(0.15, limit, 0.10)
    k = abs(u - centre) < 1.1
    widths = []
    for v in views:
        cells = []
        for t in pos:
            profile = v[k][:, abs(q - (0.3 + t * side)) < 0.095].mean(axis=1)
            candidates = peaks(u[k], profile, prominence=23, width=(6, 17))
            best = max(
                (r for r in candidates if abs(r[0] - centre) < 0.34),
                default=None,
                key=lambda r: r[2],
            )
            if best:
                cells.append([t, *best])
        if len(cells) < 10:
            widths.append(None)
            continue
        t, x, w, h = np.array(cells).T
        keep = (abs(x - np.median(x)) < 0.16) & (h > 32)
        widths.append(
            dict(
                u=np.median(x[keep]),
                width=np.median(w[keep]),
                n=int(keep.sum()),
                low=min(t[keep]),
                high=max(t[keep]),
            )
            if keep.sum() >= 10
            else None
        )
    a = widths[0]
    assert a and 0.31 < a["width"] < 0.79, (centre, widths)
    # Outer bound on the 4 broad lines includes the parking strip.
    return dict(**a, side=side, full=full, checks=widths[1:])


def roadside(views, side):
    measurements = []
    for j, v in enumerate(views[:2]):
        t = 0.3 + 4 * side + (0.08 if j else 0)
        y = v[:, abs(q - t) < 0.1].mean(axis=1) - v[
            :, abs(abs(q - t) - 0.3) < 0.055
        ].mean(axis=1)
        measurements.append(
            [
                p
                for p in peaks(u, y, prominence=16, width=(9, 30), distance=24)
                if (22 if side < 0 else 18) <= p[0] < 134.2
            ]
        )
    # The 2021 image is clear of parked cars. Prefer maximum currency
    # where a corresponding dash can be resolved in both images.
    current, old = measurements
    spacing = np.diff([p[0] for p in old])
    assert min(spacing) > 1.24 and max(spacing) < 2.33, (
        side,
        min(spacing),
        max(spacing),
    )
    pairs = [next((p for p in current if abs(p[0] - x) < 0.35), None) for x, *_ in old]
    shift = np.median([p[0] - x for p, (x, *_) in zip(pairs, old) if p])
    result = []
    for p, (x, w, _) in zip(pairs, old):
        a, b, _ = p if p else (x + shift, w, 0)
        result.append(dict(u=a, length=b, source=int(p is None), check=x))
    assert min(np.diff([r["u"] for r in result])) > 1.16
    return dict(shift=shift, dashes=result)


def lamps(v):
    # Five sloping shadows. Search the darkest median across 51 parallel
    # profiles, then extrapolate to the assumed pavement line on the east.
    t = np.arange(-0.95, 4.14, 0.1)
    delta = np.arange(-2, 2, 0.02)
    lights = []
    for seed in [17.6, 50.4, 83.4, 116.3, 149.1]:
        ux = np.rint((seed + delta[:, None] - 0.7 * t - u[0]) / 0.05).astype(int)
        y = v[ux, np.rint((t - q[0]) / 0.05).astype(int)]
        shadow = np.median(y, axis=0) - y
        i = np.argmax(np.median(shadow, axis=1))
        count = int((shadow[i] > 9).sum())
        assert count >= 35 and abs(delta[i]) < 0.5
        lights.append(dict(u=seed + delta[i] - 0.7 * 6.96, n=count))
    return lights


def paving(views):
    # Repeated dark panels on the footway behind the east gutter. Only
    # 2021 has an unbroken sequence, including the shadow by the stop.
    rows = []
    for view, threshold in zip(views, [10, 18, 14]):
        y = np.median(view[:, (q > 6.78) & (q < 8.52)], axis=1)
        rows.append(
            [
                t
                for t in peaks(u, -y, prominence=threshold, width=(19, 54), distance=43)
                if 10 < t[0] < 133
            ]
        )
    assert len(rows[1]) == 31
    assert np.max(abs(np.diff([t[0] for t in rows[1]]) - 4)) < 0.32
    return [
        dict(
            u=x,
            length=w,
            checks=[
                next((p[0] for p in rows[j] if abs(p[0] - x) < 0.29), None)
                for j in [0, 2]
            ],
        )
        for x, w, _ in rows[1]
    ]


def edge_texture(site, image):
    # Luminance variation in 4 m cells, within the inner part of the
    # eastern strip between the road and the first pitch. Not a tree census.
    d = np.exp(1j * site["yaw"])
    p = complex(site["x"], site["z"])
    u = np.arange(6, 90, 0.2)
    q = np.arange(10, 22, 0.2)
    y = image.grid(u, q, p, d).mean(0)
    cells = y.reshape(21, 20, 3, 20)
    scatter = cells.std(axis=(1, 3))
    return [
        [int(8 + 4 * x), int(12 + 4 * z), float(scatter[x, z])]
        for x, z in zip(*np.where(scatter > 14))
    ]


def measure():
    a = json.loads(Path("core/transit.json").read_text())
    p, r = [complex(*v) for v in a["axis"]]
    site = dict(x=p.real, z=p.imag, yaw=np.angle(r - p))
    views = [
        grid(Survey("saramago" + n + ".jpg"), site, u, q) for n in ("", "21", "18")
    ]
    crossings = [
        zebra(views, z, node)
        for z, node in zip(a["crossings"], [569077103, 4278326020])
    ]
    bars = [
        band(views, c, side, True)
        for c, side in [(-5.1, 1), (4.27, -1), (134.88, 1), (144.36, -1)]
    ]
    bands = [
        band(views, c, side, False)
        for side, group in [
            (-1, [23.8, 27.36, 30.85, 34.36]),
            (1, [111.1, 114.59, 118.12, 121.61]),
        ]
        for c in group
    ]
    lines = peaks(
        q, np.mean(views[0][(u > 68) & (u < 104)], axis=0), prominence=9, width=(3, 14)
    )
    separators = [p[0] for p in lines if abs(p[0]) < 5]
    assert np.allclose(separators, a["lines"], atol=0.05)
    east = peaks(
        q,
        np.median(views[0][(u >= 6) & (u < 147)], axis=0),
        prominence=15,
        width=(2, 20),
    )
    fence = max((x for x in east if 8 < x[0] < 9.5), key=lambda x: x[2])
    return rounded(
        dict(
            fence=dict(q=fence[0], width=fence[1], prominence=fence[2]),
            cells=edge_texture(site, Survey("saramago.jpg")),
            crossings=crossings,
            bars=bars,
            bands=bands,
            separators=separators,
            sides=[roadside(views, s) for s in (-1, 1)],
            lamps=lamps(views[0]),
            paving=paving(views),
        )
    )


if __name__ == "__main__":
    Path("core/school-walk.json").write_text(
        json.dumps(measure(), sort_keys=True, separators=(",", ":")) + "\n"
    )
