import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { net, binary } from "./network-fixture.ts";
import { at, frame } from "../core/light-frame.ts";
import { angle, clamp, distance, type Pose } from "../core/network.ts";
import { bodyCenter, hullDistance, trafficModel } from "../core/contact.ts";
import { advance, cars, step, vehicle } from "../core/vehicle.ts";
import { insideBuilding } from "../core/archivero-blocks.ts";
import { Traffic } from "../core/traffic.ts";
import { approach } from "../core/venues.ts";
import { AcaciaStop, acaciaAxis, acaciaRims } from "../core/acacia.ts";
import {
  districtWalks,
  mimosaPavement,
  mimosaPoint,
  mimosaSlab,
  mimosaTrim,
} from "../core/mimosa.ts";
import {
  CocoteroStop,
  cocoteroBacks,
  cocoteroBars,
  cocoteroCars,
  cocoteroCentre as centre,
  cocoteroClearance,
  cocoteroPaint,
  cocoteroPosts,
  cocoteroRims,
  cocoteroWalks,
  onIsland,
} from "../core/cocotero.ts";
import {
  chooseCocotero,
  cocoteroRoute,
  cocoteroTravel,
  onCocotero,
} from "../core/cocotero-lanes.ts";
import survey from "../core/cocotero.json";

const kinds = ["left", "right", "turn"] as const;
type Kind = (typeof kinds)[number];
const guides = Object.fromEntries(
  kinds.map((k) => [k, cocoteroRoute(net, k)]),
) as Record<Kind, ReturnType<typeof cocoteroRoute>>;
const straight = [63206, 63207, 63208, 63209, 63210, 63211, 63212, 63213];
const lengths = straight.map((i) => net.len(i));
const total = lengths.reduce((a, b) => a + b);
function ahead(s: number) {
  let i = 0;
  while (i < straight.length - 1 && s > lengths[i]) s -= lengths[i++];
  return { edge: straight[i], ...net.point(straight[i], s / lengths[i], true) };
}
function along(kind: Kind, s: number) {
  const { starts, position } = guides[kind].cocotero,
    { edges } = guides[kind];
  let i = 0;
  while (i < edges.length - 1 && s > starts[i + 1]) i++;
  return { edge: edges[i].edge, ...position(s) };
}
const east = (p: { x: number }) => p.x - centre.x,
  south = (p: { z: number }) => p.z - centre.z;

test("Isleta · los tres vuelos coinciden y las marcas quedan sobre la calzada", (t) => {
  const main = approach(net, "Hortensia · Isleta y sus dos STOP")!,
    side = approach(net, "Gómez Bosch · Desvío hacia Cocotero")!;
  assert.deepEqual([main.edge, side.edge], [159655, 63206]);
  assert.ok(main.d < 0.6 && side.d < 0.01);
  let n = 0,
    drift = 0;
  const spread = (values: number[]) =>
    Math.max(...values) - Math.min(...values);
  // The bars and the four full stripes, across their own direction.
  for (const name of ["h0", "h1", "h2", "h3", "east"] as const) {
    const rows = survey.flights.flatMap((f) => {
      const r = (f.strokes as Record<string, number[] | null>)[name];
      return r ? [r] : [];
    });
    assert.ok(rows.length >= 2, name);
    const [e, s, u, v] = rows[0],
      l = Math.hypot(u - e, v - s);
    drift = Math.max(
      drift,
      spread(
        rows.map(
          (r) =>
            (((r[0] + r[2]) / 2 - e) * (v - s) -
              ((r[1] + r[3]) / 2 - s) * (u - e)) /
            l,
        ),
      ),
    );
    n += rows.length;
  }
  t.diagnostic(JSON.stringify({ n, drift, bars: cocoteroBars }));
  assert.ok(n >= 12 && drift < 0.3);
  assert.deepEqual(
    cocoteroWalks.map((w) => [w.marks.length, w.stops.length]),
    [
      [3, 1],
      [6, 2],
    ],
  );
  for (const w of cocoteroWalks) assert.ok(districtWalks.includes(w));
  assert.equal(net.controls.get(net.to(33840))?.[1], cocoteroWalks[0].node);
  assert.equal(net.controls.get(net.to(63211))?.[1], cocoteroWalks[1].node);
  for (const { a, b } of cocoteroPaint)
    for (const p of [a, b]) assert.ok(mimosaPavement(mimosaPoint(...p)));
});

