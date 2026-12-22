import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { angle, clamp, distance, type Pose } from "../core/network.ts";
import {
  flickArc,
  haraldLane,
  canPass,
  flickRoute,
  HaraldPriority,
} from "../core/harald-lanes.ts";
import {
  haraldMarks,
  haraldPavement,
  flickArea,
  flickPaint,
  flickRamp,
  flickWalks,
  walkPoint,
  flickEdges,
  flickPerson,
  armIndex,
  replacedArm,
  enclosed,
  hatched,
} from "../core/harald.ts";
import { upperFrame, upperJoin } from "../core/alferez-sur.ts";
import { advance, vehicle, cars, step } from "../core/vehicle.ts";
import { offset, alferezCurb, wheelExtent } from "../core/parking.ts";
import { hullDistance } from "../core/contact.ts";
import { Traffic, walker } from "../core/traffic.ts";
import { homeSite } from "../core/home.ts";
import { approach, venues } from "../core/venues.ts";
import { patchAt, patchGrip } from "../core/surface.ts";
import sites from "../core/harald-blocks.json";
import {
  expandUpperBlock,
  flickBuilding,
  flickParts,
  upperResidence,
} from "../apps/web/hoya-alta.ts";
import { buildHarald } from "../apps/web/harald.ts";
import { Batch } from "../apps/web/world.ts";
import { skylineGeometry } from "../apps/web/skyline.ts";

const arms = [
  [56432, 56433],
  [-56435, -56434],
  [56533, 56534],
];
const lanes = arms.flatMap(([before, e]) =>
  net.choices(e).map((out) => ({ before, route: haraldLane(net, e, out)! })),
);
const van = cars[10];
const close = (a: number, b: number, tol = 0.001) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("Harald Flick · salida, enlaces, 19 franjas y área de apoyo por rueda", () => {
  const start = approach(
    net,
    venues.find((v) => v.name.startsWith("Harald Flick"))!.name,
  )!;
  assert.equal(start.edge, 56533);
  assert.ok(start.t > 0.2 && start.t < 0.3);
  for (const [j, e] of [56433, 56434, 56534, 56435, 56533].entries()) {
    const arm = armIndex(net.way(e)[0], net.segment(e).a);
    assert.equal(arm, j);
    assert.equal(replacedArm(arm, 7), [false, true, true, true, false][j]);
    assert.equal(replacedArm(arm, 13), [false, true, true, false, true][j]);
  }
  assert.deepEqual(
    flickWalks.map((w) => w.offsets.length),
    [10, 9],
  );
  for (const [k, w] of flickWalks.entries()) {
    const edge = k ? 56533 : -56435,
      node = net.to(edge);
    assert.equal(w.node, net.controls.get(node)?.[1]);
    assert.ok(distance(w, net.node(node)) < 1.3);
    for (const q of w.offsets) {
      const full = walkPoint(w, q),
        half = walkPoint(w, q + 0.245);
      assert.ok(flickPaint(full));
      close(flickArea(full, w.yaw, 0.2), 1);
      close(flickArea(half, w.yaw, 0.2), 0.5);
      close(flickArea(walkPoint(w, q + 0.48), w.yaw, 0.2), 0);
    }
    const s = cars[0],
      q = w.offsets[3];
    const p = {
      ...walkPoint(w, q + 0.245 + s.track / 2, -s.base * (1 - s.staticFront)),
      yaw: w.yaw,
    };
    const patch = net.contactPlane(p, edge, s).patches![0];
    close(patch.paintShare!, 0.5);
    assert.ok(
      patchGrip(patch, true) < patchGrip(patchAt("asphalt", p, false), true),
    );
    const phase = 41 - (node % 27);
    const person = flickPerson(w, node, phase - 2)!;
    assert.equal(person.walking, false);
    assert.ok(person.elevation > 0);
    assert.equal(walker(net, edge, phase - 2), undefined);
    for (const t of [0, 2, 4, 7, 9]) {
      const a = walker(net, edge, phase + t)!,
        b = walker(net, -arms[k + 1][1], phase + t)!;
      close(distance(a, b), 0);
      close(distance(a, walker(net, edge, phase)!), t * 1.35);
    }
  }
});

