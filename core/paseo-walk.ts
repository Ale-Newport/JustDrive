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
  private people = Array.from({ length: 11 }, (_, i) => ({
    s: (loopLength * i) / 11,
    v: speed,
  }));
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
      }));
    if (k !== null) {
      const p = traverse(feloWest, k)!;
      visitors.push({
        ...paseoFrame(p),
        side: Math.sin(p.yaw - paseoAxis.yaw),
      });
    }
    const limits = this.people.map(({ s, v }, i) => {
      const next = this.people[(i + 1) % this.people.length].s;
      const gap = next - s + (i === this.people.length - 1 ? loopLength : 0);
      let clear = gap - 1.42;
      const { u, q } = paseoFrame(promenadePose(s));
      for (const p of visitors) {
        const ahead = (p.u - u) * Math.sign(q);
        const reach = (q - p.q) * p.side;
        if (
          ahead > 0 &&
          ahead < 2.8 &&
          reach > -0.85 &&
          reach < 4.2 &&
          (v < speed || reach < ahead + 1.6)
        )
          clear = Math.min(clear, ahead - 1.14);
      }
      return Math.min(speed, Math.sqrt(Math.max(0, 2 * 1.35 * clear)));
    });
    return this.people.map((person, i) => {
      const v = Math.max(
        person.v - 1.65 * dt,
        Math.min(limits[i], person.v + 0.92 * dt),
      );
      person.s += 0.5 * (person.v + v) * dt;
      person.v = v;
      return {
        ...promenadePose(person.s),
        style: i + 3,
        route: "paseo",
        walking: v > 0.035,
        progress: (person.s % loopLength) / loopLength,
        elevation: 0.145,
        distanceWalked: person.s,
      };
    });
  }
}
