import { trackLoop } from "./parque.ts";
import * as T from "three";
import plan from "../../core/parque.json";
import { offset } from "../../core/parking.ts";
import { rng, type Network, type Pose } from "../../core/network.ts";
import measurements from "./ponds.json";
import { WetReflection } from "./weather.ts";
import type { Batch, V } from "./world.ts";

const keys: Record<string, number> = measurements.keys;
export function gardenBuilding(row: number[]) {
  return row[1] < 457850 ||
    row[1] > 458900 ||
    row[2] < 109300 ||
    row[2] > 113100
    ? undefined
    : keys[row.slice(1).join(",")];
}

type Frame = (x: number, z: number, y: number) => V;
function block(
  b: Batch,
  p: Frame,
  l: number,
  r: number,
  a: number,
  d: number,
  lo: number,
  hi: number,
  c: number,
  top = c,
) {
  b.quad(p(l, a, hi), p(l, d, hi), p(r, d, hi), p(r, a, hi), top);
  for (const x of [l, r])
    b.quad(p(x, a, lo), p(x, d, lo), p(x, d, hi), p(x, a, hi), c);
  for (const z of [a, d])
    b.quad(p(l, z, lo), p(r, z, lo), p(r, z, hi), p(l, z, hi), c);
}

function lodge(
  b: Batch,
  net: Network,
  o: Pose,
  outline: typeof plan.cafe,
  detail: boolean,
) {
  const [a, d, e, g] = outline.points.map(([u, v]) => offset(o, u, v));
  const l = Math.hypot(d.x - a.x, d.z - a.z),
    w = Math.hypot(g.x - a.x, g.z - a.z);
  const y = Math.max(...[a, d, e, g].map((p) => net.height(p.x, p.z))) + 0.07;
  const p: Frame = (u, v, h) => {
    const x = u / l,
      z = v / w;
    const at = (k: "x" | "z") =>
      (1 - x) * ((1 - z) * a[k] + z * g[k]) + x * ((1 - z) * d[k] + z * e[k]);
    return [at("x"), y + h, at("z")];
  };
  const cafe = outline.id === plan.cafe.id,
    hut = l < 5,
    h = hut ? 2.45 : cafe ? 3.45 : 2.86;
  const timber = 0x875338,
    frame = 0x413c34,
    white = 0xe1cfaa;
  block(b, p, -0.15, l + 0.15, -0.15, w + 0.15, -2, 0, 0x897d6a, 0xb7aa93);
  block(b, p, 0, l, 0, w, 0, h, hut ? timber : 0xd9ba89);
  const glass = 0x34494f;
  if (hut) {
    for (let i = 0; i < 16; i++) {
      const v = 0.15 * i + 0.09;
      block(b, p, -0.017, l + 0.017, -0.015, w + 0.015, v, v + 0.025, 0x553926);
    }
    for (const z of [0, w]) {
      const k = z === 0 ? -0.04 : 0.04;
      block(b, p, l * 0.27, l * 0.73, z, z + k, 0.83, 1.91, frame);
      block(b, p, l * 0.29, l * 0.71, z + k, z + 2 * k, 0.88, 1.87, glass);
      b.tri(p(0, z, h), p(l, z, h), p(l * 0.5, z, h + 1.03), timber);
    }
    for (const x of [-0.22, l + 0.22])
      b.quad(
        p(x, -0.3, h - 0.1),
        p(x, w + 0.3, h - 0.1),
        p(l / 2, w + 0.3, h + 1.06),
        p(l / 2, -0.3, h + 1.06),
        0x973f31,
      );
    return;
  }
  block(
    b,
    p,
    -0.3,
    l + 0.3,
    -0.25,
    w + 0.25,
    h - 0.22,
    h + 0.12,
    white,
    0x8e8477,
  );
  for (const x of [0, l]) {
    const sign = x ? 1 : -1,
      n = cafe ? 7 : 3;
    for (let i = 0; i < n; i++) {
      const v = 0.47 + (i * (w - 0.94)) / n,
        end = v + (w - 0.94) / n - 0.08;
      const door = !cafe && i === 1;
      const low = cafe ? 0.38 : door ? 0.01 : 1.75;
      block(b, p, x, x + sign * 0.044, v, end, low, h - 0.47, frame);
      block(
        b,
        p,
        x + sign * 0.05,
        x + sign * 0.064,
        v + 0.05,
        end - 0.05,
        low + 0.058,
        h - 0.54,
        door ? timber : glass,
      );
      if (detail)
        for (let k = 0; k < 4; k++)
          block(
            b,
            p,
            x + sign * 0.068,
            x + sign * 0.1,
            v,
            end,
            h - 0.66 - k * 0.093,
            h - 0.64 - k * 0.093,
            white,
          );
    }
  }
  for (const z of [0, w]) {
    const sign = z ? 1 : -1;
    for (let j = 0; j < 5; j++) {
      const u = 0.4 + (j * (l - 0.8)) / 5;
      block(
        b,
        p,
        u,
        u + (l - 0.8) / 5 - 0.09,
        z,
        z + 0.045 * sign,
        cafe ? 0.4 : 1.89,
        h - 0.43,
        glass,
      );
    }
    block(b, p, -0.07, l + 0.07, z, z + sign * 0.09, 0.03, 0.35, 0x806e59);
  }
  if (!cafe) return;
  // The mapped terrace shares its north edge with the cafe. Awnings,
  // seating and shade structures are illustrative.
  const length = Math.hypot(
    ...plan.terrace.points[0].map((x, i) => plan.terrace.points[1][i] - x),
  );
  block(b, p, l, l + length, 0, w, -1, 0.27, 0x837365, 0xc3ac8c);
  for (let i = 0; i < 22; i++) {
    const v = (w * i) / 22;
    b.quad(
      p(l, v, 2.95),
      p(l + 2.6, v, 2.38),
      p(l + 2.6, v + w / 22, 2.38),
      p(l, v + w / 22, 2.95),
      i % 2 ? 0xa64c37 : white,
    );
  }
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 3; k++) {
      const u = l + 2.5 + j * 4.15,
        v = 2 + k * 3.86;
      block(
        b,
        p,
        u - 0.055,
        u + 0.055,
        v - 0.055,
        v + 0.055,
        0.27,
        1.03,
        frame,
      );
      block(
        b,
        p,
        u - 0.56,
        u + 0.56,
        v - 0.48,
        v + 0.48,
        0.99,
        1.06,
        timber,
        0xe1d7b4,
      );
      if (detail)
        for (const s of [-1, 1]) {
          const x = u + s * 0.93;
          for (const a of [-0.18, 0.18])
            for (const z of [-0.18, 0.18])
              b.beam(
                p(x + a, v + z, 0.27),
                p(x + a, v + z, 0.71),
                0.022,
                frame,
              );
          block(
            b,
            p,
            x - 0.21,
            x + 0.21,
            v - 0.21,
            v + 0.21,
            0.69,
            0.74,
            frame,
          );
          block(
            b,
            p,
            x + 0.2 * s,
            x + 0.25 * s,
            v - 0.21,
            v + 0.21,
            0.73,
            1.16,
            0x4c766b,
          );
        }
      if (!j || (j + k) % 2) continue;
      b.beam(p(u, v, 1), p(u, v, 2.94), 0.03, frame);
      for (let i = 0; i < 10; i++) {
        const pt = (n: number) =>
          p(
            u + 1.64 * Math.cos((n * Math.PI) / 5),
            v + 1.64 * Math.sin((n * Math.PI) / 5),
            2.45,
          );
        b.tri(pt(i), pt(i + 1), p(u, v, 2.94), i % 2 ? white : 0xe9e1d3);
      }
    }
}

