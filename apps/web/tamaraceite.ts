import { streetLens } from "./street-lighting.ts";
import { Float32BufferAttribute } from "three";
import {
  towers,
  axis,
  barrier,
  border,
  lamps,
  north,
  south,
  railing,
  roadMarks,
  scale,
  shoulder,
} from "../../core/tamaraceite.ts";
import { rng, type Network } from "../../core/network.ts";
import { member } from "./matias.ts";
import { datePalm } from "./streets.ts";
import type { Batch, V } from "./world.ts";
import type { WetReflection } from "./weather.ts";

type Contains = (x: number, z: number) => boolean;

// Each rosette is built in world space with a raised ridge, arch and a
// separate pointed tip. Reuse the sector batch for sunlight and shadows.
export function rosette(
  b: Batch,
  x: number,
  y: number,
  z: number,
  size: number,
  rand: () => number,
  simple: boolean,
) {
  const count = simple ? 9 : 19;
  for (let j = 0; j < count; j++) {
    const a = j * 2.399963 + rand() * 0.31,
      r = (0.36 + rand() * 0.26 + (0.49 * j) / count) * size,
      h = (1.34 - j / count + 0.21 * rand()) * size,
      c = Math.cos(a),
      s = Math.sin(a);
    const p = (u: number, v: number, t: number): V => [
      x + c * r * u - s * v * r,
      y + t * h,
      z + s * r * u + c * v * r,
    ];
    const base = p(0, 0, 0),
      tip = p(1, 0, 1),
      mid = p(0.4, 0, 0.78);
    const shade = [0x67743d, 0x596e41, 0x77815c, 0x627749, 0x84936a][
      Math.floor(rand() * 5)
    ];
    for (const d of [-1, 1]) {
      const edge = p(0.46, d * 0.123, 0.64);
      b.tri(base, edge, mid, shade);
      b.tri(mid, edge, tip, d < 0 ? shade : 0x97a365);
    }
  }
}

// Plan positions only are sourced. The steelwork, crossarms, three
// conductors and parabolic sag are illustrations at the mapped spans.
export function pylons(
  b: Batch,
  net: Network,
  inside: Contains,
  simple: boolean,
  line = towers,
) {
  const steel = 0x6c7675,
    shadow = 0x3e494b;
  const at = (i: number, u: number, v: number, h: number): V => {
    const [x, z] = line[i];
    if (line === towers)
      return [
        x + 0.973 * u - 0.23 * v,
        net.height(x, z) + h,
        z + 0.23 * u + 0.973 * v,
      ];
    // Orient the crossarms across the local line at changes of bearing.
    const a = line[Math.max(0, i - 1)],
      d = line[Math.min(line.length - 1, i + 1)];
    const yaw = Math.atan2(d[1] - a[1], d[0] - a[0]),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    return [x + c * u - s * v, net.height(x, z) + 1.28 * h, z + s * u + c * v];
  };
  const arms = [
    [-3.4, 18.3],
    [3.4, 18.3],
    [2.65, 21.5],
  ];
  for (let i = 0; i < line.length; i++) {
    const [x, z] = line[i];
    const p = (u: number, v: number, h: number) => at(i, u, v, h);
    if (inside(x, z)) {
      const sections = [
        [-1.85, 2.1],
        [2, 1.71],
        [5.5, 1.35],
        [9, 1.01],
        [12, 0.72],
        [15, 0.54],
        [18.3, 0.48],
        [21.5, 0.4],
        [23, 0.11],
      ];
      for (let j = 1; j < sections.length; j++) {
        const [a, r] = sections[j - 1],
          [d, s] = sections[j];
        for (const u of [-1, 1])
          for (const v of [-1, 1]) {
            const base = p(r * u, r * v, a),
              top = p(s * u, s * v, d);
            member(b, base, top, 0.131, 0.131, steel);
            member(b, base, p(-s * u, s * v, d), 0.071, 0.071, shadow);
            member(b, base, p(s * u, -s * v, d), 0.071, 0.071, shadow);
            if (u === 1) member(b, top, p(-s, s * v, d), 0.082, 0.082, steel);
            if (v === 1) member(b, top, p(s * u, -s, d), 0.082, 0.082, steel);
          }
      }
      for (const [q, y] of arms) {
        member(b, p(0, 0, y), p(0, q, y), 0.25, 0.13, steel);
        member(b, p(0, 0, y + 1.31), p(0, q, y), 0.15, 0.095, steel);
        member(b, p(0, q, y), p(0, q, y - 0.94), 0.19, 0.19, shadow);
        if (!simple)
          for (let k = 1; k < 7; k++)
            member(
              b,
              p(0, q, y - k * 0.13),
              p(0, q, y - k * 0.13 - 0.058),
              0.27,
              0.27,
              0x69776f,
            );
      }
    }
    if (!i) continue;
    for (const [q, y] of arms) {
      const a = at(i - 1, 0, q, y - 0.94),
        d = p(0, q, y - 0.94),
        l = Math.hypot(d[0] - a[0], d[2] - a[2]);
      const wire = (t: number): V => [
        a[0] + t * (d[0] - a[0]),
        a[1] + t * (d[1] - a[1]) - 0.00091 * l * l * t * (1 - t),
        a[2] + t * (d[2] - a[2]),
      ];
      for (let k = 0; k < 16; k++) {
        const [x, , z] = wire((k + 0.5) / 16);
        if (inside(x, z))
          member(b, wire(k / 16), wire((k + 1) / 16), 0.037, 0.037, shadow);
      }
    }
  }
}

