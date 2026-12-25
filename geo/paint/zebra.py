"""Mide pasos de cebra y líneas transversales en recortes orientados con la calle."""

import sys

sys.path.insert(0, "geo/paint")
from hoja import *
from scipy.ndimage import uniform_filter1d as mean, label

DS = 0.1
DQ = 0.1


def local(x, z):
    """Transformación lineal al píxel alrededor de un punto."""
    X, Y = pixel(np.array([x, x + 20, x]), np.array([z, z, z + 20]))
    return (
        X[0],
        Y[0],
        (X[1] - X[0]) / 20,
        (X[2] - X[0]) / 20,
        (Y[1] - Y[0]) / 20,
        (Y[2] - Y[0]) / 20,
    )


def strip(x, z, yaw, s0, s1, H=8.0):
    ns = int(round((s1 - s0) / DS))
    nq = int(round(2 * H / DQ))
    s = s0 + DS * (np.arange(ns) + 0.5)
    q = -H + DQ * (np.arange(nq) + 0.5)
    X, Y, a, b, c, d = local(x, z)
    C, S = math.cos(yaw), math.sin(yaw)
    # píxel = origen + (s,q)·M
    M = np.array(
        [
            [(a * C + b * S) * DS, (-a * S + b * C) * DQ, 0],
            [(c * C + d * S) * DS, (-c * S + d * C) * DQ, 0],
        ]
    )
    M[0, 2] = X + (a * C + b * S) * s[0] + (-a * S + b * C) * q[0] - 0.5
    M[1, 2] = Y + (c * C + d * S) * s[0] + (-c * S + d * C) * q[0] - 0.5
    P = M @ np.array([[0, ns, 0, ns], [0, 0, nq, nq], [1, 1, 1, 1]])
    im, ox, oy, ok = mosaic(
        P[0].min() - 1, P[1].min() - 1, P[0].max() + 2, P[1].max() + 2
    )
    M[0, 2] -= ox
    M[1, 2] -= oy
    return (
        cv2.warpAffine(im, M, (ns, nq), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP),
        s,
        q,
        ok,
    )


def lum(im):
    return im.min(axis=2)  # la pintura blanca es clara en los tres canales


cv2.setNumThreads(1)


def box(a, nq, ns):
    return cv2.boxFilter(a, -1, (ns, nq), borderType=cv2.BORDER_REPLICATE)


def response(L):
    """Amplitud coherente de franjas paralelas a la marcha, con periodo de 0,9 a 1,15 m."""
    L = L.astype(np.float32)
    q = np.arange(L.shape[0], dtype=np.float32) * DQ
    H = L - box(L, 11, 1)
    sd = np.sqrt(np.maximum(box(L * L, 21, 21) - box(L, 21, 21) ** 2, 0)) + 6
    best = None
    for T in (0.9, 1.0, 1.12):
        c = box(H * np.cos(2 * np.pi * q / T)[:, None], 21, 15)
        d = box(H * np.sin(2 * np.pi * q / T)[:, None], 21, 15)
        r = 2 * np.sqrt(c * c + d * d)
        best = r if best is None else np.maximum(best, r)
    return best, sd


