import type { Batch, V } from "./world.ts";
import { streetLens } from "./street-lighting.ts";
import { member } from "./matias.ts";
import survey from "../../core/commercial.json";
import hydrants from "./hydrants.json";
import type { Trunk } from "../../core/contact.ts";
import type { Network } from "../../core/network.ts";
import { at } from "../../core/light-frame.ts";
import { boulevards } from "../../core/mall.ts";

// Short destination labels from the local OSM stop names, not service
// predictions. Keep both operators' six- and three-digit references.
export const stopDetails = new Map(
  survey.flatMap((r) => r.stops.map((s) => [s.ref, s] as const)),
);
export function stopLabel(ref: number) {
  return stopDetails
    .get(ref)
    ?.name.replace(/^Pintor Felo Monzón \((.*)\)$/, "$1")
    .replace(/^Pintor /, "")
    .toUpperCase();
}

// Relative to the pole. Stops 101011 and 704 are only 3.56 m apart.
// Even the end caps fit within the span, including on the other side.
export function feloShelter(
  b: Batch,
  f: (u: number, q: number, h: number) => V,
  bench: boolean,
  lit: boolean,
) {
  const post = 0x45535b,
    edge = 0xd5d9d4,
    inner = 0x283941;
  const rail = (
    a: number,
    end: number,
    q: number,
    h: number,
    w: number,
    d: number,
    c: number,
  ) => member(b, f(a, q, h), f(end, q, h), w, d, c);
  const blade = (
    a: number,
    end: number,
    q: number,
    h: number,
    y: number,
    c: number,
  ) => b.quad(f(a, q, h), f(end, q, h), f(end, q, y), f(a, q, y), c);
  // Raised fascia, folded gutter, seams and two recessed light strips.
  rail(-4.42, -0.98, 1.52, 2.47, 0.118, 0.139, post);
  rail(-4.42, -0.98, -0.198, 2.514, 0.116, 0.15, post);
  blade(-4.403, -0.997, -0.258, 2.502, 2.574, 0xf6b922);
  blade(-4.403, -0.997, -0.259, 2.462, 2.481, edge);
  for (const u of [-4.38, -2.73, -1.035]) {
    member(b, f(u, -0.22, 2.519), f(u, 1.56, 2.44), 0.071, 0.102, post);
    member(b, f(u, -0.22, 2.554), f(u, 1.56, 2.478), 0.047, 0.034, edge);
  }
  if (lit)
    for (const u of [-3.55, -1.88]) {
      rail(u - 0.56, u + 0.56, 0.54, 2.459, 0.188, 0.072, inner);
      rail(
        u - 0.503,
        u + 0.503,
        0.54,
        2.42,
        0.117,
        0.014,
        streetLens(0xfaf0d7),
      );
    }
  for (const u of [-4.3, -1.15]) {
    rail(u - 0.121, u + 0.121, 1.4, 0.034, 0.235, 0.19, inner);
    rail(u - 0.093, u + 0.093, 1.4, 0.158, 0.185, 0.088, post);
    member(b, f(u, 1.4, 2.077), f(u, 0.847, 2.46), 0.065, 0.074, post);
    for (const h of [0.405, 1.935])
      rail(u - 0.085, u + 0.085, 1.412, h, 0.19, 0.076, edge);
  }
  // The back glass has a central bead, glazing rails and two
  // contrasting frit bands. All the opaque parts stay in the street batch.
  for (const h of [0.33, 2.37]) rail(-4.3, -1.15, 1.434, h, 0.082, 0.068, post);
  member(b, f(-2.725, 1.44, 0.335), f(-2.725, 1.44, 2.38), 0.052, 0.052, post);
  for (const h of [1.035, 1.508]) {
    blade(-4.22, -1.23, 1.41, h, h + 0.025, edge);
    for (let i = 0; i < 20; i++) {
      const u = -4.198 + i * 0.15;
      blade(
        u,
        u + 0.086,
        1.409,
        h + 0.049,
        h + 0.096,
        i % 5 === 0 ? 0xf9bd29 : 0xe8eddf,
      );
    }
  }
  if (!bench) return;
  for (const u of [-4.3, -1.15]) {
    member(b, f(u, 0.78, 0.397), f(u, 1.35, 0.397), 0.087, 0.078, post);
    member(b, f(u, 1.22, 0.42), f(u, 1.312, 0.912), 0.06, 0.049, post);
  }
  for (const u of [-3.69, -2.72, -1.75]) {
    member(b, f(u, 0.819, 0.443), f(u, 0.825, 0.696), 0.042, 0.046, post);
    member(b, f(u, 0.804, 0.697), f(u, 1.289, 0.697), 0.045, 0.044, post);
  }
  for (let i = 0; i < 3; i++) {
    const q = 1.233 + 0.021 * i,
      h = 0.633 + 0.109 * i;
    rail(-4.345, -1.108, q, h, 0.051, 0.094, [0x9d6940, 0xb47c50, 0x95623c][i]);
  }
}

