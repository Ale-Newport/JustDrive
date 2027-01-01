import type { Batch } from "./world.ts";
import plan from "./mall.json";
import { frame, at } from "../../core/light-frame.ts";
import { boulevards } from "../../core/mall.ts";

// The north and south street-facing runs in the checked building rings.
// Stop at the corner by the roundabout and at the returns towards the
// car parks. The opposite carriageway has no shop plots on its sidewalk.
const ranges = [
  [9, 18],
  [0, 1],
];
const fronts = ranges.map(([first, last], i) =>
  plan.plots[i].outline
    .slice(first, last + 2)
    .map(([x, z]) => frame({ x, z }, boulevards[2 * i]))
    .sort((a, b) => a.u - b.u),
);

export function onShopWalk(south: boolean, wall: number) {
  const [a, b] = ranges[Number(south)];
  return wall >= a && wall <= b;
}

export function walkBack(index: number, u: number) {
  if (index % 2) return 12.63;
  const line = fronts[index / 2];
  const base = 16.13;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i];
    if (u < a.u || u > b.u) continue;
    const depth = a.q + ((b.q - a.q) * (u - a.u)) / (b.u - a.u);
    // Let the deck disappear just inside the building. Blend to the
    // existing return at both ends without changing the surveyed lip.
    const blend = Math.max(
      0,
      Math.min(1, (u - line[0].u) / 6, (boulevards[index].length - u) / 6),
    );
    return base + Math.max(0, depth + 0.46 - base) * blend;
  }
  return base;
}

export function canopyPosts(wall: { w: number; nx: number }) {
  const { w, nx } = wall;
  const n = Math.max(1, Math.ceil(w / 6));
  return Array.from({ length: n + 1 }, (_, k) => {
    const u = ((w - 0.68) * k) / n + 0.34;
    // Leave the opening beneath the existing access sign clear.
    return w > 38 && nx > 0.84 && Math.abs(u - 11.25) < 1.36
      ? 11.25 + (u < 11.25 ? -1.36 : 1.36)
      : u;
  });
}

// Match the actual supports from the two plot rings. All sampled faces
// point toward the road. Opposite winding on the south plot reverses
// its tangent, so select the normal facing positive world X.
export const shoes = ranges.map(([first, last], i) => {
  const ring = plan.plots[i].outline;
  const posts = [];
  for (let j = first; j <= last; j++) {
    const [x, z] = ring[j],
      [X, Z] = ring[j + 1];
    const w = Math.hypot(X - x, Z - z);
    if (i && w >= 30) continue;
    const dx = (X - x) / w,
      dz = (Z - z) / w;
    const depth = i ? 2 : 2.1,
      sign = Math.sign(dz);
    for (const u of canopyPosts({ w, nx: Math.abs(dz) })) {
      posts.push({
        x: x + dx * u + sign * dz * depth,
        z: z + dz * u - sign * dx * depth,
      });
    }
  }
  return posts;
});

export function shopClearance(index: number, u: number, q: number) {
  const front = fronts[index / 2];
  let d2 = 36;
  for (let k = 1; k < front.length; k++) {
    const a = front[k - 1],
      b = front[k];
    const du = b.u - a.u,
      dq = b.q - a.q;
    const t = Math.max(
      0,
      Math.min(1, ((u - a.u) * du + (q - a.q) * dq) / (du * du + dq * dq)),
    );
    d2 = Math.min(d2, (a.u + t * du - u) ** 2 + (a.q + t * dq - q) ** 2);
  }
  return Math.sqrt(d2);
}

// The two outer strips of each carriageway already carry a pavement
// attribute. Reuse its first channel in the range [12,18] for wall
// clearance and its last two for position relative to a column shoe.
// One reference for both triangles avoids interpolating across posts.
export function arcadePanel(
  b: Batch,
  index: number,
  u: number,
  U: number,
  l: number,
  L: number,
  r: number,
  R: number,
) {
  const end = b.xyz.length,
    axis = boulevards[index];
  const mid = at((u + U) / 2, (l + L + r + R) / 4, axis);
  let nearest = Infinity,
    shoe = shoes[index / 2][0];
  for (const candidate of shoes[index / 2]) {
    const d = (candidate.x - mid.x) ** 2 + (candidate.z - mid.z) ** 2;
    if (d < nearest) {
      nearest = d;
      shoe = candidate;
    }
  }
  const corner = (k: number, count: number, station: number, q: number) => {
    const start = end - 18 + 3 * k;
    b.pavement.add(
      start,
      start + 3 * count,
      12 + shopClearance(index, station, q),
      b.xyz[start] - shoe.x,
      b.xyz[start + 2] - shoe.z,
    );
  };
  corner(0, 1, u, l);
  corner(1, 1, U, L);
  corner(2, 2, U, R);
  corner(4, 1, u, r);
  corner(5, 1, u, l);
}

// gcStone uses a nearby origin to preserve sub-centimetre tile joints.
// The complete promenade uses the boulevard tangent rather than shearing
// every row of tiles at changes in the parking lane width.
const floorAxis = (i: number) => {
  const { x, z, yaw } = boulevards[i];
  const c = Math.cos(yaw).toFixed(8),
    s = Math.sin(yaw).toFixed(8);
  return `mat2(${c},-${s},${s},${c})*(gcStone-vec2(${(x - 45800).toFixed(2)},${(z - 10800).toFixed(2)}))`;
};
export const arcadeUV = `(gcPosition.z<12045.?${floorAxis(0)}:${floorAxis(2)})`;
