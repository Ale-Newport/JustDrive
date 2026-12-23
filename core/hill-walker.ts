import { at, frame } from "./light-frame.ts";
import type { Network, Point } from "./network.ts";
import type { Walker } from "./crossing.ts";
import { blend, ease } from "./profile.ts";
import {
  flights,
  hillPoint,
  hillFrame,
  hillProfile,
  promenadeLevel,
} from "./graderio.ts";
import { northWalk, walkSpan } from "./norte-frame.ts";

// Express time in single footfalls. The centre of every tread is a
// stance point. The two shoes return to the same phase after a lap.
const pace = 0.49;
const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (a: Point, b: Point, t: number) => ({
  x: blend(a.x, b.x, t),
  z: blend(a.z, b.z, t),
});
const interpolate = (a: Point, c: Point, b: Point, t: number) =>
  mix(mix(a, c, t), mix(c, b, t), t);
function path(net: Network) {
  const { low, high, rise } = hillProfile(net);
  type Part = {
    start: number;
    end: number;
    sample: (
      t: number,
      sole: boolean,
    ) => Point & { height: number; onRamp?: (p: Point) => number };
  };
  const parts: Part[] = [];
  let clock = 0;
  function add(n: number, sample: Part["sample"]) {
    parts.push({ start: clock, end: clock + n, sample });
    clock += n;
  }
  const foot = northWalk[0],
    head = northWalk.at(-1)!;
  add(7, (t) => ({
    ...interpolate(foot, hillPoint(-6.19, 1.1), hillPoint(-5.22, 1.1), t),
    height: low,
  }));
  for (const [i, f] of flights.entries()) {
    add(f.count, (t, sole) => ({
      ...hillPoint(f.x + t * f.run * f.dx, f.v + t * f.run * f.dv),
      height:
        low + rise * (f.before + (sole ? Math.ceil(f.count * t) : f.count * t)),
    }));
    if (i === 0)
      add(4, (t) => ({
        ...interpolate(
          hillPoint(-2.05, 1.1),
          hillPoint(-1.07, 1.1),
          hillPoint(-1.07, 2.08),
          t,
        ),
        height: low + rise * flights[1].before,
      }));
    if (i === 1)
      add(3, (t) => ({
        ...hillPoint(-1.07, 4.94 + t * 1.06),
        height: low + rise * flights[2].before,
      }));
  }
  const top = hillPoint(-1.07, 8.86),
    cross = hillPoint(2.46, 14.06);
  add(11, (t) => ({
    ...interpolate(top, hillPoint(-1.07, 12.34), cross, t),
    height: high,
  }));
  add(16, (t) => {
    const p = interpolate(cross, hillPoint(5.26, 15.43), head, t);
    return { ...p, height: promenadeLevel(net, hillFrame(p).u) };
  });
  for (let i = northWalk.length - 1; i > 0; i--) {
    const a = northWalk[i],
      b = northWalk[i - 1];
    const h = net.height(a.x, a.z),
      y = net.height(b.x, b.z);
    let n = Math.round(length(a, b) / 0.61);
    if (i === 1) n += (clock + n) % 2;
    const span = walkSpan(i);
    const onRamp = (p: Point) => {
      const f = span.station(p);
      if (f === undefined)
        throw new Error("Apoyo fuera de la rampa de Alférez");
      return blend(y, h, f);
    };
    add(n, (t) => ({ ...mix(a, b, t), height: blend(h, y, t), onRamp }));
  }
  function point(t: number, sole = false) {
    const u = ((t % clock) + clock) % clock;
    const part = parts.find((p) => p.end > u)!;
    return part.sample((u - part.start) / (part.end - part.start), sole);
  }
  function pose(t: number, sole = false) {
    const a = point(t - 1.08),
      b = point(t + 1.08);
    return { ...point(t, sole), yaw: Math.atan2(b.z - a.z, b.x - a.x) };
  }
  // Stance points are fixed. Fit both soles to their actual triangles
  // once per network instead of resampling four poses on every frame.
  const feet = Array.from({ length: clock }, (_, i) => {
    const p = pose(i + 0.5, true);
    const q = at(0, i % 2 ? 0.102 : -0.102, p);
    return { ...q, height: p.onRamp?.(q) ?? p.height };
  });
  return { clock, pose, feet };
}
const cache = new WeakMap<Network, ReturnType<typeof path>>();
export function hillWalker(net: Network, time: number): Walker {
  let r = cache.get(net);
  if (!r) {
    r = path(net);
    cache.set(net, r);
  }
  const t = (((time / pace) % r.clock) + r.clock) % r.clock;
  const body = r.pose(t);
  function shoe(side: number) {
    const phase = (t + (side > 0 ? 1 : 0)) % 2;
    const a = (Math.round(t - phase) + r!.clock) % r!.clock;
    const swing = Math.max(0, phase - 1);
    const p = r!.feet[a],
      n = r!.feet[(a + 2) % r!.clock];
    const { u, q } = frame(mix(p, n, ease(swing, 0.14, 0.86)), body);
    const step = n.height - p.height;
    const h =
      blend(p.height, n.height, ease(swing, 0.02, 0.79)) +
      Math.sin(swing * Math.PI) *
        (0.1 + Math.min(0.095, Math.abs(step) * 0.31));
    return { u, q, h: h - body.height };
  }
  return {
    x: body.x,
    z: body.z,
    yaw: body.yaw,
    walking: true,
    progress: t / r.clock,
    style: 7,
    route: "alferez",
    elevation: body.height + 0.148 - net.height(body.x, body.z),
    stride: { cycle: t * 0.5, left: shoe(-1), right: shoe(1) },
  };
}