test("Alférez y Harald · las cuatro rampas comparten cota, material y bordillos con la escena", () => {
  const b = new Batch(),
    props = new Batch();
  buildHarald(b, props, net, true);
  assert.ok(b.xyz.every(Number.isFinite) && b.xyz.length / 9 < 9000);
  assert.equal(props.lamps.length, 3);
  assert.ok(b.wear!.image.data!.some((v) => v > 180));
  b.wear!.dispose();
  assert.ok(haraldMarks.length > 75);
  const drops = flickEdges.filter((e) => e.height === 0.02);
  assert.ok(drops.length >= 24);
  for (const e of drops) {
    const p = {
      x: e.x + e.tx * e.length * 0.5,
      z: e.z + e.tz * e.length * 0.5,
      yaw: Math.atan2(e.tz, e.tx),
    };
    const h = patchAt("asphalt", p, false);
    flickRamp(p, p.yaw, h);
    close(h.pavingShare!, 0.5, 0.02);
    assert.ok(h.rise! > 0.01 && h.rise! < 0.021);
    assert.ok(Number.isFinite(h.grade!) && Number.isFinite(h.bank!));
  }
  let contacts = 0;
  for (const e of flickEdges.filter((p) => p.height === 0.144)) {
    const c = vehicle(10, {
      x: e.x + e.tx * e.length * 0.5,
      z: e.z + e.tz * e.length * 0.5,
      yaw: Math.atan2(e.tz, e.tx),
    });
    Object.assign(
      c,
      offset(
        c,
        -van.base * (1 - van.staticFront),
        van.track * 0.5 + wheelExtent(van, 0) - 0.034,
      ),
    );
    const hit = alferezCurb(c);
    if (hit && hit.depth > 0.03 && hit.nx * e.nx + hit.nz * e.nz > 0.97)
      contacts++;
  }
  assert.ok(contacts > 100);
});

test("Las seis curvas enlazan el grafo sin saltos y respetan la zona rayada y las aceras", () => {
  assert.equal(lanes.length, 6);
  for (const { before, route } of lanes) {
    const {
        movement,
        edges: [a, b],
      } = route,
      { total, sample } = flickArc(movement);
    close(distance(a.position(1), b.position(0)), 0);
    close(angle(a.position(1).yaw - b.position(0).yaw), 0);
    const after = net.choices(b.edge)[0];
    for (const [p, q] of [
      [sample(0), net.point(before, 1, true)],
      [sample(total), net.point(after, 0, true)],
    ]) {
      close(distance(p, q), 0, 0.002);
      close(angle(p.yaw - q.yaw), 0, 0.009);
    }
    for (let s = 0.05; s < total; s += 0.05) {
      const p = sample(s),
        q = sample(s - 0.05);
      close(distance(p, q), 0.05, 0.00001);
      assert.ok(Math.abs(angle(p.yaw - q.yaw)) / 0.05 < 0.17);
      for (const l of [-van.length / 2, 0, van.length / 2])
        for (const d of [-van.width / 2, van.width / 2]) {
          const v = offset(p, l, d);
          assert.ok(!enclosed(v, hatched));
          assert.ok(haraldPavement(v) || upperFrame(v).u < upperJoin + 0.01);
        }
    }
    for (const { route: r } of lanes)
      if (canPass(movement, r.movement)) {
        const other = flickArc(r.movement);
        for (let u = 0; u <= total; u += 0.4)
          for (let v = 0; v <= other.total; v += 0.4) {
            const p = sample(u),
              q = other.sample(v);
            if (distance(p, q) < 7)
              assert.ok(hullDistance(p, van, q, van) > 0.67);
          }
      }
  }
});

test("Los tres edificios se separan en quince volúmenes en el horizonte y el mapa de luz", () => {
  const rows = sites.map((s) => s.source);
  const mesh = skylineGeometry(net, rows, 0, 0);
  assert.equal(mesh.userData.buildings, 15);
  mesh.dispose();
  for (const site of sites) {
    assert.equal(flickBuilding(site.source), site);
    assert.equal(flickBuilding(site.source.slice(0, -2)), undefined);
    const parts = flickParts(site, net),
      seen: number[] = [];
    assert.ok(expandUpperBlock(site.source, net, (_, top) => seen.push(top)));
    assert.deepEqual(
      seen,
      parts.map((p) => p.top),
    );
    if (site.kind === "school") continue;
    for (const near of [true, false]) {
      const b = new Batch();
      assert.ok(upperResidence(b, site.source, net, near));
      assert.ok(
        b.xyz.every(Number.isFinite) &&
          b.xyz.length / 9 < (near ? 47000 : 8500),
        String(b.xyz.length / 9),
      );
    }
  }
  assert.equal(
    sites.flatMap((s) => s.parts).filter((p) => p.support === 6).length,
    1,
  );
});

