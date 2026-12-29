import { frame } from "../core/light-frame.ts";
import { acaciaAxis } from "../core/acacia.ts";
import { homeSite } from "../core/home.ts";
import { meshProbe } from "./check-hill.mjs";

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
      const pane = o.geometry?.getAttribute("pane");
      if (!pane) return;
      const pos = o.geometry.getAttribute("position");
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
