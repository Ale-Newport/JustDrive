import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import {
  landingClock,
  landingStance,
  type LandingSteps,
  checkLanding,
  type LandingDelay,
  threatensLanding,
} from "../core/landing-watch.ts";
import { hoyaLanding } from "../core/hoya-landing.ts";
import { Traffic, landingPair } from "../core/traffic.ts";
import { vehicle, cars } from "../core/vehicle.ts";
import { angle, distance } from "../core/network.ts";

test("Vados de Hoya · sólo detienen el inicio del cruce los vehículos en conflicto", () => {
  const r = hoyaLanding(net, 27325)!;
  const at = (u: number, q: number, heading = 0) => ({
    ...r.world(u, q),
    yaw: r.yaw + heading,
  });
  const risk = (u: number, q: number, v: number, heading = 0) =>
    threatensLanding(r, at(u, q, heading), cars[0], v, 1, 10, 0.5);
  assert.equal(risk(0, 0, 0), true);
  assert.equal(risk(-6, 1.5, 0), false);
  assert.equal(risk(-30, 1.5, 6), true);
  assert.equal(risk(30, -1.5, -6), true);
  assert.equal(risk(30, 1.5, 6), false);
  assert.equal(risk(28, -1.5, 7, Math.PI), true);
  assert.equal(risk(-20, 12, 8), false);
  assert.equal(risk(-80, -1.5, 7), false);
  assert.equal(risk(-50, -1.5, 7), false);
  assert.equal(risk(-50, 1.5, 7), true);
});

test("Vados de Hoya · el tiempo de espera queda en la grabación y afecta a ambos sentidos del mismo paso", () => {
  for (const edge of [26555, 26556]) {
    const node = net.to(edge),
      r = hoyaLanding(net, node)!;
    const start = edge === 26555 ? 34 : 16;
    const traffic = new Traffic(net, 0, 42, true, 18);
    const p = vehicle(0, { ...r.world(1, 1.5), yaw: r.yaw });
    let previous,
      active = 0,
      finish = 0;
    let snap: LandingDelay = [0, 0];
    for (let k = 0; k < 120 * 19; k++) {
      const now = start - 1 + k / 120;
      if (k === 360) Object.assign(p, r.world(18, 1.5));
      if (k % 4 === 0) traffic.tick(1 / 30, now, p, edge);
      const clock = traffic.walkTime(edge, now);
      assert.equal(clock, traffic.walkTime(-edge - 1, now));
      assert.equal(traffic.walkTime(edge === 26555 ? 26556 : 26555, now), now);
      const pair = landingPair(net, edge, clock, 18, 3)!;
      if (k === 260) snap = [...traffic.landingDelay];
      if (k < 360) {
        assert.ok(pair.every((x) => x.resting && x.action === "look"));
        assert.ok(pair.every((x) => Math.abs(r.local(x).q) > 6));
      }
      if (pair[0].walking) active++;
      else if (active && !finish) finish = k;
      if (previous)
        for (const j of [0, 1]) {
          assert.ok(distance(pair[j], previous[j]) < 0.014);
          assert.ok(Math.abs(angle(pair[j].yaw - previous[j].yaw)) < 0.025);
        }
      previous = pair;
    }
    assert.ok(active > 1000 && finish > 0);
    const offset = traffic.landingDelay[node - 27324];
    assert.ok(offset > 2 && offset < 2.7);
    assert.ok(snap[node - 27324] > 0 && snap[node - 27324] < offset);
    const now = start - 1 + 260 / 120;
    assert.ok(
      landingPair(net, edge, landingClock(node, now, snap), 18, 3)!.every(
        (p) => p.resting,
      ),
    );
    assert.ok(
      landingPair(net, edge, landingClock(node, now), 18, 3)!.every(
        (p) => p.walking,
      ),
    );
  }
});

