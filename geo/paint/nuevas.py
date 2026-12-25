"""Señales pintadas que faltan: sin duplicar y ordenadas por seguridad."""

import sys

sys.path.insert(0, "geo/paint")
from hoja import *
import glob
from scipy.spatial import cKDTree

S = np.concatenate(
    [np.load(f) for f in sorted(glob.glob(".cache/orto/s*_3.npy"))]
).astype(float)
V = np.load(".cache/orto/ver.npz")
idx, P = V["idx"], V["P"]
R = S[idx]
k = 1 + (P[:, 2] > P[:, 1])
p = P[:, 1:].max(1)
d = R[:, 22] - R[:, 23] * R[:, 19]
b = d + R[:, 18]
X = R[:, 2] - b * np.cos(R[:, 4]) - R[:, 19] * np.sin(R[:, 4])
Z = R[:, 3] - b * np.sin(R[:, 4]) + R[:, 19] * np.cos(R[:, 4])
# La misma señal vista desde varios tramos: gana la del mapa y luego la más clara.
order = np.lexsort((-p, -(R[:, 10] > 0).astype(int)))
T = cKDTree(np.c_[X, Z])
dead = np.zeros(len(R), bool)
keep = []
for i in order:
    if dead[i] or p[i] < 0.5:
        continue
    for j in T.query_ball_point((X[i], Z[i]), 3):
        dead[j] = True
    keep.append(i)
keep = np.array(keep)
new = keep[R[keep, 10] == 0]
new = new[np.argsort(-p[new])]
if __name__ == "__main__":
    print(
        "señales distintas",
        len(keep),
        "nuevas",
        len(new),
        "STOP",
        (k[new] == 1).sum(),
        "ceda",
        (k[new] == 2).sum(),
        "p>.99",
        (p[new] > 0.99).sum(),
        ">.95",
        (p[new] > 0.95).sum(),
        ">.8",
        (p[new] > 0.8).sum(),
    )

    def page(sel, name):
        rows = []
        for n, i in sel:
            r = R[i]
            b2 = d[i] + 2.2
            x = r[2] - b2 * math.cos(r[4]) - r[19] * math.sin(r[4])
            z = r[3] - b2 * math.sin(r[4]) + r[19] * math.cos(r[4])
            rows.append(
                dict(
                    n=0,
                    x=x,
                    z=z,
                    yaw=r[4],
                    w=3,
                    label="%d %s%d" % (n, "SY"[k[i] - 1], p[i] * 100),
                )
            )
        sheet(rows, name, 15, 5, 4, 0.085, False)

    L = list(enumerate(new))
    a = int(sys.argv[1])
    for g in range(a, a + int(sys.argv[2])):
        page(L[g * 180 : g * 180 + 180], f".cache/orto/v{g}.png")
