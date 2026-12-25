"""Une las detecciones repetidas y las empareja con los pasos del mapa."""

import sys, glob, pickle

sys.path.insert(0, "geo/paint")
from hoja import *
from scipy.spatial import cKDTree


def merge(pat):
    Z = [z for f in sorted(glob.glob(pat)) for z in pickle.load(open(f, "rb"))]
    # Las giradas solo ganan si son claramente mejores.
    for z in Z:
        z["score"] *= 0.85 if z["a"] else 1
    Z.sort(key=lambda z: -z["score"])
    P = np.array([[z["x"], z["z"]] for z in Z])
    T = cKDTree(P)
    dead = np.zeros(len(Z), bool)
    out = []
    for i, z in enumerate(Z):
        if dead[i]:
            continue
        for j in T.query_ball_point(P[i], 4.2):
            if j > i:
                dead[j] = True
        out.append(z)
    return out


if __name__ == "__main__":
    D = merge(sys.argv[1])
    C = [r for r in json.load(open(".cache/orto/ctl.json")) if r["kind"] == "crossing"]
    T = cKDTree([[z["x"], z["z"]] for z in D])
    K = cKDTree([[c["x"], c["z"]] for c in C])
    d, _ = K.query([[z["x"], z["z"]] for z in D])
    new = [z for z, a in zip(D, d) if a > 7]
    print("distintos", len(D), "emparejados", len(D) - len(new), "nuevos", len(new))
    import random

    random.seed(int(sys.argv[2]))
    random.shuffle(new)
    for n, z in enumerate(new):
        z["n"] = z["edge"]
        z["label"] = "%d %.1f a%.1f A%.0f" % (z["edge"], z["rel"], z["a"], z["area"])
    sheet(new[:24], ".cache/orto/h3.png", 6, 11, 8)
