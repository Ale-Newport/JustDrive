"""Une pasos, señales, anchos y rayas en core/paint.json."""

import sys

sys.path.insert(0, "geo/paint")
sys.argv = ["x", "0", "0"]
from nuevas import *
import gzip, pickle, json
from collections import defaultdict, Counter

total = 240946
note = Counter()
pos = (
    np.frombuffer(
        gzip.decompress(open("public/world/positions.bin", "rb").read()), "<i4"
    ).reshape(-1, 2)
    / 10.0
)
ED = np.frombuffer(
    gzip.decompress(open("public/world/edges.bin", "rb").read()), "<u4"
).reshape(-1, 3)
roads = json.loads(gzip.decompress(open("public/world/network.bin", "rb").read()))
ctl = {c[0]: c for c in roads["controls"]}
roads = roads["roads"]
moved, zebras, points = pickle.load(open(".cache/orto/pasos2.pkl", "rb"))
V0 = len(pos)
P = pos.copy()
# Recuadro medido y la avenida de Escaleritas, que sigue unos metros al este.
hand = lambda x, z: 44300 <= x <= 46900 and 9560 <= z <= 12420
for n in [n for n in moved if hand(*pos[n])]:
    del moved[n]
    note["nudo a mano"] += 1
for n, (x, z) in moved.items():
    P[n] = (x / 10, z / 10)
main = lambda t: t < 8 or 8 < t < 14
inc = defaultdict(list)
for i, (a, b, w) in enumerate(ED, 1):
    if main(roads[w][3]):
        inc[int(a)].append(i)
        inc[int(b)].append(i)
fr = lambda i: int(ED[abs(i) - 1][0 if i > 0 else 1])
to = lambda i: fr(-i)
way = lambda i: roads[ED[abs(i) - 1][2]]
ln = lambda i: float(np.hypot(*(P[to(i)] - P[fr(i)])))


def path(e):
    """Aristas hacia atrás desde el cruce, hasta 25 m o el siguiente cruce."""
    r = [e]
    back = ln(e)
    while back < 25 and len(inc[fr(r[-1])]) == 2:
        j = [j for j in inc[fr(r[-1])] if j != abs(r[-1])][0]
        j = j if to(j) == fr(r[-1]) else -j
        if way(j)[4] and j < 0:
            break
        r.append(j)
        back += ln(j)
    return r


fin = np.load(".cache/orto/red.npz")
red = {int(i): p for i, p in zip(fin["I"], fin["P"])}
ACC = {a[0]: a[3] for a in json.load(open("geo/paint/aceptadas.json"))}
lines = []
signs = []
ins = []
done = set()
lost = Counter()
for i in keep:
    r = R[i]
    q = red.get(int(idx[i]))
    if q is None or hand(r[2], r[3]):
        continue
    kind = ACC.get(int(idx[i])) or 1 + int(q[2] > q[1])
    sure = float(q[1:].max())
    has = int(r[10]) in (1, 2)
    ctln = int(r[12]) if has else 0
    if r[10] == 3 or (not has and int(idx[i]) not in ACC) or (has and sure < 0.6):
        continue
    e = int(r[0])
    road = path(e)
    if to(e) != int(r[1]):
        continue
    half = r[7] / 2
    c = 0 if r[8] else max(half, 2.6) / 2
    line = r[5] + d[i]
    line = r[5] + r[22] - r[23] * c  # metros antes del cruce, en el centro del carril
    sym = max(1.8, min(5.5, r[18]))
    sides = (-half, half) if r[8] else (0, half)
    k100 = round(max(-1.2, min(1.2, r[23])) * 100)
    want = line - 1.54
    L = np.cumsum([0] + [ln(j) for j in road])
    if has:
        # Dónde está hoy el nudo de la señal en este camino.
        at = next(
            (L[s + 1] for s in range(len(road)) if fr(road[s]) == ctln),
            0 if to(e) == ctln else None,
        )
        s = next((s for s in range(len(road)) if fr(road[s]) == ctln), None)
        if at is None:
            lost["fuera del camino"] += 1
            continue
        if ctl[ctln][2] != ("stop" if kind == 1 else "give_way") and sure > 0.9:
            signs.extend([ctln, kind])
            note["clase corregida"] += 1
        if s is not None and len(inc[ctln]) == 2 and s + 1 < len(road) + 1:
            lo = L[s] + 0.8
            hi = L[s + 2] - 0.8 if s + 2 < len(L) else L[s + 1]
            new = min(max(want, lo), hi)
            if abs(new - at) > 0.3 and hi > lo:
                # Punto a esa distancia sobre el camino.
                t = int(np.searchsorted(L, new, "right")) - 1
                t = min(t, len(road) - 1)
                j = road[t]
                f = (new - L[t]) / max(ln(j), 0.01)
                p = P[to(j)] + (P[fr(j)] - P[to(j)]) * f
                Pn = p
                moved[ctln] = (round(p[0] * 10), round(p[1] * 10))
                note["señal movida"] += 1
                at = new
                P[ctln] = p
        if ctl[ctln][2] != ("stop" if kind == 1 else "give_way") and sure <= 0.9:
            kind = 1 if ctl[ctln][2] == "stop" else 2
        signed = (
            road[s + 1]
            if s is not None and s + 1 < len(road)
            else (e if s is None else None)
        )
        if signed is None:
            lost["sin tramo"] += 1
            continue
        lines.append(
            [
                signed,
                round(max(-3, min(4, line - at)) * 10),
                kind,
                round(sym * 10),
                k100,
                round(sides[0] * 10),
                round(sides[1] * 10),
            ]
        )
        note["señal confirmada"] += 1
    else:
        new = max(want, 0.9)
        t = int(np.searchsorted(L, new, "right")) - 1
        if t >= len(road):
            lost["más allá"] += 1
            continue
        j = road[t]
        f = new - L[t]
        l = ln(j)
        if l < 2.2:
            lost["tramo corto"] += 1
            continue
        f = min(max(f, 0.9), l - 0.9)
        u = (l - f) if j > 0 else f  # desde el comienzo de la arista
        if (abs(j), j > 0) in done:
            lost["repetida"] += 1
            continue
        done.add((abs(j), j > 0))
        points.setdefault(abs(j), []).append(
            (
                u,
                kind,
                1 if j > 0 else -1,
                [
                    round(max(-3, min(4, line - L[t] - f)) * 10),
                    kind,
                    round(sym * 10),
                    k100,
                    round(sides[0] * 10),
                    round(sides[1] * 10),
                ],
            )
        )
        note["señal nueva " + ("STOP" if kind == 1 else "ceda")] += 1
