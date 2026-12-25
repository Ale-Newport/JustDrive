import { clamp, lanes, width, type Network, type Way } from "./network.ts";

// Every driver is somebody. The number of the car decides how close they
// follow, how long they take to start at a green light, whether they keep to
// the kerb or to the middle, and how much of a hurry they are in.
export type Manner = {
  // Seconds to the car in front, and metres left when both stop.
  headway: number;
  room: number;
  // Seconds from the moment the way is clear until the car moves.
  reaction: number;
  power: number;
  // Metres to the right of the middle of the lane.
  side: number;
  // Seconds before losing patience with somebody who blocks the street.
  patience: number;
};
const part = (id: number, k: number) => {
  let t = Math.imul(id * 31 + k * 7919 + 17, 2654435761) >>> 0;
  t = Math.imul(t ^ (t >>> 15), 2246822507) >>> 0;
  return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
};
const known = new Map<number, Manner>();
export function manner(id: number): Manner {
  let m = known.get(id);
  if (!m) {
    const calm = part(id, 1);
    known.set(
      id,
      (m = {
        headway: 0.75 + 0.75 * calm,
        room: 1.3 + 1.1 * part(id, 2),
        reaction: 0.35 + 1.05 * part(id, 3) ** 2,
        power: 0.8 + 0.4 * (1 - calm),
        side: 0.34 * (part(id, 4) - 0.5),
        patience: 5 + 9 * calm,
      }),
    );
  }
  return m;
}
// Motorways and dual carriageways, where the traffic goes over 82 km/h.
export const swift = (r: Way) => r[3] <= 1;
export const cruise = (net: Network, i: number) => {
  const r = net.way(i);
  return Math.min(swift(r) ? 31 : 23, (r[7] || (r[3] <= 2 ? 70 : 30)) / 3.6);
};

export type Driver = {
  x: number;
  z: number;
  slot?: number;
  edge: number;
  t: number;
  v: number;
  held?: number;
  // Zero in the right lane and one in the next lane to the left.
  beside?: number;
  wish?: number;
  // Seconds since the way was clear.
  alert?: number;
  honk?: number;
};
export const sameLane = (a: Driver, b: Driver) =>
  Math.abs((a.beside ?? 0) - (b.beside ?? 0)) < 0.62;

// Metres of motorway ahead with a second lane, up to a limit.
export function open(net: Network, list: readonly number[], t: number) {
  let s = -t * net.len(list[0]);
  for (const i of list) {
    if (!i || s > 320) break;
    const r = net.way(i);
    if (!swift(r) || !r[4] || r[9] || lanes(r) < 2 || r[8] < 0) break;
    s += net.len(i);
  }
  return s;
}
type Other = Driver & { ahead: number; row: number };
// Overtake on the left when the one in front is slower, and go back to the
// right as soon as there is room, as the law asks.
export function overtake(
  a: Driver,
  wanted: number,
  clear: number,
  others: readonly Other[],
  dt: number,
) {
  const lane = a.beside ?? 0;
  const free = (side: number, front: number, back: number) =>
    others.every(
      (b) =>
        Math.abs(b.row - side) > 0.62 ||
        b.ahead > front + Math.max(0, a.v - b.v) * 4 ||
        b.ahead < -back - Math.max(0, b.v - a.v) * 4,
    );
  let wish = a.wish ?? 0;
  if (clear < 90) wish = 0;
  else if (!wish) {
    const slow = others.some(
      (b) =>
        Math.abs(b.row) < 0.62 &&
        b.ahead > 0 &&
        b.ahead < 12 + 2.6 * a.v &&
        b.v < wanted - 2.2,
    );
    if (slow && a.v > 11 && clear > 220 && free(1, 24, 13)) wish = 1;
  } else if (
    free(0, 12, 14) &&
    !others.some(
      (b) =>
        Math.abs(b.row) < 0.62 &&
        b.ahead > 0 &&
        b.ahead < 25 + 3 * a.v &&
        b.v < wanted - 1.2,
    )
  )
    wish = 0;
  a.wish = wish;
  // Nobody cuts in front of a car that is already there.
  const blocked = lane > 0 && !wish && !free(0, 9, 9);
  if (!blocked || clear < 25)
    a.beside = clamp(lane + clamp(wish - lane, -0.3 * dt, 0.3 * dt), 0, 1);
  return Math.abs(wish - (a.beside ?? 0)) > 0.04
    ? Math.sign((a.beside ?? 0) - wish)
    : 0;
}
// Metres that a car is to the left of its lane while it overtakes.
export const shift = (r: Way, beside: number) => {
  const s = beside * beside * (3 - 2 * beside);
  return (s * width(r)) / lanes(r);
};
