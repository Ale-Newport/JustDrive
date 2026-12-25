"""Ortofoto PNOA-MA (CC BY 4.0 scne.es), nivel 19, solo teselas junto a calles. Reanudable."""

import math, sys, time, threading, queue
from pathlib import Path
import numpy as np, requests
from pyproj import Transformer

out = Path(".cache/orto/t19")
out.mkdir(exist_ok=True)
p = np.loadtxt(".cache/orto/puntos.csv", delimiter=",") * 4
e, n = Transformer.from_crs(4083, 3857, always_xy=True).transform(
    410000 + p[:, 0], 3120000 - p[:, 1]
)
w = 2 * math.pi * 6378137
r = w / 2**19
T = sorted(set(zip(((e + w / 2) // r).astype(int), ((w / 2 - n) // r).astype(int))))
todo = [t for t in T if not (out / f"{t[0]}_{t[1]}.jpg").exists()]
print("teselas", len(T), "faltan", len(todo), flush=True)
q = queue.Queue()
[q.put(t) for t in todo]
bad = []
done = [0, 0]
t0 = time.time()


def work():
    S = requests.Session()
    S.headers["User-Agent"] = "orthophoto-check/1.0"
    while True:
        try:
            c, l = q.get_nowait()
        except queue.Empty:
            return
        for k in range(4):
            try:
                a = S.get(
                    "https://www.ign.es/wmts/pnoa-ma",
                    params=dict(
                        SERVICE="WMTS",
                        REQUEST="GetTile",
                        VERSION="1.0.0",
                        LAYER="OI.OrthoimageCoverage",
                        STYLE="default",
                        FORMAT="image/jpeg",
                        TILEMATRIXSET="GoogleMapsCompatible",
                        TILEMATRIX=19,
                        TILEROW=l,
                        TILECOL=c,
                    ),
                    timeout=30,
                )
                if a.status_code == 200 and a.headers.get(
                    "content-type", ""
                ).startswith("image/"):
                    f = out / f"{c}_{l}.jpg"
                    g = f.with_suffix(".part")
                    g.write_bytes(a.content)
                    g.replace(f)
                    done[0] += 1
                    done[1] += len(a.content)
                    break
                time.sleep(3 * (k + 1))
            except requests.RequestException:
                time.sleep(4 * (k + 1))
        else:
            bad.append((c, l))
        if done[0] % 5000 == 0:
            print(
                done[0],
                round(done[1] / 1e6),
                "MB",
                round(time.time() - t0),
                "s",
                "fallos",
                len(bad),
                flush=True,
            )
        if len(bad) > 200:
            return


H = [threading.Thread(target=work) for _ in range(6)]
[h.start() for h in H]
[h.join() for h in H]
print("fin", done, "fallos", len(bad), round(time.time() - t0), "s")
