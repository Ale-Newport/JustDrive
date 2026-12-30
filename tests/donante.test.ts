import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import survey from "../core/donante.json";
import {
  aisleMarks,
  aisleCars,
  aisleTrim,
  aislePoint,
} from "../core/donante.ts";
import {
  aisleJoin,
  onPilar,
  pilarAccess,
  pilarRoute,
  pilarTurns,
  PilarPriority,
} from "../core/pilar-lanes.ts";
import { pilarPoint, pilarWalls, pilarCars } from "../core/pilar.ts";
import { cars, vehicle, advance, shift, gearRPM } from "../core/vehicle.ts";
import { sackCurb } from "../core/parking.ts";
import { at, frame } from "../core/light-frame.ts";
import {
  angle,
  clamp,
  distance,
  type RoadPlane,
  type Pose,
} from "../core/network.ts";
import { hullDistance, trafficModel, bodyCenter } from "../core/contact.ts";
import { Traffic } from "../core/traffic.ts";
import { patchGrip } from "../core/surface.ts";

test("Donante · las marcas siguen los perfiles del vuelo actual y llegan hasta las dos filas del pasillo", () => {
  assert.equal(net.way(56631)[0], survey.way);
  assert.equal(net.to(56632), net.from(76364));
  assert.equal(net.to(76363), net.from(76364));
  assert.deepEqual(
    survey.rows.map((row) => row.observed.length),
    [29, 10, 4],
  );
  for (const row of survey.rows) {
    assert.ok(row.step > 2.42 && row.step < 2.56 && row.scatter < 0.035);
    for (const x of row.observed)
      assert.ok(
        Math.abs(
          (x - row.first) / row.step - Math.round((x - row.first) / row.step),
        ) < 0.06,
      );
  }
  assert.equal(aisleMarks.length, 103);
  for (const i of [188710, 56630, 56668, 76366, 224648]) {
    const trim = aisleTrim(i, net.len(i))!;
    const t = (i === 76366 ? trim.start : trim.end) / net.len(i);
    const p = net.point(i, t, true);
    assert.ok(!sackCurb(vehicle(6, p), net.way(i)[0]));
  }
  for (const p of aisleCars)
    for (const other of pilarCars)
      if (p !== other)
        assert.ok(
          hullDistance(p, cars[p.index], other, cars[other.index]) > 0.25,
        );
});

test("Al aparcar, una rueda puede pisar la línea mojada sin que cambie el apoyo de la opuesta", () => {
  for (const [j, edge] of [
    [0, 188710],
    [1, 56630],
    [2, 56668],
  ]) {
    const row = survey.rows[j],
      q = [2, -9, 23][j];
    const spec = cars[0],
      x = row.observed[1];
    const p = {
      ...pilarPoint(...aislePoint(x, q)),
      yaw: survey.yaw + Math.PI * 0.5,
    };
    const pose = at(-(1 - spec.staticFront) * spec.base, spec.track / 2, p);
    const wheels = net.contactPlane(pose, edge, spec).patches!;
    assert.ok(wheels[0].paintShare! > 0.35);
    assert.ok(!wheels[1].paintShare);
    assert.ok(patchGrip(wheels[0], true) < patchGrip(wheels[1], true));
    assert.ok(wheels[0].height > 0 && wheels[0].height <= 0.001);
  }
});

test("Las dos direcciones de Virgen del Pilar y Guillermo conservan el apoyo entre el cruce y las secciones de enlace", () => {
  for (const edge of [
    224665, -224665, 76364, -76364, 76365, -76365, 76366, -76366, 224649,
    -224649, 56630, 188710, 56668,
  ]) {
    const length = net.len(edge);
    for (const spec of cars)
      for (let k = 0; k <= 100; k++) {
        const d = (k * length) / 100;
        if (
          (edge === 56630 && d < 2) ||
          (edge === 188710 && d < 8) ||
          (edge === 56668 && d < 34)
        )
          continue;
        const p = net.point(edge, edge < 0 ? 1 - d / length : d / length, true);
        const plane = net.contactPlane(p, edge, spec);
        assert.ok(
          Math.abs(plane.twist) < 0.008 &&
            Math.abs(plane.bank) < 0.065 &&
            Math.abs(plane.grade) < 0.055,
          JSON.stringify({ edge, d, plane }),
        );
      }
  }
});

