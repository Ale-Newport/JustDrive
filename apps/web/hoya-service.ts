import survey from "../../core/hoya-service.json";
import { at, frame } from "../../core/light-frame.ts";
import { driveHalfWidth, lowLip } from "../../core/home.ts";
import type { Network } from "../../core/network.ts";
import { member } from "./matias.ts";
import { streetLens } from "./street-lighting.ts";
import type { Batch, V } from "./world.ts";

// Increasing station goes uphill, opposite to the order in way 158895500.
export const serviceSite = {
  x: survey.origin[0],
  z: survey.origin[1],
  yaw: Math.atan2(survey.delta[1], survey.delta[0]),
};
export const serviceLength = Math.hypot(...survey.delta);
const sections = survey.edges.map(([u, a, b]) => [u, (a + b) * 0.5]);
export function serviceEdge(u: number) {
  const end = sections.findIndex(([t]) => t >= u);
  if (end < 0) return sections.at(-1)![1];
  if (!end) return sections[0][1];
  const [a, x] = sections[end - 1],
    [b, y] = sections[end];
  return x + ((y - x) * (u - a)) / (b - a);
}

const bands = survey.bands.map(([a, b]) => (a + b) * 0.5);
const concrete = 0x9e978e,
  kerb = 0xb5b0a6;
