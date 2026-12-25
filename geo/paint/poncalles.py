"""Anchos y rayas largas por vía → core/paint.json (widths, axes)."""

import sys

sys.path.insert(0, "geo/paint")
from rayas import *
import json
from collections import defaultdict, Counter

hand = {
    int(edges[i - 1, 2])
    for i, e in E.items()
    if e[10] or (44300 <= e[1] <= 46900 and 9560 <= e[2] <= 12420)
}
lanes = lambda r: max(
    1, min(8, r[5] or ((2 if r[3] <= 1 else 1) if r[4] else (1 if r[3] == 8 else 2)))
)
raw = {}
for w, o in out.items():
    r = roads[w]
    if w in hand or r[3] in (0, 1, 8, 9, 10) or r[8]:
        continue
    if o["width"] and o["both"] >= 12 and o["iqr"] < 3.4:
        raw[w] = (o["width"], o["both"])
name = defaultdict(list)
for w, (v, n) in raw.items():
    r = roads[w]
    if r[1] or r[2]:
        name[(r[1] or r[2], r[3], bool(r[4]), r[10], lanes(r))].append((v, min(n, 150)))


def med(v):
    v = sorted(v)
    t = sum(n for _, n in v) / 2
    s = 0
    for a, n in v:
        s += n
        if s >= t:
            return a


group = {k: med(v) for k, v in name.items()}
W2 = {}
note = Counter()
for w, r in enumerate(roads):
    if w in hand or r[3] in (0, 1, 8, 9, 10) or r[3] >= 14 or r[6]:
        continue
    k = (r[1] or r[2], r[3], bool(r[4]), r[10], lanes(r))
    g = group.get(k)
    n = lanes(r)
    if w in raw:
        v, c = raw[w]
        t = min(1, c / 60)
        v = v if g is None or abs(v - g) > 1.6 else v * t + g * (1 - t)
        v = v if g is None else (v + g) / 2 if abs(v - g) < 0.9 else v
        note["medido"] += 1
    elif g is not None:
        v = g
        note["por su calle"] += 1
    else:
        note["sin medir"] += 1
        continue

    if n == 1 and not r[4] and v >= 4.8:
        n = 2
    lo, hi = (
        ((3.0, 6.6) if n == 1 else (2.8 * n, 4.2 * n))
        if r[4]
        else (
            (3.2, 4.7)
            if n == 1
            else (
                (5.0 if r[3] < 6 else 4.8 if v >= 4.2 else 4.2, 9.0)
                if n == 2
                else (2.75 * n, 4.0 * n)
            )
        )
    )
    W2[w] = round(max(lo, min(hi, v)) * 10)
import glob

TZ = {}
[TZ.update(json.load(open(f))) for f in glob.glob(".cache/orto/tz?.json")]
ax = []
cnt = Counter()
for w in out:
    r = roads[w]
    if w in hand or r[3] in (0, 1, 8, 9, 10):
        continue
    m = marks(w)
    if not m or m[5] < 20:
        continue
    c, _, a, b, s, n = m
    wd = out[w]["width"]
    main = r[3] < 5 or r[3] > 8
    t = TZ.get(str(w))
    if r[4]:
        cc = 0
    elif (
        t
        and wd > 4.4
        and c >= 0.3
        and t[2] >= 0.78
        and t[1] < (0.5 if c >= 0.4 and t[2] >= 0.84 else 0.25)
    ):
        cc = 3
    elif (
        t
        and wd > 4.8
        and c >= (0.2 if r[3] < 5 else 0.25)
        and t[1] >= 0.45
        and 0.3 <= t[2] < 0.8
    ):
        cc = 2
    elif c < 0.09:
        cc = 1
    else:
        cc = 0
    ee = 3 if r[3] < 6 or r[3] > 8 else 0
    if ee:
        ee = (
            3 if min(a, b) > 0.12 and max(a, b) > 0.24 else 1 if max(a, b) < 0.13 else 0
        )
    if cc or ee:
        ax += [w, cc, ee]
        cnt[("D" if not r[4] else "U", r[3], cc, ee)] += 1
D = json.load(open("core/paint.json"))
D["widths"] = [v for w in sorted(W2) for v in (w, W2[w])]
D["axes"] = ax
json.dump(D, open("core/paint.json", "w"), separators=(",", ":"))
print(
    dict(note),
    "rayas",
    len(ax) // 3,
    "central",
    Counter(ax[1::3]),
    "borde",
    Counter(ax[2::3]),
)
for t in (2, 3, 4, 5, 6):
    v = [W2[w] / 10 for w in W2 if roads[w][3] == t]
    print(t, len(v), np.percentile(v, [10, 50, 90]))
