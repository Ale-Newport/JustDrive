import * as T from "three";
import { windscreenProfile } from "../../core/body.ts";
import { cars } from "../../core/vehicle.ts";
import { coachSkin, cowl, fieldNormal, type P } from "./coach-skin.ts";

const mix = T.MathUtils.lerp;
const smooth = T.MathUtils.smoothstep;
const unit = (n: number[]): P => {
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
};
const mean = (a: P, b: P) => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
export type Node = { p: P; n: P; c?: number };
type Chart = (u: number, v: number) => P;

// Smooth sheets grouped by finish. Every vertex carries the normal of the
// surface it was sampled from. The paint also carries a baked shade.
export class Sheets {
  private parts = new Map<
    T.Material,
    { p: number[]; n: number[]; c: number[]; i: number[] }
  >();
  grid(m: T.Material, nodes: Node[][]) {
    let part = this.parts.get(m);
    if (!part) this.parts.set(m, (part = { p: [], n: [], c: [], i: [] }));
    const { p, n, c, i } = part,
      base = p.length / 3,
      stride = nodes[0].length;
    for (const row of nodes)
      for (const v of row) {
        p.push(...v.p);
        n.push(...v.n);
        const k = v.c ?? 1;
        c.push(k, k, k);
      }
    const tri = (a: number, b: number, d: number) => {
      const A = 3 * a,
        B = 3 * b,
        D = 3 * d;
      const ux = p[B] - p[A],
        uy = p[B + 1] - p[A + 1],
        uz = p[B + 2] - p[A + 2],
        vx = p[D] - p[A],
        vy = p[D + 1] - p[A + 1],
        vz = p[D + 2] - p[A + 2];
      const x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      if (x * x + y * y + z * z < 1e-18) return;
      // Face the triangle like its normals, so that both sides shade right.
      const s =
        x * (n[A] + n[B] + n[D]) +
        y * (n[A + 1] + n[B + 1] + n[D + 1]) +
        z * (n[A + 2] + n[B + 2] + n[D + 2]);
      if (s < 0) i.push(a, d, b);
      else i.push(a, b, d);
    };
    for (let j = 1; j < nodes.length; j++)
      for (let k = 1; k < stride; k++) {
        const q = base + j * stride + k;
        tri(q - stride - 1, q - stride, q);
        tri(q - stride - 1, q, q - 1);
      }
  }
  // Parametric patch with normals from the partial derivatives, turned away
  // from `inside`.
  chart(
    m: T.Material,
    us: number[],
    vs: number[],
    fn: Chart,
    inside: P | ((p: P) => P) = [0, 0.55, 0],
    shade?: (u: number, v: number) => number,
  ) {
    this.grid(
      m,
      vs.map((v) =>
        us.map((u) => {
          const p = fn(u, v);
          return { p, n: slope(fn, u, v, p, inside), c: shade?.(u, v) };
        }),
      ),
    );
  }
  // A shut line: a groove that fades into the paint on both sides, so it
  // thins out with the distance instead of breaking up.
  seam(m: T.Material, path: Node[], width = 0.0085, dark = 0.06) {
    const rows: Node[][] = [[], [], [], []];
    path.forEach(({ p, n, c = 1 }, j) => {
      const a = path[Math.max(0, j - 1)].p,
        b = path[Math.min(path.length - 1, j + 1)].p;
      const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const s = unit([
        n[1] * t[2] - n[2] * t[1],
        n[2] * t[0] - n[0] * t[2],
        n[0] * t[1] - n[1] * t[0],
      ]);
      [-1, -0.32, 0.32, 1].forEach((k, r) => {
        rows[r].push({
          p: [0, 1, 2].map(
            (i) => p[i] + s[i] * k * width + n[i] * (r % 3 ? 0.0026 : 0.0016),
          ) as P,
          n,
          c: r % 3 ? c * dark : c,
        });
      });
    });
    this.grid(m, rows);
  }
  meshes() {
    return [...this.parts].map(([m, { p, n, c, i }]) => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
      if ((m as T.MeshStandardMaterial).vertexColors)
        g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      return new T.Mesh(g, m);
    });
  }
}
function slope(
  fn: Chart,
  u: number,
  v: number,
  p: P,
  inside: P | ((p: P) => P),
): P {
  const e = 0.004;
  const a = fn(u - e, v),
    b = fn(u + e, v),
    c = fn(u, v - e),
    d = fn(u, v + e);
  const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
  const n = unit([
    x[1] * y[2] - x[2] * y[1],
    x[2] * y[0] - x[0] * y[2],
    x[0] * y[1] - x[1] * y[0],
  ]);
  const o = typeof inside === "function" ? inside(p) : inside;
  const k = n[0] * (p[0] - o[0]) + n[1] * (p[1] - o[1]) + n[2] * (p[2] - o[2]);
  return k < 0 ? [-n[0], -n[1], -n[2]] : n;
}
export const steps = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const axis = (p: P): P => [0, 0.55, T.MathUtils.clamp(p[2], -1.4, 1.4)];

