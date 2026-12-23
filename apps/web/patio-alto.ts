import survey from "../../core/patio-alto.json";
import { courtPoint } from "../../core/graderio.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

export function sportsHall(pts: number[]) {
  return (
    pts[1] === survey.hall[1] &&
    pts[2] === survey.hall[2] &&
    pts.length === survey.hall.length &&
    survey.hall.every((a, i) => a === pts[i])
  );
}

export const patioFinish = `
    if(gcPosition.x>46098. && gcPosition.x<46149. && gcPosition.z>10641. && gcPosition.z<10692.){
      vec2 local=gcPosition.xz-vec2(46100.6,10684.1);
      vec2 p=vec2(dot(local,vec2(.986663,.162775)),dot(local,vec2(-.162775,.986663)));
      if(p.y< -20. && p.y> -40.86 && p.x>=-.2 && p.x<=28.83 && vColor.r>vColor.g*1.95){
        float stains=gcNoise(p*.28)*.57+gcNoise(p*2.7)*.29+.14*grain;
        float border=smoothstep(8.15,10.05,abs(p.y+30.46));
        float fade=smoothstep(12.5,14.4,abs(p.x-14.4));
        float edge=max(border,fade);
        vec2 seam=abs(fract(p*vec2(.14,.099)+.5)-.5);
        float joint=1.-smoothstep(.0,.001+length(fwidth(p))*.084,min(seam.x,seam.y));
        diffuseColor.rgb*=.78+.39*stains+.12*grain-.28*edge-.089*joint;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.405,.249,.169),smoothstep(.55,.875,stains)*.35);
      }
    }
`;
type Local = (x: number, q: number, h?: number) => V;
const iron = 0x354956,
  chalk = 0xf3ebd7,
  gold = 0xe6b74e;
export function upperCourts(b: Batch, props: Batch, y: number) {
  const p: Local = (u, q, h = 0) => {
    const a = courtPoint(u, q);
    return [a.x, y + h, a.z];
  };
  const point = ([x, z]: number[]): V => [x / 10, y, z / 10];
  const [left, right] = [
    survey.paths[1303693448],
    survey.paths[1303693449],
  ].map((path) => path.map(point));
  for (const [a, d, e, f] of [left, right]) {
    b.quad(a, d, e, f, 0xb46451);
  }
  const perimeter = [left[0], left[1], left[2], right[1]];
  for (let j = 1; j < perimeter.length; j++) {
    const a = perimeter[j - 1],
      d = perimeter[j];
    b.quad(a, d, [d[0], y - 5, d[2]], [a[0], y - 5, a[2]], 0xa19581);
    const pos = (t: number, h: number): V => [
      a[0] + (d[0] - a[0]) * t,
      y + h,
      a[2] + (d[2] - a[2]) * t,
    ];
    const n = Math.ceil(Math.hypot(a[0] - d[0], a[2] - d[2]) / 2.68);
    member(props, pos(0, 0.27), pos(1, 0.27), 0.16, 0.54, 0xd5c8ac);
    member(props, pos(0, 0.56), pos(1, 0.56), 0.19, 0.066, 0x938872);
    for (let i = 0; i < n; i++)
      member(props, pos(i / n, 0.52), pos(i / n, 4.35), 0.069, 0.069, iron);
    for (const h of [0.73, 1.98, 3.19, 4.35])
      member(props, pos(0, h), pos(1, h), 0.042, 0.042, iron);
  }
  const stripe = (u: number, q: number, v: number, r: number, c = chalk) => {
    const w = (c === chalk ? 0.042 : 0.032) / Math.hypot(v - u, r - q),
      du = (q - r) * w,
      dq = (v - u) * w,
      h = c === chalk ? 0.017 : 0.01;
    b.quad(
      p(u + du, q + dq, h),
      p(v + du, r + dq, h),
      p(v - du, r - dq, h),
      p(u - du, q - dq, h),
      c,
    );
  };
  for (let i = 0; i < 2; i++) {
    const [a, l, x, z, r, d] = survey.lines.slice(6 * i, 6 * i + 6);
    const [top, k1, mid, k2, bottom] = survey.rows[i];
    const [n, s] = i ? [-36.31, -24.95] : [-38.09, -22.95];
    for (const q of [n, s]) stripe(l, q, r, q, gold);
    for (const u of [l, r]) stripe(u, n, u, s, gold);
    for (const q of [top, mid, bottom]) stripe(a, q, d, q);
    for (const u of [a, d]) stripe(u, top, u, bottom);
    for (const [q, k, sign] of [
      [top, k1, 1],
      [bottom, k2, -1],
    ]) {
      for (const u of [x, z]) stripe(u, q, u, k);
      stripe(x, k, z, k);
      hoop(props, p, (x + z) * 0.5, q, sign);
    }
  }
  // The luminaires are modelled from the shadow patterns. Operating
  // hours and photometry are unknown. Keep these out of the street grid.
  for (const u of [13.67, 27.56]) {
    const q = -20.63;
    member(props, p(u, q), p(u, q, 8.4), 0.117, 0.117, iron);
    member(props, p(u - 0.98, q, 8.26), p(u + 0.98, q, 8.26), 0.086, 0.1, iron);
    for (const offset of [-0.79, 0, 0.79]) {
      const x = u + offset;
      member(props, p(x, q, 8.24), p(x, q - 0.31, 8.71), 0.54, 0.18, iron);
      member(
        props,
        p(x, q - 0.098, 8.23),
        p(x, q - 0.383, 8.65),
        0.439,
        0.045,
        0xbdc7bb,
      );
    }
  }
  hall(props, p, y);
}

