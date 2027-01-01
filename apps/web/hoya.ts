import * as T from "three";
import { at, frame, centralAxis } from "../../core/light-frame.ts";
import survey from "../../core/homes.json";
import {
  signalEntries,
  signalEnd,
  signalLevel,
  signalLow,
  signalHigh,
  lowLip,
  homeSite,
  eastLip,
  homeLength,
  driveHalfWidth,
} from "../../core/home.ts";
import { blindSlats } from "./facade.ts";
import { member } from "./matias.ts";
import { rng } from "../../core/network.ts";
import { streetLens } from "./street-lighting.ts";
import type { Batch, V } from "./world.ts";
import { buried } from "../../core/bumps.ts";
import type { Network, Point } from "../../core/network.ts";
type Frame = (u: number, v: number, h: number) => V;

// The final service link goes to the street centre in the route graph.
// Stop the drawn road at the actual kerb, leaving the full stop bar and
// wet reflections to the street. Interpolate the final 3 m panel edge.
export function parkApron(
  b: Batch,
  net: Network,
  f: Frame,
  half: number,
  color: number,
  signal = false,
) {
  const before = 3 * Math.floor(homeLength / 3);
  const lip =
    5.33 + ((eastLip(before) - 5.33) * driveHalfWidth) / (homeLength - before);
  const pt = (u: number, q: number): V => {
    // The eastern link at the signal has a bend at the centre of its
    // opening. Keep both mouth corners exactly on the relative segments.
    const delta = u - homeLength,
      station = signalEntries[1];
    const enter = at(station, centralAxis(station));
    const probe = delta < 0 ? 0 : signalEnd;
    const bearing = Math.atan(
      (centralAxis(probe) - centralAxis(station)) / (probe - station),
    );
    const { x, z } = signal
      ? at(delta, q, { ...enter, yaw: enter.yaw + bearing })
      : at(u, q, homeSite);
    return [x, net.height(x, z), z];
  };
  const n = pt(homeLength - driveHalfWidth, signal ? -5.33 : -lip),
    s = pt(homeLength + driveHalfWidth, -5.33);
  const middle = pt(homeLength, -5.33);
  const a = f(0, half, 0),
    d = f(0, -half, 0);
  b.quad(a, n, middle, f(0, 0, 0), color);
  b.quad(f(0, 0, 0), middle, s, d, color);
  // Fill the small wedges against the pavement at the two cut ends.
  for (const [road, corner, sign] of [
    [a, n, -1],
    [d, s, 1],
  ] as const) {
    const outside = pt(homeLength + sign * driveHalfWidth, -10.18);
    b.tri(road, corner, outside, color);
    const lift = (p: V, h: number): V => [p[0], p[1] + h, p[2]];
    b.quad(
      corner,
      outside,
      lift(outside, lowLip),
      lift(corner, lowLip),
      0x897d6d,
    );
  }
}

// Tactile tiles and guidance ribs belong to the sloping walk itself.
// Cut at every break in the profile, even on the short segment at the node.
export function signalWalk(
  b: Batch,
  f: Frame,
  from: number,
  to: number,
  q: number,
  base: number,
) {
  const side = Math.sign(q);
  const cuts = [
    from,
    ...[
      signalLow - 1,
      signalLow,
      -0.6,
      0.75,
      1.55,
      2.9,
      signalHigh,
      signalHigh + 1,
    ]
      .map((x) => x - base)
      .filter((x) => x > from + 1e-5 && x < to - 1e-5),
    to,
  ];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      z = cuts[i],
      u = base + a,
      v = base + z;
    const p = (s: number, d: number, h: number) =>
      f(s, q + side * d, signalLevel(base + s, d, h));
    const strip = (
      d: number,
      D: number,
      h: number,
      H: number,
      c: number,
      id?: -2 | -3 | -8,
    ) => {
      const start = b.xyz.length;
      b.quad(p(a, d, h), p(z, d, h), p(z, D, H), p(a, D, H), c);
      if (!id) b.pavement.kerb(start, b.xyz.length, u, v, d, D, true);
      if (id && b.xyz.length === start + 18)
        b.pavement.panel(b.xyz.length, id, u, v, d, d, D, D);
    };
    const face = b.xyz.length;
    b.quad(f(a, q, 0), p(a, 0, 0.101), p(z, 0, 0.101), f(z, q, 0), 0xb2aba1);
    b.pavement.kerb(face, b.xyz.length, u, v, -0.101, 0);
    strip(0, 0.032, 0.101, 0.139, 0xbeb9ad);
    strip(0.032, 0.18, 0.139, 0.144, 0xded7c7);
    strip(0.18, 0.29, 0.144, 0.126, 0xbfb8ab);
    const warning = u >= -0.601 && v <= 2.901;
    strip(
      0.29,
      1.09,
      0.126,
      0.125,
      warning ? 0xc5855a : 0xaaa79f,
      warning ? -3 : -2,
    );
    const ribbed = u >= 0.749 && v <= 1.551;
    strip(
      1.09,
      4.09,
      0.125,
      0.123,
      ribbed ? 0xb37f58 : 0xaaa79f,
      ribbed ? -8 : -2,
    );
    strip(4.09, 4.85, 0.123, 0.122, 0xaaa79f, -2);
    b.quad(
      f(a, q + side * 4.85, -0.72),
      f(z, q + side * 4.85, -0.72),
      p(z, 4.85, 0.122),
      p(a, 4.85, 0.122),
      0x897d6d,
    );
  }
}

// Modelled finishes on the walks between the two OSM service roads.
// The centre lines are imported. Apron widths, falls and stonework are estimates.
// The three apartment blocks have recesses between the projecting bays.
// Sample the real wall segments on the pavement vertices, not a common
// distance from the road centre. Keep metres relative to the local block.
const edges = survey.homes.flatMap(({ ring }) => {
  const points: Point[] = [];
  for (let i = 1; i < ring.length; i += 2)
    points.push({ x: ring[i] / 10, z: ring[i + 1] / 10 });
  return points
    .map((a, i) => {
      const b = points[(i + 1) % points.length],
        dx = b.x - a.x,
        dz = b.z - a.z;
      return { a, dx, dz, span: dx * dx + dz * dz };
    })
    .filter(({ a, span }) => span > 0 && frame(a, homeSite).q > -15);
});

// The glass and lintel sit in the middle of the long wall segments.
// Reuse those stations for the warm light on the walk after sunset.
export const entranceStations = edges
  .filter(({ span }) => span > 9 * 9)
  .map(
    ({ a, dx, dz }) => frame({ x: a.x + dx / 2, z: a.z + dz / 2 }, homeSite).u,
  );

export function wallGap(x: number, z: number) {
  let nearest = 16;
  for (const { a, dx, dz, span } of edges) {
    const u = x - a.x,
      v = z - a.z;
    const t = Math.max(0, Math.min(1, (u * dx + v * dz) / span));
    nearest = Math.min(nearest, (u - t * dx) ** 2 + (v - t * dz) ** 2);
  }
  return Math.sqrt(nearest);
}

