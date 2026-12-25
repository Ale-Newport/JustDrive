"""Pasos de cebra en todas las calles. Uso: barrido.py parte partes [solo]"""

import sys

sys.path.insert(0, "geo/paint")
from zebra import *
from clasifica import patch, feats
import time, pickle

clf = pickle.load(open(".cache/orto/clf.pkl", "rb"))
w_ = clf[1].coef_[0] / clf[0].scale_
b_ = clf[1].intercept_[0] - (clf[0].mean_ * w_).sum()
k, n = int(sys.argv[1]), int(sys.argv[2])
t0 = time.time()
E = np.loadtxt(".cache/orto/edges.csv", delimiter=",")
E = E[(E[:, 8] >= 2) & (E[:, 8] != 9) & (E[:, 8] != 10)]
px, py = pixel(E[:, 1], E[:, 2])
E = E[np.lexsort((py // 256 // 2, px // 256 // 4))]
E = E[len(E) * k // n : len(E) * (k + 1) // n]
Z = []
miss = 0
for e in E:
    i, x, z, yaw, l, w = e[:6]
    if tile(int(pixel(x, z)[0] // 256), int(pixel(x, z)[1] // 256)) is None:
        miss += 1
        continue
    for a in (0, -0.42, 0.42):
        # Recorte girado alrededor del centro del tramo; largo suficiente para cubrirlo.
        c, s = math.cos(yaw), math.sin(yaw)
        m = l / 2
        cx, cz = x + m * c, z + m * s
        h = m * math.cos(a) + 3 + (3 if a else 0)
        if a and l > 60:
            continue
        im, ss, q, ok = strip(
            cx, cz, yaw + a, -h, h, 8 if not a else 6 + m * abs(math.sin(a))
        )
        if im.shape[1] < 25:
            continue
        if not a and paint(lum(im), w / 2, q) < 1.3:
            break
        for f in find(lum(im), ss, q, 99 if a else w / 2, 0.3):
            qm = (f["q0"] + f["q1"]) / 2
            X = cx + f["mid"] * math.cos(yaw + a) - qm * math.sin(yaw + a)
            Y = cz + f["mid"] * math.sin(yaw + a) + qm * math.cos(yaw + a)
            u = (X - x) * c + (Y - z) * s
            v = -(X - x) * s + (Y - z) * c
            if not -3 < u < l + 3 or abs(v) > w / 2 + 1:
                continue
            p = 1 / (
                1
                + math.exp(
                    -max(-30, min(30, float(feats(patch(X, Y, yaw + a)) @ w_ + b_)))
                )
            )
            if p < 0.15:
                continue
            Z.append(
                dict(
                    p=p,
                    edge=int(i),
                    a=a,
                    x=X,
                    z=Y,
                    yaw=yaw + a,
                    u=u,
                    v=v,
                    l=l,
                    w=w,
                    score=p * f["rel"] * min(f["area"], 25) ** 0.5,
                    **f,
                )
            )
pickle.dump(Z, open(f".cache/orto/zz{k}_{n}.pkl", "wb"))
print(k, len(E), "sin foto", miss, "hallados", len(Z), round(time.time() - t0), "s")
