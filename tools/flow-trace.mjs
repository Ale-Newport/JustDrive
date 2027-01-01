// Installed only in a temporary Electron build. Test the actual pair of
// snapshots passed to the renderer, after all fixed steps for this frame.
export function observeFlow(traffic, sameLevel, contact, body, clearance) {
  const near = new Set(),
    seen = new Set(),
    far = new Set();
  let previous,
    transfers = 0,
    frames = 0,
    duplicates = 0,
    stale = 0,
    missed = 0,
    checks = 0,
    maxNear = 0,
    pedestrians = 0;
  // One sample per displayed traffic step. Several fixed steps can run
  // between two frames. Don't count walkers repeatedly on a fast screen.
  let sampled = 0,
    samples = 0,
    walkers = 0,
    maxWalkers = 0,
    maxClose = 0;
  let closestWalker,
    closestFollower,
    followed = 0;
  const foot = { length: 0.39, width: 0.46 };
  const overlaps = new Set();
  const collisions = new Set(),
    playerContacts = new Set();
  const id = (p) => (p.bus === undefined ? p.slot : "bus-" + p.bus);
  // Keep the deepest overlap for each pair plus its duration in samples.
  // Never retain an actor or a path reference across physics steps.
  const incidents = new Map();
  function record(key, a, b, hit) {
    const row = incidents.get(key) ?? {
      key,
      start: checks,
      count: 0,
      depth: -1,
    };
    row.count++;
    row.end = checks;
    const depth = hit.depth ?? 0;
    if (depth > row.depth) {
      row.depth = depth;
      row.step = checks;
      row.poses = [a, b].map((p) => ({
        slot: p.slot,
        bus: p.bus,
        x: p.x,
        z: p.z,
        yaw: p.yaw,
        v: p.v,
        edge: p.edge,
        next: p.next,
        t: p.t,
        from: p.from,
        braking: p.braking,
        walking: p.walking,
        progress: p.progress,
        route: p.route,
        crossing: p.crossingNode,
        walk: p.path?.seed,
        style: p.style,
      }));
    }
    incidents.set(key, row);
  }
  // Compare held and presented positions for each moving vehicle. Only
  // count consecutive images separated by one to three physics ticks.
  const trail = new WeakMap();
  // A missed display refresh can span up to three physics steps. Retain
  // the time base of the displacement instead of treating every image
  // as if it were a single 120 Hz step. This runs only in diagnostic builds.
  const tickGroups = () =>
    [1, 2, 3].map((ticks) => ({ ticks, pairs: 0, over: 0, peak: 0 }));
  function trackStep(groups, delta, metres, threshold) {
    const row = groups[delta - 1];
    row.pairs++;
    if (metres > threshold) row.over++;
    row.peak = Math.max(row.peak, metres);
  }
  const movement = {
    pairs: 0,
    sameRaw: 0,
    sameShown: 0,
    rawOver20cm: 0,
    shownOver20cm: 0,
    maxRaw: 0,
    maxShown: 0,
    predictedFrames: 0,
    byTicks: tickGroups(),
  };
  function sample(raw, p, tick, player) {
    let last = trail.get(raw);
    if (!last) {
      last = { tick: -99 };
      trail.set(raw, last);
    }
    const moving =
      Math.abs(raw.v ?? 0) > 1 &&
      Math.hypot(raw.x - player.x, raw.z - player.z) <= 170;
    if (
      last.moving &&
      moving &&
      last.frame === frames - 1 &&
      tick > last.tick &&
      tick - last.tick < 4
    ) {
      const hold = Math.hypot(raw.x - last.x, raw.z - last.z);
      const shown = Math.hypot(p.x - last.px, p.z - last.pz);
      movement.pairs++;
      trackStep(movement.byTicks, tick - last.tick, shown, 0.2);
      if (hold < 0.0001) movement.sameRaw++;
      if (shown < 0.0001) movement.sameShown++;
      if (hold > 0.2) movement.rawOver20cm++;
      if (shown > 0.2) movement.shownOver20cm++;
      movement.maxRaw = Math.max(movement.maxRaw, hold);
      movement.maxShown = Math.max(movement.maxShown, shown);
    }
    last.tick = tick;
    last.frame = frames;
    last.moving = moving;
    last.x = raw.x;
    last.z = raw.z;
    last.px = p.x;
    last.pz = p.z;
  }
  // Match a pedestrian in two consecutive images by crossing group and
  // persistent appearance. Discard new arrivals, gaps, waits and resets.
  const shoes = new Map();
  let shown;
  const walking = {
    pairs: 0,
    sameRaw: 0,
    sameShown: 0,
    rawOver3cm: 0,
    shownOver3cm: 0,
    movingImages: 0,
    byTicks: tickGroups(),
  };
  function onFoot(key, raw, p, tick, player) {
    if (
      !raw?.walking ||
      !p?.walking ||
      Math.hypot(p.x - player.x, p.z - player.z) > 170 ||
      p.distanceWalked === undefined
    )
      return;
    const prev = shoes.get(key);
    walking.movingImages++;
    if (
      prev &&
      tick > prev.tick &&
      tick - prev.tick < 4 &&
      prev.frame === frames - 1 &&
      raw.distanceWalked >= prev.s
    ) {
      const held = Math.hypot(raw.x - prev.x, raw.z - prev.z);
      const actual = Math.hypot(p.x - prev.px, p.z - prev.pz);
      if (held < 0.1 && actual < 0.1) {
        walking.pairs++;
        trackStep(walking.byTicks, tick - prev.tick, actual, 0.03);
        if (held < 0.0001) walking.sameRaw++;
        if (actual < 0.0001) walking.sameShown++;
        if (held > 0.03) walking.rawOver3cm++;
        if (actual > 0.03) walking.shownOver3cm++;
      }
    }
    shoes.set(key, {
      tick,
      frame: frames,
      s: raw.distanceWalked,
      x: raw.x,
      z: raw.z,
      px: p.x,
      pz: p.z,
    });
  }
  return {
    frame(actors, distant, tick, motion, player, world) {
      shown = world ? actors : undefined;
      frames++;
      near.clear();
      far.clear();
      const current = traffic.participants;
      if (
        current.length !== actors.length ||
        current.some((p, i) => actors[i] !== (motion ? motion.at(p, tick) : p))
      )
        stale++;
      else if (player && motion) {
        if (tick % 4) movement.predictedFrames++;
        current.forEach((p, i) => sample(p, actors[i], tick, player));
        if (world) {
          let i = 0;
          for (const group of ["avenue", "commercial", "school"])
            for (const a of traffic[group]?.walkers ?? [])
              onFoot(
                group + "/" + (a.route ?? "cross") + "/" + a.style,
                a,
                world.avenueWalkers[i++],
                tick,
                player,
              );
          onFoot(
            "arena",
            traffic.cycles?.person,
            world.arenaWalker,
            tick,
            player,
          );
          onFoot(
            "park",
            traffic.crossing?.person,
            world.parkWalker,
            tick,
            player,
          );
        }
      }
      for (const p of actors) {
        if (p.bus !== undefined || p.slot === undefined) continue;
        if (near.has(p.slot)) duplicates++;
        near.add(p.slot);
        seen.add(p.slot);
      }
      for (const p of distant) {
        if (near.has(p.slot) || far.has(p.slot)) duplicates++;
        far.add(p.slot);
      }
      maxNear = Math.max(maxNear, near.size);
      if (previous !== traffic.agents) {
        if (previous) {
          for (const p of previous) {
            if (p.slot === undefined || near.has(p.slot)) continue;
            if (far.has(p.slot)) transfers++;
            else missed++;
          }
          for (const p of traffic.agents) {
            if (
              p.slot !== undefined &&
              !previous.some((a) => a.slot === p.slot)
            )
              transfers++;
          }
        }
        previous = traffic.agents;
      }
    },
    // Check road users at each traffic step, including actors off camera.
    step(player, spec, speed) {
      checks++;
      const all = traffic.participants;
      let following = false;
      for (let i = 0; i < all.length; i++) {
        const a = all[i];
        if (player && Math.cos(a.yaw - player.yaw) > 0.94) {
          const x = player.x - a.x,
            z = player.z - a.z;
          const along = x * Math.cos(a.yaw) + z * Math.sin(a.yaw),
            right = z * Math.cos(a.yaw) - x * Math.sin(a.yaw);
          if (
            along > 0 &&
            along < 32 &&
            Math.abs(right) < 1.7 &&
            sameLevel(a, player)
          ) {
            following = true;
            const gap = clearance(a, body(a, i), player, spec);
            if (!closestFollower || gap < closestFollower.gap)
              closestFollower = {
                id: id(a),
                gap,
                step: checks,
                playerMps: speed,
                followerMps: a.v,
              };
          }
        }
        for (let j = i + 1; j < all.length; j++) {
          const b = all[j];
          if (Math.abs(a.x - b.x) > 16 || Math.abs(a.z - b.z) > 16) continue;
          const hit = contact(a, body(a, i), b, body(b, j));
          if (hit && sameLevel(a, b)) {
            const key = [id(a), id(b)].sort().join("/");
            collisions.add(key);
            record(key, a, b, hit);
          }
        }
      }
      if (following) followed++;
    },
    people(near) {
      if (sampled === checks) return;
      sampled = checks;
      samples++;
      let count = 0,
        close = 0;
      const all = shown ?? traffic.participants;
      for (const { pos, d } of near) {
        if (d > 170) continue;
        count++;
        if (d <= 42) close++;
        for (let i = 0; i < all.length; i++) {
          const a = all[i];
          if (
            Math.abs(a.x - pos.x) > 10 ||
            Math.abs(a.z - pos.z) > 10 ||
            !sameLevel(a, pos)
          )
            continue;
          const gap = clearance(a, body(a, i), pos, foot);
          if (!closestWalker || gap < closestWalker.gap)
            closestWalker = {
              id: id(a),
              gap,
              step: checks,
              x: pos.x,
              z: pos.z,
            };
          const hit = gap === 0 && contact(a, body(a, i), pos, foot);
          if (hit) {
            overlaps.add(id(a));
            record(
              id(a) +
                "/walker-" +
                (pos.id ?? pos.crossingNode ?? pos.style ?? "unknown"),
              a,
              pos,
              hit,
            );
          }
        }
      }
      walkers += count;
      maxWalkers = Math.max(maxWalkers, count);
      maxClose = Math.max(maxClose, close);
    },
    player(p) {
      playerContacts.add(id(p));
    },
    walker() {
      pedestrians++;
    },
    report() {
      return {
        frames,
        checks,
        cars: seen.size,
        maxNear,
        transfers,
        leftBothRanges: missed,
        duplicates,
        stale,
        ...(movement.pairs ? { movement } : {}),
        ...(walking.movingImages ? { walking } : {}),
        pairs: [...collisions],
        incidents: [...incidents.values()],
        playerContacts: [...playerContacts],
        pedestrianContactSteps: pedestrians,
        following: { steps: followed, closest: closestFollower ?? null },
        pedestrians: {
          samples,
          mean: samples ? +(walkers / samples).toFixed(2) : null,
          maxWalkers,
          maxClose,
          closest: closestWalker ?? null,
          overlaps: [...overlaps],
        },
      };
    },
  };
}

