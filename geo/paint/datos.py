"""Franja y línea de cada llegada, para entrenar y leer. Uso: datos.py parte partes"""

import sys

sys.path.insert(0, "geo/paint")
from simbolo import *

k, n = int(sys.argv[1]), int(sys.argv[2])
A = np.loadtxt(".cache/orto/llegadas.csv", delimiter=",")
px, py = pixel(A[:, 2], A[:, 3])
A = A[np.lexsort((py // 512, px // 1024))]
A = A[len(A) * k // n : len(A) * (k + 1) // n]
R = []
G = []
L = []
t0 = time.time()
for r in A:
    if tile(*[int(v // 256) for v in pixel(r[2], r[3])]) is None:
        continue
    b = line(r[2], r[3], r[4], r[7] / 2, r[8])
    g = lane(r[2], r[3], r[4])
    # perfil de la línea, centrado en el carril: 6 m a 10 cm
    c = 0 if r[8] else max(r[7] / 2, 2.6) / 2
    row = np.interp(c + np.arange(-3, 3, 0.1), b["q"], b["row"])
    R.append(r)
    G.append(g)
    L.append(np.r_[b["v"], b["d"], b["k"], b["cover"], row])
np.savez(
    f".cache/orto/d{k}_{n}.npz",
    R=np.array(R),
    G=np.array(G, np.uint8),
    L=np.array(L, np.float32),
)
print(k, len(R), round(time.time() - t0), "s")
