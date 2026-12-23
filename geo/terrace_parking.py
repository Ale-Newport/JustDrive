"""Parking paint on the service street beside Calle Alférez Provisional.

Use the OSM chord, south positive. Keep original pixel resolution separate
from the 5 cm sampling interval. A dark flight can still resolve the dashes
in the shadow if there is contrast in both directions. The earlier flights
have a different pitch, so do not transfer individual dashes between years.
"""

import gzip
from pathlib import Path
import json
import numpy as np
from pirez_fork import Survey, grid, nearest, peaks, rounded

site = dict(x=46086.6, z=10675.8, yaw=float(np.arctan2(174.4, -24)))
u = np.arange(0, 176.01, 0.05)
q = np.arange(-3, 1.01, 0.05)


def measure(key):
    image = "saramago" + key + ".jpg"
    v = grid(Survey(image), site, u, q)

    def series(start, end, lower, upper):
        centre = np.interp(u, [start, end], [lower, upper])
        indices = np.rint((centre - q[0]) / 0.05).astype(int)
        ink = v[np.arange(len(u))[:, None], indices[:, None] + np.arange(-2, 3)].mean(1)
        level = 11 if key else 4
        results = []
        for s, length, contrast in peaks(
            u, ink, prominence=level, width=(10, 30), distance=26
        ):
            if not start < s < end:
                continue
            profile = np.mean(v[abs(u - s) < 0.23], axis=0)
            across = nearest(
                peaks(q, profile, width=(3, 13), prominence=level),
                np.interp(s, u, centre),
                0.27,
            )
            if across is not None:
                results.append([s, across[0], length, min(contrast, across[2])])
        return results

    return dict(
        image=image,
        rows=[
            series(5.9, 22.0, -1.05, -1.12),
            series(28.0, 153.0, -0.15, -0.57),
            series(158.0, 175.5, -1.52, -1.63),
        ],
    )


def reconstruct(flight):
    # Approximate pitch changes along the repainted central section. Only
    # bridge missing intervals inside each run. Keep both transitions open.
    for hits, stations in zip(
        flight["rows"],
        [
            np.linspace(6.96, 21.42, 9),
            np.interp(
                np.arange(68),
                [0, 15, 28, 43, 61, 67],
                [29.56, 55.55, 77.75, 104.34, 136.42, 146.78],
            ),
            np.linspace(160.31, 174.22, 9),
        ],
    ):
        pos, transverse, sizes, _ = np.array(hits).T
        slope, origin = np.polyfit(pos, transverse, 1)
        segments = []
        for t in stations:
            obs = nearest(hits, t, 0.39)
            if obs is None:
                x, y, length = t, origin + t * slope, np.median(sizes)
            else:
                x, y, length, _ = obs
            segments.append([x, y, length, obs is not None])
        yield segments


def gates():
    # These are simulated openings. Anchor the lowered kerbs to the
    # same two podium footprints used by the renderer. Keep them away
    # from the realignment of the parking bays and the two junctions.
    with gzip.open("public/world/tiles/46_10.bin") as data:
        rows = json.load(data)
    origin = complex(site["x"], site["z"])
    direction = np.exp(1j * site["yaw"])
    for key, osm, starts in [
        (461127, 1308915841, [93, 125, 137, 169]),
        (460624, 1308915838, [67]),
    ]:
        (row,) = [r for r in rows if r[1] == key]
        for i in starts:
            a, z, b, w = row[i : i + 4]
            start = complex(a, z) / 10
            span = complex(b - a, w - z) / 10
            assert span.imag > 4 and span.imag > abs(span) * 0.8
            count = 2 if abs(span) > 9 else 1
            for j in range(count):
                p = (start + span * (j + 0.5) / count - origin) / direction
                assert 40 < p.real < 148 and -4.8 < p.imag < -4.1
                yield dict(footprint=osm, start=[a, z], end=[b, w], u=p.real, q=p.imag)


if __name__ == "__main__":
    flights = [measure(k) for k in ["", "21", "18"]]
    result = dict(
        site=site,
        flights=flights,
        paint=list(reconstruct(flights[0])),
        gates=list(gates()),
    )
    Path("core/terrace-parking.json").write_text(
        json.dumps(rounded(result), separators=(",", ":"), sort_keys=True) + "\n"
    )
