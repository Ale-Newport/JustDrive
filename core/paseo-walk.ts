import { walkSegment } from "./walker-motion.ts";
import type { Walker } from "./crossing.ts";
import { feloWest, progress, traverse } from "./lights.ts";
import { paseoAxis, paseoPoint, paseoFrame } from "./paseo.ts";

const north = -171,
  south = 132,
  radius = 0.92;
const line = south - north,
  bend = radius * Math.PI;
export const loopLength = 2 * (line + bend);
export function promenadePose(s: number) {
  const d = s % loopLength;
  const reverse = d >= line + bend;
  const sign = reverse ? -1 : 1;
  const run = reverse ? d - line - bend : d;
  const angle = Math.max(0, run - line) / radius;
  const u =
    (reverse ? south : north) +
    sign * (Math.min(run, line) + radius * Math.sin(angle));
  return {
    ...paseoPoint(u, sign * radius * Math.cos(angle)),
    yaw: paseoAxis.yaw - (reverse ? Math.PI : 0) - angle,
  };
}

// Keep right on the two straight stretches. Yield to people who are
// already walking across the central strip, including the signal phase.
const speed = 1.24;
export class PromenadeWalkers {
  private last?: number;
  private people;
  constructor(
    readonly count = 11,
    varied = false,
  ) {
    this.people = Array.from({ length: count }, (_, i) => {
      const pace = varied ? 1.06 + (0.39 * ((i * 17 + 3) % 23)) / 22 : speed;
      const offset = varied ? 0.26 * Math.sin(i * 1.83) : 0;
      return { s: (loopLength * (i + offset)) / count, v: pace, pace, gaze: 0 };
    });
  }
  tick(time: number, crossing: Walker[]): Walker[] {
    const dt =
      this.last === undefined
        ? 0
        : Math.min(0.1, Math.max(0, time - this.last));
    this.last = time;
    const k = progress(feloWest, time);
    const visitors = crossing
      .filter((p) => p.walking)
      .map((p) => ({
        ...paseoFrame(p),
        side: Math.sin(p.yaw - paseoAxis.yaw),
        forward: Math.cos(p.yaw - paseoAxis.yaw),
      }));
    if (k !== null) {
      const p = traverse(feloWest, k)!;
      visitors.push({
        ...paseoFrame(p),
        side: Math.sin(p.yaw - paseoAxis.yaw),
        forward: Math.cos(p.yaw - paseoAxis.yaw),
      });
    }
    const limits = this.people.map((person, i) => {
      const { s, v, pace } = person;
      const next = this.people[(i + 1) % this.people.length].s;
      const gap = next - s + (i === this.people.length - 1 ? loopLength : 0);
      let clear = gap - 1.42;
      const { u, q } = paseoFrame(promenadePose(s));
      let glance = 0;
      for (const p of visitors) {
        // Project a skew crossing to this side of the promenade. A walker
        // in a queue may already be below their usual pace. Decide early
        // whether there is time to clear the crossing without stopping in it.
        if (Math.abs(p.side) < 0.6) continue;
        const reach = (q - p.q) / p.side;
        const ahead = (p.u + reach * p.forward - u) * Math.sign(q);
        if (
          ahead > 0 &&
          ahead < 4.1 &&
          reach > -1.08 &&
          reach < 5.2 &&
          reach < (ahead * 1.28) / Math.max(0.6, v) + 1.96
        ) {
          clear = Math.min(clear, ahead - 1.23);
          glance = Math.max(
            -1,
            Math.min(1, Math.atan2((p.q - q) * Math.sign(q), ahead)),
          );
        }
      }
      person.gaze += (glance - person.gaze) * (1 - Math.exp(-dt * 7));
      return Math.min(pace, Math.sqrt(Math.max(0, 2 * 1.35 * clear)));
    });
    return this.people.map((person, i) => {
      const v = Math.max(
        person.v - 1.65 * dt,
        Math.min(limits[i], person.v + 0.92 * dt),
      );
      person.s += 0.5 * (person.v + v) * dt;
      person.v = v;
      return walkSegment(
        {
          ...promenadePose(person.s),
          style: i + 3,
          pace: Math.min(1, v / person.pace),
          gaze: -person.gaze,
          route: "paseo",
          walking: v > 0.035,
          progress: (person.s % loopLength) / loopLength,
          elevation: 0.145,
          distanceWalked: person.s,
        },
        v,
        Infinity,
        loopLength,
        promenadePose,
      );
    });
  }
}
