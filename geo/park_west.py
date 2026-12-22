"""Historic PNOA transects on the park side of Hoya del Enamorado."""

import json
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.signal import find_peaks
from homes import ortho
from parque import axis, north
from parque_history import history
from patios import read


def flight(u, q, year):
    if year == "ma":
        return ortho(u, q, "")
    if year == "2021":
        return ortho(u, q, "21")
    if year == "2018":
        return history(u, q)
    p = north + axis * (u + 1j * q)
    gray = read("north.json", f"hoya-borde{year}.jpg").mean(axis=0)
    assert gray.shape == (1275, 475)
    return map_coordinates(
        gray, [(p.imag - 11280) * 5 - 0.5, (p.real - 45765) * 5 - 0.5], order=1
    )


years = ["2009", "2012", "2015", "2018", "2021", "ma"]
u = np.arange(2040) / 10
q = np.arange(-32, 141) / 20


def peak(m, lo, hi):
    ix = np.where((q >= lo) & (q <= hi))[0]
    # Positive across both flanks, 45 cm from the stripe. Clip extreme
    # values so a single white vehicle cannot dominate an entire survey.
    c = m[ix, :] - np.maximum(m[ix + 9, :], m[ix - 9, :])
    w = gaussian_filter1d(c, 1.3, axis=0)
    score = (np.clip(w, 8, 42) - 8).sum(1)
    j = score.argmax()
    return q[ix[j]], w[j]


def section(year):
    img = flight(u[None, :], q[:, None], year)
    center, _ = peak(img, -0.74, 0.33)
    line, w = peak(img, center + 2.94, center + 3.37)
    # First edge of the light gutter. Reject years with little visibility
    # between trees. Consecutive samples are correlated, not separate votes.
    ix = np.where((q >= center + 4.8) & (q <= center + 5.9))[0]
    slope = gaussian_filter1d(img, 2, axis=0, order=1)
    scores = (slope[ix] > 4).sum(1)
    lip = q[ix[scores.argmax()]]
    peaks, props = find_peaks(
        gaussian_filter1d(w, 1.3), prominence=9, distance=15, width=[4, 15], height=10
    )
    candidates = []
    for i, k in enumerate(peaks):
        if 10 < u[k] < 200.7:
            candidates.append([u[k], float(props["widths"][i]) * 0.1, year])
    return dict(
        year=year,
        axis=center,
        stripe=round(line - center, 2),
        gutter=round(lip - center, 2),
        support=int(scores.max()),
    ), candidates


def scan():
    sections = []
    hits = []
    for year in years:
        row, candidates = section(year)
        print(row, len(candidates))
        sections.append(row)
        hits.extend(candidates)
    line = float(np.median([s["stripe"] for s in sections]))
    floor = [s["gutter"] for s in sections if s["support"] >= 50]
    lip = float(np.median(floor))
    # The existing axis is drawn about 40 cm east of the graph. Use
    # distances from that paint to compensate for lateral flight offsets.
    assert (
        len(floor) >= 4
        and np.ptp(floor) < 0.27
        and np.ptp([s["stripe"] for s in sections]) < 0.13
    )
    assert 3.05 <= line <= 3.25 and 2.0 < lip - line < 2.35
    position = round(line - 0.4, 3)
    # Match different exposures at the same station. Isolated bright roof
    # details have neither a local cadence nor an independent second hit.
    groups = []
    for hit in sorted(hits):
        if groups and hit[0] - groups[-1][0][0] <= 0.68:
            groups[-1].append(hit)
        else:
            groups.append([hit])
    centres = np.array([np.median([v[0] for v in group]) for group in groups])
    rows = []
    for group, mid in zip(groups, centres):
        gaps = abs(centres - mid)
        if not np.any((gaps >= 1.74) & (gaps <= 2.4)):
            continue
        # A single flight also needs a second dash in that same exposure.
        if len(group) == 1 and not any(
            y == group[0][2] and 1.74 <= abs(x - mid) <= 2.4 for x, _, y in hits
        ):
            continue
        if any(
            len(groups[j]) >= len(group)
            for j in np.flatnonzero((gaps > 0) & (gaps < 1.38))
        ):
            continue
        length = np.clip(np.median([v[1] for v in group]), 0.65, 1.18)
        rows.append(
            dict(
                start=round(mid - 0.5 * length, 2),
                end=round(mid + 0.5 * length, 2),
                sources=sorted(v[2] for v in group),
            )
        )
    print(
        len(rows),
        "trazos,",
        sum(len(r["sources"]) >= 2 for r in rows),
        "en dos o más tomas",
        position,
        lip - 0.4,
    )
    assert len(rows) >= 20 and all(
        a["end"] < b["start"] for a, b in zip(rows, rows[1:])
    )
    return dict(shift=position, curb=round(lip - 0.4, 3), surveys=sections, marks=rows)


if __name__ == "__main__":
    data = scan()
    Path("core/park-west.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )
