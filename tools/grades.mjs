// Smooth the impossible slopes of the terrain model along every road and find
// the bridges that the map lacks. Run tools/levels.mjs and
// tools/joints.mjs afterwards.
// Usage: node --import tsx tools/grades.mjs [--check] [--list]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
// These corrections come before the alignment, which is solved from them.
process.env.JD_PLAIN = "1";
const { net, binary } = await import("../tests/network-fixture.ts");
const { Relief } = await import("../core/relief.ts");
const { Levels } = await import("../core/levels.ts");
const { width } = await import("../core/network.ts");
const { bridge, stations } = await import("../core/grades.ts");
const { survey } = await import("../core/paint.ts");
const { measured, surveyed } = await import("../core/pavements.ts");
const file = "core/grades.json";
net.relief = new Relief(
  JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
);
for (const f of readdirSync("public/relief"))
  if (f.endsWith(".bin"))
    net.relief.install(
      f,
      new Uint8Array(gunzipSync(readFileSync("public/relief/" + f))),
    );
// The untouched ground.
net.levels = new Levels(net, [], new Map());
const at = (p) => net.height(p.x, p.z);
const total = net.edges.length / 3,
  // The map as it comes, without the bridges added by an earlier run.
  base = survey(
    {
      data: JSON.parse(new TextDecoder().decode(binary("network"))),
      controls: new Map(),
      shifted: new Map(),
      wide: new Map(),
    },
    new Int32Array(binary("positions")),
    new Uint32Array(binary("edges")),
  )[1],
  known = new Set();
net.edges.set(base);
net.profileStructures();
const { open, over } = uncovered();
// Two decks of the junction of Agaete that the map cuts short. The slip roads
// below pass right where the embankment would be.
over.push(201482, 213213);
// The map begins these tunnels in the middle of the road above them: Camino
// Llanos de Parra under GC-2 and a slip road of Avenida Marítima. Their last
// stretch goes under a roof too.
const roofs = [43019, 79881];
bridge(net, over, open, roofs);
for (let i = 1; i <= total; i++) if (net.way(i)[8]) known.add(i);
// Slope that a road of each class keeps to, and the most it may have where the
// whole hill is steeper than that.
const usual = (kind) =>
    [0.07, 0.08, 0.11, 0.13, 0.16, 0.21, 0.21, 0.21, 0.27][kind] ??
    (kind < 11 ? 0.09 : kind < 14 ? 0.12 : 0.3),
  hill = (kind) =>
    [0.07, 0.08, 0.14, 0.17, 0.24, 0.3, 0.3, 0.3, 0.38][kind] ??
    (kind < 11 ? 0.1 : kind < 14 ? 0.15 : 0.45);
// More metres of fill than this are a bridge.
const fill = (kind) => (kind === 8 ? 6 : 4.5);
// Corrections below this are not worth moving the ground.
const slack = 0.1;

const ground = new Map();
const heightAt = (v) => {
  let h = ground.get(v);
  if (h === undefined) ground.set(v, (h = at(net.node(v))));
  return h;
};
// General slope of the street, over some 60 metres each way.
const slopes = new Map();
const steepest = (i) => {
  let limit = slopes.get(i);
  if (limit !== undefined) return limit;
  const [kind, id] = [net.way(i)[3], net.way(i)[0]];
  let length = net.len(i);
  const reach = (e) => {
    let far = 0;
    for (let n = 0; n < 40 && far < 60; n++) {
      const next = net.levels
        .around(net.to(e))
        .find((j) => j !== -e && net.way(j)[0] === id);
      if (!next) break;
      e = next;
      far += net.len(e);
    }
    length += far;
    return heightAt(net.to(e));
  };
  const rise = Math.abs(reach(i) - reach(-i));
  limit = Math.max(
    usual(kind),
    Math.min(hill(kind), length < 40 ? 0 : (1.25 * rise) / length + 0.03),
  );
  slopes.set(i, limit);
  return limit;
};
const inner = new Map();
const samples = (i, n) => {
  let list = inner.get(i);
  if (!list) {
    list = [];
    for (let k = 1; k < n; k++) {
      const p = net.point(i, k / n);
      list.push([at(p), surveyed(net, i, p) ? 0 : 1]);
    }
    inner.set(i, list);
  }
  return list;
};