# Los semáforos que el mapa pone en el centro del cruce pasan a cada entrada, donde la foto enseña la línea.
import os

rows = (
    pickle.load(open(".cache/orto/semaforos.pkl", "rb"))
    if os.path.exists(".cache/orto/semaforos.pkl")
    else json.load(open(".cache/orto/semaforos.json"))
)
cleared = []
sig = defaultdict(list)
light = lambda n: n in ctl and (
    ctl[n][2] == "traffic_signals"
    or ctl[n][2] == "crossing"
    and ctl[n][6] == "traffic_signals"
)
for r in rows:
    if len(inc[r["n"]]) >= 3:
        sig[r["n"]].append(r)
for n, rs in sig.items():
    put = 0
    for r in rs:
        e = r["e"]
        if to(e) != n or not main(way(e)[3]):
            continue
        road = path(e)
        L = np.cumsum([0] + [ln(j) for j in road])
        far = fr(road[-1])
        if L[-1] < 14 and len(inc[far]) != 1:
            note["semáforo dentro del cruce"] += 1
            continue
        if any(light(fr(j)) for j in road):
            put += 1
            note["semáforo ya en su entrada"] += 1
            continue
        seen_ = r["ok"] and 3.5 < r["b"]["d"] < 12
        line = r["b"]["d"] if seen_ else 6.4
        if not seen_:  # antes del paso de peatones, si lo hay
            for k, j in enumerate(road[:-1]):
                if fr(j) in ctl and ctl[fr(j)][2] == "crossing" and L[k + 1] < 14:
                    line = L[k + 1] + 3.2
        new = min(max(line - 1.13, 2.0), L[-1] - 1.5)
        t = int(np.searchsorted(L, new, "right")) - 1
        j = road[t]
        f = new - L[t]
        l = ln(j)
        if l < 2.2:
            note["semáforo sin sitio"] += 1
            continue
        f = min(max(f, 0.95), l - 0.95)
        points.setdefault(abs(j), []).append(
            ((l - f) if j > 0 else f, 3, 1 if j > 0 else -1, None)
        )
        put += 1
        note["semáforo " + ("medido" if seen_ else "estimado")] += 1
    if put:
        cleared.append(n)
note["cruces con semáforo recolocado"] = len(cleared)
sys.path.insert(0, "geo/paint")
# Escribe los puntos nuevos: en cada arista, del final al principio.
E = {int(e[0]): e for e in np.loadtxt(".cache/orto/edges.csv", delimiter=",")}
import importlib.util
from barras import bar


def bars(x, z, yaw, w, one, depth):
    o = []
    for sg in (1, -1):
        if one and sg < 0:
            o.append(0)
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
        o.append(round(b["d"] * 10) if b and b["fill"] > 0.62 and b["gaps"] <= 1 else 0)
    return o


