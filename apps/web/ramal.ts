import { streetLens } from "./street-lighting.ts";
import { depot } from "./depot.ts";
import { Float32BufferAttribute } from "three";
import {
  gate,
  opposite,
  eastWall,
  start,
  end,
  portal,
  divider,
  inner,
  median,
  outer,
  right,
  railX,
  rampMarks,
} from "../../core/ramal.ts";
import type { Network } from "../../core/network.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";
import type { WetReflection } from "./weather.ts";

type Contains = (x: number, z: number) => boolean;
const zinc = 0x9ba5a8,
  foot = 0x666868,
  cement = 0xafa998;

// Add the narrow maintenance ledge, railing and longitudinal ribs to
// the two OSM decks. All offsets are illustrative section dimensions.
function decks(b: Batch, net: Network, inside: Contains, simple: boolean) {
  for (const i of net.ramp.bridges) {
    const { a, yaw } = net.segment(i),
      l = net.len(i);
    const [lo, hi] = net.decks.get(i)!;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const f = (t: number, q: number, h: number): V => [
      a.x + c * t - s * q,
      lo + ((hi - lo) * t) / l + h,
      a.z + s * t + c * q,
    ];
    for (let d = 0; d < l; d += 2.5) {
      const v = Math.min(d + 2.5, l);
      const [x, , z] = f((d + v) / 2, 0, 0);
      if (!inside(x, z)) continue;
      for (const sign of [-1, 1]) {
        const bar = (q: number, y: number, w: number, h: number, col: number) =>
          member(b, f(d, q * sign, y), f(v, q * sign, y), w, h, col);
        bar(3.64, -0.25, 1.08, 0.72, cement);
        bar(4.21, -0.04, 0.12, 0.43, 0xcac7b8);
        bar(4.16, -0.49, 0.18, 0.16, 0x535756);
        bar(4.06, 1.2, 0.091, 0.088, 0x4c676d);
        bar(4.06, 0.53, 0.065, 0.065, 0x658690);
        if (!simple) {
          bar(4.06, 0.87, 0.049, 0.048, 0x658690);
          bar(0.67, -0.76, 0.36, 0.19, 0x7d7a70);
          bar(2.16, -0.76, 0.36, 0.19, 0x8e8d86);
          for (let t = d; t < v; t += 0.5)
            member(
              b,
              f(t, 4.06 * sign, 0.11),
              f(t, 4.06 * sign, 1.22),
              0.047,
              0.047,
              0x49676b,
            );
        }
        member(
          b,
          f(d, 4.06 * sign, 0.11),
          f(d, 4.06 * sign, 1.27),
          0.096,
          0.089,
          0x38565f,
        );
      }
    }
  }
}