test("Guillermo · continuidad del guiado y de los bordillos por el aparcamiento", () => {
  const lane = pilarAccess(56631, 56632)!;
  let prev = net.point(56630, 1, true);
  for (const e of lane.edges) {
    assert.ok(distance(prev, e.position(0)) < 0.002);
    assert.ok(Math.abs(angle(prev.yaw - e.position(0).yaw)) < 0.025);
    for (let i = 0; i < 101; i++) {
      const p = e.position(i / 100);
      assert.equal(sackCurb(vehicle(6, p), net.way(e.edge)[0]), undefined);
      if (e.edge !== 76364) assert.ok(Math.abs(angle(prev.yaw - p.yaw)) < 0.04);
      prev = p;
    }
  }
  // Sample the kerbs themselves on both sides of the sector boundary.
  let checked = 0;
  const spec = cars[2];
  for (const k of pilarWalls) {
    if (k.x < 46384 || k.z < 10161 || k.z > 10210) continue;
    const pose = {
      x: k.x + k.tx * k.length * 0.5 + k.nx * 0.06,
      z: k.z + k.tz * k.length * 0.5 + k.nz * 0.06,
      yaw: Math.atan2(k.tz, k.tx),
    };
    const tyre = at(-(1 - spec.staticFront) * spec.base, spec.track / 2, pose);
    assert.ok(sackCurb(vehicle(2, tyre), survey.way));
    checked++;
  }
  assert.ok(checked > 300);
});

test("Una salida ocupada retiene solo a los que siguen esa salida", () => {
  for (const key of pilarTurns) {
    const lane = pilarRoute(key);
    const arriving = (l: typeof lane) => {
      const s = l.hold - 4;
      l.index = l.edges.findIndex((e, j) => s < l.offsets[j] + e.length);
      return {
        ...l.position(s),
        lane: l,
        t: (s - l.offsets[l.index]) / l.edges[l.index].length,
      };
    };
    const p = arriving(lane);
    const next = new PilarPriority();
    const exit = lane.position(lane.release + 3.6);
    next.update([p], exit, []);
    assert.ok(Number.isFinite(next.gap(p)));
    const other = pilarRoute(
      pilarTurns.find((k) => k[0] === key[0] && k !== key)!,
    );
    const q = arriving(other);
    next.update([q], exit, []);
    assert.equal(next.gap(q), Infinity);
    next.update([p], pilarPoint(-32, 16), []);
    assert.equal(next.gap(p), Infinity);
  }
});

test("Al doblar en los dos pasillos se frena detrás de la cola y se arranca al despejarse", () => {
  for (const wet of [false, true]) {
    for (const from of [188710, 56630]) {
      const tr = new Traffic(net, 0, 27, wet);
      const west = from === 188710;
      const blocker = west
        ? net.point(56608, 0.21, true)
        : net.point(76363, 0.7, true);
      const lane = pilarAccess(from + 1, from + 2)!;
      const e = lane.edges[0];
      const t = 1 - 2.75 / e.length;
      const params = {
        wait: 0,
        target: 0.9,
        indicator: 0,
        done: false,
        braking: false,
      };
      const leader = {
        ...params,
        ...e.position(t),
        t,
        v: 0,
        edge: e.edge,
        next: e.next!,
        lane,
        slot: 6,
      };
      const s = 1 - 14 / net.len(from);
      const follower = {
        ...params,
        ...net.point(from, s, true),
        t: s,
        v: 5,
        edge: from,
        next: from + 1,
        slot: 5,
      };
      tr.agents.push(leader, follower);
      let gap = Infinity;
      for (let n = 0; n < 750; n++) {
        tr.tick(
          1 / 30,
          n / 30,
          n < 300 ? blocker : pilarPoint(-42, 45),
          n < 300 ? (west ? 56608 : 76363) : 0,
        );
        gap = Math.min(
          gap,
          hullDistance(
            leader,
            cars[trafficModel(6)],
            follower,
            cars[trafficModel(5)],
          ),
        );
        if (n === 299) {
          assert.equal(leader.edge, from + 1);
          assert.ok(follower.v < 0.05 && leader.v < 0.05);
        }
        if (follower.edge === from + 2) break;
      }
      assert.equal(follower.edge, from + 2);
      assert.ok(gap > 0.45, JSON.stringify({ from, wet, gap }));
    }
  }
});

