import * as T from "three";
import { at, frame } from "../../core/light-frame.ts";
import { juanRoads } from "../../core/juan-carlos.ts";
import { ramblas, ribPitch, type RamblasPart } from "../../core/ramblas.ts";
import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import { lettering } from "./mall.ts";
import { member } from "./matias.ts";
import { streetLens } from "./street-lighting.ts";
import type { Batch, V } from "./world.ts";

const axis = juanRoads[1].axis;
const cream = 0xe7ddc9,
  graphite = 0x343e43,
  silver = 0xabb7b5;
type Line = (u: number, y: number, n?: number) => V;

// Intersect parallel roof purlins with every edge. Even-odd pairs stop
// the ribs at recesses and keep the uncovered triangular garden open.
function purlins(b: Batch, ring: T.Vector2[], top: number, detail: boolean) {
  const bearing = { ...axis, yaw: axis.yaw - (top < 164 ? 0.305 : 0) };
  const local = ring.map((p) => frame({ x: p.x, z: p.y }, bearing));
  const pitch = ribPitch * (detail ? 1 : 3);
  const lo = Math.min(...local.map((p) => p.u)),
    hi = Math.max(...local.map((p) => p.u));
  for (let u = lo + pitch * 0.45; u < hi; u += pitch) {
    const cuts: number[] = [];
    for (const [j, a] of local.entries()) {
      const c = local[(j + 1) % local.length];
      if (a.u > u !== c.u > u)
        cuts.push(a.q + ((c.q - a.q) * (u - a.u)) / (c.u - a.u));
    }
    cuts.sort((a, c) => a - c);
    const pt = (q: number): V => {
      const p = at(u, q, bearing);
      return [p.x, top + 0.035, p.z];
    };
    for (let i = 0; i < cuts.length; i += 2)
      member(b, pt(cuts[i]), pt(cuts[i + 1]), 0.092, 0.074, 0xd2dbda);
  }
}

const rim = (s: number) => 10.12 - 0.069 * s;

// The road graph ends at each threshold. Continue only the throat of
// each bay so the overhang clears the portal at the last mapped point.
// The two interior endpoints remain unconnected.
export function ramblasGates(part: RamblasPart, net: Network) {
  const { raw } = part;
  const depth = 4.8;
  if (!part.floors) return;
  for (let i = 1; i < raw.length; i += 2) {
    const j = i + 2 < raw.length ? i + 2 : 1;
    const x = raw[i] / 10,
      z = raw[i + 1] / 10;
    if (x < 45928 || z > 10065) continue;
    const w = Math.hypot(raw[j] / 10 - x, raw[j + 1] / 10 - z);
    if (w < 32) continue;
    const dx = (raw[j] / 10 - x) / w,
      dz = (raw[j + 1] / 10 - z) / w;
    const ground = raw.slice(0, i + 2);
    const doors = [];
    for (const [edge, way, t] of [
      [195100, 437730739, 1],
      [195101, 437730740, 0],
    ]) {
      if (net.way(edge)?.[0] !== way) return;
      const p = net.point(edge, t),
        h = p.yaw + Math.PI * (1 - t);
      const u = (p.x - x) * dx + (p.z - z) * dz,
        n = (p.x - x) * dz - (p.z - z) * dx;
      const cross = dx * Math.sin(h) - dz * Math.cos(h);
      if (Math.abs(n) > 0.16 || cross < 0.7) return;
      const half = 2.23 / cross,
        slide = (depth * (dx * Math.cos(h) + dz * Math.sin(h))) / cross;
      const a = u - half,
        end = u + half;
      if (a + Math.min(0, slide) < 0 || end + Math.max(0, slide) > w) return;
      for (const [s, d] of [
        [a, 0],
        [a + slide, depth],
        [end + slide, depth],
        [end, 0],
      ])
        ground.push((x + s * dx - d * dz) * 10, (z + s * dz + d * dx) * 10);
      doors.push({ a, end, slide, depth, t, edge });
    }
    ground.push(...raw.slice(i + 2));
    const rail = [7];
    for (const [u, offset] of [
      [-16, -0.145],
      [29, -0.145],
      [29, 0.145],
      [-16, 0.145],
    ]) {
      const n = rim(u) + offset;
      rail.push((x + u * dx + n * dz) * 10, (z + u * dz - n * dx) * 10);
    }
    return { ground, rail, doors, index: (i - 1) / 2 };
  }
}

