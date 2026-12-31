import type { Walker } from "./crossing.ts";
import type { Pose } from "./network.ts";

// Only the crossing controller knows how much of the current segment
// remains authorised. Keep this transient information out of recordings.
// Each new decision creates a fresh Walker, including for a change of leg.
type Advance = {
  speed: number;
  remaining: number;
  length: number;
  curve?: (distance: number) => Pose;
  level?: (pose: Pose) => number | undefined;
};
type Path = (elapsed: number) => Walker;
const pending = new WeakMap<Walker, Advance | Path>();

// Stairs and offset refuges have their own stride and height functions.
// Evaluate the authorised leg again, including changes in foot support.
export function walkPath(person: Walker, path: Path) {
  if (person.walking) pending.set(person, path);
  return person;
}

export function walkLeg(
  person: Walker,
  length: number,
  speed: number,
  motion?: { velocity: number; target?: number },
  level?: Advance["level"],
) {
  const limit = Math.min(length, motion?.target ?? length);
  return walkSegment(
    person,
    motion?.velocity ?? speed,
    limit - person.progress * length,
    length,
    undefined,
    level,
  );
}

export function walkSegment(
  person: Walker,
  speed: number,
  remaining: number,
  length = 0,
  curve?: Advance["curve"],
  level?: Advance["level"],
) {
  if (
    person.walking &&
    speed > 0 &&
    remaining > 0 &&
    person.distanceWalked !== undefined
  )
    pending.set(person, { speed, remaining, length, curve, level });
  return person;
}

// The same pose goes to the contact solver, the camera and the recorder.
// Never continue beyond the kerb, an agreed stop or the end of a refuge.
// When the controller waits for a new gap the shoes stay planted.
export function footstep(person: Walker, tick: number): Walker {
  const step = tick % 4;
  if (!step || !person.walking) return person;
  const next = pending.get(person);
  if (!next) return person;
  if (typeof next === "function") return next(step / 120);
  const { speed, remaining, length, curve, level } = next;
  const d = Math.min(remaining, (speed * step) / 120);
  const distanceWalked = person.distanceWalked! + d;
  const result = { ...person, distanceWalked };
  if (curve) {
    const p = curve(distanceWalked);
    result.x = p.x;
    result.z = p.z;
    result.yaw = p.yaw;
    result.progress = (distanceWalked % length) / length;
  } else {
    result.x += d * Math.cos(person.yaw);
    result.z += d * Math.sin(person.yaw);
    if (length) result.progress = Math.min(1, person.progress + d / length);
  }
  if (level) result.elevation = level(result);
  if (person.leg)
    result.leg = {
      ...person.leg,
      distance: Math.min(person.leg.length, person.leg.distance + d),
    };
  return result;
}