// Preserve the two actual faces of the slabs under the residential walks.
// The height grid alone doesn't reproduce the diagonal on a changing slope.
// There are at most two strips per side of each three-metre panel. Updating
// a streamed sector replaces its entries, independently of load order.
export class HoyaSlabs {
  private panels = new Map<number, [V, V, V, V][]>();
  add(from: number, west: boolean, a: V, b: V, c: V, d: V) {
    if (from < 12 || from > 186) return;
    const k = Math.floor(from / 3) * 2 + Number(west);
    const l = Math.abs(frame({ x: a[0], z: a[2] }, homeSite).q);
    const h = Math.abs(frame({ x: b[0], z: b[2] }, homeSite).q);
    if (h < 7.8 || l > 8.7) return;
    let list = this.panels.get(k);
    if (!list) this.panels.set(k, (list = []));
    const i = list.findIndex(([p]) => p[0] === a[0] && p[2] === a[2]);
    list[i < 0 ? list.length : i] = [a, b, c, d];
  }
  level(p: Point) {
    const { u, q } = frame(p, homeSite);
    const list = this.panels.get(Math.floor(u / 3) * 2 + Number(q > 0));
    if (!list) return;
    for (const [a, b, c, d] of list) {
      // Only straight, constant-width slabs away from both ramps.
      const x = p.x - a[0],
        z = p.z - a[2],
        dx = b[0] - a[0],
        dz = b[2] - a[2],
        ux = d[0] - a[0],
        uz = d[2] - a[2];
      const across = (x * dx + z * dz) / (dx * dx + dz * dz),
        along = (x * ux + z * uz) / (ux * ux + uz * uz);
      if (across < -0.001 || across > 1.001 || along < -0.001 || along > 1.001)
        continue;
      return across >= along
        ? (1 - across) * a[1] + (across - along) * b[1] + along * c[1]
        : (1 - along) * a[1] + (along - across) * d[1] + across * c[1];
    }
  }
}

export function sidewalk(
  b: Batch,
  frame: Frame,
  from: number,
  to: number,
  q: number,
  lowStart: boolean,
  lowEnd: boolean,
  depth = 4.85,
  flush = false,
  slabs?: HoyaSlabs,
) {
  // Mirror the same construction details along the park frontage.
  const west = q > 0;
  const f: Frame = west ? (u, v, h) => frame(u, -v, h) : frame;
  q = -Math.abs(q);
  const edge = (u: number, h: number) =>
    (lowStart && u === from) || (lowEnd && u === to) ? lowLip : h;
  const strip = (
    left: number,
    right: number,
    h: number,
    H: number,
    c: number,
  ) => {
    const start = b.xyz.length;
    const a = f(from, left, edge(from, h)),
      outer = f(from, right, edge(from, H)),
      far = f(to, right, edge(to, H)),
      end = f(to, left, edge(to, h));
    b.quad(a, outer, far, end, c);
    if (slabs && q - left >= 1.08) slabs.add(from, west, a, outer, far, end);
    if (left === q && right === q)
      b.pavement.kerb(start, b.xyz.length, from, to, h - 0.101, H - 0.101);
    else if (right <= q && right >= q - 0.29)
      b.pavement.kerb(start, b.xyz.length, from, to, q - left, q - right);
  };
  strip(q, q - 0.032, 0.101, 0.139, 0xbeb9ad);
  strip(q - 0.032, q - 0.18, 0.139, 0.144, 0xded7c7);
  strip(q - 0.18, q - 0.29, 0.144, 0.137, 0xbfb8ab);
  // Return the kerb down to the tiled deck. A missing 11 mm strip was
  // visible through the joint at bumper height. Both heights converge
  // to the same edge at a lowered crossing.
  if (!lowStart || !lowEnd) strip(q - 0.29, q - 0.29, 0.137, 0.126, 0x897f73);
  const mid = f(0.5 * (from + to), q - depth, 0);
  const housing =
    !west && Math.abs(mid[0] - 45820) < 55 && mid[2] > 11312 && mid[2] < 11458;
  const tiles = (a: number, c: number) => {
    const start = b.xyz.length;
    const high = (d: number) => 0.126 - (0.004 * (d - 0.29)) / (depth - 0.29);
    strip(q - a, q - c, high(a), high(c), 0xaaa79f);
    if (!housing || b.xyz.length - start !== 18) return;
    for (let i = start; i < start + 18; i += 3) {
      // Type 11 stores wall clearance and kerb offset in metres.
      const k = (i - start) / 3;
      b.pavement.add(
        i,
        i + 3,
        11,
        wallGap(b.xyz[i], b.xyz[i + 2]),
        k === 0 || k >= 4 ? a : c,
      );
    }
  };
  if (flush && lowStart && lowEnd) {
    const start = b.xyz.length;
    b.quad(
      f(from, q - 0.29, lowLip),
      f(to, q - 0.29, lowLip),
      f(to, q - 1.09, lowLip),
      f(from, q - 1.09, lowLip),
      0xb58464,
    );
    if (b.xyz.length === start + 18)
      b.pavement.panel(b.xyz.length, -3, from, to, 0.29, 0.29, 1.09, 1.09);
  } else tiles(0.29, 1.09);
  if (housing && depth > 3.5) {
    // Retain a continuous section at the edge of the tactile paving,
    // with shorter spans around the steps and projecting walls.
    let a = 1.09;
    for (const c of [
      2.4,
      3.3,
      depth - 1.05,
      depth - 0.5,
      depth - 0.18,
      depth,
    ]) {
      if (c > a) {
        tiles(a, c);
        a = c;
      }
    }
  } else tiles(1.09, depth);
  if (!flush) {
    strip(q, q + 0.048, 0.014, 0.011, 0x44423f);
    strip(q + 0.048, q + 0.23, 0.011, 0.003, 0x797976);
  }
  if (!lowStart && !lowEnd) strip(q, q, 0, 0.043, 0x716d62);
  if (flush && (lowStart || lowEnd)) {
    // Even the lowest lip has a vertical face. Leave its foot at road level.
    const start = b.xyz.length;
    b.quad(
      f(from, q, 0),
      f(from, q, edge(from, 0.101)),
      f(to, q, edge(to, 0.101)),
      f(to, q, 0),
      0xb2aba1,
    );
    b.pavement.kerb(start, b.xyz.length, from, to, -0.101, 0);
  } else strip(q, q, !lowStart && !lowEnd ? 0.043 : 0, 0.101, 0xb2aba1);
  b.quad(
    f(from, q - depth, -0.72),
    f(to, q - depth, -0.72),
    f(to, q - depth, edge(to, 0.122)),
    f(from, q - depth, edge(from, 0.122)),
    0x897d6d,
  );
  if (lowStart || lowEnd) return;
  if (!flush && from % 24 === 12 && to - from > 0.81) {
    const grate = (a: number, end: number, h: number, c: number) =>
      b.quad(
        f(a, q + 0.05, h),
        f(a, q + 0.39, h),
        f(end, q + 0.39, h),
        f(end, q + 0.05, h),
        c,
      );
    grate(from - 0.03, from + 0.67, 0.016, 0x595753);
    grate(from, from + 0.64, 0.021, 0x202327);
    for (let i = 0; i < 8; i++)
      grate(from + 0.08 * i, from + 0.08 * i + 0.036, 0.025, 0x616362);
  }
}

