import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import {
  diegoPoint,
  diegoFrame,
  diegoStations,
  diegoLip,
  diegoMarks,
  diegoOpening,
  diegoSlab,
} from "../../core/diego.ts";
import {
  paradaLip,
  paradaStations,
  paradaCentre,
  paradaMarks,
  paradaOpening,
  paradaRow,
} from "../../core/parada.ts";
import type { Mark } from "../../core/markings.ts";
import { blend, ease } from "../../core/profile.ts";
import { flights } from "../../core/diego.json";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import { streetPole } from "./street-pole.ts";

export const diegoFinish = `
    if(gcPosition.x>46208. && gcPosition.x<46265. && gcPosition.z>10568. && gcPosition.z<10739.){
      vec2 m=gcPosition.xz-vec2(46231.6,10683.4);
      vec2 p=vec2(dot(m,vec2(.165085,-.98628)),dot(m,vec2(.98628,.165085)));
      bool asphalt=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
      bool stripe=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
      if(abs(p.y)<10.5 && (asphalt||stripe)){
        float bands=abs(p.y-(p.x>42.5?.319+.004*p.x:.3675+.00304*p.x));
        float tread=abs(abs(bands-2.59)-.78);
        float stain=gcNoise(p*vec2(.5,.91));
        float rubber=1.-smoothstep(.068,.46,tread+.09*(stain-.55));
        float activity=smoothstep(-52.,-38.,p.x)*(1.-smoothstep(103.,114.,p.x));
        float pullIn=smoothstep(49.,64.,p.x)*(1.-smoothstep(77.,96.,p.x));
        rubber=max(rubber,pullIn*(1.-smoothstep(.07,.53,abs(abs(p.y+5.25)-1.02))));
        if(asphalt){
          float parking=smoothstep(5.3,6.6,bands);
          float runoff=gcNoise(p*vec2(.17,4.2))*.52+grain*.19+stain*.29;
          float puddle=smoothstep(.55,.79,.64*stain+.36*runoff);
          diffuseColor.rgb*=1.-activity*(rubber*(.085+.123*runoff)+parking*puddle*.37);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.192,.135,.086),activity*parking*.32*runoff);
        }else{
          float chip=gcNoise(p*16.)*.44+grain*.33+stain*.23;
          float flake=smoothstep(.58,.8,chip+.088*rubber);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.081,.081,.086),.075+.61*flake+.12*rubber);
        }
      }
    }
`;

export const diegoWalls = [
  [462149, 107012],
  [462174, 106858],
  [462180, 106824],
  [462185, 106793],
  [462211, 106629],
];
const wall = diegoWalls.map(([x, z]) => diegoFrame({ x: x / 10, z: z / 10 }));
function wallLine(u: number) {
  for (let j = 1; j < wall.length; j++) {
    const a = wall[j - 1],
      b = wall[j];
    if (u <= b.u) return blend(a.q, b.q, (u - a.u) / (b.u - a.u));
  }
  return wall.at(-1)!.q;
}
type Position = (u: number, q: number, h?: number) => V;
function schoolFence(b: Batch, props: Batch, pos: Position) {
  const blue = 0x326875,
    ivory = 0xe6d7bd;
  const point = (u: number, h: number, lift = 0) =>
    pos(u, wallLine(u) + lift, h);
  for (let i = 1; i < wall.length; i++) {
    const start = wall[i - 1].u,
      end = wall[i].u;
    const gate = i === 3;
    const n = gate ? 2 : Math.ceil((end - start) / 2.79);
    for (let j = 0; j < n; j++) {
      const u = blend(start, end, j / n),
        v = blend(start, end, (j + 1) / n);
      const y = gate ? 0.18 : 1.04;
      b.quad(
        point(u, -1.2),
        point(v, -1.2),
        point(v, y),
        point(u, y),
        0xc4a783,
      );
      member(props, point(u, y), point(v, y), 0.27, 0.1, ivory);
      for (const h of [y + 0.12, 2.1])
        member(props, point(u, h), point(v, h), 0.062, 0.07, blue);
      if (gate) member(props, point(u, y), point(v, 2.06), 0.039, 0.044, blue);
      const rails = Math.ceil((v - u) / 0.145);
      for (let k = 1; k < rails; k++) {
        const t = blend(u, v, k / rails);
        member(props, point(t, y), point(t, 2.12), 0.032, 0.03, blue);
      }
      if (!gate || !j)
        member(props, point(u, 0.09), point(u, 2.26), 0.26, 0.24, ivory);
      if (gate || j === n - 1)
        member(props, point(v, 0.09), point(v, 2.26), 0.1, 0.11, blue);
    }
  }
  // Narrow canopy over the two gate leaves. Placement and detailing
  // are interpretive. The two jambs use the vertices of the mapped wall.
  const l = wall[2].u - 0.24,
    r = wall[3].u + 0.24;
  member(props, point(l, 2.57), point(r, 2.57), 1.52, 0.14, ivory);
  for (const u of [l, r])
    member(props, point(u, 0.1), point(u, 2.55), 0.18, 0.18, blue);
  for (let i = 0; i < 6; i++)
    member(
      props,
      point(l, 2.66, -0.61 + i * 0.25),
      point(r, 2.66, -0.61 + i * 0.25),
      0.225,
      0.052,
      0x547479,
    );
  const patio = (u: number, d: number) => pos(u, wallLine(u) - d, 0.14);
  for (let k = 0; k < 8; k++)
    b.quad(
      patio(l, k),
      patio(r, k),
      patio(r, k + 1),
      patio(l, k + 1),
      0xc8b59f,
    );
}