function basin(
  b: Batch,
  origin: Pose,
  level: number,
  outline: typeof plan.lake,
) {
  const pts = outline.points.map(([u, v]) => {
    const p = offset(origin, u, v);
    return new T.Vector2(p.x, p.z);
  });
  if (T.ShapeUtils.isClockWise(pts)) pts.reverse();
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      pts.flatMap((p) => [p.x, level, p.y]),
      3,
    ),
  );
  geometry.setIndex(
    T.ShapeUtils.triangulateShape(pts, []).flatMap(([a, c, d]) => [a, d, c]),
  );
  geometry.computeVertexNormals();
  // Continuous coping around the irregular banks. Clamp mitres near tight bends.
  const rim = pts.map((p, i) => {
    const prev = pts[(i + pts.length - 1) % pts.length],
      next = pts[(i + 1) % pts.length];
    const a = p.clone().sub(prev).normalize(),
      c = next.clone().sub(p).normalize();
    const tangent = a
      .clone()
      .add(c)
      .normalize()
      .multiplyScalar(
        0.48 / Math.max(0.5, a.dot(a.clone().add(c).normalize())),
      );
    return new T.Vector2(p.x + tangent.y, p.y - tangent.x);
  });
  const point = (i: number, h: number, outer = false): V => {
    const v = (outer ? rim : pts)[i % pts.length];
    return [v.x, level + h, v.y];
  };
  for (let i = 0; i < pts.length; i++) {
    for (const out of [true, false]) {
      b.quad(
        point(i, -3.3, out),
        point(i + 1, -3.3, out),
        point(i + 1, 0.16, out),
        point(i, 0.16, out),
        out ? 0x837968 : 0x444c41,
      );
      b.quad(
        point(i, 0.16, out),
        point(i + 1, 0.16, out),
        point(i + 1, 0.24, out),
        point(i, 0.24, out),
        0x67554a,
      );
    }
    b.quad(
      point(i, 0.24),
      point(i + 1, 0.24),
      point(i + 1, 0.24, true),
      point(i, 0.24, true),
      i % 3 ? 0xa09682 : 0xb3a38b,
    );
  }
  return geometry;
}

