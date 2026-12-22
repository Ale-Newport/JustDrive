"""Measure longitudinal markings near the park and fit simulated lighting between mapped trees."""

from pathlib import Path
import gzip
import json
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates, median_filter
from patios import read


def derive():
    site = json.loads(Path("core/signals.json").read_text())["sites"][0]
    assert site["node"] == 4278325383 and site["way"] == 32196776
    origin = complex(site["x"], site["z"])
    axis = np.exp(1j * site["yaw"])
    q = np.arange(-6, 7) / 10

    def profile(u, name, x, z, step):
        gray = read(
            "palmas.json" if name == "hoya" else "north.json", name + ".jpg"
        ).mean(axis=0)
        p = origin + axis * (u[:, None] + 1j * q)
        strip = map_coordinates(
            gray, [(p.imag - z) / step - 0.5, (p.real - x) / step - 0.5], order=1
        )
        # Contrast against a narrow strip suppresses changes in sky exposure.
        v = gaussian_filter1d(strip.max(axis=1) - np.median(strip, axis=1), 1)
        return strip, v

    u = np.arange(-1550, 0) / 10

    def dashes(name):
        strip, v = profile(u, name, 45720, 11110, 0.2)
        idx = np.flatnonzero(v > 38)
        runs = np.split(idx, np.flatnonzero(np.diff(idx) > 1) + 1)
        return [
            [float(u[r[0]]), float(u[r[-1]]), float(q[strip[r].mean(axis=0).argmax()])]
            for r in runs
            if 5 <= len(r) <= 15 and u[r[-1]] <= -31
        ]

    new = dashes("hoya-central")
    old = dashes("hoya-central21")
    for group in new, old:
        spacing = np.diff([(a + b) / 2 for a, b, _ in group])
        print(len(group), "dashes, median spacing", round(float(np.median(spacing)), 2))
        assert len(group) > 54 and 1.8 < np.median(spacing) < 2.2
    # Stabilise transverse offsets with the median of five adjacent runs.
    offsets = median_filter([m[2] for m in new], size=5, mode="nearest")
    assert max(abs(offsets)) <= 0.4
    for m, d in zip(new, offsets):
        m[2] = float(d)
    # A stationary threshold cannot establish continuity under the trees.
    # Limit the south stripe to the bright approach before the next stop.
    u = np.arange(1860, 2361) / 10
    strip, v = profile(u, "hoya", 45735, 11250, 0.22)
    offset = float(q[strip.mean(axis=0).argmax()])
    print("South", offset, "contrast >38 in", int((v > 38).sum()), "/", len(u))
    assert -0.6 < offset < -0.2 and (v > 38).mean() > 0.65
    # Positions below are *estimates*. Start with a staggered arrangement,
    # shift each base to a gap in the OSM tree row and exclude driveways.
    detail = json.loads(gzip.decompress(Path("public/palmas/detail.bin").read_bytes()))
    trunks = set()
    for items in detail.values():
        for kind, _, x, z, *_ in items:
            if kind == "tree":
                p = (complex(x, z) / 10 - origin) / axis
                if abs(p.imag) < 12 and abs(p.real) < 327:
                    trunks.add(p)
    assert len(trunks) > 130
    lamps = []
    for i, station in enumerate(range(-300, 298, 23)):
        side = 1 if i % 2 == 0 else -1
        if abs(station) < 8:
            station = -9
        if side < 0 and any(abs(station - k) < 8 for k in (-47, 27, 245)):
            side = 1
        lateral = round(6.32 * side - 0.0018 * station, 2)

        def safety(k):
            return min(abs(t - complex(k, lateral)) for t in trunks)

        u = max(
            [
                station + 0.1 * k
                for k in range(-39, 40)
                if abs(station + 0.1 * k) >= 7 and abs(station + 0.1 * k - 241) > 4
            ],
            key=lambda k: min(4, safety(k)) - 0.21 * abs(k - station),
        )
        assert safety(u) > 1.5, (u, lateral, safety(u))
        lamps.append([round(u, 1), lateral])
    print(
        "Simulated lights",
        len(lamps),
        "minimum trunk clearance",
        round(min(abs(t - complex(*p)) for t in trunks for p in lamps), 2),
    )
    return dict(dashes=new, south=[186, 236, offset], lamps=lamps)


if __name__ == "__main__":
    data = derive()
    Path("core/hoya-axis.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )
