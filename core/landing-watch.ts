import type { Network, Pose } from "./network.ts";
import { hoyaCrossing, hoyaLanding, type HoyaLanding } from "./hoya-landing.ts";
import { bodyCenter, trafficModel, type Extent } from "./contact.ts";
import { cars } from "./vehicle.ts";
import type { Participant } from "./traffic.ts";
import { busBody } from "./bus-body.ts";

// Extra seconds spent on each pavement, in node order (south then north).
// Keep the delay after leaving the neighbourhood. Resetting it would jump
// the pedestrian to the opposite pavement on the return trip.
export type LandingDelay = [number, number];

export function landingClock(node: number, time: number, delay?: LandingDelay) {
  return delay && hoyaCrossing(node) ? time - delay[node - 27324] : time;
}

export function landingTurn(r: HoyaLanding, node: number, time: number) {
  const south = node === 27324;
  const period = south ? 41 : 35;
  const clock = time + (south ? 7 : 19);
  const turn = Math.floor(clock / period);
  return {
    turn,
    since: clock - turn * period,
    duration: r.span / (south ? 1.19 : 1.39),
    period,
  };
}

// The two arms have slightly different bearings. Project both the
// bumper and the lateral position at the stripes, including reverse.
export function threatensLanding(
  r: HoyaLanding,
  p: Pose,
  size: Extent,
  speed: number,
  direction: number,
  duration: number,
  until: number,
) {
  const { u, q } = r.local(p);
  const c = Math.cos(p.yaw - r.yaw),
    s = Math.sin(p.yaw - r.yaw);
  const along = (Math.abs(c) * size.length + Math.abs(s) * size.width) / 2;
  const across = (Math.abs(s) * size.length + Math.abs(c) * size.width) / 2;
  const gap = Math.abs(u) - along;
  if (gap <= 2.25 && Math.abs(q) - across <= 5.4) return true;
  const closing = -Math.sign(u) * c * speed;
  if (closing <= 0.2) return false;
  const side = q + (s * speed * Math.abs(u)) / closing;
  if (Math.abs(side) - across > 5.4) return false;
  // A driver reaching this lane after both pedestrians have left
  // need not delay them. Include the stagger, half a stride and
  // acceleration from rest, with a short margin to see the rear clear.
  const exit =
    duration * Math.min(1, 0.5 + (direction * side + across + 0.65) / r.span);
  return gap - 1.1 <= closing * (until + exit + 0.6);
}

type Driver = Pose & { index?: number; loadout?: number; v?: number };
export function checkLanding(
  net: Network,
  delay: LandingDelay,
  dt: number,
  time: number,
  driver: Driver,
  agents: readonly Participant[],
  buses?: readonly Participant[],
) {
  if (
    driver.x < 45250 ||
    driver.x > 45720 ||
    driver.z < 11710 ||
    driver.z > 12340
  )
    return;
  for (const node of [27324, 27325]) {
    const slot = node - 27324;
    if (net.to(26555 + slot) !== node) continue;
    const r = hoyaLanding(net, node)!;
    if (Math.abs(driver.z - r.z) > 185 || Math.abs(driver.x - r.x) > 185)
      continue;
    const curr = landingClock(node, time, delay);
    const turn = landingTurn(r, node, curr - dt);
    const until = turn.period - turn.since;
    // Decide while facing the road. Freeze only the final look. Once
    // committed the pair keeps moving to avoid stopping in a live lane.
    if (until > 0.55 + dt) continue;
    const direction = (turn.turn + 1) % 2 === 0 ? 1 : -1;
    const blocks = (p: Pose, size: Extent, speed = 0) =>
      threatensLanding(r, p, size, speed, direction, turn.duration, until);
    const size = cars[driver.index ?? 0];
    const approaching = (p: Participant) => {
      const extent =
        p.bus !== undefined ? busBody : cars[trafficModel(p.slot ?? 0)];
      if (!blocks(p, extent, p.v)) return false;
      // Only a simulated driver on this exact approach reserves a
      // stop at the crossing. An approaching car in that state is not
      // going to coast into the pedestrian at its original speed.
      // Keep watching the player, through traffic and any overshoot.
      if (
        p.bus === undefined &&
        p.edge &&
        net.to(p.edge) === node &&
        p.v &&
        p.v > 0
      ) {
        const { u } = r.local(p);
        const speed = p.v * Math.cos(p.yaw - r.yaw);
        const clear = Math.abs(u) - extent.length / 2 - 3.1;
        if (speed * u < 0 && clear > p.v * dt + (p.v * p.v) / (2 * 2.7))
          return false;
      }
      return true;
    };
    if (
      blocks(bodyCenter(driver, size), size, driver.v) ||
      agents.some(approaching) ||
      buses?.some(approaching)
    )
      delay[slot] += dt;
  }
}