test("Isleta · bordillos cerrados con las cuatro calles y fuera de los edificios", (t) => {
  const close = (a: [number, number], b: { x: number; z: number }) =>
    assert.ok(distance(mimosaPoint(...a), b) < 0.001);
  close(cocoteroRims[0][0], mimosaPoint(...acaciaRims[1].at(-1)!));
  close(cocoteroRims[3].at(-1)!, mimosaPoint(...acaciaRims[2][0]));
  for (const [i, end, left, right] of [
    [33841, "start", cocoteroRims[0].at(-1)!, cocoteroRims[1][0]],
    [63207, "end", cocoteroRims[2][0], cocoteroRims[1].at(-1)!],
    [63212, "start", cocoteroRims[2].at(-1)!, cocoteroRims[3][0]],
  ] as const) {
    const l = net.len(i),
      p = net.point(i, mimosaTrim(i, l)![end] / l);
    close(left, at(0, -3.12, p));
    close(right, at(0, 3.12, p));
  }
  for (const i of [159656, 33840, 79997, 63208, 63209, 63210, 63211])
    assert.deepEqual(mimosaTrim(i, net.len(i)), { start: 0, end: 0 });
  const buildings: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_9")),
  );
  for (let x = 286; x <= 287; x++)
    for (let z = 60; z <= 61; z++)
      buildings.push(...(net.palmas!.city.additions[x * 512 + z] ?? []));
  const free = (p: { x: number; z: number }) =>
    !buildings.some((b) => insideBuilding(b, p.x, p.z));
  const cross = (a: number[], b: number[], c: number[]) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let n = 0,
    narrow = Infinity,
    gap = 0;
  for (const [k, row] of cocoteroRims.entries())
    for (let j = 1; j < row.length; j++) {
      const p = mimosaPoint(...row[j - 1]),
        q = mimosaPoint(...row[j]);
      const v = {
        x: (p.x + q.x) / 2,
        z: (p.z + q.z) / 2,
        yaw: Math.atan2(q.z - p.z, q.x - p.x),
      };
      assert.ok(mimosaPavement(at(0, 0.1, v)), JSON.stringify(v));
      assert.ok(!mimosaPavement(at(0, -0.1, v)), JSON.stringify(v));
      const back = cocoteroBacks[k];
      assert.ok(free(v) && free(mimosaPoint(...back[j])));
      // The slabs must not fold over the previous ones.
      assert.ok(cross(row[j - 1], row[j], back[j]) < 0);
      assert.ok(cross(row[j - 1], back[j], back[j - 1]) < 0.03);
      narrow = Math.min(narrow, distance(q, mimosaPoint(...back[j])));
      gap = Math.max(
        gap,
        Math.abs(mimosaSlab(...row[j], 0) - mimosaSlab(...row[j - 1], 0)) /
          distance(p, q),
      );
      n++;
    }
  t.diagnostic(JSON.stringify({ n, narrow, gap }));
  assert.ok(narrow > 1.4 && gap < 0.4);
  for (const w of cocoteroWalks)
    for (const side of [-1, 1])
      for (const u of [0, 4.6]) {
        const p = at(u, side * w.half, w.axis);
        const h = mimosaSlab(p.x - 45770, p.z - 9960, 0);
        assert.ok(u ? h > 0.14 : h < 0.03);
      }
});

