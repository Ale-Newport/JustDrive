import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { grades, stations } from "../core/grades.ts";
import { Levels, clearances, headroom } from "../core/levels.ts";
import { width } from "../core/network.ts";
import { measured, surveyed } from "../core/pavements.ts";
import { Relief } from "../core/relief.ts";
import { bore, ceiling, closed, covered, lining } from "../core/tunnel.ts";
import { limits, roughness } from "../core/roughness.ts";
import { net } from "./network-fixture.ts";

// The game uses the 5 m terrain. The gaps are only valid with it.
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
const levels = net.levels!,
  slopes = grades(net);
// Metres that the correction of its own slope moves a street.
const corrected = (i: number, t: number) => {
  const list = slopes.get(Math.abs(i));
  if (!list) return 0;
  const s = t * (list.length - 1),
    k = Math.min(list.length - 2, Math.floor(s));
  return list[k] + (list[k + 1] - list[k]) * (s - k);
};

const crossing = (upper: number, lower: number) => {
  const p = net.segment(upper),
    q = net.segment(lower),
    dx = p.b.x - p.a.x,
    dz = p.b.z - p.a.z,
    ex = q.b.x - q.a.x,
    ez = q.b.z - q.a.z,
    t = ((q.a.x - p.a.x) * ez - (q.a.z - p.a.z) * ex) / (dx * ez - dz * ex);
  return { x: p.a.x + t * dx, z: p.a.z + t * dz };
};
const gap = (upper: number, lower: number) => {
  const c = crossing(upper, lower);
  return net.roadHeight(c, upper) - net.roadHeight(c, lower);
};

test("casi todos los cruces corregidos dejan pasar una guagua por debajo", () => {
  const gaps = clearances.map(([upper, lower]) => gap(upper, lower));
  const good = gaps.filter((g) => g > 4.5).length;
  assert.ok(clearances.length > 350);
  assert.ok(good === gaps.length, good + " de " + gaps.length);
  // GC-1 over the GC-117 and the GC-60 over the GC-1.
  for (const [upper, lower] of [
    [678, 675],
    [230, 83804],
  ])
    assert.ok(gap(upper, lower) > headroom - 0.5 && gap(upper, lower) < 9);
});

test("la zona medida de Siete Palmas conserva sus cotas", () => {
  // The survey did not include the street that passes below GC-23, GC-3 under
  // its roundabout at the edge of the district nor the service road below the
  // bridge between Escaleritas and La Feria.
  for (const [upper, lower] of clearances)
    assert.ok(
      !measured(crossing(upper, lower)) ||
        [159554263, 1327272342, 183845839, 791099659].includes(
          net.way(lower)[0],
        ),
      upper + " " + lower,
    );
  let own = 0,
    moved = 0;
  for (let i = 1; i <= net.edges.length / 3; i++) {
    if (!net.alignment!.strand(i)?.hand || net.way(i)[3] > 13) continue;
    own++;
    const far = [0.2, 0.5, 0.8].some((t) => {
      const p = net.point(i, t);
      return (
        Math.abs(net.roadHeight(p, i) - net.surfaceHeight(p.x, p.z)) > 0.02
      );
    });
    if (far) moved++;
  }
  assert.ok(own > 2500 && moved / own < 0.02, moved + " de " + own);
});

test("ninguna carretera tiene escalones ni baches", () => {
  // One street out of 25. tools/roughness.mjs measures them all.
  let count = 0;
  for (let i = 7; i <= net.edges.length / 3; i += 25) {
    const way = net.way(i);
    if (way[3] > 13 || net.len(i) < 0.2) continue;
    count++;
    for (const j of way[4] ? [i] : [i, -i]) {
      const { step, bump } = roughness(net, j);
      assert.ok(
        step < limits.step && bump < limits.bump,
        `${j} ${way[1]} ${step.toFixed(3)} ${bump.toFixed(3)}`,
      );
    }
  }
  assert.ok(count > 9000, String(count));
});

test("la trinchera termina en la boca del túnel", () => {
  assert.ok(levels.portals.length > 60);
  let flat = 0;
  for (const p of levels.portals) {
    const at = (u: number) =>
      levels.at(p.x + u * Math.cos(p.yaw), p.z + u * Math.sin(p.yaw));
    assert.ok(at(-0.3) < -1, JSON.stringify(p));
    if (at(1.2) > at(-0.3) + 1) flat++;
  }
  assert.ok(flat / levels.portals.length > 0.7, String(flat));
});

