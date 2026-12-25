import sys

sys.path.insert(0, "geo/paint")
from hoja import *
from calles import *


def peak(P, Q, a, b):
    s = np.nonzero((Q >= a) & (Q <= b))[0]
    if len(s) < 3:
        return 0, 0
    T = np.convolve(P, np.ones(3) / 3, "same")
    j = s[T[s].argmax()]
    if j < 11 or j > len(P) - 12:
        return 0, 0
    return float(
        T[j] - max(np.median(P[j - 9 : j - 3]), np.median(P[j + 4 : j + 10]))
    ), float(Q[j])


def marks(w):
    o = out[w]
    if not o["width"] or o["both"] < 12:
        return None
    C = []
    K = []
    A = []
    B = []
    for r in W[w]:
        P = r[3].astype(float) / 255
        Q = -9 + np.arange(len(P)) * 0.1
        y = r[2]
        lim = r[1] / 10
        n = len(lim)
        if n < 5 or (y == 1).mean() > 0.5:
            continue
        l = np.median(lim[y[:, 0] == 0, 0]) if (y[:, 0] == 0).sum() > 2 else o["l"]
        rr = np.median(lim[y[:, 1] == 0, 1]) if (y[:, 1] == 0).sum() > 2 else o["r"]
        if rr - l < 3.6 or rr - l > 16:
            l, rr = o["l"], o["r"]
        m = (l + rr) / 2
        c = peak(P, Q, max(m - 0.9, -1.7), min(m + 0.9, 1.7))
        C.append(c)
        K.append(n)
        A.append(peak(P, Q, l - 0.9, l + 0.7)[0])
        B.append(peak(P, Q, rr - 0.7, rr + 0.9)[0])
    if not K or sum(K) < 15:
        return None
    K = np.array(K, float)
    C = np.array(C)
    avg = lambda v: float((np.array(v) * K).sum() / K.sum())
    mq = avg(C[:, 1])
    return (
        avg(C[:, 0]),
        mq,
        avg(A),
        avg(B),
        float(np.sqrt(avg((C[:, 1] - mq) ** 2))),
        float(K.sum()),
    )


if __name__ == "__main__":
    M = {w: marks(w) for w in out}
    M = {w: m for w, m in M.items() if m}
    for t in (2, 3, 4, 5, 6, 7):
        v = np.array(
            [m[0] for w, m in M.items() if roads[w][3] == t and not roads[w][4]]
        )
        e = np.array([max(m[2:4]) for w, m in M.items() if roads[w][3] == t])
        if len(v) > 5:
            print(
                "tipo",
                t,
                len(v),
                "centro",
                np.histogram(v, [-1, 0.03, 0.06, 0.1, 0.15, 0.2, 0.3, 0.5, 2])[0],
                "borde",
                np.histogram(e, [-1, 0.05, 0.1, 0.15, 0.2, 0.3, 0.5, 2])[0],
            )
    import random

    random.seed(int(sys.argv[1]))
    lo, hi = float(sys.argv[2]), float(sys.argv[3])
    L = [
        w
        for w, m in M.items()
        if not roads[w][4] and lo < m[0] < hi and roads[w][3] < 7
    ]
    random.shuffle(L)
    ims = []
    for w in L[:48]:
        r = max(W[w], key=lambda r: len(r[1]))
        e = E[r[0]]
        m = min(e[4] / 2, 60)
        im, ok = crop(
            e[1] + m * math.cos(e[3]), e[2] + m * math.sin(e[3]), e[3], 16, 6, 0.1
        )
        cv2.putText(
            im,
            "t%d c%.2f q%.1f b%.2f %.2f s%.1f n%d w%.1f"
            % (roads[w][3], *M[w], out[w]["width"]),
            (3, 12),
            0,
            0.42,
            (0, 255, 255),
            1,
        )
        ims.append(im)
    while len(ims) % 6:
        ims.append(np.zeros_like(ims[0]))
    cv2.imwrite(
        ".cache/orto/rayas.png",
        np.vstack([np.hstack(ims[i : i + 6]) for i in range(0, len(ims), 6)]),
    )
