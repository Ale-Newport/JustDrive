"""Segundo filtro: línea y símbolo juntos. Aprende de las señales del mapa bien leídas y de falsos seguros."""

import sys

sys.path.insert(0, "geo/paint")
from lector import *

S = np.concatenate([np.load(f) for f in sorted(glob.glob(".cache/orto/s*_3.npy"))])
key = {(int(r[0]), int(r[1])): i for i, r in enumerate(S)}
H2 = cv2.HOGDescriptor((96, 48), (16, 16), (8, 8), (8, 8), 9)
rng = np.random.default_rng(3)


def big(G, d, lat, k=0, ds=0, dq=0):
    c = int(round((-(d + 3.1) + ds + 20) / DS))
    r = int(round((lat + dq + 4.4) / DQ))
    y, x = r - 24, c - 48
    P = np.pad(G, ((24, 24), (48, 48)), mode="edge")
    y += 24
    x += 48
    if x < 0 or y < 0 or x + 96 > P.shape[1] or y + 48 > P.shape[0]:
        return None
    g = P[y : y + 48, x : x + 96].astype(np.float32)
    if k:
        g = cv2.warpAffine(
            g,
            np.float32([[1, k, -k * 24], [0, 1, 0]]),
            (96, 48),
            flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
            borderMode=cv2.BORDER_REPLICATE,
        )
    lo, hi = np.percentile(g, (8, 98))
    n = np.clip((g - lo) / max(hi - lo, 28), 0, 1)
    return np.r_[
        H2.compute((n * 255).astype(np.uint8)).ravel(),
        cv2.resize(n, (24, 12), interpolation=cv2.INTER_AREA).ravel(),
        (hi - lo) / 60,
        g.std() / 20,
    ].astype(np.float32)


import json

OJO = json.load(open("geo/paint/ojo.json"))
t0 = time.time()
X = []
Y = []
cand = []
pm = S[:, 16:18].max(1)
kd = 1 + (S[:, 17] > S[:, 16])
ctl = S[:, 10].astype(int)
for f in sorted(glob.glob(".cache/orto/d*_40.npz")):
    d = np.load(f)
    R, G, L = d["R"], d["G"], d["L"]
    for r, g, l in zip(R, G, L):
        i = key.get((int(r[0]), int(r[1])))
        if i is None:
            continue
        s = S[i]
        k = kd[i]
        D, sk, lat = float(s[22]), float(s[23]), float(s[19])
        v = s[21]
        eye = OJO.get("%d,%d" % (r[0], r[1]))
        if eye is not None:
            for _ in range(6):
                q = big(
                    g, D, lat, sk, rng.uniform(-0.25, 0.25), rng.uniform(-0.25, 0.25)
                )
                if q is not None:
                    X.append(q)
                    Y.append(eye)
        elif ctl[i] in (1, 2) and k == ctl[i] and pm[i] > 0.6 and v > 0.35:
            for a, b in (
                (0, 0),
                (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3)),
                (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3)),
            ):
                q = big(g, D, lat, sk, a, b)
                if q is not None:
                    X.append(q)
                    Y.append(k)
            q = big(g, D, lat, sk, -6 if D < 6 else 5, 0)
            X.append(q)
            Y.append(0)
        elif ctl[i] == 0 and pm[i] > 0.6 and v < 0.22:
            X.append(big(g, D, lat, sk))
            Y.append(0)
        elif ctl[i] == 0 and pm[i] < 0.4 and rng.random() < 0.22:
            X.append(big(g, D, lat, sk))
            Y.append(0)
        if s[13] == 0 and ctl[i] != 3 and pm[i] > 0.75 and v > 0.28:
            cand.append((i, big(g, D, lat, sk)))
Y = np.array([y for x, y in zip(X, Y) if x is not None])
X = np.array([x for x in X if x is not None])
print(np.bincount(Y), len(cand), round(time.time() - t0), "s", flush=True)
idx = np.array([i for i, x in cand if x is not None])
C = np.array([x for i, x in cand if x is not None])
P = np.zeros((len(idx), 3))
for sd in range(3):
    m = fit(X, Y, sd)
    P += m(C) / 3
    print(round(time.time() - t0), "s", flush=True)
np.savez(".cache/orto/ver.npz", idx=idx, P=P)
u = ctl[idx] == 0
print("del mapa confirmadas", ((P.argmax(1) == ctl[idx]) & ~u).sum(), "de", (~u).sum())
q = P[:, 1:].max(1)
for t in (0.5, 0.8, 0.9, 0.97):
    print(
        t, "nuevas STOP", (u & (P[:, 1] > t)).sum(), "ceda", (u & (P[:, 2] > t)).sum()
    )
