import type { Parked } from "./parking.ts";
import type { Mark } from "./markings.ts";
import { coverage } from "./paint-area.ts";
import type { Network, Point } from "./network.ts";
import { support, type Patch } from "./surface.ts";

// The two crossing nodes on Calle de la Hoya del Enamorado south of
// the park. PNOA shows ten stripes at 1 m spacing in both locations.
// Keep the road centred on its OSM path. The north crossing in the
// image is 1.18 m east of it. Kerb sections are visual estimates.
export const hoyaCrossing = (node: number) => node === 27324 || node === 27325;
export const approachSpan = 3;
export const footway = 2.1;
export const halfStreet = 5.25;
export const parkingStrip = halfStreet - 3.12;
export const lowEnd = 2;
export const highEnd = 2.45;
// End the parking strip before the bend at either end of the block.
function apron(node: number, remaining: number) {
  return (
    parkingStrip *
    Math.max(0, Math.min(1, remaining / (node === 27324 ? 9 : 12)))
  );
}
export function parkingOffset(i: number, d: number, l: number, q: number) {
  if (Math.abs(q) <= 3.12) return q;
  const strip = i === 26555 ? apron(27324, d) : apron(27325, l - d);
  return (
    q -
    Math.sign(q) *
      Math.min(parkingStrip, Math.abs(q) - 3.12) *
      (1 - strip / parkingStrip)
  );
}
export const rampEdge = 0.22;
export function dropLevel(u: number, over: number) {
  if (over <= 0 || over > footway) return 0;
  const transition = Math.min(
    1,
    Math.max(0, (Math.abs(u) - lowEnd) / (highEnd - lowEnd)),
  );
  const flat =
    0.018 + 0.104 * Math.min(1, Math.max(0, (over - rampEdge) / 1.34));
  return flat + transition * ((over <= rampEdge ? 0.144 : 0.122) - flat);
}

// The clearest waiting lines are the two on the long straight. The
// opposing approaches use a similar stopping distance without extra paint.
export const landingSetback = (edge: number) => (edge === 26556 ? 4.75 : 4.25);

export function landingParking(net: Network): Parked[] {
  const { a, yaw } = net.segment(26556);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  // Occupied groups inferred from PNOA. Preserve access to drives, the
  // informal path at 90 m and the sightlines on both approaches.
  const row = (side: number, centres: number[]) =>
    centres.map((d, k) => {
      const q = side * (4.19 + Math.sin(d) * 0.029);
      return {
        x: a.x + c * d - s * q,
        z: a.z + s * d + c * q,
        yaw: yaw + (side < 0 ? Math.PI : 0) + 0.011 * Math.cos(3 * d),
        index: [3, 0, 2, 1, 5, 4, 0, 8, 2, 3, 8, 0, 1, 4][k],
      };
    });
  return [
    ...row(-1, [16, 27, 34, 43, 49, 66, 87, 94, 134, 152, 196]),
    ...row(
      1,
      [
        103, 110, 130, 136.5, 143, 149.5, 156, 162, 169, 175.5, 183, 190, 196.5,
        206,
      ],
    ),
  ];
}

// Keep the surveyed longitudinal positions. Fit the tree wells to the
// kerb strip where two people need to pass on the narrow pavement.
export const walkingTreeLimit = 0.445;
export function landingTree(net: Network, id: number, p: Point) {
  const south = id === 11073375193 || id === 11073375194;
  if (!south && (id < 11075690324 || id > 11075690365) && id !== 11252931624)
    return;
  const edge = south
    ? 26555
    : id === 11075690364 || id === 11075690365
      ? 26557
      : 26556;
  const { a, yaw } = net.segment(edge);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const q = (p.z - a.z) * c - (p.x - a.x) * s;
  const station = (p.x - a.x) * c + (p.z - a.z) * s;
  const lip =
    edge === 26556
      ? halfStreet
      : parkingOffset(edge, station, net.len(edge), halfStreet);
  const strip = edge === 26556 && station >= 13 && station <= 215;
  const offset =
    Math.sign(q) *
      (strip
        ? lip + 0.66
        : Math.min(lip + 1.51, Math.max(lip + 0.78, Math.abs(q)))) -
    q;
  return {
    x: p.x - offset * s,
    z: p.z + offset * c,
    yaw,
    limit: strip ? walkingTreeLimit : 0.59,
  };
}

