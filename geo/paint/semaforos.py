"""Línea de detención de cada semáforo del mapa, leída en la foto."""

import sys

sys.path.insert(0, "geo/paint")
from barras import *
from collections import defaultdict, Counter

E = {int(e[0]): e for e in np.loadtxt(".cache/orto/edges.csv", delimiter=",")}
C = [
    r
    for r in json.load(open(".cache/orto/ctl.json"))
    if r["kind"] == "traffic_signals"
    and not (44300 <= r["x"] <= 46900 and 9560 <= r["z"] <= 12420)
]
inc = defaultdict(list)
for i, e in E.items():
    inc[int(e[11])].append(-i)
    inc[int(e[12])].append(i)
rows = []
note = Counter()
for c in C:
    for i in inc[c["n"]]:
        e = E[abs(i)]
        if e[7] and i < 0:
            continue
        if e[8] >= 8 and e[8] < 9 or e[8] > 13:
            continue
        if (c["dir"] == "forward" and i < 0) or (c["dir"] == "backward" and i > 0):
            continue
        yaw = e[3] + (0 if i > 0 else math.pi)
        w = max(e[5], 3.0)
        b = bar(c["x"], c["z"], yaw, w / 2, bool(e[7]), -9.0, 12.0)
        ok = b is not None and b["fill"] > 0.66 and b["gaps"] <= 1
        note[("vista" if ok else "no", c["deg"])] += 1
        rows.append(
            dict(
                n=c["n"],
                e=i,
                x=c["x"],
                z=c["z"],
                yaw=yaw,
                w=w,
                b=b,
                ok=ok,
                deg=c["deg"],
                id=c["id"],
            )
        )
print(len(C), len(rows), dict(note))
(
    pickle.dump(rows, open(".cache/orto/semaforos.pkl", "wb"))
    if "pickle" in globals()
    else json.dump(rows, open(".cache/orto/semaforos.json", "w"))
)
S = [
    dict(
        n=0,
        x=r["x"],
        z=r["z"],
        yaw=r["yaw"],
        w=r["w"],
        label="%d %s"
        % (k, "%.1f f%.2f" % (r["b"]["d"], r["b"]["fill"]) if r["b"] else "nada"),
    )
    for k, r in enumerate(rows)
]
for g in range(0, len(S), 90):
    sheet(S[g : g + 90], f".cache/orto/sem{g//90}.png", 10, 14, 7, 0.16)