export type Finish = {
  paint: T.Material;
  glass: T.Material;
  black: T.Material;
  cladding: T.Material;
  rim: T.Material;
  mirror: T.Material;
  indicators: T.Material[];
};

export function coachwork(
  index: number,
  out: Sheets,
  f: Finish,
  lite: boolean,
) {
  const k = coachSkin(index);
  const { scale, axles, arch, hub, foot, rear } = k;
  const spec = cars[index];
  const wagon = [10, 11, 6, 5].includes(index),
    saloon = [4, 7, 9].includes(index),
    van = index === 10,
    coupe = index === 2 || index === 7;
  // Light lost close to the ground and inside the wheel arches.
  const shade = (z: number, y: number) => {
    let c = 1 - 0.34 * smooth(0.36 - y, 0, 0.2);
    for (const a of axles) {
      const e = Math.hypot((z - a) * scale.z, (y - hub) * scale.y) - arch;
      c *= 1 - 0.3 * Math.exp(-((Math.max(0, e) / 0.024) ** 2));
    }
    return c;
  };
  const node = (sign: number, d: number, y: number, bias = 0): Node => ({
    p: k.point(sign, d, y, bias),
    n: k.normal(sign, d, y),
    c: shade(k.planZ(d), y),
  });
  const door = (sign: number, z: number, y: number, bias = 0) => {
    const d = k.atZ(z);
    return node(sign, d, Math.min(y, k.top(d)), bias);
  };
  const reach = arch / scale.z;
  // Stations along the outline. The wheel openings get their own.
  const start = k.atZ(foot + 0.02),
    close = k.atZ(rear);
  const marks = new Set<number>([0, start, close, k.length]);
  const nose = k.atZ(axles[0] - reach),
    heel = k.atZ(axles[1] + reach);
  const corner = lite ? 18 : 30;
  for (let i = 1; i < corner; i++) {
    marks.add((nose * i) / corner);
    marks.add(mix(heel, k.length, i / corner));
  }
  for (const a of axles) {
    const n = lite ? 16 : 32;
    for (let i = 0; i <= n; i++)
      marks.add(k.atZ(a - reach * Math.cos((Math.PI * i) / n)));
    // The lip of the arch is a few centimetres wide.
    for (const s of [-1, 1])
      for (const e of [0.002, 0.022, 0.046, 0.076, 0.12])
        marks.add(k.atZ(a + s * (reach + e / scale.z)));
  }
  for (const z of steps(
    axles[0] + reach + 0.18,
    axles[1] - reach - 0.18,
    lite ? 9 : 18,
  ))
    marks.add(k.atZ(z));
  const shut = windscreenProfile(index).pillar + 0.053;
  const hinge = Math.max(-0.9, axles[0] + reach + 0.1);
  for (const z of [hinge + 0.0175, shut + 0.015]) marks.add(k.atZ(z));
  const stations = [...marks]
    .sort((a, b) => a - b)
    .filter((d, i, all) => !i || d - all[i - 1] > 1e-5);
  const up: P = [0, 1, 0];
  const cap = (d: number, sign: number): P => {
    const y = k.top(d),
      p = k.point(sign, d, y);
    if (d <= start) return fieldNormal(k.bonnet, p[0], p[2]);
    if (d >= close) return fieldNormal(k.deck, p[0], p[2]);
    return up;
  };
  const crest = (sign: number, d: number): Node => ({
    p: k.point(sign, d, k.top(d)),
    n: mean(k.normal(sign, d, k.top(d)), cap(d, sign)),
  });
  const lines = lite
    ? [0, 0.05, 0.16, 0.32, 0.42, 0.5, 0.7, 1]
    : [0, 0.03, 0.08, 0.16, 0.26, 0.34, 0.4, 0.46, 0.52, 0.62, 0.8, 1];
  for (const sign of [-1, 1]) {
    out.grid(
      f.paint,
      stations.map((d) =>
        k.heights(d).map((y, j) => (j ? node(sign, d, y) : crest(sign, d))),
      ),
    );
    // Bonnet and boot lid in strips across the car.
    for (const ahead of [true, false]) {
      const field = ahead ? k.bonnet : k.deck;
      const set = stations.filter((d) => (ahead ? d <= start : d >= close));
      const z0 = k.point(1, set[0], k.top(set[0]))[2],
        z1 = k.point(1, set[set.length - 1], k.top(set[set.length - 1]))[2];
      out.grid(
        f.paint,
        set.map((d) => {
          const edge = crest(sign, d),
            [x, y, z] = edge.p;
          const step = y - field(x, z);
          return lines.map((t) => {
            if (!t) return edge;
            const X = x * (1 - t),
              bend = ahead ? (0.048 * (z - z0)) / (z1 - z0) : 0,
              Z = z - bend * (1 - (1 - t) ** 2);
            return {
              p: [X, field(X, Z) + step * (1 - t) ** 2, Z] as P,
              n: fieldNormal(field, X, Z),
            };
          });
        }),
      );
    }
  }
  const house = greenhouse(index, out, f, lite);
  for (const sign of [-1, 1]) {
    // Shoulder between the doors and the side glass.
    const ledge = stations.filter((d) => d >= start && d <= close);
    out.grid(
      f.paint,
      ledge.map((d) => {
        const edge = crest(sign, d),
          t = T.MathUtils.clamp(
            (edge.p[2] - foot - 0.048) / (rear - foot - 0.048),
            0,
            1,
          );
        return [
          { ...edge, c: 0.94 },
          { p: house.side(sign, t, 0.012, 0.001), n: up, c: 0.55 },
        ];
      }),
    );
    // Shut lines of the doors.
    const low = wagon ? 0.35 : 0.236;
    // Follow every fold of the panel, or the crease would cover the groove.
    const drop = (z: number, lean: number, from: number, to = from) => {
      const high = k.top(k.atZ(z)) - 0.002;
      return [
        high,
        ...k.heights(k.atZ(z)).filter((y) => y < high && y > to),
        to,
      ].map((y) => door(sign, z + (lean * (high - y)) / (high - from), y));
    };
    out.seam(f.paint, drop(hinge, 0.035, low));
    out.seam(f.paint, drop(shut, 0.03, low));
    const handles = [shut - 0.13];
    if (!coupe) {
      // The rear door is cut round the wheel.
      const z = van ? 1.202 : axles[1] - 0.12,
        a = axles[1],
        r = (arch + 0.062) / scale.z;
      if (van) out.seam(f.paint, drop(z - 0.03, 0.02, 0.72));
      else {
        const bend = Math.acos(T.MathUtils.clamp((a - z) / r, -1, 1));
        const elbow = hub + ((arch + 0.062) * Math.sin(bend)) / scale.y;
        const path = drop(z + 0.03, -0.03, elbow);
        for (const w of steps(bend, 0.12, lite ? 8 : 16).slice(1))
          path.push(
            door(
              sign,
              a - r * Math.cos(w),
              hub + ((arch + 0.062) * Math.sin(w)) / scale.y,
            ),
          );
        path.push(door(sign, a - r - 0.004, low));
        out.seam(f.paint, path);
      }
      handles.push(van ? shut + 0.17 : z - 0.09);
    }
    for (const z of handles) {
      // Pull handle over a shaded recess.
      const y0 = k.line(z) - (van ? 0.03 : 0.045);
      const grip =
        (w: number, h: number, high: number): Chart =>
        (u, v) =>
          k.door(
            sign,
            z + w * u,
            y0 + 0.022 * u * w * 4 + h * v,
            0.0015 + high * Math.sqrt(Math.max(0, (1 - u ** 6) * (1 - v * v))),
          );
      const us = [-1, -0.94, -0.8, 0, 0.8, 0.94, 1];
      out.grid(
        f.paint,
        [-1, -0.5, 0, 0.5, 1].map((v) =>
          [-1, -0.6, 0, 0.6, 1].map((u) => {
            const w = grip(0.115, 0.034, 0)(u, v);
            return {
              p: w,
              n: k.normal(sign, k.atZ(w[2]), w[1]),
              c: 1 - 0.72 * (1 - u * u) * (1 - v * v),
            };
          }),
        ),
      );
      out.chart(
        f.paint,
        us,
        [-1, -0.8, -0.3, 0.3, 0.8, 1],
        grip(0.088, 0.0125, 0.024),
        axis,
      );
    }
    // Filler flap over the rear wheel, charging socket on the front wing.
    if (sign > 0 || spec.ev) {
      const z = spec.ev ? axles[0] + 0.05 : axles[1] + 0.13,
        y = spec.ev ? 0.75 : k.line(axles[1]) + 0.012;
      if (sign > 0 !== spec.ev)
        out.seam(
          f.paint,
          steps(0, Math.PI * 2, lite ? 12 : 24).map((w) =>
            door(
              sign,
              z +
                (0.074 / scale.z) *
                  Math.sign(Math.cos(w)) *
                  Math.abs(Math.cos(w)) ** 0.6,
              y +
                (0.06 / scale.y) *
                  Math.sign(Math.sin(w)) *
                  Math.abs(Math.sin(w)) ** 0.6,
            ),
          ),
          0.0055,
          0.16,
        );
    }
    // Skirts and the dark lower edge of both bumpers.
    const lower = (from: number, to: number, high: number, lift: number) => {
      const set = [from, ...stations.filter((d) => d > from && d < to), to];
      out.grid(
        f.cladding,
        set.map((d) => {
          const b = Math.max(0.14, k.bottom(d) - 0.004);
          return [
            high + 0.004,
            high,
            mix(high, b, 0.3),
            mix(high, b, 0.65),
            b,
          ].map((y, j) => ({
            p: k.point(sign, d, y, j ? lift : 0),
            n: j ? k.normal(sign, d, y) : up,
          }));
        }),
      );
    };
    lower(
      k.atZ(axles[0] + reach + 0.004),
      k.atZ(axles[1] - reach - 0.004),
      wagon ? 0.335 : 0.222,
      0.009,
    );
    lower(
      k.atZ(axles[1] + reach + 0.004),
      k.length,
      wagon ? 0.34 : 0.292,
      0.005,
    );
    lower(
      0,
      k.atZ(axles[0] - reach - 0.004),
      k.lip + (wagon ? 0.075 : 0.045),
      0.005,
    );
    if (van) {
      const rub = (y: number, a: number, b: number) =>
        out.grid(
          f.cladding,
          steps(a, b, 10).map((z) =>
            [0.03, 0.022, -0.022, -0.03].map((h, j) =>
              door(sign, z, y + h, j % 3 ? 0.011 : 0),
            ),
          ),
        );
      rub(0.6, axles[0] + reach + 0.03, axles[1] - reach - 0.03);
      out.seam(
        f.paint,
        steps(shut + 0.05, 1.72, 10).map((z) =>
          door(sign, z, k.line(z) + 0.05),
        ),
        0.014,
        0.1,
      );
    }
    mirror(sign);
    // Bonnet shut line along the wing and round the nose.
    const [w0, w1] = [0.7, 0.79];
    const zn = k.point(1, 0, k.top(0))[2] + 0.052;
    const on = (x: number, z: number): Node => ({
      p: [sign * x, k.bonnet(x, z), z],
      n: fieldNormal(k.bonnet, sign * x, z),
    });
    const wing = steps(foot - 0.03, -1.86, lite ? 8 : 14).map((z) =>
      on(mix(w1, w0, (foot - z) / (foot + 1.86)), z),
    );
    const bend = steps(0, 1, 5)
      .slice(1)
      .map((q) => {
        const x = mix(mix(w0, w0 - 0.02, q), mix(w0 - 0.02, 0.5, q), q),
          z = mix(mix(-1.86, zn + 0.05, q), mix(zn + 0.05, zn + 0.018, q), q);
        return on(x, z);
      });
    out.seam(f.paint, [
      ...wing,
      ...bend,
      ...steps(0.5, 0, 5)
        .slice(1)
        .map((x) => on(x, zn + 0.018 * (x / 0.5) ** 2)),
    ]);
    if (saloon)
      out.seam(
        f.paint,
        steps(rear + 0.02, 2.05, 8).map((z) => ({
          p: [sign * 0.63, k.deck(0.63, z), z] as P,
          n: fieldNormal(k.deck, sign * 0.63, z),
        })),
      );
  }

  function mirror(sign: number) {
    // Housing with a painted cap, dark base and a silvered glass.
    const z0 = foot + 0.265,
      H = van ? 0.112 : 0.066,
      centre: P = [sign * 1.004, 1.008, z0 - 0.02];
    const rows = [
      [0.99, 1.001, -0.112, 0, 0],
      [0.99, 1.001, -0.109, 0.034, 0.024],
      [0.998, 1.01, -0.091, 0.072, H * 0.6],
      [1.004, 1.013, -0.062, 0.1, H * 0.84],
      [1.009, 1.012, -0.02, 0.112, H * 0.97],
      [1.009, 1.012, 0.018, 0.115, H],
      [1.006, 1.01, 0.056, 0.111, H * 0.95],
      [1.005, 1.009, 0.066, 0.102, H * 0.85],
      [1.005, 1.008, 0.064, 0.096, H * 0.77],
      [1.005, 1.008, 0.059, 0.09, H * 0.7],
      [1.005, 1.008, 0.059, 0, 0],
    ];
    const at = (a: number, j: number): P => {
      const i = Math.min(rows.length - 2, Math.max(0, Math.floor(j))),
        [x, y, z, rx, ry] = rows[i].map((v, c) =>
          mix(v, rows[i + 1][c], j - i),
        );
      const u = Math.cos(a),
        v = Math.sin(a);
      // A rounded rectangle, flatter below than above.
      const e = 2 / 2.7,
        cx = Math.sign(u) * Math.abs(u) ** e,
        cy = Math.sign(v) * Math.abs(v) ** e;
      return [
        sign * (x + rx * cx),
        y + cy * ry * (1 - 0.13 * cx) * (v < 0 ? 0.92 : 1),
        z0 + z - (0.02 * cx * rx) / 0.115,
      ];
    };
    const n = lite ? 7 : 14;
    const cap = steps(-0.24, Math.PI + 0.24, n),
      base = steps(Math.PI + 0.24, 2 * Math.PI - 0.24, Math.ceil(n * 0.6)),
      all = steps(0, 2 * Math.PI, n * 2);
    out.chart(f.paint, cap, [0.02, 1, 2, 3, 4, 5, 6], at, centre);
    out.chart(f.black, base, [0.02, 1, 2, 4, 6], at, centre);
    out.chart(f.black, all, [6, 7, 8, 9], at, centre);
    out.grid(
      f.mirror,
      [9, 10].map((j) =>
        all.map((a) => ({ p: at(a, j), n: unit([-sign * 0.12, 0.02, 1]) })),
      ),
    );
    out.chart(
      f.indicators[sign < 0 ? 0 : 1],
      steps(0.02, 0.62, 4),
      [3.1, 4.4],
      (a, j) => {
        const [x, y, z] = at(a * 0.4 + 0.01, j);
        return [x + sign * 0.003, y, z - 0.003];
      },
      centre,
    );
    // Foot of the mirror on the door.
    const from = house.side(sign, 0.085, 0.01, 0.004);
    out.chart(
      f.black,
      [0, 0.5, 1],
      steps(0, 2 * Math.PI, 6),
      (u, a) => [
        mix(from[0] - sign * 0.01, sign * 0.95, u),
        mix(from[1], 0.976, u) + Math.sin(a) * mix(0.02, 0.017, u),
        mix(from[2], z0 - 0.02, u) + Math.cos(a) * mix(0.052, 0.035, u),
      ],
      (p) => [
        p[0],
        mix(
          from[1],
          0.976,
          Math.abs((p[0] - from[0]) / (sign * 0.95 - from[0])),
        ),
        mix(
          from[2],
          z0 - 0.02,
          Math.abs((p[0] - from[0]) / (sign * 0.95 - from[0])),
        ),
      ],
    );
  }
  return { ...house, node, door, shade, stations };
}

