"""Reproduce the two short pairs of GC-23 underpasses, not the long tubes."""

import json
import gzip
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
import rasterio
from parque import source
from patios import read


def stripe(image, start, end, x0, slope, span):
    # Signed horizontal offset of the two continuous edge lines.
    z = np.arange(start, end, 0.6)
    x = x0 + (z - start) * slope
    y = (z - 11040) * 5 - 0.5
    cols = np.arange(-0.74, 0.75, 0.02)

    def peak(axis):
        a = (axis[:, None] + cols - 46320) * 5 - 0.5
        row = np.broadcast_to(y[:, None], a.shape)

        def val(delta):
            return map_coordinates(image, [row, a + delta], order=1)

        score = val(0) - 0.5 * (val(-1.6) + val(1.6))
        keep = score.max(axis=1) > 19
        best = axis + cols[score.argmax(axis=1)]
        return best, keep

    a, ka = peak(x)
    b, kb = peak(x + span)
    k = ka & kb
    width = np.median((b - a)[k])
    valid = k & (abs(b - a - width) < 0.3)
    mid = (a + b) * 0.5

    def error(p):
        return (mid - p[0] - (z - start) * p[1])[valid]

    c, s = least_squares(error, [x0 + span / 2, slope], loss="soft_l1", f_scale=0.09).x
    width = np.median((b - a)[valid]) / np.hypot(1, s)
    print(
        "Bordes", start, len(z), valid.sum(), round(width, 3), round(c, 3), round(s, 5)
    )
    assert valid.sum() > 30 and abs(span - width) < 0.35
    return [float(width), float(c), float(s)]


def roadways():
    ways = [
        158895466,
        26242982,
        700496098,
        700496097,
        700496096,
        35173213,
        700495180,
        700495179,
        203236861,
        700495181,
        700495182,
        700494186,
    ]

    def data(k):
        return gzip.decompress(Path("public/world/" + k + ".bin").read_bytes())

    roads = json.loads(data("network"))["roads"]
    edges = np.frombuffer(data("edges"), dtype="<u4").reshape((-1, 3))
    positions = np.frombuffer(data("positions"), dtype="<i4").reshape((-1, 2))
    ind = {i for i, r in enumerate(roads) if r[0] in ways}
    sections = []
    for a, b, w in edges[np.isin(edges[:, 2], list(ind))]:
        r = roads[w]
        if max(positions[a, 1], positions[b, 1]) > 118070:
            continue
        assert r[2] == "GC-23" and r[4] and r[5] in (2, 3)
        sections.append(
            dict(
                way=r[0],
                start=(positions[a] / 10).tolist(),
                end=(positions[b] / 10).tolist(),
                lanes=r[5],
                covered=r[8] < 0,
            )
        )
    assert len(sections) == 12 and sum(s["covered"] for s in sections) == 4
    return sections


def ring(image):
    # Radial profile of the unbroken white line around garden 203236856.
    # Work in map coordinates, keeping the pixel centre convention.
    a = np.arange(720) * np.pi / 360
    x, z = 46414.6, 11318.4
    r = np.arange(29, 33, 0.02)

    def sample(delta):
        return map_coordinates(
            image,
            [
                ((z - 11040) + np.sin(a[:, None]) * (r + delta)) * 5 - 0.5,
                ((x - 46320) + np.cos(a[:, None]) * (r + delta)) * 5 - 0.5,
            ],
            order=1,
        )

    score = sample(0) - (sample(-0.5) + sample(0.5)) * 0.5
    rr = r[score.argmax(axis=1)]
    xx = x + rr * np.cos(a)
    zz = z + rr * np.sin(a)
    k = score.max(axis=1) > 32

    def error(p):
        return (np.hypot(xx - p[0], zz - p[1]) - p[2])[k]

    p = least_squares(error, [x, z, 31], loss="soft_l1", f_scale=0.1).x
    valid = abs(error(p)) < 0.25
    print("Escaleritas", p, valid.sum(), np.percentile(abs(error(p)), [50, 90]))
    assert valid.sum() > 460
    # Search independently for a dashed divider and the broken outer edge.
    x, z, _ = p
    a = np.arange(3600) * np.pi / 1800
    r = np.arange(33, 41, 0.04)
    score = sample(0) - (sample(-0.5) + sample(0.5)) * 0.5
    radii = []
    for lo, hi in [(33.6, 37.5), (38.6, 40.8)]:
        ind = np.where((r >= lo) & (r < hi))[0]
        rad = r[ind][score[:, ind].argmax(axis=1)]
        keep = score[:, ind].max(axis=1) > 27
        radius = np.median(rad[keep])
        radii.append(radius)
        if lo < 34:
            trace = (abs(rad - radius) < 0.24) & keep
            spectrum = np.fft.rfft(trace.astype(float))
            count = np.argmax(abs(spectrum[10:60])) + 10
            phase = -np.angle(spectrum[count]) / count
            assert count == 30 and trace.sum() > 800
    print("Bandas", radii, count, phase)
    return np.array([*p, *radii, count, phase])


def main():
    spans = []
    rings = []
    for f in ["ballena.jpg", "ballena21.jpg"]:
        image = read("north.json", f).mean(axis=0)
        rings.append(ring(image))
        spans.append(
            np.array(
                [
                    stripe(image, *a)
                    for a in [
                        (11098, 11245, 46411.65, 0.006, 10.7),
                        (11098, 11245, 46427.35, 0.011, 7.15),
                        (11734, 11802, 46388.02, -0.067, 10.7),
                    ]
                ]
            )
        )
    assert np.max(abs(spans[0][:, 0] - spans[1][:, 0])) < 0.22
    # Select open carriageways only. Between the two roundabouts the
    # viaduct masks most of the west side. Use the exposed strip on the east.
    with rasterio.open(source("palmas.json", "mdt5.tif")) as src:
        assert src.crs.to_epsg() == 4083
        heights = []
        for z, x in [
            (11085, 46417),
            (11140, 46417),
            (11195, 46417),
            (11235, 46417),
            (11422, 46428),
            (11480, 46426),
            (11540, 46421),
            (11748, 46391),
            (11781, 46390),
        ]:
            col, row = src.index(x + 410000, 3120000 - z)[::-1]
            raw = src.read(1, window=((row - 2, row + 3), (col - 1, col + 2)))
            h = np.median(raw)
            print("MDT", z, x, h, int(raw.min()), int(raw.max()))
            heights.append((z, float(h)))
    # Inferred vertical control in the gap. Limit height under the
    # southern roundabout and avoid following occluding terrain.
    heights.insert(7, (11670, 142.4))
    z, h = np.array(heights).T
    p = PchipInterpolator(z, h)
    s = p.derivative()(z)
    s[0] = 0.015
    s[-1] = 0.044
    assert np.max(abs(rings[0] - rings[1])) < 0.45
    plan = dict(
        circle=[round(float(v), 3) for v in rings[0]],
        survey=[round(a, 4) for a in spans[0][:, 0]],
        profile=[[x, y, round(float(m), 7)] for (x, y), m in zip(heights, s)],
        sections=roadways(),
    )
    Path("core/gc23.json").write_text(json.dumps(plan, indent=2) + "\n")


if __name__ == "__main__":
    main()