function parking(
  b: Batch,
  f: Line,
  w: number,
  bottom: number,
  top: number,
  net: Network,
  gates: NonNullable<ReturnType<typeof ramblasGates>>,
  group?: T.Group,
) {
  // Back the service strips with a continuous sloping apron. The
  // through lane and both ramps keep their original road surfaces.
  const pad = (u: number, n: number, h: number) => {
    const v = f(u, 0, n);
    v[1] = net.height(v[0], v[2]) + h;
    return v;
  };
  // End the apron at the same station as the collision rail. The
  // preceding five metres belong to the right lane on Juan Carlos I.
  for (let u = -16; u < 30; u++) {
    for (let i = 0; i < 8; i++) {
      const pt = (s: number, k: number) => pad(s, (rim(s) * k) / 8, -0.091);
      b.quad(pt(u, i), pt(u + 1, i), pt(u + 1, i + 1), pt(u, i + 1), 0x6a6860);
    }
    const a = pad(u, rim(u), 0.012),
      d = pad(u + 1, rim(u + 1), 0.012);
    member(b, a, d, 0.29, 0.27, 0xc3bcae);
    b.quad(
      a,
      d,
      pad(u + 1, rim(u + 1), -1.42),
      pad(u, rim(u), -1.42),
      0x978879,
    );
    if (u >= -16 && u < 29) {
      member(
        b,
        pad(u, rim(u), 0.56),
        pad(u + 1, rim(u + 1), 0.56),
        0.104,
        0.191,
        silver,
      );
      if (u % 3 === 0)
        member(b, a, pad(u, rim(u), 0.71), 0.079, 0.089, graphite);
    }
  }
  let prev = 0;
  const wall = (a: number, c: number, h: number) =>
    b.quad(f(a, h), f(c, h), f(c, top), f(a, top), 0xaba69c);
  for (const { a, end, slide, depth, t, edge } of gates.doors) {
    const mid = (a + end) * 0.5,
      p = net.point(edge, t);
    const y = net.height(p.x, p.z),
      header = y + 3.45;
    wall(prev, a, bottom);
    wall(a, end, header);
    const path = (u: number, d: number, h: number) =>
      f(u + slide * d, h, -depth * d);
    for (const u of [a, end]) {
      b.quad(
        path(u, 0, bottom),
        path(u, 1, bottom),
        path(u, 1, header),
        path(u, 0, header),
        0x626568,
      );
      member(b, f(u, y - 1), f(u, header), 0.26, 0.26, graphite);
      for (let j = 0; j < 4; j++)
        member(
          b,
          f(u, y + j * 0.38, 0.01),
          f(u, y + j * 0.38 + 0.19, 0.01),
          0.28,
          0.28,
          0xe3b647,
        );
    }
    b.quad(
      path(a, 1, bottom),
      path(end, 1, bottom),
      path(end, 1, header),
      path(a, 1, header),
      0x20272a,
    );
    b.quad(
      path(a, 0, header),
      path(end, 0, header),
      path(end, 1, header),
      path(a, 1, header),
      0x505150,
    );
    member(
      b,
      f(a, header + 0.31, 0.12),
      f(end, header + 0.31, 0.12),
      0.34,
      0.66,
      graphite,
    );
    member(
      b,
      path(a, 0.18, header - 0.08),
      path(end, 0.18, header - 0.08),
      0.09,
      0.05,
      streetLens(0xffefca),
    );
    if (group)
      lettering(
        group,
        f,
        mid,
        header + 0.31,
        3.52,
        t ? "P    ENTRADA" : "P    SALIDA",
        "LAS RAMBLAS",
        t ? "#225878" : "#275851",
        0.31,
      );
    // Keep the apron fitted to the actual wheel surface.
    const floor = (u: number, d: number) => {
      const v = path(u, d, 0);
      v[1] = net.height(v[0], v[2]) + 0.026;
      return v;
    };
    for (let k = 0; k < 8; k++)
      for (let j = 0; j < 6; j++) {
        const l = a + ((end - a) * j) / 6,
          r = a + ((end - a) * (j + 1)) / 6;
        b.quad(
          floor(l, k / 8),
          floor(r, k / 8),
          floor(r, (k + 1) / 8),
          floor(l, (k + 1) / 8),
          0x4c4d4d,
        );
      }
    prev = end;
  }
  wall(prev, w, bottom);
  for (let y = top - 1.6; y > top - 7.5; y -= 1.9)
    member(b, f(0, y, 0.07), f(w, y, 0.07), 0.19, 0.084, 0xd1cdc3);
}