test("Al entrar un coche desde Virgen del Pilar, el que sale de Donante espera con el morro fuera de Guillermo o termina su giro", (t) => {
  let gap = Infinity,
    first = 0,
    second = 0;
  for (const wet of [false, true])
    for (let k = 0; k <= 32; k++) {
      const tr = new Traffic(net, 0, 26, wet);
      const lane = pilarRoute("WE");
      // Sweep the arrival through the point where the exit becomes visible.
      const s = lane.offsets[2] - 3 + k * 0.4;
      lane.index = lane.edges.findIndex(
        (e, j) => s < lane.offsets[j] + e.length,
      );
      const e = lane.edges[lane.index];
      const params = {
        wait: 0,
        target: 0.97,
        indicator: 0,
        done: false,
        braking: false,
      };
      const a = {
        ...params,
        ...lane.position(s),
        lane,
        edge: e.edge,
        t: (s - lane.offsets[lane.index]) / e.length,
        slot: 7,
        v: 4.35,
        next: e.next!,
      };
      const b = {
        ...params,
        ...net.point(56631, 0, true),
        edge: 56631,
        t: 0,
        slot: 3,
        v: 2.15,
        next: 56632,
      };
      tr.agents.push(b, a);
      let stopped = false;
      for (let n = 0; n < 30 * 24; n++) {
        tr.tick(1 / 30, n / 30, pilarPoint(-27, -25));
        gap = Math.min(
          gap,
          hullDistance(
            a,
            cars[trafficModel(a.slot)],
            b,
            cars[trafficModel(b.slot)],
          ),
        );
        if (b.v < 0.05 && b.edge === 56631) {
          stopped = true;
          assert.ok(
            (1 - b.t) * pilarAccess(56631, 56632)!.edges[0].length > 2.15,
            JSON.stringify({ wet, k, n, t: b.t }),
          );
        }
        if (a.edge === 76364 && b.edge === 76364) break;
      }
      assert.equal(a.edge, 76364);
      assert.equal(b.edge, 76364);
      if (stopped) second++;
      else first++;
    }
  t.diagnostic(JSON.stringify({ gap, first, second }));
  assert.ok(first && second && gap > 0.4);
});

test("Salida a Diego · las dos curvas enlazan por tangencia antes del ceda", () => {
  const turn = pilarAccess(188711, 188712)!;
  let previous = net.point(188710, 1, true);
  for (const arc of turn.edges) {
    assert.ok(distance(previous, arc.position(0)) < 0.001);
    for (let n = 0; n <= 100; n++) {
      const p = arc.position(n / 100);
      assert.ok(Math.abs(angle(previous.yaw - p.yaw)) < 0.035);
      assert.ok(!sackCurb(vehicle(6, p), net.way(arc.edge)[0]));
      previous = p;
    }
  }
  for (const direction of ["SE", "SW"] as const) {
    const l = pilarRoute(direction);
    assert.ok(distance(previous, l.position(aisleJoin)) < 0.001);
    assert.ok(Math.abs(angle(previous.yaw - l.position(aisleJoin).yaw)) < 0.01);
    assert.ok(l.hold - aisleJoin > 5);
  }
});

