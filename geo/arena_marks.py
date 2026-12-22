"""Reproject two PNOA flights in the frame used by Matías Vega Guerra."""

import numpy as np
from scipy.ndimage import map_coordinates, uniform_filter1d
from scipy.signal import find_peaks
from patios import read


def r(x):
    return round(float(x), 2)


def survey(points, rgb, track, nodes):
    a, b = points[3:5]
    axis = (b - a) / abs(b - a)
    old = read("north.json", "matias21.jpg")
    assert rgb.shape == old.shape
    xy = [(p - a) / axis for p in points[2:10]]
    pivots = [[round(p.real, 5), round(p.imag, 5)] for p in xy]

    def project(u):
        return np.interp(u, *zip(*pivots))

    def sample(image, u, v, origin=a, direction=axis):
        p = origin + direction * (u + 1j * v)
        at = [(p.imag - 11110) * 5 - 0.5, (p.real - 44882) * 5 - 0.5]
        return np.array([map_coordinates(c, at, order=1) for c in image])

    def gray(*args):
        return sample(*args).mean(0)

    def passage(image, k, shift):
        ref = points[k]
        direction = ref - points[k - 1] if k == 8 else axis
        direction /= abs(direction)
        q = np.arange(-142, 153) / 40
        field = gray(image, shift + np.arange(-6, 7)[:, None] / 5, q, ref, direction)
        ids, props = find_peaks(
            field.mean(0), prominence=12, distance=30, width=(10, 30)
        )
        bars = [[r(c), r(w / 40)] for c, w in zip(q[ids], props["widths"])]
        print("passage", nodes[k], len(bars), bars)
        if image is old:
            return bars
        assert len(bars) == 7 and np.allclose(np.diff(q[ids]), 1, atol=0.12)
        u = np.arange(-60, 61) / 20
        peaks = gray(image, u[:, None], q[ids], ref, direction)
        run = u[peaks.mean(1) > 155]
        run = next(
            g
            for g in np.split(run, np.where(np.diff(run) > 0.06)[0] + 1)
            if g[0] < 0 < g[-1]
        )
        assert 2.8 < np.ptp(run) < 4.4
        p = (ref - a) / axis
        out = dict(
            node=nodes[k],
            u=round(p.real, 5),
            q=round(p.imag, 5),
            turn=round(float(np.angle(direction / axis)), 8),
            lo=r(run[0]),
            hi=r(run[-1]),
            stripes=bars,
        )
        if k == 3:
            # At the south node there are two transverse lines, one in
            # each direction. Require the brightness to span a whole lane.
            out["stops"] = []
            for side in (-1, 1):
                u = -side * np.arange(43, 102) / 20
                q = side * np.arange(3, 30) / 10
                edge = gray(image, u[:, None], q, ref, direction).mean(1)
                j = np.where(edge > 142)[0]
                assert len(j) >= 6 and np.ptp(j) == len(j) - 1
                out["stops"].append([r(u[j].mean()), side, r(len(j) * 0.05)])
        if k != 3:
            q = np.arange(172, 376) / 40
            t = gray(image, np.arange(-8, 9)[:, None] / 5, q, ref, direction).mean(0)
            j, pr = find_peaks(t, distance=14, prominence=14, width=(4, 27))
            out["bike"] = [[r(q[i]), r(w / 40)] for i, w in zip(j, pr["widths"])]
            print("track bars", out["bike"])
        return out

    crossings = []
    for k, shift in [(3, -0.6), (4, -0.1), (8, -0.1)]:
        earlier = passage(old, k, shift)
        recent = passage(rgb, k, shift)
        offsets = [min(abs(q - p) for p, _ in recent["stripes"]) for q, _ in earlier]
        print(
            "registration",
            len(offsets),
            max(offsets),
            "length",
            recent["lo"],
            recent["hi"],
        )
        assert len(offsets) >= 6 and max(offsets) < 0.26
        crossings.append(recent)

    # In the grey area the adjacent blue-green strip can still be tracked.
    # Calibrate both edges independently against the red sections bracketing
    # the gap, since the width and shadow of the path change along it.
    def margins(im, u):
        q = np.arange(60, 300) / 20
        R, G, B = np.median(sample(im, u + np.arange(-6, 7)[:, None] * 0.16, q), axis=1)
        signal = (G - R > 5) & (B - R > 4) & (G > 75) & (B < 190)
        bands = np.split(q[signal], np.where(np.diff(q[signal]) > 0.065)[0] + 1)
        band = max(bands, key=len)
        assert len(band) > 11, (u, band)
        return np.array([band[0], band[-1]])

    estimates = []
    gaps = np.array([270, 275, 280, 284, 288, 292, 296, 300, 303])
    for im in [old, rgb]:

        def reference(stations):
            return np.median(
                [margins(im, u) - dict(track)[u] for u in stations], axis=0
            )

        south, north = reference([240, 258, 263]), reference([314, 324])
        qs = []
        for u in gaps:
            t = np.clip((u - 280) / 27, 0, 1)
            qs.append(margins(im, u) - south * (1 - t) - north * t)
        estimates.append(qs)
    q = np.array(estimates)
    print(
        "grey",
        np.median(q, axis=(0, 2)).round(2),
        "flights delta",
        abs(q[0].mean(1) - q[1].mean(1)).round(2),
    )
    assert np.max(abs(q[0].mean(1) - q[1].mean(1))) < 0.7
    # Smooth the estimates over the transition, constraining both ends.
    y = np.median(q, axis=(0, 2))
    x = np.r_[263, gaps, 307]
    y = np.r_[dict(track)[263], y, dict(track)[307]]
    yy = [np.average(y, weights=np.exp(-0.5 * ((x - s) / 3.3) ** 2)) for s in gaps]
    track.extend([[int(u), r(v)] for u, v in zip(gaps, yy)])
    for u, centre in [
        (38, 15),
        (42, 13),
        (545, 1.4),
        (550, 0.8),
        (555, 0),
        (558, -0.6),
        (567, -2.1),
        (571, -2.1),
        (573, -1.6),
    ]:
        q = centre + np.arange(-28, 29) / 20
        R, G, _ = np.median(
            sample(rgb, u + np.arange(-6, 7)[:, None] * 0.16, q), axis=1
        )
        reds = q[(R - G > 14) & (R > 77) & (G < 126)]
        assert len(reds) > 24 and 1.37 < np.ptp(reds) < 2.78
        track.append([u, r(0.5 * (reds[0] + reds[-1]))])
    track.sort()

    # Find breaks using the contrast between the central paint and
    # its two neighbours. Two photos distinguish gaps from obstructions.
    def centre(im):
        u = np.arange(30, 5501) / 10
        q = np.arange(-11, 12) / 20
        scan = gray(im, u[:, None], project(u)[:, None] + q)
        pos = np.argmax(scan[:, 4:-4], axis=1) + 4
        peak = scan[np.arange(len(pos)), pos]
        score = peak - 0.5 * (scan[:, 0] + scan[:, -1])
        filtered = uniform_filter1d(score, 10)
        solid = []
        for s in range(10, 305, 10):
            mask = (abs(u - s) < 5) & (score > 14)
            if np.count_nonzero(mask) > 30:
                solid.append([s, r(np.median(q[pos[mask]]))])
        print("line", len(solid), "median", np.median(np.array(solid)[:, 1]))
        ks, props = find_peaks(filtered, distance=43, prominence=8, width=(10, 31))
        pieces = []
        for lo, hi, k in zip(props["left_ips"], props["right_ips"], ks):
            if not (309 < u[k] < 548 and abs(u[k] - 336) > 5 and filtered[k] > 16):
                continue
            i, j = round(lo), round(hi)
            pieces.append(
                [r((u[i] + u[j]) / 2), r(u[j] - u[i]), r(np.median(q[pos[i:j]]))]
            )
        return pieces

    earlier = centre(old)
    newer = centre(rgb)
    dashed = []
    for u, length, q in earlier:
        v, L, Q = min(newer, key=lambda row: abs(u - row[0]))
        if abs(u - v) < 1.1 and abs(Q - q) < 0.38:
            dashed.append([r((u + v) / 2), r((length + L) / 2), r((q + Q) / 2)])
    print("matched dashes", len(dashed), dashed)
    # Closely spaced edge dashes beside the access. The centre is far
    # enough from the road divider for its 1.2 m period to be isolated.
    u = np.arange(5620, 6061) / 20
    profiles = []
    for im in [old, rgb]:
        t = gray(im, u[:, None], np.arange(72, 77) / 20).mean(1)
        hits = u[t > 150]
        groups = np.split(hits, np.where(np.diff(hits) > 0.06)[0] + 1)
        profiles.append([[r(v.mean()), r(len(v) / 20)] for v in groups if len(v) > 5])
    access = [
        [s, w] for s, w in profiles[1] if any(abs(s - a) < 0.28 for a, _ in profiles[0])
    ]
    print("access", len(access), access)
    # Survey the positions of three pairs of ovals and four pairs
    # of arrows. The symbols themselves are reconstructed by hand.
    signs = []
    for k, s in enumerate([18, 37, 183, 235, 430, 488, 549]):
        row = []
        for side in (-1, 1):
            measured = []
            for im in [old, rgb]:
                u = s + np.arange(-50, 51) / 10
                q = side * np.arange(7, 27) / 10
                values = gray(im, u[:, None], project(u)[:, None] + q)
                score = np.maximum(values - np.median(values, axis=0) - 17, 0)
                assert score.sum() > 500
                measured.append(
                    [
                        np.average(u, weights=score.sum(1)),
                        np.average(q, weights=score.sum(0)),
                    ]
                )
            if (
                abs(measured[0][0] - measured[1][0]) < 0.85
                and abs(measured[0][1] - measured[1][1]) < 0.4
            ):
                row.append([r(v) for v in np.mean(measured, axis=0)])
        print("symbols", s, row)
        if len(row) == 2:
            signs.append(dict(oval=k in (1, 3, 5), marks=row))
    assert [len(row.get("bike", [])) for row in crossings] == [0, 9, 9]
    assert len(access) == 18 and len(dashed) == 24 and len(signs) == 7
    return dict(
        pivots=pivots, crossings=crossings, dashes=dashed, access=access, signs=signs
    )