test("sin lista de cruces el terreno no cambia", () => {
  const { alignment } = net;
  net.alignment = undefined;
  const none = new Levels(net, [], new Map());
  assert.equal(none.touches(51544, 24994), false);
  assert.equal(none.at(51544, 24994), 0);
  net.alignment = alignment;
  const [deep] = clearances
    .filter((r) => !r[3] && !net.way(r[1])[8])
    .map(([upper, lower]) => crossing(upper, lower))
    .sort((a, b) => levels.at(a.x, a.z) - levels.at(b.x, b.z));
  assert.ok(levels.at(deep.x, deep.z) < -3);
});

test("la calle que pasa por encima no baja con la de abajo", () => {
  const moved = new Set(clearances.map((r) => (r[3] ? r[0] : r[1])));
  let kept = 0,
    sunk = 0;
  for (const [upper, lower, , mode] of clearances) {
    const other = mode ? lower : upper;
    if (moved.has(other) || net.way(other)[8]) continue;
    const c = crossing(upper, lower),
      h = net.roadHeight(c, other) - net.surfaceHeight(c.x, c.z);
    // The terrain model has the deck where the lower street passes, so that
    // one may be deeper. A motorway smooths the valleys that it crosses.
    assert.ok(Math.abs(h) < 7, other + " " + h);
    if (mode) continue;
    kept++;
    if (h < -2) sunk++;
  }
  assert.ok(sunk / kept < 0.1, sunk + " de " + kept);
  // León y Castillo over the Avenida Marítima.
  const c = crossing(60570, 22242);
  assert.ok(Math.abs(levels.at(c.x, c.z)) < 0.3);
  assert.ok(gap(60570, 22242) > 4.5);
});

test("el techo de los túneles excavados queda bajo el suelo", () => {
  let lower = 0;
  for (const i of levels.tunnels) {
    const ends = lining(net, i);
    for (const h of ends) assert.ok(h >= 3.6 && h <= ceiling, i + " " + h);
    if (Math.min(...ends) < ceiling) lower++;
  }
  assert.ok(levels.tunnels.size > 100 && lower > 80, String(lower));
  const [a, b] = lining(net, 22599);
  for (const t of [0.2, 0.5, 0.8]) {
    const p = net.point(22599, t),
      roof = net.roadHeight(p, 22599) + a + (b - a) * t;
    assert.ok(net.height(p.x, p.z) > roof + 0.4, String(t));
  }
});

test("la tierra que cierra la boca de un túnel no se dibuja", () => {
  const [volume] = bore(net, 22598),
    p = net.point(22598, 0.05),
    floor = net.roadHeight(p, 22598);
  const wall = (y: number): [number, number, number][] => [
    [p.x - 1, y, p.z],
    [p.x + 1, y, p.z],
    [p.x, y + 1, p.z],
  ];
  assert.equal(volume.blocks!(wall(floor + 0.5)), true);
  assert.equal(volume.blocks!(wall(floor + 4.8)), false);
});

test("los cruces de ramales sobre un viaducto no bajan al terreno", () => {
  // GC-3 over the valley. The ground is 50 m below the junction.
  let inner = 0;
  for (const [i, deck] of net.decks) {
    if (net.way(i)[8] <= 0) continue;
    for (const [v, h] of [
      [net.from(i), deck[0]],
      [net.to(i), deck[1]],
    ]) {
      const list = levels.around(v);
      if (list.length < 3 || list.some((j) => net.way(j)[8] <= 0)) continue;
      inner++;
      const next = list.map((j) => {
        const d = net.decks.get(Math.abs(j))!;
        assert.ok(Math.abs(d[j > 0 ? 0 : 1] - h) < 0.01, String(v));
        return d[j > 0 ? 1 : 0];
      });
      assert.ok(h > Math.min(...next) - 1 && h < Math.max(...next) + 1);
    }
  }
  assert.ok(inner > 40, String(inner));
  const p = net.point(7832, 0.95);
  assert.ok(net.roadHeight(p, 7832) > net.height(p.x, p.z) + 25);
});

