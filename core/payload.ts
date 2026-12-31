import { type CarSpec, yawInertiaPerMass } from "./vehicle.ts";

// One item on the centreline or a symmetric pair. Distances are in
// metres relative to the midpoint of the wheelbase, positive forward.
// Each half of a pair is lateral metres from the longitudinal centreline.
export type Payload = {
  mass: number;
  forward: number;
  height: number;
  lateral?: number;
};
export function withPayload(spec: CarSpec, items: readonly Payload[]): CarSpec {
  if (spec.laden) throw new RangeError("Parte de la ficha sin carga");
  const x0 = (spec.staticFront - 0.5) * spec.base;
  let mass = spec.mass,
    mx = mass * x0,
    my = mass * spec.cg;
  for (const { mass: m, forward: x, height: y, lateral: z = 0 } of items) {
    if (
      !Number.isFinite(m) ||
      m <= 0 ||
      !(Math.abs(x) <= spec.length / 2) ||
      !(y >= 0 && y <= spec.height) ||
      !(z >= 0 && z <= spec.width / 2)
    )
      throw new RangeError("Carga fuera de la carrocería");
    mass += m;
    mx += m * x;
    my += m * y;
  }
  if (!items.length) return spec;
  const x = mx / mass,
    cg = my / mass;
  const staticFront = 0.5 + x / spec.base;
  if (!Number.isFinite(mass) || !(staticFront > 0 && staticFront < 1))
    throw new RangeError("El centro de masa no queda entre los ejes");
  // Parallel-axis theorem for the original body and point loads.
  let inertia = spec.mass * (yawInertiaPerMass(spec) + (x0 - x) ** 2);
  for (const item of items)
    inertia += item.mass * ((item.forward - x) ** 2 + (item.lateral ?? 0) ** 2);
  return {
    ...spec,
    mass,
    cg,
    staticFront,
    brake: (spec.brake * spec.mass) / mass,
    laden: {
      curbMass: spec.mass,
      curbFront: spec.staticFront,
      yawRadius2: inertia / mass,
    },
  };
}
