// Input controller for the disposable Electron study build only. Follow
// the right lane on the imported graph. Never assign a vehicle pose.
export function followCorridor(south) {
  const net = window.studyView.world.net;
  const dir = south ? 1 : -1;
  const stop = south ? 11755 : 11118;
  const sections = [...net.gc23.byEdge].filter(
    ([, s]) => (s.end[1] - s.start[1]) * dir > 0,
  );
  const target = (z) => {
    const [i, s] = sections.find(
      ([, s]) => (s.start[1] - z) * (s.end[1] - z) <= 0,
    );
    return net.point(i, (z - s.start[1]) / (s.end[1] - s.start[1]), true).x;
  };
  const path = {
    covered: [],
    edges: [],
    changes: [],
    slow: [],
    work: [],
    maxError: 0,
    speed: 0,
    done: false,
  };
  const started = performance.now();
  let lastCell, lastTime, lastX, lastZ;
  window.corridor = path;
  // Attribute long CPU calls separately from the interval reported by
  // requestAnimationFrame. GPU submission can be asynchronous.
  const view = window.studyView;
  function observe(target, key, label) {
    if (!target?.[key]) return;
    const fn = target[key];
    target[key] = function (...args) {
      const a = performance.now();
      try {
        return fn.apply(this, args);
      } finally {
        const ms = performance.now() - a;
        if (ms > (label === "frame" ? 15 : 6))
          path.work.push({
            time: Math.round(a - started),
            label,
            ms: +ms.toFixed(2),
            z: lastZ,
          });
      }
    };
  }
  for (const key of [
    "vegetation",
    "horizon",
    "far",
    "streetRows",
    "rows",
    "night",
    "rainCover",
    "head",
    "reflections",
  ])
    observe(view[key], "update", key);
  observe(view.world, "animate", "animate");
  observe(view.world.photo, "update", "photo");
  observe(view, "parkedCar", "parkedCar");
  observe(view, "render", "frame");
  function tick(time) {
    if (lastTime && time - lastTime > 20)
      path.slow.push({
        time: Math.round(time - started),
        ms: +(time - lastTime).toFixed(2),
        x: lastX,
        z: lastZ,
      });
    lastTime = time;
    if (!path.done) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.corridorDrive = (car, u, edge, spec) => {
    lastX = Math.round(car.x * 10) / 10;
    lastZ = Math.round(car.z * 10) / 10;
    const cell = Math.floor(car.x / 160) + "_" + Math.floor(car.z / 160);
    if (lastCell !== cell) {
      lastCell = cell;
      path.changes.push({
        at: performance.now(),
        cell,
        time: Math.round(performance.now() - started),
        z: lastZ,
      });
    }
    if (path.edges.at(-1) !== edge) {
      path.edges.push(edge);
      if (net.gc23.byEdge.get(Math.abs(edge))?.covered) path.covered.push(edge);
    }
    const lateral = car.x - target(car.z);
    path.maxError = Math.max(path.maxError, Math.abs(lateral));
    const remaining = (stop - car.z) * dir;
    const goal = Math.min(14, Math.sqrt(Math.max(0, remaining * 5)));
    const rear = spec.base * spec.staticFront;
    const x = car.x - rear * Math.cos(car.yaw),
      z = car.z - rear * Math.sin(car.yaw);
    const Z = z + dir * Math.max(6, car.v * 0.8);
    const dx = target(Z) - x,
      dz = Z - z;
    const err = Math.atan2(dz, dx) - car.yaw;
    u.direct = true;
    u.steer = Math.max(
      -1,
      Math.min(
        1,
        Math.atan2(2 * spec.base * Math.sin(err), Math.hypot(dx, dz)) /
          spec.steer,
      ),
    );
    u.gas =
      remaining <= 1
        ? 0
        : Math.min(0.67, Math.max(0, 0.085 + (goal - car.v) * 0.37));
    u.brake =
      remaining <= 1
        ? 0.65
        : Math.min(0.65, Math.max(0, (car.v - goal) * 0.21));
    path.speed = Math.round(car.v * 100) / 100;
    path.done = remaining <= 1 && Math.abs(car.v) < 0.05;
  };
}
