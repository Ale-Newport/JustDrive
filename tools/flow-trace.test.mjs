import test from "node:test";
import assert from "node:assert/strict";
import { observeFlow } from "./flow-trace.mjs";

test("El observador detecta un fotograma atrasado al intercambiar flota y tráfico simulado", () => {
  const a = { slot: 7 },
    b = { slot: 13 };
  const traffic = {
    agents: [a],
    get participants() {
      return [...this.agents];
    },
  };
  const flow = observeFlow(traffic);
  flow.frame(traffic.participants, [b]);
  const stale = traffic.participants;
  traffic.agents = [b];
  flow.frame(traffic.participants, [a]);
  assert.equal(flow.report().transfers, 2);
  assert.equal(flow.report().duplicates, 0);
  assert.equal(flow.report().stale, 0);
  flow.frame(stale, [a]);
  assert.equal(flow.report().duplicates, 1);
  assert.equal(flow.report().stale, 1);
  flow.frame([b, b], [a, a]);
  assert.equal(flow.report().duplicates, 3);
});

test("Al caminar se miden las poses recibidas por la escena y se excluye la espera en el bordillo", () => {
  const a = { x: 1, z: 0, walking: true, distanceWalked: 2, style: 1 };
  const traffic = {
    agents: [],
    participants: [],
    avenue: { walkers: [a] },
    commercial: { walkers: [] },
  };
  const flow = observeFlow(traffic);
  function frame(tick, u, walking = true) {
    flow.frame(
      [],
      [],
      tick,
      {},
      { x: 0, z: 0 },
      { avenueWalkers: [{ ...a, x: 1 + u, distanceWalked: 2 + u, walking }] },
    );
  }
  frame(4, 0);
  frame(5, 0.01);
  frame(6, 0.02);
  frame(7, 0.02, false);
  a.x += 0.04;
  a.distanceWalked += 0.04;
  frame(8, 0.04);
  frame(9, 0.05);
  const { walking } = flow.report();
  assert.equal(walking.pairs, 3);
  assert.equal(walking.sameRaw, 3);
  assert.equal(walking.sameShown, 0);
  assert.equal(walking.movingImages, 5);
});

test("Al dibujar entre decisiones se compara cada coche con su pose actual sin enmascarar intercambios", () => {
  const car = { slot: 3, x: 0, z: 1, v: 12 };
  const traffic = { agents: [car], participants: [car] };
  const flow = observeFlow(traffic);
  const a = { ...car, x: 0.1 },
    b = { ...car, x: 0.2 };
  const motion = { at: (_, tick) => (tick === 4 ? car : tick === 5 ? a : b) };
  const player = { x: 0, z: 0 };
  for (const tick of [4, 5, 5, 6])
    flow.frame([motion.at(car, tick)], [], tick, motion, player);
  const { movement, stale } = flow.report();
  assert.equal(stale, 0);
  assert.equal(movement.pairs, 2);
  assert.equal(movement.sameRaw, 2);
  assert.equal(movement.sameShown, 0);
  assert.equal(movement.maxShown, 0.1);
  flow.frame([a], [], 6, motion, player);
  assert.equal(flow.report().stale, 1);
});

test("La traza separa uno, dos y tres pasos por imagen y descarta las interrupciones", () => {
  const car = { slot: 4, x: 0, z: 0, v: 12 };
  const walker = { x: 1, z: 0, walking: true, distanceWalked: 1, style: 4 };
  const traffic = {
    agents: [car],
    participants: [car],
    avenue: { walkers: [walker] },
  };
  const flow = observeFlow(traffic);
  const player = { x: 0, z: 0 };
  const shown = { ...car };
  const motion = { at: () => shown };
  for (const tick of [0, 1, 3, 6, 7, 8, 12]) {
    traffic.participants = tick === 7 ? [] : [car];
    shown.x = tick * 0.095;
    const foot = {
      ...walker,
      x: 1 + tick * 0.012,
      distanceWalked: 1 + tick * 0.012,
    };
    flow.frame(tick === 7 ? [] : [shown], [], tick, motion, player, {
      avenueWalkers: tick === 7 ? [] : [foot],
    });
  }
  const { movement, walking } = flow.report();
  for (const result of [movement, walking]) {
    assert.equal(result.pairs, 3);
    assert.deepEqual(
      result.byTicks.map((row) => [row.ticks, row.pairs, row.over]),
      [
        [1, 1, 0],
        [2, 1, 0],
        [3, 1, 1],
      ],
    );
  }
});