test("Al salir del pasillo se conserva la posición y se espera al despeje del disco", (t) => {
  let twist = 0,
    change = 0,
    count = 0,
    shortest = Infinity;
  const seen = new Set<string>();
  for (const wet of [false, true])
    for (const occupied of [false, true])
      for (let slot = 0; slot < 8; slot++) {
        const traffic = new Traffic(net, 0, slot, wet);
        const car: Traffic["agents"][number] = {
          ...net.point(188710, 0.76, true),
          t: 0.76,
          edge: 188710,
          slot,
          v: 5,
          indicator: 0,
          target: 0.91,
          done: false,
          braking: false,
          wait: 0,
          next: 188711,
        };
        const entry = pilarRoute(slot % 2 ? "SE" : "SW");
        const station = entry.hold - 3.54;
        const leader = {
          ...car,
          ...entry.position(station),
          slot: (slot + 3) % 8,
          lane: entry,
          v: 0,
          edge: 56609,
          t: station / entry.edges[0].length,
          next: entry.edges[0].next!,
        };
        traffic.agents.push(car);
        if (occupied) traffic.agents.push(leader);
        let waited = 0,
          joined = false;
        let prior;
        const spec = { ...cars[trafficModel(slot)], staticFront: 0.5 };
        for (let n = 0; n < 45 * 30; n++) {
          const before = { ...car };
          traffic.tick(
            1 / 30,
            n / 30,
            n < 600 ? pilarPoint(1, 2) : pilarPoint(-42, 45),
            n < 600 ? 56609 : 0,
          );
          assert.ok(distance(before, car) < 0.27);
          assert.ok(Math.abs(angle(car.yaw - before.yaw)) < 0.03);
          if (before.edge === 188712) assert.equal(car.indicator, 1);
          if (car.edge === 188712) {
            const r = net.contactPlane(car, car.edge, spec);
            twist = Math.max(twist, Math.abs(r.twist));
            if (prior)
              change = Math.max(change, Math.abs(r.twist - prior.twist));
            prior = r;
            count++;
          }
          if (occupied) {
            assert.ok(
              hullDistance(
                car,
                cars[trafficModel(slot)],
                leader,
                cars[trafficModel(leader.slot)],
              ) > 1,
            );
            if (n < 600) {
              assert.ok(car.edge === 188710 || car.edge === 188711);
              if (car.edge === 188711 && car.v < 0.05) waited++;
            }
          }
          const lane = car.lane;
          if (onPilar(lane)) {
            seen.add(lane.pilar);
            joined = true;
            if (n < 600) {
              assert.ok(
                !lane.index && lane.hold - car.t * lane.edges[0].length > 3.5,
              );
              if (car.v < 0.05) waited++;
            }
          } else if (joined) break;
        }
        assert.ok(prior);
        shortest = Math.min(shortest, waited);
        assert.ok(waited > 240);
        assert.ok(car.edge === -224666 || car.edge === 76364);
      }
  t.diagnostic(JSON.stringify({ count, twist, change, shortest }));
  assert.ok(twist < 0.0026 && change < 0.00023);
  assert.deepEqual(seen, new Set(["SW", "SE"]));
});

test("Los ocho nodos del PBF encajan en el mapa y los dos pasillos se recorren sin saltos de rumbo", (t) => {
  let heading = 0,
    grade = 0,
    bank = 0,
    twist = 0,
    n = 0,
    step = 0;
  for (const [first, link] of [
    [56628, survey.links.east],
    [188708, survey.links.west],
  ] as const) {
    assert.ok(link.rounding < 0.071);
    for (const [j, [x, z]] of link.points.entries()) {
      const edge = first + Math.min(j, 2);
      assert.equal(net.way(edge)[0], link.way);
      assert.ok(
        distance(net.point(edge, j === 3 ? 1 : 0), pilarPoint(x, z)) < 0.001,
      );
    }
    for (const sign of [-1, 1]) {
      let last: { edge: number; p: Pose; planes: RoadPlane[] } | undefined;
      for (const id of sign > 0
        ? [first, first + 1, first + 2]
        : [first + 2, first + 1, first]) {
        const edge = sign * id,
          length = net.len(edge),
          count = Math.ceil(length / 0.05);
        for (let i = 0; i <= count; i++) {
          const f = i / count;
          if (id === first + 2 && (sign > 0 ? f : 1 - f) * length > 11)
            continue;
          const p = net.point(edge, f, true);
          if (last) {
            const d = distance(p, last.p);
            assert.ok(d < 0.051 && (last.edge === edge || d < 0.001));
            heading = Math.max(heading, Math.abs(angle(p.yaw - last.p.yaw)));
          }
          const planes = cars.map((spec) => net.contactPlane(p, edge, spec));
          for (const [j, r] of planes.entries()) {
            n++;
            grade = Math.max(grade, Math.abs(r.grade));
            bank = Math.max(bank, Math.abs(r.bank));
            twist = Math.max(twist, Math.abs(r.twist));
            if (last)
              step = Math.max(
                step,
                Math.abs(r.grade - last.planes[j].grade),
                Math.abs(r.bank - last.planes[j].bank),
              );
          }
          last = { edge, p, planes };
        }
      }
    }
  }
  const access = pilarAccess(56608, -188712)!.edges.at(-1)!.position(1);
  const next = net.point(-188709, 0, true);
  assert.ok(
    distance(access, next) < 0.001 &&
      Math.abs(angle(access.yaw - next.yaw)) < 0.01,
  );
  t.diagnostic(JSON.stringify({ n, heading, grade, bank, twist, step }));
  assert.ok(
    heading < 0.014 &&
      grade < 0.045 &&
      bank < 0.067 &&
      twist < 0.0075 &&
      step < 0.0011,
  );
});