test("Vado norte · se conserva la cesión ante la pareja que espera detrás del turismo que invade el paso", () => {
  const r = hoyaLanding(net, 27325)!;
  const observer = { ...r.world(15, 18), yaw: 0 };
  const wait: LandingDelay = [0, 0];
  for (let k = 0; k < 360; k++) {
    const now = 15 + k / 30;
    const actor = {
      ...r.world(k < 90 ? 0 : 17, 1.6),
      yaw: r.yaw,
      v: 0,
      slot: 4,
    };
    checkLanding(net, wait, 1 / 30, now, observer, [actor], []);
  }
  assert.equal(wait[0], 0);
  assert.ok(wait[1] > 2.5 && wait[1] < 2.7);
  const traffic = new Traffic(net, 1, 37, true, 18);
  const car = {
    ...net.point(26556, 1 - 26 / net.len(26556), true),
    edge: 26556,
    slot: 2,
    t: 1 - 26 / net.len(26556),
    leg: 0,
    next: 26557,
    target: 0.96,
    v: 6,
    indicator: 0,
    braking: false,
    wait: 0,
    done: false,
  };
  traffic.agents.push(car);
  const player = vehicle(0, { ...r.world(0, -1.5), yaw: r.yaw + Math.PI });
  let held = 0,
    resumed = false;
  for (let k = 0; k < 30 * 23; k++) {
    const now = 14 + k / 30;
    if (now >= 20) Object.assign(player, r.world(-22, 12));
    traffic.tick(1 / 30, now, player);
    const clock = traffic.walkTime(26556, now);
    if (now > 17 && clock < 25) {
      assert.ok((1 - car.t) * net.len(26556) > 5);
      if (!car.v) held++;
    }
    if (clock > 26 && car.v > 0.5) resumed = true;
    if (car.edge !== 26556) break;
  }
  assert.ok(traffic.landingDelay[1] > 4);
  assert.ok(held > 200 && resumed);
});

test("Hoya · un coche arranca durante el primer paso y los peatones miran desde el vado, sin retroceder entre decisiones", () => {
  for (const edge of [26556, -26556]) {
    const node = net.to(edge),
      r = hoyaLanding(net, node)!;
    const start = node === 27324 ? 34 : 16;
    const sim = new Traffic(net, 0, 42, true, 18);
    const car = vehicle(0, { ...r.world(-11, 1.52), yaw: r.yaw });
    let last = 0,
      held = 0,
      first = 0,
      release = 0;
    let snapshot:
      | { t: number; delay: LandingDelay; steps: LandingSteps; walked: number }
      | undefined;
    for (let k = -120; k < 15 * 120; k++) {
      const now = start + k / 120;
      const elapsed = Math.max(0, k / 120 - 0.3);
      car.ax = elapsed > 0 ? 2.45 : 0;
      car.v = elapsed * car.ax;
      Object.assign(car, r.world(-11 + 0.5 * elapsed * car.v, 1.52));
      if (k % 4 === 0) sim.tick(1 / 30, now, car, edge);
      const clock = sim.walkTime(edge, now);
      const pair = landingPair(net, edge, clock, 18, 3)!.map((p) =>
        landingStance(p, sim.landingSteps),
      );
      if (k < 0) continue;
      const person = pair[0],
        walked = person.distanceWalked!;
      assert.ok(walked + 1e-8 >= last && walked - last < 0.014);
      if (person.walking && walked > 0 && !first) first = k;
      if (person.action === "look" && person.resting && walked > 0) {
        assert.ok(
          pair.every((p) => p.pace === 0 && Math.abs(r.local(p).q) > 5.55),
        );
        if (held) assert.ok(Math.abs(last - walked) < 1e-8);
        held++;
        if (held === 18)
          snapshot = {
            t: now,
            delay: [...sim.landingDelay],
            steps: JSON.parse(JSON.stringify(sim.landingSteps)),
            walked,
          };
      }
      if (held && person.walking && !release) release = k;
      last = walked;
    }
    assert.ok(first > 0 && first < 10 && held > 120 && release > held);
    assert.ok(Math.abs(last - r.span) < 1e-6);
    assert.ok(snapshot);
    const replayTime = landingClock(
      node,
      snapshot.t,
      snapshot.delay,
      snapshot.steps,
    );
    const replay = landingStance(
      landingPair(net, edge, replayTime, 18, 3)![0],
      snapshot.steps,
    );
    assert.equal(replay.pace, 0);
    assert.ok(Math.abs(replay.distanceWalked! - snapshot.walked) < 1e-8);
  }
});

test("Hoya · el peatón no se para en el carril cuando el coche acelera tarde", () => {
  const r = hoyaLanding(net, 27325)!;
  const p = { ...r.world(-10, 1.6), yaw: r.yaw, v: 0, ax: 0 };
  const delay: LandingDelay = [0, 0],
    steps: LandingSteps = [];
  for (let k = 0; k < 120; k++) {
    if (k === 69) p.ax = 2.2;
    checkLanding(net, delay, 1 / 30, 16 + k / 30, p, [], [], steps);
  }
  assert.equal(steps[1], undefined);
  assert.equal(delay[1], 0);
  assert.equal(threatensLanding(r, p, cars[0], 0, 1, 10, 0, 2.2), true);
  assert.equal(threatensLanding(r, p, cars[0], 0, 1, 10, 0, -2.2), false);
  assert.equal(
    threatensLanding(
      r,
      { ...p, yaw: r.yaw + Math.PI },
      cars[0],
      0,
      1,
      10,
      0,
      -2.2,
    ),
    true,
  );
});