// Plan constraints from the two flights. Keep the vehicle path on its
// imported axis. The alternating bands, relief and railing are scenery.
export function serviceApron(
  b: Batch,
  props: Batch,
  net: Network,
  asphalt: number,
  detail: boolean,
) {
  const ground = (u: number, q: number, h: number): V => {
    const { x, z } = at(u, q, serviceSite);
    return [x, net.height(x, z) + h, z];
  };
  const path = (u: number, offset: number, h: number) =>
    ground(u, serviceEdge(u) + offset, h);
  const mouth: V[] = [];
  const cuts = new Set([
    0,
    0.34,
    0.68,
    1.5,
    serviceLength,
    ...sections.map(([u]) => u),
  ]);
  for (let u = 1; u < serviceLength; u++) cuts.add(u);
  for (const band of bands)
    for (const delta of [
      -0.6, -0.46, -0.32, -0.18, -0.04, 0.1, 0.24, 0.38, 0.52, 0.6,
    ])
      cuts.add(band + delta);
  const stops = [...cuts].sort((a, b) => a - b);
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      d = stops[i],
      mid = (a + d) * 0.5;
    const edge = (u: number) => serviceEdge(u);
    // The parking entrance and this segment share the same end points.
    // Fan the extra metre out only beyond the pavement at the corner.
    const inset = (u: number) => (edge(u) - 1.95) * Math.max(0, 1 - u / 2) ** 2;
    const lip = (u: number) => edge(u) - inset(u);
    const climb = (u: number) => Math.min(1, u / 2);
    const g = (u: number, v: number, h: number) =>
      ground(u, lip(u) + v, h * (0.19 + 0.81 * climb(u)));
    for (const [q, r] of [
      [-1.95, 0],
      [0, 1.3],
    ]) {
      b.quad(
        ground(a, q, 0),
        ground(d, q, 0),
        ground(d, r, 0),
        ground(a, r, 0),
        asphalt,
      );
    }
    b.quad(
      ground(a, 1.3, 0),
      ground(d, 1.3, 0),
      g(d, -0.26, 0),
      g(a, -0.26, 0),
      asphalt,
    );
    const rim = (q: number, r: number, h: number, H: number, c: number) => {
      const start = b.xyz.length;
      b.quad(g(a, q, h), g(d, q, h), g(d, r, H), g(a, r, H), c);
      b.pavement.kerb(start, b.xyz.length, a, d, q, r, true);
    };
    rim(-0.26, -0.038, 0, 0.002, 0x73706a);
    rim(-0.038, -0.038, 0.002, 0.112, 0x867f75);
    rim(-0.038, -0.012, 0.112, 0.14, kerb);
    rim(-0.012, 0.17, 0.14, 0.14, kerb);
    if (!a)
      mouth.push(g(0, -0.038, 0.112), g(0, -0.012, 0.14), g(0, 0.17, 0.14));
    const rel =
      mid -
      bands.reduce((l, r) => (Math.abs(l - mid) < Math.abs(r - mid) ? l : r));
    const strip = Math.abs(rel) < 0.6;
    for (const [left, right] of [
      [0.17, 0.54],
      [0.54, 2.1],
      [2.1, 3.54],
      [3.54, 4.87],
      [4.87, 5.51],
    ]) {
      const tile = (u: number, v: number) =>
        ground(
          u,
          edge(u) + v - (inset(u) * (5.51 - v)) / 5.34,
          (0.14 + 0.012 * (v - 0.17)) * climb(u) +
            (0.0266 + 0.0954 * Math.min(1, (v - 0.17) / 0.54)) * (1 - climb(u)),
        );
      if (!a) mouth.push(tile(0, right));
      const color = strip
        ? Math.floor((rel + 0.6) / 0.14) % 2
          ? 0x857669
          : 0xa09181
        : left === 0.17 || left === 4.87
          ? 0xbfb5a4
          : concrete;
      b.quad(
        tile(a, left),
        tile(d, left),
        tile(d, right),
        tile(a, right),
        color,
      );
      b.pavement.panel(b.xyz.length, -2, a, d, left, left, right, right);
    }
    // Return the edge to the ground over the drop towards the garden.
    props.quad(
      path(a, 5.51, -0.82),
      path(d, 5.51, -0.82),
      path(d, 5.51, 0.122 + 0.082 * Math.min(1, d / 2)),
      path(a, 5.51, 0.122 + 0.082 * Math.min(1, a / 2)),
      0x897d6d,
    );
  }
  // The main pavement turns between edges 20020 and 20021. The
  // service node is 35–56 cm behind its back edge. Stitch the actual
  // vertices, including the low corner at the vehicle crossing. A
  // vertical skirt alone would leave a hole right across the footway.
  const back = (edge: number, u: number, h: number): V => {
    const point = net.point(edge, u / net.len(edge));
    const { x, z } = at(0, -10.18, point);
    return [x, net.height(x, z) + h, z];
  };
  const last = frame(
    { x: mouth.at(-1)![0], z: mouth.at(-1)![2] },
    serviceSite,
  ).q;
  const corner = back(20021, 0, 0.122);
  const reach =
    (last - frame({ x: corner[0], z: corner[2] }, serviceSite).q) /
    Math.cos(net.point(20021, 0).yaw - serviceSite.yaw - Math.PI / 2);
  const street = [
    back(20020, driveHalfWidth, lowLip),
    back(20020, 3, 0.122),
    back(20020, net.len(20020), 0.122),
    corner,
    back(20021, 3, 0.122),
    back(20021, reach, 0.122),
  ];
  const across = (v: V) => frame({ x: v[0], z: v[2] }, serviceSite).q;
  let j = 0,
    k = 0;
  while (j + 1 < street.length || k + 1 < mouth.length) {
    const from = street[j],
      to = mouth[k];
    if (
      k + 1 === mouth.length ||
      (j + 1 < street.length && across(street[j + 1]) < across(mouth[k + 1]))
    )
      b.tri(from, to, street[++j], 0xaaa79f);
    else b.tri(from, to, mouth[++k], 0xaaa79f);
  }
  {
    const u = serviceLength,
      q = serviceEdge(u);
    const end = serviceEdge(u) + 5.51;
    for (const [l, r, left, right] of [
      [q - 0.038, q + 0.17, 0.14, 0.14],
      [q + 0.17, end, 0.14, 0.204],
    ]) {
      props.quad(
        ground(u, l, -0.5),
        ground(u, r, -0.5),
        ground(u, r, right),
        ground(u, l, left),
        0x938776,
      );
    }
  }
  // Posts follow the fall. Open steel balusters keep the garden visible.
  for (let i = 0; i < 20; i++) {
    const a = i * 2.24 + 0.32,
      d = a + 2.24;
    const p = (u: number, h: number) => path(u, 5.23, h);
    member(props, p(a, 0.112), p(a, 1.24), 0.078, 0.078, 0x505751);
    if (i === 19)
      member(props, p(d, 0.112), p(d, 1.24), 0.078, 0.078, 0x505751);
    for (const h of [0.347, 1.205])
      member(props, p(a, h), p(d, h), 0.075, 0.061, 0x565e57);
    if (detail)
      for (let k = 1; k < 14; k++) {
        const u = a + k * 0.16;
        member(props, p(u, 0.35), p(u, 1.2), 0.024, 0.024, 0x494e49);
      }
  }
}

