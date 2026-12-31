import { frame } from "../core/light-frame.ts";
import { acaciaAxis } from "../core/acacia.ts";
import { homeSite } from "../core/home.ts";
import { corners, meshProbe } from "./check-hill.mjs";

// Work from the actual door geometry and the loaded ground batches.
// The visual threshold must not contribute to its own support height.
export function checkThresholds(world, hoya) {
  const axis = hoya ? homeSite : acaciaAxis;
  const { check } = meshProbe(
    world,
    axis.x - 100,
    axis.x + 117,
    axis.z - 94,
    axis.z + 161,
    true,
  );
  const rows = [];
  for (const sector of world.sectors.values())
    // Only the geometry in the street camera, never its mirror proxy.
    sector.traverseVisible((o) => {
      const pane = corners(o.geometry, "pane");
      if (!pane) return;
      const pos = corners(o.geometry, "position");
      for (let i = 0; i < pane.count; i += 3) {
        if (
          pane.getZ(i) >= -0.005 ||
          pane.getX(i) >= 0 ||
          hoya !== (pane.getX(i) === -1)
        )
          continue;
        const x = (pos.getX(i) + pos.getX(i + 1)) / 2,
          z = (pos.getZ(i) + pos.getZ(i + 1)) / 2;
        const { u, q } = frame({ x, z }, axis);
        // The nine west-side fronts along Hortensia, excluding the side
        // streets. On Hoya include both faces of all three blocks.
        if (
          hoya
            ? u < 21 || u > 138 || q < -36 || q > -8
            : u < -80 || u > 61 || q < -7.55 || q > -6.4
        )
          continue;
        const rear = hoya && q < -20;
        // The glass is followed by the top step (Hoya), or a handle,
        // riser and step (Hortensia). Each lower step adds six quads.
        const k = i + (hoya ? 6 : 18) + (rear ? 2 * 6 * 6 : 0);
        const left = k + 4,
          right = k + 2,
          y = pos.getY(k);
        const width = Math.hypot(
          pos.getX(left) - pos.getX(right),
          pos.getZ(left) - pos.getZ(right),
        );
        const glass = Math.hypot(
          pos.getX(i) - pos.getX(i + 1),
          pos.getZ(i) - pos.getZ(i + 1),
        );
        if (!(
          Math.abs(width - glass - (hoya ? 0.3 : 0.42)) < 0.01 &&
          pos.getY(right) === y &&
          pos.getY(left) === y &&
          y < pos.getY(i)
        ))
          throw Error(
            "Peldaño ausente o desnivelado " +
              JSON.stringify({ u, q, width, y }),
          );
        const gaps = [0, 0.5, 1].map((t) => {
          const x = pos.getX(left) * (1 - t) + pos.getX(right) * t;
          const z = pos.getZ(left) * (1 - t) + pos.getZ(right) * t;
          const h = world.net.height(x, z);
          const top = check({ x, z }, h, rear ? "soil" : "tiles", 1, 0.48);
          if (!(
            y - top > 0.01 &&
            y - top < 0.2 &&
            (rear ? top < h - 0.2 : top > h + 0.07)
          ))
            throw Error(
              "Desnivel en el portal " + JSON.stringify({ u, q, t, h, top, y }),
            );
          return +(y - top).toFixed(4);
        });
        rows.push({ u: +u.toFixed(2), rear, gaps });
      }
    });
  return rows.sort((a, b) => a.u - b.u);
}

// A shop threshold is a 2.14 × 0.31 × 0.25 m member. Read its upper
// face from the uploaded commercial mesh and probe the street batches
// separately. Include the walk out to the columns, not only the sill.
export function checkShops(world) {
  const { check } = meshProbe(world, 45140, 45320, 11820, 12200, true);
  const rows = [];
  world.shops.traverseVisible((o) => {
    const p = o.geometry?.getAttribute("position");
    if (!p || o.geometry.index) return;
    for (let i = 12; i + 5 < p.count; i += 6) {
      const y = p.getY(i);
      if (
        Math.abs(y - p.getY(i - 12) - 0.25) > 0.001 ||
        p.getY(i + 1) !== y ||
        p.getY(i + 2) !== y
      )
        continue;
      const dx = p.getX(i + 1) - p.getX(i),
        dz = p.getZ(i + 1) - p.getZ(i);
      if (
        Math.abs(Math.hypot(dx, dz) - 2.14) > 0.006 ||
        Math.abs(
          Math.hypot(
            p.getX(i + 2) - p.getX(i + 1),
            p.getZ(i + 2) - p.getZ(i + 1),
          ) - 0.31,
        ) > 0.006
      )
        continue;
      const x = 0.5 * (p.getX(i) + p.getX(i + 2)),
        z = 0.5 * (p.getZ(i) + p.getZ(i + 2));
      const sign = Math.sign(dz);
      const gaps = [],
        walk = [];
      for (const depth of [0.16, 0.5, 1, 1.9]) {
        for (const q of [-1, 0, 1]) {
          const a = x + (q * dx + sign * depth * dz) / 2.14,
            b = z + (q * dz - sign * depth * dx) / 2.14;
          const h = world.net.height(a, b);
          const level = check({ x: a, z: b }, h, "shop", 1, 0.58);
          if (depth === 0.16) gaps.push(+(y - level).toFixed(4));
          walk.push(+(level - h).toFixed(4));
        }
      }
      rows.push({
        x: +x.toFixed(2),
        z: +z.toFixed(2),
        gaps,
        min: Math.min(...walk),
        max: Math.max(...walk),
      });
    }
  });
  return rows.sort((a, b) => a.z - b.z);
}