// A fixed roof datum lets each run of shop windows step down towards
// the plaza. Glazing is behind a projecting cornice and aluminium fins.
export function ramblasBuilding(
  b: Batch,
  part: RamblasPart,
  net: Network,
  detail: boolean,
  posts: Trunk[],
  group?: T.Group,
  gates = ramblasGates(part, net),
) {
  const { raw, top, floors, shared, light } = part;
  const ring: T.Vector2[] = [];
  for (let i = 1; i < raw.length; i += 2)
    ring.push(new T.Vector2(raw[i] / 10, raw[i + 1] / 10));
  const tower = floors >= 7,
    arcade = !floors;
  const tone = light[0]?.[1] ?? 92;
  const roof = arcade
    ? 0x819398
    : tone > 115
      ? 0xb7ada0
      : tone < 70
        ? 0x484847
        : 0x696b6c;
  const points = ring.map((p) => [p.x, top, p.y] as V);
  for (const [a, d, c] of T.ShapeUtils.triangulateShape(ring.slice(), []))
    b.tri(points[a], points[d], points[c], roof);
  if (arcade) purlins(b, ring, top, detail);
  if (detail)
    for (const [x, z, area] of part.marks) {
      const r = Math.min(0.91, Math.sqrt(area) * 0.044);
      const v = (u: number, q: number, h: number): V => {
        const p = at(u, q, { x, z, yaw: axis.yaw });
        return [p.x, top + h, p.z];
      };
      member(b, v(-r, 0, 0.33), v(r, 0, 0.33), r * 1.72, 0.71, 0x939698);
      member(
        b,
        v(-r - 0.04, 0, 0.71),
        v(r + 0.04, 0, 0.71),
        r * 1.91,
        0.083,
        0xdbd6c9,
      );
      for (let k = -2; k <= 2; k++)
        member(
          b,
          v(-0.7 * r, r * k * 0.23, 0.76),
          v(0.7 * r, r * k * 0.23, 0.76),
          0.066,
          0.045,
          0x535f60,
        );
    }
  const base = Math.min(...ring.map((p) => net.height(p.x, p.y))) - 2.5;
  for (const [i, p] of ring.entries()) {
    const other = ramblas[shared[i]];
    const bottom = arcade ? top - 0.26 : (other?.top ?? base);
    if (bottom >= top) continue;
    const c = ring[(i + 1) % ring.length],
      w = p.distanceTo(c);
    if (w < 0.001) continue;
    const dx = (c.x - p.x) / w,
      dz = (c.y - p.y) / w;
    const f: Line = (u, y, o = 0) => [
      p.x + dx * u + dz * o,
      y,
      p.y + dz * u - dx * o,
    ];
    const level = (u: number) => {
      const [x, , z] = f(u, 0);
      return net.height(x, z);
    };
    const panel = (
      a: number,
      d: number,
      y: number,
      h: number,
      n: number,
      tint: number,
    ) => {
      b.quad(f(a, y, n), f(d, y, n), f(d, h, n), f(a, h, n), tint);
    };
    const belt = (
      y: number,
      o: number,
      width: number,
      h: number,
      tint: number,
    ) => member(b, f(0, y, o), f(w, y, o), width, h, tint);
    if (gates && gates.index === i) {
      parking(b, f, w, bottom, top, net, gates, group);
      belt(top + 0.07, 0, 0.18, 0.17, cream);
      continue;
    }
    panel(0, w, bottom, top, 0, arcade ? silver : tower ? 0x89969b : 0xc2b7a3);
    if (w > 0.45) belt(top + 0.07, 0, 0.18, 0.17, cream);
    if (arcade) {
      // Only the pillars obstruct the covered walk. No full-height walls.
      if (w > 12) {
        const n = Math.ceil(w / 7.6);
        for (let j = 0; j < n; j++) {
          const u = (w * (j + 0.5)) / n;
          const [x, , z] = f(u, 0, -0.46);
          const base = net.height(x, z) - 0.35;
          member(b, [x, base, z], [x, top, z], 0.28, 0.28, 0xd1d0c8);
          posts.push({ x, z, radius: 0.2 });
          if (detail)
            member(
              b,
              f(u, top - 1.6, -0.46),
              f(u, top - 0.12, -1.69),
              0.093,
              0.1,
              graphite,
            );
        }
        belt(top - 0.23, 0, 0.4, 0.18, 0x758588);
      }
      continue;
    }
    if (w < 1.38 || top - bottom < 1.94) continue;
    const mid = level(w * 0.5);
    const a = frame({ x: p.x, z: p.y }, axis),
      d = frame({ x: c.x, z: c.y }, axis);
    const front = a.q < 18.5 && d.q < 18.5 && d.u - a.u > w * 0.94;
    const glass = (
      u: number,
      v: number,
      lo: number,
      hi: number,
      shop: boolean,
      j: number,
    ) => {
      const start = b.xyz.length;
      panel(
        u,
        v,
        lo,
        hi,
        0.06,
        shop ? 0x526973 : j % 3 === 0 ? 0x557483 : 0x3d5d68,
      );
      if (shop) b.glazing.pane(start, dx, dz);
      else b.glazing.lobby(b.xyz, start);
    };
    if (tower) {
      // The setback above the podium is split into full-height glazed
      // bays with continuous horizontal shadow lines on the avenue.
      const n = Math.max(1, Math.round(w / (detail ? 1.63 : 2.68)));
      const low = Math.max(167, bottom);
      if (low + 0.6 < top) {
        panel(0, w, low, top - 0.15, 0.025, 0x324855);
        for (let y = 192 - 3.1 * 8; y + 2.25 < top; y += 3.1) {
          if (y < low - 0.01) continue;
          for (let j = 0; j < n; j++) {
            const u = (w * j) / n,
              v = (w * (j + 1)) / n;
            glass(u + 0.034, v - 0.034, y + 0.48, y + 2.8, false, j);
            if (detail && (j + Math.round(y)) % 5 === 1)
              panel(u + 0.035, v - 0.035, y + 2.2, y + 2.8, 0.084, 0x829294);
          }
          belt(y + 0.09, 0.15, front ? 0.66 : 0.42, 0.27, cream);
          if (detail) belt(y + 0.37, 0.11, 0.14, 0.08, silver);
        }
        for (let j = 0; j <= n; j++) {
          if (!detail && j % 3 && j !== n) continue;
          const u = (j * w) / n,
            pier = j % 5 === 0 || j === n;
          member(
            b,
            f(u, low, 0.135),
            f(u, top, 0.135),
            pier ? 0.26 : 0.068,
            pier ? 0.26 : 0.075,
            pier ? cream : silver,
          );
        }
        if (front && w > 18) {
          for (const start of [0.025, 0.86]) {
            for (let j = 0; j < (detail ? 13 : 6); j++) {
              const u = w * (start + (0.105 * j) / (detail ? 13 : 6));
              member(
                b,
                f(u, low, 0.48),
                f(u, top + 0.29, 0.48),
                0.114,
                0.114,
                0xb78759,
              );
            }
          }
        }
        belt(top - 0.25, 0.1, 0.64, 0.42, cream);
      }
      if (!other && mid < 165 && w >= 4)
        panel(0, w, bottom, 166.9, 0.05, 0x64717a);
      continue;
    }
    if (front && w > 30 && floors === 2) {
      // Retaining plinth follows the rise of the avenue under the tower.
      for (let j = 0; j < 20; j++) {
        const u = (w * j) / 20,
          v = (w * (j + 1)) / 20;
        panel(
          u + 0.024,
          v - 0.024,
          bottom,
          top - 0.11,
          0.048,
          j % 3 === 0 ? 0x8e8073 : 0x9c9082,
        );
      }
    }
    if (front && other && w > 30 && floors === 3) {
      panel(0, w, bottom, top - 0.17, 0.04, graphite);
      for (let j = 0; j < 18; j++) {
        const a = (w * j) / 18,
          d = (w * (j + 1)) / 18;
        glass(a + 0.08, d - 0.08, bottom + 0.17, top - 0.88, false, j);
        member(
          b,
          f(a, bottom, 0.19),
          f(a, top - 0.78, 0.19),
          0.16,
          0.16,
          silver,
        );
      }
      belt(top - 0.77, 0.51, 1.26, 0.19, cream);
      belt(top - 0.91, 0.96, 0.08, 0.08, streetLens(0xffdead));
      if (group)
        lettering(
          group,
          f,
          w * 0.38,
          top - 0.4,
          5.2,
          "OFICINAS   29",
          "AVENIDA JUAN CARLOS I",
          "#23564a",
          1.17,
        );
    }
    if (other || top - mid < 3.6) continue;
    const retail =
      front || (a.q > 20 && d.q > 20 && Math.max(a.q, d.q) < 82 && w > 8);
    if (!retail) {
      if (w > 4) {
        panel(0, w, bottom, mid + 1.25, 0.04, 0x746e64);
        belt(top - 1.02, 0.04, 0.16, 0.34, 0x7d817c);
        if (detail && w > 8)
          for (let u = 1.5; u < w; u += 3)
            panel(u - 0.035, u + 0.035, mid + 1.25, top - 1.22, 0.05, 0x877967);
      }
      continue;
    }
    const bays = Math.max(1, Math.round(w / (detail ? 2.45 : 3.58)));
    const upper = top - 1.32,
      divider = top - 5.06;
    panel(0, w, bottom, upper, 0.019, graphite);
    for (let j = 0; j < bays; j++) {
      const u = (w * j) / bays,
        v = (w * (j + 1)) / bays,
        floor = Math.max(level(u), level(v)) + 0.28;
      const split = divider > floor + 2.53;
      const lintel = split ? divider : upper;
      if (lintel < floor + 1.34) continue;
      glass(u + 0.06, v - 0.06, floor, lintel - 0.23, true, j);
      if (split) {
        glass(u + 0.06, v - 0.06, divider + 0.53, upper - 0.25, false, j);
        panel(u, v, divider, divider + 0.48, 0.072, 0x75868f);
        member(
          b,
          f(u, divider + 0.16, 0.32),
          f(v, divider + 0.16, 0.32),
          0.75,
          0.22,
          cream,
        );
      }
      member(
        b,
        f(u, floor - 1.13, 0.13),
        f(u, upper, 0.13),
        0.14,
        0.14,
        silver,
      );
      if (detail) {
        const x = (u + v) / 2;
        member(
          b,
          f(x, floor, 0.086),
          f(x, lintel, 0.086),
          0.047,
          0.047,
          graphite,
        );
        panel(u + 0.06, v - 0.06, floor + 0.89, floor + 0.95, 0.096, 0xc1c5b7);
        if (j % 4 === 2)
          for (const e of [-0.11, 0.11])
            member(
              b,
              f(x + e, floor + 0.7, 0.15),
              f(x + e, floor + 1.37, 0.15),
              0.039,
              0.039,
              0xd7d8c6,
            );
        if (split && front)
          for (let k = 1; k <= 4; k++) {
            const x = u + ((v - u) * k) / 5;
            member(
              b,
              f(x, divider + 0.55, 0.27),
              f(x, upper, 0.27),
              0.083,
              0.091,
              k % 3 ? 0xb39574 : 0xd9c4a0,
            );
          }
      }
    }
    panel(0, w, upper, top - 0.17, 0.057, front ? 0x45535b : 0x99978c);
    belt(upper - 0.08, 0.37, 0.98, 0.18, cream);
    if (front) {
      if (detail) belt(upper - 0.2, 0.65, 0.085, 0.045, streetLens(0xffda98));
      if (a.u < 0 && d.u > 0) {
        const middle = -a.u,
          entry = level(middle),
          h = entry + 3.45;
        for (const e of [-2.46, 2.46]) {
          const u = middle + e;
          member(b, f(u, entry - 0.5, 0.3), f(u, h, 0.3), 0.52, 0.52, 0xb08860);
          for (const j of [-0.11, 0.11])
            member(
              b,
              f(u + j, entry - 0.5, 0.59),
              f(u + j, h, 0.59),
              0.046,
              0.046,
              0x765741,
            );
        }
        member(
          b,
          f(middle - 2.84, h, 1.14),
          f(middle + 2.84, h, 1.14),
          2.29,
          0.26,
          0x63544a,
        );
        member(
          b,
          f(middle - 2.61, h - 0.14, 2.05),
          f(middle + 2.61, h - 0.14, 2.05),
          0.09,
          0.06,
          streetLens(0xffda98),
        );
        if (group)
          lettering(
            group,
            f,
            middle,
            h + 0.17,
            4.35,
            "ACCESO",
            "PLAZA    ·    COMERCIOS",
            "#23564a",
            2.32,
          );
      }
      if (group && a.u < 0 && d.u > 0)
        lettering(
          group,
          f,
          -a.u,
          top - 0.6,
          9.3,
          "LAS RAMBLAS",
          "CENTRO COMERCIAL    ·    JUAN CARLOS I   29",
          "#23564a",
          0.98,
        );
      if (group && a.u > 30 && w > 20)
        lettering(
          group,
          f,
          w * 0.61,
          top - 0.6,
          8.95,
          "LAS RAMBLAS",
          "PLAZA    ·    COMERCIOS    ·    OFICINAS",
          "#23564a",
          0.98,
        );
    }
  }
}

