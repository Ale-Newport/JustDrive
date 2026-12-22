import { ShapeUtils, Vector2 } from "three";
import plan from "../../core/hoya-sur.json";
import type { Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

const models = [...plan.homes, plan.hall, plan.annex, plan.school[0]];
export const southSite = { x: 45824.8, z: 11531.6 };
export function southBuilding(row: number[]) {
  if (row[1] < 457900 || row[1] > 459200 || row[2] < 114800 || row[2] > 115600)
    return false;
  return models.some(
    ({ ring }) =>
      row.length === ring.length && ring.every((n, i) => n === row[i]),
  );
}

// Use the surveyed corner for each local frame. x runs along the ridge.
function frame(ring: number[], start: number, end: number) {
  const x = ring[start] / 10,
    z = ring[start + 1] / 10,
    dx = ring[end] / 10 - x,
    dz = ring[end + 1] / 10 - z,
    w = Math.hypot(dx, dz),
    c = dx / w,
    s = dz / w;
  const p = (u: number, v: number, h: number): V => [
    x + u * c - v * s,
    h,
    z + u * s + v * c,
  ];
  return { p, w };
}
type PointAt = ReturnType<typeof frame>["p"];
const stone = 0x9b8c7d,
  cream = 0xf3e7d0,
  iron = 0x405257;
function datum(net: Network, ring: number[]) {
  const heights = [];
  for (let i = 1; i < ring.length; i += 2)
    heights.push(net.height(ring[i] / 10, ring[i + 1] / 10));
  return { low: Math.min(...heights), high: Math.max(...heights) };
}
function surround(
  b: Batch,
  p: PointAt,
  x: number,
  z: number,
  X: number,
  Z: number,
  floor: number,
  top: number,
  col: number,
) {
  const L = Math.hypot(X - x, Z - z),
    dx = (X - x) / L,
    dz = (Z - z) / L;
  const pt = (a: number, h: number, r = 0) =>
    p(x + dx * a + dz * r, z + dz * a - dx * r, h);
  b.quad(pt(0, floor), pt(L, floor), pt(L, top), pt(0, top), col);
  return pt;
}
function terrace(b: Batch, net: Network, index: number, detail: boolean) {
  const { ring, ridge } = plan.homes[index],
    { p, w } = frame(ring, 1, 3),
    d = Math.hypot(ring[7] - ring[1], ring[8] - ring[2]) / 10,
    { low, high } = datum(net, ring),
    floor = (high + low) * 0.5,
    top = floor + ring[0] / 10,
    peak = top + 1.86,
    wall = [0xe9c49b, 0xf2d6ac, 0xe5b597][index];
  for (const [j, [x, z, X, Z]] of [
    [0, 0, w, 0],
    [w, 0, w, d],
    [w, d, 0, d],
    [0, d, 0, 0],
  ].entries()) {
    const length = j % 2 ? d : w;
    const pt = surround(b, p, x, z, X, Z, low - 1, top, wall);
    const panel = (
      a: number,
      c: number,
      h: number,
      H: number,
      r: number,
      col: number,
    ) => b.quad(pt(a, h, r), pt(c, h, r), pt(c, H, r), pt(a, H, r), col);
    if (j % 2)
      b.tri(
        pt(0, top),
        pt(j === 1 ? ridge : d - ridge, peak),
        pt(d, top),
        wall,
      );
    panel(0, length, low - 1, floor + 0.46, 0.015, stone);
    for (const h of [3.02, 6.12, 9.22])
      member(b, pt(0, floor + h), pt(length, floor + h), 0.2, 0.15, cream);
    const count = j % 2 ? 3 : Math.round(w / 3.05);
    for (let k = 0; k < count; k++) {
      const a = ((k + 0.5) * length) / count;
      for (let l = 0; l < 3; l++) {
        const y = floor + 3.1 * l + 0.85,
          door = j === 3 && k === 1 && l === 0;
        const sill = door ? low - 0.32 : y;
        panel(a - 0.83, a + 0.83, sill - 0.08, y + 1.75, 0.034, cream);
        panel(a - 0.74, a + 0.74, sill - 0.04, y + 1.68, 0.068, 0x443f39);
        if (door) {
          panel(a - 0.59, a + 0.59, sill, y + 1.48, 0.085, 0x475c59);
          member(
            b,
            pt(a - 0.98, y + 1.84, 0.46),
            pt(a + 0.98, y + 1.84, 0.46),
            1,
            0.13,
            cream,
          );
          if (detail)
            for (let k = 0; k < 6; k++)
              panel(
                a - 0.42,
                a + 0.42,
                y + 0.16 * k,
                y + 0.16 * k + 0.09,
                0.12,
                0x243132,
              );
          continue;
        }
        const glass = b.xyz.length,
          from = pt(0, 0),
          to = pt(1, 0);
        panel(a - 0.65, a + 0.65, y, y + 1.6, 0.083, 0x354851);
        b.glazing.pane(glass, to[0] - from[0], to[2] - from[2]);
        if (!detail) continue;
        member(
          b,
          pt(a - 0.84, y - 0.04, 0.11),
          pt(a + 0.84, y - 0.04, 0.11),
          0.33,
          0.092,
          cream,
        );
        panel(a - 0.034, a + 0.034, y, y + 1.6, 0.114, cream);
        const drop = (k * 11 + l * 7 + j + index) % 6;
        for (let r = 0; r < drop; r++)
          panel(
            a - 0.65,
            a + 0.65,
            y + 1.536 - r * 0.078,
            y + 1.61 - r * 0.078,
            0.126,
            0xbaaa92,
          );
        if (l > 0 && j === 3) {
          member(
            b,
            pt(a - 1, y - 0.16, 0.28),
            pt(a + 1, y - 0.16, 0.28),
            0.66,
            0.14,
            cream,
          );
          for (let i = -6; i <= 6; i++)
            b.beam(
              pt(a + i * 0.156, y - 0.1, 0.56),
              pt(a + i * 0.156, y + 0.68, 0.56),
              0.018,
              iron,
            );
          member(
            b,
            pt(a - 0.96, y + 0.68, 0.56),
            pt(a + 0.96, y + 0.68, 0.56),
            0.062,
            0.056,
            iron,
          );
        }
      }
    }
    if (detail)
      member(
        b,
        pt(0.25, low - 0.18, 0.11),
        pt(0.25, top, 0.11),
        0.09,
        0.1,
        iron,
      );
  }
  for (const v of [-0.31, d + 0.31]) {
    b.quad(
      p(-0.23, v, top - 0.08),
      p(w + 0.23, v, top - 0.08),
      p(w + 0.23, ridge, peak),
      p(-0.23, ridge, peak),
      0xc36142,
    );
    member(
      b,
      p(-0.26, v, top - 0.13),
      p(w + 0.26, v, top - 0.13),
      0.16,
      0.19,
      0xa76042,
    );
    for (const u of [-0.21, w + 0.21])
      member(
        b,
        p(u, v, top - 0.16),
        p(u, ridge, peak - 0.03),
        0.15,
        0.22,
        0xbb6b45,
      );
  }
  member(
    b,
    p(-0.25, ridge, peak + 0.03),
    p(w + 0.25, ridge, peak + 0.03),
    0.28,
    0.17,
    0xab5537,
  );
  for (const x of [0.16 * w, 0.84 * w]) {
    member(
      b,
      p(x, ridge + 1, peak - 0.7),
      p(x, ridge + 1, peak + 0.51),
      0.45,
      0.53,
      cream,
    );
    member(
      b,
      p(x - 0.35, ridge + 1, peak + 0.62),
      p(x + 0.35, ridge + 1, peak + 0.62),
      0.65,
      0.09,
      stone,
    );
  }
}

function hall(b: Batch, net: Network, detail: boolean) {
  const { p } = frame(plan.hall.ring, 5, 7),
    { high, low } = datum(net, plan.hall.ring),
    top = high + 5.25,
    base = low - 1;
  const metal = 0x698488;
  for (const [i, [x, z, X, Z]] of [
    [0, 0, 48.22, 0],
    [48.22, 0, 48.22, 28],
    [48.22, 28, 0, 28],
    [0, 28, 0, 0],
  ].entries()) {
    const length = i % 2 ? 28 : 48.22,
      pt = surround(b, p, x, z, X, Z, base, top, 0xe1d6b8);
    const strip = (
      a: number,
      c: number,
      y: number,
      Y: number,
      r: number,
      col: number,
    ) => b.quad(pt(a, y, r), pt(c, y, r), pt(c, Y, r), pt(a, Y, r), col);
    if (i % 2) b.tri(pt(0, top), pt(14, top + 1.48), pt(28, top), metal);
    strip(0, length, base, top - 5, 0.04, 0xa4846d);
    strip(0, length, top - 2.67, top, 0.04, metal);
    const n = i % 2 ? 6 : 10;
    for (let k = 0; k <= n; k++) {
      const a = (k * length) / n;
      member(b, pt(a, base, 0.12), pt(a, top, 0.12), 0.36, 0.4, cream);
      if (!k) continue;
      const l = ((k - 1) * length) / n + 0.24,
        r = a - 0.24;
      strip(l, r, top - 2.34, top - 0.47, 0.086, 0x405966);
      strip(l, r, top - 1.42, top - 1.34, 0.1, 0x93a4a4);
      if (detail)
        for (let m = 1; m < 6; m++) {
          const u = l + ((r - l) * m) / 6;
          strip(u - 0.032, u + 0.032, top - 2.34, top - 0.47, 0.1, 0xb3b6aa);
        }
      if (i === 3 && k === 5) {
        strip(l, r, base, top - 4.1, 0.08, iron);
        strip(l + 0.1, r - 0.1, base, top - 4.26, 0.105, 0x69847e);
        if (detail)
          for (let m = 1; m < 19; m++)
            strip(
              l + 0.1,
              r - 0.1,
              top - 4.29 - 0.24 * m,
              top - 4.26 - 0.24 * m,
              0.118,
              iron,
            );
        member(
          b,
          pt(l, top - 4, 0.51),
          pt(r, top - 4, 0.51),
          1.24,
          0.14,
          cream,
        );
      }
    }
    member(b, pt(0, top, 0.32), pt(length, top, 0.32), 0.25, 0.25, iron);
  }
  for (const side of [-1, 1]) {
    const roof = (x: number, v: number, h = 0) =>
      p(x, 14 + side * v, top + 1.52 - v * 0.105 + h);
    b.quad(
      roof(-0.45, 0),
      roof(48.55, 0),
      roof(48.55, 14.46),
      roof(-0.45, 14.46),
      0x92afb3,
    );
    for (const x of plan.lights) {
      for (const [w, h, col] of [
        [0.66, 0.042, iron],
        [0.54, 0.088, 0xd1e4df],
      ]) {
        b.quad(
          roof(x - w, 2, h),
          roof(x + w, 2, h),
          roof(x + w, 9.24, h),
          roof(x - w, 9.24, h),
          col,
        );
      }
      if (detail)
        for (const v of [2, 5.62, 9.24])
          member(
            b,
            roof(x - 0.64, v, 0.1),
            roof(x + 0.64, v, 0.1),
            0.072,
            0.061,
            0x87a5a9,
          );
    }
  }
  member(
    b,
    p(-0.46, 14, top + 1.55),
    p(48.56, 14, top + 1.55),
    0.45,
    0.15,
    metal,
  );
  const annexTop = high + 0.88;
  for (const [x, z, X, Z] of [
    [-0.94, 26, -0.94, 35],
    [-0.94, 35, 45.3, 35],
    [45.3, 35, 45.3, 28],
    [-0.94, 26, 0, 26],
  ]) {
    surround(b, p, x, z, X, Z, base, annexTop, 0xcbbb9f);
    member(b, p(x, z, annexTop), p(X, Z, annexTop), 0.23, 0.29, cream);
  }
  b.quad(
    p(-0.94, 26, annexTop),
    p(45.3, 26, annexTop),
    p(45.3, 35, annexTop),
    p(-0.94, 35, annexTop),
    0x83a292,
  );
  const entry = surround(b, p, 45.2, -3.85, 48.2, -3.85, base, annexTop, stone);
  for (const x of [45.2, 48.2])
    surround(b, p, x, -3.85, x, 0, base, annexTop, stone);
  b.quad(
    entry(0, annexTop),
    entry(3, annexTop),
    p(48.2, 0, annexTop),
    p(45.2, 0, annexTop),
    cream,
  );
}

function yard(b: Batch, net: Network, detail: boolean) {
  const { p, w } = frame(plan.court.ring, 7, 1),
    d = 25.1,
    { high, low } = datum(net, plan.court.ring);
  const h = high + 0.05;
  b.quad(p(0, 0, h), p(w, 0, h), p(w, d, h), p(0, d, h), 0x67877a);
  const at = (x: number, z: number, y = 0.024) =>
    p(w / 2 + x, d / 2 + z, h + y);
  const white = 0xdddcca;
  for (const [x, z, X, Z] of [
    [0, 0, w, 0],
    [w, 0, w, d],
    [w, d, 0, d],
    [0, d, 0, 0],
  ]) {
    const pt = surround(b, p, x, z, X, Z, low - 1, h, stone);
    const l = Math.hypot(X - x, Z - z);
    member(b, pt(0, h), pt(l, h), 0.23, 0.26, cream);
    member(b, pt(0, h + 3.65), pt(l, h + 3.65), 0.058, 0.064, iron);
    const n = Math.ceil(l / 3.3);
    for (let i = 0; i < n; i++) {
      const a = (i * l) / n;
      member(b, pt(a, h), pt(a, h + 3.65), 0.085, 0.087, iron);
      if (detail)
        for (let k = 1; k < 7; k++)
          b.beam(
            pt(a + (k * l) / n / 7, h),
            pt(a + (k * l) / n / 7, h + 3.65),
            0.013,
            iron,
          );
    }
  }
  const line = (x: number, z: number, X: number, Z: number, col = white) =>
    member(b, at(x, z), at(X, Z), 0.093, 0.015, col);
  for (const s of [-1, 1]) {
    line(-20, 10 * s, 20, 10 * s);
    line(20 * s, -10, 20 * s, 10);
    for (const side of [-1, 1]) {
      member(
        b,
        at(s * 20, side * 1.5, 0),
        at(s * 20, side * 1.5, 2),
        0.098,
        0.097,
        white,
      );
      if (detail)
        for (let k = 0; k < 5; k++)
          member(
            b,
            at(s * 20, side * 1.5, k * 0.4),
            at(s * 20, side * 1.5, k * 0.4 + 0.2),
            0.1,
            0.1,
            0xbf4737,
          );
      line(9 * s, side * 4.5, -9 * s, side * 4.5, 0xd6ba83);
    }
    line(9 * s, -4.5, 9 * s, 4.5, 0xd6ba83);
    member(b, at(s * 20, -1.5, 2), at(s * 20, 1.5, 2), 0.1, 0.1, white);
    for (let j = 0; j < 20; j++) {
      const v = (j * Math.PI) / 20,
        u = ((j + 1) * Math.PI) / 20;
      line(
        s * (20 - 6 * Math.sin(v)),
        6 * Math.cos(v),
        s * (20 - 6 * Math.sin(u)),
        6 * Math.cos(u),
      );
      line(
        s * 3 * Math.cos(v),
        s * 3 * Math.sin(v),
        s * 3 * Math.cos(u),
        s * 3 * Math.sin(u),
      );
    }
  }
  line(0, -10, 0, 10);
}
// The 1-storey footprint is the podium. Higher OSM parts share its datum.
// On shared edges emit only the exposed portion of the taller face.
function classrooms(b: Batch, net: Network, detail: boolean) {
  const datumRing = plan.school[0].ring,
    { low, high } = datum(net, datumRing),
    base = high - 0.38,
    podium = base + datumRing[0] / 10;
  const outlines = plan.school.map(({ ring }) => {
    const corners: Vector2[] = [];
    for (let i = 1; i < ring.length; i += 2)
      corners.push(new Vector2(ring[i] / 10, ring[i + 1] / 10));
    if (ShapeUtils.isClockWise(corners)) corners.reverse();
    return corners;
  });
  const key = (a: Vector2, d: Vector2) => [a.x, a.y, d.x, d.y].join(",");
  const adjacent = new Map<string, number>();
  outlines.forEach((v, i) => {
    if (i)
      v.forEach((a, j) =>
        adjacent.set(
          key(a, v[(j + 1) % v.length]),
          base + plan.school[i].ring[0] / 10,
        ),
      );
  });
  for (const [index, { ring, dots }] of plan.school.entries()) {
    const corners = outlines[index],
      top = base + ring[0] / 10;
    const roof = corners.map((v) => [v.x, top, v.y] as V);
    for (const [a, d, c] of ShapeUtils.triangulateShape(corners.slice(), [])) {
      // Rounding OSM vertices to decimetres can put three roof points in line.
      const ab = corners[d].clone().sub(corners[a]);
      const ac = corners[c].clone().sub(corners[a]);
      if (Math.abs(ab.cross(ac)) > 0.001)
        b.tri(roof[a], roof[d], roof[c], ring[0] === 93 ? 0x5c514e : 0x706058);
    }
    corners.forEach((a, j) => {
      const d = corners[(j + 1) % corners.length],
        w = a.distanceTo(d),
        bottom = index ? (adjacent.get(key(d, a)) ?? podium) : low - 0.7;
      if (bottom >= top || w < 0.04) return;
      const dx = (d.x - a.x) / w,
        dz = (d.y - a.y) / w;
      const pt = (s: number, h: number, r: number): V => [
        a.x + dx * s + dz * r,
        h,
        a.y + dz * s - dx * r,
      ];
      const band = (
        l: number,
        r: number,
        h: number,
        H: number,
        x: number,
        col: number,
      ) => b.quad(pt(l, h, x), pt(r, h, x), pt(r, H, x), pt(l, H, x), col);
      band(0, w, bottom, top, 0, ring[0] === 93 ? 0xdec6aa : 0xe9d8bd);
      if (!index) {
        band(0, w, bottom, base + 0.24, 0.025, 0xb39f89);
        if (w > 12) {
          for (let k = 0; k < Math.floor(w / 3.3); k++) {
            band(
              0.61 + k * 3.3,
              2.52 + k * 3.3,
              Math.max(low, base - 3),
              base - 0.57,
              0.06,
              0x596062,
            );
          }
        }
      }
      if (w > 0.65)
        member(
          b,
          pt(0, top + 0.11, 0),
          pt(w, top + 0.11, 0),
          0.24,
          0.32,
          cream,
        );
      if (w < 1.53) return;
      const count = Math.floor(w / 1.53);
      for (let h = top - 2.43; h > Math.max(base, bottom); h -= 3.1) {
        band(0.12, w - 0.12, h - 0.12, h + 1.79, 0.038, iron);
        for (let n = 0; n < count; n++) {
          const x = (w * (n + 0.5)) / count;
          const glass = b.xyz.length;
          band(x - 0.65, x + 0.65, h, h + 1.6, 0.062, 0x486062);
          b.glazing.pane(glass, dx, dz);
          if (detail) band(x - 0.028, x + 0.028, h, h + 1.6, 0.102, 0xb7c1bd);
        }
        if (detail)
          member(
            b,
            pt(0.03, h + 1.8, 0.22),
            pt(w - 0.03, h + 1.8, 0.22),
            0.58,
            0.12,
            cream,
          );
      }
    });
    for (let j = 0; j < dots.length; j += 2) {
      const x = dots[j] / 10,
        z = dots[j + 1] / 10;
      const p = (u: number, v: number, h: number): V => [
        x + u * 0.938 - v * 0.347,
        top + h,
        z + u * 0.347 + v * 0.938,
      ];
      if (detail)
        member(b, p(-0.56, 0, 0.09), p(0.56, 0, 0.09), 1.12, 0.2, 0xa99889);
      b.quad(
        p(-0.45, -0.45, 0.2),
        p(0.45, -0.45, 0.2),
        p(0.45, 0.45, 0.2),
        p(-0.45, 0.45, 0.2),
        0xc1cfcd,
      );
    }
  }
}
export function buildSouth(b: Batch, net: Network, detail: boolean) {
  plan.homes.forEach((_, i) => terrace(b, net, i, detail));
  hall(b, net, detail);
  yard(b, net, detail);
  classrooms(b, net, detail);
}

// Anti-alias seams in metres. Only the two roof materials carry these colours.
export const southShader = `
if(abs(street.y-220.)<60. && street.x>8. && street.x<84.){
  bool tile=distance(vColor.rgb,vec3(.546,.1195,.0545))<.003;
  bool sheet=distance(vColor.rgb,vec3(.2874,.4287,.4508))<.003;
  if(tile || sheet){
    vec2 d=gcPosition.xz-(tile?vec2(45809.7,11488.9):vec2(45810.6,11526.4));
    vec2 a=tile?vec2(.975,.222):vec2(.939,.345);
    vec2 uv=vec2(dot(d,a),dot(d,vec2(-a.y,a.x)))/(tile?vec2(.208,.346):vec2(.32,1.8));
    float mask=1.-smoothstep(.24,1.,length(fwidth(uv)));
    float roll=cos(6.2831853*uv.x);
    float seam=1.-smoothstep(.02,.11+fwidth(uv.y),fract(uv.y));
    diffuseColor.rgb*=.91+.15*grain+mask*(.13*roll-.22*seam+.1*hash2(floor(uv)));
  }
}
`;