// A frame aligned with the planting strip. Preserve the mapped trunk origins.
export function treeWell(
  b: Batch,
  net: Network,
  x: number,
  z: number,
  west: boolean,
  cos = 0.98157,
  sin = 0.1906,
  limit = Infinity,
  ramp?: (d: number) => number,
) {
  const { u, q } = frame({ x, z }, homeSite);
  const half = Number.isFinite(limit)
    ? Math.max(0.22, Math.min(0.49, limit - 0.095))
    : west
      ? 0.61
      : u >= 0 && u <= homeLength && q < 0
        ? Math.max(0.22, Math.min(0.49, -q - eastLip(u) - 0.095))
        : 0.49;
  const pt = (u: number, v: number, h: number): V => {
    const a = x + cos * u - sin * v,
      d = z + sin * u + cos * v;
    return [a, net.height(a, d) + h + (ramp?.(u) ?? 0), d];
  };
  const rect = (
    l: number,
    r: number,
    a: number,
    d: number,
    h: number,
    color: number,
  ) => b.quad(pt(l, a, h), pt(r, a, h), pt(r, d, h), pt(l, d, h), color);
  rect(-half - 0.055, half + 0.055, -0.76, 0.76, 0.147, 0x847968);
  rect(-half, half, -0.705, 0.705, 0.151, 0x3e382e);
  // Four bearing edges close the outer frame. A pair of longitudinal
  // rails picks up the free ends of the slats around the trunk. Follow
  // the same ramp function as the existing grate, including its fixings.
  for (const s of [-1, 1]) {
    const x = s * (half - 0.032);
    rect(-half, half, 0.697 * s, 0.726 * s, 0.164, 0x646560);
    rect(x - 0.008, x + 0.008, -0.694, 0.694, 0.165, 0x757671);
    const rim = s * 0.52 * half;
    rect(rim - 0.014, rim + 0.014, -0.362, 0.362, 0.166, 0x636661);
    rect(-0.52 * half, 0.52 * half, 0.344 * s, 0.367 * s, 0.166, 0x636661);
    for (const end of [-0.61, 0.61]) {
      const head = (a: number, w: number, h: number) =>
        pt(x + w * Math.cos(a), end + w * Math.sin(a), h);
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * k) / 3,
          d = a + Math.PI / 3;
        b.tri(
          pt(x, end, 0.17),
          head(a, 0.023, 0.17),
          head(d, 0.023, 0.17),
          0x8e8d80,
        );
      }
    }
  }

  for (const sign of [-1, 1]) {
    rect(half * sign, (half - 0.065) * sign, -0.7, 0.7, 0.159, 0x565654);
    for (let j = 0; j < 7; j++) {
      const u = (0.65 - j * 0.095) * sign;
      const slot = j > 3 ? 0.52 * half : 0;
      for (const side of [-1, 1])
        rect(
          slot * side,
          (half - 0.05) * side,
          u,
          u + 0.044 * sign,
          0.164,
          0x555750,
        );
    }
  }
  // Fold a scattering of leaves around the slats. Follow the actual
  // crossfall even on a lowered pavement. No separate materials.
  const random = rng(Math.round(31 * x + 113 * z));
  const count = 3 + Math.floor(random() * 9);
  for (let i = 0; i < count; i++) {
    const u = (random() - 0.5) * (2 * half - 0.19);
    const v = (0.415 + 0.185 * random()) * (random() < 0.5 ? -1 : 1);
    const angle = random() * Math.PI * 2;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const scale = 0.035 + random() * 0.041;
    const leaf = (a: number, d: number, h: number) =>
      pt(u + scale * (a * c - d * s), v + scale * (a * s + d * c), h);
    const root = leaf(-1, 0, 0.168),
      tip = leaf(1, 0, 0.17);
    const ridge = leaf(-0.16, 0, 0.167);
    const colour = Math.floor(random() * 4);
    for (const dir of [-1, 1]) {
      const wing = leaf(-0.14, dir * 0.423, 0.169);
      const tint = (
        dir > 0
          ? [0x906f38, 0xc3a052, 0x806534, 0x807b3c]
          : [0xad8748, 0xd7b569, 0x977448, 0x969245]
      )[colour];
      b.tri(root, ridge, wing, tint);
      b.tri(ridge, tip, wing, tint);
    }
  }
}

function block(raw: number[]) {
  if (raw.length !== 73 || raw[0] !== 124) return;
  return survey.homes.find(
    ({ ring }) =>
      ring.length === raw.length && ring.every((v, i) => raw[i] === v),
  );
}
export function hoyaBlock(raw: number[]) {
  return !!block(raw);
}

export const setback = 3.15;
export function roofDetails(b: Batch, raw: number[], top: number, near = true) {
  const data = block(raw);
  if (!data) return;
  const ring = (pairs: number[][]) =>
    pairs.map(([u, e]) => {
      const { x, z } = at(u, -e, homeSite);
      return new T.Vector2(x, z);
    });
  const shell = Array.from(
    { length: (raw.length - 1) / 2 },
    (_, i) => new T.Vector2(raw[1 + i * 2] / 10, raw[2 + i * 2] / 10),
  );
  const court = ring(data.well),
    roof = ring(data.roof),
    terrace = ring(data.terrace);
  const third = top - setback,
    first = third - 2 * setback;
  const vertex = (p: T.Vector2, y: number): V => [p.x, y, p.y];
  function deck(
    loop: T.Vector2[],
    h: number,
    color: number,
    hole: T.Vector2[] = [],
  ) {
    const points = loop.concat(hole).map((p) => vertex(p, h));
    for (const [a, d, c] of T.ShapeUtils.triangulateShape(
      loop.slice(),
      hole.length ? [hole.slice()] : [],
    ))
      b.tri(points[a], points[d], points[c], color);
  }
  // The mapped perimeter includes projecting bays. Keep their ledges, with
  // a clear opening down to the one-storey section of the courtyard.
  deck(shell, third, 0xd1b099, court);
  deck(court, first, 0x776a57);
  deck(terrace, third + 0.021, 0xb27055);
  deck(roof, top, 0xa66656);
  function wall(loop: T.Vector2[], low: number, high: number, inside: boolean) {
    const sign = (T.ShapeUtils.isClockWise(loop) ? -1 : 1) * (inside ? -1 : 1);
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i],
        d = loop[(i + 1) % loop.length],
        len = a.distanceTo(d);
      if (len < 0.001) continue;
      const c = (d.x - a.x) / len,
        s = (d.y - a.y) / len;
      const p = (u: number, h: number, v = 0): V => [
        a.x + c * u + s * v * sign,
        h,
        a.y + s * u - c * v * sign,
      ];
      const panel = (
        l: number,
        r: number,
        y: number,
        Y: number,
        v: number,
        col: number,
      ) =>
        b.wallQuad(p(l, y, v), p(r, y, v), p(r, Y, v), p(l, Y, v), col, sign);
      panel(0, len, low, high, 0, inside ? 0xb5a490 : 0xe9d2b4);
      if (near && !inside) {
        panel(0, len, high - 0.16, high + 0.34, 0.016, 0xf5e2c6);
        panel(0, len, high, high + 0.34, -0.14, 0xb88f76);
        member(
          b,
          p(0, high + 0.34, -0.06),
          p(len, high + 0.34, -0.06),
          0.225,
          0.056,
          0xffeccd,
        );
      }
      const n = Math.floor(len / (inside ? 2.45 : 2.85));
      for (let j = 0; j < n; j++) {
        const x = (len * (j + 0.5)) / n;
        for (let y = low + 0.54; y < high - 1.6; y += setback) {
          if (near)
            panel(x - 0.813, x + 0.813, y - 0.08, y + 1.79, 0.019, 0x827665);
          const start = b.xyz.length;
          panel(x - 0.74, x + 0.74, y, y + 1.7, 0.054, 0x344950);
          const key = (raw[1] + i * 307 + raw[2] * 19) & 1023;
          if (b.xyz.length - start === 18)
            b.glazing.pane(start, c, s, inside ? undefined : key, j, 3);
          // Keep the recessed top floor and the courtyard occupied
          // when the cornice, side frames and sill drop out.
          const slats = inside ? 0 : blindSlats(key, j, 3);
          const drop = inside
            ? ((i + j * 7 + raw[1]) % 6) * 0.131 + 0.092
            : 0.156 + slats * 0.097;
          const tint = !inside && key % 3 === 1 ? 0xb9c2ba : 0xdfd5bd;
          if (!near) {
            panel(x - 0.029, x + 0.029, y, y + 1.7, 0.083, 0xf3e7d4);
            panel(x - 0.754, x + 0.754, y + 1.7 - drop, y + 1.75, 0.096, tint);
            continue;
          }
          for (const k of [-0.736, 0, 0.736])
            panel(x + k - 0.029, x + k + 0.029, y, y + 1.74, 0.083, 0xf3e7d4);
          member(
            b,
            p(x - 0.84, y, 0.078),
            p(x + 0.84, y, 0.078),
            0.236,
            0.09,
            0xeedbc0,
          );
          // Keep the blind at the same height as the compact pane. The
          // casing projects beyond the guides and shades the first slat.
          const rail = y + 1.7 - drop;
          panel(
            x - 0.754,
            x + 0.754,
            rail + slats * 0.097,
            y + 1.75,
            inside ? 0.096 : 0.159,
            tint,
          );
          if (!inside) {
            for (const edge of [-0.732, 0.732])
              panel(
                x + edge - 0.022,
                x + edge + 0.022,
                y + 0.045,
                y + 1.738,
                0.135,
                0xaeaa9d,
              );
            b.quad(
              p(x - 0.754, y + 1.544, 0.159),
              p(x + 0.754, y + 1.544, 0.159),
              p(x + 0.754, y + 1.544, 0.082),
              p(x - 0.754, y + 1.544, 0.082),
              0x6a6255,
            );
            for (let k = 0; k < slats; k++) {
              const h = rail + k * 0.097;
              b.wallQuad(
                p(x - 0.71, h, 0.126),
                p(x + 0.71, h, 0.126),
                p(x + 0.71, h + 0.097, 0.103),
                p(x - 0.71, h + 0.097, 0.103),
                tint,
                sign,
              );
            }
          }
          panel(
            x - 0.754,
            x + 0.754,
            y + 1.66 - drop,
            y + 1.7 - drop,
            0.107,
            0x8e8576,
          );
        }
      }
    }
  }
  wall(court, first, third, true);
  wall(roof, third, top, false);
  if (!near) return;
  // Railing along the edge of the setback. The other edges abut walls.
  for (let i = 0; i < terrace.length; i++) {
    const a = terrace[i],
      d = terrace[(i + 1) % terrace.length];
    if (
      Math.max(
        frame({ x: a.x, z: a.y }, homeSite).q,
        frame({ x: d.x, z: d.y }, homeSite).q,
      ) > -34.7
    )
      continue;
    for (const h of [0.31, 0.63, 1.05])
      member(
        b,
        vertex(a, third + h),
        vertex(d, third + h),
        0.049,
        0.049,
        0x5e5950,
      );
    const n = Math.ceil(a.distanceTo(d) / 1.07);
    for (let j = 0; j <= n; j++) {
      const x = a.clone().lerp(d, j / n);
      member(
        b,
        vertex(x, third),
        vertex(x, third + 1.07),
        0.055,
        0.055,
        0x5e5950,
      );
    }
  }
  for (const [u, e] of data.caps) {
    const p = (x: number, h: number): V => {
      const r = at(u + x, -e, homeSite);
      return [r.x, top + h, r.z];
    };
    member(b, p(-0.31, 0.063), p(0.31, 0.063), 0.62, 0.126, 0x845d4d);
    member(b, p(-0.218, 0.42), p(0.218, 0.42), 0.445, 0.59, 0xe2cbae);
    member(b, p(-0.191, 0.758), p(0.191, 0.758), 0.382, 0.126, 0x514b44);
    member(b, p(-0.285, 0.857), p(0.285, 0.857), 0.57, 0.087, 0xfff1d5);
  }
}

