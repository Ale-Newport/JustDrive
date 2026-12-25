// Look for places of the whole island where the map is badly built: streets
// that cross without a junction, buildings on the roadway, carriageways that
// overlap, spikes, traps without a legal way out, roads in the sea.
// Usage: node --import tsx tools/audit-map.mjs [--check] [--list=kind] [--json=file]
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { gunzipSync } from "node:zlib";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";

const { net } = await import("../tests/network-fixture.ts");
const { Relief } = await import("../core/relief.ts");
const { angle, lanes, nameOf, width } = await import("../core/network.ts");
const { Towns } = await import("../core/towns.ts");
const { measured } = await import("../core/pavements.ts");
const total = net.edges.length / 3;
const option = (name) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];

// Most of each kind that may remain. The rest are checked by hand.
const allowed = JSON.parse(
  existsSync("tools/audit-map.json")
    ? readFileSync("tools/audit-map.json", "utf8")
    : "{}",
);

const loadGround = () => {
  net.relief = new Relief(
    JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
  );
  for (const f of readdirSync("public/relief"))
    if (f.endsWith(".bin"))
      net.relief.install(
        f,
        new Uint8Array(gunzipSync(readFileSync("public/relief/" + f))),
      );
  net.profileStructures();
};

const inside = (ring, x, z) => {
  let odd = false;
  for (let k = 0, j = ring.length - 2; k < ring.length; j = k, k += 2) {
    const [ax, az, bx, bz] = [ring[k], ring[k + 1], ring[j], ring[j + 1]];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax)
      odd = !odd;
  }
  return odd;
};

const vehicular = (i) => net.way(i)[3] !== 15;

// Two streets that cross at the same height, without a common node.
function crossings(i, add) {
  const p = net.segment(i),
    [a, b] = [net.from(i), net.to(i)];
  const dx = p.b.x - p.a.x,
    dz = p.b.z - p.a.z,
    l = net.len(i);
  if (l < 0.5) return;
  const mx = (p.a.x + p.b.x) / 2,
    mz = (p.a.z + p.b.z) / 2;
  for (const j of net.near(mx, mz, l / 2 + 2)) {
    if (j <= i || net.len(j) < 0.5) continue;
    const c = net.from(j),
      d = net.to(j);
    if (c === a || c === b || d === a || d === b) continue;
    const q = net.segment(j),
      ex = q.b.x - q.a.x,
      ez = q.b.z - q.a.z,
      k = dx * ez - dz * ex;
    if (Math.abs(k) < 1e-6) continue;
    const t = ((q.a.x - p.a.x) * ez - (q.a.z - p.a.z) * ex) / k,
      u = ((q.a.x - p.a.x) * dz - (q.a.z - p.a.z) * dx) / k;
    if (t <= 0.001 || t >= 0.999 || u <= 0.001 || u >= 0.999) continue;
    const at = { x: p.a.x + t * dx, z: p.a.z + t * dz },
      gap = net.roadHeight(at, i) - net.roadHeight(at, j);
    if (Math.abs(gap) < 3.4)
      add(
        "cruce",
        i,
        at,
        `${j} ${nameOf(net.way(j))} desnivel ${gap.toFixed(2)}`,
      );
  }
}

// Opposite carriageways whose roadways overlap.
function overlaps(i, add) {
  const r = net.way(i);
  if (!r[4] || r[9] || net.len(i) < 8 || r[3] > 13) return;
  const m = net.point(i, 0.5),
    c = Math.cos(m.yaw),
    s = Math.sin(m.yaw),
    half = width(r) / 2;
  for (const j of net.near(m.x, m.z, 14)) {
    if (j === i || !net.way(j)[4] || net.way(j)[9] || net.len(j) < 8) continue;
    const o = net.project(m, j);
    if (o.t <= 0.02 || o.t >= 0.98) continue;
    if (Math.cos(net.segment(j).yaw - m.yaw) > -0.96) continue;
    const p = net.point(j, o.t),
      q = (p.z - m.z) * c - (p.x - m.x) * s;
    const over = half + width(net.way(j)) / 2 - Math.abs(q);
    if (over < 1 || Math.abs(net.roadHeight(m, i) - net.roadHeight(m, j)) > 2)
      continue;
    // They have to open somewhere: close to the nose it is normal.
    if (net.halves(i, 0.5 * net.len(i)) !== undefined) continue;
    add("solape", i, m, `${j} ${nameOf(net.way(j))} ${over.toFixed(1)} m`);
    return;
  }
}