function solve(viaducts, rounds) {
  const bridged = (i) => known.has(i) || viaducts.has(i);
  // Stations: height of the ground, and whether it holds them (0 fixed, 1 on
  // the ground, 2 in the air).
  const H = [],
    kind = [],
    where = new Map(),
    lines = new Map(),
    ea = [],
    eb = [],
    lim = [];
  const node = (v, i) => {
    let n = where.get(v);
    if (n === undefined) {
      where.set(v, (n = H.length));
      H.push(heightAt(v));
      kind.push(2);
    }
    if (i) kind[n] = Math.min(kind[n], surveyed(net, i, net.node(v)) ? 0 : 1);
    return n;
  };
  for (let i = 1; i <= total; i++) {
    const l = net.len(i),
      slope = steepest(i);
    if (l < 0.05) continue;
    if (bridged(i)) {
      ea.push(node(net.from(i), 0));
      eb.push(node(net.to(i), 0));
      lim.push(slope * l);
      continue;
    }
    const n = stations(l),
      list = [node(net.from(i), i)];
    for (const [h, free] of samples(i, n)) {
      list.push(H.length);
      H.push(h);
      kind.push(free);
    }
    list.push(node(net.to(i), i));
    lines.set(i, list);
    for (let k = 0; k < n; k++) {
      ea.push(list[k]);
      eb.push(list[k + 1]);
      lim.push((slope * l) / n);
    }
  }
  const N = H.length,
    M = ea.length;
  const index = (a, b, size, m) => {
    const first = new Int32Array(size + 1);
    for (let e = 0; e < m; e++) {
      if (a[e] >= 0) first[a[e] + 1]++;
      if (b[e] >= 0) first[b[e] + 1]++;
    }
    for (let i = 0; i < size; i++) first[i + 1] += first[i];
    const list = new Int32Array(first[size]),
      put = first.slice();
    for (let e = 0; e < m; e++) {
      if (a[e] >= 0) list[put[a[e]]++] = e;
      if (b[e] >= 0) list[put[b[e]]++] = e;
    }
    return [first, list];
  };
  const [first, touch] = index(ea, eb, N, M);
  // Highest profile below the ground and lowest one above it. Where they
  // agree with the ground nothing has to move.
  const envelope = (sign) => {
    const h = Float64Array.from(H, (v, i) =>
      kind[i] === 2 ? Infinity : sign * v,
    );
    let queue = [];
    for (let i = 0; i < N; i++) if (kind[i] !== 2) queue.push(i);
    const waiting = new Uint8Array(N);
    while (queue.length) {
      const next = [];
      for (const v of queue) {
        waiting[v] = 0;
        for (let k = first[v]; k < first[v + 1]; k++) {
          const e = touch[k],
            w = ea[e] === v ? eb[e] : ea[e],
            c = h[v] + lim[e];
          if (c > h[w] - 1e-6) continue;
          h[w] = c;
          if (!waiting[w]) {
            waiting[w] = 1;
            next.push(w);
          }
        }
      }
      queue = next;
    }
    return h;
  };
  const below = envelope(1),
    above = envelope(-1).map((v) => -v);
  const place = new Int32Array(N).fill(-1),
    ids = [];
  const take = (i) => {
    place[i] = ids.length;
    ids.push(i);
  };
  for (let i = 0; i < N; i++)
    if (kind[i] === 1 && Math.abs(below[i] - above[i]) > 0.05) take(i);
  for (let q = [...ids]; q.length;) {
    const next = [];
    for (const v of q)
      for (let k = first[v]; k < first[v + 1]; k++) {
        const e = touch[k],
          w = ea[e] === v ? eb[e] : ea[e];
        if (kind[w] !== 2 || place[w] >= 0) continue;
        take(w);
        next.push(w);
      }
    q = next;
  }
  // Least total change that respects every slope (ADMM, with weights that
  // turn the squares into nearly absolute values: few stations move a lot
  // rather than many a little).
  const used = [];
  for (let e = 0; e < M; e++)
    if (place[ea[e]] >= 0 || place[eb[e]] >= 0) used.push(e);
  const n = ids.length,
    m = used.length,
    a = Int32Array.from(used, (e) => place[ea[e]]),
    b = Int32Array.from(used, (e) => place[eb[e]]),
    fa = Float64Array.from(used, (e) => H[ea[e]]),
    fb = Float64Array.from(used, (e) => H[eb[e]]),
    l = Float64Array.from(used, (e) => lim[e]),
    h = Float64Array.from(ids, (i) =>
      kind[i] === 2
        ? Number.isFinite(below[i] + above[i])
          ? (below[i] + above[i]) / 2
          : H[i]
        : H[i],
    ),
    x = h.slice(),
    w = Float64Array.from(ids, (i) => (kind[i] === 2 ? 1e-4 : 1)),
    z = new Float64Array(m),
    u = new Float64Array(m),
    [from, inc] = index(a, b, n, m);
  for (let round = 0; round < rounds; round++) {
    for (let e = 0; e < m; e++) {
      const v =
        (b[e] < 0 ? fb[e] : x[b[e]]) - (a[e] < 0 ? fa[e] : x[a[e]]) + u[e];
      z[e] = Math.max(-l[e], Math.min(l[e], v));
      u[e] = v - z[e];
    }
    for (let pass = 0; pass < 3; pass++)
      for (let c = 0; c < n; c++) {
        const i = pass % 2 ? n - 1 - c : c;
        let sum = w[i] * h[i],
          k = w[i];
        for (let p = from[i]; p < from[i + 1]; p++) {
          const e = inc[p],
            t = z[e] - u[e];
          sum +=
            b[e] === i
              ? (a[e] < 0 ? fa[e] : x[a[e]]) + t
              : (b[e] < 0 ? fb[e] : x[b[e]]) - t;
          k++;
        }
        x[i] = sum / k;
      }
    if (round % 100 === 99 && round < 800)
      for (let i = 0; i < n; i++)
        if (kind[ids[i]] === 1) w[i] = 1 / (Math.abs(x[i] - h[i]) + 0.3);
  }
  const res = new Map();
  for (const [i, list] of lines) {
    if (!list.some((v) => place[v] >= 0)) continue;
    res.set(
      i,
      list.map((v) => ({ ground: H[v], h: place[v] < 0 ? H[v] : x[place[v]] })),
    );
  }
  return res;
}

