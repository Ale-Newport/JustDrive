"""Raya central continua o discontinua: huecos regulares a lo largo de la raya. Uso: trazos.py parte partes"""

import sys

sys.path.insert(0, "geo/paint")
ARG = [int(a) for a in sys.argv[1:3]]
sys.argv = ["x", "0", "0", "1"]
from rayas import *
from zebra import strip, box
import json

k, n = ARG
res = {}


def runs(on):
    d = np.diff(np.r_[0, on.astype(int), 0])
    a = np.nonzero(d == 1)[0]
    b = np.nonzero(d == -1)[0]
    return a, b


L = [w for w in sorted(out) if not roads[w][4] and roads[w][3] not in (0, 1, 8, 9, 10)]
for w in L[k::n]:
    m = marks(w)
    if not m or m[0] < 0.1:
        continue
    gaps = 0
    metres = 0
    on_ = 0
    dash = []
    for r in sorted(W[w], key=lambda r: -len(r[1]))[:5]:
        e = E[r[0]]
        l = min(e[4], 90.0)
        if l < 12:
            continue
        im, s, q, ok = strip(e[1], e[2], e[3], 0, l, 3.0)
        if not ok:
            continue
        Lm = im.min(2).astype(np.float32)
        P = np.clip((Lm - box(Lm, 17, 1) - 6) / 16, 0, 1)
        row = np.nonzero(np.abs(q - m[1]) < 1.2)[0]
        c = box(P, 1, 3)[row].mean(1)
        y = row[c.argmax()]
        p = P[max(0, y - 2) : y + 3].max(0)
        p = np.convolve(p, np.ones(5) / 5, "same")
        ds = float(s[1] - s[0])
        on = p > 0.35
        dark = Lm[max(0, y - 6) : y + 7].mean(0) < 28
        a, b = runs(on)
        a = [(i, j) for i, j in zip(a, b) if (j - i) * ds > 0.7]
        for (i, j), (u, v) in zip(a, a[1:]):
            g = (u - j) * ds
            if 0.8 < g < 10.5 and dark[j:u].mean() < 0.4:
                gaps += 1
                dash.append((round((j - i) * ds, 1), round(g, 1)))
        lit = ~dark
        metres += lit.sum() * ds
        on_ += (on & lit).sum() * ds
    if metres > 25:
        res[w] = [
            round(m[0], 2),
            round(gaps / metres * 10, 2),
            round(on_ / metres, 2),
            round(metres),
            float(np.median([d[0] for d in dash])) if dash else 0,
            float(np.median([d[1] for d in dash])) if dash else 0,
        ]
json.dump(res, open(f".cache/orto/tz{k}.json", "w"))
