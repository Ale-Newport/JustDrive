import type { Network, Pose } from "./network.ts";
import {
  halfStreet,
  parkingStrip,
  hoyaCrossing,
  hoyaLanding,
  type HoyaLanding,
} from "./hoya-landing.ts";
import { bodyCenter, trafficModel, type Extent } from "./contact.ts";
import { cars, type CarSpec } from "./vehicle.ts";
import type { Participant, Resident } from "./traffic.ts";
import { busBody } from "./bus-body.ts";

// Signed time lost at each crossing, in node order (south then north).
// Keep the delay after leaving the neighbourhood. Resetting it would jump
// the pedestrian to the opposite pavement on the return trip.
export type LandingDelay = [number, number];

// A hazard can appear during the first step, while the walker is still
// on the apron. Interpolate the short deceleration between traffic ticks
// so a motionless pedestrian does not creep forward and snap back at 30 Hz.
type LandingStep = {
  at: number;
  rate: number;
  holding: boolean;
  avoid?: {
    start: number;
    side: number;
    rate: number;
    glance?: number;
    coastingSince?: number;
    done?: boolean;
  };
};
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
  person.pace = (person.pace ?? 1) * Math.min(step.rate, 1);
  if (person.leg) person.leg.pace = person.pace;
  if (step.avoid && step.rate > 1)
    person.hurry = Math.min(1, (step.rate - 1) / 1.22) * person.pace;
  // Orient both members toward the same approach, even when crossing
  // in the opposite direction. Ease the look out as they regain speed.
  if (step.avoid?.glance) {
    const age = step.at - step.avoid.start;
    const blend = Math.min(1, Math.abs(step.rate - 1) * 1.58);
    const watch =
      step.rate > 1 ? Math.max(0, Math.min(1, (2.25 - age) / 1.06)) : 1;
    const gaze = person.gaze ?? 0;
    person.gaze = gaze + (step.avoid.glance - gaze) * blend * watch;
    if (person.leg) person.leg.gaze = person.gaze;
  }
  if (step.holding || (step.avoid && !step.avoid.done)) person.action = "look";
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

// Follow only the reserved turn or a unique continuation. On the north
// approach a short bend ends two links before the stripes. Extrapolating
// its tangent during the handoff makes a yielding driver appear to cut in.
function approachesStep(
  net: Network,
  edge: number,
  next: unknown,
  node: number,
) {
  for (let k = 0; k < 2; k++) {
    if (k === 0 && typeof next === "number" && next) edge = next;
    else {
      const links = net.choices(edge);
      if (links.length !== 1) return false;
      edge = links[0];
    }
    if (net.to(edge) === node) return true;
  }
  return false;
}