test("Las seis maniobras con dirección, motor y cuatro apoyos a 120 Hz en seco y con agua", () => {
  let max = 0,
    lat = 0,
    lock = 0;
  for (const { route } of lanes) {
    const { movement, edges } = route,
      { total, sample } = flickArc(movement);
    for (const index of [0, 5, 10])
      for (const wet of [false, true]) {
        const s = cars[index],
          c = vehicle(index, sample(0));
        c.v = 3.5;
        c.gear = 1;
        for (const t of c.tyres) t.omega = c.v / s.wheel;
        let d = 0,
          n = 0;
        for (let j = 0; j < 20 / step && d < total - 0.3; j++) {
          const p = sample(d);
          d += (c.x - p.x) * Math.cos(p.yaw) + (c.z - p.z) * Math.sin(p.yaw);
          const q = sample(d + 2.1),
            target = d + 2.1 > total ? offset(q, d + 2.1 - total, 0) : q;
          // Pursuit controller feeds only the inputs. Never set the pose during a turn.
          const rear = offset(c, -s.staticFront * s.base, 0),
            x = target.x - rear.x,
            z = target.z - rear.z;
          const steer =
            (Math.atan(
              (2 * s.base * (z * Math.cos(c.yaw) - x * Math.sin(c.yaw))) /
                (x * x + z * z),
            ) /
              s.steer) *
            (1 + 0.012 * c.v ** 2);
          const plane = net.contactPlane(
            c,
            edges[d < edges[0].length ? 0 : 1].edge,
            s,
          );
          if (plane.patches!.some((v) => v.paintShare)) n++;
          const error = 3.65 - c.v;
          advance(
            c,
            {
              gas: clamp(0.17 + 0.85 * error, 0, 1),
              brake: clamp(-0.4 * error - 0.065, 0, 1),
              steer: clamp(steer, -1, 1),
              hand: false,
              clutch: 0,
            },
            plane,
            wet,
            true,
            false,
            undefined,
            wet ? 2 : 0,
          );
          max = Math.max(max, distance(c, sample(d)));
          assert.equal(alferezCurb(c), undefined);
          lat = Math.max(lat, Math.abs(c.ay));
          lock = Math.max(lock, Math.abs(c.wheel) / s.steer);
          for (const l of [
            -s.staticFront * s.base,
            (1 - s.staticFront) * s.base,
          ])
            for (const r of [-0.5, 0.5])
              assert.ok(!enclosed(offset(c, l, r * s.track), hatched));
        }
        assert.ok(d >= total - 0.3 && n > 70);
      }
  }
  assert.ok(max < 0.32 && lat < 2.2 && lock < 0.8);
});

test("Las reservas protegen al jugador y dan preferencia al paso recto", () => {
  const make = (key: string) => {
    const lane = lanes.find((a) => a.route.movement === key)!.route;
    const t = (lane.hold - 1) / lane.edges[0].length;
    return { ...lane.edges[0].position(t), t, lane, v: 1, wait: 0 };
  };
  for (const order of [false, true]) {
    const a = make("ES"),
      b = make("SN"),
      c = make("NS"),
      plan = new HaraldPriority();
    const queue = order ? [c, b, a] : [a, b, c];
    plan.update(queue, 1 / 30, homeSite);
    assert.ok(Number.isFinite(plan.gap(a)));
    assert.equal(plan.gap(b), Infinity);
    assert.equal(plan.gap(c), Infinity);
    plan.update([a], 1 / 30, flickArc("ES").sample(14));
    assert.ok(Number.isFinite(plan.gap(a)));
    plan.update([a], 1 / 30, homeSite);
    assert.equal(plan.gap(a), Infinity);
  }
});