test("El recuento separa niveles y conserva un solo contacto por pareja incluso en sentido inverso", () => {
  const a = { slot: 2, x: 1, z: 0, level: 0 };
  const b = { bus: 5, x: 2, z: 0, level: 0 };
  const c = { slot: 3, x: 1, z: 0, level: 1 };
  const traffic = { participants: [a, b, c] };
  const flow = observeFlow(
    traffic,
    (x, y) => x.level === y.level,
    () => true,
    () => ({}),
  );
  flow.step();
  traffic.participants.reverse();
  flow.step();
  flow.walker();
  flow.player(b);
  flow.player(b);
  const r = flow.report();
  assert.equal(r.checks, 2);
  assert.deepEqual(r.pairs, ["2/bus-5"]);
  assert.deepEqual(r.playerContacts, ["bus-5"]);
  assert.equal(r.pedestrianContactSteps, 1);
});

test("La traza conserva las poses de mayor solape y cuenta las muestras sin retener a los agentes", () => {
  const car = { slot: 1, x: 1, z: 0, edge: 13, v: 4 };
  const pos = { x: 2, z: 0, walking: true, style: 376, progress: 0 };
  const flow = observeFlow(
    { participants: [car] },
    () => true,
    (a, _, b) => ({ depth: 2 - Math.abs(a.x - b.x) }),
    () => ({}),
    () => 0,
  );
  for (const x of [1, 1.5, 1.25]) {
    car.x = x;
    pos.progress += 0.25;
    flow.step();
    flow.people([{ pos, d: 90 }]);
    flow.people([{ pos, d: 90 }]);
  }
  car.edge = 14;
  pos.walking = false;
  const { incidents } = flow.report();
  assert.equal(incidents.length, 1);
  const { poses, ...hit } = incidents[0];
  assert.deepEqual(hit, {
    key: "1/walker-376",
    start: 1,
    count: 3,
    depth: 1.5,
    end: 3,
    step: 2,
  });
  assert.equal(poses[0].x, 1.5);
  assert.equal(poses[0].edge, 13);
  assert.equal(poses[1].walking, true);
  assert.equal(poses[1].progress, 0.5);
});

test("Al seguir al jugador se excluyen el carril vecino, el sentido opuesto y el tablero del puente", () => {
  const shape = { length: 4, width: 1.75 };
  const follower = { slot: 0, x: 0, z: 0, yaw: 0, v: 2, level: 0 };
  const traffic = {
    participants: [
      follower,
      { ...follower, slot: 1, x: 4, z: 3 },
      { ...follower, slot: 2, x: 3, yaw: Math.PI },
      { ...follower, slot: 3, x: 2, level: 1 },
      { ...follower, slot: 4, x: 7 },
    ],
  };
  const gap = (a, size, b, other) =>
    Math.max(
      0,
      Math.hypot(a.x - b.x, a.z - b.z) - 0.5 * (size.length + other.length),
    );
  const flow = observeFlow(
    traffic,
    (a, b) => a.level === b.level,
    (...args) => gap(...args) === 0,
    () => shape,
    gap,
  );
  const walker = { pos: { x: -2, z: 0, yaw: 0, level: 0 }, d: 8 };
  flow.people([walker]);
  flow.step({ ...follower, x: 6 }, shape, 1);
  flow.people([walker, { ...walker, d: 170 }, { ...walker, d: 171 }]);
  flow.people([walker]);
  flow.step({ ...follower, x: 50 }, shape, 3);
  flow.people([]);
  const r = flow.report();
  assert.equal(r.following.steps, 1);
  assert.deepEqual(r.following.closest, {
    id: 0,
    gap: 2,
    step: 1,
    playerMps: 1,
    followerMps: 2,
  });
  assert.equal(r.pedestrians.samples, 2);
  assert.equal(r.pedestrians.mean, 1);
  assert.equal(r.pedestrians.maxClose, 1);
  assert.deepEqual(r.pedestrians.overlaps, [0]);
});