// A removable privacy screen fastened to the inside of a railing. The
// same bays and colours are visible in both levels of detail.
export function balconyScreen(
  b: Batch,
  f: Frame,
  x: number,
  y: number,
  side: number,
  seed: number,
  bay: number,
  floor: number,
  detail: boolean,
) {
  const key = Math.imul(seed + (bay + floor * 32) * 1024, 0x9e3779b1) >>> 0;
  // Leave the planters and most railings open.
  if (key >>> 28 < 5 || key >>> 28 > 9) return;
  const shade = (key >>> 18) & 3;
  const tint = [0xa97b52, 0xd1b391, 0x5e8080, 0x798479][shade];
  const seam = [0x69412a, 0x917456, 0x354e53, 0x4c584a][shade];
  const drop = 0.61 + 0.065 * ((key >>> 21) & 3);
  const point = (u: number, h: number, d: number) => f(x + u, y + h, side * d);
  const panel = (
    a: number,
    c: number,
    bottom: number,
    top: number,
    d: number,
    col: number,
  ) =>
    b.quad(
      point(a, bottom, d),
      point(c, bottom, d),
      point(c, top, d),
      point(a, top, d),
      col,
    );
  const left = -0.949,
    right = 0.911;
  panel(left, right, 0.15, drop, 0.642, tint);
  if (!detail) return;
  // Two stitched hems, a narrow return at each end and steel clips.
  for (const h of [0.15, drop - 0.022])
    panel(left, right, h, h + 0.022, 0.651, seam);
  for (const u of [left, right]) {
    const s = Math.sign(u);
    b.quad(
      point(u, 0.15, 0.642),
      point(u, 0.15, 0.276),
      point(u, drop, 0.276),
      point(u, drop, 0.642),
      tint,
    );
    b.quad(
      point(u, drop, 0.276),
      point(u, drop, 0.642),
      point(u + s * 0.012, drop - 0.02, 0.642),
      point(u + s * 0.012, drop - 0.02, 0.276),
      seam,
    );
  }
  for (let i = 0; i < 7; i += 2) {
    const u = left + i * 0.31;
    for (const h of [0.172, drop - 0.024]) {
      panel(u - 0.023, u + 0.023, h - 0.009, h + 0.009, 0.701, 0xbeafa0);
      for (const s of [-1, 1]) {
        const v = u + s * 0.023;
        b.quad(
          point(v, h - 0.009, 0.634),
          point(v, h - 0.009, 0.701),
          point(v, h + 0.009, 0.701),
          point(v, h + 0.009, 0.634),
          0x766c62,
        );
      }
    }
  }
  // Reed panels have narrower, uneven seams than canvas.
  const n = shade < 2 ? 25 : 6;
  for (let i = 1; i < n; i++) {
    const u = left + ((right - left) * i) / n;
    panel(u - 0.006, u + 0.006, 0.173, drop - 0.023, 0.648, seam);
  }
}