type Driver = Pose & {
  index?: number;
  loadout?: number;
  on?: boolean;
  v?: number;
  ax?: number;
};
// A driver starts moving after there is no longer room to stop on the
// ramp. Keep going through the current lane. Lengthen the stride to clear
// an approach from this side, or shorten it before entering the other
// lane. Only switch from slowing to hurrying if the launch dies out.
function crossingPace(
  r: HoyaLanding,
  driver: Driver,
  size: CarSpec,
  turn: ReturnType<typeof landingTurn>,
  prior: LandingStep | undefined,
  time: number,
  dt: number,
  agents: readonly Participant[],
  buses?: readonly Participant[],
): LandingStep | undefined {
  const { since, duration } = turn;
  const previous = prior?.avoid;
  if (
    !previous &&
    (prior ||
      since > duration * 0.57 ||
      !(
        driver.ax &&
        driver.v &&
        driver.ax > 0.95 &&
        driver.v > 0.2 &&
        driver.v < 4.2
      ))
  )
    return;
  const body = bodyCenter(driver, size);
  const { u, q } = r.local(body);
  const c = Math.cos(body.yaw - r.yaw),
    s = Math.sin(body.yaw - r.yaw);
  const speed = (driver.v ?? 0) * c;
  const direction = turn.turn % 2 === 0 ? 1 : -1;
  // Do not change pace into a second stream of moving traffic.
  const another = (p: Participant) => {
    if (!p.v || p.v < 0.5) return false;
    const at = r.local(p);
    return (
      Math.abs(at.q) < 5 &&
      Math.abs(at.u) < 6 + 4 * p.v &&
      at.u * Math.cos(p.yaw - r.yaw) < 0
    );
  };
  let avoid = previous;
  if (!avoid) {
    if (
      Math.abs(c) < 0.96 ||
      u * speed >= 0 ||
      Math.abs(u) > 19 ||
      // Nearby, react to the first movement under power. Farther back
      // wait for sustained motion to distinguish a launch from creep.
      (Math.abs(u) > 8 && (driver.v ?? 0) <= 0.33) ||
      Math.abs(u) < size.length / 2 + 1.1
    )
      return;
    const side = direction * (q - (u * s) / c);
    const across = (Math.abs(c) * size.width + Math.abs(s) * size.length) * 0.5;
    const now = r.span * (since / duration - 0.5);
    // Keep a margin for the stagger of the second pedestrian.
    const forward = side < 0 || now > side - across - 0.81;
    if (now > side + across + 0.63 || Math.abs(side) > 3.4) return;
    if (
      !threatensLanding(
        r,
        body,
        size,
        driver.v ?? 0,
        direction,
        duration,
        -since,
        driver.ax,
      )
    )
      return;
    if (agents.some(another) || buses?.some(another)) return;
    const pace = r.span / duration;
    // Leave room for both people to clear the body of the car. When
    // approaching the second lane estimate how far each pedestrian can
    // still advance before the rear bumper, rather than always slowing
    // to the same pace. Allow for the shorter stride to take effect.
    const v = Math.abs(speed);
    const a = Math.max(1, Math.min(3.6, (driver.ax ?? 0) * Math.abs(c)));
    const arrival = (d: number) => (Math.sqrt(v * v + 2 * a * d) - v) / a;
    const pass = arrival(Math.abs(u) + size.length / 2 + 1.4);
    const buffer = (side - across - now - 0.55) / pace - 0.24;
    const reach = arrival(Math.abs(u) - size.length / 2 - 1);
    const needed = (side + across + 0.53 - now) / pace;
    const brisk = Math.min(1.86, 2.38 / pace);
    const hurry = needed > (reach - 0.25) * brisk - 0.21;
    let rate = hurry ? 3.04 / pace : brisk;
    if (!forward) {
      const slow = buffer / (pass * 1.18);
      if (slow >= 0.15) rate = Math.min(0.48, slow);
      else if (needed > (reach - 0.18) * rate - 0.32) {
        // No gap for a dash. A nearby launch may still leave more
        // than a stride to the second lane. Take short steps there,
        // otherwise keep moving predictably. Never stop in the lane.
        if (Math.abs(u) >= 8 || side - across - now <= 1.31) return;
        rate = 0.15;
      }
    }
    avoid = {
      start: time,
      side: Math.sign(u),
      rate,
      glance: 0.94 * direction * Math.sign(u),
    };
  }
  if (
    previous &&
    !avoid.done &&
    avoid.rate < 1 &&
    Math.abs(c) > 0.96 &&
    speed * avoid.side < -0.1
  ) {
    // Re-evaluate the closing speed as the clutch takes up. The
    // initial acceleration can be much higher than the sustained one.
    const pace = r.span / duration;
    const side = direction * (q - (u * s) / c);
    const now = r.span * (since / duration - 0.5);
    const v = Math.abs(speed);
    const across = (Math.abs(c) * size.width + Math.abs(s) * size.length) * 0.5;
    const gap = u * avoid.side + size.length / 2 + 1.4;
    if (gap > 0) {
      const a = Math.max(0.25, Math.min(3.6, (driver.ax ?? 0) * Math.abs(c)));
      const pass = (2 * gap) / (Math.sqrt(v * v + 2 * a * gap) + v);
      const safe = Math.max(
        0.16,
        (side - across - now - 0.59) / (pace * pass * 1.12),
      );
      if (safe < avoid.rate) avoid = { ...avoid, rate: safe };
    }
    // A launch may die out (including a stall) while the car still
    // rolls. If there is still space in front of it, pick up the pace
    // instead of drifting into the second lane at the slow rate.
    // Require consecutive samples. A single dip while shifting or taking
    // up the clutch is not a reason to run into the second lane. A
    // stopped engine is already unambiguous. Still allow for coasting.
    const easing = (driver.ax ?? 0) <= 0.33 && v < 2.1;
    if (easing !== (avoid.coastingSince !== undefined))
      avoid = { ...avoid, coastingSince: easing ? time : undefined };
    if (
      avoid.coastingSince !== undefined &&
      (driver.on === false || time - avoid.coastingSince >= 0.18) &&
      u * avoid.side > size.length / 2 + 1
    ) {
      const rate = Math.min(1.86, 2.38 / pace);
      const crossing =
        (side + across + 0.57 - now) / (pace * rate) +
        (rate - (prior?.rate ?? 1)) ** 2 / (2 * 1.52 * rate);
      const reach =
        crossing * (v + 0.5 * Math.max(0, driver.ax ?? 0) * crossing);
      if (
        Math.abs(u) - size.length * 0.5 - 0.48 > reach &&
        !agents.some(another) &&
        !buses?.some(another)
      )
        avoid = { ...avoid, rate };
    }
  }
  const done =
    avoid.done ||
    since >
      duration - Math.max(0.98, 0.62 + (avoid.rate ** 2 - 1) / (2 * 1.82)) ||
    time - avoid.start > (avoid.rate < 1 ? 7.5 : 4.5) ||
    u * avoid.side < -(size.length / 2 + 1.36) ||
    speed * avoid.side > -0.1;
  const target = done ? 1 : avoid.rate;
  const start = prior?.rate ?? 1;
  const rate =
    start +
    Math.max(
      -dt * 1.82,
      Math.min(dt * (target > 1.86 ? 2.16 : 1.52), target - start),
    );
  if (done && Math.abs(rate - 1) < 1e-8) return;
  return {
    at: time,
    rate,
    holding: false,
    avoid: done ? { ...avoid, done: true } : avoid,
  };
}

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
    const size = cars[driver.index ?? 0];
    if (
      steps &&
      (!outsideLane || steps[slot]?.avoid) &&
      (steps[slot]?.avoid || (!steps[slot] && turn.since < turn.duration))
    ) {
      steps[slot] = crossingPace(
        r,
        driver,
        size,
        turn,
        steps[slot],
        time,
        dt,
        agents,
        buses,
      );
      continue;
    }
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
            approachesStep(
              net,
              p.edge,
              "next" in p ? p.next : undefined,
              node,
            ))) &&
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