function sheet(
  time: T.Uniform<number>,
  wind: T.Uniform<T.Vector2>,
  reflection?: WetReflection,
) {
  const mat = new T.MeshPhongMaterial({
    color: 0x449898,
    specular: 0x94b6ae,
    shininess: 110,
  });
  mat.customProgramCacheKey = () => (reflection ? "reflecting-pool" : "pool");
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = time;
    shader.uniforms.lakeWind = wind;
    shader.uniforms.fountain = { value: new T.Vector2(...measurements.jet) };
    if (reflection) {
      shader.uniforms.lakeView = { value: reflection.matrix };
      shader.uniforms.trees = { value: reflection.target.texture };
    }
    shader.vertexShader =
      "varying vec3 pond;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npond=position;",
      );
    shader.fragmentShader =
      "varying vec3 pond; uniform float seconds; uniform vec2 fountain,lakeWind;\n" +
      (reflection ? "uniform sampler2D trees; uniform mat4 lakeView;\n" : "") +
      shader.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          `
      #include <normal_fragment_maps>
      vec2 p=pond.xz-fountain;
      float radius=length(p);
      float az=dot(p,vec2(.74,-.62));
      vec2 drift=p+vec2(.34,-.17)*seconds;
      vec2 breeze=drift+.25*sin(drift.yx*vec2(2.12,3.37)+sin(drift*.7));
      float phase=dot(breeze,vec2(3.71,7.53))+.8*sin(1.7*az+seconds*.85);
      vec2 ripple=vec2(sin(phase),cos(phase*.92+dot(breeze,vec2(-4.3,.24))));
      ripple+=.53*sin(breeze.yx*15.3+seconds*vec2(-2.6,2.1));
      ripple+=.35*cos(breeze*23.1+sin(breeze.yx*5.1)+seconds*.85);
      ripple+=p/max(.01,radius)*cos(radius*7.4-seconds*6.2)*exp(-.15*radius)*2.;
      float gust=length(lakeWind);
      vec2 dir=lakeWind/max(gust,.01);
      ripple+=dir*sin(dot(dir,p)*9.-seconds*8.4+.68*sin(phase))*.095*gust;
      normal=normalize(normal+mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y)*.035);
      diffuseColor.rgb*=.85+.041*ripple.x+.024*ripple.y;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.85,.82),.83*(1.-smoothstep(.2,1.86,radius+.18*ripple.y)));
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      ${
        reflection
          ? `
      vec4 clip=lakeView*vec4(pond,1.);
      vec2 uv=clip.xy/max(.001,clip.w)*.5+.5+ripple*.005;
      vec2 border=min(uv,1.-uv);
      float fresnel=.26+.65*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
      outgoingLight=mix(outgoingLight,texture2D(trees,uv).rgb,fresnel*smoothstep(.0,.043,min(border.x,border.y)));
      `
          : ""
      }
      #include <opaque_fragment>
    `,
        );
  };
  return mat;
}

