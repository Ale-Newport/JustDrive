"""Smooth heights for every road at once. Called by tools/alignment.mjs.

Each piece of road is a thin elastic beam that rests on the ground. The
stiffness depends on the class of the road. Stations have a height, a slope
along the road and a crossfall; at a junction all the arms share one plane.
Where a curve is still too sharp for its class the beam gets stiffer, and
where a bridge leaves too little room under it, both roads give way.
"""

import sys
import time
from pathlib import Path

import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import splu

folder, nodes, headroom = Path(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3])
load = lambda name, k: np.fromfile(folder / name).reshape(-1, k)
E = load("edges.bin", 12)
a, b = E[:, 0].astype(int), E[:, 1].astype(int)
L, cos, sin = np.maximum(E[:, 2], 0.02), E[:, 3], E[:, 4]
kind, lifted, hand, half = E[:, 5].astype(int), E[:, 6], E[:, 7] > 0, E[:, 8]
n, first, span = E[:, 9].astype(int), E[:, 10].astype(int), E[:, 11] > 0
H = load("samples.bin", 4)
fixed, couples, crossings = (
    load("fixed.bin", 4),
    load("couples.bin", 8),
    load("crossings.bin", 6),
)
edges, pieces = len(E), len(H)

# Shortest wave of the ground that a road follows, tightest vertical curve in
# metres of radius, and most crossfall, by class.
wave = np.array(
    [220, 170, 110, 95, 70, 50, 50, 45, 36, 90, 80, 70, 60, 50, 45, 36, 36, 36, 36, 36]
)
radius = np.array(
    [
        2200,
        1400,
        600,
        450,
        260,
        150,
        140,
        130,
        130,
        500,
        450,
        300,
        250,
        180,
        120,
        80,
        80,
        80,
        80,
        80,
    ]
)
tilt = np.array(
    [
        0.03,
        0.03,
        0.035,
        0.035,
        0.05,
        0.08,
        0.08,
        0.09,
        0.13,
        0.04,
        0.04,
        0.04,
        0.05,
        0.06,
        0.1,
        0.15,
        0.15,
        0.15,
        0.15,
        0.15,
    ]
)
wave, radius, tilt = wave[kind], radius[kind].astype(float), tilt[kind]

# Unknowns: three for each node (height and gradient on the plan) and three for
# each station inside an edge (height, slope and crossfall along the edge).
owner = np.repeat(np.arange(edges), n)
place = np.arange(pieces) - first[owner]
begin = np.concatenate([[0], np.cumsum(n - 1)])[:-1]
inside = int((n - 1).sum())
size = 3 * (nodes + inside)
h = (L / n)[owner]
station = lambda e, k: np.where(
    k == 0, a[e], np.where(k == n[e], b[e], nodes + begin[e] + k - 1)
)
left, right = station(owner, place), station(owner, place + 1)
at_left, at_right = place == 0, place == n[owner] - 1
c, s = cos[owner], sin[owner]


# Matrix that gives (z, slope, crossfall) at the end of some pieces.
def ends(rows, coef, target, node):
    """Rows of a sparse matrix from coefficients over (z, slope, crossfall)."""
    st, isnode, cc, ss = node
    z, u, w = coef
    r = np.repeat(rows, 3)
    col = (3 * st[:, None] + np.arange(3)).ravel()
    val = np.stack(
        [z, np.where(isnode, u * cc - w * ss, u), np.where(isnode, u * ss + w * cc, w)],
        1,
    ).ravel()
    return r, col, val


# Both ends of an edge shorter than a step share one plane. As a beam it would
# be so stiff that the rest of the system loses its precision.
chief, shift = np.arange(nodes), np.zeros((nodes, 2))
group = {}
for e in np.flatnonzero((L < 1.2) & ~hand)[np.argsort(L[(L < 1.2) & ~hand])]:
    p, q = chief[a[e]], chief[b[e]]
    if p == q:
        continue
    step = np.array([cos[e], sin[e]]) * L[e] + shift[a[e]] - shift[b[e]]
    one, two = group.get(p, [p]), group.get(q, [q])
    spots = np.concatenate([shift[one], shift[two] + step])
    if np.ptp(spots, axis=0).max() > 1.6:
        continue
    for v in two:
        chief[v] = p
        shift[v] += step
    group[p] = one + two
