import { hoyaLanding } from "../core/hoya-landing.ts";
import { hullDistance } from "../core/contact.ts";
import { distance } from "../core/network.ts";
import { at } from "../core/light-frame.ts";
import { crossingGround, streetGait } from "../apps/web/street-gait.ts";
import { outfit } from "../apps/web/pedestrian.ts";
import { Traffic } from "../core/traffic.ts";
import { FreeCamera } from "../apps/web/free-camera.ts";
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
  const old = world.landingDelay,
    oldSteps = world.landingSteps;
  world.landingSteps = traffic.landingSteps;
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
  const late = new Traffic(net, 0, 42, true, 17 + 40 / 60);
  world.landingDelay = late.landingDelay;
  world.landingSteps = late.landingSteps;
  let still,
    memory,
    restarted = false,
    fixed = 0;
  // This time both have already left their waiting pose when the
  // driver starts moving. Compare rendered positions between AI ticks.
  for (let k = -30; k <= 180; k++) {
    const t = scheduled + k / 30;
    const elapsed = Math.max(0, k / 30 - 0.3);
    car.ax = elapsed > 0 ? 2.45 : 0;
    car.v = elapsed * car.ax;
    Object.assign(car, r.world(-11 + 0.5 * elapsed * car.v, 1.52));
    late.tick(1 / 30, t, car, edge);
    const now = members(t + 1 / 120);
    if (now.length !== 2) throw Error("Falta la pareja al arrancar");
    if (
      k > 0 &&
      late.landingSteps[node - 27324]?.holding &&
      now.every(
        (p) =>
          p.action === "look" &&
          p.pace === 0 &&
          p.resting &&
          p.distanceWalked > 0,
      )
    ) {
      if (!still) {
        still = now;
        memory = {
          delay: [...late.landingDelay],
          steps: structuredClone(late.landingSteps),
          time: t + 1 / 120,
        };
      }
      if (
        now.some(
          (p, i) =>
            distance(p, still[i]) > 1e-7 || Math.abs(r.local(p).q) < 5.55,
        )
      )
        throw Error("El peatón se mueve mientras espera en el vado");
      fixed++;
    }
    if (still && now.every((p) => p.walking && p.pace > 0.98)) restarted = true;
  }
  if (fixed < 30 || !restarted || !memory)
    throw Error("Falta la espera tras el arranque");
  world.landingDelay = memory.delay;
  world.landingSteps = memory.steps;
  const saved = members(memory.time);
  if (
    saved.length !== 2 ||
    saved.some(
      (p, i) => p.walking || p.pace !== 0 || distance(p, still[i]) > 1e-8,
    )
  )
    throw Error("La espera tras el arranque no coincide en la repetición");
  // Cars now start after both people have committed to the crossing.
  // Read the same interpolated poses as the camera between two AI ticks.
  const committed = [];
  for (const side of [-1, 1]) {
    const run = new Traffic(net, 0, 42, true, 17 + 40 / 60);
    world.landingDelay = run.landingDelay;
    world.landingSteps = run.landingSteps;
    const slot = node - 27324;
    let active = 0,
      changed,
      last = 0,
      rate = 1;
    for (let k = 0; k < 30 * 14; k++) {
      const t = scheduled + k / 30;
      const elapsed = Math.max(0, k / 30 - 2.5);
      car.ax = elapsed > 0 ? 2.45 : 0;
      car.v = elapsed * car.ax;
      Object.assign(car, r.world(-8 + 0.5 * elapsed * car.v, side * 1.52));
      run.tick(1 / 30, t, car, edge);
      const step = run.landingSteps[slot];
      if (!step?.avoid || step.avoid.done) continue;
      const time = t + 1 / 120;
      const actors = members(time);
      if (
        actors.length !== 2 ||
        actors.some(
          (p) =>
            !p.walking ||
            p.action !== "look" ||
            !p.pace ||
            (p.hurry ?? 0) > 0 !== side > 0,
        ) ||
        actors[0].distanceWalked <= last ||
        (step.rate - 1) * side <= 0
      )
        throw Error("La pareja se detuvo o cambió el paso hacia el coche");
      last = actors[0].distanceWalked;
      if ((step.rate - rate) * side > 0) rate = step.rate;
      if (++active === 15)
        changed = {
          steps: structuredClone(run.landingSteps),
          delay: [...run.landingDelay],
          time,
          actors,
        };
    }
    if (
      !changed ||
      run.landingSteps[slot] ||
      run.landingDelay[slot] * side >= 0
    )
      throw Error("Falta la recuperación del paso habitual");
    world.landingDelay = changed.delay;
    world.landingSteps = changed.steps;
    const restored = members(changed.time);
    if (
      restored.length !== 2 ||
      restored.some(
        (p, i) =>
          p.pace !== changed.actors[i].pace ||
          p.hurry !== changed.actors[i].hurry ||
          p.gaze !== changed.actors[i].gaze ||
          p.gaze < 0.5 ||
          p.action !== "look" ||
          distance(p, changed.actors[i]) > 1e-8,
      )
    )
      throw Error("El cambio de ritmo se perdió en la repetición");
    committed.push({
      side,
      active,
      rate,
      hurry: restored.map((p) => p.hurry ?? 0),
      delay: run.landingDelay[slot],
      restored: restored.length,
    });
  }
  world.landingDelay = old;
  world.landingSteps = oldSteps;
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
    committed,
    lateStart: {
      stoppedTicks: fixed,
      resumed: restarted,
      saved: saved.length,
      walked: still.map((p) => p.distanceWalked),
    },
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