// Interpret the light terrace rectangles and the planting around the
// entrance. Positions are local to the avenue, not additional OSM nodes.
export function ramblasPlaza(
  b: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  detail: boolean,
) {
  for (const [u, q, shade] of [
    [83.3, 40.3, 1],
    [84, 43.8, 1],
    [73, 47.9, 1],
    [95.5, 34.6, 0],
    [63.2, 23.5, 0],
    [65.1, 26.8, 0],
    [69.8, 31.3, 0],
    [78, 33.9, 0],
  ]) {
    const p = at(u, q, axis);
    if (!inside(p.x, p.z)) continue;
    const h = net.height(p.x, p.z) + 0.166;
    const f = (x: number, z: number, y: number): V => {
      const a = at(x, z, { ...p, yaw: axis.yaw - 0.305 });
      return [a.x, h + y, a.z];
    };
    if (shade) {
      posts.push({ x: p.x, z: p.z, radius: 0.35 });
      member(b, f(0, 0, -0.17), f(0, 0, 2.95), 0.096, 0.096, graphite);
      member(b, f(-0.51, 0, 0.75), f(0.51, 0, 0.75), 0.99, 0.084, 0x80634b);
      for (const s of [-1, 1]) {
        for (const [x, z] of [
          [s * 0.86, 0],
          [0, s * 0.86],
        ]) {
          const a = f(x, z, 0.44);
          member(b, f(x, z, -0.19), a, 0.12, 0.12, graphite);
          member(
            b,
            f(x - 0.21, z, 0.45),
            f(x + 0.21, z, 0.45),
            0.44,
            0.057,
            0x8b523a,
          );
          if (detail)
            member(
              b,
              f(1.21 * x, 1.21 * z, 0.44),
              f(1.24 * x, 1.24 * z, 0.91),
              0.37,
              0.37,
              0x985e46,
            );
        }
        for (const [x, z] of [
          [s, 0],
          [0, s],
        ]) {
          const edge = (t: number, y: number) =>
            f(x * 1.52 - z * t, z * 1.52 + x * t, y);
          const a = edge(-1.52, 2.42),
            c = edge(1.52, 2.42);
          b.tri(f(0, 0, 2.99), a, c, x ? 0xe8dbc4 : 0xf7eedf);
          b.quad(a, c, edge(1.52, 2.28), edge(-1.52, 2.28), 0xd6c6a9);
          if (detail) member(b, f(0, 0, 2.93), a, 0.045, 0.045, graphite);
        }
      }
    } else {
      posts.push({ x: p.x, z: p.z, radius: 0.79 });
      member(b, f(-1.08, 0, 0.17), f(1.08, 0, 0.17), 1, 0.59, 0x998e7c);
      member(b, f(-1.14, 0, 0.5), f(1.14, 0, 0.5), 1.11, 0.1, 0xd7d1c8);
      member(b, f(-1, 0, 0.56), f(1, 0, 0.56), 0.88, 0.07, 0x65574a);
      const n = detail ? 37 : 16;
      for (let j = 0; j < n; j++) {
        const a = j * 2.39,
          x = Math.cos(a) * 0.72,
          z = Math.sin(a) * 0.23;
        b.tri(
          f(x - 0.17, z, 0.57),
          f(x + 0.17, z + 0.06, 0.57),
          f(x * 1.43, z * 1.88, 1.13 + 0.22 * Math.sin(1.8 * j)),
          [0x537341, 0x6a853a, 0x88a148, 0x45653a][j % 4],
        );
      }
    }
  }
}
