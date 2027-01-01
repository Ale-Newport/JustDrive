import type { Network, Pose } from "./network.ts";
import {
  halfStreet,
  parkingStrip,
  hoyaCrossing,
  hoyaLanding,
  type HoyaLanding,
} from "./hoya-landing.ts";
import { bodyCenter, trafficModel, type Extent } from "./contact.ts";
import { cars } from "./vehicle.ts";
import type { Participant, Resident } from "./traffic.ts";
import { busBody } from "./bus-body.ts";

// Extra seconds spent on each pavement, in node order (south then north).
// Keep the delay after leaving the neighbourhood. Resetting it would jump
// the pedestrian to the opposite pavement on the return trip.
export type LandingDelay = [number, number];

// A hazard can appear during the first step, while the walker is still
// on the apron. Interpolate the short deceleration between traffic ticks
// so a motionless pedestrian does not creep forward and snap back at 30 Hz.
type LandingStep = { at: number; rate: number; holding: boolean };
export type LandingSteps = [LandingStep?, LandingStep?];

export function landingClock(
  node: number,
  time: number,
  delay?: LandingDelay,
  steps?: LandingSteps,
) {
  if (!delay || !hoyaCrossing(node)) return time;
  const slot = node - 27324;
  const step = steps?.[slot];
  const elapsed = step
    ? Math.max(-1 / 15, Math.min(1 / 15, time - step.at))
    : 0;
  return time - delay[slot] - (step ? elapsed * (1 - step.rate) : 0);
}

export function landingStance(person: Resident, steps?: LandingSteps) {
  if (!person.landing || !steps || !person.walking) return person;
  const step = steps[person.landing - 27324];
  if (!step) return person;
  person.pace = (person.pace ?? 1) * step.rate;
  if (person.leg) person.leg.pace = person.pace;
  if (step.holding) person.action = "look";
  if (step.rate === 0) {
    person.resting = true;
    person.walking = false;
  }
  return person;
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
  acceleration = 0,
  holdSide?: number,
) {
  const { u, q } = r.local(p);
  const c = Math.cos(p.yaw - r.yaw),
    s = Math.sin(p.yaw - r.yaw);
  const along = (Math.abs(c) * size.length + Math.abs(s) * size.width) / 2;
  const across = (Math.abs(s) * size.length + Math.abs(c) * size.width) / 2;
  const gap = Math.abs(u) - along;
  // After stepping down the person may only wait in the empty end of
  // the parking strip, and only if this vehicle stays clear of that spot.
  if (holdSide !== undefined) {
    if (Math.abs(c) < 0.6) return false;
    const at = q - (s * u) / c;
    if (direction * (at - holdSide) < across + 0.95 + Math.abs(s / c))
      return false;
  }
  if (gap <= 2.25 && Math.abs(q) - across <= 5.4) return true;
  const closing = -Math.sign(u) * c * speed;
  // Briefly extrapolate a launch from a standstill. Do not count on
  // braking continuing or project a throttle input for the entire walk.
  const push = -Math.sign(u) * c * acceleration;
  if (Math.abs(c) < 1e-5 || (closing <= 0.2 && (closing < -0.05 || push < 0.5)))
    return false;
  const side = q - (s * u) / c;
  if (Math.abs(side) - across > 5.4) return false;
  // A driver reaching this lane after both pedestrians have left
  // need not delay them. Include the stagger, half a stride and
  // acceleration from rest, with a short margin to see the rear clear.
  const exit =
    duration * Math.min(1, 0.5 + (direction * side + across + 0.65) / r.span);
  const horizon = Math.max(0, until + exit + 0.6);
  const ramp = Math.min(2.4, horizon);
  const extra = Math.max(0, Math.min(push, 3.8)) * ramp * (horizon - ramp / 2);
  return gap - 1.1 <= Math.max(0, closing) * horizon + extra;
}

type Driver = Pose & {
  index?: number;
  loadout?: number;
  v?: number;
  ax?: number;
};
export function checkLanding(
  net: Network,
  delay: LandingDelay,
  dt: number,
  time: number,
  driver: Driver,
  agents: readonly Participant[],
  buses?: readonly Participant[],
  steps?: LandingSteps,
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
    const previous = steps?.[slot];
    if (previous && steps) {
      if (Math.abs(time - previous.at - dt) < 1e-5)
        delay[slot] += dt * (1 - previous.rate);
      else steps[slot] = undefined; // teleported back into range
    }
    const curr = time - delay[slot];
    const turn = landingTurn(r, node, curr);
    // At the ramp the lone walker starts at full pace. The pair eases
    // in more slowly. Reserve 30 cm for the front of the body and
    // half of the 0.26 s slowdown before the lip, in either direction.
    const pace = r.span / turn.duration;
    const stopAt = r.span * 0.5 - (turn.since + 0.13) * pace;
    const onPavement = stopAt >= halfStreet + 0.3;
    // The parking strip ends before the zebra. An unexpected launch
    // can still be met with a pause here, before the first through lane.
    const outsideLane = stopAt >= halfStreet - parkingStrip + 0.8;
    const firstStep = !!steps && (outsideLane || !!steps[slot]);
    const until = firstStep ? -turn.since : turn.period - turn.since;
    if (until > 0.55) continue;
    const direction = (turn.turn + (firstStep ? 0 : 1)) % 2 === 0 ? 1 : -1;
    const blocks = (p: Pose, size: Extent, speed = 0, acceleration = 0) =>
      threatensLanding(
        r,
        p,
        size,
        speed,
        direction,
        turn.duration,
        until,
        acceleration,
        firstStep && !onPavement && !steps?.[slot]?.holding
          ? -direction * stopAt
          : undefined,
      );
    const size = cars[driver.index ?? 0];
    const approaching = (p: Participant) => {
      const extent =
        p.bus !== undefined ? busBody : cars[trafficModel(p.slot ?? 0)];
      if (!blocks(p, extent, p.v)) return false;
      // Traffic also anticipates a reserved crossing from the previous
      // edge. Once the walk has begun, don't mistake such a driver
      // (still far enough back to stop) for a late incursion.
      // Keep watching the player, through traffic and any overshoot.
      if (
        p.bus === undefined &&
        p.edge &&
        (net.to(p.edge) === node ||
          (firstStep &&
            "next" in p &&
            typeof p.next === "number" &&
            p.next !== 0 &&
            net.to(p.next) === node)) &&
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
    const risk =
      blocks(bodyCenter(driver, size), size, driver.v, driver.ax) ||
      agents.some(approaching) ||
      buses?.some(approaching);
    if (!firstStep || !steps) {
      if (risk) delay[slot] += dt;
      continue;
    }
    const rate = steps[slot]?.rate ?? 1;
    // If risk returns during the restart, recheck the available pavement.
    const canPause = outsideLane || steps[slot]?.holding;
    const next =
      risk && canPause
        ? Math.max(0, rate - dt / 0.26)
        : Math.min(1, rate + dt / 0.36);
    steps[slot] =
      next < 1
        ? { at: time, rate: next, holding: !!(risk && canPause) }
        : undefined;
  }
}
