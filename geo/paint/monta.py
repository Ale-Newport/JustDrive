"""Junta lo leído en las fotos en core/paint.json."""

import sys

sys.path.insert(0, "geo/paint")
from hoja import *
from barras import bar
from collections import defaultdict, Counter
import pickle, os

S = pickle.load(open(".cache/orto/pasos.pkl", "rb"))
E = {int(e[0]): e for e in np.loadtxt(".cache/orto/edges.csv", delimiter=",")}
total = 240946
inc = defaultdict(list)
for i, e in E.items():
    inc[int(e[11])].append(i)
    inc[int(e[12])].append(i)
bad = (
    set(map(int, open("geo/paint/malos.txt").read().split()))
    if os.path.exists("geo/paint/malos.txt")
    else set()
)  # índice = arista*1000+t
pos = (
    np.frombuffer(
        __import__("gzip").decompress(open("public/world/positions.bin", "rb").read()),
        "<i4",
    ).reshape(-1, 2)
    / 10.0
)
moved = {}
zebras = []
inserts = []
note = Counter()


def two(n):
    return len(inc[n]) == 2


def bars(x, z, yaw, w, one, depth):
    r = []
    for sg in (1, -1):
        if one and sg < 0:
            r.append(0)
            continue
        b = bar(
            x,
            z,
            yaw + (0 if sg > 0 else math.pi),
            max(w / 2, 2.6 if not one else 1.6),
            one,
            depth / 2 + 0.35,
            depth / 2 + 5.5,
            (0,),
        )
        r.append(round(b["d"] * 10) if b and b["fill"] > 0.62 and b["gaps"] <= 1 else 0)
    return r


def shape(z, x, zz, yaw, w, one):
    """Medidas del paso en el marco de la calle con eje en (x,zz)."""
    dx, dz = z["x"] - x, z["z"] - zz
    q = -dx * math.sin(yaw) + dz * math.cos(yaw)
    half = (z["q1"] - z["q0"]) / 2
    depth = max(2.4, min(6.5, z["s1"] - z["s0"]))
    k = max(-0.6, min(0.6, float(z["skew"]) + math.tan(z["yaw"] - yaw) * 0))
    return [
        round(math.degrees(yaw)),
        round(depth * 10),
        round((q - half) * 10),
        round((q + half) * 10),
        round(k * 100),
        *bars(z["x"], z["z"], yaw, w, one, depth),
    ]


for n, (z, (s, q, i)) in S["seen"].items():
    e = E[i]
    c = S["maps"][n]
    yaw = e[3]
    x, zz = pos[n]
    if abs(s) > 0.35:
        # Camino por la calle: hacia dónde y cuánto cabe.
        near = [
            j
            for j in inc[n]
            if (E[j][4] * (1 if int(E[j][11]) == n else -1) * math.cos(E[j][3] - yaw))
            * s
            > 0
        ]
        room = max([E[j][4] for j in near], default=0)
        if two(n) and room > abs(s) + 1.2:
            j = max(near, key=lambda j: E[j][4])
            d = 1 if int(E[j][11]) == n else -1
            x, zz = x + d * abs(s) * math.cos(E[j][3]), zz + d * abs(s) * math.sin(
                E[j][3]
            )
            moved[n] = (round(x * 10), round(zz * 10))
            note["movidos"] += 1
        else:
            note["sin sitio para mover" if two(n) else "nudo de cruce"] += 1
    zebras.append([n, *shape(z, x, zz, yaw, c["w"], c["one"])])
note["vistos"] = len(zebras)
V = len(pos)
by = defaultdict(list)
for z in S["new"]:
    i = z["edge"]
    l = E[i][4]
    u = min(max(z["u"], 0), l)
    if i * 1000 + int(u) in bad:
        note["descartados a ojo"] += 1
        continue
    if l < 3.2:
        note["tramo corto"] += 1
        continue
    by[i].append((min(max(u, 1.4), l - 1.4), z))
points = defaultdict(list)  # arista → [(u, clase, sentido, dato)]
for i in sorted(by):
    last = 1e9
    for u, z in sorted(by[i], key=lambda t: -t[0]):
        if last - u < 4:
            note["repetido"] += 1
            continue
        last = u
        points[i].append((u, 0, 0, z))
note["nuevos"] = sum(map(len, points.values()))
print(dict(note))
pickle.dump((moved, zebras, dict(points)), open(".cache/orto/pasos2.pkl", "wb"))
