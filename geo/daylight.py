"""Small inverse-projection approximation for sunlight on the Gran Canaria grid."""

import json
from pathlib import Path
import numpy as np
from pyproj import Transformer


def samples(grid):
    x, z = np.meshgrid(grid, grid)
    to_lonlat = Transformer.from_crs(4083, 4326, always_xy=True).transform
    to_grid = Transformer.from_crs(4326, 4083, always_xy=True).transform
    e, n = 410000 + x, 3120000 - z
    lon, lat = to_lonlat(e, n)
    # Grid direction of geographic east, expressed in the scene's x/z axes.
    left, top = to_grid(lon - 0.0001, lat)
    right, bottom = to_grid(lon + 0.0001, lat)
    theta = np.arctan2(top - bottom, right - left)
    a = (x - 30000) / 30000
    b = (z - 30000) / 30000
    features = np.stack([a**i * b**j for i in range(4) for j in range(4 - i)], axis=-1)
    return features.reshape((-1, 10)), np.stack((lat, lon, theta), axis=-1).reshape(
        (-1, 3)
    )


def derive():
    train, truth = samples(np.linspace(-5000, 65000, 15))
    coefficients = np.linalg.lstsq(train, truth, rcond=None)[0].round(12)
    verify, target = samples(np.arange(-4983, 65000, 1079))
    errors = np.max(np.abs(verify @ coefficients - target), axis=0)
    print(
        "Latitude, longitude (deg), east (rad), maximum errors at",
        len(target),
        "points",
        errors,
    )
    assert np.all(errors < 1e-6)
    return coefficients.T.tolist()


if __name__ == "__main__":
    Path("core/sun-grid.json").write_text(
        json.dumps(derive(), separators=(",", ":")) + "\n"
    )