# Ningún tramo puede quedar del revés ni sin longitud: se deshacen esos traslados.
for _ in range(6):
    A, B = ED[:, 0].astype(int), ED[:, 1].astype(int)
    v0 = pos[B] - pos[A]
    v1 = P[B] - P[A]
    l0 = np.hypot(*v0.T)
    l1 = np.hypot(*v1.T)
    dot = (v0 * v1).sum(1)
    ch = np.zeros(len(P), bool)
    ch[list(moved)] = True
    bad = (ch[A] | ch[B]) & ((dot <= 0.92 * l0 * l1) | (l1 < np.minimum(0.8, l0 * 0.9)))
    back = {int(n) for n in np.r_[A[bad], B[bad]] if int(n) in moved}
    if not back:
        break
    for n in back:
        del moved[n]
        P[n] = pos[n]
        note["traslado deshecho"] += 1
inserts = []
cut = {}
before = len(lines)
for i in sorted(points):
    a, b = P[fr(i)], P[to(i)]
    l = float(np.hypot(*(b - a)))
    yaw = math.atan2(b[1] - a[1], b[0] - a[0])
    last = l
    row = sorted(points[i], key=lambda t: -t[0])
    pend = []
    first = None
    for u, kind, dr, z in row:
        if kind == 0:  # recoloca sobre la arista actual
            u = (z["x"] - a[0]) * math.cos(yaw) + (z["z"] - a[1]) * math.sin(yaw)
            # Pintado en la misma boca de la calle: el nudo queda justo dentro del tramo.
            if -2.6 < u < 0.9 and l > 2.2:
                u = 0.9
        u = min(u, last - 0.9)
        if u < 0.9:
            note["sin sitio"] += 1
            continue
        if hand(a[0] + u * math.cos(yaw), a[1] + u * math.sin(yaw)):
            note["zona medida a mano"] += 1
            continue
        last = u
        n = V0 + len(inserts)
        x, zz = a[0] + u * math.cos(yaw), a[1] + u * math.sin(yaw)
        new = total + len(inserts) + 1
        inserts.append([i, round(x * 10), round(zz * 10), kind, dr])
        if kind == 0:
            w = float(E[i][5])
            one = E[i][7]
            dx, dz = z["x"] - x, z["z"] - zz
            q = -dx * math.sin(yaw) + dz * math.cos(yaw)
            half = (z["q1"] - z["q0"]) / 2
            dep = max(2.4, min(6.5, z["s1"] - z["s0"]))
            zebras.append(
                [
                    n,
                    round(math.degrees(yaw)),
                    round(dep * 10),
                    round((q - half) * 10),
                    round((q + half) * 10),
                    round(max(-0.6, min(0.6, float(z["skew"]))) * 100),
                    *bars(z["x"], z["z"], yaw, w, one, dep),
                ]
            )
        # Cada corte acorta la primera mitad: quien llega hacia delante al punto anterior viene ya por el tramo nuevo.
        for q in pend:
            q[0] = new
        pend = []
        first = first or new
        if kind in (1, 2):
            lines.append([i if dr > 0 else -new, *z])
            if dr > 0:
                pend = [lines[-1]]
    if first:
        cut[i] = first
for q in lines[:before]:
    if q[0] in cut:
        q[0] = cut[q[0]]
# Las letras caben entre la línea y el paso anterior.
Q = np.vstack([P, [[r[1] / 10, r[2] / 10] for r in inserts]])
ends = {i: [int(ED[i - 1][0]), int(ED[i - 1][1])] for i in cut}
fresh = {}
for k, r in enumerate(inserts):
    e = ends[r[0]]
    fresh[total + k + 1] = [V0 + k, e[1]]
    e[1] = V0 + k


def both(i):
    return fresh.get(i) or ends.get(i) or [int(ED[i - 1][0]), int(ED[i - 1][1])]


deep = {z[0]: z[2] / 10 for z in zebras}
for q in lines:
    a, b = both(abs(q[0]))
    if q[0] < 0:
        a, b = b, a
    z = deep.get(a, 3.2 if a in ctl and ctl[a][2] == "crossing" else 0)
    room = float(np.hypot(*(Q[b] - Q[a]))) - z / 2 - q[1] / 10 - 0.9
    if z and q[3] / 10 > room:
        if room >= 1.3:
            q[3] = round(room * 10)
            note["letras acercadas"] += 1
        elif room > -1.5:
            q[2] = 0
            note["letras sin sitio"] += 1
D = dict(
    total=total,
    moved=[v for n, p in sorted(moved.items()) for v in (n, *p)],
    inserts=inserts,
    widths=[],
    axes=[],
    signs=signs,
    cleared=cleared,
    zebras=zebras,
    lines=lines,
)
if __name__ == "__main__":
    try:
        old = json.load(open("core/paint.json"))
        D["widths"] = old["widths"]
        D["axes"] = old["axes"]
    except Exception:
        pass
    json.dump(D, open("core/paint.json", "w"), separators=(",", ":"))
    print(
        dict(note),
        dict(lost),
        "inserciones",
        len(inserts),
        "líneas",
        len(lines),
        "pasos",
        len(zebras),
    )
