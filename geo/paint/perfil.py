"""Ancho de calzada, rayas longitudinales y coches aparcados de cada tramo."""

import sys

sys.path.insert(0, "geo/paint")
from zebra import *
import pickle, time

H = 9.0


def analyse(im, s, q):
    """Por ventana de 2,5 m: límite de la calzada a cada lado. why: 0 bueno, 1 sombra o árbol, 2 sin límite."""
    A = cv2.cvtColor((im / 255).astype(np.float32), cv2.COLOR_BGR2LAB)
    L = im.min(2).astype(np.float32)
    n = len(s)
    mid = np.abs(q) < 1.3
    P = np.clip((L - box(L, 17, 1) - 7) / 18, 0, 1)
    cols = np.arange(12, max(13, n - 12), 8)
    left = np.full(len(cols), np.nan)
    right = left.copy()
    why = np.full((len(cols), 2), 2, np.uint8)
    for k, c in enumerate(cols):
        a, b = max(0, c - 13), min(n, c + 13)
        w = A[:, a:b]
        prof = np.median(w, 1)
        tex = np.abs(w[:, 1:, 0] - w[:, :-1, 0]).mean(1)
        big = A[mid, max(0, c - 40) : min(n, c + 40)].reshape(-1, 3)
        ref = np.median(big, 0)
        t0 = np.median(tex[mid])
        if ref[0] < 17 or t0 > 4:
            why[k] = 1
            continue  # el centro está en sombra o tapado
        dL = prof[:, 0] - ref[0]
        dC = np.hypot(prof[:, 1] - ref[1], prof[:, 2] - ref[2])
        line = P[:, a:b].mean(1) > 0.3
        bad = ((np.abs(dL) > 5.5) | (dC > 3.6) | (tex > 1.9 * t0 + 1.6)).astype(
            np.float32
        )
        dark = dL < -0.3 * ref[0]
        for side, sg in enumerate((-1, 1)):
            order = (
                np.arange(len(q) // 2, -1, -1)
                if sg < 0
                else np.arange(len(q) // 2, len(q))
            )
            B = bad[order].copy()
            W = line[order]
            D = dark[order]
            # Una raya blanca fina no es el borde.
            r = 0
            while r < len(B):
                if W[r]:
                    e = r
                    while e < len(B) and (W[e] or (B[e] and e - r < 5)):
                        e += 1
                    if e - r < 7:
                        B[max(0, r - 2) : e + 2] = 0
                    r = e + 1
                else:
                    r += 1
            run = np.convolve(B, np.ones(8) / 8, "valid")
            hit = np.nonzero(run > 0.8)[0]
            if not len(hit):
                continue
            h = hit[0]
            h += int(np.argmax(B[h : h + 7] > 0))
            lim = abs(q[order[min(h, len(order) - 1)]])
            why[k, side] = 1 if D[h : h + 6].mean() > 0.5 else 0
            (left if side == 0 else right)[k] = lim * sg
    return cols, left, right, why, P


def duty(paint):
    return paint.mean(1)


if __name__ == "__main__":
    import random

    E = np.loadtxt(".cache/orto/edges.csv", delimiter=",")
    types = set(map(int, sys.argv[1].split(",")))
    random.seed(int(sys.argv[2]))
    E = [e for e in E if int(e[8]) in types and 18 < e[4] < 60]
    random.shuffle(E)
    ims = []
    for e in E:
        x, z = e[1], e[2]
        if tile(*[int(v // 256) for v in pixel(x, z)]) is None:
            continue
        im, s, q, ok = strip(x, z, e[3], 0, min(e[4], 24), H)
        if not ok:
            continue
        cols, l, r, why, paint = analyse(im, s, q)
        v = im.astype(np.uint8).copy()
        for c, a, b, w in zip(cols, l, r, why):
            for t, u in ((a, w[0]), (b, w[1])):
                if t == t:
                    y = int((t + H) / DQ)
                    v[max(0, y - 1) : y + 2, c : c + 2] = (
                        (0, 140, 255) if u == 1 else (0, 0, 255)
                    )
        P = duty(paint)
        for y in range(len(q)):
            v[y, : max(1, int(P[y] * 60))] = (255, 255, 0)
        v = (
            np.pad(v, ((0, 0), (0, 240 - v.shape[1]), (0, 0)))
            if v.shape[1] < 240
            else v[:, :240]
        )
        ok = why == 0
        wl = np.nanmedian(np.where(ok[:, 0], l, np.nan)) if ok[:, 0].any() else 0
        wr = np.nanmedian(np.where(ok[:, 1], r, np.nan)) if ok[:, 1].any() else 0
        cv2.putText(
            v,
            "%d t%d w%.1f: %.1f..%.1f" % (e[0], e[8], e[5], wl, wr),
            (3, 12),
            0,
            0.4,
            (0, 255, 255),
            1,
        )
        ims.append(v)
        if len(ims) == 25:
            break
    cv2.imwrite(
        ".cache/orto/perfil.png",
        np.vstack([np.hstack(ims[i : i + 5]) for i in range(0, 25, 5)]),
    )