def rhythm(L, s, q, f):
    """Correlación de las franjas con ellas mismas a un periodo y a medio: 1 en un paso, casi 0 en una sola raya."""
    a = (s > f["s0"] + 0.2) & (s < f["s1"] - 0.2)
    b = (q > f["q0"] - 0.7) & (q < f["q1"] + 0.7)
    if a.sum() < 6 or b.sum() < 22:
        return 0, 0, 0
    # Cada columna se alinea con el sesgo para no emborronar los bordes.
    h = L[np.ix_(b, a)].mean(1)
    h = h - np.convolve(np.pad(h, 5, "edge"), np.ones(11) / 11, "valid")
    v = (h * h).mean() + 1e-3
    best = (-1, 0)
    for t in (9, 10, 11, 12):
        if len(h) <= t + 8:
            continue
        k = (h[t:] * h[:-t]).mean() / v
        m = (h[t // 2 :] * h[: -(t // 2)]).mean() / v
        best = max(best, ((k - m) / 2, t))
    peaks = ((h[1:-1] > h[:-2]) & (h[1:-1] >= h[2:]) & (h[1:-1] > 0.45 * h.max())).sum()
    out = []
    for lo, hi in ((f["s0"] - 2.2, f["s0"] - 0.8), (f["s1"] + 0.8, f["s1"] + 2.2)):
        c = (s > lo) & (s < hi)
        if c.sum() < 8:
            continue
        g = L[np.ix_(b, c)].mean(1)
        g = g - np.convolve(np.pad(g, 5, "edge"), np.ones(11) / 11, "valid")
        out.append(float((g * h).mean() / v))
    return float(best[0]), int(peaks), max(out) if out else 0.0


def paint(L, half, q):
    b = np.abs(q) < half + 1.5
    M = L[b]
    return float(((M - box(M, 21, 21)) > 14).sum() * DS * DQ)


def find(L, s, q, half, strict=0.42):
    L = L.astype(np.float32)
    out = []
    r, sd = response(L)
    m = (r > 8) & (r > 0.55 * sd)
    m[np.abs(q) > half + 2.5] = False
    if m.sum() * DS * DQ < 3.2:
        return out
    lab, k, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4)
    for j in range(1, lab):
        x0, y0, w, h, n = st[j]
        area = n * DS * DQ
        if area < 3.2 or h * DQ < 1.8:
            continue
        R = k[y0 : y0 + h, x0 : x0 + w] == j
        has = R.any(1)
        first = R.argmax(1)[has]
        last = (w - 1 - R[:, ::-1].argmax(1))[has]
        lo, hi = s[x0 + int(np.median(first))], s[x0 + int(np.median(last))]
        if not 1.2 < hi - lo < 9:
            continue
        Y = q[y0 : y0 + h][has]
        mid = (first + last) / 2 * DS + s[x0]
        sk = np.polyfit(Y, mid, 1) if len(Y) > 8 else (0, (lo + hi) / 2)
        f = dict(
            s0=float(lo),
            s1=float(hi),
            q0=float(q[y0]),
            q1=float(q[y0 + h - 1]),
            skew=float(sk[0]),
            mid=float(np.polyval(sk, (q[y0] + q[y0 + h - 1]) / 2)),
            amp=float(r[y0 : y0 + h, x0 : x0 + w][R].mean()),
            area=float(area),
        )
        f["rel"], f["n"], f["out"] = rhythm(L, s, q, f)
        if f["rel"] > strict and f["n"] >= 3 and f["out"] < 0.55:
            out.append(f)
    return out


if __name__ == "__main__":
    import random

    C = json.load(open(".cache/orto/ctl.json"))
    random.seed(int(sys.argv[1]) if len(sys.argv) > 1 else 9)
    P = [r for r in C if r["kind"] == "crossing" and not r["st"]]
    random.shuffle(P)
    res = []
    rows = []
    for r in P:
        if tile(*[int(v // 256) for v in pixel(r["x"], r["z"])]) is None:
            continue
        im, s, q, ok = strip(r["x"], r["z"], r["yaw"], -12, 12)
        if not ok:
            continue
        F = [f for f in find(lum(im), s, q, r["w"] / 2) if f["s0"] < 4 and f["s1"] > -4]
        F.sort(key=lambda f: abs(f["mid"]))
        r["f"] = F[0] if F else None
        res.append(r)
        if len(res) >= 300:
            break
    print("vistos", sum(bool(r["f"]) for r in res), "de", len(res))
    for r in res:
        r["label"] = (
            (
                "si %.1f %.1f %.1f"
                % (
                    r["f"]["mid"],
                    r["f"]["s1"] - r["f"]["s0"],
                    r["f"]["q1"] - r["f"]["q0"],
                )
            )
            if r["f"]
            else "NO " + str(r["n"])
        )
    no = [r for r in res if not r["f"]][:12]
    si = [r for r in res if r["f"]][:8]
    sheet(no + si, ".cache/orto/h2.png", 4)
    d = np.array(
        [
            [
                r["f"]["mid"],
                r["f"]["s1"] - r["f"]["s0"],
                r["f"]["q1"] - r["f"]["q0"] - r["w"],
                r["f"]["skew"],
            ]
            for r in res
            if r["f"]
        ]
    )
    print(
        "mediana",
        np.round(np.median(d, 0), 2),
        "p10",
        np.round(np.percentile(d, 10, 0), 2),
        "p90",
        np.round(np.percentile(d, 90, 0), 2),
    )