// Tunnels that the map draws where the terrain has no ground to cover them.
// Those under a building stay as they are. The rest are streets in the open,
// and a road that passes over them needs a bridge.
function uncovered() {
  const tiles = new Map(),
    ways = new Map(),
    found = new Map(),
    open = [],
    over = new Set();
  const tile = (x, z) => {
    const k = Math.floor(x / 1000) + "_" + Math.floor(z / 1000);
    if (!tiles.has(k))
      tiles.set(
        k,
        net.meta.files["tiles/" + k + ".gz"]
          ? JSON.parse(new TextDecoder().decode(binary("tiles/" + k)))
          : [],
      );
    return tiles.get(k);
  };
  const built = ({ x, z }) =>
    tile(x, z).some((r) => {
      const n = (r.length - 1) / 2;
      let odd = false;
      for (let k = 0, m = n - 1; k < n; m = k++) {
        const [ax, az, bx, bz] = [
          r[1 + 2 * k],
          r[2 + 2 * k],
          r[1 + 2 * m],
          r[2 + 2 * m],
        ].map((v) => v / 10);
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax)
          odd = !odd;
      }
      return odd;
    });
  for (let i = 1; i <= total; i++) {
    const way = net.way(i),
      deck = net.decks.get(i),
      l = net.len(i);
    if (way[8] >= 0 || !deck || l < 0.05 || net.gc23.byEdge.has(i)) continue;
    const n = Math.max(1, Math.round(l / 2));
    let bare = 0,
      hanging = 0,
      inside = 0;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        p = net.point(i, t);
      const cover = at(p) - deck[0] - (deck[1] - deck[0]) * t;
      if (cover > 3.6) continue;
      if (cover < -1) hanging += l / n;
      bare += l / n;
      if (built(p)) inside += l / n;
    }
    const item = ways.get(way[0]) ?? {
      length: 0,
      bare: 0,
      hanging: 0,
      edges: [],
    };
    item.length += l;
    item.bare += bare;
    item.hanging += hanging;
    if (inside < 0.2 * l) item.edges.push(i);
    ways.set(way[0], item);
  }
  for (const [id, { length, bare, hanging, edges }] of ways) {
    // A short tunnel does not cross the air above a valley either.
    if (bare < 0.6 * length && (length > 400 || hanging < 0.1 * length))
      continue;
    const above = new Set();
    for (const i of edges) {
      const l = net.len(i),
        mine = [net.from(i), net.to(i)];
      for (let s = 1; s < l; s += 2) {
        const p = net.point(i, s / l);
        for (const j of net.near(p.x, p.z, 12)) {
          const e = Math.abs(j);
          if (net.way(e)[8] || net.way(e)[0] === id) continue;
          if (mine.includes(net.from(e)) || mine.includes(net.to(e))) continue;
          if (net.project(p, e).d < 1.2) above.add(e);
        }
      }
    }
    // Under a street on the ground it is a real underpass, which gets its
    // trench from tools/levels.mjs. GC-3 has no room for one below GC-2.
    if (above.size && id !== 960845466) continue;
    found.set(id, { edges, above });
  }
  // A slip road that joins a tunnel below the ground goes down with it.
  for (let last = -1; last !== found.size;) {
    last = found.size;
    for (const [id, { edges }] of found)
      if (
        edges.some(
          (i) =>
            net.way(i)[3] > 8 &&
            net.way(i)[3] < 14 &&
            [net.from(i), net.to(i)].some((v) =>
              net.levels
                .around(v)
                .some(
                  (j) =>
                    net.way(j)[8] < 0 &&
                    net.way(j)[0] !== id &&
                    !found.has(net.way(j)[0]),
                ),
            ),
        )
      )
        found.delete(id);
  }
  for (const { edges, above } of found.values()) {
    open.push(...edges);
    for (const e of above) over.add(e);
  }
  open.sort((a, b) => a - b);
  return { open, over: [...over] };
}