test("Hoya · la tangente de la curva norte no interrumpe el cruce al cambiar de tramo", () => {
  const node = 27325,
    r = hoyaLanding(net, node)!;
  const player = vehicle(0, { ...r.world(-72, 1.52), yaw: r.yaw });
  const delay: LandingDelay = [0, 0],
    steps: LandingSteps = [];
  for (const [edge, next, t] of [
    [-26559, -26558, 0.945],
    [-26558, 0, 0.015],
    [-26558, -26557, 0.036],
  ]) {
    const car = {
      ...net.point(edge, t, true),
      edge,
      next,
      v: 8.23,
      slot: 9650,
    };
    checkLanding(net, delay, 1 / 30, 16.6, player, [car], [], steps);
    assert.equal(steps[1], undefined);
  }
  assert.equal(delay[1], 0);
  // A vehicle too fast for the available distance must still be seen.
  const close = {
    ...r.world(7, -1.51),
    yaw: r.yaw + Math.PI,
    edge: -26557,
    v: 11,
    slot: 9650,
  };
  checkLanding(net, delay, 1 / 30, 16.4, player, [close], [], steps);
  assert.ok(steps[1]?.holding);
});

test("Hoya · un arranque tardío cambia la cadencia y la repetición sin parar sobre las bandas", () => {
  for (const node of [27324, 27325]) {
    const r = hoyaLanding(net, node)!,
      slot = node - 27324;
    const edge = slot ? 26556 : -26556;
    const start = slot ? 16 : 34;
    for (const side of [-1, 1]) {
      const sim = new Traffic(net, 0, 42, true, 18);
      const player = vehicle(0, { ...r.world(-8, side * 1.52), yaw: r.yaw });
      let last = 0,
        changed = 0,
        snapshot = false;
      for (let k = 0; k < 120 * 17; k++) {
        const dt = k / 120,
          now = start + dt;
        const elapsed = Math.max(0, dt - 2.5);
        player.ax = elapsed > 0 ? 2.45 : 0;
        player.v = elapsed * player.ax;
        Object.assign(
          player,
          r.world(-8 + 0.5 * elapsed * player.v, side * 1.52),
        );
        if (k % 4 === 0) sim.tick(1 / 30, now, player, edge);
        const clock = sim.walkTime(edge, now);
        const pair = landingPair(net, edge, clock, 18, 3)!.map((p) =>
          landingStance(p, sim.landingSteps),
        );
        if (!pair[0].walking) break;
        assert.ok(pair.every((p) => p.walking && !p.resting));
        const moved = pair[0].distanceWalked!;
        assert.ok(
          moved >= last &&
            moved - last <=
              (3.04 * (1 + (0.19 * Math.PI) / r.span)) / 0.94 / 120 + 1e-8,
        );
        last = moved;
        const record = sim.landingSteps[slot];
        if (record?.avoid && !record.avoid.done) {
          changed++;
          assert.ok(side > 0 ? record.rate > 1 : record.rate < 1);
          assert.equal(pair[0].action, "look");
          for (const p of pair) assert.equal((p.hurry ?? 0) > 0, side > 0);
          if (changed === 35) {
            const saved = JSON.parse(JSON.stringify(sim.landingSteps));
            const replay = landingClock(
              node,
              now,
              [...sim.landingDelay],
              saved,
            );
            const again = landingStance(
              landingPair(net, edge, replay, 18, 3)![0],
              saved,
            );
            assert.equal(again.pace, pair[0].pace);
            assert.equal(again.hurry, pair[0].hurry);
            assert.equal(again.gaze, pair[0].gaze);
            assert.ok(pair.every((p) => p.gaze! > 0.22));
            assert.ok(distance(again, pair[0]) < 1e-8);
            snapshot = true;
          }
        }
      }
      assert.ok(
        changed > 60 && snapshot && last > r.span - 0.02,
        JSON.stringify({ side, node, changed, snapshot, last, len: r.span }),
      );
      assert.ok(sim.landingDelay[slot] * side < 0);
      assert.equal(sim.landingSteps[slot], undefined);
    }
  }
});

test("Hoya · no cambia de ritmo hacia una segunda corriente de tráfico", () => {
  const r = hoyaLanding(net, 27325)!;
  const p = { ...r.world(-11, 1.56), yaw: r.yaw, v: 1, ax: 2.1 };
  const incoming = {
    ...r.world(13, -1.52),
    yaw: r.yaw + Math.PI,
    v: 5,
    slot: 1,
  };
  const steps: LandingSteps = [];
  checkLanding(net, [0, 0], 1 / 30, 18.55, p, [incoming], [], steps);
  assert.equal(steps[1], undefined);
  checkLanding(net, [0, 0], 1 / 30, 18.55, p, [], [], steps);
  assert.ok(steps[1]);
});