test("Isleta · los cuatro recorridos esquivan bordillos, cebreado, farolas y coches aparcados", (t) => {
  const van = { length: 5.4, width: 2.02 };
  const report: Record<string, number[]> = {};
  for (const kind of [...kinds, "ahead"] as const) {
    const path = (s: number): Pose =>
      kind === "ahead" ? ahead(s) : guides[kind].cocotero.position(s);
    const length = kind === "ahead" ? total : guides[kind].cocotero.length;
    let rim = 0,
      stripes = 0,
      radius = Infinity,
      lane = Infinity;
    for (let s = 0.4; s < length - 0.4; s += 0.2) {
      const p = path(s);
      const turn = angle(path(s + 0.3).yaw - path(s - 0.3).yaw);
      radius = Math.min(radius, 0.6 / Math.max(1e-6, Math.abs(turn)));
      if (south(p) > -24 && south(p) < 19 && east(p) > -10)
        for (const side of [-1, 1])
          for (let h = -1; h <= 1; h += 0.25) {
            const q = at(h * 2.475, side * 0.99, p);
            if (!mimosaPavement(q)) rim++;
            if (onIsland(east(q), south(q))) stripes++;
          }
      for (const c of cocoteroCars)
        lane = Math.min(
          lane,
          hullDistance(p, van, bodyCenter(c, cars[c.index]), cars[c.index]),
        );
    }
    report[kind] = [rim, stripes, radius, lane];
    assert.ok(
      rim === 0 && stripes === 0 && radius > 6 && lane > 0.3,
      JSON.stringify(report),
    );
  }
  t.diagnostic(JSON.stringify(report));
  for (const [kind, from, to] of [
    ["left", 159656, 33841],
    ["right", 159656, 63213],
    ["turn", 63206, 33841],
  ] as const) {
    const { position, length } = guides[kind].cocotero;
    for (const [p, q] of [
      [position(0), net.point(from, 0, true)],
      [position(length), net.point(to, 0, true)],
    ]) {
      assert.ok(distance(p, q) < 0.001);
      assert.ok(Math.abs(angle(p.yaw - q.yaw)) < 0.09);
    }
  }
  for (const c of cocoteroCars) {
    const spec = cars[c.index],
      body = bodyCenter(c, spec);
    for (const h of [-1, 1])
      for (const l of [-1, 1])
        assert.ok(
          mimosaPavement(at((h * spec.length) / 2, (l * spec.width) / 2, body)),
        );
    for (const w of cocoteroWalks)
      assert.ok(Math.abs(frame(body, w.axis).u) - spec.length / 2 > 3);
  }
  for (const [x, z] of cocoteroPosts) {
    const p = mimosaPoint(x, z);
    assert.ok(!mimosaPavement(p));
    for (const w of cocoteroWalks) {
      const { u, q } = frame(p, w.axis);
      assert.ok(Math.abs(u) > 5 || Math.abs(q) > w.half + 5);
    }
  }
});

test("Isleta · doce coches apoyados en los cuatro recorridos sin crestas en la unión", (t) => {
  const raw: typeof net = Object.create(net);
  raw.height = raw.groundHeight;
  const probe = (n: typeof net, kind: Kind | "ahead") => {
    const out = { grade: 0, bank: 0, twist: 0, change: 0 };
    const length = kind === "ahead" ? total : guides[kind].cocotero.length;
    for (const spec of cars) {
      let before: number | undefined;
      for (let s = 2; s < length - 2; s += 0.25) {
        const p = kind === "ahead" ? ahead(s) : along(kind, s),
          c = n.contactPlane(p, p.edge, spec);
        out.grade = Math.max(out.grade, Math.abs(c.grade));
        out.bank = Math.max(out.bank, Math.abs(c.bank));
        out.twist = Math.max(out.twist, Math.abs(c.twist));
        if (before !== undefined)
          out.change = Math.max(out.change, Math.abs(c.grade - before));
        before = c.grade;
      }
    }
    return out;
  };
  for (const kind of [...kinds, "ahead"] as const) {
    const now = probe(net, kind),
      terrain = probe(raw, kind);
    t.diagnostic(JSON.stringify({ kind, now, terrain }));
    assert.ok(now.twist < 0.045 && now.change < 0.03 && now.grade < 0.13);
    assert.ok(now.change < terrain.change + 0.004, kind);
  }
  // Away from the lanes the terrain keeps its height.
  const lanes = [
    ...Array.from({ length: 80 }, (_, i) => ahead((total * i) / 80)),
    ...kinds.flatMap((k) =>
      Array.from({ length: 60 }, (_, i) =>
        guides[k].cocotero.position((guides[k].cocotero.length * i) / 60),
      ),
    ),
    ...Array.from({ length: 30 }, (_, i) => net.point(33841, i / 30, true)),
  ];
  let max = 0,
    step = 0;
  for (let e = -34; e <= 28; e += 0.5)
    for (let s = -38; s <= 34; s += 0.5) {
      const h = (x: number, z: number) =>
        net.height(x, z) - net.groundHeight(x, z);
      const p = { x: centre.x + e, z: centre.z + s };
      const { u, q } = frame(p, acaciaAxis);
      // Leave out the part that belongs to Hortensia.
      if (u < 60 && Math.abs(q) < 14) continue;
      const d = h(p.x, p.z);
      step = Math.max(
        step,
        Math.abs(h(p.x + 0.25, p.z) - d),
        Math.abs(h(p.x, p.z + 0.25) - d),
      );
      if (
        Math.abs(s) < 30 &&
        e > -28 &&
        e < 24 &&
        lanes.every((v) => distance(v, p) > 14)
      )
        max = Math.max(max, Math.abs(d));
    }
  t.diagnostic(JSON.stringify({ max, step }));
  assert.ok(max < 0.02 && step < 0.05);
});

