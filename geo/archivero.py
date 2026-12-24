"""Two zebra crossings and the paved median on Archivero Joaquín Blanco Montesdeoca."""

import json
from pathlib import Path
import sys
import numpy as np
from scipy.optimize import minimize
from scipy.ndimage import gaussian_filter1d
from central_walk import Survey
from reina_sur import span

origin = 45902 + 10436.9j
exit_node = 45915.9 + 10420.6j
axis = np.exp(0.714j)


def intervals(values, along, minimum):
    pairs = np.flatnonzero(np.diff(np.r_[False, values > minimum, False])).reshape(
        -1, 2
    )
    h = (along[1] - along[0]) / 2
    return [
        [round(float(along[i] - h), 3), round(float(along[j - 1] + h), 3)]
        for i, j in pairs
        if j - i >= 8
    ]


def crossing(img, centre, direction, first, stop, *, window=(-3.35, 3.2), support=0.5):
    # The outer two windows can also catch the pavement. Preserve those
    # responses separately so a bright landing cannot add a stripe.
    u = np.arange(-8.0, 7.0, 0.025)
    q = np.arange(-6.0, 7.0, 0.025)
    f = img.grid(u, q, centre, direction).mean(0)
    level = np.median(f[np.abs(u + 0.15) < 2.78], axis=0)
    traces = []
    for i in range(-1, 11):
        inside = np.abs(q - first - i) < 0.44
        bounds = span(level[inside], q[inside], 164)
        if not bounds or bounds[1] - bounds[0] < 0.24:
            traces.append(None)
            continue
        mid = np.mean(bounds)
        profile = np.median(f[:, np.abs(q - mid) < 0.12], axis=1)
        parts = [
            [lo, hi]
            for lo, hi in intervals(profile, u, 159)
            if hi > window[0] and lo < window[1]
        ]
        traces.append(
            dict(
                q=round(float(mid), 3),
                width=round(bounds[1] - bounds[0], 3),
                parts=parts,
            )
        )
    lane = (q > first + 0.1) & (q < first + 8.9)
    near = np.abs(u - stop) < 0.58
    # For a partly hidden line a majority vote can lose the entire mark.
    # Measure its width using the specified fraction, then retain only the
    # actual transverse intervals, including gaps and occlusions.
    a, b = span(np.quantile(f[near][:, lane], 1 - support, axis=1), u[near], 156)
    cuts = (q > first - 0.78) & (q < first + 9.77)
    profile = np.median(f[np.abs(u - (a + b) / 2) < 0.13], axis=0)
    pieces = intervals(profile[cuts], q[cuts], 158)
    return dict(
        stripes=traces[1:-1], flanks=[traces[0], traces[-1]], bar=[a, b], spans=pieces
    )


def paving(img):
    # Work with native pixel centres, avoiding the two rows of trees,
    # their dark shadows and the central pedestrian corridor. Find the
    # strongest repeating dark joint separately for each direction.
    v, u = np.ogrid[: img.rgb.shape[1], : img.rgb.shape[2]]
    p = (img.corner + 0.1 * (u + 0.5 + 1j * (v + 0.5)) - origin) / axis
    grey = img.rgb.mean(0)
    mask = (
        (p.real > -25)
        & (p.real < 11)
        & (p.imag < -5.42)
        & (p.imag > -15.35)
        & (grey > 120)
        & (abs(p.real) > 1.7)
    )
    a = p[mask]
    val = np.clip(grey[mask], 135, 229)
    val -= val.mean()

    def wave(t):
        phi, pitch = t
        return np.mean(
            val * np.exp((2j * np.pi / pitch) * (a * np.exp(-1j * phi)).real)
        )

    def loss(t):
        return -abs(wave(t))

    axes = []
    for sign in (-1, 1):
        seed = min(
            (
                (angle * sign, length)
                for angle in np.arange(0.58, 1.02, 0.08)
                for length in np.arange(2.5, 5.25, 0.25)
            ),
            key=loss,
        )
        fit = minimize(loss, seed, method="Nelder-Mead")
        assert fit.success
        phi, pitch = fit.x
        phase = (np.angle(-wave(fit.x)) / (2 * np.pi) % 1) * pitch
        axes.append(np.round([phi, pitch, phase, -fit.fun], 4).tolist())
    return axes


def verges(img):
    # The outer light bands run behind a darker strip. Record where
    # low luminance persists, without classifying the objects by colour.
    out = []
    for lo, hi, mid, start, end in (
        (-18.7, 9, 7.53, 8, 10.7),
        (-30, 10, -28.3, -32, -28.4),
    ):
        u = np.arange(lo, hi, 0.1)
        q = np.arange(start, end, 0.025)
        f = img.grid(u, q, origin, axis).mean(0)
        band = span(np.median(f, axis=0), q, 179)
        f = img.grid(u, mid + np.arange(-0.33, 0.35, 0.08), origin, axis).mean((0, 2))
        shade = intervals(-gaussian_filter1d(f, 2), u, -98)
        out.append(dict(band=band, shade=shade))
    return out


def fragments(img):
    # Transverse strokes on the right lane under the chevrons. Do not
    # infer a speed restriction from the shape of the worn central ink.
    marks = []
    for mid, extent, half, cut in [
        (-10.25, 0.98, 1.08, 148),
        (-6.39, 0.83, 0.615, 163),
    ]:
        u = np.arange(mid - extent, mid + extent, 0.12)
        q = np.arange(-25.08 - half, -25.08 + half, 0.015)
        f = img.grid(u, q, origin, axis).mean(0)
        for t, level in zip(u, f):
            for a, b in intervals(level, q, cut):
                marks.append([round(float(t), 3), a, b])
    return marks


def measure(tag):
    img = Survey("reina-talud" + tag + ".jpg", 0.1)
    return dict(
        entries=[
            crossing(img, origin, axis, -3.65, -6.93),
            crossing(img, exit_node, -axis, -4.23, -6.73),
        ],
        grid=paving(img),
        verges=verges(img),
        fragments=fragments(img),
    )


if __name__ == "__main__":
    data = dict(
        nodes=[4278326026, 370347817],
        origins=[[p.real, p.imag] for p in (origin, exit_node)],
        yaw=float(np.angle(axis)),
        flights=[measure(t) for t in ("", "21", "18")],
    )
    path = Path("core/archivero.json")
    if "--check" in sys.argv:
        assert json.loads(path.read_text()) == data
    else:
        path.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    for flight in data["flights"]:
        print(flight["grid"])
        for entry in flight["entries"]:
            print(
                "".join(str(len(s["parts"])) if s else "-" for s in entry["stripes"]),
                entry["bar"],
                entry["spans"],
            )