stay = np.arange(size)
lead = np.concatenate(
    [np.repeat(chief, 3) * 3 + np.tile(np.arange(3), nodes), stay[3 * nodes :]]
)
moved = np.flatnonzero(chief != np.arange(nodes))
share = sp.csr_matrix(
    (
        np.concatenate([np.ones(size), shift[moved, 0], shift[moved, 1]]),
        (
            np.concatenate([stay, 3 * moved, 3 * moved]),
            np.concatenate([lead, 3 * chief[moved] + 1, 3 * chief[moved] + 2]),
        ),
    ),
    (size, size),
)


def matrix(count, *parts):
    r, k, v = (np.concatenate(x) for x in zip(*parts))
    return sp.csr_matrix((v, (r, k)), (count, size)) @ share


ids, zero, one = np.arange(pieces), np.zeros(pieces), np.ones(pieces)
A, B = (left, at_left, c, s), (right, at_right, c, s)
both = lambda f, g: matrix(pieces, ends(ids, f, None, A), ends(ids, g, None, B))
# Curvature at both ends of each piece, and their combination for the energy.
curl = both((-6 / h**2, -4 / h, zero), (6 / h**2, -2 / h, zero))
curr = both((6 / h**2, 2 / h, zero), (-6 / h**2, 4 / h, zero))
bow, skew = 0.5 * (curl + curr), 0.5 * (curr - curl)
twist = both((zero, zero, -one / h), (zero, zero, one / h))
lean, rean = both((zero, zero, one), (zero, zero, zero)), both(
    (zero, zero, zero), (zero, zero, one)
)


def hermite(e, along, across, over):
    """Height of an edge at some metres from its start, as matrix rows."""
    k = np.clip((along / (L[e] / n[e])).astype(int), 0, n[e] - 1)
    step = L[e] / n[e]
    t = np.clip(along / step - k, 0, 1)
    f = t * t * (3 - 2 * t)
    m = np.arange(len(e))
    past = np.where(over < 0, over, 0), np.where(over > 0, over, 0)
    p = (1 - f, t * (1 - t) ** 2 * step + past[0], (1 - t) * across)
    q = (f, -t * t * (1 - t) * step + past[1], t * across)
    return matrix(
        len(e),
        ends(m, p, None, (station(e, k), k == 0, cos[e], sin[e])),
        ends(m, q, None, (station(e, k + 1), k + 1 == n[e], cos[e], sin[e])),
    )


ground = []
for k in range(4):
    along = (place + (k + 0.5) / 4) * h
    ground.append(hermite(owner, along, zero, zero))
ground = sp.vstack(ground).tocsr()
want = H.T.ravel()
# A deck only needs its ends and its clearances. A tunnel stays deep enough.
hold = np.where(lifted > 0, 0.02, np.where(lifted < 0, 0.2, np.where(span, 0.05, 1.0)))
hold = np.where(hand, 0, hold)
trust = np.tile(hold[owner] * h / 4, 4)
firm = np.tile(h / 4, 4)
side = np.tile(np.where(hand, 0, -np.sign(lifted))[owner], 4)

i1, i2 = couples[:, 0].astype(int) - 1, couples[:, 3].astype(int) - 1
join = hermite(i1, couples[:, 1] * L[i1], couples[:, 2], 0 * L[i1]) - hermite(
    i2, couples[:, 4] * L[i2], couples[:, 5], couples[:, 6]
)
u1, u2 = crossings[:, 0].astype(int) - 1, crossings[:, 2].astype(int) - 1
gap = hermite(u1, crossings[:, 1] * L[u1], 0 * L[u1], 0 * L[u1]) - hermite(
    u2, crossings[:, 3] * L[u2], 0 * L[u2], 0 * L[u2]
)
# Some layers on the map are the wrong way round. The ground knows better.
over = np.where(
    (crossings[:, 5] == 0) | (abs(crossings[:, 4]) > 1.5),
    np.sign(crossings[:, 4]),
    crossings[:, 5],
)
now = crossings[:, 4] * over
# Without room for a ramp both roads cross at the same height.
level = now < 1.5
need = np.where(level, 0, np.minimum(headroom - 0.3, np.maximum(now, headroom - 0.4)))
print("cruces al mismo nivel", int(level.sum()), "de", len(over), flush=True)

value = np.zeros(size)
known = np.zeros(size, bool)
v = fixed[:, 0].astype(int)
v = v[chief[v] == v]
fixed = fixed[np.isin(fixed[:, 0].astype(int), v)]
for k in range(3):
    value[3 * v + k] = fixed[:, k + 1]
    known[3 * v + k] = True