function scrub(b: Batch, net: Network, inside: Contains, simple: boolean) {
  for (const [x, z, h] of [
    [44524, 11482, 7],
    [44561, 11593, 4.2],
    [44598, 11654, 5.1],
    [44569, 11721, 6.6],
    [44540, 11743, 5.3],
    [44523, 11763, 4.4],
    [44538, 11780, 5.6],
    [44641, 11695, 6.1],
    [44639, 11700, 4.3],
    [44638, 11704, 6.2],
  ]) {
    if (inside(x, z))
      datePalm(b, x, net.height(x, z) - 0.82, z, h, x * 7 + z, !simple);
  }
  for (let z = 11460; z < 11796; z += 2) {
    const rand = rng(z * 1209);
    for (let k = 0; k < (simple ? 2 : 5); k++) {
      const v = z + rand() * 2,
        d = k === 0 ? 1.1 : 2.5 + rand() * 13.3;
      const x = railing(v, -1) - d * scale(v);
      const r = rand(),
        seed = Math.floor(rand() * 1e6);
      if (!inside(x, v) || (v < 11544 && d > 3)) continue;
      const y = net.bends.terrain(net, x, v, net.height(x, v)) - 0.6;
      rosette(b, x, y, v, 0.51 + r * 1.52, rng(seed), simple);
    }
  }
}

