"""Línea de detención de un sentido: distancia al nudo, extremos y si es continua o discontinua."""

import sys

sys.path.insert(0, "geo/paint")
from zebra import *


def bar(x, z, yaw, half, one, lo=1.0, hi=11.0, skews=(0, -0.18, 0.18, -0.36, 0.36)):
    """El sentido de marcha es yaw y termina en (x,z). Devuelve la mejor raya transversal del carril."""
    im, s, q, ok = strip(x, z, yaw, -hi - 2, -lo + 2.5, half + 1.5)
    L = lum(im).astype(np.float32)
    best = None
    q0, q1 = (-half + 0.3, half - 0.3) if one else (0.25, half - 0.25)
    if q1 - q0 < 1.6:
        q1 = q0 + 1.6
    H = L - np.maximum(
        np.roll(L, 8, 1), np.roll(L, -8, 1)
    )  # más clara que 0,8 m delante y detrás
    W = (H > 16).astype(np.float32)
    cols = np.arange(L.shape[1])
    inside = (q > q0) & (q < q1)
    for k in skews:
        M = np.float32([[1, k, -k * len(q) / 2], [0, 1, 0]])
        T = cv2.warpAffine(
            W,
            M,
            (W.shape[1], W.shape[0]),
            flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
        )
        g = box(T[inside], 1, 3).mean(0)
        g[:9] = 0
        g[-9:] = 0
        g[(s > -lo) | (s < -hi)] = 0
        j = int(g.argmax())
        if best is None or g[j] > best["fill"] + 0.05 * bool(k):
            line = box(T, 1, 3)[:, j] > 0.45
            run = np.nonzero(line & (q > q0 - 1) & (q < q1 + 1))[0]
            if len(run) < 8:
                continue
            row = box(T, 1, 3)[:, j][inside]
            n = len(row)
            r = row - row.mean()
            f = np.abs(np.fft.rfft(r, 64))[3:12]
            on = (row > 0.4).astype(int)
            gaps = ((on[1:] == 0) & (on[:-1] == 1)).sum()
            best = dict(
                d=-float(s[j]),
                fill=float(g[j]),
                skew=float(k),
                a=float(q[run[0]]),
                b=float(q[run[-1]]),
                gaps=int(gaps),
            )
    return best


if __name__ == "__main__":
    import random

    kind = sys.argv[1]
    C = json.load(open(".cache/orto/ctl.json"))
    random.seed(int(sys.argv[2]))
    random.shuffle(C)
    rows = []
    n = 0
    hit = 0
    E = {int(e[0]): e for e in np.loadtxt(".cache/orto/edges.csv", delimiter=",")}
    for r in C:
        if r["kind"] != kind or r["st"]:
            continue
        if tile(*[int(v // 256) for v in pixel(r["x"], r["z"])]) is None:
            continue
        e = E.get(abs(r["edge"]))
        if e is None:
            continue
        # Sentido de llegada al nudo por su calle.
        sg = 1 if int(e[12]) == r["n"] else -1
        if r["one"] and sg < 0:
            continue
        yaw = e[3] + (0 if sg > 0 else math.pi)
        if e[4] < 9:
            continue
        b = bar(r["x"], r["z"], yaw, r["w"] / 2, r["one"])
        n += 1
        good = b and b["fill"] > 0.5
        hit += bool(good)
        rows.append(
            dict(
                n=0,
                x=r["x"] - 5 * math.cos(yaw),
                z=r["z"] - 5 * math.sin(yaw),
                yaw=yaw,
                w=r["w"],
                label=(
                    (
                        "%.1f f%.2f k%.1f g%d [%.1f %.1f]"
                        % (b["d"], b["fill"], b["skew"], b["gaps"], b["a"], b["b"])
                    )
                    if b
                    else "nada"
                ),
            )
        )
        if n >= 400:
            break
    print(kind, n, "con línea", hit)
    sheet(rows[:20], f".cache/orto/b-{kind}.png", 5, 11, 7)