function hoop(b: Batch, p: Local, x: number, q: number, s: number) {
  const point = (d: number, t: number, h: number) => p(x + d, q + s * t, h);
  member(b, point(0, -0.52, 0), point(0, -0.52, 3.18), 0.118, 0.137, iron);
  member(b, point(0, -0.52, 0), point(0, -0.52, 1.6), 0.228, 0.228, 0x21526a);
  for (const offset of [-0.49, 0.49]) {
    member(
      b,
      point(0, -0.52, 2.26),
      point(offset, 0.683, 3.08),
      0.068,
      0.068,
      iron,
    );
    member(
      b,
      point(0, -0.52, 3.14),
      point(offset, 0.683, 3.74),
      0.069,
      0.069,
      iron,
    );
  }
  member(
    b,
    point(-0.88, 0.714, 3.36),
    point(0.88, 0.714, 3.36),
    0.087,
    1.085,
    0xe4ddca,
  );
  for (const sign of [-1, 1]) {
    member(
      b,
      point(0.316 * sign, 0.763, 3.01),
      point(0.316 * sign, 0.763, 3.49),
      0.042,
      0.04,
      0x6a372a,
    );
  }
  for (const h of [3.01, 3.49])
    member(
      b,
      point(-0.32, 0.763, h),
      point(0.32, 0.763, h),
      0.032,
      0.04,
      0x6a372a,
    );
  const ring = (i: number, down = false) => {
    const theta = (i * Math.PI) / 8,
      r = down ? 0.135 : 0.234;
    return point(
      Math.cos(theta) * r,
      1.143 + Math.sin(theta) * r,
      down ? 2.585 : 3.022,
    );
  };
  member(b, point(0, 0.76, 3.02), point(0, 0.94, 3.02), 0.113, 0.036, 0xe96732);
  for (let i = 0; i < 16; i++) {
    member(b, ring(i), ring(i + 1), 0.029, 0.026, 0xd4481e);
    const tip = ring(i, true),
      end = ring(i + 1, true);
    b.quad(
      tip,
      end,
      [end[0], end[1] + 0.016, end[2]],
      [tip[0], tip[1] + 0.016, tip[2]],
      chalk,
    );
    for (const j of [i - 2, i + 2]) {
      const top = ring(j);
      b.quad(
        tip,
        top,
        [top[0] + 0.012, top[1], top[2] + 0.01],
        [tip[0] + 0.012, tip[1], tip[2] + 0.01],
        chalk,
      );
    }
  }
}

function hall(b: Batch, p: Local, y: number) {
  // Keep the entire mapped footprint, even where the latest flight
  // loses the outside edge of the roof in shade.
  const hull: V[] = [];
  for (let i = 1; i < survey.hall.length; i += 2)
    hull.push([survey.hall[i] / 10, y, survey.hall[i + 1] / 10]);
  const h = survey.hall[0] / 10;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i],
      d = hull[(i + 1) % hull.length];
    const end = (p: V, k: number): V => [p[0], p[1] + k, p[2]];
    b.quad(end(a, -4.8), end(d, -4.8), end(d, h), end(a, h), 0xd6c6ab);
    member(b, end(a, h - 0.28), end(d, h - 0.28), 0.206, 0.49, 0x456470);
    member(b, end(a, 0.38), end(d, 0.38), 0.13, 0.77, 0x826550);
  }
  for (let i = 0; i <= 8; i++) {
    const q = -20.48 - i * 2.48,
      u = 28.74 - i * 0.056;
    member(b, p(u, q), p(u, q, h), 0.245, 0.19, 0xf6ebdc);
    if (i === 8) break;
    const a = p(u - 0.111, q - 0.22, 1.51),
      d = p(u - 0.157, q - 2.27, 2.66);
    b.quad(a, [a[0], d[1], a[2]], d, [d[0], a[1], d[2]], 0x384c54);
    for (const k of [0.43, 0.86, 1.29, 1.72])
      member(
        b,
        p(u - 0.14, q - 0.18 - k, 1.52),
        p(u - 0.14, q - 0.18 - k, 2.65),
        0.047,
        0.048,
        0xabc4bd,
      );
  }
  const [l, r] = survey.views[2].roof;
  const ridge = (x: number, z: number) =>
    p(x, z, h + 0.15 + 0.33 * (1 - Math.abs(x - 34.25) / 6.36));
  for (const [u, v] of [
    [28.11, l],
    [l, 34.25],
    [34.25, r],
    [r, 40.31],
  ]) {
    b.quad(
      ridge(u, -40.97),
      ridge(v, -40.97),
      ridge(v, -19.94),
      ridge(u, -19.94),
      u >= r ? 0xaaa99e : 0xd9d8cd,
    );
    for (const z of [-40.95, -19.97])
      member(b, ridge(u, z), ridge(v, z), 0.123, 0.24, iron);
    for (let i = 0; i < 38; i++) {
      const q = -40.74 + i * 0.554;
      member(b, ridge(u, q), ridge(v, q), 0.049, 0.057, 0xadaea6);
    }
  }
  for (const u of [28.14, 34.25, 40.25])
    member(b, ridge(u, -40.99), ridge(u, -19.88), 0.17, 0.145, 0xece9db);
}
