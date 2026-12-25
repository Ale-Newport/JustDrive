"""Hoja de recortes orientados: la calle va de izquierda a derecha, con el dibujo del juego encima en rojo."""

import json, sys, numpy as np, cv2

sys.path.insert(0, "geo/paint")
from lib import *


def crop(x, z, yaw, L=14, H=9, step=0.09):
    s = np.arange(-L, L, step)
    q = np.arange(-H, H, step)
    S, Q = np.meshgrid(s, q)
    return sample(
        x + S * math.cos(yaw) - Q * math.sin(yaw),
        z + S * math.sin(yaw) + Q * math.cos(yaw),
    )


def sheet(rows, out, cols=5, L=14, H=9, step=0.09, marks=True):
    ims = []
    for r in rows:
        im, ok = crop(r["x"], r["z"], r["yaw"], L, H, step)
        h, w = im.shape[:2]
        if marks:
            for a in (-1, 1):
                y = int(h / 2 + a * r["w"] / 2 / step)
                im[y : y + 1, ::3] = (0, 0, 255)
            for a in (-1.62, 1.62):
                c = int(w / 2 + a / step)
                im[::3, c : c + 1] = (0, 255, 255)
        cv2.putText(im, str(r.get("label", r["n"])), (4, 14), 0, 0.45, (0, 255, 255), 1)
        ims.append(im)
    while len(ims) % cols:
        ims.append(np.zeros_like(ims[0]))
    cv2.imwrite(
        out, np.vstack([np.hstack(ims[i : i + cols]) for i in range(0, len(ims), cols)])
    )