// Illustrative sun protection, with the same outline on both levels of
// detail. Keep the arms off the rail and the roller above the lintel.
export function balconyShade(
  b: Batch,
  f: Frame,
  x: number,
  y: number,
  side: number,
  seed: number,
  bay: number,
  row: number,
  detail: boolean,
) {
  if (row >= 2) return;
  let key = Math.imul(seed + 1024 * (bay + row * 32), 0x9e3779b1);
  key = Math.imul(key ^ (key >>> 16), 0xc2b2ae35) >>> 0;
  if (key >>> 28 >= 5) return;
  const palette = [
    [0x657567, 0x758676, 0x48594e],
    [0xb99669, 0xc9a978, 0x8e6e4f],
    [0x697f88, 0x7d9299, 0x53656e],
  ];
  const [canvas, sun, hem] = palette[seed % 3];
  const p = (u: number, h: number, d: number) => f(x + u, y + h, side * d);
  const reach = 0.56 + (0.38 * ((key >>> 20) & 255)) / 255;
  const edge = 1.94 - 0.49 * reach;
  // Shallow sag between the roller and the weighted front rail.
  const cloth = (u: number, t: number) =>
    p(
      u,
      1.94 - 0.49 * reach * t - 0.026 * 4 * t * (1 - t),
      0.106 + (reach - 0.106) * t,
    );
  const valance = (u: number) => p(u, edge - 0.126, reach - 0.014);
  const strips = detail ? 9 : 1;
  for (let i = 0; i < strips; i++) {
    const a = 1.88 * (i / strips - 0.5),
      z = 1.88 * ((i + 1) / strips - 0.5);
    const tint = i % 2 ? sun : canvas;
    const cut = detail ? 0.5 : 1;
    b.quad(cloth(a, 0), cloth(z, 0), cloth(z, cut), cloth(a, cut), tint);
    if (detail)
      b.quad(cloth(a, 0.5), cloth(z, 0.5), cloth(z, 1), cloth(a, 1), tint);
    b.quad(
      cloth(a, 1),
      cloth(z, 1),
      valance(z),
      valance(a),
      i % 2 ? canvas : hem,
    );
  }
  if (!detail) return;
  member(
    b,
    p(-0.985, 1.957, 0.082),
    p(0.985, 1.957, 0.082),
    0.165,
    0.112,
    0xd4cdba,
  );
  member(
    b,
    p(-0.96, edge - 0.015, reach - 0.022),
    p(0.96, edge - 0.015, reach - 0.022),
    0.041,
    0.033,
    0x5d5a50,
  );
  for (const s of [-0.88, 0.88]) {
    b.beam(
      p(s, 1.124, 0.043),
      p(s, edge - 0.019, reach - 0.026),
      0.019,
      0x766f61,
    );
    member(b, p(s, 1.061, 0), p(s, 1.19, 0), 0.081, 0.109, 0x928775);
  }
}

// Recessed aluminium guides and shutter casing. All dimensions are local
// to the existing opening, leaving the glass, rail and awning clear.
export function shutterFrame(
  b: Batch,
  f: Frame,
  x: number,
  y: number,
  side: number,
  reveal: number,
  drop: number,
) {
  const p = (u: number, h: number, n: number) =>
    f(x + u, y + h, side * (n - reveal));
  const face = (
    l: number,
    r: number,
    a: number,
    d: number,
    z: number,
    c: number,
  ) => b.quad(p(l, a, z), p(r, a, z), p(r, d, z), p(l, d, z), c);
  for (const sign of [-1, 1]) {
    const edge = 0.65 * sign,
      back = 0.714 * sign;
    face(edge, back, 0, 1.565, 0.172, 0xa99e8e);
    face(edge, edge + sign * 0.015, 0, 1.563, 0.18, 0xe9dfc9);
    b.quad(
      p(edge, 0, 0.088),
      p(edge, 1.565, 0.088),
      p(edge, 1.565, 0.172),
      p(edge, 0, 0.172),
      0x554f48,
    );
    b.quad(
      p(back, 0, 0.045),
      p(back, 1.565, 0.045),
      p(back, 1.565, 0.172),
      p(back, 0, 0.172),
      0x7d776d,
    );
    // Drainage slots in the lower rail.
    face(0.495 * sign, 0.56 * sign, 0.024, 0.036, 0.16, 0x35312f);
  }
  face(-0.65, 0.65, 0.002, 0.058, 0.15, 0xcac1ae);
  face(-0.715, 0.715, 1.557, 1.656, 0.19, 0xd3cabb);
  b.quad(
    p(-0.715, 1.557, 0.19),
    p(0.715, 1.557, 0.19),
    p(0.715, 1.557, 0.124),
    p(-0.715, 1.557, 0.124),
    0x665d54,
  );
  face(-0.715, 0.715, 1.642, 1.66, 0.196, 0xf2e5ce);
  if (drop) {
    const sill = 1.57 - 0.097 * drop;
    face(-0.64, 0.64, sill - 0.022, sill + 0.012, 0.154, 0x81796e);
    for (const sign of [-1, 1])
      face(
        0.51 * sign,
        0.56 * sign,
        sill - 0.032,
        sill + 0.015,
        0.161,
        0x4b4744,
      );
  }
}

// Suspended troughs on a subset of the open grilles. A single key is
// used in the close and compact batches. Never share a railing with a
// privacy screen or place a second trough over a floor planter.
export function railGarden(
  b: Batch,
  f: Frame,
  x: number,
  y: number,
  side: number,
  seed: number,
  bay: number,
  floor: number,
  detail: boolean,
) {
  const key = Math.imul(seed + (bay + floor * 32) * 1024, 0x9e3779b1) >>> 0;
  if (key >>> 28 < 10 || key >>> 28 > 12) return;
  const centre = (key & 0x20000 ? 1 : -1) * 0.172;
  const p = (u: number, h: number, d: number) =>
    f(x + centre + u, y + h, side * d);
  const clay = [0xad573c, 0x6a8276, 0xc0ad8e, 0x894834][(key >>> 14) & 3];
  const bloom = [0xd43559, 0xe47558, 0xf2e5c4, 0xbe2260][(key >>> 18) & 3];
  const leaf = [0x47632e, 0x334f25, 0x709342, 0x55803c];
  // Sloping body, rim, cheeks and damp soil. Feet sit on iron hooks.
  b.quad(
    p(-0.425, 0.604, 0.917),
    p(0.425, 0.604, 0.917),
    p(0.465, 0.843, 0.965),
    p(-0.465, 0.843, 0.965),
    clay,
  );
  b.quad(
    p(-0.466, 0.81, 0.97),
    p(0.466, 0.81, 0.97),
    p(0.466, 0.853, 0.97),
    p(-0.466, 0.853, 0.97),
    clay,
  );
  b.quad(
    p(-0.46, 0.836, 0.716),
    p(-0.46, 0.836, 0.962),
    p(0.46, 0.836, 0.962),
    p(0.46, 0.836, 0.716),
    0x413526,
  );
  b.quad(
    p(-0.425, 0.604, 0.715),
    p(0.425, 0.604, 0.715),
    p(0.425, 0.604, 0.917),
    p(-0.425, 0.604, 0.917),
    0x623d30,
  );
  for (const s of [-1, 1]) {
    b.quad(
      p(s * 0.425, 0.604, 0.715),
      p(s * 0.425, 0.604, 0.917),
      p(s * 0.465, 0.843, 0.965),
      p(s * 0.465, 0.843, 0.715),
      clay,
    );
    if (!detail) continue;
    const u = s * 0.302;
    for (const [z, h, Z, H] of [
      [0.64, 0.899, 0.724, 0.899],
      [0.724, 0.899, 0.707, 0.597],
      [0.707, 0.597, 0.932, 0.597],
      [0.932, 0.597, 0.955, 0.712],
    ])
      b.quad(
        p(u - 0.014, h, z),
        p(u + 0.014, h, z),
        p(u + 0.014, H, Z),
        p(u - 0.014, H, Z),
        0x393e3d,
      );
  }
  // Folded leaves project over the rim at the same stations in both LODs.
  let state = key;
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) * 0.117,
      h = 0.945 + 0.148 * rand(),
      wind = 0.086 * (rand() - 0.5);
    const length = 0.12 + 0.47 * rand();
    const hue = leaf[(i + (key >>> 12)) & 3];
    const q = p(u + wind, h, 0.868);
    b.tri(p(u - 0.124, 0.829, 0.773), p(u + 0.127, 0.825, 0.922), q, hue);
    b.tri(
      p(u - 0.126, 0.84, 0.931),
      p(u + 0.117, 0.831, 0.809),
      p(u - wind, h - 0.02, 0.925),
      leaf[(i + 2) & 3],
    );
    if (i % 3 !== 1) {
      const from = p(u, 0.93, 0.878),
        lip = p(u + wind, 0.891, 1.008);
      b.tri(from, p(u - 0.09, 0.881, 0.985), lip, hue);
      b.tri(
        p(u - 0.09, 0.882, 0.985),
        lip,
        p(u - 0.036, 0.892 - length, 1.021),
        hue,
      );
      if (detail)
        for (let j = 0; j < 5; j++) {
          const a = j * 0.18,
            dir = j % 2 ? 1 : -1,
            z = 1.018 + 0.016 * a;
          const v = 0.88 - length * a;
          const l = p(u - 0.033, v, z),
            tip = p(
              u - 0.035 + dir * (0.078 - 0.025 * a),
              v - 0.069,
              z + 0.036,
            );
          b.tri(l, tip, p(u - 0.032, v - 0.068, z + 0.005), leaf[(i + j) & 3]);
        }
    }
    if (((key >>> i) & 1) === 0 && i % 2) continue;
    const o = p(u + wind, h + 0.005, 0.918);
    const n = detail ? 7 : 4;
    const petal = (j: number) => {
      const a = (2 * Math.PI * j) / n,
        r = j % 2 ? 0.052 : 0.07;
      return p(
        u + wind + r * Math.sin(a),
        h + r * Math.cos(a),
        0.89 + 0.017 * Math.cos(a),
      );
    };
    for (let j = 0; j < n; j++) b.tri(o, petal(j), petal(j + 1), bloom);
  }
}