// Constant-flow spray. Each particle has a different launch vector and
// lifetime computed from the ballistic time to the receiving water level.
function spray(
  clock: T.Uniform<number>,
  wind: T.Uniform<T.Vector2>,
  level: number,
  upper: number,
  detail: boolean,
) {
  const rand = rng(158811022),
    positions: number[] = [],
    velocity: number[] = [],
    phase: number[] = [];
  for (let j = 0; j < (detail ? 2200 : 650); j++) {
    const fountain = j % 3 !== 0,
      a = rand() * Math.PI * 2;
    const speed = 0.15 + rand() ** 2 * 0.97,
      high = rand() > 0.24;
    const [x, z] = measurements.jet;
    const v = fountain
      ? (high ? 8.6 : 5.7) + rand() * 1.7
      : 0.12 + rand() * 0.36;
    const drop = fountain ? 0 : 1.24;
    positions.push(
      ...(fountain
        ? [x + rand() * 0.15, level + 0.05, z + rand() * 0.15]
        : [45805.48 + rand() * 0.06, upper + drop, 11020.1 + rand() * 7.95]),
    );
    const duration = (v + Math.sqrt(v * v + 2 * 9.81 * drop)) / 9.81;
    velocity.push(
      fountain ? Math.sin(a) * speed : 1.1 + rand() * 0.75,
      v,
      fountain ? Math.cos(a) * speed : (rand() - 0.5) * 0.51,
    );
    phase.push(rand(), duration, rand());
  }
  const geo = new T.BufferGeometry();
  for (const [name, data] of [
    ["position", positions],
    ["velocity", velocity],
    ["cycle", phase],
  ] as const)
    geo.setAttribute(name, new T.Float32BufferAttribute(data, 3));
  const light = new T.Uniform(1);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { seconds: clock, light, wind },
    vertexShader: `
      attribute vec3 velocity,cycle;
      uniform vec2 wind;
      uniform float seconds;
      varying float mist;
      void main(){
        float t=fract(cycle.x+seconds/cycle.y)*cycle.y;
        vec3 p=position+velocity*t-vec3(0.,4.905*t*t,0.);
        p.xz+=wind*(.085+.075*cycle.z)*t*t;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((43.+cycle.z*76.)/max(1.,-eye.z),1.,14.);
        mist=(.23+.46*cycle.z)*(1.-smoothstep(68.,184.,-eye.z));
      }`,
    fragmentShader: `
      uniform float light;
      varying float mist;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(vec3(.8,.96,1.)*light,mist*(1.-smoothstep(.12,.5,d)));
        #include <colorspace_fragment>
      }`,
  });
  const points = new T.Points(geo, material);
  points.frustumCulled = false;
  return { points, light };
}