used = np.zeros(nodes, bool)
used[a] = used[b] = True
known[: 3 * nodes] |= np.repeat(~used | (chief != np.arange(nodes)), 3)
inner_hand = np.repeat(hand, n - 1)
known[3 * nodes :] |= np.repeat(inner_hand, 3)
# Inside a street with its own survey only the heights matter.
k = np.flatnonzero(hand[owner] & (place > 0))
row = 3 * left[k]
value[row] = (H[k - 1, 3] + H[k, 0]) / 2
value[row + 1] = (H[k, 0] - H[k - 1, 3]) / (h[k] / 4)
free = np.flatnonzero(~known)

stiff = ((wave / (2 * np.pi)) ** 4)[owner]
stiff = np.where(hand[owner], 0, stiff)
# A stiff road needs a firmer hold where another one joins it.
tie = 400 * couples[:, 7] * np.clip(np.maximum(wave[i1], wave[i2]) / 50, 1, None) ** 1.5
roll = (6 * (0.08 / tilt) ** 2)[owner] * np.where(hand[owner], 0, 1)
push = np.where(level, 200.0, 0.0)
base = stiff.copy()
diag = lambda x: sp.diags(x)
turns = 14
for turn in range(turns):
    t0 = time.time()
    K = (
        bow.T @ diag(stiff * h) @ bow
        + skew.T @ diag(stiff * h / 3) @ skew
        + twist.T @ diag(64 * roll * h) @ twist
        + lean.T @ diag(roll * h / 2) @ lean
        + rean.T @ diag(roll * h / 2) @ rean
        + ground.T @ diag(trust) @ ground
        + join.T @ diag(tie) @ join
        + gap.T @ diag(push) @ gap
    ).tocsc()
    rhs = ground.T @ (trust * want) + gap.T @ (push * need * over)
    rhs = rhs - K[:, known] @ value[known]
    M = K[free][:, free]
    d = 1 / np.sqrt(M.diagonal() + 1e-9)
    M = (sp.diags(d) @ (M + sp.eye(len(free)) * 1e-9) @ sp.diags(d)).tocsc()
    lu = splu(
        M,
        permc_spec="MMD_AT_PLUS_A",
        diag_pivot_thresh=0,
        options=dict(SymmetricMode=True),
    )
    value[free] = d * lu.solve(d * rhs[free])
    bend = np.maximum(abs(curl @ value), abs(curr @ value)) * radius[owner]
    lean_now = np.maximum(abs(lean @ value), abs(rean @ value)) / tilt[owner]
    room = (gap @ value) * over
    off = abs(ground @ value - want)[np.tile(hold[owner] >= 1, 4)]
    pick = ~hand[owner] & (chief[a] != chief[b])[owner]
    print(
        f"vuelta {turn + 1}: {time.time() - t0:.0f} s, curvas fuera de clase {(bend[pick] > 1.15).sum()},"
        f" la peor {bend[pick].max():.1f}, peraltes {(lean_now[~hand[owner]] > 1.15).sum()},"
        f" gálibos {((room < need - 0.15) & ~level).sum()}, terreno p50 {np.median(off):.2f} p99 {np.percentile(off, 99):.2f} >2 m {(off > 2).sum() / 4:.0f} max {off.max():.1f}",
        flush=True,
    )
    # Where the ground is far below or above, a tighter curve is better.
    apart = abs(ground @ value - want).reshape(4, -1).max(0) * (hold[owner] >= 1)
    loose = 1 + np.clip(apart - 0.8, 0, 2.4) * np.where(kind[owner] < 4, 0.25, 0.6)
    bend = bend / loose
    stiff *= np.where(bend > 1.02, np.clip(bend, 1, 4) ** 1.5, 1)
    stiff = np.minimum(stiff, base * 400)
    roll *= np.where(lean_now > 1.05, np.clip(lean_now, 1, 4) ** 1.5, 1)
    short = (room < need - 0.05) & ~level
    push = np.where(short, np.maximum(push * 4, 40.0), push)
    # Tunnels keep their ground above them, and decks theirs below.
    out = (ground @ value - want) * side
    trust = np.where(out > 0.2, np.minimum(trust * 3, 40 * firm), trust)

value = share @ value
value[: 3 * nodes].tofile(folder / "nodes.bin")
value[3 * nodes :].tofile(folder / "inner.bin")
