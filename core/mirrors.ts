import { bodyFrame, type Vector, windscreenPoint } from "./body.ts";
import { type Pose, type Network } from "./network.ts";
import { offset, type Bay } from "./parking.ts";
import { cars } from "./vehicle.ts";

export type Glass = -1 | 0 | 1;
export const mirrors: Glass[] = [0, -1, 1];
export type Position = {
  seat: number;
  seatBack: number;
  fov: number;
  mirrorL: number;
  mirrorR: number;
  mirrorCenter: number;
  mirrorPitch: number;
  mirrorPitchR?: number;
  mirrorPitchCenter?: number;
};
export function adjustment(s: Position) {
  return {
    seat: s.seat,
    seatBack: s.seatBack,
    fov: s.fov,
    mirrorL: s.mirrorL,
    mirrorR: s.mirrorR,
    mirrorCenter: s.mirrorCenter,
    mirrorPitch: s.mirrorPitch,
    mirrorPitchR: s.mirrorPitchR ?? s.mirrorPitch,
    mirrorPitchCenter: s.mirrorPitchCenter ?? -1,
  };
}
export type Adjustment = ReturnType<typeof adjustment>;
export const settingsPair = {
  0: ["mirrorCenter", "mirrorPitchCenter"],
  [-1]: ["mirrorL", "mirrorPitch"],
  1: ["mirrorR", "mirrorPitchR"],
} as const;

// Metres in the cabin's right / up / rear frame. The outside housings are
// slightly turned towards the driver. Measure the eye ray at the glass.
// They stay clear of the windscreen pillar and inside the usual field.
export const housing = {
  x: 0.94,
  y: -0.078,
  z: -0.772,
  turn: 0.27,
  glass: 0.0135,
};
export function paneCenter(side: Glass) {
  return side
    ? {
        x: 0.31 + side * (housing.x - housing.glass * Math.sin(housing.turn)),
        y: housing.y,
        z: housing.z + housing.glass * Math.cos(housing.turn),
      }
    : { x: 0.252, y: 0.167, z: -0.53 };
}
export function eyeRay(side: Glass, s: Position, shift = 0, fore = 0) {
  const center = paneCenter(side);
  return {
    x: center.x - shift,
    y: center.y - s.seat * 0.01,
    z: center.z - s.seatBack * 0.01 + fore,
  };
}

const rad = Math.PI / 180;
function unit(p: Vector) {
  const l = Math.hypot(p.x, p.y, p.z);
  return { x: p.x / l, y: p.y / l, z: p.z / l };
}
// The driver's settings specify the reflected heading at the nominal eye.
// Recover the bisector (surface normal) once for this setting, then reflect
// the actual eye ray after moving the seat or leaning under acceleration.
export function reflectedRay(s: Position, side: Glass, shift = 0, fore = 0) {
  const angle =
    (side === 0 ? -s.mirrorCenter : side < 0 ? -s.mirrorL : s.mirrorR) * rad;
  const pitch =
    (side === 0
      ? (s.mirrorPitchCenter ?? -1)
      : side < 0
        ? s.mirrorPitch
        : (s.mirrorPitchR ?? s.mirrorPitch)) * rad;
  const a = unit(paneCenter(side));
  const n = unit({
    x: Math.cos(pitch) * Math.sin(angle) - a.x,
    y: Math.sin(pitch) - a.y,
    z: Math.cos(pitch) * Math.cos(angle) - a.z,
  });
  const eye = unit(eyeRay(side, s, shift, fore));
  const k = 2 * (eye.x * n.x + eye.y * n.y + eye.z * n.z);
  return { x: eye.x - k * n.x, y: eye.y - k * n.y, z: eye.z - k * n.z };
}
export function aperture(side: Glass) {
  return side ? { fov: 32, aspect: 224 / 136 } : { fov: 21, aspect: 3.8 };
}
// Place of an outer mirror drawn over the picture, in heights of the screen
// from its top left corner. `panel` is what the teacher or the examiner covers.
export function screenPane(
  side: -1 | 1,
  ratio: number,
  panel?: { left: number; right: number; bottom: number },
  both = false,
) {
  const { aspect } = aperture(side),
    margin = 0.022,
    // An upright phone gives half of its width to one, or to each its side.
    w = Math.min(0.205 * aspect, both ? (ratio - 3 * margin) / 2 : ratio / 2),
    h = w / aspect,
    x = side < 0 ? margin + w / 2 : ratio - margin - w / 2;
  let y = 0.44;
  if (panel && panel.left < x + w / 2 && panel.right > x - w / 2)
    y = Math.max(y, Math.min(panel.bottom + h / 2 + 0.016, 0.76 - h / 2));
  return { x, y, w, h };
}
export type Attitude = {
  yaw: number;
  grade: number;
  bank: number;
  rise: number;
  index: number;
};
export function sight(
  s: Position,
  side: Glass,
  body: Attitude,
  shift = 0,
  fore = 0,
) {
  const { yaw, grade, bank, rise, index } = body;
  const ray = reflectedRay(s, side, shift, fore);
  const frame = bodyFrame(yaw, grade, bank);
  const spec = cars[index];
  // The interior feed starts at the rear aperture to clear the body mesh.
  const along = side
    ? 0.31
    : (0.5 - spec.staticFront) * spec.base - spec.length * 0.5 - 0.025;
  const lateral = side * (spec.width * 0.5 + 0.106);
  const origin = frame({
    x: lateral,
    y: spec.height * (side ? 0.707 : 0.808),
    z: -along,
  });
  origin.y += rise;
  const h = Math.hypot(ray.x, ray.z);
  const forward = frame(ray);
  const horizontal = frame({ x: ray.z / h, y: 0, z: -ray.x / h });
  const up = frame({ x: (-ray.y * ray.x) / h, y: h, z: (-ray.y * ray.z) / h });
  return { origin, forward, horizontal, up };
}

