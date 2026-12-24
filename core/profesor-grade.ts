import { archAxis, archFrame } from "./archivero.ts";
import { at } from "./light-frame.ts";
import { profesorRing as centre } from "./profesor-ring.ts";
import { blend, ease, groundProfile, interpolate } from "./profile.ts";
import type { Network } from "./network.ts";

const cache = new WeakMap<Network, number[]>();
// Get the long wavelengths of the vertical profile from the 5 m MDT
// inside the paved ring. Sampling at the outer edge would carry the
// eastern bank and its retaining wall into the driver's wheel tracks.
function levels(net: Network) {
  const known = cache.get(net);
  if (known) return known;
  const n = 72;
  let values = Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n;
    return net.groundHeight(
      centre.x + 19.5 * Math.cos(a),
      centre.z + 19.5 * Math.sin(a),
    );
  });
  for (let i = 0; i < 5; i++) {
    values = values.map(
      (h, j) =>
        (values[(j + n - 2) % n] +
          4 * values[(j + n - 1) % n] +
          6 * h +
          4 * values[(j + 1) % n] +
          values[(j + 2) % n]) /
        16,
    );
  }
  cache.set(net, values);
  return values;
}
// A radial fade into the raw slope produces a false second ramp where
// the two carriageways of Archivero skirt the hill. Fit the end slope
// separately for each approach, in its own longitudinal frame.
const approaches = new WeakMap<Network, ReturnType<typeof readApproaches>>();
function readApproaches(net: Network) {
  return [-20884, 20889, -30840].map((edge) => {
    const p = net.point(edge, 0);
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    const dx = p.x - centre.x,
      dz = p.z - centre.z;
    const offset = dz * c - dx * s;
    const station = dx * c + dz * s;
    const end = Math.sqrt(60 ** 2 - offset ** 2) - station;
    const at = (d: number, q = 0) =>
      net.groundHeight(p.x + c * d - s * q, p.z + s * d + c * q);
    const slope = (at(end + 5) - at(end - 5)) / 10;
    const bank = Math.max(
      -0.02,
      Math.min(0.02, (at(end, 2) - at(end, -2)) / 4),
    );
    return { edge, c, s, offset, end, station, slope, bank, h: at(end) };
  });
}

// Smooth the change of curvature onto the south arm. The eastern
// escarpment is very close to the right bank of the approach.
const line = [
  [48, 14.4, 0.327],
  [66, 20.44, 0.318],
  [75, 22.94, 0.18],
  [84, 23.94, 0],
  [90, 23.36, -0.134],
  [113, 20.3, -0.134],
];
const southProfile = groundProfile(45, 115, (z) => ({
  x: centre.x + interpolate(line, z),
  z: centre.z + z,
}));
function southernGrade(net: Network, dx: number, dz: number, base: number) {
  if (dz < 49 || dz >= 110) return base;
  const offset = dx - interpolate(line, dz);
  const coverage =
    ease(dz, 49, 65) * ease(dz, 110, 93) * ease(Math.abs(offset), 13, 7.3);
  if (!coverage) return base;
  const grade = interpolate(southProfile(net), dz);
  return blend(
    base,
    grade + offset * blend(0.032, 0.01, ease(dz, 57, 90)),
    coverage,
  );
}