test("un túnel largo baja en medio para pasar bajo una avenida", () => {
  assert.ok(gap(60460, 21153) > 4.5);
  assert.ok(gap(17311, 221845) > 4.5);
  // The dip is gentle where the tunnel is long enough.
  for (const i of [21153, 73793, 221845, 221843]) {
    const [a, b] = net.decks.get(i)!;
    assert.ok(Math.abs(b - a) / net.len(i) < 0.12, i + " " + (b - a));
  }
});

test("puentes, túneles y calles se unen a la misma altura", () => {
  let joints = 0;
  for (const i of net.decks.keys()) {
    if (net.len(i) < 0.3) continue;
    for (const j of [i, -i])
      for (const k of levels.around(net.to(j))) {
        if (net.len(k) < 0.3) continue;
        joints++;
        const a = net.roadHeight(net.point(i, j > 0 ? 1 : 0), i),
          b = net.roadHeight(net.point(Math.abs(k), k > 0 ? 0 : 1), k);
        assert.ok(Math.abs(a - b) < 0.25, i + " " + k + " " + (a - b));
      }
  }
  assert.ok(joints > 3000, String(joints));
});

test("ninguna autopista tiene rampas imposibles", () => {
  // Share of metres steeper than this, in windows of some 12 metres.
  const share = (kinds: number[], slope: number) => {
    let all = 0,
      over = 0;
    for (let i = 1; i <= net.edges.length / 3; i++) {
      const r = net.way(i),
        l = net.len(i);
      if (!kinds.includes(r[3]) || r[8] || l < 4) continue;
      if (surveyed(net, i, net.point(i, 0.5))) continue;
      const n = Math.max(1, Math.round(l / 12));
      for (let k = 0; k < n; k++) {
        const a = net.point(i, k / n),
          b = net.point(i, (k + 1) / n);
        const d = Math.abs(net.roadHeight(b, i) - net.roadHeight(a, i));
        all += l / n;
        if ((d * n) / l > slope) over += l / n;
      }
    }
    return over / all;
  };
  assert.ok(share([0, 1], 0.12) < 0.002);
  assert.ok(share([2, 3], 0.2) < 0.002);
  assert.ok(share([4, 5, 6, 7], 0.37) < 0.001);
});

test("ninguna carretera tiene un salto donde empieza un viaducto", () => {
  // A street that reached a bridge used to drop several metres at its end.
  let worst = 0,
    where = "";
  for (let i = 1; i <= net.edges.length / 3; i++) {
    const kind = net.way(i)[3],
      l = net.len(i);
    if (kind === 8 || kind > 13 || l < 1.5 || net.decks.has(i)) continue;
    const n = Math.ceil(l / 1.5);
    let last: number | undefined;
    for (let k = 0; k <= n; k++) {
      const h = net.roadHeight(net.point(i, k / n), i);
      if (last !== undefined && Math.abs(h - last) > worst) {
        worst = Math.abs(h - last);
        where = i + " " + net.way(i)[1];
      }
      last = h;
    }
  }
  assert.ok(worst < 2, worst + " " + where);
});

test("la corrección de rasante respeta la zona medida y las cuestas largas", () => {
  let most = 0;
  for (const [i, list] of slopes) {
    assert.equal(list.length, stations(net.len(i)) + 1);
    list.forEach((h, k) => {
      if (Math.abs(h) < 0.01) return;
      const p = net.point(i, k / (list.length - 1));
      assert.ok(!surveyed(net, i, p), String(i));
    });
    most = Math.max(most, ...list.map(Math.abs));
  }
  assert.ok(slopes.size > 15000 && most < 40, slopes.size + " " + most);
  // The road up Caraballo is a real hill of 20 to 27 %.
  assert.equal(net.way(80505)[8], 0);
  assert.ok(Math.abs(corrected(80505, 0.5)) < 1);
});

test("los puentes que faltan en el mapa pasan sobre el terreno", () => {
  let low = 0,
    count = 0;
  for (const i of net.decks.keys()) {
    if (net.way(i)[8] <= 0 || measured(net.point(i, 0.5))) continue;
    for (const t of [0.25, 0.5, 0.75]) {
      const p = net.point(i, t);
      count++;
      if (net.height(p.x, p.z) > net.roadHeight(p, i) + 0.15) low++;
    }
  }
  assert.ok(low / count < 0.03, low + " de " + count);
});

