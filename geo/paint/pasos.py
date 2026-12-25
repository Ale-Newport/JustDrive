"""Empareja pasos del mapa con los vistos en la foto. Escribe pasos.pkl con: vistos (nodo→paso) y nuevos."""

import sys, glob

sys.path.insert(0, "geo/paint")
from une import *
from barras import bar
from collections import defaultdict, Counter

E = {int(e[0]): e for e in np.loadtxt(".cache/orto/edges.csv", delimiter=",")}
C = [r for r in json.load(open(".cache/orto/ctl.json")) if r["kind"] == "crossing"]
D = [z for z in merge(".cache/orto/zz*_200.pkl") if z["p"] > 0.6 and z["score"] > 1.2]
P = np.array([[z["x"], z["z"]] for z in D])
T = cKDTree(P)
inc = defaultdict(list)
for i, e in E.items():
    inc[int(e[11])].append(i)
    inc[int(e[12])].append(i)
pairs = []
for c in C:
    if c["m"]:
        continue
    # Rumbo de la calle en el nudo.
    for j in T.query_ball_point([c["x"], c["z"]], 9.5):
        z = D[j]
        dx, dz = z["x"] - c["x"], z["z"] - c["z"]
        best = None
        for i in inc[c["n"]]:
            e = E[i]
            s = dx * math.cos(e[3]) + dz * math.sin(e[3])
            q = -dx * math.sin(e[3]) + dz * math.cos(e[3])
            if abs(math.sin(z["yaw"] - e[3])) < 0.72 and (
                best is None or abs(q) < abs(best[1])
            ):
                best = (s, q, i)
        if best and abs(best[1]) < max(3.2, c["w"] / 2):
            pairs.append(
                (
                    abs(best[0]) + 0.4 * abs(best[1]) - min(z["score"], 5) * 0.5,
                    c["n"],
                    j,
                    best,
                )
            )
pairs.sort()
N = {}
J = {}
for _, n, j, b in pairs:
    if n in N or j in J:
        continue
    N[n] = (j, b)
    J[j] = n
print(
    "pasos del mapa fuera de la zona medida",
    sum(not c["m"] for c in C),
    "vistos",
    len(N),
)
s = np.array([abs(b[0]) for _, b in N.values()])
print(
    "desplazamiento a lo largo",
    np.percentile(s, [50, 75, 90, 95, 99]).round(1),
    " lateral",
    np.percentile([abs(b[1]) for _, b in N.values()], [50, 90]).round(1),
)
M = cKDTree([[c["x"], c["z"]] for c in C])
d, _ = M.query(P)
new = [
    z
    for j, z in enumerate(D)
    if j not in J
    and d[j] > 5
    and z["score"] > 2.6
    and z["p"] > 0.9
    and abs(z["v"]) < z["w"] / 2
    and int(E[z["edge"]][8]) != 8
    and not int(E[z["edge"]][10])
]
new.sort(key=lambda z: -z["score"])
print("nuevos", len(new), "dudosos", sum(z["score"] < 3.6 for z in new))
if __name__ == "__main__":
    pickle.dump(
        dict(
            seen={n: (D[j], b) for n, (j, b) in N.items()},
            new=new,
            maps={c["n"]: c for c in C},
        ),
        open(".cache/orto/pasos.pkl", "wb"),
    )
    new.sort(key=lambda z: (round(z["x"] / 800), z["z"]))
    for z in new:
        z["n"] = z["edge"]
    for k, z in enumerate(new):
        z["label"] = "%d p%.1f" % (k, z["score"])
    page = int(sys.argv[1]) if len(sys.argv) > 1 else -1
    for g in range(0, len(new), 117):
        if page in (-1, g // 117):
            sheet(new[g : g + 117], f".cache/orto/n{g//117}.png", 13, 9, 7, 0.13)
    low = [z for z in new if z["score"] < 3.5]
    for z in low:
        z["label"] = "%d.%d" % (z["edge"], int(min(max(z["u"], 0), E[z["edge"]][4])))
    for g in range(0, len(low), 165):
        sheet(low[g : g + 165], f".cache/orto/q{g//165}.png", 15, 8, 6, 0.125)
    print("dudosos", len(low))