// Drive the car itself along a guide, with the same checks as the web.
function run(t: TestContext, kind: Kind, stop: boolean) {
  const g = guides[kind].cocotero;
  const walk = cocoteroWalks[+(kind === "right")];
  const last = kind === "right" ? 63212 : 33841;
  const path = (s: number) =>
    s < g.length
      ? along(kind, s)
      : { edge: last, ...at(s - g.length, 0, g.position(g.length)) };
  const whole = (s: number) =>
    s < 0 && kind !== "turn"
      ? {
          edge: 159655,
          ...net.point(159655, 1 + s / net.len(159655), true),
        }
      : path(Math.max(0, s));
  // Station of the crossing bar along the guide, and of the STOP line.
  const find = (test: (p: Pose) => boolean) => {
    let s = g.length;
    while (s > 0 && test(g.position(s))) s -= 0.02;
    return s;
  };
  const goal = find((p) => frame(p, walk.axis).u > -walk.setback - 0.21);
  const line = cocoteroBars[+(kind === "right")];
  const bar =
    kind === "turn" ? 0 : find((p) => frame(p, line).u > -line.width / 2);
  let runs = 0,
    logs = 0,
    error = 0,
    load = Infinity,
    min = Infinity,
    max = 0,
    first = Infinity;
  for (const wet of [false, true])
    for (const [index, spec] of cars.entries()) {
      const check = new CocoteroStop(),
        other = new AcaciaStop();
      let pos = kind === "turn" ? 14 : -9;
      const c = vehicle(index, whole(pos));
      c.gear = 1;
      pos -= spec.base * spec.staticFront;
      const u = { steer: 0, gas: 0, brake: 0, hand: false, clutch: 0 };
      let wait = stop && kind !== "turn",
        still = 0,
        rim = 0,
        done = false;
      for (let n = 0; n < 50 / step; n++) {
        const rear = at(-spec.staticFront * spec.base, 0, c);
        pos += frame(rear, whole(pos)).u;
        const target = whole(pos + 3.2);
        const diff = angle(
          Math.atan2(target.z - rear.z, target.x - rear.x) - c.yaw,
        );
        const command =
          (Math.atan2(2 * spec.base * Math.sin(diff), distance(target, rear)) *
            (1 + 0.012 * c.v * c.v)) /
          spec.steer;
        u.steer += clamp(
          clamp(command, -1, 1) - u.steer,
          -step * 2.6,
          step * 2.6,
        );
        const nose = pos + (spec.base + spec.length) / 2;
        const left = (wait ? bar : goal) - nose;
        const speed = Math.min(
          kind === "turn" && pos < 32 ? 5 : wet ? 2.9 : 3.2,
          Math.sqrt(Math.max(0, 3.6 * (left - (wait ? 0.7 : 1.2)))),
        );
        const input = speed - c.v;
        u.gas = clamp(0.06 + input * 0.38, 0, 0.49);
        u.brake =
          left < (wait ? 0.95 : 1.45) ? 0.65 : clamp(-input * 0.42, 0, 0.6);
        if (u.brake > 0) u.gas = 0;
        const { edge } = whole(pos + spec.base / 2);
        const plane = net.contactPlane(c, edge, spec);
        advance(c, u, plane, wet, true, false, undefined, wet ? 3 : 0);
        const body = bodyCenter(c, spec);
        if (pos > 0)
          error = Math.max(error, Math.abs(frame(rear, whole(pos)).q));
        if (n > 50)
          for (const tyre of c.tyres) load = Math.min(load, tyre.load);
        if (n % 12 === 0) {
          const kph = Math.abs(c.v) * 3.6;
          if (check.check(body, spec.length, spec.width, kph)) logs++;
          assert.ok(!other.check(edge, body, spec.length, spec.width, kph));
          for (const h of [-1, 1])
            for (const l of [-1, 1])
              if (
                south(body) > -24 &&
                !mimosaPavement(
                  at((h * spec.length) / 2, (l * spec.width) / 2, body),
                )
              )
                rim++;
        }
        still = Math.abs(c.v) < 0.04 && left < 2.2 ? still + 1 : 0;
        if (still < 120) continue;
        if (wait) {
          const gap = cocoteroClearance(
            +(kind === "right"),
            body,
            spec.length,
            spec.width,
          )!;
          assert.ok(gap > 0.15 && gap < 1.66, JSON.stringify({ index, gap }));
          first = Math.min(first, gap);
          wait = false;
          still = 0;
          continue;
        }
        const yaw = angle(c.yaw - walk.axis.yaw);
        const m =
          -frame(body, walk.axis).u -
          walk.setback -
          0.5 *
            (Math.cos(yaw) * spec.length +
              Math.abs(Math.sin(yaw)) * spec.width);
        min = Math.min(min, m);
        max = Math.max(max, m);
        done = true;
        break;
      }
      assert.ok(
        done && !rim,
        JSON.stringify({ kind, index, wet, rim, pos, v: c.v }),
      );
      runs++;
    }
  t.diagnostic(
    JSON.stringify({ kind, stop, runs, logs, min, max, error, load, first }),
  );
  assert.ok(runs === 24 && min > 0.2 && max < 2.6 && error < 0.6 && load > 400);
  return logs;
}
for (const [kind, name] of [
  ["left", "Cocotero"],
  ["right", "Gómez Bosch"],
] as const) {
  test(`Isleta · doce coches paran en el STOP hacia ${name} y frenan ante su paso`, (t) => {
    assert.equal(run(t, kind, true), 0);
  });
  test(`Isleta · cruzar sin parar hacia ${name} registra una falta por coche`, (t) => {
    assert.equal(run(t, kind, false), 24);
  });
}
test("Isleta · el desvío desde Gómez Bosch no tiene STOP", (t) => {
  assert.equal(run(t, "turn", true), 0);
});

