"""Ancho, raya central y rayas de borde por vía, a partir de los tramos medidos."""

import sys, glob, pickle

sys.path.insert(0, "geo/paint")
import numpy as np, collections, warnings

warnings.simplefilter("ignore")
E = {int(e[0]): e for e in np.loadtxt(".cache/orto/edges.csv", delimiter=",")}
import json, gzip

edges = np.frombuffer(
    gzip.decompress(open("public/world/edges.bin", "rb").read()), "<u4"
).reshape(-1, 3)
roads = json.loads(gzip.decompress(open("public/world/network.bin", "rb").read()))[
    "roads"
]
W = collections.defaultdict(list)
DQ = 0.1
for f in glob.glob(".cache/orto/w*_200.pkl"):
    for r in pickle.load(open(f, "rb")):
        W[int(edges[r[0] - 1, 2])].append(r)
q = np.arange(-9, 9.05, DQ)


def lines(rs, l, r):
    """Rayas longitudinales: media de pintura por fila, ponderada por largo, centrada en el eje medido."""
    n = min(len(x[3]) for x in rs)
    w = np.array([len(x[1]) for x in rs], float)
    return sum(x[3][:n].astype(float) / 255 * k for x, k in zip(rs, w)) / w.sum()


out = {}
for way, rs in W.items():
    lim = np.concatenate([x[1] for x in rs]) / 10.0
    why = np.concatenate([x[2] for x in rs])
    a = np.where(why[:, 0] == 0, lim[:, 0], np.nan)
    b = np.where(why[:, 1] == 0, lim[:, 1], np.nan)
    both = np.isfinite(a) & np.isfinite(b)
    out[way] = dict(
        n=len(lim),
        both=int(both.sum()),
        width=float(np.median((b - a)[both])) if both.sum() > 3 else None,
        iqr=(
            float(np.subtract(*np.percentile((b - a)[both], [75, 25])))
            if both.sum() > 3
            else None
        ),
        l=float(np.nanmedian(a)) if np.isfinite(a).sum() > 3 else None,
        r=float(np.nanmedian(b)) if np.isfinite(b).sum() > 3 else None,
        P=lines(rs, 0, 0),
    )
if __name__ == "__main__":
    print(
        "vías", len(out), "con ancho", sum(o["width"] is not None for o in out.values())
    )
    T = [
        (roads[w][6] / 10, o["width"], roads[w][3], roads[w][4])
        for w, o in out.items()
        if roads[w][6] and o["width"]
    ]
    T = np.array(T)
    print("etiqueta OSM vs medido", np.round(T[:30], 1).tolist())
    for t in (2, 3, 4, 5, 6, 7, 8, 9 + 2, 12):
        for one in (0, 1):
            v = [
                (o["width"], (roads[w][5] or (1 if one else 2)))
                for w, o in out.items()
                if o["width"] and roads[w][3] == t and bool(roads[w][4]) == bool(one)
            ]
            if len(v) > 5:
                print(
                    "tipo",
                    t,
                    "sentido único" if one else "doble",
                    len(v),
                    np.percentile([x[0] for x in v], [10, 25, 50, 75, 90]).round(1),
                )
