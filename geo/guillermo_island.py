"""Check the modelled island at Escaleritas against both pinned orthophotos."""

import json
from pathlib import Path

import numpy as np
from scipy.ndimage import map_coordinates

from patios import read


def main():
    plan = json.loads(Path("core/guillermo-island.json").read_text())
    x, z, yaw = plan["origin"]
    origin = complex(x, z)
    # Centre of the outer lane at the start of signed edge -19712.
    axis = np.exp(1j * yaw)
    for name in ("ballena.jpg", "ballena21.jpg"):
        grey = read("north.json", name).mean(axis=0)
        levels = []
        for group in ("border", "hatch", "yield"):
            for u, v, t, w, width in plan[group]:
                # Omit the ends where two stripes meet. The measurements
                # test the line centres, not the widths or paint condition.
                start = complex(u, v)
                vec = complex(t, w) - start
                p = origin + axis * (start + np.linspace(0.13, 0.87, 38) * vec)
                value = map_coordinates(
                    grey,
                    [(p.imag - 11040) * 5 - 0.5, (p.real - 46320) * 5 - 0.5],
                    order=1,
                )
                assert 0.1 < width < 0.5
                levels.append(value.mean())
        print(name, len(levels), np.round([min(levels), np.median(levels)], 2))
        assert len(levels) == 21 and min(levels) > 130


if __name__ == "__main__":
    main()