// Turn an axial profile in the local street frame. End caps are triangles,
// not zero-area quads at the axis.
function lathe(
  b: Batch,
  p: (d: number, u: number, v: number) => V,
  profile: [number, number, number][],
  n = 12,
) {
  for (let i = 1; i < profile.length; i++) {
    const [a, r] = profile[i - 1],
      [d, R, c] = profile[i];
    const point = (h: number, r: number, k: number) =>
      p(
        h,
        Math.cos((k * Math.PI * 2) / n) * r,
        Math.sin((k * Math.PI * 2) / n) * r,
      );
    for (let k = 0; k < n; k++) {
      const l = point(a, r, k),
        h = point(a, r, k + 1),
        H = point(d, R, k + 1),
        L = point(d, R, k);
      if (!r) b.tri(l, H, L, c);
      else if (!R) b.tri(l, h, H, c);
      else b.quad(l, h, H, L, c);
    }
  }
}

export function litterBin(b: Batch, f: (u: number, q: number, h: number) => V) {
  const inset = 0x25383c,
    coat = 0x43615f;
  member(b, f(-0.23, 0.055, 0.48), f(0, 0.055, 0.48), 0.08, 0.14, inset);
  lathe(b, (h, u, v) => f(u - 0.235, 0.055 + v, h), [
    [0.291, 0, inset],
    [0.291, 0.122, inset],
    [0.331, 0.147, coat],
    [0.769, 0.159, coat],
    [0.771, 0.164, inset],
    [0.804, 0.164, 0x89958d],
    [0.804, 0.137, inset],
    [0.705, 0.127, inset],
    [0.705, 0, 0x142229],
  ]);
  for (let i = 0; i < 10; i++) {
    const a = (2 * Math.PI * i) / 10;
    member(
      b,
      f(0.144 * Math.cos(a) - 0.235, 0.055 + 0.144 * Math.sin(a), 0.34),
      f(0.159 * Math.cos(a) - 0.235, 0.055 + 0.159 * Math.sin(a), 0.747),
      0.011,
      0.012,
      inset,
    );
  }
}

// OSM records red on the northern hydrant and a sidewalk pillar on the
// southern one. Dimensions, the other attributes and outlets are inferred.
export function feloHydrants(
  b: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts?: Trunk[],
) {
  for (const s of hydrants) {
    if (!inside(s.x, s.z)) continue;
    const yaw = boulevards[s.id === 12402983713 ? 1 : 3].yaw;
    const y = net.height(s.x, s.z) + 0.135;
    const f = (u: number, v: number, h: number): V => {
      const { x, z } = at(u, v, { ...s, yaw });
      return [x, y + h, z];
    };
    posts?.push({ x: s.x, z: s.z, radius: 0.146, fixture: "hydrant" });
    const enamel = 0xb53322,
      iron = 0x53483f,
      silver = 0xb6b9b1;
    lathe(b, (h, u, v) => f(u, v, h), [
      [-0.24, 0.146, iron],
      [0.076, 0.146, iron],
      [0.096, 0.116, enamel],
      [0.33, 0.102, enamel],
      [0.34, 0.127, iron],
      [0.385, 0.127, enamel],
      [0.396, 0.109, iron],
      [0.72, 0.109, enamel],
      [0.736, 0.126, iron],
      [0.762, 0.126, silver],
      [0.787, 0.131, enamel],
      [0.839, 0.1, enamel],
      [0.872, 0.051, enamel],
      [0.873, 0.033, iron],
      [0.919, 0.033, iron],
      [0.919, 0, silver],
    ]);
    for (const a of [-1, 0, 1]) {
      lathe(
        b,
        (q, u, v) => (a ? f(a * q, u, 0.613 + v) : f(u, -q, 0.508 + v)),
        [
          [0.081, 0.062, enamel],
          [0.144, 0.062, enamel],
          [0.15, 0.077, iron],
          [0.185, 0.077, silver],
          [0.19, 0.07, iron],
          [0.215, 0.07, iron],
          [0.225, 0.055, silver],
          [0.225, 0.022, iron],
          [0.242, 0.022, iron],
          [0.242, 0, silver],
        ],
        8,
      );
    }
  }
}