// After the timing window, sample both directions on the surveyed slabs.
// Query the rendered mesh against the same floating origin as the walkers.
export function checkHoyaWalks() {
  const w = window.studyView.world;
  const routes = w.routes.get("hoya");
  if (!routes?.length) throw Error("Faltan los itinerarios de Hoya");
  const samples = [],
    missing = [],
    walls = [],
    errors = [];
  for (const [j, r] of routes.entries()) {
    for (let i = 0; i < r.x.length; i += 2) {
      const a = Math.max(0, i - 1),
        b = Math.min(r.x.length - 1, i + 1);
      const yaw = Math.atan2(r.z[b] - r.z[a], r.x[b] - r.x[a]);
      for (const side of [-1, 1]) {
        const p = {
          x: r.x[i] - side * r.aside[i] * Math.sin(yaw),
          z: r.z[i] + side * r.aside[i] * Math.cos(yaw),
          yaw,
          route: j,
          station: i,
          side,
          path: r,
          from: i,
          to: i,
          blend: 0,
          elevation: r.height[i],
        };
        if (w.blocked(p, 0.46, 0.39)) walls.push([j, i, side]);
        if (w.hoyaSlabs.level(p) === undefined) missing.push([j, i, side]);
        samples.push({ ...p, sole: w.pavementLevel(p) + p.elevation + 0.018 });
      }
    }
  }
  const floor = w.surface(samples);
  let min = Infinity,
    max = -Infinity;
  samples.forEach((p, i) => {
    const delta = p.sole - floor[i];
    min = Math.min(min, delta);
    max = Math.max(max, delta);
    if (!Number.isFinite(delta) || Math.abs(delta - 0.018) > 0.002)
      errors.push([p.route, p.station, p.side, +delta.toFixed(3)]);
  });
  const opaqueMaps = {};
  window.studyView.scene.traverse((o) => {
    const m = o.material;
    if (
      o.castShadow &&
      o.isMesh &&
      !o.isInstancedMesh &&
      m?.map &&
      !m.alphaTest &&
      m.side === 0
    ) {
      const key = m.name || o.name || "unnamed";
      opaqueMaps[key] = (opaqueMaps[key] ?? 0) + 1;
    }
  });
  return {
    count: samples.length,
    walls,
    missing,
    min,
    max,
    errors,
    opaqueMaps,
  };
}
