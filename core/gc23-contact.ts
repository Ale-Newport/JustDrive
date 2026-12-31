import { barrier, railing } from "./tamaraceite.ts";
import { gate, railX, start, end, portal } from "./ramal.ts";
import { escaleritas as ring, upperWay } from "./escaleritas.ts";
import { bodyCenter, type Contact } from "./contact.ts";
import { edgeX, firstZ, lastZ, southbound } from "./gc23.ts";
import type { Network } from "./network.ts";
import { drivingSpec, type Vehicle } from "./vehicle.ts";

// Four corners against retaining walls. Use the actual wall tangent, including
// the taper. Compute torque about the centre of mass, not the box centre.
export function wallContact(net: Network, c: Vehicle, edge: number) {
  const section = net.gc23.byEdge.get(Math.abs(edge));
  const ramp = net.ramp.byEdge.get(Math.abs(edge));
  const bends = net.bends.byEdge.has(Math.abs(edge));
  const access = net.bends.accessRoad(Math.abs(edge));
  if (!section && !ramp && !bends && !access) return;
  const spec = drivingSpec(c),
    p = bodyCenter(c, spec),
    co = Math.cos(c.yaw),
    si = Math.sin(c.yaw);
  let hit: Contact | undefined;
  for (const u of [-spec.length / 2, spec.length / 2])
    for (const v of [-spec.width / 2, spec.width / 2]) {
      const x = p.x + u * co - v * si,
        z = p.z + u * si + v * co;
      if (access) {
        const q = net.bends.access.wall({ x, z });
        if (q && (!hit || q.depth > hit.depth))
          hit = { ...q, lever: (x - c.x) * q.nz - (z - c.z) * q.nx };
        continue;
      }
      const s = !section
        ? undefined
        : z >= firstZ(section) && z <= lastZ(section)
          ? section
          : [...net.gc23.byEdge.values()].find(
              (s) =>
                southbound(s) === southbound(section) &&
                z >= firstZ(s) &&
                z <= lastZ(s),
            );
      if (
        !s &&
        !bends &&
        (!ramp || z < (ramp.branch === "entry" ? start : portal) || z > end)
      )
        continue;
      for (const sign of [-1, 1]) {
        if (bends && !barrier(z, sign)) continue;
        if (ramp?.branch === "entry" && sign < 0 && gate(z)) continue;
        const at = (q: number) =>
          bends
            ? railing(q, sign)
            : s
              ? edgeX(s, q, sign)
              : railX(q, sign, ramp?.branch === "entry");
        const d =
          (x - at(z)) * sign +
          (s?.covered ? 0 : bends && sign < 0 ? 0.08 : 0.15);
        if (bends && d > 2.9) continue;
        if (d <= 0) continue;
        const m = (at(z + 0.1) - at(z - 0.1)) * 5;
        const scale = 1 / Math.hypot(1, m),
          nx = -sign * scale,
          nz = -nx * m,
          depth = d * scale;
        if (!hit || depth > hit.depth)
          hit = { nx, nz, depth, lever: (x - c.x) * nz - (z - c.z) * nx };
      }
    }
  return hit;
}

// The upper island is not present at motorway level, even in the same x,z cell.
export function escaleritasKerb(c: Vehicle, way: number): Contact | undefined {
  if (
    !upperWay(way) ||
    Math.abs(c.x - ring.x) > 35 ||
    Math.abs(c.z - ring.z) > 35
  )
    return;
  const spec = drivingSpec(c),
    p = bodyCenter(c, spec),
    co = Math.cos(c.yaw),
    si = Math.sin(c.yaw);
  const dx = ring.x - p.x,
    dz = ring.z - p.z;
  const u = Math.max(
    -spec.length * 0.5,
    Math.min(spec.length * 0.5, dx * co + dz * si),
  );
  const v = Math.max(
    -spec.width * 0.5,
    Math.min(spec.width * 0.5, dz * co - dx * si),
  );
  const x = p.x + u * co - v * si,
    z = p.z + u * si + v * co;
  const d = Math.hypot(x - ring.x, z - ring.z);
  if (d >= ring.kerb || d < 1e-4) return;
  const nx = (x - ring.x) / d,
    nz = (z - ring.z) / d;
  return {
    nx,
    nz,
    depth: ring.kerb - d,
    lever: (x - c.x) * nz - (z - c.z) * nx,
  };
}