// On the side of the stepped building use the actual wall plane and
// the local grade. The lower plinth and louvred service cabinet are
// illustrative. They have no door action or route node.
export function serviceWall(
  b: Batch,
  net: Network,
  p: (u: number, h: number, q?: number) => V,
  w: number,
  high: boolean,
  base: number,
) {
  const [x, , z] = p(w * 0.5, 0);
  const site = frame({ x, z }, serviceSite);
  if (site.u < 0 || site.u > 21 || site.q < -1.72 || site.q > -1.17 || w < 3.6)
    return;
  const foot = (u: number) => {
    const [x, , z] = p(u, 0);
    return net.height(x, z);
  };
  const face = (
    a: number,
    d: number,
    h: number,
    H: number,
    n: number,
    tint: number,
  ) => b.quad(p(a, h, n), p(d, h, n), p(d, H, n), p(a, H, n), tint);
  const count = Math.ceil(w / 0.78);
  for (let k = 0; k < count; k++) {
    const a = (k * w) / count,
      d = ((k + 1) * w) / count;
    const A = foot(a),
      D = foot(d),
      cap = Math.min(base + (high ? 0.53 : -2.51), Math.max(A, D) + 0.414);
    if (cap <= A || cap <= D) continue;
    face(
      a + 0.005,
      d - 0.005,
      Math.min(A, D) - 0.4,
      cap,
      0.03,
      k % 3 === 0 ? 0x81766b : 0x938477,
    );
    member(b, p(a, cap, 0.043), p(d, cap, 0.043), 0.088, 0.044, 0xc0ad98);
  }
  if (!high || site.u > 10) return;
  const left = w * 0.5 - 1.64,
    right = w * 0.5 + 1.64,
    h = Math.max(foot(left), foot(right)) + 0.056;
  const top = Math.min(base + 0.42, h + 2.42);
  if (top - h < 2) return;
  face(
    left,
    right,
    Math.min(foot(left), foot(right)) - 0.04,
    top,
    0.096,
    0x283336,
  );
  for (let i = 0; i < 4; i++) {
    const a = left + i * 0.82,
      end = a + 0.82;
    face(a + 0.027, end - 0.027, h, top - 0.041, 0.115, 0x596562);
    face(a + 0.058, end - 0.058, h + 0.27, top - 0.17, 0.121, 0x253034);
    for (let y = h + 0.32; y < top - 0.18; y += 0.095)
      b.quad(
        p(a + 0.058, y, 0.154),
        p(end - 0.058, y, 0.154),
        p(end - 0.058, y + 0.069, 0.122),
        p(a + 0.058, y + 0.069, 0.122),
        0x748179,
      );
    for (const y of [h + 0.25, top - 0.26])
      member(
        b,
        p(a + 0.031, y, 0.139),
        p(a + 0.031, y + 0.125, 0.139),
        0.027,
        0.046,
        0xa7aaa0,
      );
  }
  member(
    b,
    p(left - 0.11, top + 0.051, 0.129),
    p(right + 0.11, top + 0.051, 0.129),
    0.28,
    0.108,
    0xbfb5a4,
  );
  member(
    b,
    p(w * 0.5 - 0.42, top - 0.06, 0.206),
    p(w * 0.5 + 0.42, top - 0.06, 0.206),
    0.058,
    0.041,
    streetLens(0xf9ebcc),
  );
}