// Small objects only in the close façade batch.
export function balconyTrim(
  b: Batch,
  f: Frame,
  x: number,
  y: number,
  side: number,
  seed: number,
  bay: number,
  floor: number,
) {
  const pos = (u: number, h: number, d: number) => f(x + u, y + h, side * d);
  const key = Math.imul(seed + (bay + floor * 32) * 1024, 0x9e3779b1) >>> 0;
  // A bottom crosspiece and a lighter return on the handrail. The edge
  // is seen against the sky when climbing out of the junction.
  b.quad(
    pos(-0.97, 0.104, 0.688),
    pos(0.97, 0.104, 0.688),
    pos(0.97, 0.143, 0.688),
    pos(-0.97, 0.143, 0.688),
    0x484441,
  );
  b.quad(
    pos(-0.97, 0.89, 0.69),
    pos(0.97, 0.89, 0.69),
    pos(0.97, 0.89, 0.631),
    pos(-0.97, 0.89, 0.631),
    0x827a6c,
  );
  if (key >>> 28 >= 5) return;
  const centre = (key & 0x10000 ? 1 : -1) * 0.43;
  const p = (u: number, h: number, d: number) => pos(centre + u, h, d);
  const colour = [0xad6040, 0x85523d, 0xc3aa88, 0x5d706b][(key >>> 12) & 3];
  // Tapered clay or painted trough on the slab, behind the grille.
  for (const s of [-1, 1]) {
    const d = 0.413 + s * 0.128;
    b.quad(
      p(-0.29, 0, 0.413 + s * 0.095),
      p(0.29, 0, 0.413 + s * 0.095),
      p(0.341, 0.275, d),
      p(-0.341, 0.275, d),
      colour,
    );
    b.quad(
      p(s * 0.29, 0, 0.318),
      p(s * 0.29, 0, 0.508),
      p(s * 0.341, 0.275, 0.541),
      p(s * 0.341, 0.275, 0.285),
      colour,
    );
  }
  member(
    b,
    p(-0.353, 0.278, 0.413),
    p(0.353, 0.278, 0.413),
    0.286,
    0.046,
    colour,
  );
  b.quad(
    p(-0.318, 0.302, 0.29),
    p(0.318, 0.302, 0.29),
    p(0.318, 0.302, 0.536),
    p(-0.318, 0.302, 0.536),
    0x463628,
  );
  const blossom = [0xbb384d, 0xe87b5c, 0xf6e4cc, 0x903561][(key >>> 18) & 3];
  const greens = [0x39633c, 0x678442, 0x506f49, 0x295339];
  for (let n = 0; n < 3; n++) {
    const u = (n - 1) * 0.197;
    for (let i = 0; i < 8; i++) {
      const a = i * 2.39996 + n + key * 0.0001,
        c = Math.cos(a),
        s = Math.sin(a);
      const h = 0.55 + 0.117 * Math.cos(3 * a);
      const root = p(u, 0.305, 0.41);
      const edge = p(u + 0.187 * c, h - 0.04, 0.41 + 0.17 * s);
      const mid = p(u + 0.085 * c - 0.065 * s, h, 0.41 + 0.075 * s + 0.065 * c);
      const fold = p(
        u + 0.085 * c + 0.065 * s,
        h - 0.09,
        0.41 + 0.075 * s - 0.065 * c,
      );
      b.tri(root, mid, fold, greens[(i + n) % 4]);
      b.tri(mid, edge, fold, greens[(i + n + 1) % 4]);
    }
    if (key & 0x400000) {
      const centre = p(u, 0.682, 0.45);
      b.beam(p(u, 0.302, 0.41), centre, 0.011, 0x49713d);
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * Math.PI) / 5;
        const petal = (t: number) =>
          p(u + 0.074 * Math.cos(t), 0.675 + 0.064 * Math.sin(t), 0.485);
        b.tri(centre, petal(a), petal(a + 1.26), j === 3 ? 0xf9be78 : blossom);
      }
    }
  }
}

// A rain leader in the return between the balconies. Unlike two
// crossed planes, its rim and sockets stay visible along the facade.
function downpipe(b: Batch, p: Frame, u: number, bottom: number, top: number) {
  const ring = (k: number, y: number, r: number, q: number): V => {
    const a = (k * Math.PI) / 4;
    return p(u + r * Math.sin(a), y, q + r * Math.cos(a));
  };
  const course = (
    y: number,
    Y: number,
    r: number,
    R: number,
    q: number,
    Q: number,
    c: number,
  ) => {
    for (let i = 0; i < 8; i++)
      b.quad(
        ring(i, y, r, q),
        ring(i + 1, y, r, q),
        ring(i + 1, Y, R, Q),
        ring(i, Y, R, Q),
        c,
      );
  };
  const q = 0.121;
  course(bottom, bottom + 0.64, 0.052, 0.052, q, q, 0x766e65);
  course(bottom + 0.64, bottom + 0.72, 0.056, 0.056, q, q, 0x988979);
  course(bottom + 0.72, top - 0.41, 0.044, 0.044, q, q, 0xc3b59f);
  course(top - 0.41, top - 0.272, 0.044, 0.044, q, 0.052, 0xb7aa96);
  course(top - 0.272, top - 0.195, 0.044, 0.05, 0.052, 0.052, 0x928571);
  for (let h = top - 0.57; h > bottom + 0.86; h -= 3.15) {
    course(h - 0.018, h + 0.018, 0.051, 0.051, q, q, 0x796f63);
    b.quad(
      p(u - 0.061, h - 0.046, 0.074),
      p(u + 0.061, h - 0.046, 0.074),
      p(u + 0.061, h + 0.046, 0.074),
      p(u - 0.061, h + 0.046, 0.074),
      0x897d6a,
    );
  }
}