export function paintDiego(
  b: Batch,
  pos: Position,
  own: (u: number, q: number) => boolean,
  cross: number,
  lipAt: (u: number, side: number) => number,
  marks: (Mark & { yellow?: boolean })[],
) {
  // Kerb warning tiles have a small, raised stud pattern and a drop
  // under each entrance. Only the continuous wedge affects the tyre.
  for (const side of [-1, 1]) {
    const lip = lipAt(cross, side);
    if (!own(cross, lip)) continue;
    for (let k = 0; k < 44; k++)
      for (let j = 0; j < 7; j++) {
        const x = (k - 21.5) * 0.0785,
          q = 0.27 + j * 0.078;
        const stud = (u: number, d: number, h: number) =>
          pos(cross + x + u, lip + side * (q + d), diegoSlab(x, q + d) + h);
        b.quad(
          stud(-0.017, 0, 0.009),
          stud(0, -0.017, 0.009),
          stud(0.017, 0, 0.009),
          stud(0, 0.017, 0.009),
          0xe2a273,
        );
      }
  }
  paintStrokes(b, pos, own, marks);
}
export function paintStrokes(
  b: Batch,
  pos: Position,
  own: (u: number, q: number) => boolean,
  marks: (Mark & { yellow?: boolean })[],
) {
  // Project all four corners of each short paint segment onto the crown.
  for (const {
    a: [x, z],
    b: [X, Z],
    width,
    yellow,
  } of marks) {
    if (!own((x + X) / 2, (z + Z) / 2)) continue;
    const l = Math.hypot(X - x, Z - z),
      n = Math.ceil(l / 0.56);
    const mark = (j: number, s: number) =>
      pos(
        blend(x, X, j / n) - (s * width * (Z - z)) / (2 * l),
        blend(z, Z, j / n) + (s * width * (X - x)) / (2 * l),
        0.016,
      );
    for (let j = 0; j < n; j++)
      b.quad(
        mark(j, -1),
        mark(j + 1, -1),
        mark(j + 1, 1),
        mark(j, 1),
        yellow ? 0xdeac40 : 0xede8d6,
      );
  }
}