// Coordinates in the *displayed* image, including horizontal reversal.
// Only evaluate geometric alignment. A driver's gaze cannot be measured here.
export function projectReference(
  view: ReturnType<typeof sight>,
  point: Vector,
  side: Glass,
) {
  const a = view.forward,
    m = view.origin;
  const x = point.x - m.x,
    y = point.y - m.y,
    z = point.z - m.z;
  const f = a.x * x + a.y * y + a.z * z;
  const { horizontal: r, up: u } = view;
  const { fov, aspect } = aperture(side);
  const height = Math.tan(0.5 * fov * rad) * Math.max(f, 0.01);
  const sx = (r.x * x + r.y * y + r.z * z) / (height * aspect);
  const sy = (u.x * x + u.y * y + u.z * z) / height;
  return {
    x: sx,
    y: sy,
    visible: f > 0 && Math.max(Math.abs(sx), Math.abs(sy)) < 1,
    aligned: f > 0 && Math.abs(sx) < 0.13 && Math.abs(sy) < 0.19,
  };
}

export function driverPose(bay: Bay, index: number): Pose {
  const spec = cars[index];
  return offset(bay.center, (spec.staticFront - 0.5) * spec.base, 0);
}
export function fittingSite(net: Network, bay: Bay, index: number) {
  const driver = driverPose(bay, index);
  const level = net.roadHeight(driver, bay.edge);
  const plane = net.contactPlane(driver, bay.edge, cars[index]);
  const body: Attitude = {
    yaw: driver.yaw,
    grade: plane.grade,
    bank: plane.bank,
    rise: 0,
    index,
  };
  const centre = windscreenPoint(net, bay.parked[1], 0.6);
  const targets = mirrors.map((side) => {
    const point = side ? offset(bay.center, -5.7, side * 2.15) : centre;
    const base = side
      ? net.height(point.x, point.z) + (side > 0 ? 0.14 : 0.022)
      : centre.y;
    const height = side ? 0.535 : 0;
    return {
      side,
      point,
      base,
      target: {
        x: point.x - driver.x,
        y: base + height - level,
        z: point.z - driver.z,
      },
    };
  });
  return { body, driver, targets };
}

export type FittingSite = ReturnType<typeof fittingSite>;
export function frameError(site: FittingSite, s: Position, i: number) {
  const { side, target } = site.targets[i];
  return projectReference(sight(s, side, site.body), target, side);
}

// Find the best integer dial positions for this car and seat. Used by the
// demonstration and for directional hints. Players can use any aligned pair.
export function example(site: FittingSite, s: Adjustment, index: number) {
  const side = mirrors[index],
    [heading, pitch] = settingsPair[side];
  const p = { ...s };
  function aim(key: typeof heading | typeof pitch, lo: number, hi: number) {
    let best = p[key],
      err = Infinity;
    for (let v = lo; v <= hi; v++) {
      p[key] = v;
      const r = frameError(site, p, index);
      const e = r.x * r.x + r.y * r.y;
      if (e < err) {
        best = v;
        err = e;
      }
    }
    p[key] = best;
  }
  for (let n = 0; n < 2; n++) {
    aim(heading, side ? -10 : -24, side ? 46 : 24);
    aim(pitch, -32, 32);
  }
  return p;
}

// Somebody beside the car or closing in from behind, in the next lane, where
// the mirror does not show them whole.
export function blindSpot(
  car: Pose,
  others: readonly (Pose & { v?: number })[],
  side: -1 | 1,
) {
  const cos = Math.cos(car.yaw),
    sin = Math.sin(car.yaw);
  return others.some((o) => {
    const dx = o.x - car.x,
      dz = o.z - car.z,
      ahead = dx * cos + dz * sin,
      right = (dz * cos - dx * sin) * side;
    return (
      right > 1.3 &&
      right < 4.6 &&
      ahead < 0.5 &&
      ahead > -7 &&
      // Parked cars do not light it.
      Math.abs(o.v ?? 0) > 1.5 &&
      Math.cos(o.yaw - car.yaw) > 0.7
    );
  });
}