test("ningún túnel queda como una caja sobre la calle", () => {
  // Las Palmas: both tubes of Julio Luengo go down before their mouths.
  for (const [first, last] of [
    [21139, 21155],
    [21162, 21174],
  ]) {
    let bare = 0;
    for (let i = first; i <= last; i++) {
      const l = net.len(i),
        n = Math.max(1, Math.round(l / 2));
      for (let k = 0; k < n; k++)
        if (!covered(net, i, ((k + 0.5) * l) / n)) bare += l / n;
    }
    assert.ok(bare < 60, first + ": " + bare);
  }
  // Without ground above, the ways are streets. GC-23 passes over one.
  for (const i of [57052, 216277, 218911]) assert.equal(net.way(i)[8], 0);
  assert.ok(gap(208371, 57052) > 4.5);
  assert.ok(levels.portals.some((p) => closed(net, p)));
});

test("los puentes y túneles empiezan a la altura de su calle", () => {
  const seen = new Set<number>();
  let worst = 0,
    place = "";
  for (const i of net.decks.keys()) {
    if (net.gc23.byEdge.has(i)) continue;
    for (const v of [net.from(i), net.to(i)]) {
      if (seen.has(v)) continue;
      seen.add(v);
      const heights = levels.around(v).map((j) => {
        const e = Math.abs(j),
          u = Math.min(0.5, 0.4 / Math.max(0.5, net.len(e))),
          t = net.from(e) === v ? u : 1 - u;
        return net.roadHeight(net.point(e, t), e);
      });
      const step = Math.max(...heights) - Math.min(...heights);
      if (step <= worst) continue;
      worst = step;
      place = `${v} ${step.toFixed(2)}`;
    }
  }
  assert.ok(seen.size > 2000, String(seen.size));
  assert.ok(worst < 0.9, place);
});

test("dos puentes que se cruzan van a distinta altura", () => {
  // GC-1 at Mogán, and a street of Arucas over the GC-3, which is no viaduct.
  assert.ok(gap(205697, 147310) > 4.5);
  assert.equal(net.way(137075)[8], 0);
  assert.ok(gap(211391, 137075) > 3.9);
});

test("un ramal va a la altura de la autovía mientras comparten calzada", () => {
  for (const [slip, road] of [
    [161158, 226971],
    [226961, 226974],
  ])
    for (const t of [0.1, 0.3, 0.45]) {
      const p = net.point(slip, t),
        at = net.project(p, road).t;
      if (at <= 0 || at >= 1) continue;
      const h = net.surfaceHeight(p.x, p.z) + levels.at(p.x, p.z),
        q = net.point(road, at),
        k = net.surfaceHeight(q.x, q.z) + levels.at(q.x, q.z);
      assert.ok(Math.abs(h - k) < 0.12, slip + " " + (h - k).toFixed(2));
    }
});

test("el terreno no tapa los puentes", () => {
  let buried = 0,
    total = 0;
  for (const i of net.decks.keys()) {
    if (net.way(i)[8] <= 0) continue;
    const m = Math.max(2, Math.ceil(net.len(i) / 3)),
      { yaw } = net.segment(i),
      half = (width(net.way(i)) / 2) * 0.8;
    let points = 0;
    for (let k = 0; k <= m; k++) {
      const p = net.point(i, k / m),
        h = net.roadHeight(p, i);
      for (const q of [-half, 0, half])
        if (
          net.height(p.x - Math.sin(yaw) * q, p.z + Math.cos(yaw) * q) >
          h + 0.3
        )
          points++;
    }
    total++;
    // A corner beside the abutment may touch the slope of the next street.
    if (points > 1 && points / (m + 1) / 3 > 0.05) buried++;
  }
  assert.ok(total > 1200, String(total));
  assert.ok(buried < 15, String(buried));
  // GC-2 over the GC-3, which used to lie nine metres deep.
  const p = net.point(216267, 0.5);
  assert.ok(net.height(p.x, p.z) < net.roadHeight(p, 216267) + 0.05);
});
