"""Measure markings, outer kerbs and median joints at the two shopping fronts."""

from pathlib import Path
import json
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.signal import find_peaks
from central_walk import Survey
from feria_walk import rounded


def grid(img, s, u, q):
    return img.grid(u, q, complex(s["x"], s["z"]), np.exp(1j * s["yaw"])).mean(0)


def peaks(axis, profile, **kw):
    _, props = find_peaks(gaussian_filter1d(profile, 1.15), **kw)
    left, right = np.interp(
        [props["left_ips"], props["right_ips"]], np.arange(len(axis)), axis
    )
    return list(zip((left + right) * 0.5, right - left, props["prominences"]))


def transverse(i, z, images):
    # Search past the former half width. On the east side two crossings
    # continue into the building shadow, including the last metre.
    u = np.arange(-7.0, 7.01, 0.05)
    q = np.arange(-7.0, 7.01, 0.05)
    views = [grid(img, z, u, q) for img in images]

    def candidates(v):
        y = np.median(v[abs(u) < 1.25], axis=0)
        return peaks(q, y, distance=13, height=36, prominence=14, width=(4, 16))

    profiles = [candidates(v) for v in views]
    # The ten adjacent peaks are most evident in 2021. Centre the
    # search in that frame. Do not retain a shadow as an eleventh.
    run = max(
        (
            [p for p in profiles[1] if abs(p[0] - x) <= 4.77]
            for x in np.arange(-1, 1.51, 0.5)
        ),
        key=lambda a: sum(min(130, p[2]) for p in a),
    )
    assert len(run) == 10 and max(abs(np.diff([p[0] for p in run]) - 1)) < 0.32, (
        i,
        run,
    )
    # The year-to-year offset also affects the gaps. Use one flight
    # per crossing unless a stripe was obscured. Recover the offset from
    # the paired peaks before filling such a gap with the second flight.
    diffs = [min(profiles[0], key=lambda p: abs(p[0] - x))[0] - x for x, _, _ in run]
    shift_q = np.median([d for d in diffs if abs(d) < 0.34])
    candidates_by_stripe = []
    for j, (ref, _, _) in enumerate(run):
        found = []
        for source, (v, result) in enumerate(zip(views, profiles)):
            centre, width, h = min(result, key=lambda p: abs(p[0] - ref))
            if abs(centre - ref) > 0.34 or not 0.36 < width < 0.73 or h < 24:
                continue
            y = v[:, abs(q - centre) < 0.13].mean(1)
            long = peaks(u, y, height=43, prominence=21, width=(56, 116))
            shift = [-0.05, -0.05, 0, -0.05, 0, -0.05, 0, 0][i] * centre
            valid = [
                p
                for p in long
                if abs(p[0] - shift) < 0.71 and abs(p[1] - z["length"]) < 0.8
            ]
            if not valid:
                continue
            a, b, k = max(valid, key=lambda p: p[2])
            found.append(
                dict(
                    source=source,
                    q=centre,
                    width=width,
                    start=a - b * 0.5,
                    end=a + b * 0.5,
                    score=min(h, k),
                )
            )
        candidates_by_stripe.append(found)
    primary = int(
        sum(
            bool(a) and a[0]["source"] == 0 and a[0]["score"] >= 48
            for a in candidates_by_stripe
        )
        < 8
    )
    stripes = []
    for j, found in enumerate(candidates_by_stripe):
        if not found:
            # The shadow of a tree splits the first two longitudinal peaks.
            # Keep their transverse measurements, then regress both ends.
            assert i == 1 and j in [0, 1] and primary == 1
            q0, width, _ = run[j]
            stripes.append(
                dict(source=1, q=q0, width=width, paired=False, inferred=True)
            )
            continue
        best = max(found, key=lambda p: (p["source"] == primary, p["score"]))
        del best["score"]
        if best["source"] != primary:
            best["q"] += (best["source"] - primary) * shift_q
        best["paired"] = len(found) == 2
        stripes.append(best)
    if i == 1:
        for key in ["start", "end"]:
            x, y = np.array([(p["q"], p[key]) for p in stripes if key in p]).T
            slope, b = np.polyfit(x, y, 1)
            for p in stripes:
                if key not in p:
                    p[key] = b + slope * p["q"]
    assert np.min(np.diff([s["q"] for s in stripes])) > 0.68
    # Select a visible section on each side of the road before fitting
    # the transverse line. End points are constrained by the image crop.
    m, lo, hi = [
        (3.29, -4.2, 4.35),
        (5.0, -3.75, 4.24),
        (-4.7, -3.1, 4.4),
        (-3.78, -2.7, 4.56),
        (4.3, -3.8, 4.72),
        (4.26, -2.8, 4.08),
        (-4.24, -2.6, 3.54),
        (-4.24, -2.14, 4.04),
    ][i]
    bars = []
    for v in views:
        pts = []
        for t in np.arange(lo, hi, 0.1):
            y = v[:, abs(q - t) < 0.1].mean(1)
            valid = [
                p
                for p in peaks(u, y, prominence=33, height=75, width=(6, 15))
                if abs(p[0] - m) < 0.52
            ]
            if valid:
                pts.append((t, *max(valid, key=lambda p: p[2])[:2]))
        a, b, w = np.array(pts).T
        slope, y = np.polyfit(a, b, 1)
        keep = abs(b - slope * a - y) < 0.16
        slope, y = np.polyfit(a[keep], b[keep], 1)
        bars.append(
            dict(slope=slope, u=y, width=np.median(w[keep]), samples=int(keep.sum()))
        )
    assert abs(bars[0]["u"] - bars[1]["u"]) < 0.25
    source = int(bars[0]["samples"] < (hi - lo) * 6)
    return dict(
        node=z["node"],
        stripes=stripes,
        bars=bars,
        source=source,
        ends=[lo, hi],
        primary=primary,
        shift=shift_q,
    )