export function diegoScene(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  road: number,
  parada = false,
) {
  const diegoStationsHere = parada ? paradaStations : diegoStations;
  const lipAt = parada ? paradaLip : diegoLip;
  const opening = parada ? paradaOpening : diegoOpening;
  const marks: (Mark & { yellow?: boolean })[] = parada
    ? paradaMarks
    : diegoMarks;
  const cross = parada ? paradaRow.u : 0;
  const centre = parada ? paradaCentre : (x: number) => 0.3675 + 0.00304 * x;
  const own = (u: number, q: number) => {
    const p = diegoPoint(u, q);
    return inside(p.x, p.z);
  };
  const pos: Position = (u, q, h = 0) => {
    const { x, z } = diegoPoint(u, q);
    return [x, net.height(x, z) + h, z];
  };
  if (!parada && own(0, -13.6)) schoolFence(b, props, pos);
  // The two sides of the crown are meshed independently. At each
  // junction only the pavement stops, keeping the driving surface intact.
  for (let j = 1; j < diegoStationsHere.length; j++) {
    const u = diegoStationsHere[j - 1],
      v = diegoStationsHere[j],
      mid = (u + v) / 2;
    if (!own(mid, 0)) continue;
    for (const s of [-1, 1]) {
      const edge = (x: number) => lipAt(x, s);
      const band = (x: number, k: number) =>
        pos(x, blend(centre(x), edge(x), k / 9));
      for (let k = 0; k < 9; k++)
        b.quad(band(u, k), band(v, k), band(v, k + 1), band(u, k + 1), road);
      if (opening(mid, s)) continue;
      const breadth = (x: number) => {
        if (parada) {
          const back =
            s > 0
              ? blend(11.84, 10.48, ease(x, 83, 91))
              : blend(9.64, 11.67, ease(x, 78, 87));
          const w = blend(
            2.1,
            back - s * edge(x),
            ease(x, 46, 53) * ease(x, 114, 106),
          );
          return Math.max(0.96, w);
        }
        const baseline = s > 0 ? 11.51 + 0.0029 * x : -wallLine(x);
        const back = blend(
          s * edge(x) + 2.1,
          baseline,
          s > 0
            ? ease(x, -49, -44) * ease(x, 39, 34)
            : ease(x, -21.65, -18.3) * ease(x, 21, 18),
        );
        return Math.max(0.94, back - s * edge(x));
      };
      const at = (x: number, d: number, h: number) => {
        const depth = d < 0 ? breadth(x) : d;
        return pos(x, edge(x) + s * depth, diegoSlab(x - cross, depth) + h);
      };
      const course = (
        a: number,
        c: number,
        h: number,
        H: number,
        col: number,
        pave = false,
      ) => {
        b.quad(at(u, a, h), at(v, a, h), at(v, c, H), at(u, c, H), col);
        if (pave)
          b.pavement.panel(
            b.xyz.length,
            -2,
            u,
            v,
            a,
            a,
            c < 0 ? breadth(v) : c,
            c < 0 ? breadth(u) : c,
          );
      };
      course(0, 0, -0.26, -0.013, 0x756e66);
      course(0, 0.026, -0.013, 0, 0xd4cab9);
      course(
        0.026,
        0.178,
        0,
        0,
        Math.floor(mid * 1.6) % 2 ? 0xb9ac9d : 0xc9bdab,
      );
      course(0.178, 0.208, 0, 0, 0x857867);
      const tactile = Math.abs(mid - cross) < 1.76;
      if (tactile) course(0.208, 0.808, 0, 0, 0xad6c50, true);
      const left = tactile ? 0.808 : 0.208;
      if (breadth(mid) > 2) {
        course(left, 1.52, 0, 0, 0xccc1aa, true);
        course(1.52, -1, 0, 0, 0xbfb5a4, true);
      } else course(left, -1, 0, 0, 0xbfb5a4, true);
      course(-1, -1, 0, -1.27, 0x968471);
    }
  }
  paintDiego(b, pos, own, cross, lipAt, marks);
  for (const [u, s] of parada
    ? [
        [53, -1],
        [64.89, 1],
        [84, -1],
        [90.13, 1],
        [104, -1],
      ]
    : [
        [-36, -1],
        [-12.32, 1],
        [2.65, 1],
        [21, -1],
        [32, 1],
      ]) {
    const q = lipAt(u, s) + s * 0.49;
    if (!own(u, q)) continue;
    const [x, y, z] = pos(u, q, diegoSlab(u - cross, 0.49));
    posts.push({ x, z, radius: 0.1, fixture: "lamp" });
    streetPole(
      props,
      (d, h, along = 0) => {
        const a = diegoPoint(u + along, q - d * s);
        return [a.x, y + h, a.z];
      },
      2.74,
      8.05,
      0.1,
    );
  }
}