// Roof, pillars and glass. The windscreen keeps the plane used by the mirror
// exercise. Painted frames are cut from the same curved side as the panes, and
// both faces of each pillar share their normals along the fold.
function greenhouse(index: number, out: Sheets, f: Finish, lite: boolean) {
  const { front, foot, roofH, bottom, top, end, rear, roofW, pillar } =
    windscreenProfile(index);
  const sport = index === 7,
    van = index === 10,
    urban = index === 2,
    ev = index === 9 || index === 8,
    saloon = [4, 7, 9].includes(index),
    estate = index === 11 || index === 6 || index === 5;
  const left = front - 0.1;
  const wind: Chart = (u, v) => [
    u * mix(0.827, roofW, v),
    mix(bottom, top, v) - 0.036 * u * u,
    mix(foot, left, v) + 0.048 * u * u * (1 - v),
  ];
  const back: Chart = (u, v) => [
    u * mix(roofW - 0.004, 0.818, v),
    mix(roofH - 0.059, 1.003, v) - 0.023 * Math.abs(u) ** 2.2,
    mix(end, rear, v) - 0.03 * u ** 4 * (1 - v) * v * 4,
  ];
  const crown = (u: number, t: number): P => {
    const a = wind(u, 1),
      b = back(u, 0);
    const bow = 4 * t * (1 - t);
    return [
      mix(a[0], b[0], t) + 0.017 * u * bow,
      mix(a[1], b[1], t) +
        bow * (0.11 - 0.031 * u * u - 0.017 * smooth(Math.abs(u), 0.7, 1)) +
        0.015 * (1 - 2 * t) * bow,
      mix(left, end, t),
    ];
  };
  const side = (d: number, t: number, v: number, bias = 0): P => {
    const roof = crown(d, t),
      a = wind(d, 0),
      b = back(d, 1);
    const x = mix(0.827, 0.818, t) + 0.024 * Math.sin(t * Math.PI);
    const y =
      mix(a[1], b[1], t) +
      (sport ? 0.055 : urban ? 0.027 : 0.01) * Math.sin(t * Math.PI);
    const bow = 0.027 * 4 * t * (1 - t) * Math.sin(v * Math.PI);
    return [
      d * mix(x, Math.abs(roof[0]), v) + d * (bow + bias),
      mix(y, roof[1], v),
      mix(mix(a[2], b[2], t), roof[2], v),
    ];
  };
  const inside = axis;
  const nSide = (d: number, t: number, v: number) => {
    const fn: Chart = (a, b) => side(d, a, b);
    const T = Math.min(0.995, Math.max(0.005, t));
    return slope(fn, T, Math.min(0.995, v), fn(T, v), inside);
  };
  const nCrown = (u: number, t: number) =>
    slope(crown, u, Math.min(0.99, Math.max(0.01, t)), crown(u, t), inside);
  const nWind = (u: number, v: number) => slope(wind, u, v, wind(u, v), inside);
  const nBack = (u: number, v: number) => slope(back, u, v, back(u, v), inside);
  // Shared normals along the drip rail and along the folds of both pillars.
  const rail = (d: number, t: number) => mean(nCrown(d, t), nSide(d, t, 1));
  const fold = (d: number, v: number, ahead: boolean) =>
    ahead
      ? mean(nWind(d, v), nSide(d, 0, v))
      : mean(nBack(d, 1 - v), nSide(d, 1, v));

  const n = lite ? 10 : 20;
  const vs = steps(0, 1, lite ? 4 : 8);
  const rim = saloon ? 0.9 : 0.84;
  out.chart(f.glass, steps(-0.96, 0.96, n), [0, 0.5, 1], wind, inside);
  out.chart(f.glass, steps(-rim - 0.01, rim + 0.01, n), vs, back, inside);
  const across = [0, 0.3, 0.6, 0.8, 0.9, 0.96, 1];
  const us = [
    ...across
      .slice(1)
      .reverse()
      .map((u) => -u),
    ...across,
  ];
  out.grid(
    f.paint,
    steps(0, 1, lite ? 8 : 16).map((t) =>
      us.map((u) => ({
        p: crown(u, t),
        n: Math.abs(u) === 1 ? rail(u, t) : nCrown(u, t),
      })),
    ),
  );
  // Headlining and pillar trim, or the enamel would show through the glass.
  out.grid(
    f.cladding,
    steps(0.01, 0.99, lite ? 4 : 8).map((t) =>
      steps(-0.985, 0.985, 6).map((u) => {
        const p = crown(u, t),
          n = nCrown(u, t);
        return {
          p: p.map((x, i) => x - n[i] * 0.014) as P,
          n: [-n[0], -n[1], -n[2]] as P,
        };
      }),
    ),
  );
  for (const d of [-1, 1]) {
    const band = (
      m: T.Material,
      fn: Chart,
      normal: (u: number, v: number) => P,
      a: number,
      b: number,
      lift: number,
      edge?: boolean,
    ) =>
      out.grid(
        m,
        vs.map((v) =>
          [a, b].map((u) => {
            const n =
              edge !== undefined && u === 1
                ? fold(d, edge ? v : 1 - v, edge)
                : normal(d * u, v);
            const p = fn(d * u, v),
              h = edge !== undefined && u === 1 ? 0 : lift;
            return { p: p.map((x, i) => x + n[i] * h) as P, n };
          }),
        ),
      );
    band(f.black, wind, nWind, 0.878, 0.952, 0.003);
    band(f.paint, wind, nWind, 0.95, 1, 0.005, true);
    band(f.black, back, nBack, rim - 0.07, rim + 0.004, 0.004);
    band(f.paint, back, nBack, rim, 1, 0.006, false);
    // Outline of the side windows in the plane of the greenhouse.
    const b0 = (pillar - 0.046 - foot) / (rear - foot),
      b1 = (pillar - left) / (end - left);
    const r0 = van
        ? b0 + 0.03
        : estate
          ? 0.925
          : sport
            ? 0.77
            : urban
              ? 0.862
              : saloon
                ? 0.845
                : 0.872,
      r1 = van ? b1 + 0.036 : estate ? 0.905 : sport ? 0.84 : 0.875;
    const low = 0.055,
      high = 0.905;
    const ahead = (v: number) => mix(0.027, 0.052, v),
      behind = (v: number) => mix(r0, r1, v);
    type Q = [number, number];
    const corners: Q[] = [
      [ahead(low), low],
      [ahead(high), high],
      [behind(high), high],
      [behind(low), low],
    ];
    const cut = [
      [0.06, 0.02],
      [0.12, 0.05],
      [0.2, 0.09],
      [0.16, 0.045],
    ];
    const walls: ((q: Q) => Q)[] = [
      ([, v]) => [0, v],
      ([t]) => [t, 1],
      ([, v]) => [1, v],
      ([t]) => [t, 0],
    ];
    const posts: Q[] = [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ];
    const edge: [Q, Q][] = [];
    const at = (j: number, q: number): Q => {
      const a = corners[j % 4],
        b = corners[(j + 1) % 4];
      return [mix(a[0], b[0], q), mix(a[1], b[1], q)];
    };
    for (let j = 0; j < 4; j++) {
      const along = j % 2;
      const from = cut[j][along],
        to = 1 - cut[(j + 1) % 4][along];
      const count = along ? (lite ? 7 : 14) : lite ? 3 : 6;
      const prev = at((j + 3) % 4, 1 - cut[j][1 - along]),
        next = at(j, from),
        peak = corners[j];
      const curve = (q: number): Q =>
        [0, 1].map(
          (i) =>
            (1 - q) ** 2 * prev[i] +
            2 * q * (1 - q) * peak[i] +
            q * q * next[i],
        ) as Q;
      edge.push([curve(0.5), posts[j]]);
      const turn = curve(0.77);
      edge.push([turn, walls[j](turn)]);
      for (const q of steps(from, to, count)) {
        const p = at(j, q);
        edge.push([p, walls[j](p)]);
      }
      const nextPrev = at(j, to),
        k = (j + 1) % 4,
        nextNext = at(k, cut[k][1 - along]);
      const early = [0, 1].map(
        (i) =>
          0.77 ** 2 * nextPrev[i] +
          2 * 0.23 * 0.77 * corners[k][i] +
          0.23 ** 2 * nextNext[i],
      ) as Q;
      edge.push([early, walls[j](early)]);
    }
    edge.push(edge[0]);
    const place = ([a, b]: [Q, Q], q: number): Q => [
      mix(a[0], b[0], q),
      mix(a[1], b[1], q),
    ];
    const rings = lite ? [0, 0.4, 1] : [0, 0.2, 0.45, 0.7, 1];
    out.grid(
      f.paint,
      rings.map((q) =>
        edge.map((e) => {
          const [t, v] = place(e, q);
          let n = nSide(d, t, v);
          if (q === 1) {
            if (e[1][1] === 1) n = rail(d, t);
            else if (e[1][0] === 0) n = fold(d, v, true);
            else if (e[1][0] === 1) n = fold(d, v, false);
          }
          return { p: side(d, t, v), n, c: q || e[1][1] ? 1 : 0.8 };
        }),
      ),
    );
    out.grid(
      f.cladding,
      rings.map((q) =>
        edge.map((e) => {
          const [t, v] = place(e, q),
            n = nSide(d, t, v);
          return {
            p: side(d, t, v, -0.02),
            n: [-n[0], -n[1], -n[2]] as P,
          };
        }),
      ),
    );
    // Rubber round the opening. The lower run is bright on some bodies.
    const span = edge.map((e) => {
      const a = side(d, ...e[0]),
        b = side(d, ...e[1]);
      return Math.max(0.03, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    });
    const gasket = (
      m: T.Material,
      inner: number,
      outer: number,
      lift: number,
      keep = edge.map((_, i) => i),
    ) =>
      out.grid(
        m,
        [inner, inner * 0.4, outer * 0.6, outer].map((w, r) =>
          keep.map((i) => {
            const [t, v] = place(edge[i], w / span[i]);
            return {
              p: side(d, t, v, r === 0 ? -0.008 : r === 3 ? 0 : lift),
              n: nSide(d, t, v),
            };
          }),
        ),
      );
    gasket(f.black, -0.014, 0.011, 0.004);
    if (estate || index === 4 || index === 1)
      gasket(
        f.rim,
        0.0,
        0.012,
        0.0062,
        edge
          .map((_, i) => i)
          .filter((i) => edge[i][1][1] === 0 && edge[i][0][1] <= low + 0.002),
      );
    // Panes sit behind the frame.
    out.grid(
      f.glass,
      steps(low - 0.01, high + 0.02, lite ? 3 : 6).map((v) =>
        steps(0, 1, lite ? 8 : 16).map((q) => {
          const t = mix(ahead(v) - 0.004, behind(v) + 0.008, q);
          return { p: side(d, t, v, -0.007), n: nSide(d, t, v) };
        }),
      ),
    );
    const post = (
      m: T.Material,
      a: number,
      b: number,
      c: number,
      e: number,
      lift: number,
    ) =>
      out.grid(
        m,
        steps(low, high, lite ? 3 : 6).map((v) =>
          [
            [0, -0.008],
            [0.1, lift],
            [0.9, lift],
            [1, -0.008],
          ].map(([q, h]) => {
            const t = mix(mix(a, c, v), mix(b, e, v), q);
            return { p: side(d, t, v, h), n: nSide(d, t, v) };
          }),
        ),
      );
    if (!van) post(f.black, b0, b0 + 0.034, b1, b1 + 0.047, 0);
    if (estate) post(f.black, 0.697, 0.722, 0.709, 0.745, 0);
    if (urban || ev) post(f.black, 0.723, 0.743, 0.696, 0.727, 0);
    if (van) {
      const seam = (list: Q[]) =>
        out.seam(
          f.paint,
          list.map(([t, v]) => ({ p: side(d, t, v), n: nSide(d, t, v) })),
        );
      seam(steps(0, 0.97, 8).map((v) => [0.478, v]));
      seam(steps(0, 0.97, 8).map((v) => [0.937, v]));
      const box: Q[] = [
        [0.5, 0.19],
        [0.915, 0.19],
        [0.915, 0.83],
        [0.5, 0.83],
        [0.5, 0.19],
      ];
      seam(
        box.slice(1).flatMap((b, i) =>
          steps(0, 1, 6)
            .slice(i ? 1 : 0)
            .map((q): Q => [mix(box[i][0], b[0], q), mix(box[i][1], b[1], q)]),
        ),
      );
    }
    // Roof mouldings, or raised bars on the taller bodies.
    if (estate) {
      const bar = (t: number, w: number, h: number): P => {
        const [x, y, z] = crown(d * 0.83, t);
        return [x + d * w, y + h, z];
      };
      const ts = [
        0.09, 0.105, 0.14, 0.2, 0.3, 0.42, 0.55, 0.68, 0.78, 0.84, 0.875, 0.89,
      ];
      const lift = (t: number) =>
        0.0882 *
        Math.min(1, smooth(t, 0.075, 0.18) + 0.12) *
        Math.min(1, 1.12 - smooth(t, 0.8, 0.905));
      const foot = (t: number) => {
        const solid = Math.max(
          1 - smooth(t, 0.13, 0.19),
          smooth(t, 0.78, 0.84),
        );
        return mix(lift(t) - 0.027, -0.012, solid);
      };
      const ring = [
        [-0.017, 0],
        [-0.017, 0.75],
        [-0.008, 1],
        [0.008, 1],
        [0.017, 0.75],
        [0.017, 0],
        [-0.017, 0],
      ];
      out.grid(
        index === 11 ? f.rim : f.black,
        ts.map((t) =>
          ring.map(([w, q]) => ({
            p: bar(t, w, mix(foot(t), lift(t), q)),
            n: unit([d * w * 60, q > 0.9 ? 1.6 : q > 0.5 ? 0.7 : -0.1, 0]),
          })),
        ),
      );
    } else
      out.grid(
        f.black,
        steps(0.015, 0.985, lite ? 8 : 14).map((t) =>
          [0.905, 0.925].map((u) => {
            const p = crown(d * u, t),
              n = nCrown(d * u, t);
            return { p: p.map((x, i) => x + n[i] * 0.0022) as P, n };
          }),
        ),
      );
  }
  // Dark bands over the edges of the windscreen, and the parked wipers.
  const lay = (
    m: T.Material,
    fn: Chart,
    us: number[],
    vs: number[],
    lift: number,
  ) =>
    out.grid(
      m,
      vs.map((v) =>
        us.map((u) => {
          const n = slope(fn, u, v, fn(u, v), inside);
          return { p: fn(u, v).map((x, i) => x + n[i] * lift) as P, n };
        }),
      ),
    );
  const wide = steps(-1, 1, lite ? 10 : 20);
  lay(f.black, wind, wide, [0.945, 1], 0.0035);
  lay(f.black, wind, wide, [0, 0.045], 0.0035);
  lay(f.black, back, steps(-0.86, 0.86, 8), [0, 0.05], 0.003);
  lay(f.black, back, steps(-0.86, 0.86, 8), [0.93, 1], 0.003);
  // Scuttle between the bonnet and the glass.
  out.grid(
    f.cladding,
    [-0.028, -0.004, 0.004].map((z, j) =>
      wide.map((u) => {
        const [x, y, Z] = wind(u, 0);
        return {
          p: [x * 1.01, y + [-0.012, 0.003, 0.006][j], Z + z - 0.004] as P,
          n: [0, 1, 0] as P,
        };
      }),
    ),
  );
  for (const d of [-1, 1]) {
    const blade = (u: number, h: number) =>
      wind(d * (0.04 + 0.7 * u), (d > 0 ? 0.052 : 0.068) + d * 0.018 * u + h);
    out.grid(
      f.black,
      [0, 0.02].map((h) =>
        steps(0, 1, 6).map((u) => {
          const p = blade(u, h),
            n = nWind(0.2, 0.1);
          return { p: p.map((x, i) => x + n[i] * 0.014) as P, n };
        }),
      ),
    );
  }
  // Shark fin aerial.
  if (!van) {
    const base = crown(0, 0.86);
    out.chart(
      f.paint,
      [-1, -0.6, 0, 0.6, 1],
      steps(0, 1, 4),
      (u, v) => [
        u * 0.026 * Math.max(0.02, 1 - v) ** 0.6,
        base[1] - 0.006 + 0.0565 * v,
        base[2] + mix(-0.075, 0.032, v) + Math.abs(u) * 0.09 * (1 - v),
      ],
      [0, base[1] - 0.05, base[2] + 0.04],
    );
  }
  return { side, crown, wind, back, nBack, nSide, nCrown, cowl };
}

// Smooth shallow folds of an unindexed strip mesh and keep the sharp ones.
export function creased(g: T.BufferGeometry, angle = 0.62) {
  g.computeVertexNormals();
  const p = g.attributes.position.array,
    face = g.attributes.normal.array.slice() as Float32Array,
    n = g.attributes.normal.array;
  const shared = new Map<number, number[]>();
  const key = (i: number) =>
    Math.round(p[3 * i] * 4000 + 8200) * 2 ** 30 +
    Math.round(p[3 * i + 1] * 4000 + 8200) * 2 ** 15 +
    Math.round(p[3 * i + 2] * 4000 + 12000);
  const count = g.attributes.position.count;
  for (let i = 0; i < count; i++) {
    const k = key(i),
      list = shared.get(k);
    if (list) list.push(i);
    else shared.set(k, [i]);
  }
  const limit = Math.cos(angle);
  for (const list of shared.values())
    for (const i of list) {
      let x = 0,
        y = 0,
        z = 0;
      for (const j of list) {
        let dot =
          face[3 * i] * face[3 * j] +
          face[3 * i + 1] * face[3 * j + 1] +
          face[3 * i + 2] * face[3 * j + 2];
        // The two halves of a car are wound in opposite directions.
        const s = dot < 0 ? -1 : 1;
        dot *= s;
        if (dot < limit) continue;
        x += s * face[3 * j];
        y += s * face[3 * j + 1];
        z += s * face[3 * j + 2];
      }
      const l = Math.hypot(x, y, z) || 1;
      n[3 * i] = x / l;
      n[3 * i + 1] = y / l;
      n[3 * i + 2] = z / l;
    }
}