type Agent = Traffic["agents"][number];
function driver(edge: number, next: number, slot: number, remaining: number) {
  const t = 1 - remaining / net.len(edge);
  return {
    ...net.point(edge, t, true),
    v: 4.65,
    t,
    edge,
    next,
    slot,
    braking: false,
    wait: 0,
    target: 0.89,
    done: false,
    indicator: 0,
  } as Agent;
}
const entering = (kind: Kind | "ahead", slot: number, metres: number) => {
  const a = driver(63206, 63207, slot, net.len(63206) - 0.01);
  const lane =
    kind === "ahead"
      ? chooseCocotero(net, 63206, 63207, () => 1)!
      : cocoteroRoute(net, kind);
  a.lane = lane;
  a.t = metres / lane.edges[0].length;
  Object.assign(a, lane.edges[0].position(a.t));
  return a;
};

for (const people of [false, true])
  test(`Isleta · seis coches se reparten los dos STOP y el desvío${people ? " con peatones" : ""}`, (t) => {
    const seen = {
      gap: Infinity,
      person: Infinity,
      dwell: Infinity,
      sec: 0,
      jump: 0,
      runs: 0,
    };
    for (const wet of [false, true])
      for (const first of ["turn", "ahead"] as const)
        for (const second of ["turn", "ahead"] as const)
          for (const phase of [0, 3, 7]) {
            const traffic = new Traffic(net, 0, 85, wet);
            const exits = phase % 2 ? [33840, 79997] : [79997, 33840];
            const queue = [1, 2, 3, 4].map((slot, j) =>
              driver(159655, 159656, slot, 8 + phase + 10 * j),
            );
            traffic.agents.push(
              ...queue,
              entering(first, 5, 10),
              entering(second, 0, 1),
            );
            const viewer = {
              x: centre.x - 14,
              z: centre.z + 2,
              yaw: 0,
              v: 0,
              index: 0,
            };
            const still = new Map<number, number>(),
              held = new Map<number, number>(),
              out = new Map<number, number>();
            let sec = 0;
            for (let n = 0; n < 90 * 30 && traffic.agents.length; n++) {
              sec = n / 30;
              if (people) traffic.school.tick(sec, viewer, traffic.agents, []);
              for (const a of queue)
                if (a.edge === 159656 && !a.lane) a.next = exits[a.slot! % 2];
              const before = new Map(
                traffic.agents.map((a) => [a.slot!, { x: a.x, z: a.z }]),
              );
              traffic.tick(1 / 30, sec, viewer);
              for (const a of traffic.agents) {
                const spec = cars[trafficModel(a.slot!)];
                if (n > 18)
                  seen.jump = Math.max(
                    seen.jump,
                    Math.abs(distance(a, before.get(a.slot!)!) - a.v / 30),
                  );
                if (onCocotero(a.lane) && south(a) > -24 && south(a) < 19)
                  for (const h of [-1, 1])
                    for (const l of [-1, 1])
                      assert.ok(
                        mimosaPavement(
                          at((h * spec.length) / 2, (l * spec.width) / 2, a),
                        ),
                      );
                for (const b of traffic.agents)
                  if (a.slot! < b.slot!)
                    seen.gap = Math.min(
                      seen.gap,
                      hullDistance(a, spec, b, cars[trafficModel(b.slot!)]),
                    );
                for (const w of traffic.school.walkers)
                  if (w.crossingNode && w.progress > 0 && w.progress < 1)
                    seen.person = Math.min(
                      seen.person,
                      hullDistance(a, spec, w, { length: 0.55, width: 0.55 }),
                    );
                if (!onCocotero(a.lane) || a.lane.cocotero.kind === "turn")
                  continue;
                const room = a.lane.cocotero.hold - cocoteroTravel(a.lane, a.t);
                if (a.v < 0.07 && room < 0.6 && room > -0.2)
                  still.set(a.slot!, (still.get(a.slot!) ?? 0) + 1 / 30);
                if (room < -0.2 && !held.has(a.slot!))
                  held.set(a.slot!, still.get(a.slot!) ?? 0);
              }
              traffic.agents = traffic.agents.filter((a) => {
                const gone =
                  a.edge === 33842 ||
                  a.edge === 63214 ||
                  (a.edge === 33841 && a.t > 0.5);
                if (gone) out.set(a.slot!, a.edge);
                return !gone;
              });
            }
            const result = {
              wet,
              first,
              second,
              phase,
              sec,
              held: [...held],
              out: [...out],
              left: traffic.agents.map((a) => [a.slot, a.edge, a.t, a.v]),
            };
            const west = [...out].filter(([, e]) => e < 40000).length;
            assert.ok(
              out.size === 6 &&
                held.size === 4 &&
                [...held.values()].every((s) => s >= 1.4) &&
                west === 2 + +(first === "turn") + +(second === "turn"),
              JSON.stringify(result),
            );
            seen.dwell = Math.min(seen.dwell, ...held.values());
            seen.sec = Math.max(seen.sec, sec);
            seen.runs++;
          }
    t.diagnostic(JSON.stringify(seen));
    assert.ok(seen.gap > 0.9 && seen.person > 1 && seen.jump < 0.06);
  });

