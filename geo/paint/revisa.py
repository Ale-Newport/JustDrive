"""Hojas de las señales nuevas aceptadas, de menos a más seguras, para revisarlas a ojo."""

import sys

sys.path.insert(0, "geo/paint")
ARG = sys.argv[:]
sys.argv = ["x", "0", "0"]
from nuevas import *
import json

red = np.load(".cache/orto/red.npz")
rp = {int(i): p for i, p in zip(red["I"], red["P"])}
fin = np.load(".cache/orto/fin.npz")["fin"]
O = json.load(open("geo/paint/ojo.json"))
c = []
for i in new:
    q = rp.get(int(idx[i]))
    if q is None:
        continue
    o = O.get("%d,%d" % (R[i, 0], R[i, 1]))
    s = float(q[1:].max())
    t = 1 + int(q[2] > q[1])
    both = (s + fin[i]) / 2
    if o == 0:
        continue
    if o or (s > 0.8 and fin[i] > 0.45):
        c.append((1.0 if o else both, i, o or t))
c.sort(key=lambda t: t[0])
if __name__ == "__main__":
    print(
        "aceptadas",
        len(c),
        "STOP",
        sum(t[2] == 1 for t in c),
        "ceda",
        sum(t[2] == 2 for t in c),
        np.percentile([t[0] for t in c], [5, 20, 50]).round(2),
    )
    json.dump(
        [[int(idx[i]), int(R[i, 0]), int(R[i, 1]), t, round(s, 3)] for s, i, t in c],
        open(".cache/orto/acepta.json", "w"),
    )
    for g in range(int(ARG[1]), int(ARG[1]) + int(ARG[2])):
        rows = []
        for n, (s, i, t) in list(enumerate(c))[g * 180 : g * 180 + 180]:
            r = R[i]
            b2 = d[i] + 2.2
            x = r[2] - b2 * math.cos(r[4]) - r[19] * math.sin(r[4])
            z = r[3] - b2 * math.sin(r[4]) + r[19] * math.cos(r[4])
            rows.append(
                dict(n=0, x=x, z=z, yaw=r[4], w=3, label="%d %s" % (n, "SY"[t - 1]))
            )
        sheet(rows, f".cache/orto/r{g}.png", 15, 5, 4, 0.085, False)
