"""Lee el símbolo pintado antes de la línea: 0 nada, 1 STOP, 2 triángulo de ceda."""

import sys

sys.path.insert(0, "geo/paint")
from linea import *
import pickle, time

SH = cv2.HOGDescriptor((48, 40), (16, 16), (8, 8), (8, 8), 9)
OFF = np.arange(1.6, 6.7, 0.5)
LAT = (-0.8, -0.4, 0, 0.4, 0.8)


def lane(x, z, yaw, H=4.4):
    """Franja del carril para recortar varios sitios de una vez: 10 cm por píxel."""
    im, s, q, ok = strip(x, z, yaw, -20, 6, H)
    return lum(im)


def feat(G, d, off, lat):
    # G empieza en s=-20; centro del recorte en s=-(d+off), q=lat
    c = int(round((-(d + off) + 20) / DS))
    r = int(round((lat + 4.4) / DQ))
    y0, x0 = r - 20, c - 24
    if x0 < 0 or y0 < 0 or x0 + 48 > G.shape[1] or y0 + 40 > G.shape[0]:
        return None
    g = G[y0 : y0 + 40, x0 : x0 + 48].astype(np.float32)
    lo, hi = np.percentile(g, (10, 98))
    n = np.clip((g - lo) / max(hi - lo, 28), 0, 1)
    return np.concatenate(
        [
            SH.compute((n * 255).astype(np.uint8)).ravel(),
            cv2.resize(n, (12, 10), interpolation=cv2.INTER_AREA).ravel(),
            [(hi - lo) / 60],
        ]
    ).astype(np.float32)


def centres(half, one):
    return (
        ([0.0] if half < 2.4 else [-half / 2, 0.0, half / 2])
        if one
        else [max(half, 2.6) / 2]
    )


if __name__ == "__main__":
    from sklearn.linear_model import LogisticRegression
    from sklearn.preprocessing import StandardScaler
    from sklearn.pipeline import make_pipeline

    t0 = time.time()
    A = np.loadtxt(".cache/orto/llegadas.csv", delimiter=",")
    np.random.default_rng(1).shuffle(A)
    have = (
        lambda r: tile(*[int(v // 256) for v in pixel(r[2], r[3])]) is not None
        and tile(
            *[
                int(v // 256)
                for v in pixel(r[2] - 12 * math.cos(r[4]), r[3] - 12 * math.sin(r[4]))
            ]
        )
        is not None
    )
    S = {0: [], 1: [], 2: []}
    for r in A:
        c = int(r[10])
        c = 0 if c == 3 else c
        if len(S[c]) >= (900 if c else 700) or (c and r[11] > 9) or not have(r):
            continue
        b = line(r[2], r[3], r[4], r[7] / 2, r[8])
        if c and b["v"] < 0.45:
            continue
        S[c].append((r, b["d"], lane(r[2], r[3], r[4])))
    print({k: len(v) for k, v in S.items()}, round(time.time() - t0), "s")
    # Dos vueltas: la segunda coloca cada ejemplo donde mejor puntúa la primera.
    rng = np.random.default_rng(5)
    clf = None
    fold = {k: [i % 4 for i in range(len(v))] for k, v in S.items()}

    def build(sel, clf):
        X = []
        Y = []
        for k, v in S.items():
            for i, (r, d, G) in enumerate(v):
                if fold[k][i] not in sel:
                    continue
                C = centres(r[7] / 2, r[8])
                if k == 0:
                    for _ in range(6):
                        f = feat(
                            G,
                            d,
                            rng.uniform(1.6, 6.6),
                            rng.choice(C) + rng.uniform(-0.8, 0.8),
                        )
                        if f is not None:
                            X.append(f)
                            Y.append(0)
                    continue
                cand = [
                    (o, c + l)
                    for o in (OFF if clf is not None else (2.9,))
                    for c in C
                    for l in (LAT if clf is not None else (0,))
                ]
                F = [(p, feat(G, d, *p)) for p in cand]
                F = [f for f in F if f[1] is not None]
                if not F:
                    continue
                if clf is not None:
                    P = clf.predict_proba(np.array([f[1] for f in F]))[:, k]
                    b = int(P.argmax())
                    if P[b] < 0.3:
                        continue
                    p = F[b][0]
                else:
                    p = F[len(F) // 2][0]
                for _ in range(3):
                    f = feat(
                        G,
                        d,
                        p[0] + rng.uniform(-0.2, 0.2),
                        p[1] + rng.uniform(-0.2, 0.2),
                    )
                    if f is not None:
                        X.append(f)
                        Y.append(k)
                # Lejos del símbolo no hay símbolo.
                f = feat(G, d, p[0] + rng.choice([-2.6, 2.8]), p[1])
                if f is not None and clf is not None:
                    X.append(f)
                    Y.append(0)
        return np.array(X), np.array(Y)

    def train(sel):
        clf = None
        for _ in range(3):
            X, Y = build(sel, clf)
            clf = make_pipeline(
                StandardScaler(), LogisticRegression(C=0.004, max_iter=300)
            ).fit(X, Y)
        return clf

    def read(clf, r, d, G):
        F = [
            f
            for f in (
                feat(G, d, o, c + l)
                for o in OFF
                for c in centres(r[7] / 2, r[8])
                for l in LAT
            )
            if f is not None
        ]
        return clf.predict_proba(np.array(F)).max(0)

    M = np.zeros((3, 3), int)
    clf = train({0, 1, 2})
    for k, v in S.items():
        for i, (r, d, G) in enumerate(v):
            if fold[k][i] != 3:
                continue
            p = read(clf, r, d, G)
            g = 0 if max(p[1], p[2]) < 0.8 else (1 if p[1] > p[2] else 2)
            M[k, g] += 1
    print(
        "filas=mapa, columnas=foto (nada, STOP, ceda)\n",
        M,
        round(time.time() - t0),
        "s",
    )
    pickle.dump(train({0, 1, 2, 3}), open(".cache/orto/sim.pkl", "wb"))
    print(round(time.time() - t0), "s")