test("El tráfico frena para las dos curvas de cada pasillo en ambos sentidos", (t) => {
  let count = 0,
    yaw = 0,
    motion = 0;
  const speeds = [0, 0];
  for (const first of [188708, 56628])
    for (const sign of [1, -1])
      for (const wet of [false, true])
        for (let slot = 0; slot < 8; slot++) {
          const traffic = new Traffic(net, 0, slot, wet);
          const edge = sign === 1 ? first : -(first + 2);
          const start = sign === 1 ? 0.01 : 1 - 18 / net.len(edge);
          const a = {
            ...net.point(edge, start, true),
            t: start,
            v: 3,
            edge,
            next: edge + 1,
            slot,
            target: 0.94,
            wait: 0,
            indicator: 0,
            braking: false,
            done: false,
          };
          traffic.agents.push(a);
          let slowed = false,
            accelerated = false;
          for (let n = 0; n < 600; n++) {
            const before = { ...a };
            traffic.tick(1 / 30, n / 30, pilarPoint(1, -10), 0);
            assert.ok(a.edge >= edge && a.edge <= edge + 2);
            yaw = Math.max(yaw, Math.abs(angle(a.yaw - before.yaw)));
            motion = Math.max(motion, distance(a, before));
            if (a.edge === edge + 1) {
              speeds[+wet] = Math.max(speeds[+wet], a.v);
              assert.ok(a.v > 2 && a.v < (wet ? 2.45 : 2.85));
              slowed = true;
            }
            if (a.edge === edge + 2 && a.v > 3.1) {
              accelerated = true;
              break;
            }
          }
          assert.ok(slowed && accelerated);
          count++;
        }
  t.diagnostic(JSON.stringify({ count, speeds, yaw, motion }));
  assert.ok(yaw < 0.021 && motion < 0.19);
});

