import test from "node:test";
import assert from "node:assert/strict";
import { footstep, walkSegment } from "../core/walker-motion.ts";
import { ParkCrossing, type Walker } from "../core/crossing.ts";
import {
  PromenadeWalkers,
  promenadePose,
  loopLength,
} from "../core/paseo-walk.ts";
import { AvenueCrossings } from "../core/avenue-crossings.ts";
const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-8, a + " frente a " + b);
function person(): Walker {
  return {
    x: 0,
    z: 0,
    yaw: 0,
    walking: true,
    distanceWalked: 7,
    progress: 0.25,
    leg: { distance: 1, length: 4, turn: 0.2 },
  };
}
test("Peatones · el avance entre decisiones se limita al paso concedido y conserva cada fotograma", () => {
  const a = person(),
    before = structuredClone(a);
  walkSegment(a, 1.2, 0.021, 4, undefined, (p) => p.x * 0.1);
  const first = footstep(a, 5);
  const next = footstep(a, 7);
  close(first.x, 0.01);
  close(first.leg!.distance, 1.01);
  close(next.x, 0.021);
  close(next.progress, 0.25 + 0.021 / 4);
  close(next.distanceWalked!, 7.021);
  close(next.elevation!, 0.0021);
  assert.deepEqual(a, before);
  assert.equal(footstep(a, 8), a);
  assert.equal(footstep(next, 7), next);
});
test("Peatones · ni la acera ni el refugio se rebasan entre pasos y la espera conserva el apoyo", () => {
  const a = person();
  a.walking = false;
  assert.equal(footstep(walkSegment(a, 1.3, 1), 2), a);
  const b = person();
  b.leg!.distance = 3.993;
  b.progress = b.leg!.distance / 4;
  const q = footstep(walkSegment(b, 1.4, 0.007, 4), 3);
  close(q.leg!.distance, 4);
  close(q.progress, 1);
  close(q.x, 0.007);
});
test("Hoya · la persona espera en el bordillo si llega un vehículo y solo avanza tras recibir paso", () => {
  const p = { x: 1, z: 2, yaw: 0 };
  const crossing = new ParkCrossing(p, 0);
  crossing.tick(2.31, p, []);
  const q = footstep(crossing.person!, 3);
  close(q.z, 2 - 6.3);
  close(q.progress, 0);
  crossing.tick(5, p, []);
  assert.equal(footstep(crossing.person!, 3), crossing.person);
  const far = { ...p, x: -40 };
  crossing.tick(6, far, []);
  crossing.tick(6.1, far, []);
  const w = footstep(crossing.person!, 3);
  close(w.progress, 0.125 / 9.6);
  close(w.z, 2 - 6.3 + 12.6 * w.progress);
  crossing.tick(6 + 9.6 - 1e-13, far, []);
  const apron = footstep(crossing.person!, 3);
  close(apron.distanceWalked!, 15 + 1.1 * 0.025);
});
test("Paseo · la zancada recorre la curva y cruza el origen sin cortar la trayectoria", () => {
  const s = loopLength - 0.01;
  const a = walkSegment(
    {
      ...promenadePose(s),
      progress: s / loopLength,
      distanceWalked: s,
      walking: true,
    },
    1.2,
    Infinity,
    loopLength,
    promenadePose,
  );
  const q = footstep(a, 3),
    ref = promenadePose(s + 0.03);
  close(q.x, ref.x);
  close(q.z, ref.z);
  close(q.yaw, ref.yaw);
  close(q.progress, 0.02 / loopLength);
  const people = new PromenadeWalkers(7, true);
  for (const p of people.tick(0, []))
    assert.ok(footstep(p, 1).distanceWalked! > p.distanceWalked!);
});
test("Felo · la señal gobierna el inicio y las suelas avanzan a la vez que el cuerpo en la calzada", () => {
  const cross = new AvenueCrossings("mall", true);
  const player = { x: 45249, z: 12045, yaw: 0 };
  for (let i = 0; i < 330; i++) cross.tick(i / 30, player, [], [], () => false);
  const first = cross.walkers.find((p) => p.style === 4)!;
  assert.ok(first && !first.walking);
  assert.equal(footstep(first, 3), first);
  for (let i = 330; i < 365; i++)
    cross.tick(i / 30, player, [], [], () => true);
  const a = cross.walkers.find((p) => p.style === 4)!;
  const q = footstep(a, 3);
  const d = Math.hypot(q.x - a.x, q.z - a.z);
  assert.ok(d > 0.02 && d < 0.04);
  close(q.leg!.distance - a.leg!.distance, d);
  close(q.distanceWalked! - a.distanceWalked!, d);
});