// Cross the change of OSM edge uphill of Archivero on a continuous
// pair of profiles. Sample each line separately, then interpolate
// across the refuge. The raw grid also contains the steep cuttings.
const west = [0, -21.42].map((q) =>
  groundProfile(-210, -5, (u) => at(u, q, archAxis)),
);
function westernGrade(net: Network, dx: number, dz: number, base: number) {
  const { u, q } = archFrame(dx, dz);
  // The Albahaca approach rises obliquely to the existing crossfall.
  // A short fade to the formation put a false 27% crest at the kerb.
  // Interpolate both tangents across the bellmouth and extend the outer
  // slope until the vehicle's rear wheels have cleared the junction.
  const spur = q > 2 && q < 34 && u > -51 && u < -15;
  if (u >= -7 || u <= -207 || (q >= 15 && !spur) || q <= -36) return base;
  const outer = Math.max(q, -21.42 - q);
  const reach = blend(10.24, 5.04, ease(-u, 25, 40));
  const strength =
    ease(-u, 7, 23) * ease(-u, 207, 183) * ease(outer, reach + 4.4, reach);
  if (!strength && !spur) return base;
  const bank = blend(0.02, 0.012, ease(-u, 29, 60));
  const upper = interpolate(west[0](net), u) + bank * q;
  const lower = interpolate(west[1](net), u) + bank * (q + 21.42);
  const through = blend(
    base,
    blend(upper, lower, ease(q, -6, -15.42)),
    strength,
  );
  if (!spur) return through;
  // At the other end use the tangent of 57046 to sample the MDT.
  // Project across the carriageway to avoid retaining the hillside bank.
  const h = (v: number) => {
    const slope = 6.8 / 10;
    const axis = -37.25 + slope * (v - 12.3);
    const across = (0.54 * (u - axis)) / (1 + slope * slope);
    const p = at(u - across, v + across * slope, archAxis);
    return net.groundHeight(p.x, p.z) + 0.012 * across;
  };
  const slope = (h(26) - h(20)) / 6;
  const target = interpolate(
    [
      [2, upper - bank * (q - 2), bank],
      [23, h(23), slope],
    ],
    q,
  );
  const x = u - 0.41 * Math.max(0, q - 11);
  return blend(
    through,
    target,
    ease(x, -51, -43) * ease(x, -21, -29) * ease(q, 34, 23),
  );
}
export function profesorHeight(
  net: Network,
  x: number,
  z: number,
  base: number,
) {
  const dx = x - centre.x,
    dz = z - centre.z,
    r = Math.hypot(dx, dz);
  if (r <= 6) return base;
  if (r >= 70)
    return dz > 0
      ? southernGrade(net, dx, dz, base)
      : westernGrade(net, dx, dz, base);
  const values = levels(net),
    n = values.length;
  const a = (1 + Math.atan2(dz, dx) / (2 * Math.PI)) * n,
    i = Math.floor(a),
    t = a - i,
    s = 1 - t;
  const level =
    (s ** 3 * values[(i - 1) % n] +
      (4 - 6 * t * t + 3 * t ** 3) * values[i % n] +
      (4 - 6 * s * s + 3 * s ** 3) * values[(i + 1) % n] +
      t ** 3 * values[(i + 2) % n]) /
    6;
  // Estimated crossfall towards the outside gutter. Keep the existing
  // profile under the marked crossing on Profesor Reina.
  const crown = level - 0.011 * (r - 19.5);
  let result = blend(base, crown, ease(r, 6, 16) * ease(r, 44, 27));
  if (r <= 22) return result;
  let legs = approaches.get(net);
  if (!legs) {
    legs = readApproaches(net);
    approaches.set(net, legs);
  }
  // Inside the paved median blend the two road profiles directly.
  // Fading both back to the raw terrain raises a false ridge across
  // the walking route. q is positive towards the median on -20884.
  let archSum = 0,
    archWeight = 0;
  for (const leg of legs) {
    const along = dx * leg.c + dz * leg.s;
    if (along < 0) continue;
    const q = dz * leg.c - dx * leg.s - leg.offset;
    const inner = leg.edge === -20884 ? q > 0 : leg.edge === 20889 && q < 0;
    const outer = leg.edge !== -30840 && !inner;
    const share =
      ease(
        Math.abs(q),
        inner ? 15.2 : outer ? 14.8 : 11.5,
        outer ? 10.3 : 6.6,
      ) * ease(r, 70, 56);
    if (!share) continue;
    const remain = leg.end + leg.station - along;
    const tangent = leg.h + leg.bank * q - leg.slope * remain;
    // Cubic Hermite interpolation in radius. The continuation of
    // the tangent accounts for the different radii at each shoulder.
    const u = Math.min(1, (r - 22) / 38);
    const radial = (leg.slope * along) / r + (leg.bank * (q + leg.offset)) / r;
    const target = tangent + radial * (60 - r);
    const h =
      r > 60
        ? tangent
        : blend(level - 0.011 * 2.5, target, u * u * (3 - 2 * u)) +
          38 * u * (u - 1) * (0.011 * (1 - u) + radial * u);
    if (inner) {
      archSum += share * h;
      archWeight += share;
    } else result = blend(result, h, share);
  }
  if (archWeight)
    result = blend(result, archSum / archWeight, Math.min(1, archWeight));
  return dz > 0
    ? southernGrade(net, dx, dz, result)
    : westernGrade(net, dx, dz, result);
}
