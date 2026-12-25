import sys

sys.path.insert(0, "geo/paint")
from lector import *
import json

S = np.concatenate([np.load(f) for f in sorted(glob.glob(".cache/orto/s*_3.npy"))])
key = {(int(r[0]), int(r[1])): i for i, r in enumerate(S)}
O = json.load(open("geo/paint/ojo.json"))
rng = np.random.default_rng(7)
pm = S[:, 16:18].max(1)
kd = 1 + (S[:, 17] > S[:, 16])
ctl = S[:, 10].astype(int)


def big(G, d, lat, k=0, ds=0):
    c = int(round((-(d + 3.1) + ds + 20) / DS))
    r = int(round((lat + 4.4) / DQ))
    P = np.pad(G, ((40, 40), (64, 64)), mode="edge")
    y = r - 32 + 40
    x = c - 56 + 64
    y = max(0, min(y, P.shape[0] - 64))
    x = max(0, min(x, P.shape[1] - 112))
    g = P[y : y + 64, x : x + 112].astype(np.float32)
    if k:
        g = cv2.warpAffine(
            g,
            np.float32([[1, k, -k * 32], [0, 1, 0]]),
            (112, 64),
            flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
            borderMode=cv2.BORDER_REPLICATE,
        )
    lo, hi = np.percentile(g, (5, 99))
    return (np.clip((g - lo) / max(hi - lo, 28), 0, 1) * 255).astype(np.uint8)


X = []
Y = []
W = []
C = []
I = []
for f in sorted(glob.glob(".cache/orto/d*_40.npz")):
    d = np.load(f)
    for r, g, l in zip(d["R"], d["G"], d["L"]):
        i = key.get((int(r[0]), int(r[1])))
        if i is None:
            continue
        s = S[i]
        k = kd[i]
        D, sk, lat, v = float(s[22]), float(s[23]), float(s[19]), s[21]
        eye = O.get("%d,%d" % (r[0], r[1]))
        if eye is not None:
            X.append(big(g, D, lat, sk))
            Y.append(eye)
            W.append(4)
        elif ctl[i] in (1, 2) and k == ctl[i] and pm[i] > 0.7 and v > 0.35:
            X.append(big(g, D, lat, sk))
            Y.append(k)
            W.append(1)
            X.append(big(g, D, lat, sk, rng.choice([-5.5, 4.5])))
            Y.append(0)
            W.append(0.6)
        elif ctl[i] == 0 and pm[i] > 0.6 and v < 0.22:
            X.append(big(g, D, lat, sk))
            Y.append(0)
            W.append(1)
        elif ctl[i] == 0 and pm[i] < 0.4 and rng.random() < 0.25:
            X.append(big(g, D, lat, sk))
            Y.append(0)
            W.append(1)
        if pm[i] > 0.5 and v > 0.25 and ctl[i] != 3 and s[13] == 0:
            C.append(big(g, D, lat, sk))
            I.append(i)
np.savez(
    ".cache/orto/rec.npz",
    X=np.array(X),
    Y=np.array(Y),
    W=np.array(W),
    C=np.array(C),
    I=np.array(I),
)
print(np.bincount(Y), len(C))
