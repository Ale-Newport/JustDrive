"""Join the streets that the map leaves without a legal way in or out.

geo/build.py leaves out driveways, tracks without a stated access and private
roads. Some streets only reach the rest of the island along one of them. This
tool takes the shortest pieces of those roads that join them again. What is
still a trap has a one-way tag that contradicts the map: the shortest piece
that opens it takes both directions.
Usage: .venv/bin/python geo/links.py [--check]
"""

from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path
import sys

import numpy as np
import osmium as osm
from pyproj import Transformer
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra

file = Path("core/links.json")
world = Path("public/world")
load = lambda name: gzip.decompress((world / (name + ".bin")).read_bytes())
base = np.frombuffer(load("positions"), "<i4").reshape(-1, 2)
E = np.frombuffer(load("edges"), "<u4").reshape(-1, 3).astype(int)
roads = json.loads(load("network"))["roads"]
types = "motorway trunk primary secondary tertiary unclassified residential living_street service motorway_link trunk_link primary_link secondary_link tertiary_link road track".split()
to = Transformer.from_crs(4326, 4083, always_xy=True).transform
public = ("", "yes", "permissive", "designated", "destination", "public")


def access(t):
    keys = ("motorcar", "motor_vehicle", "vehicle", "access")
    return next((t[k] for k in keys if k in t), "")


def direction(t):
    one = t.get("junction") == "roundabout" or t["highway"] == "motorway"
    return t.get("oneway:motorcar", t.get("oneway", "yes" if one else "no"))


# The nodes of the game have the order in which geo/build.py first met them.
known = {r[0] for r in roads}
place, spots, spare = {}, [], []
ways = (
    osm.FileProcessor(".cache/canarias.pbf")
    .with_locations()
    .with_filter(osm.filter.EntityFilter(osm.osm.WAY))
    .with_filter(osm.filter.KeyFilter("highway"))
)
for w in ways:
    n = w.nodes
    t = dict(w.tags)
    if t["highway"] not in types or len(n) < 2 or not n[0].location.valid():
        continue
    p = n[0].location
    if not (-15.855 < p.lon < -15.34 and 27.715 < p.lat < 28.19):
        continue
    at = [to(q.location.lon, q.location.lat) for q in n]
    at = [(round((x - 410000) * 10), round((3120000 - y) * 10)) for x, y in at]
    a = access(t)
    ours = not (
        t.get("area") == "yes"
        or a not in public
        or t.get("service") in ("driveway", "emergency_access", "drive-through")
        or (t["highway"] == "track" and (a == "" or a == "destination"))
    )
    if ours:
        for q, r in zip(at, n):
            if r.ref not in place:
                place[r.ref] = len(spots)
                spots.append(q)
    elif w.id not in known and t.get("area") != "yes":
        spare.append(
            (w.id, t, at, [r.ref for r in n], w.timestamp.date().isoformat())
        )
assert len(spots) == len(base) and (np.array(spots) == base).all()

first = len(base)
extra = []
for id, t, at, refs, date in spare:
    for q, r in zip(at, refs):
        if r not in place:
            place[r] = len(spots)
            spots.append(q)
    ids, way = [place[r] for r in refs], direction(t)
    if way == "-1":
        ids.reverse()
    extra.append((id, t, ids, way in ("yes", "1", "true", "-1"), date))
spots = np.array(spots)
count = len(spots)
# The welds of core/paint.ts.
weld = {33207: 33208, 176900: 77586, 196250: 84374}
E[:, :2] = [[weld.get(a, a), weld.get(b, b)] for a, b, _ in E]
length = lambda a, b: np.hypot(*(spots[a] - spots[b]).T) / 10
single = np.array([r[4] for r in roads])[E[:, 2]]
kind = np.array([r[3] for r in roads])[E[:, 2]]
circle = np.array([r[9] for r in roads])[E[:, 2]]
hub = E[20020][0]
arcs = np.concatenate([E[:, :2], E[single == 0][:, 1::-1]])


def main(arcs):
    g = csr_matrix((np.ones(len(arcs), np.int8), arcs.T), shape=(count, count))
    _, label = connected_components(g, connection="strong")
    return label == label[hub]


def outside(arcs):
    ok = main(arcs)
    return ~(ok[E[:, 0]] & ok[E[:, 1]])


