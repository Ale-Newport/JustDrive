"""Lee todas las llegadas. Uso: senales.py parte partes"""

import sys

sys.path.insert(0, "geo/paint")
from lector import *

k, n = int(sys.argv[1]), int(sys.argv[2])
t0 = time.time()
m, s, W, b = pickle.load(open(".cache/orto/lector2.pkl", "rb"))


class C:
    pass


c = C()
c.mean_ = m
c.scale_ = s
c.coefs_ = W
c.intercepts_ = b
M = Soft(c, c)
out = []
for f in sorted(glob.glob(".cache/orto/d*_40.npz"))[k::n]:
    d = np.load(f)
    R, G, L = d["R"], d["G"], d["L"]
    for r, g, l in zip(R, G, L):
        F, P = windows(r, l[1], g)
        if not len(F):
            continue
        p = M(F)
        a = p[:, 1:].argmax(0)
        q = [p[a[0], 1], p[a[1], 2]]
        h = int(q[1] > q[0])
        o = P[a[h]]
        # Más votos vecinos, más seguro.
        near = [
            p[j, 1 + h]
            for j, x in enumerate(P)
            if abs(x[0] - o[0]) < 0.8 and abs(x[1] - o[1]) < 0.6
        ]
        out.append(np.r_[r, q, o, np.mean(near), l])
np.save(f".cache/orto/s{k}_{n}.npy", np.array(out, np.float32))
print(k, len(out), round(time.time() - t0), "s")