test("Hoya · al perder empuje el coche en la cuesta se reevalúa el hueco sin alterar una repetición guardada", () => {
  const r = hoyaLanding(net, 27325)!;
  const dt = 1 / 30,
    time = 16 + 3.4;
  const player = { ...r.world(-14, -1.55), yaw: r.yaw, v: 1.12, ax: 0.18 };
  const approaching = {
    ...r.world(10, 1.56),
    yaw: r.yaw + Math.PI,
    v: 5,
    slot: 101,
  };
  const saved = Object.freeze({
    at: time - dt,
    holding: false,
    rate: 0.34,
    avoid: Object.freeze({
      start: time - 0.55,
      side: -1,
      rate: 0.34,
      coastingSince: time - 0.2,
    }),
  });
  for (const other of [false, true]) {
    const steps: LandingSteps = [undefined, saved];
    checkLanding(
      net,
      [0, 0],
      dt,
      time,
      player,
      other ? [approaching] : [],
      [],
      steps,
    );
    assert.ok(steps[1]?.avoid);
    assert.equal(steps[1].avoid.rate > 1, !other);
    const delta = steps[1].rate - saved.rate;
    assert.ok(
      other
        ? delta <= 0 && delta >= -1.82 * dt - 1e-9
        : delta > 0 && delta <= 1.52 * dt + 1e-9,
    );
    assert.equal(saved.avoid.rate, 0.34);
    assert.notEqual(steps[1], saved);
  }
});

test("Hoya · un coche lento aún por llegar no fuerza a recuperar el paso justo delante del capó", () => {
  const r = hoyaLanding(net, 27324)!;
  const dt = 1 / 30,
    time = 34 + 7.6;
  const steps: LandingSteps = [
    {
      at: time - dt,
      holding: false,
      rate: 0.34,
      avoid: { start: time - 4.9, side: 1, rate: 0.34 },
    },
  ];
  const player = {
    ...r.world(4.5, -1.55),
    yaw: r.yaw + Math.PI,
    v: 4.7,
    ax: 0.94,
  };
  checkLanding(net, [3, 0], dt, time, player, [], [], steps);
  assert.ok(steps[0]?.avoid && !steps[0].avoid.done);
  assert.ok(steps[0].rate <= 0.34 && steps[0].rate > 0.28);
});

test("Hoya · un breve corte de empuje a mitad de la salida mantiene la espera del segundo carril", () => {
  const r = hoyaLanding(net, 27324)!;
  const steps: LandingSteps = [],
    delay: [number, number] = [0, 0];
  const p = { ...r.world(16.6, -1.55), yaw: r.yaw + Math.PI, v: 1.55, ax: 2.4 };
  for (let i = 0; i < 18; i++) {
    p.ax = i % 5 === 0 ? 2.4 : 0.11;
    checkLanding(net, delay, 1 / 30, 36.69 + i / 30, p, [], [], steps);
    assert.ok(steps[0]?.avoid && steps[0].avoid.rate < 1);
    assert.equal(steps[0].avoid.coastingSince === undefined, i % 5 === 0);
  }
});

test("Hoya · el arranque muy próximo da tiempo a alargar el paso sin reaccionar a coches lejanos o al ralentí", () => {
  const r = hoyaLanding(net, 27325)!;
  function pace(u: number, ax: number) {
    const p = { ...r.world(u, 1.52), yaw: r.yaw, v: 0.23, ax };
    const steps: LandingSteps = [];
    checkLanding(net, [0, 0], 1 / 30, 16 + 2.7, p, [], [], steps);
    return steps[1]?.avoid?.rate ?? 1;
  }
  assert.ok(pace(-6, 2.45) > 1);
  assert.equal(pace(-11, 2.45), 1);
  assert.equal(pace(-6, 0.2), 1);
});

test("Hoya · ante el segundo carril se reserva el paso mínimo para cuando ya no hay margen para apresurarse", () => {
  const r = hoyaLanding(net, 27325)!;
  function pace(u: number, ax: number) {
    const p = { ...r.world(u, 1.52), yaw: r.yaw, v: 0.23, ax };
    const steps: LandingSteps = [];
    checkLanding(net, [0, 0], 1 / 30, 51 + 4, p, [], [], steps);
    assert.ok(steps[1] && !steps[1].holding);
    return steps[1].avoid!.rate;
  }
  assert.equal(pace(-6.5, 3.3), 0.15);
  assert.ok(pace(-6.5, 2) > 1);
  assert.ok(pace(-7.5, 3.3) > 1);
});