// A road under a bridge of the map is not a viaduct itself.
const beneath = () => {
  const res = new Set();
  for (let i = 1; i <= total; i++) {
    if (!known.has(i) || net.way(i)[8] <= 0) continue;
    const p = net.segment(i),
      dx = p.b.x - p.a.x,
      dz = p.b.z - p.a.z,
      ends = [net.from(i), net.to(i)],
      c = net.point(i, 0.5);
    for (const j of net.near(c.x, c.z, net.len(i) / 2 + 1)) {
      if (net.way(j)[8]) continue;
      if (ends.includes(net.from(j)) || ends.includes(net.to(j))) continue;
      const q = net.segment(j),
        ex = q.b.x - q.a.x,
        ez = q.b.z - q.a.z,
        det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-6) continue;
      const t = ((q.a.x - p.a.x) * ez - (q.a.z - p.a.z) * ex) / det,
        u = ((q.a.x - p.a.x) * dz - (q.a.z - p.a.z) * dx) / det;
      if (t > 0 && t < 1 && u > 0 && u < 1) res.add(j);
    }
  }
  return res;
};
const viaducts = new Set(),
  banned = beneath();
let profiles, moves;
// Metres to add at each station of the streets on the ground.
const apply = () => {
  moves = new Map();
  for (const [i, list] of profiles) {
    if (viaducts.has(i)) continue;
    const values = list.map((p) => {
      const d = p.h - p.ground;
      return Math.sign(d) * Math.max(0, Math.abs(d) - slack);
    });
    if (values.some((v) => Math.abs(v) >= 0.05)) moves.set(i, values);
  }
  net.edges.set(base);
  bridge(net, [...over, ...viaducts], open, roofs);
  net.levels = new Levels(net, [], moves);
  net.profileStructures();
};
const last = 6;
for (let round = 0; round <= last; round++) {
  profiles = solve(viaducts, round < last ? 300 : 1000);
  if (round === last) break;
  const wanted = new Map();
  for (const [i, list] of profiles) {
    if (banned.has(i)) continue;
    if (list.some((p) => p.h - p.ground > fill(net.way(i)[3])))
      wanted.set(i, list);
  }
  for (const i of wanted.keys()) viaducts.add(i);
  apply();
  // A straight deck that would go through a hill is no bridge.
  let out = 0;
  for (const [i, list] of wanted) {
    const [a, b] = net.decks.get(i),
      n = list.length - 1;
    if (
      list.every((p, k) => {
        const deck = a + ((b - a) * k) / n;
        return p.h - deck < 2.5 && p.ground - deck < 3;
      })
    )
      continue;
    viaducts.delete(i);
    banned.add(i);
    out++;
  }
  console.log(
    "vuelta",
    round + 1,
    "viaductos nuevos",
    wanted.size - out,
    "descartados",
    out,
  );
  if (!wanted.size) round = last - 1;
}
apply();
// Bumps of the terrain model that a car would feel at the speed of the road.
// The stations move the least that keeps the vertical acceleration low.
function even() {
  const X = [],
    free = [],
    where = new Map(),
    lines = new Map(),
    rows = [];
  // Height of the street itself. The ground there may also carry the ramp of
  // another one that passes above.
  const add = (p, move, fixed) => {
    X.push(at(p) - net.levels.at(p.x, p.z) + move);
    free.push(fixed ? 0 : 1);
    return X.length - 1;
  };
  const node = (v) => {
    let n = where.get(v);
    if (n === undefined) {
      const p = net.node(v),
        out = net.levels.around(v),
        ends = out
          .filter((j) => moves.has(Math.abs(j)) && !net.way(j)[8])
          .map((j) => moves.get(Math.abs(j)).at(j > 0 ? 0 : -1));
      const fixed = out.some(
        (j) => net.way(j)[8] || surveyed(net, Math.abs(j), p),
      );
      const move = ends.length ? ends.reduce((a, b) => a + b) / ends.length : 0;
      where.set(v, (n = add(p, move, fixed)));
    }
    return n;
  };
  const drivable = (i) => {
    const r = net.way(i);
    return !r[8] && r[3] !== 8 && r[3] < 14 && net.len(i) >= 0.05;
  };
  // Largest gap between a station and the line that joins its neighbours.
  const bend = (i) => {
    const kind = net.way(i)[3],
      v = Math.max(20, net.way(i)[7] || 50) / 3.6,
      main = kind < 5 || kind > 8;
    return Math.min(main ? 0.03 : 0.05, (main ? 2.2 : 4.5) / v ** 2) / 2;
  };
  for (let i = 1; i <= total; i++) {
    if (!drivable(i)) continue;
    const l = net.len(i),
      n = stations(l),
      own = moves.get(i),
      list = [node(net.from(i))];
    for (let k = 1; k < n; k++) {
      const p = net.point(i, k / n);
      list.push(add(p, own ? own[k] : 0, surveyed(net, i, p)));
    }
    list.push(node(net.to(i)));
    lines.set(i, list);
    for (let k = 1; k < n; k++)
      rows.push([list[k - 1], list[k], list[k + 1], l / n, l / n, bend(i)]);
  }
  // The same street on both sides of a node.
  for (const [v, n] of where) {
    const out = net.levels.around(v).filter((j) => lines.has(Math.abs(j)));
    for (const [k, i] of out.entries())
      for (const j of out.slice(k + 1)) {
        if (net.way(i)[0] !== net.way(j)[0] && out.length > 2) continue;
        const [a, b] = [i, j].map((e) => {
          const list = lines.get(Math.abs(e));
          return [
            e > 0 ? list[1] : list.at(-2),
            net.len(e) / (list.length - 1),
          ];
        });
        if (a[1] < 1 || b[1] < 1) continue;
        rows.push([a[0], n, b[0], a[1], b[1], Math.min(bend(i), bend(j))]);
      }
  }
  const before = X.slice();
  for (let round = 0; round < 400; round++) {
    let moved = 0;
    for (const [a, k, b, da, db, c] of rows) {
      const u = db / (da + db),
        gap = X[k] - X[a] * u - X[b] * (1 - u),
        room = Math.max(0.03, c * da * db),
        excess = gap - Math.max(-room, Math.min(room, gap));
      if (Math.abs(excess) < 0.004) continue;
      const sum = free[k] + free[a] * u * u + free[b] * (1 - u) ** 2;
      if (!sum) continue;
      const step = excess / sum;
      X[k] -= free[k] * step;
      X[a] += free[a] * u * step;
      X[b] += free[b] * (1 - u) * step;
      moved++;
    }
    if (!moved) break;
  }
  let streets = 0;
  for (const [i, list] of lines) {
    const extra = list.map((n) => X[n] - before[n]);
    if (!extra.some((v) => Math.abs(v) >= 0.05)) continue;
    const old = moves.get(i);
    moves.set(
      i,
      extra.map((v, k) => (old ? old[k] : 0) + v),
    );
    streets++;
  }
  console.log("calles alisadas", streets);
  net.levels = new Levels(net, [], moves);
  net.profileStructures();
}
even();
// The ground that sticks out of a deck between its ends goes down with it.
let trimmed = 0;
const trims = new Map();
// A street that passes below keeps its height. tools/levels.mjs lowers it.
const passes = (i, p) => {
  const half = width(net.way(i)) / 2 + 10;
  for (const j of net.near(p.x, p.z, half + 8)) {
    if (net.way(j)[8] || net.len(j) < 0.1) continue;
    const ends = [net.from(j), net.to(j)];
    const { t, d } = net.project(p, j),
      side = width(net.way(j)) / 2;
    if (ends.includes(net.from(i)) || ends.includes(net.to(i))) {
      // One that forks from the bridge keeps its height beside it too.
      if (t > 0.02 && t < 0.98 && d < half - 10 + side) return true;
      continue;
    }
    if (d < half + side) return true;
  }
  return false;
};
for (let i = 1; i <= total; i++) {
  if (net.way(i)[8] <= 0) continue;
  const l = net.len(i),
    n = stations(l),
    [a, b] = net.decks.get(i);
  const inner = (v) => net.levels.around(v).every((j) => net.way(j)[8] > 0);
  const start = inner(net.from(i)) ? 9 : 0,
    end = inner(net.to(i)) ? 9 : 0;
  const values = Array.from({ length: n + 1 }, (_, k) => {
    const s = (k * l) / n,
      p = net.point(i, k / n),
      room = Math.min(0.45, (start + s) * 0.08, (end + l - s) * 0.08);
    const h = Math.min(0, a + ((b - a) * k) / n - room - at(p));
    return h < -0.05 && !surveyed(net, i, p) && !passes(i, p) ? h : 0;
  });
  if (!values.some((v) => v < -0.05)) continue;
  trimmed++;
  // The embankments that reach under the deck are part of its ground. The
  // stretches that stay as they are must not hold the streets below.
  trims.set(
    i,
    values.map((h, k) => {
      if (!h && !values[k - 1] && !values[k + 1]) return 0;
      const p = net.point(i, k / n);
      return h + net.levels.at(p.x, p.z);
    }),
  );
}
for (const [i, values] of trims) moves.set(i, values);
console.log("tableros con terreno rebajado", trimmed);
// Streets on uneven ground: some place of the carriageway is this far from the
// straight line between two stations.
const uneven = 0.22;
const own = new Set();
for (let i = 1; i <= total; i++) {
  const r = net.way(i),
    l = net.len(i);
  if (r[8] || r[3] === 8 || r[3] > 13 || l < 1) continue;
  if (surveyed(net, i, net.point(i, 0.5))) continue;
  const n = stations(l),
    { a, b, yaw } = net.segment(i),
    H = (t, q = 0) =>
      net.surfaceHeight(
        a.x + (b.x - a.x) * t - Math.sin(yaw) * q,
        a.z + (b.z - a.z) * t + Math.cos(yaw) * q,
      ),
    line = Array.from({ length: n + 1 }, (_, k) => H(k / n)),
    half = (width(r) / 2) * 0.8;
  let rough = false;
  for (let d = 0; d <= l && !rough; d += 2) {
    const s = (d / l) * n,
      k = Math.min(n - 1, Math.floor(s)),
      h = line[k] + (line[k + 1] - line[k]) * (s - k);
    rough = [-half, 0, half].some((q) => Math.abs(H(d / l, q) - h) > uneven);
  }
  if (rough) own.add(i);
}
const steps = [],
  cm = [],
  changed = [];