// Both vehicles run through the same contact-plane and drivetrain
// integrator as the player. These two drivers only control the pedals,
// gear selector and steering. The straight lies between occupied bays.
test("Donante · encuentro entre dos turismos y retirada de la furgoneta en los dos pasillos", (t) => {
  const van = cars.findIndex((s) => s.name === "Furgoneta ligera");
  assert.ok(van >= 0);
  const position = (u: number, q: number, dir: number) => ({
    ...pilarPoint(...aislePoint(u, q)),
    yaw: survey.yaw + (dir > 0 ? 0 : Math.PI),
  });
  const result = [];
  for (const [id, centre] of [
    [56630, -4.43],
    [188710, 6.42],
  ])
    for (const wet of [false, true])
      for (const dir of [-1, 1])
        for (const retreat of [false, true]) {
          const axis = position(63, centre, dir);
          function start(index: number, sign: number) {
            const car = vehicle(
              index,
              position(
                63 - 10 * dir * sign,
                centre + (retreat ? 0 : 1) * dir * sign,
                dir * sign,
              ),
            );
            car.v = 2.1;
            car.gear = 1;
            car.rpm = gearRPM(car, 1);
            for (const wheel of car.tyres)
              wheel.omega = car.v / cars[index].wheel;
            return car;
          }
          const a = start(retreat ? van : 2, 1),
            b = start(3, -1);
          const sa = cars[a.index],
            sb = cars[b.index];
          let yieldAt = Infinity,
            reverseAt = Infinity,
            back = 0,
            waiting = 0;
          let gap = Infinity,
            parked = Infinity,
            deviation = 0,
            load = Infinity;
          let rearStop = Infinity;
          const edge = -id * dir;
          function travel(c: typeof a) {
            return frame(bodyCenter(c, cars[c.index]), axis).u;
          }
          const diagnostic = () =>
            JSON.stringify({
              id,
              wet,
              dir,
              retreat,
              a: travel(a),
              b: travel(b),
              back,
              gap,
              parked,
              deviation,
              load,
              waiting,
              gear: a.gear,
              v: a.v,
            });
          function step(c: typeof a, i: number, sign: number, limit: number) {
            const spec = cars[c.index];
            const origin = position(
              63,
              centre + (retreat ? 0 : 1) * dir * sign,
              dir * sign,
            );
            const p = bodyCenter(c, spec),
              reverse = c.gear < 0;
            const diff = frame(p, origin).q;
            const err = angle(c.yaw - origin.yaw);
            // Directional damping changes sign when reversing.
            const steer = clamp(
              (-0.41 * diff - (reverse ? -1 : 1) * 1.75 * err) / spec.steer,
              -1,
              1,
            );
            const surface = net.contactPlane(c, i, spec);
            const command =
              (limit - (reverse ? -c.v : c.v)) * 1.6 +
              (reverse ? -1 : 1) * surface.grade * 9.81;
            advance(
              c,
              {
                gas: limit ? clamp(0.05 + command / 3.5, 0, 0.45) : 0,
                brake: limit ? clamp(-command / 6, 0, 1) : 0.55,
                steer,
                clutch: 0,
                hand: false,
              },
              surface,
              wet,
              true,
              false,
              undefined,
              wet ? 3 : 0,
            );
            assert.ok(!sackCurb(c, net.way(i)[0]), diagnostic());
            const now = bodyCenter(c, spec);
            deviation = Math.max(deviation, Math.abs(frame(now, origin).q));
            for (const tyre of c.tyres) load = Math.min(load, tyre.load);
            for (const q of pilarCars) {
              if (Math.abs(q.x - now.x) > 9 || Math.abs(q.z - now.z) > 9)
                continue;
              parked = Math.min(
                parked,
                hullDistance(now, spec, q, cars[q.index]),
              );
            }
          }
          let n = 0;
          for (; n < 2400; n++) {
            const before = hullDistance(
              bodyCenter(a, sa),
              sa,
              bodyCenter(b, sb),
              sb,
            );
            if (retreat && before < 6 && !Number.isFinite(yieldAt)) yieldAt = n;
            if (
              n >= yieldAt &&
              n < reverseAt &&
              Math.abs(a.v) < 0.005 &&
              Math.abs(b.v) < 0.005
            ) {
              if (++waiting === 180) {
                assert.ok(shift(a, -1, 1, true));
                reverseAt = n;
                rearStop = travel(a);
              }
            }
            step(
              a,
              edge,
              1,
              n < yieldAt ? 2.1 : n >= reverseAt + 30 && back < 5.7 ? 1.4 : 0,
            );
            step(b, -edge, -1, n < yieldAt ? 2.1 : 0);
            const d = hullDistance(
              bodyCenter(a, sa),
              sa,
              bodyCenter(b, sb),
              sb,
            );
            gap = Math.min(gap, d);
            if (n >= reverseAt) {
              back = rearStop - travel(a);
              assert.ok(Math.abs(b.v) < 0.01, diagnostic());
              if (back >= 5.7 && Math.abs(a.v) < 0.005) break;
            }
            if (!retreat && travel(a) > 6 && travel(b) < -6) break;
          }
          assert.ok(
            n < 2400 &&
              gap > 0.3 &&
              parked > 0.32 &&
              deviation < 0.03 &&
              load > 0,
            diagnostic(),
          );
          if (retreat)
            assert.ok(
              back >= 5.7 && back < 6.2 && waiting === 180 && gap > 4.8,
              diagnostic(),
            );
          result.push({
            id,
            wet,
            dir,
            retreat,
            gap,
            parked,
            deviation,
            load,
            back,
            seconds: (n + 1) / 120,
          });
        }
  assert.equal(result.length, 16);
  for (const retreat of [false, true]) {
    const rows = result.filter((r) => r.retreat === retreat);
    t.diagnostic(
      JSON.stringify({
        retreat,
        trials: rows.length,
        minGap: Math.min(...rows.map((r) => r.gap)),
        minParked: Math.min(...rows.map((r) => r.parked)),
        maxDeviation: Math.max(...rows.map((r) => r.deviation)),
        maxBack: Math.max(...rows.map((r) => r.back)),
        maxSeconds: Math.max(...rows.map((r) => r.seconds)),
      }),
    );
  }
});