function profile(i, add) {
  const l = net.len(i),
    r = net.way(i);
  if (l < 0.02) return;
  const n = Math.max(2, Math.ceil(l / 4)),
    main = r[3] < 8 || (r[3] > 8 && r[3] < 14);
  const h = Array.from({ length: n + 1 }, (_, k) => {
    const p = net.point(i, k / n);
    return { p, h: net.roadHeight(p, i) };
  });
  for (let k = 1; k <= n; k++) {
    const grade = Math.abs(h[k].h - h[k - 1].h) / (l / n);
    if (l > 3 && grade > (main ? 0.33 : 0.5)) {
      add("rampa", i, h[k].p, (100 * grade).toFixed(0) + " %");
      break;
    }
  }
  if (h.some((v) => !Number.isFinite(v.h))) add("cota", i, h[0].p, "sin cota");
  const deck = net.alignment.lifted(i) || net.decks.has(i);
  // The ramps of the underpasses by the sea go below it on dry land.
  if (!deck && h.every((v) => net.relief.height(v.p.x, v.p.z) < 0.4))
    add("mar", i, h[0].p, h[0].h.toFixed(2) + " m");
}

// A vertex that goes back over the same way it came.
function spikes(i, add) {
  if (net.len(i) < 0.3) return;
  for (const e of net.way(i)[4] ? [i] : [i, -i]) {
    const next = net.choices(e).filter((j) => Math.abs(j) !== Math.abs(e));
    if (next.length !== 1) continue;
    const j = next[0],
      bend = Math.abs(angle(net.segment(j).yaw - net.segment(e).yaw));
    if (bend > 2.62 && Math.min(net.len(e), net.len(j)) < 25)
      add(
        "pico",
        i,
        net.node(net.to(e)),
        `${j} ${Math.round((bend * 180) / Math.PI)}° ${net.len(e).toFixed(1)} y ${net.len(j).toFixed(1)} m`,
      );
  }
}

function signs(i, add) {
  const r = net.way(i);
  if (r[7] > 120 || (r[7] && r[7] < 10))
    add("limite", i, net.point(i, 0.5), r[7] + " km/h");
  if ((r[3] === 6 || r[3] === 7) && r[7] > 60)
    add("limite", i, net.point(i, 0.5), r[7] + " km/h en calle residencial");
  // The widest roundabouts have no lanes painted, only 11 or 12 m of roadway.
  if (r[6] && (r[6] < 22 || r[6] / 10 / lanes(r) > (r[9] ? 12.5 : 9)))
    add("ancho", i, net.point(i, 0.5), `${r[6] / 10} m, ${lanes(r)} carriles`);
}

// Buildings on the roadway, from both sources.
function buildings(keys, add) {
  const check = (row, source) => {
    const ring = Array.from(row.slice(1), (v) => v / 10);
    let [minX, minZ, maxX, maxZ] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < ring.length; k += 2) {
      minX = Math.min(minX, ring[k]);
      maxX = Math.max(maxX, ring[k]);
      minZ = Math.min(minZ, ring[k + 1]);
      maxZ = Math.max(maxZ, ring[k + 1]);
    }
    const mx = (minX + maxX) / 2,
      mz = (minZ + maxZ) / 2;
    if (measured({ x: mx, z: mz })) return;
    const reach = Math.hypot(maxX - minX, maxZ - minZ) / 2 + 3;
    let worst;
    for (const i of net.near(mx, mz, reach)) {
      const r = net.way(i);
      if (!vehicular(i) || r[8] || net.alignment.lifted(i)) continue;
      const l = net.len(i),
        half = Math.max(0.9, Math.min(width(r) / 2 - 0.5, 4));
      if (l < 0.3) continue;
      const n = Math.max(1, Math.ceil(l / 1.5));
      let metres = 0,
        first;
      for (let k = 0; k <= n; k++) {
        const p = net.point(i, k / n),
          c = Math.cos(p.yaw),
          s = Math.sin(p.yaw);
        const hit = [0, -half, half].some((q) =>
          inside(ring, p.x - q * s, p.z + q * c),
        );
        if (hit) {
          metres += l / n;
          first ??= p;
        }
      }
      if (metres > 1 && (!worst || metres > worst.metres))
        worst = { metres, first, i };
    }
    if (worst)
      add(
        "edificio",
        worst.i,
        worst.first,
        `${source} ${worst.metres.toFixed(1)} m ${row.slice(0, 3).join(",")}`,
      );
  };
  for (const [folder, file] of keys) {
    const data = JSON.parse(
      gunzipSync(readFileSync(`public/${folder}/${file}`)).toString(),
    );
    if (folder === "towns")
      for (const rows of Object.values(data.additions))
        for (const row of rows) check(row, "catastro");
    else {
      const piece = `public/towns/${file}`,
        towns = new Towns({ files: {} }, { additions: {}, heights: {} });
      if (existsSync(piece))
        towns.install(
          file,
          JSON.parse(gunzipSync(readFileSync(piece)).toString()),
        );
      for (const row of towns.trim(data)) check(row, "osm");
    }
  }
}