// Subdivide the actual imported footprint. Splitting each triangle keeps
// the small re-entrant corner of the school and avoids bridging empty space.
type RoofVertex = { u: number; q: number };
const cut = (
  path: RoofVertex[],
  axis: "u" | "q",
  limit: number,
  sign: number,
) => {
  const result: RoofVertex[] = [];
  let a = path.at(-1)!;
  for (const p of path) {
    const t = sign * (p[axis] - limit),
      s = sign * (a[axis] - limit);
    if ((t > 0 && s < 0) || (t < 0 && s > 0)) {
      const f = s / (s - t);
      result.push({ u: blend(a.u, p.u, f), q: blend(a.q, p.q, f) });
    }
    if (t >= 0) result.push(p);
    a = p;
  }
  return result;
};
export function diegoRoof(
  b: Batch,
  raw: number[],
  triangles: number[][],
  top: number,
  near: boolean,
) {
  if (raw[1] !== 461857 || raw[2] !== 106624) return false;
  const roof = flights[0].roof;
  const outline = Array.from({ length: (raw.length - 1) / 2 }, (_, i) =>
    diegoFrame({ x: raw[2 * i + 1] / 10, z: raw[2 * i + 2] / 10 }),
  );
  const height = (q: number) =>
    0.072 +
    Math.max(
      0,
      Math.min(
        (q + 48.75) / 3.86,
        (roof.eaves - q) / (roof.eaves - roof.ridge),
      ),
    ) *
      1.03;
  const v = ({ u, q }: RoofVertex, h = 0): V => {
    const p = diegoPoint(u, q);
    return [p.x, top + height(q) + h, p.z];
  };
  for (const ix of triangles) {
    let parts = [ix.map((i) => outline[i])];
    for (const [axis, values] of [
      ["u", [roof.corner, roof.step]],
      ["q", [roof.ridge, roof.eaves, roof.dark, roof.notch!]],
    ] as const)
      for (const at of values)
        parts = parts
          .flatMap((path) => [cut(path, axis, at, 1), cut(path, axis, at, -1)])
          .filter((p) => p.length > 2);
    for (const path of parts) {
      const u = path.reduce((sum, p) => sum + p.u, 0) / path.length;
      const q = path.reduce((sum, p) => sum + p.q, 0) / path.length;
      const col =
        q < roof.ridge
          ? 0xf9f8ee
          : q < roof.eaves
            ? 0xb5c6cf
            : q < roof.dark || (q < roof.notch! && u < roof.step)
              ? 0xa44b3b
              : u < roof.corner
                ? 0xe9ce99
                : 0x57595a;
      for (let j = 2; j < path.length; j++)
        b.tri(v(path[0]), v(path[j - 1]), v(path[j]), col);
    }
  }
  for (const [i, p] of outline.entries()) {
    const end = outline[(i + 1) % outline.length];
    const edge = [p, end].sort((a, b) => a.q - b.q);
    for (const q of [roof.eaves, roof.ridge]) {
      if (edge[0].q < q && edge.at(-1)!.q > q)
        edge.splice(1, 0, {
          q,
          u: blend(p.u, end.u, (q - p.q) / (end.q - p.q)),
        });
    }
    for (let j = 1; j < edge.length; j++) {
      const a = edge[j - 1],
        c = edge[j],
        base = (p: RoofVertex) => v(p, -height(p.q) - 0.09);
      b.quad(base(a), base(c), v(c), v(a), 0xd3c2a8);
      member(b, v(a), v(c), 0.13, 0.14, 0xe6dbca);
    }
  }
  const strip = (
    a: number,
    q: number,
    d: number,
    Q: number,
    h: number,
    w: number,
    col: number,
  ) => member(b, v({ u: a, q }, h), v({ u: d, q: Q }, h), w, 0.045, col);
  strip(-7.73, roof.ridge, 13.07, roof.ridge, 0.036, 0.235, 0xf6f5ee);
  if (near) {
    for (let u = -7.28; u <= 12.86; u += 0.52) {
      strip(u, -48.52, u, roof.ridge, 0.025, 0.048, 0xcacdd2);
      strip(u, roof.ridge, u, roof.eaves, 0.025, 0.044, 0x82949d);
    }
    for (const q of [-26.1, -23.4])
      strip(3.6, q, 6.17, q, 0.14, 0.12, 0xc2b598);
    strip(3.6, -24.75, 6.17, -24.75, 0.09, 2.65, 0xcb9276);
  }
  return true;
}

