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