let previous = 0,
  metres = 0,
  high = 0;
for (const [i, values] of [...moves].sort((a, b) => a[0] - b[0])) {
  let step = i - previous;
  for (; step >= 65535; step -= 65535) steps.push(65535);
  steps.push(step);
  previous = i;
  for (const v of values) cm.push(Math.round(v * 100));
  metres += net.len(i);
  const most = Math.max(...values.map(Math.abs));
  if (most > 5) high++;
  changed.push([most, i, net.way(i)[1] || net.way(i)[2] || "-"]);
}
const firm = [];
let latest = 0;
for (const i of [...own].sort((a, b) => a - b)) {
  let step = i - latest;
  for (; step >= 65535; step -= 65535) firm.push(65535);
  firm.push(step);
  latest = i;
}
const pack = (typed) => Buffer.from(typed.buffer).toString("base64");
const text =
  JSON.stringify({
    total,
    viaducts: [...over, ...viaducts].sort((a, b) => a - b),
    open,
    roofs,
    steps: pack(Uint16Array.from(steps)),
    cm: pack(Int16Array.from(cm)),
    firm: pack(Uint16Array.from(firm)),
  }) + "\n";
console.log({
  tramos: changed.length,
  km: Math.round(metres / 1000),
  estaciones: cm.length,
  "tramos con rasante propia": firm.length,
  "tramos con más de 5 m": high,
  viaductos: viaducts.size,
  "túneles abiertos": open.length,
  "metros de viaducto": Math.round(
    [...viaducts].reduce((s, i) => s + net.len(i), 0),
  ),
  KB: Math.round(text.length / 1024),
});
if (process.argv.includes("--list")) {
  for (const [d, i, name] of changed.sort((a, b) => b[0] - a[0]).slice(0, 25))
    console.log(d.toFixed(1), i, name, JSON.stringify(net.point(i, 0.5)));
}
if (process.argv.includes("--check")) {
  if (text !== readFileSync(file, "utf8")) {
    console.error("core/grades.json no coincide");
    process.exit(1);
  }
} else writeFileSync(file, text);