def join(arcs, more):
    """Shortest of these arcs, by key, that join what is still apart."""
    old = 1e-3 * length(arcs[:, 0], arcs[:, 1]) + 1e-6
    pairs = np.array([m[:2] for m in more])
    s = np.concatenate([arcs, pairs])
    w = np.concatenate([old, length(pairs[:, 0], pairs[:, 1]) + 1])
    mine = np.concatenate([np.full(len(arcs), -1), np.arange(len(more))])
    order = np.lexsort((w, s[:, 1], s[:, 0]))
    s, w, mine = s[order], w[order], mine[order]
    keep = np.r_[True, (s[1:] != s[:-1]).any(1)]
    s, w, mine = s[keep], w[keep], mine[keep]
    ok, full = main(arcs), main(s)
    want = [v for v in np.unique(E[:, :2]) if full[v] and not ok[v]]
    whose = {(a, b): k for (a, b), k in zip(s.tolist(), mine.tolist()) if k >= 0}
    graph, used = csr_matrix((w, s.T), shape=(count, count)), set()
    for g, ahead in ((graph, True), (graph.T.tocsr(), False)):
        _, back, _ = dijkstra(
            g, indices=np.flatnonzero(ok), min_only=True, return_predecessors=True
        )
        done = set()
        for v in want:
            while back[v] >= 0 and v not in done:
                done.add(v)
                u = int(back[v])
                k = whose.get((u, int(v)) if ahead else (int(v), u))
                if k is not None:
                    used.add(more[k][2])
                v = u
    return used


def report(name, arcs):
    bad = outside(arcs)
    metres = length(E[bad, 0], E[bad, 1]).sum()
    print(f"{name}: {bad.sum()} tramos sin conexión, {metres:.0f} m")


report("mapa", arcs)
chosen = set()
# Open roads first. Private ones only for what they alone reach.
for private in (False, True):
    more = []
    for k, (_, t, ids, one, _) in enumerate(extra):
        if access(t) not in public and not private:
            continue
        for q, (a, b) in enumerate(zip(ids, ids[1:])):
            if a == b:
                continue
            more.append((a, b, (k, q)))
            if not one:
                more.append((b, a, (k, q)))
    used = join(arcs, more)
    chosen |= used
    arcs = np.concatenate([arcs, [m[:2] for m in more if m[2] in used]])
    report("con vías privadas" if private else "con pistas y accesos", arcs)

# Neither roundabouts nor main roads change their direction.
free = np.flatnonzero((single == 1) & (circle == 0) & (kind > 2) & (kind < 9))
more = [(E[k, 1], E[k, 0], int(k)) for k in free]
both = join(arcs, more)
arcs = np.concatenate([arcs, [m[:2] for m in more if m[2] in both]])
report("con los dos sentidos", arcs)

town = {}
for a, b, r in E.tolist():
    town.setdefault(a, roads[r][10])
    town.setdefault(b, roads[r][10])
renumber, nodes, rows, edges = {}, [], [], []


def node(v):
    if v < first:
        return int(v)
    if v not in renumber:
        renumber[v] = first + len(nodes)
        nodes.append([int(c) for c in spots[v]])
    return renumber[v]


pieces = defaultdict(list)
for k, q in sorted(chosen):
    pieces[k].append(q)
for k, list_ in pieces.items():
    id, t, ids, one, date = extra[k]
    near = next((town[v] for v in ids if v in town), None)
    if near is None:
        d = np.hypot(*(base - spots[ids[0]]).T)
        near = next(town[int(v)] for v in np.argsort(d) if int(v) in town)
    digits = lambda key: int(float(t.get(key, "0").split()[0].replace(",", ".") or 0))
    detail = {k: t[k] for k in ("surface", "layer") if k in t}
    structure = int(t.get("bridge", "no") != "no") - int(t.get("tunnel", "no") != "no")
    rows.append(
        [
            id,
            t.get("name", ""),
            t.get("ref", ""),
            types.index(t["highway"]),
            int(one),
            digits("lanes"),
            0,
            digits("maxspeed"),
            structure,
            0,
            near,
            0,
            detail,
            access(t),
            date,
        ]
    )
    for q in list_:
        edges.append([node(ids[q]), node(ids[q + 1]), len(rows) - 1])
metres = sum(length(*extra[k][2][q : q + 2]) for k, q in chosen)
print(
    f"{len(rows)} vías, {len(edges)} tramos, {metres:.0f} m;"
    f" {len(both)} tramos de doble sentido, {sum(length(*E[k, :2]) for k in both):.0f} m",
    Counter(types[r[3]] for r in rows),
)
text = json.dumps(
    dict(
        first=first,
        nodes=[c for n in nodes for c in n],
        roads=rows,
        edges=[c for e in edges for c in e],
        both=sorted(k + 1 for k in both),
    ),
    ensure_ascii=False,
    separators=(",", ":"),
)
if "--check" in sys.argv:
    if file.read_text() != text + "\n":
        sys.exit(f"{file} no está al día")
else:
    file.write_text(text + "\n")
