import { hoyaLanding } from "../core/hoya-landing.ts";
import { hullDistance } from "../core/contact.ts";
import { distance } from "../core/network.ts";
import { at } from "../core/light-frame.ts";
import { crossingGround, streetGait } from "../apps/web/street-gait.ts";
import { outfit } from "../apps/web/pedestrian.ts";
import { Traffic } from "../core/traffic.ts";
import { vehicle } from "../core/vehicle.ts";
import { meshProbe } from "./check-hill.mjs";

// Exercise the actors returned to the renderer and the 120 Hz collision
// path. Probe the triangle height independently under every planted foot.
export function checkLanding(view, edge) {
  const world = view.world,
    net = world.net,
    node = net.to(edge),
    r = hoyaLanding(net, node);
  const marker = world.crossings.get(node);
  if (!marker) throw Error("Falta el paso del solar");
  const probe = meshProbe(
    world,
    Math.floor(r.x) - 10,
    Math.ceil(r.x) + 10,
    Math.floor(r.z) - 10,
    Math.ceil(r.z) + 10,
    true,
  );
  const period = edge < 0 ? 41 : 35;
  const posts = [...world.trunks.values()]
    .flat()
    .filter((p) => distance(p, r) < 16);
  const foot = { length: 0.39, width: 0.46 };
  const residents = () =>
    world.pedestrians(0, r, 18).filter((p) => p.landing === node).length;
  world.crowdLevel = 3;
  const counts = [];
  for (const hour of [4, 11, 17 + 40 / 60, 23]) {
    world.districtHour = hour;
    counts.push(residents());
  }
  world.districtHour = 17 + 40 / 60;
  let gap = Infinity,
    other = Infinity,
    clearance = Infinity,
    blocked = 0,
    steps = 0,
    painted = 0,
    chat = 0,
    look = 0;
  let min = Infinity,
    max = -Infinity,
    delta = 0,
    peak;
  const styles = new Set();
  for (let k = 0; k < 2 * period * 30; k++) {
    const t = k / 30;
    const people = world.pedestrians(t, r, 18);
    const pair = people.filter((p) => p.landing === node);
    if (pair.length !== 2)
      throw Error("Faltan peatones " + JSON.stringify({ t, node, pair }));
    gap = Math.min(gap, hullDistance(pair[0], foot, pair[1], foot));
    for (const p of pair) {
      styles.add(p.style);
      if (p.action === "chat") chat++;
      if (p.action === "look") look++;
      if (world.blocked(p, 0.65, 0.62)) blocked++;
      for (const post of posts)
        clearance = Math.min(clearance, distance(p, post) - post.radius);
      for (const q of people)
        if (q.landing !== node) other = Math.min(other, distance(p, q));
      const origin = world.height(p.x, p.z) + p.elevation + 0.018;
      const ground = crossingGround(p, world.height, origin, net);
      const [, , , , width, height] = outfit(p.style);
      const g = streetGait(
        p.distanceWalked,
        p.walking,
        width,
        height,
        ground,
        p.leg,
      );
      for (const shoe of [g.left, g.right]) {
        if (Math.abs(shoe.soleY - shoe.surface - 0.023) > 1e-8) continue;
        const point = at(-shoe.soleZ, shoe.soleX * width, p);
        const h = origin + shoe.surface * height;
        const actual = probe.check(point, h, "support");
        const diff = h - actual;
        if (!Number.isFinite(diff)) throw Error("Sin terreno bajo el calzado");
        min = Math.min(min, diff);
        max = Math.max(max, diff);
        if (Math.abs(diff) > delta) {
          delta = Math.abs(diff);
          peak = { time: t, ...r.local(point), h, actual };
        }
        if (Math.abs(r.local(point).q) < 5) painted++;
        steps++;
      }
    }
  }
  // Keep the car on the stripes for two seconds beyond the scheduled
  // departure. Reapply the same delay as a recorded incident would.
  const scheduled = edge < 0 ? 34 : 16;
  const traffic = new Traffic(net, 0, 42, true, 17 + 40 / 60);
  const car = vehicle(0, { ...r.world(0, 1.58), yaw: r.yaw });
  const old = world.landingDelay;
  world.landingDelay = traffic.landingDelay;
  const members = (time) =>
    world.pedestrians(time, r, 18).filter((p) => p.landing === node);
  let snapshot, waiting, playing;
  for (let k = 0; k <= 180; k++) {
    const t = scheduled - 1 + k / 30;
    if (k === 90) Object.assign(car, r.world(18, 1.58));
    traffic.tick(1 / 30, t, car, edge);
    if (k === 75) {
      snapshot = [...traffic.landingDelay];
      waiting = members(t);
    }
    if (k === 165) playing = members(t);
  }
  world.landingDelay = snapshot;
  const replay = members(scheduled + 1.5);
  world.landingDelay = old;
  if (
    waiting.length !== 2 ||
    playing.length !== 2 ||
    replay.length !== 2 ||
    waiting.some((p) => !p.resting || p.action !== "look") ||
    playing.some((p) => !p.walking) ||
    replay.some(
      (p, i) => distance(p, waiting[i]) > 1e-8 || p.style !== waiting[i].style,
    )
  )
    throw Error("La espera en el vado no coincide en la repetición");
  return {
    yieldDelay: traffic.landingDelay[node - 27324],
    waiting: waiting.length,
    resumed: playing.length,
    replayed: replay.length,
    node,
    counts,
    styles: styles.size,
    steps,
    painted,
    chat,
    look,
    gap,
    other,
    posts: posts.length,
    clearance,
    blocked,
    min,
    max,
    peak,
  };
}
