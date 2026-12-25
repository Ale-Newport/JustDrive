"""Muestreo de la ortofoto en coordenadas del juego (x este, z sur)."""

import math
from functools import lru_cache
from pathlib import Path
import numpy as np, cv2

root = Path(".cache/orto/t19")
W = 2 * math.pi * 6378137
R = W / 2**19
# EPSG:4083 -> 3857 con un polinomio ajustado una vez (error < 2 cm, comprobado).
A = np.load(".cache/orto/poli.npy") if Path(".cache/orto/poli.npy").exists() else None


def terms(x, z):
    u = (np.asarray(x, float) - 30000) / 30000
    v = (np.asarray(z, float) - 30000) / 30000
    return [u**i * v**j for i in range(6) for j in range(6 - i)]


def pixel(x, z):
    e = n = 0
    for k, t in enumerate(terms(x, z)):
        e = e + A[k, 0] * t
        n = n + A[k, 1] * t
    return (e + W / 2) / R * 256, (W / 2 - n) / R * 256


@lru_cache(maxsize=700)
def tile(c, r):
    f = root / f"{c}_{r}.jpg"
    return cv2.imread(str(f)) if f.exists() else None


def mosaic(px0, py0, px1, py1):
    c0, c1 = int(px0 // 256), int(px1 // 256)
    r0, r1 = int(py0 // 256), int(py1 // 256)
    im = np.zeros(((r1 - r0 + 1) * 256, (c1 - c0 + 1) * 256, 3), np.uint8)
    ok = True
    for c in range(c0, c1 + 1):
        for r in range(r0, r1 + 1):
            t = tile(c, r)
            if t is None:
                ok = False
            else:
                im[
                    (r - r0) * 256 : (r - r0 + 1) * 256,
                    (c - c0) * 256 : (c - c0 + 1) * 256,
                ] = t
    return im, c0 * 256, r0 * 256, ok


def sample(x, z):
    """BGR en una matriz de puntos."""
    X, Y = pixel(x, z)
    im, ox, oy, ok = mosaic(X.min() - 1, Y.min() - 1, X.max() + 1, Y.max() + 1)
    return (
        cv2.remap(
            im,
            (X - ox - 0.5).astype(np.float32),
            (Y - oy - 0.5).astype(np.float32),
            cv2.INTER_LINEAR,
        ),
        ok,
    )