// Recessed service cupboard in the solid wall beside a residential
// entrance. The sill stays above the skirting even on the downhill side.
function cabinet(b: Batch, p: Frame, x: number, y: number) {
  const tile = (
    a: number,
    d: number,
    h: number,
    H: number,
    q: number,
    c: number,
  ) =>
    b.quad(
      p(x + a, y + h, q),
      p(x + d, y + h, q),
      p(x + d, y + H, q),
      p(x + a, y + H, q),
      c,
    );
  tile(-0.454, 0.454, -0.016, 0.677, 0.022, 0x82715f);
  tile(-0.436, 0.436, 0, 0.667, 0.038, 0xc0b29c);
  tile(-0.408, 0.408, 0.029, 0.644, 0.044, 0x433f37);
  for (const s of [-1, 1]) {
    tile(
      0.005 * s,
      0.397 * s,
      0.039,
      0.633,
      0.052,
      s < 0 ? 0xb7afa2 : 0xafa99c,
    );
    for (const z of [0.11, 0.548])
      tile(0.375 * s, 0.401 * s, z - 0.034, z + 0.034, 0.059, 0x72695e);
    for (let i = 0; i < 6; i++) {
      const h = 0.448 + i * 0.024;
      tile(0.061 * s, 0.336 * s, h, h + 0.012, 0.056, 0x514f47);
      tile(0.061 * s, 0.336 * s, h + 0.012, h + 0.021, 0.06, 0xd3cbbc);
    }
  }
  tile(-0.045, -0.012, 0.259, 0.356, 0.066, 0x474741);
  tile(-0.038, -0.019, 0.289, 0.322, 0.07, 0xd2c7af);
  member(
    b,
    p(x - 0.453, y + 0.669, 0.035),
    p(x + 0.453, y + 0.669, 0.035),
    0.082,
    0.027,
    0xc9bea8,
  );
}