export function approach(
  b: Batch,
  props: Batch,
  net: Network,
  inside: Contains,
  simple: boolean,
  wet?: WetReflection,
) {
  const h = (x: number, z: number) => net.ramp.height(x, z);
  const v = (x: number, z: number, y = 0): V => [x, h(x, z) + y, z];
  const asphalt = wet ? 0x343b40 : 0x47494c;
  const grass = 0x8a834e;
  const stripes: number[] = [];
  const surface = (z: number, q: number, ramp: boolean) => {
    const x = railX(z, -1, ramp) * (1 - q) + railX(z, 1, ramp) * q;
    return v(x, z);
  };
  function wall(z: number, t: number, sign: number, ramp: boolean) {
    // Both ends of the last mesh interval still belong to the island.
    const along = (u: number) =>
      railX(Math.min(u, divider - 0.0001), sign, ramp);
    const edge = (u: number) => (z < divider ? along(u) : railX(u, sign, ramp));
    const P = (u: number, q: number, height: number) =>
      v(edge(u) + sign * q, u, height);
    const outside = sign < 0 && ramp;
    const internal = z < divider && (ramp ? sign > 0 : sign < 0);
    if (outside && gate(z + 0.5)) return;
    const deep = outside && z > 11945 && z < 12015;
    const top = (u: number) =>
      Math.max(0.09, net.height(edge(u), u) - h(edge(u), u) - 0.27);
    // Retaining face meets the modelled ground, even where the MDT samples
    // are on the top of the overpass. A short buried skirt closes the toe.
    const lift = (u: number) =>
      internal
        ? 0.12
        : !outside && u >= 11939 && u <= 12022
          ? 0.18
          : deep
            ? Math.max(
                top(u),
                4.6 - 0.34 * Math.max(0, Math.abs(u - 11979) - 14),
              )
            : top(u);
    b.quad(
      P(z, 0, -1.7),
      P(t, 0, -1.7),
      P(t, 0, lift(t)),
      P(z, 0, lift(z)),
      deep ? 0x979586 : 0x978a70,
    );
    if (!internal) {
      b.quad(
        P(z, 0, lift(z)),
        P(t, 0, lift(t)),
        P(t, 0.6, lift(t) - 0.05),
        P(z, 0.6, lift(z) - 0.05),
        deep ? cement : grass,
      );
    }
    if (deep && z % 4 === 0)
      member(
        props,
        P(z, -0.04, 0.05),
        P(z, -0.04, lift(z)),
        0.125,
        0.16,
        0x827c6f,
      );
    b.quad(
      P(z, -0.33, 0.005),
      P(t, -0.33, 0.005),
      P(t, 0, 0.005),
      P(z, 0, 0.005),
      0x6d6c61,
    );
    if (internal && !ramp) return;
    // Folded W-beam section and delineators. Narrower highlight facets catch
    // grazing sunlight without a texture attached to the screen.
    const rim = simple
      ? [
          [0.46, -0.14],
          [0.76, -0.14],
        ]
      : [
          [0.45, -0.08],
          [0.5, -0.17],
          [0.57, -0.161],
          [0.62, -0.085],
          [0.69, -0.17],
          [0.76, -0.153],
          [0.8, -0.076],
        ];
    for (let j = 1; j < rim.length; j++) {
      const [a, x] = rim[j - 1],
        [u, q] = rim[j];
      b.quad(
        P(z, x, a),
        P(t, x, a),
        P(t, q, u),
        P(z, q, u),
        j % 3 === 0 ? 0xcad3d6 : j % 3 === 1 ? 0x899496 : zinc,
      );
    }
    if (z % 4 === 0) {
      member(props, P(z, -0.023, 0), P(z, -0.023, 0.76), 0.082, 0.109, foot);
      if (z % 12 === 0) {
        member(
          props,
          P(z, -0.175, 0.628),
          P(z + 0.125, -0.175, 0.628),
          0.058,
          0.136,
          0x333733,
        );
        member(
          props,
          P(z, -0.182, 0.628),
          P(z + 0.068, -0.182, 0.628),
          0.086,
          0.087,
          outside ? 0xf9bd43 : 0xf8f8e6,
        );
      }
    }
    if (!outside || (z + 2) % 36 !== 0 || deep) return;
    const Y = lift(z);
    member(props, P(z, 0.21, Y), P(z, 0.21, Y + 9.4), 0.135, 0.135, 0x747c7a);
    member(
      props,
      P(z, 0.21, Y + 8.77),
      P(z, -1, Y + 9.54),
      0.088,
      0.09,
      0x606a6c,
    );
    member(
      props,
      P(z, 0.21, Y + 9.34),
      P(z, -2.16, Y + 9.69),
      0.096,
      0.11,
      zinc,
    );
    member(
      props,
      P(z, -1.92, Y + 9.68),
      P(z, -2.85, Y + 9.68),
      0.4,
      0.15,
      0x485152,
    );
    member(
      props,
      P(z, -2, Y + 9.58),
      P(z, -2.81, Y + 9.58),
      0.36,
      0.055,
      streetLens(0xffefd1),
    );
    props.lamps.push(P(z, -2.41, Y + 9.48));
  }
  decks(props, net, inside, simple);
  depot(b, props, net, inside, simple);
  // Mask the MDT crest only at the two lower road beds. Close the verge
  // between decks and support the middle span outside the traffic lanes.
  for (let z = 11939; z <= 12021; z++) {
    if (!inside(opposite(z), z)) continue;
    const t = z + 1;
    const P = (u: number, x: number, y: number): V => [
      x,
      net.ramp.northHeight({ x, z: u }, net.height(x, u)) + y,
      u,
    ];
    const M = (u: number, q: number, y: number) =>
      P(u, railX(u, 1, false) + q, y);
    const E = (u: number, y: number) => P(u, eastWall(u), y);
    const crest = (u: number) =>
      Math.max(
        0.14,
        net.height(eastWall(u), u) - E(u, 0)[1] - 0.12,
        Math.min(5.1, 5.1 - 0.27 * Math.max(0, Math.abs(u - 11990) - 15)),
      );
    b.quad(
      M(z, -0.24, -0.14),
      M(t, -0.24, -0.14),
      P(t, opposite(t) - 4, -0.17),
      P(z, opposite(z) - 4, -0.17),
      foot,
    );
    b.quad(
      M(z, 0.44, -0.38),
      M(t, 0.44, -0.38),
      M(t, 0.44, 0.38),
      M(z, 0.44, 0.38),
      cement,
    );
    b.quad(
      M(z, 0.44, 0.38),
      M(t, 0.44, 0.38),
      M(t, 0.84, 0.38),
      M(z, 0.84, 0.38),
      0xc2bdb2,
    );
    b.quad(
      M(z, 0.84, 0.38),
      M(t, 0.84, 0.38),
      M(t, 0.84, -0.38),
      M(z, 0.84, -0.38),
      foot,
    );
    b.quad(
      P(z, opposite(z) + 4, -0.18),
      P(t, opposite(t) + 4, -0.18),
      E(t, -0.18),
      E(z, -0.18),
      foot,
    );
    b.quad(E(z, -1.45), E(t, -1.45), E(t, crest(t)), E(z, crest(z)), cement);
    if (z % 5 === 0)
      member(props, E(z, -0.3), E(z, crest(z)), 0.125, 0.22, 0x84806f);
    if (z === 11980 || z === 11990) {
      const x = railX(z, 1, false) + 0.61;
      const anchor = { x, z };
      const deck = [...net.ramp.bridges].sort(
        (a, b) => net.project(anchor, a).d - net.project(anchor, b).d,
      )[0];
      const roof = net.roadHeight(anchor, deck) - 0.65;
      const top: V = [x, roof, z];
      member(props, P(z, x, 0.11), top, 1.67, 0.88, 0x89857a);
      member(
        props,
        [x, roof - 0.182, z - 2.64],
        [x, roof - 0.182, z + 2.64],
        1.22,
        0.48,
        cement,
      );
    }
  }
  for (let z = start; z < end;) {
    const t = Math.min(Math.floor(z) + 1, end);
    const separate = z < divider;
    const from = (u: number) => (separate ? Math.min(u, divider - 0.0001) : u);
    for (const ramp of separate && z >= portal ? [true, false] : [true]) {
      const mid = surface(z, 0.5, ramp);
      if (!inside(mid[0], z)) {
        continue;
      }
      const cross = (u: number, q: number) => {
        const x = separate
          ? surface(from(u), q, ramp)[0]
          : railX(u, -1, true) * (1 - q) + railX(u, 1, false) * q;
        return v(x, u);
      };
      const n = separate && ramp ? 2 : 6;
      for (let j = 0; j < n; j++) {
        b.quad(
          cross(z, j / n),
          cross(t, j / n),
          cross(t, (j + 1) / n),
          cross(z, (j + 1) / n),
          asphalt,
        );
      }
      wall(z, t, -1, ramp);
      wall(z, t, 1, ramp);
      if (separate && ramp && z >= portal) {
        const A = (u: number, s: number) =>
          v(railX(from(u), s, s > 0), u, 0.12);
        b.quad(A(z, 1), A(t, 1), A(t, -1), A(z, -1), 0x827861);
        if (t === divider) {
          b.quad(
            A(t, 1),
            A(t, -1),
            v(A(t, -1)[0], t),
            v(A(t, 1)[0], t),
            cement,
          );
          member(props, A(t, 1), A(t, -1), 0.23, 0.44, 0x716d5f);
        }
      }
    }
    z = t;
  }
  for (const {
    a: [x, z],
    b: [X, Z],
    width,
  } of rampMarks) {
    if (!inside((x + X) / 2, (z + Z) / 2)) continue;
    const l = Math.hypot(X - x, Z - z);
    const u = (width * 0.5 * (Z - z)) / l,
      q = (width * 0.5 * (x - X)) / l;
    b.quad(
      v(x - u, z - q, 0.019),
      v(X - u, Z - q, 0.019),
      v(X + u, Z + q, 0.019),
      v(x + u, z + q, 0.019),
      0xebeada,
    );
  }
  if (!b.xyz.length) return;
  for (let i = 0; i < b.xyz.length; i += 3) {
    const x = b.xyz[i],
      z = b.xyz[i + 2];
    const a = outer(z),
      d = inner(z),
      r = right(z),
      m = median(z);
    const qa = (x - a) / (d - a),
      qm = (3 * (x - r)) / (m - r);
    stripes.push(qa, qm, b.xyz[i + 1] - h(x, z));
  }
  const mesh = b.mesh(undefined, wet);
  mesh.name = "GC-23 · Ramal sur";
  mesh.geometry.setAttribute("ramal", new Float32BufferAttribute(stripes, 3));
  const mat = mesh.material,
    compile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => (wet ? "ramal-wet" : "ramal-day");
  mat.onBeforeCompile = (shader, renderer) => {
    compile.call(mat, shader, renderer);
    shader.vertexShader =
      "attribute vec3 ramal; varying vec3 vTrack;\n" +
      shader.vertexShader.replace(
        "gcPosition=position;",
        "gcPosition=position; vTrack=ramal;",
      );
    shader.fragmentShader =
      "varying vec3 vTrack;\n" +
      shader.fragmentShader.replace(
        "#include <lights_fragment_begin>",
        `
 float zRoad=gcPosition.z;
 float spanZ=zRoad-11982.4-(gcPosition.x-46373.)*.366;
 float overhead=1.-smoothstep(3.25,6.6,abs(abs(spanZ)-5.35));

 float trackRoad=min(abs(abs(vTrack.x-.5)-.224),
  vTrack.y<0.||zRoad<11806.?1.:abs(abs(fract(min(2.99,vTrack.y))-.5)-.222));
 float aggregate=gcNoise(vec2(zRoad*.15,vTrack.x*3.1));
 if(abs(vTrack.z)<.028){
 float dirtRoad=max(1.-smoothstep(-.42,.19,vTrack.x),smoothstep(3.,3.26,vTrack.y));
 float wheelRoad=1.-smoothstep(.017,.132,trackRoad+.036*(aggregate-.5));
 diffuseColor.rgb*=1.067+.13*aggregate-wheelRoad*(.116+.163*aggregate);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.132,.102,.069),dirtRoad*(.31+.35*grain));
 if(vColor.r>.68)diffuseColor.rgb*=.69+.38*grain;
 }else{
 vec2 wallUV=vec2(zRoad,vTrack.z);
 float jointRoad=1.-smoothstep(.012,.034+fwidth(zRoad),abs(mod(zRoad+.025,4.)-.025));
 diffuseColor.rgb*=.72+.35*gcNoise(wallUV*vec2(2.5,.37))+.18*grain-.27*jointRoad;
 }
 diffuseColor.rgb*=1.-overhead*.33;
 #include <lights_fragment_begin>
 `,
      );
  };
  return mesh;
}
