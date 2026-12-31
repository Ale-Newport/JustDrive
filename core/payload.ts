import {
  barRatio,
  radialRate,
  rideRate,
  staticTravel,
  wheelMass,
} from "./spring.ts";
import type { CarSpec } from "./vehicle.ts";

// Squared yaw radius of gyration. Both driving torque and contact
// impulses act on the same body, about the same centre of mass.
export const yawInertiaPerMass = (s: {
  base: number;
  laden?: { yawRadius2: number };
}) => s.laden?.yawRadius2 ?? 0.225 * s.base * s.base;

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
  const front = staticTravel(
    spec.mass * spec.staticFront * 0.5,
    mass * staticFront * 0.5,
    true,
  );
  const rear = staticTravel(
    spec.mass * (1 - spec.staticFront) * 0.5,
    mass * (1 - staticFront) * 0.5,
    false,
  );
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
      frontSpring: front.spring,
      rearSpring: rear.spring,
      heave: -(front.drop + rear.drop) * 0.5,
      pitch: (rear.drop - front.drop) / spec.base,
    },
  };
}

// Numeric keys are saved in settings and incident frames. Keep the
// catalogue immutable: two incidents and traffic can share a model.
export const payloadLabels = [
  "Sin carga adicional",
  "Maletero · 75 kg",
  "Plazas traseras · 150 kg",
  "Maletero · 150 kg",
  "Plazas traseras y maletero · 225 kg",
  "Plaza trasera izquierda · 75 kg",
  "Plaza trasera derecha · 75 kg",
];
export function loadId(value: unknown) {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value < payloadLabels.length
    ? value
    : 0;
}
export function practiceLoad(s: { mode: number; loadout?: number }) {
  // Standardised lessons and assessments keep their reference vehicle.
  return s.mode === 0 || s.mode === 1 || s.mode === 4 ? loadId(s.loadout) : 0;
}

// The same 75 kg rear passenger may sit either side. Resolve the
// static roll moment using the two axle roll rates, not a second
// application of the dynamic lateral-acceleration filter.
function sidePassenger(base: CarSpec, right: number) {
  const spec = withPayload(base, [
    {
      mass: 75,
      forward: (-0.73 * base.base) / 2.85,
      height: 0.79,
      lateral: Math.abs(right),
    },
  ]);
  const state = spec.laden!;
  // A pair split equally about the centreline has the same second
  // moment about that line as a single mass at either endpoint.
  const offset = (75 * right) / spec.mass;
  state.yawRadius2 -= offset * offset;
  const axle = (front: boolean) => {
    const curb =
      base.mass * (front ? base.staticFront : 1 - base.staticFront) * 0.5;
    // The anti-roll bar links opposite deflections. The tyre is in
    // series with that combination. These presets stay clear of stops.
    const spring =
      (curb - wheelMass(curb)) *
      rideRate(front) ** 2 *
      (1 + 2 * barRatio(front));
    const radial = curb * radialRate;
    return { spring, rate: 1 / (1 / spring + 1 / radial) };
  };
  const f = axle(true),
    r = axle(false);
  const drop = (75 * 9.81 * right) / (spec.track * (f.rate + r.rate));
  const split = (a: typeof f) => ({
    mass: (drop * a.rate) / 9.81,
    spring: (drop * a.rate) / a.spring,
  });
  state.balance = {
    offset,
    roll: (-2 * drop) / spec.track,
    front: split(f),
    rear: split(r),
  };
  return spec;
}

const profiles = new WeakMap<CarSpec, CarSpec[]>();
export function loadedSpec(base: CarSpec, value?: number) {
  if (!value || base.laden) return base;
  const id = loadId(value);
  if (!id) return base;
  let cache = profiles.get(base);
  if (!cache) {
    cache = [];
    profiles.set(base, cache);
  }
  if (cache[id]) return cache[id];
  if (id === 5 || id === 6)
    return (cache[id] = sidePassenger(base, id === 5 ? -0.37 : 0.37));
  // Scale the longitudinal stations of the 2.85 m reference saloon
  // with wheelbase. A symmetric pair represents the occupied rear row.
  const scale = base.base / 2.85;
  const items: Payload[] = [];
  if (id === 2 || id === 4)
    items.push({
      mass: 150,
      forward: -0.73 * scale,
      lateral: 0.37,
      height: 0.79,
    });
  if (id !== 2)
    items.push({
      mass: id === 3 ? 150 : 75,
      forward: -1.72 * scale,
      height: 0.51,
    });
  return (cache[id] = withPayload(base, items));
}
