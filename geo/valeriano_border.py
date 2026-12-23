"""Visible edge markings between the radial mouths at Valeriano García Vilela.

Angles increase clockwise from east. Restrict the search to the open intervals
between our four carriageway meshes. Never infer a white line from a tree gap.
"""

import json
from pathlib import Path
import numpy as np
from mall_walk import peaks, rounded
from valeriano import images, polar


# Rounded inwards from the eight modelled joins. Blacktop under the branches
# is partly obscured in all flights. No extrapolation across the arm ends.
windows = [(-124.5, -118.5), (-44.25, 2.75), (64, 66.5), (148, 168.25)]


def survey():
    flights = json.loads(Path("core/valeriano.json").read_text())
    t = np.arange(-180, 180, 0.25)
    r = np.arange(29, 31.01, 0.05)
    profiles = [
        polar(img, complex(f["x"], f["z"]), np.radians(t), r)
        for img, f in zip(images, flights, strict=True)
    ]
    sectors = []
    for lo, hi in windows:
        rays = []
        for i in np.flatnonzero((lo <= t) & (t <= hi)):
            values = []
            for v in profiles:
                choices = [
                    p
                    for p in peaks(r, v[i], prominence=23, width=(2, 10))
                    if abs(p[0] - 30) < 0.27
                ]
                values.append(
                    max(choices, key=lambda p: p[2])[0] if choices else np.nan
                )
            if np.isfinite(values).sum() < 2:
                continue
            if np.nanmax(values) - np.nanmin(values) < 0.14:
                rays.append([t[i], *values])
        runs = []
        if rays:
            groups = np.split(
                np.array(rays), np.where(np.diff(np.array(rays)[:, 0]) > 0.51)[0] + 1
            )
            for run in groups:
                if len(run) < 5:
                    continue
                observations = []
                for row in run[:, 1:].T:
                    count = int(np.isfinite(row).sum())
                    observations.append(
                        dict(count=count, radius=np.nanmedian(row) if count else None)
                    )
                runs.append(
                    dict(
                        start=run[0, 0],
                        end=run[-1, 0],
                        rays=len(run),
                        radius=np.median(np.nanmedian(run[:, 1:], axis=1)),
                        flights=observations,
                    )
                )
        sectors.append(dict(lo=lo, hi=hi, runs=runs))
    return rounded(sectors)


if __name__ == "__main__":
    Path("core/valeriano-border.json").write_text(
        json.dumps(survey(), sort_keys=True, separators=(",", ":")) + "\n"
    )