function returningLane(
  b: Batch,
  net: Network,
  inside: Contains,
  simple: boolean,
) {
  const access = net.bends.access;
  if (!access.spans.size) return;
  const f = (t: number, d: number, h = 0): V => {
    const a = access.point(t - 0.12),
      p = access.point(t),
      q = access.point(t + 0.12);
    const m = d / Math.hypot(q.x - a.x, q.z - a.z);
    return [
      p.x - m * (q.z - a.z),
      access.height(net, p) + h,
      p.z + m * (q.x - a.x),
    ];
  };
  const wall = (t: number, s: number) => {
    const [x, y, z] = f(t, s * 1.93);
    return s > 0 ? 0.46 : Math.max(0.66, net.height(x + 2, z) - y + 0.16);
  };
  for (let u = 3.64; u < access.length + 4.49;) {
    const v = Math.min(access.length + 4.49, Math.floor(u * 2 + 1) * 0.5);
    const mid = access.point((u + v) * 0.5);
    if (inside(mid.x, mid.z)) {
      b.quad(
        f(u, -1.85, 0.012),
        f(v, -1.85, 0.012),
        f(v, 1.85, 0.012),
        f(u, 1.85, 0.012),
        0x6c6d6c,
      );
      for (const s of [-1, 1]) {
        const p = (t: number, d: number, h: number) => f(t, d * s, h);
        const top = (t: number, d: number) => p(t, d, wall(t, s));
        if (u < 7) continue;
        b.quad(
          p(u, 1.85, -3.95),
          p(v, 1.85, -3.95),
          top(v, 1.85),
          top(u, 1.85),
          0x978977,
        );
        b.quad(top(u, 1.85), top(v, 1.85), top(v, 2.1), top(u, 2.1), 0xd3c6ae);
        b.quad(
          top(u, 2.1),
          top(v, 2.1),
          p(v, 2.1, -3.95),
          p(u, 2.1, -3.95),
          0x9c8a72,
        );
        if (!simple && u % 3 === 0)
          member(b, p(u, 1.83, -3.25), top(u, 1.83), 0.09, 0.125, 0x897d6a);
        if (u === 7)
          b.quad(
            p(u, 1.85, -1),
            top(u, 1.85),
            top(u, 2.1),
            p(u, 2.1, -1),
            0xafa38f,
          );
      }
    }
    u = v;
  }
}
export function countryRoad(
  b: Batch,
  props: Batch,
  net: Network,
  inside: Contains,
  simple: boolean,
  wet?: WetReflection,
) {
  const h = (x: number, z: number) => net.bends.height(net, x, z);
  const v = (x: number, z: number, y = 0): V => [x, h(x, z) + y, z];
  const color = wet ? 0x343b40 : 0x4c4e51;
  for (let z = north; z < south;) {
    const t = Math.min(Math.floor(z) + 1, south);
    if (inside(axis((z + t) * 0.5), (z + t) * 0.5)) {
      for (const side of [-1, 1]) {
        const f = (u: number, q: number) =>
          v(axis(u) * (1 - q) + shoulder(u, side) * q, u);
        const P = (u: number, q: number, y = 0): V => {
          const x = railing(u, side);
          return [x + q * scale(u) * side, h(x, u) + y, u];
        };
        for (const q of [0, 0.5])
          b.quad(f(z, q), f(t, q), f(t, q + 0.5), f(z, q + 0.5), color);
        const open = !barrier(z + 0.1, side);
        const field = (u: number) => {
          const [x, , a] = P(u, side < 0 ? 2.8 : 3.85);
          return [
            x,
            net.bends.terrain(net, x, a, net.height(x, a)) - 0.43,
            a,
          ] as V;
        };
        b.quad(
          f(z, 1),
          f(t, 1),
          P(t, 0, -0.013),
          P(z, 0, -0.013),
          open ? 0x696964 : 0x887558,
        );
        if (!open) {
          if (side === -1) {
            // Folded galvanized roadside barrier on the valley side.
            const fold = simple
              ? [
                  [0.42, -0.07],
                  [0.77, -0.07],
                ]
              : [
                  [0.4, 0],
                  [0.44, -0.076],
                  [0.54, -0.076],
                  [0.58, -0.013],
                  [0.64, -0.013],
                  [0.68, -0.076],
                  [0.78, -0.076],
                  [0.82, 0],
                ];
            for (let i = 1; i < fold.length; i++) {
              const [a, r] = fold[i - 1],
                [d, s] = fold[i];
              props.quad(
                P(z, r, a),
                P(t, r, a),
                P(t, s, d),
                P(z, s, d),
                [0x8c9497, 0xb4bbb7, 0x889292, 0x666d6e][i % 4],
              );
            }
            if (z % 3 === 0)
              member(
                props,
                P(z, 0.07, -0.37),
                P(z, 0.07, 0.83),
                0.124,
                0.126,
                0x737877,
              );
            if (z % 12 === 0) {
              member(
                props,
                P(z, 0.09, 0.66),
                P(z, 0.09, 1.04),
                0.055,
                0.067,
                0x5e6365,
              );
              member(
                props,
                P(z, 0.08, 0.92),
                P(z, 0.08, 1.03),
                0.108,
                0.099,
                0xe3aa3e,
              );
            }
            b.quad(
              P(z, 0, -2.8),
              P(t, 0, -2.8),
              P(t, 0, -0.012),
              P(z, 0, -0.012),
              0x897d6a,
            );
            b.quad(
              P(z, 0, -0.02),
              P(t, 0, -0.02),
              field(t),
              field(z),
              0x807153,
            );
          } else {
            const crest = (u: number) =>
              Math.max(0.69, field(u)[1] - P(u, 0)[1] + 0.26);
            const cap = (u: number, q: number) => P(u, q, crest(u));
            b.quad(
              P(z, -0.15, -0.67),
              P(t, -0.15, -0.67),
              cap(t, -0.15),
              cap(z, -0.15),
              0x847968,
            );
            b.quad(
              cap(z, -0.15),
              cap(t, -0.15),
              cap(t, 0.23),
              cap(z, 0.23),
              0xc7b99f,
            );
            b.quad(cap(z, 0.23), cap(t, 0.23), field(t), field(z), 0x92815d);
            member(props, cap(z, -0.14), cap(t, -0.14), 0.12, 0.105, 0xc0ad90);
            if (!simple && z % 6 === 0)
              member(
                props,
                cap(z, 0.05),
                P(z, 0.05, crest(z) + 1.14),
                0.056,
                0.061,
                0x605e58,
              );
            if (!simple)
              for (let j = 0; j < 3; j++)
                member(
                  props,
                  P(z, 0.05, crest(z) + 0.27 + 0.38 * j),
                  P(t, 0.05, crest(t) + 0.27 + 0.38 * j),
                  0.018,
                  0.019,
                  0x746e64,
                );
            if (z % 5 === 1 && !simple)
              rosette(
                props,
                ...P(z, 0.56, crest(z) - 0.26),
                0.61,
                rng(z),
                false,
              );
          }
          if (!barrier(z - 1, side) || !barrier(t + 0.05, side)) {
            const u = !barrier(z - 1, side) ? z : t;
            const top =
              side < 0
                ? -0.021
                : Math.max(0.69, field(u)[1] - P(u, 0)[1] + 0.26);
            b.quad(
              P(u, -0.15, -1.3),
              P(u, -0.15, top),
              field(u),
              P(u, 2.7, -1.3),
              0x807668,
            );
          }
        } else {
          b.quad(
            P(z, 0, -0.013),
            P(t, 0, -0.013),
            field(t),
            field(z),
            0x8d7e63,
          );
        }
      }
    }
    z = t;
  }
  for (const {
    a: [x, z],
    b: [X, Z],
    width,
  } of roadMarks) {
    if (!inside((x + X) / 2, (z + Z) / 2)) continue;
    const n = (0.5 * width) / Math.hypot(X - x, Z - z),
      dx = (Z - z) * n,
      dz = (x - X) * n;
    b.quad(
      v(x - dx, z - dz, 0.014),
      v(X - dx, Z - dz, 0.014),
      v(X + dx, Z + dz, 0.014),
      v(x + dx, z + dz, 0.014),
      0xe0ded2,
    );
  }
  const fixtures: V[] = [];
  for (const z of lamps) {
    const x = railing(z, 1);
    const m = axis(z + 0.5) - axis(z - 0.5);
    const p = (q: number, y: number): V => [
      x + q / scale(z),
      h(x, z) + y,
      z - (q * m) / scale(z),
    ];
    fixtures.push(p(-1.98, 6.89));
    if (!inside(x, z)) continue;
    const metal = 0x9ca5a5;
    member(props, p(0.06, -0.34), p(0.06, 1.68), 0.183, 0.183, 0x818884);
    member(props, p(0.06, 1.68), p(0.06, 6.27), 0.106, 0.106, metal);
    member(props, p(0.06, 6.27), p(-0.36, 6.88), 0.096, 0.096, metal);
    member(props, p(-0.36, 6.88), p(-1.68, 7.08), 0.082, 0.082, metal);
    member(props, p(-1.57, 7.06), p(-2.39, 7.05), 0.34, 0.15, 0x697377);
    member(
      props,
      p(-1.62, 6.97),
      p(-2.32, 6.96),
      0.285,
      0.051,
      streetLens(0xffefd1),
    );
    props.lamps.push(p(-1.98, 6.89));
  }
  returningLane(props, net, inside, simple);
  scrub(props, net, inside, simple);
  if (!b.xyz.length) return;
  const road = b.mesh(undefined, wet);
  road.name = "GC-340 · Carretera General a Tamaraceite";
  const uv = [];
  for (let j = 0; j < b.xyz.length; j += 3) {
    const x = b.xyz[j],
      z = b.xyz[j + 2],
      mid = axis(z);
    // Use the entire line in every sector so a lamp continues to
    // illuminate the next tile after its pole leaves the active set.
    let pool = 0;
    for (const [u, y, w] of fixtures) {
      if (Math.abs(w - z) > 27) continue;
      const dy = Math.max(2, y - b.xyz[j + 1]);
      const dist = (x - u) ** 2 + (w - z) ** 2;
      pool +=
        ((48 * dy) / (dist + dy * dy) ** 1.5) * Math.max(0, 1 - dist / 720);
    }
    uv.push(
      (x - mid) / Math.abs(border(z, x >= mid ? 1 : -1) - mid),
      z - 11400,
      b.xyz[j + 1] - h(mid, z),
      pool,
    );
  }
  road.geometry.setAttribute("valley", new Float32BufferAttribute(uv, 4));
  const mat = road.material,
    compile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => (wet ? "western-wet" : "western-sun");
  mat.onBeforeCompile = (shader, renderer) => {
    compile.call(mat, shader, renderer);
    shader.vertexShader =
      "attribute vec4 valley; varying vec4 vSlope;\n" +
      shader.vertexShader.replace(
        "gcPosition=position;",
        "gcPosition=position;vSlope=valley;",
      );
    shader.fragmentShader =
      "varying vec4 vSlope;\n" +
      shader.fragmentShader
        .replace(
          "#include <opaque_fragment>",
          `
      #if NUM_HEMI_LIGHTS > 0
        float night340=1.-smoothstep(.27,.82,hemisphereLights[0].skyColor.b);
        outgoingLight+=diffuseColor.rgb*night340*vSlope.w*vec3(.43,.354,.225);
      #endif
      #include <opaque_fragment>
      `,
        )
        .replace(
          "#include <lights_fragment_begin>",
          `
  float q340=abs(vSlope.x);
  float patches340=gcNoise(vSlope.xy*vec2(4.5,.25));
  if(q340<1.19){
   float tyre340=abs(abs(q340-.5)-.228+.042*(patches340-.5));
   float grit340=smoothstep(.86,1.21,q340)*(.34+grain*.29);
   diffuseColor.rgb*=1.061+.15*patches340-(1.-smoothstep(.021,.143,tyre340))*(.145+.11*grain);
   if(vColor.r>.61)diffuseColor.rgb*=.49+.32*grain+.31*gcNoise(surface*6.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.143,.102,.069),grit340);
  }else if(vSlope.x>1.19&&vSlope.z>.032){
    vec2 masonry=vec2(vSlope.y*1.44,vSlope.z*3.1);
    masonry.x+=.45*floor(masonry.y);
    masonry+=.14*(gcNoise(masonry*4.)-.5);
    float joint340=min(abs(fract(masonry.x)-.5),abs(fract(masonry.y)-.5));
    float face340=hash2(floor(masonry+.5));
    diffuseColor.rgb*=.42+.47*face340+.27*grain+.21*smoothstep(.018,.08+fwidth(vSlope.y),joint340);
    diffuseColor.rgb*=.56+.44*smoothstep(0.,.61,vSlope.z);
  }else diffuseColor.rgb*=.41+.34*patches340+.66*grain;
  #include <lights_fragment_begin>
  `,
        );
  };
  return road;
}

