import type { Mark } from "./markings.ts";

// Proxy for footprint elongation at fixed inflation. The previous wheel
// load keeps the surface query explicit. Leave neutral dimensions in
// map-only queries and on the first frame before the suspension settles.
export function footprintScale(load?: number, nominal?: number) {
  if (
    !nominal ||
    load === undefined ||
    !Number.isFinite(load) ||
    !(nominal > 0)
  )
    return 1;
  return Math.sqrt(Math.min(1.69, Math.max(0.49, load / nominal)));
}

export const patchHalfLength = (halfWidth: number, scale: number) =>
  0.7 * scale * halfWidth;

type Vertex = [number, number];
type Plane = [number, number, number];
type Strip = { planes: Plane[] };

// Split in coordinates relative to the centre of contact. The half plane
// nx*x+nz*z <= d is inside. Return both pieces from each intersection so
// that crossing strokes and the small segments of ovals count only once.
function remove(
  poly: Vertex[],
  strip: Strip,
  u: number,
  q: number,
  out: Vertex[][],
) {
  for (const [x, z, d] of strip.planes) {
    const limit = d - u * x - q * z;
    const inside: Vertex[] = [],
      outside: Vertex[] = [];
    let a = poly[poly.length - 1],
      prev = a[0] * x + a[1] * z - limit;
    for (const b of poly) {
      const now = b[0] * x + b[1] * z - limit;
      if (prev > 0 !== now > 0) {
        const t = prev / (prev - now);
        const mid: Vertex = [
          a[0] + t * (b[0] - a[0]),
          a[1] + t * (b[1] - a[1]),
        ];
        inside.push(mid);
        outside.push(mid);
      }
      (now > 0 ? outside : inside).push(b);
      a = b;
      prev = now;
    }
    if (outside.length >= 3) out.push(outside);
    if (inside.length < 3) return;
    poly = inside;
  }
}

// Uniform contact pressure over a short rectangular footprint. The optional
// shear is the slope of the surveyed reference line in the local road frame.
export function coverage(marks: (Mark & { cutAtStations?: boolean })[]) {
  const grid = new Map<number, Strip[]>();
  const key = (x: number, z: number) => Math.floor(x) * 4096 + Math.floor(z);
  for (const {
    a: [u, q],
    b: [U, Q],
    width,
    cutAtStations,
  } of marks) {
    const len = Math.hypot(U - u, Q - q);
    if (!len || width <= 0) continue;
    const c = (U - u) / len,
      s = (Q - q) / len;
    const along = c * u + s * q,
      side = c * q - s * u;
    const strip: Strip = {
      planes: [
        [c, s, along + len],
        [-c, -s, -along],
        [-s, c, side + width / 2],
        [s, -c, -side + width / 2],
      ],
    };
    // A band drawn between road stations has vertical ends in this frame
    // and width along q. Its footprint is a parallelogram on an oblique line.
    if (cutAtStations) {
      strip.planes = [
        [1, 0, Math.max(u, U)],
        [-1, 0, -Math.min(u, U)],
        [-s, c, side + (Math.abs(c) * width) / 2],
        [s, -c, -side + (Math.abs(c) * width) / 2],
      ];
    }
    // The full support of any tyre in this fleet is within 24 cm.
    const pad = 0.24 + width / 2;
    for (
      let i = Math.floor(Math.min(u, U) - pad);
      i <= Math.max(u, U) + pad;
      i++
    )
      for (
        let j = Math.floor(Math.min(q, Q) - pad);
        j <= Math.max(q, Q) + pad;
        j++
      ) {
        const k = key(i, j),
          list = grid.get(k) ?? [];
        list.push(strip);
        grid.set(k, list);
      }
  }
  return (
    u: number,
    q: number,
    yaw: number,
    tread: number,
    shear = 0,
    scale = 1,
  ) => {
    const strips = grid.get(key(u, q));
    if (!strips || !(tread > 0)) return 0;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      half = tread / 2;
    const length = patchHalfLength(half, scale),
      ax = length * c,
      az = length * (s - shear * c),
      bx = -half * s,
      bz = half * (c + shear * s);
    let remaining: Vertex[][] | undefined;
    for (const strip of strips) {
      // Reject an entire patch along the four normals before clipping.
      if (
        strip.planes.some(
          ([x, z, d]) =>
            u * x + q * z - d >=
            Math.abs(ax * x + az * z) + Math.abs(bx * x + bz * z),
        )
      )
        continue;
      remaining ??= [
        [
          [ax + bx, az + bz],
          [-ax + bx, -az + bz],
          [-ax - bx, -az - bz],
          [ax - bx, az - bz],
        ],
      ];
      const next: Vertex[][] = [];
      for (const poly of remaining) remove(poly, strip, u, q, next);
      if (!next.length) return 1;
      remaining = next;
    }
    if (!remaining) return 0;
    let double = 0;
    for (const poly of remaining) {
      let a = poly[poly.length - 1];
      for (const b of poly) {
        double += a[0] * b[1] - a[1] * b[0];
        a = b;
      }
    }
    return Math.max(0, Math.min(1, 1 - double / (8 * length * half)));
  };
}

// Exact area of a rectangle beyond the local tangent of the asphalt edge.
// Project its half axes on the normal. Their sum has a trapezoidal density.
export function beyond(d: number, halfA: number, halfB: number) {
  const a = Math.max(halfA, halfB),
    b = Math.min(halfA, halfB),
    u = Math.abs(d);
  if (u >= a + b) return d >= 0 ? 1 : 0;
  const tail = u <= a - b ? (a - u) / (2 * a) : (a + b - u) ** 2 / (8 * a * b);
  return d >= 0 ? 1 - tail : tail;
}

// Distance is positive on the pavement. The tyre can be steered
// independently of the vehicle yaw used for gravity and suspension.
export function pavingArea(
  d: number,
  heading: number,
  tread: number,
  scale = 1,
) {
  return beyond(
    d,
    0.35 * scale * tread * Math.abs(Math.sin(heading)),
    0.5 * tread * Math.abs(Math.cos(heading)),
  );
}