def outer(r, images):
    # Shorten the original twelve-metre windows to preserve gaps
    # between parked cars. Keep the same gradient and agreement tests.
    u = np.arange(6, r["length"] - 6, 0.1)
    q = np.arange(3.1, 7, 0.05)
    both = {}
    for img in images:
        derivative = gaussian_filter1d(grid(img, r, u, q), 2, axis=1, order=1)
        for j in range(0, len(u) - 29, 30):
            y = np.median(derivative[j : j + 30], axis=0)
            good = [p for p in find_peaks(y, height=2.2)[0] if 3.9 < q[p] < 6.7]
            if good:
                both.setdefault(7.5 + j * 0.1, []).append(
                    q[max(good, key=lambda p: y[p])]
                )
    rows = [
        [x, *p] for x, p in both.items() if len(p) == 2 and abs(p[0] - p[1]) <= 0.18
    ]
    assert len(rows) >= 5 and rows[-1][0] - rows[0][0] >= 60
    x, a, b = np.array(rows).T
    slope, base = np.polyfit(x, (a + b) * 0.5, 1)
    assert max(abs((a + b) * 0.5 - slope * x - base)) < 0.13
    return dict(way=r["way"], samples=rows, first=base, last=base + slope * r["length"])


def median(r, images):
    u = np.arange(4, r["length"] - 4, 0.05)
    q = np.arange(-16.0, -6.0, 0.05)

    def cuts(x, a):
        v = gaussian_filter1d(a, 2, axis=0)
        y = np.median(0.5 * (v[:-22] + v[22:]) - v[11:-11], axis=1)
        return x[11:-11][find_peaks(y, height=6, prominence=8, distance=44)[0]]

    lines = []
    edges = []
    for img in images:
        v = grid(img, r, u, q)
        lines.append(cuts(u, v[:, (q > -13.5) & (q < -8)]))
        t = gaussian_filter1d(v, 2, axis=1)
        y = np.median(0.5 * (t[:, :-22] + t[:, 22:]) - t[:, 11:-11], axis=0)
        edges.append(
            [
                q[11:-11][np.argmax(np.where(abs(q[11:-11] - x) < 0.72, y, 0))]
                for x in (-13.8, -9.2)
            ]
        )
    assert np.max(abs(np.diff(edges, axis=0))) < 0.17
    # Keep only repeatable dark bands. Shadows differ between flights.
    joints = [[a, b] for a in lines[0] for b in lines[1] if abs(a - b) < 0.26]
    assert len(joints) > 25
    return dict(edges=edges, joints=joints)


def measure():
    images = [Survey("mall.jpg"), Survey("mall21.jpg")]
    roads = json.loads(Path("core/mall.json").read_text())
    for r in roads:
        d = complex(*r["end"]) - complex(r["x"], r["z"])
        r.update(yaw=np.angle(d), length=abs(d))
    sites = [z for r in roads for z in r["crossings"]]
    return dict(
        walks=[transverse(i, z, images) for i, z in enumerate(sites)],
        kerbs=[outer(roads[i], images) for i in [1, 2]],
        medians=[median(roads[i], images) for i in [0, 2]],
    )


if __name__ == "__main__":
    data = rounded(measure())
    Path("core/mall-walk.json").write_text(
        json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n"
    )