export function frontage(
  b: Batch,
  f: Frame,
  w: number,
  sign: number,
  top: number,
  base: number,
  entrance: boolean,
  net: Network,
  trim = true,
) {
  const p = (u: number, h: number, d: number) => f(u, h, d * sign);
  const face = (
    u: number,
    v: number,
    y: number,
    Y: number,
    d: number,
    c: number,
  ) => b.quad(p(u, y, d), p(v, y, d), p(v, Y, d), p(u, Y, d), c);
  const ledge = (u: number, v: number, y: number, d: number, c: number) =>
    b.quad(p(u, y, 0), p(v, y, 0), p(v, y, d), p(u, y, d), c);
  if (trim) {
    face(0, w, top - 0.24, top + 0.39, 0.014, 0xf6e1bb);
    face(0, w, top, top + 0.39, -0.17, 0xab8063);
    b.quad(
      p(0, top + 0.39, 0.05),
      p(w, top + 0.39, 0.05),
      p(w, top + 0.39, -0.22),
      p(0, top + 0.39, -0.22),
      0xffedc9,
    );
    if (w < 2) return;
    for (const u of [0.067, w - 0.067]) {
      face(u - 0.062, u + 0.062, base, top - 0.22, 0.071, 0xf8e4c3);
      const [x, , z] = p(u, 0, 0.12);
      const bottom = Math.min(base, net.height(x, z)) - 0.12;
      downpipe(b, p, u, bottom, top);
    }
    for (let i = 1; i <= 2; i++) {
      const y = top - i * 3.15;
      face(0, w, y - 0.16, y + 0.013, 0.062, 0xf1dfc2);
      ledge(0, w, y + 0.013, 0.07, 0xfdf1d9);
    }
  }
  if (!entrance) return;
  const x = w * 0.5;
  // Only the street faces meet the tiled walk. The rear opens onto the
  // lower terrain mesh. Keep the lintel under the belt course on both.
  const [X, , Z] = p(x, 0, 0);
  const street = frame({ x: X, z: Z }, homeSite).q > -20;
  const rise = 0.15;
  const edge = (offset: number) => {
    const [a, , c] = p(x + offset, 0, street ? 0.34 : 0.96);
    if (street) return net.height(a, c) + 0.147;
    // In these three back yards the substrate is the uncut 5 m grid.
    // Interpolate on the drawn diagonal, not on the road height field.
    const u = Math.floor(a / 5) * 5,
      v = Math.floor(c / 5) * 5;
    const s = (a - u) / 5,
      t = (c - v) / 5;
    const h = (i: number, j: number) => net.height(i, j) - buried(net, i, j);
    const y =
      h(u, v) * (1 - Math.max(s, t)) +
      h(u + 5, v + 5) * Math.min(s, t) +
      (s > t ? h(u + 5, v) * (s - t) : h(u, v + 5) * (t - s));
    return y + 0.047 + 2 * rise;
  };
  const floor = Math.max(edge(-0.98), edge(0), edge(0.98));
  const foot = base - 0.72;
  face(x - 1.42, x + 1.42, foot, base + 2.94, 0.054, 0x60564a);
  const glass = b.xyz.length;
  face(x - 0.83, x + 0.83, floor + 0.032, base + 2.55, 0.123, 0x294350);
  b.glazing.lobby(b.xyz, glass);
  for (let k = 0; k < (street ? 1 : 3); k++) {
    const y = floor - k * rise,
      inner = k === 0 ? 0.054 : 0.34 + (k - 1) * 0.31,
      outer = 0.34 + k * 0.31;
    const a = x - 0.98,
      c = x + 0.98;
    b.quad(
      p(a, y, inner),
      p(c, y, inner),
      p(c, y, outer),
      p(a, y, outer),
      0xd3c4b0,
    );
    face(a, c, y - 0.033, y, outer, 0xb4a38c);
    face(a, c, foot, y - 0.033, outer, 0x897d6d);
    for (const u of [a, c])
      b.quad(
        p(u, foot, inner),
        p(u, foot, outer),
        p(u, y, outer),
        p(u, y, inner),
        0x978c7a,
      );
    b.quad(
      p(a, y + 0.003, outer - 0.055),
      p(c, y + 0.003, outer - 0.055),
      p(c, y + 0.003, outer - 0.035),
      p(a, y + 0.003, outer - 0.035),
      0x5b5750,
    );
  }
  face(x - 0.85, x + 0.85, floor, floor + 0.12, 0.14, 0x94897b);
  face(x - 0.026, x + 0.026, floor, base + 2.55, 0.147, 0xc8bfac);
  for (const side of [-1, 1]) {
    const u = x + side * 0.122;
    for (const h of [0.84, 1.31]) {
      b.beam(p(u, floor + h, 0.127), p(u, floor + h, 0.194), 0.021, 0x655f57);
    }
    b.beam(
      p(u, floor + 0.78, 0.194),
      p(u, floor + 1.37, 0.194),
      0.036,
      0xe4d6be,
    );
    face(
      x + side * 0.83,
      x + side * 0.883,
      floor,
      base + 2.55,
      0.143,
      0xb7ac9a,
    );
    face(
      x + side * 1.03,
      x + side * 1.33,
      foot,
      base + 2.92,
      trim ? 0.162 : 0.17,
      trim ? 0x867665 : 0xc8b59e,
    );
  }
  face(x + 1.09, x + 1.26, floor + 1.19, floor + 1.55, 0.191, 0x242c34);
  for (let k = 0; k < 5; k++) {
    face(
      x + 1.113,
      x + 1.211,
      floor + 1.218 + 0.032 * k,
      floor + 1.235 + 0.032 * k,
      0.196,
      0xb7b8b5,
    );
    face(
      x + 1.22,
      x + 1.243,
      floor + 1.218 + 0.032 * k,
      floor + 1.235 + 0.032 * k,
      0.196,
      0xb39c75,
    );
  }
  if (trim) {
    if (street) {
      cabinet(b, p, x - 2.21, Math.max(floor + 0.545, base + 0.746));
      // Matching bronze wall lamps on the jambs. Small emissive lenses
      // share the dusk control and do not introduce punctual lights.
      for (const side of [-1, 1]) {
        const u = x + side * 1.178;
        face(
          u - 0.093,
          u + 0.093,
          floor + 1.864,
          floor + 2.202,
          0.185,
          0x4c443c,
        );
        member(
          b,
          p(u - 0.072, floor + 2.031, 0.22),
          p(u + 0.072, floor + 2.031, 0.22),
          0.09,
          0.282,
          0x695a4b,
        );
        for (let i = 0; i < 3; i++) {
          const h = floor + 1.919 + i * 0.08;
          face(u - 0.054, u + 0.054, h, h + 0.063, 0.269, streetLens(0xfdeac6));
        }
      }
    }
    // Fold the limestone trim back to the glass. The uprights are
    // outside the door leaves and preserve the clear route to the steps.
    for (const side of [-1, 1]) {
      const jamb = x + side * 0.883,
        stone = x + side * 1.03,
        outer = x + side * 1.33;
      b.reveal(
        p(jamb, floor, 0.143),
        p(jamb, base + 2.55, 0.143),
        p(stone, base + 2.55, 0.17),
        p(stone, floor, 0.17),
        0xb9a68c,
        0.44,
        0.85,
      );
      b.reveal(
        p(outer, foot, 0.054),
        p(outer, base + 2.82, 0.054),
        p(outer, base + 2.82, 0.17),
        p(outer, foot, 0.17),
        0xae9a80,
        0.33,
        0.91,
      );
      // Cut limestone over a dark, continuous backing. Set the plinth
      // from the actual tread, including on the downhill side of the block.
      const toe = floor + 0.215,
        lintel = base + 2.55;
      const stoneFace = (
        lo: number,
        hi: number,
        d: number,
        color: number,
        low: number,
        high: number,
      ) =>
        b.reveal(
          p(stone, lo, d),
          p(outer, lo, d),
          p(outer, hi, d),
          p(stone, hi, d),
          color,
          low,
          high,
        );
      stoneFace(foot, toe, 0.17, 0x918479, 0.41, 0.92);
      stoneFace(toe, toe + 0.018, 0.17, 0xc3b7a3, 0.65, 1);
      const n = Math.max(3, Math.round((lintel - toe) / 0.44));
      const height = (lintel - toe - 0.018) / n;
      const tones = [0xd4c0a7, 0xcfbda8, 0xc9b69f, 0xd1bea4, 0xcdbca6];
      const key = Math.floor(Math.abs(X + 3 * Z)) + (side < 0 ? 2 : 0);
      for (let k = 0; k < n; k++) {
        const h = toe + 0.018 + k * height;
        const c = tones[(key + 3 * k) % tones.length];
        stoneFace(
          h + 0.007,
          h + height - 0.009,
          0.17,
          c,
          k === 0 ? 0.73 : 0.96,
          k === n - 1 ? 0.49 : 1,
        );
        // Return each bevel into the recessed mortar bed.
        b.quad(
          p(stone, h + height - 0.009, 0.17),
          p(outer, h + height - 0.009, 0.17),
          p(outer, h + height, 0.162),
          p(stone, h + height, 0.162),
          0xe5d6be,
        );
      }
      // A weather seal, mechanical closer and brushed lower plate on
      // each leaf. Keep the two central handles and the gap unobstructed.
      const left = x + side * 0.035,
        right = x + side * 0.795;
      face(left, right, floor + 0.125, floor + 0.207, 0.143, 0x948977);
      face(left, right, floor + 0.201, floor + 0.211, 0.147, 0xcfbfaa);
      face(left, right, floor + 2.008, floor + 2.04, 0.145, 0x504a42);
      const a = x + side * 0.485,
        z = x + side * 0.764;
      member(
        b,
        p(a, floor + 1.967, 0.163),
        p(z, floor + 1.967, 0.163),
        0.068,
        0.075,
        0x867969,
      );
      b.beam(
        p(a, floor + 1.99, 0.202),
        p(x + side * 0.331, floor + 2.056, 0.161),
        0.015,
        0x524f49,
      );
    }
    b.quad(
      p(x - 0.882, base + 2.55, 0.123),
      p(x + 0.882, base + 2.55, 0.123),
      p(x + 0.882, base + 2.55, 0.195),
      p(x - 0.882, base + 2.55, 0.195),
      0x65584b,
    );
    // Glazing beads, transom and frame of the canopy light.
    face(x - 0.83, x + 0.83, floor + 2.04, floor + 2.084, 0.146, 0xb7ac9a);
    for (const d of [0.3, 0.77])
      member(
        b,
        p(x - 1.6, base + 2.802, d),
        p(x + 1.6, base + 2.802, d),
        0.052,
        0.036,
        0x75624f,
      );
    member(
      b,
      p(x - 0.38, base + 2.783, 0.535),
      p(x + 0.38, base + 2.783, 0.535),
      0.175,
      0.06,
      0xede0c6,
    );
    // Diffuser, cable box and the darker inset around the call panel.
    b.quad(
      p(x - 0.33, base + 2.748, 0.476),
      p(x + 0.33, base + 2.748, 0.476),
      p(x + 0.33, base + 2.748, 0.594),
      p(x - 0.33, base + 2.748, 0.594),
      streetLens(0xfaf2d8),
    );
    face(x + 1.075, x + 1.273, floor + 1.178, floor + 1.562, 0.181, 0x6a6252);
    face(x + 1.139, x + 1.214, floor + 1.449, floor + 1.523, 0.196, 0x43545b);
    face(x + 1.154, x + 1.197, floor + 1.463, floor + 1.507, 0.198, 0x161b1f);
    for (let i = 0; i < 5; i++)
      face(
        x + 1.123,
        x + 1.225,
        floor + 1.393 + 0.009 * i,
        floor + 1.397 + 0.009 * i,
        0.196,
        0x655f59,
      );
    for (const side of [-1, 1]) {
      const u = x + side * 0.811;
      for (const h of [0.26, 1.75])
        member(
          b,
          p(u, floor + h, 0.158),
          p(u, floor + h + 0.117, 0.158),
          0.041,
          0.04,
          0x968975,
        );
    }
  }

  face(x - 1.42, x + 1.42, base + 2.55, base + 2.83, 0.195, 0x514839);
  face(x - 0.39, x + 0.39, base + 2.64, base + 2.73, 0.201, 0xffefd7);
  for (const s of [-1, 1]) {
    const u = x + 1.55 * s;
    b.beam(p(u, base + 2.53, 0.1), p(u, base + 2.84, 0.84), 0.038, 0x564f46);
    b.quad(
      p(u, base + 2.82, 0.05),
      p(u, base + 3.01, 0.05),
      p(u, base + 3.01, 0.92),
      p(u, base + 2.82, 0.92),
      0xcaac87,
    );
  }
  if (trim) {
    // Folded bronze fascia with a drip edge. Recess it within the LOD outline.
    face(x - 1.66, x + 1.66, base + 2.82, base + 3.01, 0.91, 0xad8a68);
    face(x - 1.66, x + 1.66, base + 2.966, base + 3.01, 0.92, 0xdfbc8f);
    face(x - 1.66, x + 1.66, base + 2.82, base + 2.851, 0.92, 0x695344);
    b.reveal(
      p(x - 1.66, base + 2.82, 0),
      p(x + 1.66, base + 2.82, 0),
      p(x + 1.66, base + 2.82, 0.92),
      p(x - 1.66, base + 2.82, 0.92),
      0xa48a70,
      0.38,
      0.92,
    );
  } else {
    face(x - 1.66, x + 1.66, base + 2.82, base + 3.01, 0.92, 0xb89777);
    ledge(x - 1.66, x + 1.66, base + 2.82, 0.92, 0x806854);
  }
  ledge(x - 1.66, x + 1.66, base + 3.01, 0.92, 0xf7e4c5);
}