// The three nine-storey blocks share a street line. Floor count, widths,
// and grade come from the map. Bay spacing, blinds and finishes are visual
// variants, with a continuous sill, a recessed entrance and shaded glazing.
export function diegoFront(
  b: Batch,
  raw: number[],
  w: number,
  top: number,
  ground: number,
  sign: number,
  f: Position,
  near: boolean,
) {
  const index = [462459, 462423, 462387, 462568].indexOf(raw[1]);
  if (index < 0 || w < 20 || w > 22) return false;
  const at = (u: number, y: number, d = 0) => f(u, y, sign * d);
  const [x, , z] = at(w / 2, top);
  if (Math.abs(diegoFrame({ x, z }).q - (index === 3 ? 11.82 : 11.45)) > 0.13)
    return false;
  const panel = (
    a: number,
    c: number,
    h: number,
    H: number,
    d: number,
    col: number,
  ) => b.quad(at(a, h, d), at(c, h, d), at(c, H, d), at(a, H, d), col);
  const band = (
    l: number,
    r: number,
    y: number,
    d: number,
    D: number,
    col: number,
  ) => b.quad(at(l, y, d), at(r, y, d), at(r, y, D), at(l, y, D), col);
  const post = (
    u: number,
    y: number,
    h: number,
    d: number,
    D: number,
    col: number,
  ) => b.quad(at(u, y, d), at(u, y, D), at(u, h, D), at(u, h, d), col);
  const base = top - 27.9;
  const plaster = [0xdac6a0, 0xdbc0aa, 0xdfc396, 0xd4bea1][index],
    facing = [0xa85d4d, 0xc78766, 0xb55a45, 0xa86049][index];
  const ledge = 0xefe3d0,
    iron = 0x3e4947;
  panel(0, w, ground, top, 0.023, plaster);
  panel(0, w, ground, base + 3.1, 0.059, 0x92867e);
  for (const u of [0, w * 0.5 - 0.51, w - 1.02])
    panel(u, u + 1.02, base + 3.1, top, 0.056, facing);
  for (let i = 0; i < 9; i++) {
    const h = base + i * 3.1;
    panel(0, w, h + 2.88, h + 3.1, 0.119, ledge);
    band(0, w, h + 2.88, 0.026, 0.119, 0x9d8b76);
    band(0, w, h + 3.1, 0.026, 0.119, 0xccc1b2);
    for (let j = 0; j < 6; j++) {
      const c = w * ((j + 0.5) / 6);
      const entrance = i === 0 && j === 2;
      const r = entrance ? 1.26 : j % 3 === 1 ? 1.31 : 0.864;
      const lo = entrance ? ground : h + 0.86,
        hi = h + 2.42;
      const l = c - r,
        R = c + r;
      const seed = (i * 41 + j * 7 + index * 17) % 19;
      panel(l - 0.105, R + 0.105, lo - 0.105, hi + 0.09, 0.08, iron);
      const off = b.xyz.length;
      panel(
        l,
        R,
        lo,
        hi,
        0.089,
        entrance
          ? 0x293533
          : [0x455462, 0x39464d, 0x596a70, 0x4f5655][seed % 4],
      );
      const a = at(l, hi),
        d = at(R, hi);
      if (b.xyz.length - off === 18)
        b.glazing.pane(off, (d[0] - a[0]) / (2 * r), (d[2] - a[2]) / (2 * r));
      if (!near) continue;
      for (const m of [l, R]) {
        post(m, lo, hi, 0.081, 0.217, 0xab9e8d);
        panel(m - 0.047, m + 0.047, lo, hi, 0.22, ledge);
      }
      panel(c - 0.032, c + 0.032, lo, hi, 0.116, 0xbdb7a5);
      if (entrance) {
        band(l - 0.46, R + 0.46, hi + 0.21, 0.068, 0.78, 0x766551);
        panel(l - 0.46, R + 0.46, hi + 0.21, hi + 0.36, 0.78, 0xdfd2bd);
        panel(R + 0.18, R + 0.39, base + 1.19, base + 1.61, 0.14, iron);
        for (let n = 0; n < 5; n++)
          panel(
            R + 0.21,
            R + 0.36,
            base + 1.24 + 0.055 * n,
            base + 1.27 + 0.055 * n,
            0.15,
            0xc4bda9,
          );
        for (const m of [c - 0.12, c + 0.12])
          member(
            b,
            at(m, base + 0.9, 0.179),
            at(m, base + 1.44, 0.179),
            0.045,
            0.044,
            0xd1bb93,
          );
        continue;
      }
      band(l - 0.12, R + 0.12, lo, 0.089, 0.261, ledge);
      panel(l - 0.12, R + 0.12, lo - 0.079, lo, 0.261, 0xdad1c0);
      band(l, R, hi, 0.089, 0.22, 0x85796c);
      const blind = seed === 0 ? 1.53 : 0.095 + 0.071 * (seed % 7);
      panel(l, R, hi - blind, hi, 0.135, seed % 2 ? 0xa9aea2 : 0xbdb4a1);
      for (let k = 1; k < blind / 0.098; k++)
        panel(l, R, hi - k * 0.098, hi - k * 0.098 + 0.013, 0.138, 0x88887d);
      if (i === 0 || j % 3 === 1) {
        for (const m of [lo + 0.023, lo + 0.454])
          member(b, at(l, m, 0.314), at(R, m, 0.314), 0.032, 0.034, iron);
        for (let m = l; m <= R; m += 0.234)
          member(
            b,
            at(m, lo, 0.314),
            at(m, lo + 0.46, 0.314),
            0.019,
            0.02,
            iron,
          );
      }
    }
  }
  return true;
}