// Two nested Catastro parts. Both use the same platform. Applying the
// maximum surrounding MDT elevation to each part buried the roof room
// and placed a generic door on an exposed retaining face.
export function terrace(b: Batch, raw: number[], net: Network, near: boolean) {
  const base = raw[1] === 446401 && raw[2] === 116594;
  const upper = raw[1] === 446472 && raw[2] === 116612;
  if (
    (!base && !upper) ||
    raw.length !== 9 ||
    net.bends.access.landing === undefined
  )
    return false;
  const y = net.bends.access.landing,
    top = y + raw[0] / 10;
  const vertices = (j: number, h: number): V => [
    raw[1 + j * 2] / 10,
    h,
    raw[2 + j * 2] / 10,
  ];
  b.quad(
    vertices(0, top),
    vertices(1, top),
    vertices(2, top),
    vertices(3, top),
    base ? 0xe5ddd0 : 0xc27356,
  );
  for (let j = 0; j < 4; j++) {
    const a = vertices(j, top),
      d = vertices((j + 1) % 4, top);
    const w = Math.hypot(d[0] - a[0], d[2] - a[2]),
      dx = (d[0] - a[0]) / w,
      dz = (d[2] - a[2]) / w;
    const f = (t: number, h: number, o = 0): V => [
      a[0] + t * dx + o * dz,
      h,
      a[2] + t * dz - o * dx,
    ];
    const panel = (
      l: number,
      r: number,
      bot: number,
      hi: number,
      o: number,
      color: number,
    ) => b.quad(f(l, bot, o), f(r, bot, o), f(r, hi, o), f(l, hi, o), color);
    panel(
      0,
      w,
      base ? y - 5.3 : top - 3.1,
      top,
      0,
      upper ? 0xddd4bd : 0xefe9dc,
    );
    if (base) panel(0, w, y - 5.3, y + 0.19, 0.03, 0x89776a);
    member(b, f(0, top + 0.17), f(w, top + 0.17), 0.16, 0.41, 0xe9e5d7);
    member(b, f(0, top - 0.12), f(w, top - 0.12), 0.31, 0.1, 0xf6f1e7);
    if (base && j === 2) {
      const t = w - 1.82;
      panel(t - 1.39, t + 1.39, y - 0.04, y + 2.61, 0.07, 0x594e44);
      panel(t - 1.29, t + 1.29, y, y + 2.53, 0.1, 0x6a807b);
      if (near) {
        for (let i = 1; i < 20; i++)
          panel(
            t - 1.29,
            t + 1.29,
            y + 0.12 * i,
            y + 0.12 * i + 0.019,
            0.13,
            0x415854,
          );
        member(
          b,
          f(t - 1.51, y + 2.66, 0.25),
          f(t + 1.51, y + 2.66, 0.25),
          0.65,
          0.115,
          0xcdab84,
        );
        member(
          b,
          f(t - 1.3, y + 0.15, 0.13),
          f(t + 1.3, y + 0.15, 0.13),
          0.04,
          0.15,
          0x354747,
        );
      }
    }
    const count = upper ? 3 : 6;
    for (let i = 0; i < count; i++) {
      if (base && j === 2 && i === count - 1) continue;
      const t = ((i + 0.5) * w) / count,
        low = top - 2.2;
      panel(t - 0.8, t + 0.8, low - 0.11, low + 1.59, 0.046, 0xb7a388);
      panel(t - 0.68, t + 0.68, low, low + 1.48, 0.06, 0x30424c);
      if (!near) continue;
      panel(t - 0.023, t + 0.023, low, low + 1.48, 0.082, 0xd4e1d8);
      member(
        b,
        f(t - 0.82, low - 0.07, 0.095),
        f(t + 0.82, low - 0.07, 0.095),
        0.29,
        0.11,
        0xf5ebd8,
      );
      for (const s of [-1, 1]) {
        const u = t + s * 0.636;
        member(
          b,
          f(u, low + 0.02, 0.08),
          f(u, low + 1.44, 0.08),
          0.09,
          0.076,
          0x51746b,
        );
      }
      for (let k = 0; k < ((i * 3 + j) % 7) + 2; k++)
        panel(
          t - 0.69,
          t + 0.69,
          low + 1.42 - 0.097 * k,
          low + 1.51 - 0.097 * k,
          0.104,
          k % 2 ? 0x6a8a7f : 0x618379,
        );
    }
  }
  return true;
}