export class Ponds {
  readonly root = new T.Group();
  readonly time = new T.Uniform(0);
  readonly wind = new T.Uniform(new T.Vector2());
  readonly reflection?: WetReflection;
  readonly water: T.Mesh;
  readonly level: number;
  readonly light: T.Uniform<number>;
  constructor(b: Batch, net: Network, origin: Pose, quality: number) {
    const detail = quality > 0;
    this.root.name = "Estanques de Juan Pablo II";
    if (detail) this.reflection = new WetReflection(quality);
    for (const building of [
      plan.cafe,
      plan.east,
      plan.west,
      plan.hutA,
      plan.hutB,
    ])
      lodge(b, net, origin, building, detail);
    trackLoop(
      b,
      (u, v, h = 0) => {
        const a = offset(origin, u, v);
        return [a.x, net.height(a.x, a.z) + h, a.z];
      },
      plan.running.points,
    );
    const level = (this.level =
      net.height(...(measurements.jet as [number, number])) + 0.16);
    const upper = net.height(45805.5, 11020) - 0.14;
    this.water = new T.Mesh(
      basin(b, origin, level, plan.lake),
      sheet(this.time, this.wind, this.reflection),
    );
    const pool = new T.Mesh(
      basin(b, origin, upper, plan.pond),
      sheet(this.time, this.wind),
    );
    this.water.receiveShadow = pool.receiveShadow = true;
    const { points, light } = spray(this.time, this.wind, level, upper, detail);
    this.light = light;
    this.root.add(this.water, pool, points);
    const pad = measurements.pad;
    const pier: Frame = (u, v, h) => {
      const p = offset(pad, u, v);
      return [p.x, level + h, p.z];
    };
    const [w, l] = pad.size.map((x) => x / 2);
    block(b, pier, -l, l, -w, w, -0.47, 0.38, 0x695445, 0x926f54);
    for (let i = 0; i < 28; i++)
      block(
        b,
        pier,
        -l + (2 * l * i) / 28,
        -l + (2 * l * (i + 0.94)) / 28,
        -w,
        w,
        0.38,
        0.42,
        0x876b56,
        i % 2 ? 0x9e795c : 0x967359,
      );
    for (const x of [-l + 0.21, l - 0.21])
      for (const v of [-w + 0.2, w - 0.2])
        block(
          b,
          pier,
          x - 0.13,
          x + 0.13,
          v - 0.13,
          v + 0.13,
          0.42,
          0.71,
          0x463c31,
        );
    // The bright stepped structure sits WEST of the upper pool. Keep the
    // path between both bodies of water above ground and dry.
    const fall: Frame = (u, v, h) => [45805.5 + u, upper + h, 11024.1 + v];
    for (let j = 0; j < 4; j++) {
      const dh = 1.24 + j * 0.67;
      block(
        b,
        fall,
        -2 * j - 2,
        -2 * j,
        -4.6,
        4.6,
        -1.7,
        dh,
        0x756858,
        0x658383,
      );
      for (const v of [-4.6, 4.35])
        block(
          b,
          fall,
          -2 * j - 2,
          -2 * j,
          v,
          v + 0.25,
          dh,
          dh + 0.26,
          0x8d7e6a,
        );
      if (j > 0)
        for (let k = 0; k < 18; k++) {
          const a = -4 + k * 0.45;
          b.quad(
            fall(-2 * j, a, dh),
            fall(-2 * j, a + 0.44, dh),
            fall(-2 * j + 0.26, a + 0.44, dh - 0.67),
            fall(-2 * j + 0.27, a, dh - 0.67),
            k % 3 ? 0x87b6bd : 0xc0d6ce,
          );
        }
    }
    const masonry = b.mesh(undefined, undefined, true);
    masonry.castShadow = detail;
    this.root.add(masonry);
  }
  reflect(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    root: T.Group,
    camera: T.PerspectiveCamera,
    t: number,
  ) {
    const y = this.level + root.position.y;
    if (
      !this.reflection ||
      camera.position.y < y ||
      Math.hypot(45840 + root.position.x, 11022 + root.position.z) > 148
    )
      return;
    this.water.visible = false;
    try {
      this.reflection.render(renderer, scene, root, camera, t, 0, 0, 0, y);
    } finally {
      this.water.visible = true;
    }
  }
}
