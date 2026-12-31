// Installed only in a temporary Electron build. Test the actual pair of
// snapshots passed to the renderer, after all fixed steps for this frame.
export function observeFlow(traffic, sameLevel, contact, body) {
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
  const collisions = new Set(),
    playerContacts = new Set();
  const id = (p) => (p.bus === undefined ? p.slot : "bus-" + p.bus);
  return {
    frame(actors, distant) {
      frames++;
      near.clear();
      far.clear();
      const current = traffic.participants;
      if (
        current.length !== actors.length ||
        current.some((p, i) => actors[i] !== p)
      )
        stale++;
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
    step() {
      checks++;
      const all = traffic.participants;
      for (let i = 0; i < all.length; i++) {
        const a = all[i];
        for (let j = i + 1; j < all.length; j++) {
          const b = all[j];
          if (Math.abs(a.x - b.x) > 16 || Math.abs(a.z - b.z) > 16) continue;
          if (contact(a, body(a, i), b, body(b, j)) && sameLevel(a, b))
            collisions.add([id(a), id(b)].sort().join("/"));
        }
      }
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
        pairs: [...collisions],
        playerContacts: [...playerContacts],
        pedestrianContactSteps: pedestrians,
      };
    },
  };
}
