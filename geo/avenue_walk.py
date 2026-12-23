"""Reproject the northern Pintor Felo Monzón markings in the two PNOA flights."""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from central_walk import Survey
from feria_walk import rounded
from mall_walk import grid, peaks

# Search centres in metres along the two signal frames. The last column
# is the expected first transverse peak, including the tree-shadow end.
seeds = [
    [(-144.55, 4, -3.20), (-80.4, 6.55, -4.26), (0, 4, -5.62), (79.65, 6.55, -6.98)],
    [(-79.05, 6.55, -3.70), (0, 4, -3.45), (80.7, 6.55, -3.24), (145, 4, -3)],
]
lines = [
    [-148.24, -85.62, -45.53, -32.0, -17.8, -4, 74.27],
    [-84.16, -49.16, -34.21, -19.17, -4.14, 75.5, 95.72, 110.79, 125.64, 140.78],
]
q = np.arange(-10.0, 9.01, 0.05)


def crossing(images, site, i, k, node):
    mid, length, first = seeds[i][k]
    u = np.arange(-5.0, 5.01, 0.05)
    views = [grid(img, site, mid + u, q) for img in images]
    profiles = []
    for v in views:
        y = np.median(v[abs(u) < 1.07], axis=0)
        profiles.append(peaks(q, y, distance=14, prominence=8, width=(6, 15)))
    stripes = []
    for j in range(10):
        target = first + j
        pair = []
        for source, profile in enumerate(profiles):
            options = [
                (x, w, s)
                for x, w, s in profile
                if abs(x - target) < 0.22 and 0.34 < w < 0.65
            ]
            if not options:
                continue
            x, w, strength = max(options, key=lambda p: p[2])
            pair.append(dict(q=x, width=w, score=strength, source=source))
        assert pair, (i, k, j)
        # 2021 usually has better contrast. Keep maximum currency when
        # it has a stronger, unambiguous peak.
        row = max(pair, key=lambda p: p["score"])
        del row["score"]
        row["paired"] = len(pair) == 2
        stripes.append(row)
    assert max(abs(np.diff([r["q"] for r in stripes]) - 1)) < 0.24
    # Compare brightness with both neighbouring gaps. Search separately
    # at each end for a rising or falling edge with sufficient contrast.
    for sign, key in [(-1, "lo"), (1, "hi")]:
        visible = []
        for row in stripes:
            x = row["q"]
            candidates = []
            for source, v in enumerate(views):
                y = v[:, abs(q - x) < 0.13].mean(axis=1) - np.median(
                    v[:, abs(abs(q - x) - 0.5) < 0.081], axis=1
                )
                smooth = gaussian_filter1d(y, 1.8)
                delta = -sign * (smooth[6:] - smooth[:-6])
                pos = u[3:-3]
                ix = np.argmax(
                    np.where(abs(pos - sign * length / 2) < 0.49, delta, -np.inf)
                )
                if delta[ix] < 23 or smooth[ix + 3 - 3 * sign] < 21:
                    continue
                candidates.append((delta[ix], pos[ix], source))
            if candidates:
                _, v, source = max(candidates)
                visible.append(v)
                row[key] = mid + v
                row[key + "Source"] = source
        assert len(visible) >= 3, (node, key, visible)
        m = np.median(visible)
        for row in stripes:
            if key not in row or abs(row[key] - mid - m) > 0.37:
                row[key] = mid + m
                row[key + "Source"] = -1
    return dict(node=node, stripes=stripes)


def bar(images, site, r, c):
    u = np.arange(-1.5, 1.51, 0.05)
    centre = r["offset"] + c * r["slope"]
    variants = []
    for img in images:
        v = grid(img, site, u + c, q)
        rows = []
        for x in np.arange(-5.4, 3.3, 0.1) + centre:
            y = v[:, abs(q - x) < 0.1].mean(axis=1)
            p = [
                a for a in peaks(u, y, prominence=8, width=(6, 16)) if abs(a[0]) < 0.41
            ]
            if p:
                rows.append([x, *max(p, key=lambda a: a[2])])
        if not rows:
            variants.append(None)
            continue
        x, y, w, h = np.array(rows).T
        threshold = 40 if len(variants) else 9
        keep = (h >= threshold) & (abs(y - np.median(y)) <= 0.19)
        if keep.sum() < 12:
            variants.append(None)
            continue
        variants.append(
            dict(
                n=int(keep.sum()),
                u=c + np.median(y[keep]),
                width=np.median(w[keep]),
                left=min(x[keep]),
                right=max(x[keep]),
            )
        )
    new, base = variants
    assert base and base["n"] >= 34 and 0.35 < base["width"] < 0.65
    if new:
        assert abs(base["u"] - new["u"]) < 0.2
    # Complete the obscured ends up to the nearest running-lane limit.
    lo, hi = centre - 2 * r["gap"], centre + 3.1
    return dict(
        **base, check=new, start=min(lo, base["left"]), end=max(hi, base["right"])
    )


def circles(image, site, r, i):
    # Compare each ellipse with two concentric ellipses across the rim.
    # Require two aligned lanes to reject isolated highlights on vehicles.
    theta = np.arange(80) * np.pi / 40
    result = []
    for mid in [-52.4, -25.2] if not i else [-97.9, -56, -26, 118]:
        u = np.arange(-6.0, 6.0, 0.05) + mid
        v = grid(image, site, u, q)
        along = np.arange(mid - 3.0, mid + 3.0, 0.05)
        cells = []
        for d in (-1.5 * r["gap"], -0.5 * r["gap"], 1.72):
            across = np.arange(-0.55, 0.56, 0.05) + r["offset"] + r["slope"] * mid + d

            def ring(f):
                x = (along[:, None, None] - u[0] + np.cos(theta) * 1.13 * f) / 0.05
                y = (across[None, :, None] - q[0] + np.sin(theta) * 0.889 * f) / 0.05
                return map_coordinates(v, np.broadcast_arrays(x, y), order=1)

            score = np.median(ring(1) - 0.5 * (ring(0.75) + ring(1.25)), axis=-1)
            cells.append((across, score))
        mid_index = np.argmax(
            np.mean([score.max(axis=1) for _, score in cells], axis=0)
        )
        group = []
        for across, score in cells:
            j, k = np.unravel_index(
                np.where(
                    abs(along[:, None] - along[mid_index]) < 0.31, score, -np.inf
                ).argmax(),
                score.shape,
            )
            group.append(dict(u=along[j], q=across[k], contrast=score[j, k]))
        if sum(m["contrast"] > 40 for m in group) >= 2:
            result.extend(group)
    assert len(result) == (9 if i else 6)
    return result


def measure():
    images = [Survey("felo.jpg"), Survey("felo21.jpg")]
    result = []
    tracks = json.loads(Path("core/avenue.json").read_text())["tracks"]
    sites = json.loads(Path("core/signals.json").read_text())["sites"][1:3]
    for i, (site, r) in enumerate(zip(sites, tracks)):
        nodes = r["zebras"][:]
        nodes.insert(2 - i, site["node"])
        walks = [crossing(images, site, i, k, node) for k, node in enumerate(nodes)]
        bars = [bar(images, site, r, c) for c in lines[i]]
        result.append(
            dict(
                ovals=circles(images[1], site, r, i),
                walks=walks,
                bars=bars,
                stop=5 if not i else 4,
            )
        )
    return result


if __name__ == "__main__":
    data = rounded(measure())
    Path("core/avenue-walk.json").write_text(
        json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
    )