function site(net: Network, node: number) {
  const into = node === 27324 ? 26555 : 26556;
  const a = net.segment(into).yaw,
    b = net.segment(into + 1).yaw;
  const yaw = (a + b) / 2,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const h = (b - a) / 2,
    cos = Math.cos(h),
    sin = Math.sin(h);
  const origin = net.node(node);
  const outerLength = net.len(node === 27324 ? 26555 : 26557);
  const remaining = (u: number, q: number) =>
    (node === 27324 ? u < 0 : u > 0)
      ? outerLength - Math.abs(u) * cos - q * sin
      : Infinity;
  const lip = (u: number, side: number) => {
    const delta = side * Math.abs(u) * sin;
    const full = (halfStreet + delta) / cos;
    const left = remaining(u, side * full);
    if (!Number.isFinite(left) || apron(node, left) === parkingStrip)
      return full;
    // Solve the intersection of this station with the taper, taking
    // account of the small skew between road and crossing axes.
    const slope = parkingStrip / (node === 27324 ? 9 : 12);
    return Math.max(
      (3.12 + delta) / cos,
      (3.12 + delta + slope * (outerLength - Math.abs(u) * cos)) /
        (cos + side * sin * slope),
    );
  };
  const above = (u: number, q: number) =>
    Math.abs(q * cos - Math.abs(u) * sin) - 3.12 - apron(node, remaining(u, q));
  const span = (2 * (halfStreet + 1.12)) / cos;
  // Paint bridges the slight change in bearing as a straight rectangle.
  // The ramp and footway still follow the two individual road edges.
  const bands: Mark[] = [];
  for (let q = -4.5; q <= 4.5; q++)
    bands.push({ a: [-2, q], b: [2, q], width: 0.52 });
  const inner = node === 27324 ? 1 : -1;
  const barAt = (q: number): [number, number] => {
    const d = landingSetback(-inner * 26556) - 0.2;
    return [inner * (d * cos - q * sin), q * cos + d * sin];
  };
  const bar: Mark = {
    a: barAt(-inner * 0.1),
    b: barAt(-inner * 3.03),
    width: 0.4,
  };
  const paint = coverage([...bands, bar]);
  function local(p: Point) {
    const dx = p.x - origin.x,
      dz = p.z - origin.z;
    return { u: c * dx + s * dz, q: c * dz - s * dx };
  }
  return {
    ...origin,
    yaw,
    span,
    lip,
    local,
    bands,
    bar,
    world(u: number, q: number) {
      return { x: origin.x + u * c - q * s, z: origin.z + u * s + q * c };
    },
    point(u: number, side: number, over: number) {
      // Ramp panels terminate at a constant station on the untapered
      // part of the arm. Project each parallel, including the outer row.
      const q = (side * (halfStreet + over) + Math.abs(u) * sin) / cos;
      return { x: origin.x + u * c - q * s, z: origin.z + u * s + q * c };
    },
    station(d: number, side: number, over: number) {
      return d * cos - side * (halfStreet + over) * sin;
    },
    level(p: Point) {
      const { u, q } = local(p);
      if (remaining(u, q) < 0) return;
      return dropLevel(u, above(u, q));
    },
    support(
      p: Point,
      heading: number,
      tread: number,
      steer: number,
      scale: number,
      patch: Patch,
    ) {
      const { u, q } = local(p);
      if (
        (Math.abs(u) < 2.3 && Math.abs(q) < 5.25) ||
        (u * inner > 3.4 && u * inner < 5.2 && Math.abs(q) < 3.8)
      ) {
        const share = paint(u, q, heading + steer - yaw, tread, 0, scale);
        if (share > 0) {
          if (share >= 0.5) patch.material = "paint";
          patch.paintShare = share;
          patch.height = 0.001 * share;
        }
      }
      const over = above(u, q);
      if (over < -0.35 || over > footway || remaining(u, q) <= 0) return;
      const side = Math.sign(q * cos - Math.abs(u) * sin);
      const edge = (x: number) => lip(x, side);
      const fade = Math.min(1, remaining(u, q));
      const rise = (x: number, y: number) =>
        dropLevel(x, above(x, y)) * Math.max(0, Math.min(1, remaining(x, y)));
      support(
        u,
        q,
        heading - yaw,
        patch,
        tread,
        steer,
        scale,
        edge,
        rise,
        fade,
        side,
      );
    },
  };
}
export type HoyaLanding = ReturnType<typeof site>;
const ramps = new WeakMap<Network, Map<number, HoyaLanding>>();
export function hoyaLanding(net: Network, node: number) {
  if (!hoyaCrossing(node)) return;
  let cache = ramps.get(net);
  if (!cache) ramps.set(net, (cache = new Map()));
  let s = cache.get(node);
  if (!s) cache.set(node, (s = site(net, node)));
  return s;
}
export function nearLanding(net: Network, p: Point) {
  if (p.z > 12150 || p.z < 11890 || p.x < 45433 || p.x > 45539) return;
  return hoyaLanding(net, p.z > 12023 ? 27324 : 27325);
}