function pedestrianGap(c: Pose, p: Pose) {
  const dx = p.x - c.x,
    dz = p.z - c.z,
    co = Math.cos(c.yaw),
    si = Math.sin(c.yaw);
  return (
    Math.hypot(
      Math.max(0, Math.abs(dx * co + dz * si) - van.length / 2),
      Math.max(0, Math.abs(dz * co - dx * si) - van.width / 2),
    ) - 0.32
  );
}
const sweep = !!process.env.HARALD_SWEEP;
type Driver = Traffic["agents"][number] & {
  entry: number;
  dest: number;
  entered: boolean;
  stopped: number;
};
function driver(arm: number, k: number, choice: number): Driver {
  const [edge, entry] = arms[arm],
    t = 1 - (7.8 + 9 * k) / net.len(edge);
  return {
    ...net.point(edge, t, true),
    edge,
    entry,
    dest: net.choices(entry)[choice],
    slot: 5 + 8 * (arm + 3 * k),
    next: entry,
    t,
    v: 3,
    braking: false,
    wait: 0,
    target: 0.88,
    indicator: 0,
    done: false,
    stopped: 0,
    entered: false,
  };
}
test("Seis furgonetas en tres colas, STOP, cruce de peatones y giro sin saltos", () => {
  let runs = 0,
    clearance = 100,
    ped = 100,
    yaw = 0,
    curvature = 0,
    lateral = 0,
    time = 0,
    minWait = 100;
  for (const wet of [false, true])
    for (const offset of sweep ? [1, 9, 14, 20, 25, 30, 35, 39] : [1, 14])
      for (const state of sweep ? [0, 1, 2, 3, 4, 5, 6, 7] : [2, 4, 7]) {
        const w = new Traffic(net, 0, 736, wet);
        let drivers = arms.flatMap((_, i) =>
          [0, 1].map((k) => driver(i, k, ((state >> i) + k) % 2)),
        );
        if (runs++ % 2) drivers.reverse();
        let j = 0;
        for (; j < 30 * 100 && drivers.length; j++) {
          const now = offset + j / 30;
          const before = drivers.map((c) => ({
            x: c.x,
            z: c.z,
            yaw: c.yaw,
            lane: c.lane,
          }));
          for (const a of drivers)
            if (a.edge === a.entry && !a.lane) a.next = a.dest;
          w.agents = drivers;
          w.tick(1 / 30, now, homeSite, 20021);
          const people = arms.map(([edge]) => walker(net, edge, now));
          for (const [k, a] of drivers.entries()) {
            const p = before[k],
              speed = distance(a, p) * 30,
              turn = Math.abs(angle(a.yaw - p.yaw)) * 30;
            if (flickRoute(a.lane)) {
              a.entered = true;
              yaw = Math.max(yaw, turn);
              lateral = Math.max(lateral, speed * turn);
              if (speed > 0.4) curvature = Math.max(curvature, turn / speed);
              if (
                a.lane.movement === "EN" &&
                a.lane.index === 0 &&
                a.v < 0.05 &&
                a.t * a.lane.edges[0].length > 18
              )
                a.stopped++;
            }
            for (let n = 0; n < k; n++)
              clearance = Math.min(
                clearance,
                hullDistance(a, van, drivers[n], van),
              );
            for (const b of people)
              if (b && distance(a, b) < 14)
                ped = Math.min(ped, pedestrianGap(a, b));
            if (flickRoute(p.lane) && !a.lane && p.lane.movement === "EN")
              minWait = Math.min(minWait, a.stopped);
          }
          drivers = drivers.filter(
            (a) => !(a.entered && !a.lane && a.t * net.len(a.edge) > 6.7),
          );
        }
        assert.equal(
          drivers.length,
          0,
          `bloqueo a los ${offset} s, combinación ${state}`,
        );
        time = Math.max(time, j / 30);
      }
  if (sweep)
    console.log({
      runs,
      time,
      clearance,
      ped,
      minWait,
      yaw,
      curvature,
      lateral,
    });
  assert.ok(clearance > 0.44 && ped > 2.3 && minWait >= 45 && minWait < 100);
  assert.ok(yaw < 0.63 && curvature < 0.17 && lateral < 2.5);
});

test("Cada acceso y salida mantiene libre su paso durante la fase peatonal", () => {
  let low = 1e5,
    runs = 0;
  for (const edge of arms.flatMap(([a, b]) => [a, -b])) {
    for (const wet of [false, true])
      for (const v of sweep ? [3, 6, 9] : [6])
        for (let time = 0; time < 41; time += sweep ? 0.5 : 4) {
          const w = new Traffic(net, 0, 736, wet);
          const a = {
            ...net.point(edge, 0.02, true),
            edge,
            slot: 5,
            next: 0,
            t: 0.02,
            v,
            braking: false,
            wait: 0,
            target: 0.88,
            indicator: 0,
            done: false,
          };
          w.agents = [a];
          runs++;
          for (let j = 0; j < 20 * 30; j++) {
            const now = time + j / 30;
            w.tick(1 / 30, now, homeSite, 20021);
            const p = walker(net, edge, now);
            if (p) low = Math.min(low, pedestrianGap(a, p));
            if (a.edge !== edge && a.t > 0.4) break;
          }
          assert.notEqual(a.edge, edge);
        }
  }
  if (sweep) console.log({ runs, low });
  assert.ok(low > 3.5 && low < 5);
});