test("Isleta · los dos STOP esperan a quien conduce por Gómez Bosch", (t) => {
  // The player comes down either lane, or blocks the start of Cocotero.
  let n = 0,
    gap = Infinity;
  for (const wet of [false, true])
    for (const next of [33840, 79997])
      for (const course of ["turn", "ahead", "still"] as const) {
        const traffic = new Traffic(net, 0, 85, wet);
        const a = driver(159655, 159656, 1, 3);
        traffic.agents.push(a);
        const spec = cars[0];
        let s = 20,
          passed = 0,
          crossed = 0;
        for (
          let k = 0;
          k < 45 * 30 && a.edge !== 33841 && a.edge !== 63212;
          k++
        ) {
          const v = course === "still" ? 0 : 5;
          s += v / 30;
          const p =
            course === "still"
              ? next === 33840
                ? guides.turn.cocotero.position(56)
                : {
                    ...ahead(0),
                    ...at(0, 0, {
                      x: centre.x + 5.2,
                      z: centre.z + 9,
                      yaw: 1.5,
                    }),
                  }
              : course === "turn"
                ? along("turn", Math.min(s, 65))
                : ahead(Math.min(s, total - 1));
          const player = {
            ...at((0.5 - spec.staticFront) * spec.base, 0, p),
            v,
            index: 0,
          };
          // Move away once the queue has had time to form.
          const away =
            course === "still"
              ? k > 15 * 30
              : s > (course === "turn" ? 65 : 80);
          if (away) {
            passed ||= k;
            Object.assign(player, { x: centre.x - 200, z: centre.z });
          }
          if (a.edge === 159656 && !a.lane) a.next = next;
          traffic.tick(1 / 30, k / 30, player);
          if (onCocotero(a.lane)) {
            const room = a.lane.cocotero.hold - cocoteroTravel(a.lane, a.t);
            if (room < -0.2) crossed ||= k;
          }
          if (!away)
            gap = Math.min(
              gap,
              hullDistance(
                a,
                cars[trafficModel(1)],
                bodyCenter(player, spec),
                spec,
              ),
            );
        }
        const result = { wet, next, course, passed, crossed, edge: a.edge };
        // A car leaving for Cocotero does not hold the other bar back, and
        // the straight lane does not hold the one that joins Cocotero.
        assert.ok(crossed > 0, JSON.stringify(result));
        if (course === "still")
          assert.ok(crossed > 14 * 30, JSON.stringify(result));
        n++;
      }
  t.diagnostic(JSON.stringify({ n, gap }));
  assert.ok(n === 12 && gap > 0.6);
});

