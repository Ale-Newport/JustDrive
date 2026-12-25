"""Lector de STOP y ceda en dos pasos: ventana deslizante con ejemplos difíciles y decisión por llegada."""

import sys, glob

sys.path.insert(0, "geo/paint")
from simbolo import *


def load():
    D = [np.load(f) for f in sorted(glob.glob(".cache/orto/d*_40.npz"))]
    return [np.concatenate([d[k] for d in D]) for k in "RGL"]


def windows(r, d, G):
    F = []
    P = []
    for o in OFF:
        for c in centres(r[7] / 2, r[8]):
            for l in LAT:
                f = feat(G, d, o, c + l)
                if f is not None:
                    F.append(f)
                    P.append((o, c + l))
    return np.array(F), P


class Soft:
    """Dos capas; se guarda como matrices para leer deprisa."""

    def __init__(s, m, sc):
        s.m = sc.mean_
        s.s = sc.scale_
        s.W = m.coefs_
        s.b = m.intercepts_

    def __call__(s, X):
        h = (X - s.m) / s.s
        for W, b in zip(s.W[:-1], s.b[:-1]):
            h = np.maximum(h @ W + b, 0)
        z = h @ s.W[-1] + s.b[-1]
        z -= z.max(1, keepdims=True)
        e = np.exp(z)
        return e / e.sum(1, keepdims=True)


def fit(X, Y, seed=0):
    from sklearn.neural_network import MLPClassifier
    from sklearn.preprocessing import StandardScaler

    sc = StandardScaler().fit(X)
    m = MLPClassifier(
        (48,),
        alpha=2.0,
        max_iter=22,
        early_stopping=True,
        random_state=seed,
        batch_size=256,
    ).fit(sc.transform(X), Y)
    return Soft(m, sc)


if __name__ == "__main__":
    t0 = time.time()
    R, G, L = load()
    print(R.shape, round(time.time() - t0), "s")
    rng = np.random.default_rng(0)
    lab = R[:, 10].astype(int)
    lab[lab == 3] = 0
    near = R[:, 11] <= 9
    pos = np.nonzero((lab > 0) & near & (L[:, 0] > 0.45))[0]
    neg = np.nonzero((lab == 0) & (R[:, 9] <= 5))[0]
    rng.shuffle(pos)
    rng.shuffle(neg)
    neg = neg[:2200]
    old = pickle.load(open(".cache/orto/sim.pkl", "rb"))
    prob = old.predict_proba
    half = set(pos[::2]) | set(neg[::2])

    def make(sel, prob, hard):
        X = []
        Y = []
        for i in sel:
            F, P = windows(R[i], L[i, 1], G[i])
            if not len(F):
                continue
            p = prob(F)
            k = lab[i]
            if k:
                b = int(p[:, k].argmax())
                if p[b, k] < 0.4:
                    continue
                for _ in range(3):
                    f = feat(
                        G[i],
                        L[i, 1],
                        P[b][0] + rng.uniform(-0.2, 0.2),
                        P[b][1] + rng.uniform(-0.2, 0.2),
                    )
                    if f is not None:
                        X.append(f)
                        Y.append(k)
                far = [
                    j
                    for j, (o, l) in enumerate(P)
                    if abs(o - P[b][0]) > 1.4 or abs(l - P[b][1]) > 1.3
                ]
                if far:
                    j = max(far, key=lambda j: p[j, 1:].max())
                    X.append(F[j])
                    Y.append(0)
            else:
                # Los más parecidos a un símbolo, salvo los que lo son casi seguro (faltan en el mapa).
                s = p[:, 1:].max(1)
                o = np.argsort(-s)
                q = [j for j in o if s[j] < 0.985][:4]
                X += [F[j] for j in q] + [F[j] for j in rng.choice(len(F), 2)]
                Y += [0] * (len(q) + 2)
        return np.array(X), np.array(Y)

    def train(sel, prob):
        for it in range(3):
            X, Y = make(sel, prob, it)
            prob = fit(X, Y, it)
            pickle.dump(
                (prob.m, prob.s, prob.W, prob.b),
                open(f".cache/orto/lector{it}.pkl", "wb"),
            )
            print(
                " vuelta", it, np.bincount(Y), round(time.time() - t0), "s", flush=True
            )
        return prob

    A = sorted(half)
    B = sorted((set(pos) | set(neg)) - half)
    M = train(A, prob)
    C = np.zeros((3, 3), int)
    for i in B:
        F, P = windows(R[i], L[i, 1], G[i])
        if not len(F):
            continue
        p = M(F).max(0)
        g = 0 if max(p[1:]) < 0.9 else 1 + int(p[2] > p[1])
        C[lab[i], g] += 1
    print(C)
    pickle.dump((M.m, M.s, M.W, M.b), open(".cache/orto/lectorA.pkl", "wb"))
