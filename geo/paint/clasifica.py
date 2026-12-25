"""Clasificador de recortes orientados: paso de cebra o no. Aprende de los pasos del mapa que el detector confirma."""

import sys

sys.path.insert(0, "geo/paint")
from zebra import *
import pickle, random, time

HOG = cv2.HOGDescriptor((48, 48), (16, 16), (8, 8), (8, 8), 9)


def patch(x, z, yaw, H=4.8):
    im, s, q, ok = strip(x, z, yaw, -H, H, H)
    g = cv2.resize(lum(im), (48, 48), interpolation=cv2.INTER_AREA)
    return g


def feats(g):
    lo, hi = np.percentile(g, (5, 97))
    n = np.clip((g - lo) / max(hi - lo, 25), 0, 1)
    h = HOG.compute((n * 255).astype(np.uint8)).ravel()
    f = (
        np.abs(np.fft.rfft(n - n.mean(0), axis=0))[:14].mean(1) / 24
    )  # periodo a lo ancho de la calle
    return np.concatenate([h, f, [hi - lo, lo, hi]]).astype(np.float32)


if __name__ == "__main__":
    from sklearn.linear_model import LogisticRegression
    from sklearn.preprocessing import StandardScaler
    from sklearn.pipeline import make_pipeline
    from sklearn.model_selection import cross_val_predict

    random.seed(2)
    t0 = time.time()
    C = [
        r
        for r in json.load(open(".cache/orto/ctl.json"))
        if r["kind"] == "crossing" and not r["st"]
    ]
    have = lambda x, z: tile(*[int(v // 256) for v in pixel(x, z)]) is not None
    random.shuffle(C)
    from scipy.spatial import cKDTree

    K = cKDTree([[c["x"], c["z"]] for c in C])
    X = []
    Y = []
    M = []
    for r in C:
        if len(X) > 2200:
            break
        if not have(r["x"], r["z"]):
            continue
        im, s, q, ok = strip(r["x"], r["z"], r["yaw"], -9, 9)
        F = [f for f in find(lum(im), s, q, r["w"] / 2, 0.55) if abs(f["mid"]) < 3.5]
        if not F:
            continue
        f = min(F, key=lambda f: abs(f["mid"]))
        qm = (f["q0"] + f["q1"]) / 2
        c, sn = math.cos(r["yaw"]), math.sin(r["yaw"])
        x, z = r["x"] + f["mid"] * c - qm * sn, r["z"] + f["mid"] * sn + qm * c
        for d in (0, random.uniform(-0.8, 0.8)):
            X.append(
                feats(
                    patch(x + d * c, z + d * sn, r["yaw"] + random.uniform(-0.12, 0.12))
                )
            )
            Y.append(1)
            M.append((x, z, r["yaw"]))
    # Negativos: detecciones débiles y lugares al azar lejos de todo paso del mapa.
    N = [
        z
        for k in range(4)
        for z in pickle.load(open(f".cache/orto/z{k}.pkl", "rb"))
        if K.query([z["x"], z["z"]])[0] > 14
    ]
    random.shuffle(N)
    E = np.loadtxt(".cache/orto/edges.csv", delimiter=",")
    E = E[E[:, 8] >= 2]
    np.random.default_rng(3).shuffle(E)
    for z in N[:700]:
        X.append(feats(patch(z["x"], z["z"], z["yaw"])))
        Y.append(0)
        M.append((z["x"], z["z"], z["yaw"]))
    n = 0
    for e in E:
        if n > 3000:
            break
        x, z = e[1] + e[4] / 2 * math.cos(e[3]), e[2] + e[4] / 2 * math.sin(e[3])
        if not have(x, z) or K.query([x, z])[0] < 14:
            continue
        X.append(feats(patch(x, z, e[3])))
        Y.append(0)
        M.append((x, z, e[3]))
        n += 1
    X = np.array(X)
    Y = np.array(Y)
    print("muestras", Y.sum(), (1 - Y).sum(), round(time.time() - t0), "s")
    clf = make_pipeline(StandardScaler(), LogisticRegression(C=0.002, max_iter=400))
    P = cross_val_predict(clf, X, Y, cv=4, method="predict_proba")[:, 1]
    for t in (0.5, 0.8, 0.9, 0.97):
        print(
            t,
            "recupera",
            round((P[Y == 1] > t).mean(), 3),
            "falsos",
            int((P[Y == 0] > t).sum()),
        )
    bad = [i for i in np.argsort(-P) if Y[i] == 0][:24]
    rows = [
        dict(n=0, x=M[i][0], z=M[i][1], yaw=M[i][2], w=6, label="%.2f" % P[i])
        for i in bad
    ]
    sheet(rows, ".cache/orto/h4.png", 6, 11, 8)
    # Los "negativos" con nota alta son pasos sin mapear: fuera del entrenamiento.
    keep = ~((Y == 0) & (P > 0.9))
    clf.fit(X[keep], Y[keep])
    pickle.dump(clf, open(".cache/orto/clf.pkl", "wb"))
