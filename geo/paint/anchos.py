"""Guarda límites y perfil de pintura de cada tramo. Uso: anchos.py parte partes"""

import sys

sys.path.insert(0, "geo/paint")
from perfil import *
import warnings

warnings.simplefilter("ignore")
k, n = int(sys.argv[1]), int(sys.argv[2])
t0 = time.time()
E = np.loadtxt(".cache/orto/edges.csv", delimiter=",")
px, py = pixel(E[:, 1], E[:, 2])
E = E[np.lexsort((py // 256 // 2, px // 256 // 4))]
E = E[len(E) * k // n : len(E) * (k + 1) // n]
out = []
for e in E:
    if e[4] < 4:
        continue
    l = e[4]
    im, s, q, ok = strip(e[1], e[2], e[3], 0, l, H)
    if not ok or im.shape[1] < 26:
        continue
    cols, a, b, why, P = analyse(im, s, q)
    out.append(
        (
            int(e[0]),
            np.round(np.c_[a, b] * 10).astype(np.float32),
            why,
            (P.mean(1) * 255).astype(np.uint8),
            (P > 0.5).mean(1).astype(np.float32),
        )
    )
pickle.dump(out, open(f".cache/orto/w{k}_{n}.pkl", "wb"))
print(k, len(E), len(out), round(time.time() - t0), "s")