if (!isMainThread) {
  const { part, parts, files } = workerData,
    found = [],
    add = (kind, i, p, note) =>
      found.push([
        kind,
        i,
        Math.round(p.x * 10) / 10,
        Math.round(p.z * 10) / 10,
        nameOf(net.way(i)),
        net.towns[net.way(i)[10]],
        note,
      ]);
  loadGround();
  const size = Math.ceil(total / (parts * 12));
  for (let i = 1; i <= total; i++) {
    if (Math.floor(i / size) % parts !== part) continue;
    crossings(i, add);
    overlaps(i, add);
    profile(i, add);
    spikes(i, add);
    signs(i, add);
  }
  buildings(files, add);
  parentPort.postMessage(found);
} else {
  const from = performance.now(),
    // The main one only gathers. Leave the machine some room.
    parts = Math.max(2, Math.min(8, availableParallelism() - 3)),
    files = [
      ...readdirSync("public/world/tiles").map((f) => ["world/tiles", f]),
      ...readdirSync("public/towns")
        .filter((f) => f.endsWith(".bin"))
        .map((f) => ["towns", f]),
    ];
  const jobs = Array.from(
    { length: parts },
    (_, part) =>
      new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), {
          workerData: {
            part,
            parts,
            files: files.filter((_, k) => k % parts === part),
          },
          execArgv: ["--import", "tsx"],
        });
        worker.on("message", resolve);
        worker.on("error", reject);
      }),
  );
  // Streets that cannot be reached from the rest, or left again.
  const reach = (from, back) => {
    const seen = new Uint8Array(net.pos.length / 2),
      stack = [from];
    seen[from] = 1;
    const into = back ? incoming() : undefined;
    while (stack.length) {
      const v = stack.pop();
      const list = back ? into[v] : outgoing(v);
      for (const w of list ?? [])
        if (!seen[w]) {
          seen[w] = 1;
          stack.push(w);
        }
    }
    return seen;
  };
  const outgoing = (v) => {
    const res = [];
    for (let e = net.head[v]; e; e = net.next[e > 0 ? 2 * e : -2 * e + 1])
      res.push(net.to(e));
    return res;
  };
  function incoming() {
    const res = [];
    for (let i = 1; i <= total; i++) {
      (res[net.to(i)] ??= []).push(net.from(i));
      if (!net.way(i)[4]) (res[net.from(i)] ??= []).push(net.to(i));
    }
    return res;
  }
  const hub = net.from(20021),
    there = reach(hub, false),
    home = reach(hub, true);
  const traps = { trampa: 0, inaccesible: 0, isla: 0 },
    list = [];
  for (let i = 1; i <= total; i++) {
    const v = net.to(i),
      kind =
        there[v] && !home[v]
          ? "trampa"
          : !there[v] && home[v]
            ? "inaccesible"
            : !there[v]
              ? "isla"
              : undefined;
    if (!kind) continue;
    traps[kind] += net.len(i);
    const p = net.point(i, 0.5);
    list.push([
      kind,
      i,
      Math.round(p.x),
      Math.round(p.z),
      nameOf(net.way(i)),
      net.towns[net.way(i)[10]],
      `${net.meta.types[net.way(i)[3]]} ${net.len(i).toFixed(0)} m`,
    ]);
  }
  const found = [...(await Promise.all(jobs)).flat(), ...list];
  const counts = {};
  for (const [kind] of found) counts[kind] = (counts[kind] ?? 0) + 1;
  console.log(JSON.stringify(counts));
  console.log(
    "metros sin conexión legal",
    JSON.stringify(
      Object.fromEntries(
        Object.entries(traps).map(([k, v]) => [k, Math.round(v)]),
      ),
    ),
  );
  console.log(
    `${((performance.now() - from) / 1000).toFixed(1)} s, ${parts} hilos`,
  );
  const kind = option("list");
  if (kind)
    for (const row of found.filter((r) => r[0] === kind))
      console.log(row.join(" · "));
  if (option("json")) writeFileSync(option("json"), JSON.stringify(found));
  if (process.argv.includes("--check")) {
    const over = Object.entries(counts).filter(
      ([k, n]) => n > (allowed[k] ?? 0),
    );
    if (over.length) {
      console.error("Más defectos que los revisados:", JSON.stringify(over));
      process.exitCode = 1;
    }
  }
}
