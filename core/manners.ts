import { clamp, lanes, width, type Network, type Way } from "./network.ts";

// Every driver is somebody. The number of the car decides how close they
// follow, how long they take to start at a green light, whether they keep to
// the kerb or to the middle, and how much of a hurry they are in.
export type Manner = {
  profile: "prudente" | "regular" | "previsor" | "decidido";
  // Additional time kept on wet streets and how soon to ease off.
  rainGap: number;
  coast: number;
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
    const profile =
      calm > 0.77
        ? "prudente"
        : calm < 0.2
          ? "decidido"
          : part(id, 5) < 0.36
            ? "previsor"
            : "regular";
    known.set(
      id,
      (m = {
        profile,
        coast:
          profile === "previsor"
            ? 1.25
            : profile === "prudente"
              ? 1.5
              : profile === "regular"
                ? 1.85
                : 2.08,
        rainGap:
          profile === "prudente" ? 0.65 : profile === "decidido" ? 0.28 : 0.45,
        headway: 0.75 + 0.75 * calm,
        room: 1.3 + 1.1 * part(id, 2),
        reaction: 0.35 + 0.57 * part(id, 3) ** 2 + 0.48 * calm,
        power: 0.8 + 0.4 * (1 - calm),
        side: 0.34 * (part(id, 4) - 0.5),
        patience: 5 + 9 * calm,
      }),
    );
  }
  return m;
}
// Roll into the throttle as the queue moves, instead of requesting full
// drive torque on the first decision. Scale the available tractive force,
// preserving the lower limits for grip, turns and the vehicle itself.
export function takeUp(driver: Manner, wet: boolean, speed: number) {
  const full = Math.min(1, driver.power);
  if (speed >= 0.72) return full;
  const first =
    driver.profile === "prudente"
      ? 0.46
      : driver.profile === "previsor"
        ? 0.53
        : driver.profile === "regular"
          ? 0.65
          : 0.79;
  const initial = wet ? first * 0.88 : first;
  const t = Math.max(0, speed) / 0.72;
  return full * (initial + (1 - initial) * t * (2 - t));
}

// Extra seconds a driver wants behind the rear bumper before merging.
// The standard clearance already covers the shortest headway. Drivers
// who coast early allow more time to build speed in the receiving lane.
export function mergeReserve(driver: Manner, wet: boolean) {
  return (
    Math.max(0, driver.headway - 0.75) +
    Math.max(0, 1.5 - driver.coast) +
    (wet ? driver.rainGap : 0)
  );
}
// Plan a pedestrian stop on the distance left to the stopping line. A
// late request may need more than the driver's usual deceleration. In
// that case start with the actual requirement instead of jumping to the
// emergency brake. Reserve the next integration step at the new speed.
// Traffic still applies the tighter road, queue and tyre limits.
export function crossingPace(
  driver: Manner,
  wet: boolean,
  left: number,
  speed: number,
  dt: number,
  limit: { brake: number; plan: number },
) {
  if (left <= 0 || limit.brake <= 0) return 0;
  const comfort = Math.min(driver.coast * (wet ? 0.9 : 1), limit.plan);
  const required = (speed * speed) / (2 * left);
  // Only soften a late stop when considerable grip remains. Preserve
  // the normal emergency response on short or very slippery approaches.
  if (required >= limit.brake * 0.6) return Math.sqrt(2 * comfort * left);
  if (required > comfort) return Math.max(0, speed - 1.07 * required * dt);
  const dv = comfort * dt;
  return Math.sqrt(2 * comfort * left + dv * dv) - dv;
}
// Anticipate a slower leader before the common emergency/stop envelope
// engages. Match its speed at the desired time gap and approach a standing
// queue gradually. Never raise a crossing, turn or speed restriction.
export function followingPace(
  driver: Manner,
  wet: boolean,
  bumperGap: number,
  speed: number,
  ahead: number,
) {
  const leader = Math.max(0, ahead);
  // Solve the time gap for the *planned* velocity. Using the previous
  // speed in the square root alternates throttle and brake near a queue.
  const plan = driver.coast * (wet ? 0.82 : 1);
  const reserve = plan * (driver.headway + (wet ? driver.rainGap : 0));
  // At walking speed blend into the final stop envelope used by Traffic:
  // 3.10 m less its 1.08 m bumper allowance. Leave a small margin so a
  // driver who prefers a short gap doesn't accelerate against the brake.
  const room =
    driver.room + Math.max(0, 2.08 - driver.room) * Math.max(0, 1 - leader / 2);
  const usable = bumperGap - room - 0.1 * Math.max(0, speed - leader);
  return Math.max(
    0,
    Math.sqrt(
      Math.max(0, leader * leader + reserve * reserve + 2 * plan * usable),
    ) - reserve,
  );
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