// Photograph the two actual walkers during a launch. Drive the same clock
// and stance as in play, including the 120 Hz phase between traffic ticks.
export function showHurry(view, car, edge, rain, night) {
  const { world } = view,
    { net } = world;
  const node = net.to(edge),
    r = hoyaLanding(net, node);
  const traffic = new Traffic(net, 0, 42, rain, 17 + 40 / 60);
  world.landingDelay = traffic.landingDelay;
  world.landingSteps = traffic.landingSteps;
  let t;
  car.yaw = r.yaw;
  for (let k = 0; k <= 108; k++) {
    t = (edge < 0 ? 34 : 16) + k / 30;
    const elapsed = Math.max(0, k / 30 - 2.5);
    car.ax = elapsed > 0 ? 2.45 : 0;
    car.v = elapsed * car.ax;
    Object.assign(car, r.world(-8 + 0.5 * elapsed * car.v, 1.52));
    traffic.tick(1 / 30, t, car, edge);
  }
  t += 1 / 120;
  const walkers = world.pedestrians(t, r, 18).filter((p) => p.landing === node);
  if (
    walkers.length !== 2 ||
    walkers.some((p) => !(p.hurry > 0) || p.action !== "look")
  )
    throw Error("Falta la reacción de la pareja");
  const eye = r.world(-3.65, 1.22);
  const p = {
    x: (walkers[0].x + walkers[1].x) * 0.5,
    z: (walkers[0].z + walkers[1].z) * 0.5,
  };
  view.mode = 2;
  view.free = Object.assign(new FreeCamera(0), {
    x: eye.x - car.x,
    z: eye.z - car.z,
    height: 1.55,
    yaw: Math.atan2(p.z - eye.z, p.x - eye.x),
    pitch: -0.11,
  });
  view.render(car, [], t, night || rain);
  return walkers.map((p) => {
    const mesh = world.people.find(
      (g) => g.mesh.visible && distance(g.mesh.position, p) < 0.01,
    )?.mesh;
    if (!mesh) throw Error("Falta la persona visible");
    // The third instance is the cranium. Check the actual head orientation
    // including the idle oscillation, after the renderer targets nearby cars.
    const head = mesh.matrix.clone();
    mesh.getMatrixAt(2, head);
    const gaze = Math.atan2(head.elements[8], head.elements[10]);
    const lean = -mesh.children[0].rotation.x;
    if (
      Math.abs(gaze - p.gaze) > 0.067 ||
      Math.abs(lean - 0.17 * p.hurry) > 1e-6
    )
      throw Error(
        "Pose visible distinta de la reacción " +
          JSON.stringify({ gaze, lean, target: p.gaze, hurry: p.hurry }),
      );
    return {
      visibleGaze: gaze,
      lean,
      style: p.style,
      hurry: p.hurry,
      gaze: p.gaze,
      ...r.local(p),
    };
  });
}