test("Isleta · los peatones de los dos pasos usan la acera y esperan su turno", (t) => {
  const traffic = new Traffic(net, 0, 85, false);
  const viewer = { x: centre.x - 14, z: centre.z + 2, yaw: 0, v: 0, index: 0 };
  const crossed = new Set<number>();
  let gap = 0;
  for (let n = 0; n < 90 * 30; n++) {
    traffic.school.tick(n / 30, viewer, [], []);
    for (const w of traffic.school.walkers) {
      const walk = cocoteroWalks.find((v) => v.node === w.crossingNode);
      if (!walk) continue;
      if (w.progress > 0.4 && w.progress < 0.6) crossed.add(walk.node);
      const { u, q } = frame(w, walk.axis);
      assert.ok(Math.abs(u) < 2.4 && Math.abs(q) < walk.half + 2.2);
      gap = Math.max(gap, Math.abs(q) - walk.half);
    }
  }
  t.diagnostic(JSON.stringify({ gap }));
  assert.equal(crossed.size, 2);
});

test("Isleta · el tráfico libre usa las dos salidas de Hortensia y las dos de Gómez Bosch", () => {
  const seen = new Set<string>();
  for (let j = 0; j < 60; j++) {
    const traffic = new Traffic(net, 0, 7919 * (j + 1), false);
    const hortensia = j % 2 === 0;
    traffic.agents = [
      hortensia ? driver(159655, 159656, 1, 2) : driver(63205, 63206, 1, 2),
    ];
    const viewer = {
      x: centre.x - 60,
      z: centre.z + 60,
      yaw: 0,
      v: 0,
      index: 0,
    };
    for (let i = 0; i < 30 * 40; i++) {
      const [a] = traffic.agents;
      if (!a) break;
      if (a.edge === 33841 || a.edge === 63213) {
        seen.add(`${hortensia}-${a.edge}`);
        break;
      }
      traffic.tick(1 / 30, j * 7 + i / 30, viewer);
    }
  }
  assert.deepEqual([...seen].sort(), [
    "false-33841",
    "false-63213",
    "true-33841",
    "true-63213",
  ]);
});
