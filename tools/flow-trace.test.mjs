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
