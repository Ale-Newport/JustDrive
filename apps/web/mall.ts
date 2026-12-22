import type { Trunk } from "../../core/contact.ts";
import * as T from "three";
import plan from "./mall.json";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";
import type { Network } from "../../core/network.ts";

// Revalidate the whole ring before hiding a generic plot. The north
// building straddles both kilometre tiles and the southern one spans three.
const plots = [...plan.plots, ...plan.roofs].map((p) => [
  p.height * 10,
  ...p.outline.flat().map((n) => Math.round(n * 10)),
]);
export function mallIndex(row: number[]) {
  if (row[1] < 450860 || row[1] > 452110 || row[2] < 118090 || row[2] > 121940)
    return -1;
  return plots.findIndex(
    (r) => r.length === row.length && r.every((v, i) => v === row[i]),
  );
}
const metal = 0x5e6b71,
  stone = 0xcfc1a6,
  trim = 0xe5e4d9,
  glass = 0x476879;
type Line = (u: number, y: number, n?: number) => V;

// Simple original wayfinding, without commercial logos or advertisements.
export function lettering(
  group: T.Group,
  f: Line,
  mid: number,
  y: number,
  width: number,
  main: string,
  sub: string,
  tint: string,
  offset: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const c = canvas.getContext("2d")!;
  c.fillStyle = tint;
  c.fillRect(0, 0, 1024, 192);
  c.fillStyle = "#faf9ef";
  c.font = "bold 97px Arial";
  c.textAlign = "center";
  c.fillText(main, 512, 112, 948);
  c.fillStyle = "#e8ded3";
  c.font = "bold 30px Arial";
  c.fillText(sub, 512, 161);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const sign = new T.Mesh(
    new T.PlaneGeometry(width, (width * 192) / 1024),
    new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.41,
      roughness: 0.72,
    }),
  );
  const [x, h, z] = f(mid, y, offset),
    [X, , Z] = f(mid, y, offset + 1);
  sign.position.set(x, h, z);
  sign.rotation.y = Math.atan2(X - x, Z - z);
  group.add(sign);
}

export function shell(
  b: Batch,
  points: number[][],
  bottom: number,
  top: number,
  base: number,
  roof: number,
) {
  const ring = points.map(([x, z]) => new T.Vector2(x, z));
  const corners = ring.map((p) => [p.x, top, p.y] as V);
  for (const [a, d, c] of T.ShapeUtils.triangulateShape(ring.slice(), []))
    b.tri(corners[a], corners[d], corners[c], roof);
  const sign = T.ShapeUtils.isClockWise(ring) ? -1 : 1;
  return ring.map((a, i) => {
    const d = ring[(i + 1) % ring.length],
      w = a.distanceTo(d),
      dx = (d.x - a.x) / w,
      dz = (d.y - a.y) / w;
    const f: Line = (u, y, o = 0) => [
      a.x + dx * u + sign * dz * o,
      y,
      a.y + dz * u - sign * dx * o,
    ];
    b.quad(f(0, bottom), f(w, bottom), f(w, top), f(0, top), base);
    member(b, f(0, top + 0.07), f(w, top + 0.07), 0.19, 0.22, trim);
    return { f, w, dx, dz, i, nx: dz * sign, nz: -dx * sign };
  });
}

function entrance(
  b: Batch,
  f: Line,
  w: number,
  h: number,
  depth: number,
  detail: boolean,
) {
  const p = 0x49585c,
    light = 0xe6e1d7;
  b.quad(f(0, h), f(0, h, depth), f(w, h, depth), f(w, h), p);
  member(b, f(0, h, depth), f(w, h, depth), 0.25, 0.41, light);
  const n = Math.max(1, Math.ceil(w / 6));
  for (let k = 0; k <= n; k++) {
    const x = ((w - 0.68) * k) / n + 0.34;
    member(
      b,
      f(x, h - 6.8, depth - 0.67),
      f(x, h - 0.63, depth - 0.67),
      0.24,
      0.24,
      metal,
    );
    member(b, f(x, h - 1.6, depth - 0.67), f(x, h, depth), 0.13, 0.13, light);
    member(b, f(x, h - 1.6, depth - 0.67), f(x, h, 0.2), 0.13, 0.13, light);
    if (detail)
      member(b, f(x, h - 0.06, 0.04), f(x, h - 0.06, depth), 0.1, 0.19, trim);
  }
}
function dome(b: Batch, x: number, z: number, r: number, roof: number) {
  const f = (i: number, j: number): V => {
    const a = (i * Math.PI) / 12,
      t = (j * Math.PI) / 10;
    return [
      x + r * Math.cos(t) * Math.cos(a),
      roof + 0.3 + r * 0.38 * Math.sin(t),
      z + r * Math.cos(t) * Math.sin(a),
    ];
  };
  for (let i = 0; i < 24; i++) {
    member(b, f(i, 0), f(i + 1, 0), 0.32, 0.67, trim);
    for (let j = 0; j < 5; j++) {
      const tint = (i + j) % 3 === 0 ? 0x658495 : 0x98b2bd;
      b.tri(f(i, j), f(i, j + 1), f(i + 1, j), tint);
      if (j < 4) b.tri(f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), tint);
      if (i % 2 === 0) member(b, f(i, j), f(i, j + 1), 0.124, 0.13, 0xdbdcd7);
      if (j === 2) member(b, f(i, j), f(i + 1, j), 0.1, 0.11, trim);
    }
  }
}

function curtain(
  b: Batch,
  wall: ReturnType<typeof shell>[number],
  low: number,
  high: number,
  detail: boolean,
  south: boolean,
) {
  const { w, f, dx, dz } = wall;
  const n = Math.max(1, Math.round(w / (detail ? 2.16 : 4.7)));
  const tile = (i: number, y: number, h: number, color: number, z: number) => {
    const a = (w * i) / n,
      d = (w * (i + 1)) / n;
    b.quad(f(a, y, z), f(d, y, z), f(d, h, z), f(a, h, z), color);
  };
  for (let j = 0; j < n; j++) {
    const u = (w * j) / n;
    const dark = south && j % 10 > 6;
    tile(j, low, high - 0.48, dark ? 0x746e63 : glass, 0.049);
    const index = b.xyz.length;
    if (!dark) {
      tile(j, low + 0.24, high - 0.81, j % 4 ? 0x51707a : 0x405e6c, 0.071);
      b.glazing.pane(index, dx, dz);
    }
    if (detail) {
      member(b, f(u, low, 0.11), f(u, high, 0.11), 0.089, 0.14, metal);
      member(
        b,
        f(u, high - 1.3, 0.105),
        f((w * (j + 1)) / n, high - 1.3, 0.105),
        0.06,
        0.062,
        metal,
      );
    }
  }
  member(
    b,
    f(0, high - 0.39, 0.14),
    f(w, high - 0.39, 0.14),
    0.45,
    0.75,
    south ? stone : trim,
  );
  member(
    b,
    f(0, high - 0.83, 0.21),
    f(w, high - 0.83, 0.21),
    0.34,
    0.12,
    metal,
  );
}

export function shoppingCenter(
  b: Batch,
  group: T.Group,
  net: Network,
  index: number,
  detail: boolean,
) {
  const plot = plan.plots[index];
  const north = index === 0;
  const ground = north
    ? net.height(45255.1, 11999)
    : net.height(45195.9, 12144.8);
  const lowest =
    Math.min(...plot.outline.map(([x, z]) => net.height(x, z))) - 3;
  if (north) {
    const storey = 4.86;
    const street = shell(
      b,
      plot.outline,
      lowest,
      ground + storey,
      0xbdb7a7,
      0xb6b8b2,
    );
    for (const wall of street) {
      if (wall.nx > 0.25 && wall.w > 2.7) {
        curtain(b, wall, ground - 3.1, ground + storey, detail, false);
        entrance(b, wall.f, wall.w, ground + 3.99, 2.77, detail);
        if (wall.w > 38 && wall.nx > 0.84) {
          member(
            b,
            wall.f(3.3, ground + 3.04, 2.84),
            wall.f(19.2, ground + 3.04, 2.84),
            0.21,
            2.5,
            metal,
          );
          lettering(
            group,
            wall.f,
            11.25,
            ground + 3.04,
            13.3,
            "SIETE PALMAS",
            "A C C E S O",
            "#274954",
            3,
          );
        }
      }
    }
    for (const { level, outline } of plan.tiers) {
      const top = ground + storey * level;
      const walls = shell(
        b,
        outline,
        top - storey - 0.013,
        top,
        level === 3 ? 0xcbc8be : 0xa8afa9,
        0x939496,
      );
      for (const wall of walls) {
        const { f, w, nx } = wall;
        if (w < 2.1) continue;
        if (nx > 0.36 && level < 4)
          curtain(b, wall, top - storey, top, detail, false);
        if (nx > 0.45 && level === 3 && w > 15 && w < 25)
          lettering(
            group,
            f,
            w * 0.5,
            top - 2.37,
            Math.min(w - 0.3, 18.6),
            "SIETE PALMAS",
            "C E N T R O   C O M E R C I A L",
            "#205663",
            0.62,
          );
        if (nx > 0.36 && level === 4) {
          for (let j = 0; j < w; j += detail ? 0.67 : 1.75)
            member(
              b,
              f(j, top - storey, 0.34),
              f(j, top + 0.49, 0.28),
              0.19,
              0.31,
              j % 4 < 1 ? 0xc68a50 : 0xa26542,
            );
          member(b, f(0, top, 0.33), f(w, top, 0.33), 0.62, 0.36, 0xe5d5c6);
        }
        if (nx > 0.85 && level === 3 && w > 40) {
          member(
            b,
            f(w * 0.5 - 12, top - 2.27, 0.39),
            f(w * 0.5 + 12, top - 2.27, 0.39),
            0.72,
            4.52,
            metal,
          );
          lettering(
            group,
            f,
            w * 0.5,
            top - 2.27,
            23.7,
            "SIETE PALMAS",
            "C E N T R O   C O M E R C I A L",
            "#205663",
            0.78,
          );
        }
        if (w > 12 && nx < 0.3) {
          member(
            b,
            f(0, top - 0.59, 0.11),
            f(w, top - 0.59, 0.11),
            0.24,
            0.48,
            metal,
          );
          for (let j = 1.3; j < w; j += 3.8)
            member(
              b,
              f(j, top - storey, 0.13),
              f(j, top - 0.84, 0.13),
              0.197,
              0.24,
              trim,
            );
        }
      }
    }
    roofDeck(b, ground + storey * 4, detail);
    // Rooftop solar arrays. Layout estimated within the southern wing.
    const dir = 0.372;
    const point = (u: number, q: number, y: number): V => [
      45203 + q * Math.cos(dir) - u * Math.sin(dir),
      ground + 4 * storey + y,
      11928 + q * Math.sin(dir) + u * Math.cos(dir),
    ];
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 7; j++) {
        const u = i * 2.9 - 24,
          q = j * 1.63 - 19;
        b.quad(
          point(u, q, 0.8),
          point(u + 2.7, q, 0.28),
          point(u + 2.7, q + 1.55, 0.28),
          point(u, q + 1.55, 0.8),
          0x374b60,
        );
        if (detail)
          member(
            b,
            point(u, q, 0.84),
            point(u, q + 1.55, 0.84),
            0.067,
            0.056,
            trim,
          );
      }
  } else {
    const high = ground + plot.height;
    rooflights(b, high, detail);
    for (const wall of shell(b, plot.outline, lowest, high, stone, 0xc0ad95)) {
      const { f, w, nx } = wall;
      if (w < 1.6) continue;
      if (nx > 0.62) {
        const mid = high - 11.7;
        curtain(b, wall, ground - 6, mid, detail, true);
        if (w < 30) entrance(b, f, w, mid - 0.74, 2.67, detail);
        const n = Math.ceil(w / 2.95);
        for (let j = 0; j < n; j++) {
          const a = (j * w) / n,
            d = ((j + 1) * w) / n;
          const col =
            j % 7 === 2 ? 0xa9aea4 : j % 7 === 6 ? 0xd4cbb9 : 0xc2b59f;
          b.quad(
            f(a, mid, 0.13),
            f(d, mid, 0.13),
            f(d, high, 0.13),
            f(a, high, 0.13),
            col,
          );
          member(b, f(a, mid, 0.14), f(a, high, 0.14), 0.057, 0.083, 0x7d7a70);
        }
        for (let j = 0; j < 7; j++)
          member(
            b,
            f(0, mid + j * 1.65, 0.18),
            f(w, mid + j * 1.65, 0.18),
            0.062,
            0.037,
            0x807e71,
          );
        if (w > 90) {
          lettering(
            group,
            f,
            0.69 * w,
            high - 5.3,
            26.4,
            "EL CORTE INGLÉS",
            "S I E T E   P A L M A S",
            "#255745",
            0.62,
          );
          for (let i = 0; i < 3; i++)
            member(
              b,
              f(0, high - 0.41 - i * 0.24, 0.44),
              f(w, high - 0.41 - i * 0.24, 0.44),
              0.6,
              0.126,
              trim,
            );
        }
      } else {
        const [x, , z] = f(w / 2, 0);
        // North facade behind the station. Reuse the mapped wall segments.
        // Panel seams, louvres and service doors are illustrative.
        if (wall.nz < -0.75 && x > 45080 && w > 4) {
          const plinth = net.height(x, z);
          const n = Math.ceil(w / 3.15);
          member(
            b,
            f(0, plinth + 0.41, 0.086),
            f(w, plinth + 0.41, 0.086),
            0.2,
            1.49,
            0x8e8477,
          );
          for (let j = 0; j < n; j++) {
            const start = (w * j) / n,
              end = (w * (j + 1)) / n;
            member(
              b,
              f(start, plinth - 0.55, 0.046),
              f(start, high, 0.046),
              0.092,
              0.078,
              0x918777,
            );
            for (let k = 1; k < 5; k++)
              member(
                b,
                f(start, high - 5 * k, 0.054),
                f(end, high - 5 * k, 0.054),
                0.076,
                0.045,
                0x928e81,
              );
            if (j % 4 === 2 || w < 7) {
              const a = start + 0.17,
                d = end - 0.17,
                h = plinth + 5.88;
              b.quad(
                f(a, h - 1.4, 0.077),
                f(d, h - 1.4, 0.077),
                f(d, h, 0.077),
                f(a, h, 0.077),
                0x485455,
              );
              for (let k = 0; k <= 10; k++)
                member(
                  b,
                  f(a, h - k * 0.14, 0.12),
                  f(d, h - k * 0.14, 0.12),
                  0.11,
                  0.04,
                  0xa7a89d,
                );
              if (j === 2 || w < 7) {
                const m = (a + d) * 0.5;
                b.quad(
                  f(a, plinth - 0.7, 0.23),
                  f(d, plinth - 0.7, 0.23),
                  f(d, plinth + 2.67, 0.23),
                  f(a, plinth + 2.67, 0.23),
                  0x536369,
                );
                member(
                  b,
                  f(m, plinth - 0.7, 0.24),
                  f(m, plinth + 2.67, 0.24),
                  0.07,
                  0.05,
                  metal,
                );
                member(
                  b,
                  f(a, plinth + 2.79, 0.32),
                  f(d, plinth + 2.79, 0.32),
                  0.62,
                  0.16,
                  trim,
                );
                member(
                  b,
                  f(m - 0.62, plinth + 2.67, 0.38),
                  f(m + 0.62, plinth + 2.67, 0.38),
                  0.21,
                  0.08,
                  0xffefd1,
                );
              }
            }
          }
        }
        for (let i = 0; i < 3; i++)
          member(
            b,
            f(0, high - 4.1 - i * 5, 0.17),
            f(w, high - 4.1 - i * 5, 0.17),
            0.36,
            0.71,
            metal,
          );
      }
    }
    for (const wing of plan.wings)
      shell(b, wing.outline, high, ground + wing.height, 0x858783, 0xc5b6a2);
    for (const [x, z, r] of plan.domes)
      dome(b, x, z, r, ground + plan.wings[0].height);
  }
}

// Covered walkways from the two separate OSM roof outlines. Only the posts
// impede the player. The main stepped building is handled independently.
export function arcade(b: Batch, net: Network, index: number, posts: Trunk[]) {
  const shape = plan.roofs[index - 2],
    clearance = shape.height || 4.2;
  const ring = shape.outline.map(([x, z]) => new T.Vector2(x, z));
  const height = (p: T.Vector2) => net.height(p.x, p.y) + clearance;
  const roof = ring.map((p) => [p.x, height(p), p.y] as V);
  for (const [a, d, c] of T.ShapeUtils.triangulateShape(ring.slice(), []))
    b.tri(roof[a], roof[d], roof[c], 0xb0bdc0);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      d = ring[(i + 1) % ring.length],
      w = a.distanceTo(d);
    member(b, roof[i], roof[(i + 1) % ring.length], 0.24, 0.39, trim);
    if (w < 12 || (index === 2 && i !== 2)) continue;
    const steps = Math.ceil(w / 6.1);
    for (let j = 0; j < steps; j++) {
      const p = a.clone().lerp(d, (j + 0.5) / steps);
      const h = height(a) + ((height(d) - height(a)) * (j + 0.5)) / steps;
      const foot: V = [p.x, net.height(p.x, p.y) - 0.23, p.y];
      member(b, foot, [p.x, h, p.y], 0.24, 0.24, metal);
      posts.push({ x: p.x, z: p.y, radius: 0.14 });
    }
  }
}

// Virtual displays behind street-facing glass. Positions are continuous
// along the street so a single shop spans several panes.
export const shopWindow = `
if(gcPane.z>.005){
  float heading=(gcPane.z*32767.-16000.)/4800.;
  vec3 axis=vec3(cos(heading),0.,sin(heading));
  vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
  vec2 slope=vec2(dot(eye,axis),eye.y);
  float facing=sqrt(max(.01,1.-dot(slope,slope)));
  vec2 ray=-slope/facing;
  float u=dot(gcPosition.xz-vec2(45200.,11920.),axis.xz);
  vec2 p=vec2(u,gcPane.y*2.7);
  float depth=min(5.,(2.72-p.y*sign(ray.y))/max(.001,abs(ray.y)));
  vec2 hit=p+depth*ray;
  float shop=floor(hit.x/8.5);
  float v=hash2(vec2(shop,3.719));
  vec3 paint=mix(vec3(.69,.27,.12),vec3(.11,.47,.54),v);
  float shelf=step(.16,fract(hit.y*1.72))*smoothstep(-2.51,-2.14,hit.y)*(1.-smoothstep(.66,.79,hit.y));
  float strip=1.-smoothstep(.18,.32,abs(hit.y-1.42));
  vec3 back=vec3(.12,.107,.099)+paint*(strip*.78+shelf*(.23+.6*hash2(floor(hit*vec2(3.1,1.72)))));
  float ceiling=step(2.71,hit.y);
  float spot=1.-smoothstep(.025,.081,length(fract(vec2(hit.x,depth)/1.88)-.5));
  vec3 room=mix(back,vec3(.13,.12,.1)+vec3(3.3,2.7,1.6)*spot,ceiling);
  room=mix(room,vec3(.18,.15,.13),step(hit.y,-2.71));
  float glow=.9;
  #if NUM_HEMI_LIGHTS > 0
    glow=smoothstep(.15,1.1,hemisphereLights[0].skyColor.b);
  #endif
  vec3 reflected=mix(vec3(.065,.092,.11),vec3(.36,.6,.83),smoothstep(-.075,.26,-eye.y));
  float edge=smoothstep(.909,1.,max(abs(gcPane.x),abs(gcPane.y)));
  float sheen=.24+.69*pow(1.-facing,3.);
  vec3 glass=mix(room*vec3(.68,.77,.86),reflected*(.15+.85*glow),sheen);
  outgoingLight=mix(outgoingLight,glass*(1.-edge*.56),.91-.51*smoothstep(50.,110.,length(vViewPosition)));
}
`;

// Metal rooflights across the western hall. A shallow barrel cross-section
// catches the sky along each longitudinal rib.
function rooflights(b: Batch, top: number, detail: boolean) {
  const point = (u: number, q: number, h: number): V => [
    45038.4 + 0.926 * q - 0.378 * u,
    top + h,
    12088 + 0.378 * q + 0.926 * u,
  ];
  for (const q of [-9, 14, 39, 63]) {
    const f = (u: number, i: number) =>
      point(
        u,
        q + 2.55 * Math.cos((i * Math.PI) / 6),
        0.32 + 1.6 * Math.sin((i * Math.PI) / 6),
      );
    for (let j = 0; j < 6; j++) {
      b.quad(
        f(-28, j),
        f(34, j),
        f(34, j + 1),
        f(-28, j + 1),
        j === 2 || j === 3 ? 0x9babb0 : 0xc2cbcd,
      );
      if (detail)
        for (let k = -28; k <= 34; k += 6.2)
          member(b, f(k, j), f(k, j + 1), 0.115, 0.11, metal);
    }
    for (const i of [0, 6]) member(b, f(-28, i), f(34, i), 0.46, 0.63, metal);
  }
}

// Small rooftop service structures, coloured enclosures and solar panels
// are interpretive details based on the visible roof pattern in the ortho.
function roofDeck(b: Batch, top: number, detail: boolean) {
  const at = (u: number, q: number, h: number): V => [
    45226 + 0.93 * q - 0.368 * u,
    top + h,
    11944 + 0.368 * q + 0.93 * u,
  ];
  for (let i = 0; i < 2; i++) {
    const lo = i * 11.3 + 1,
      hi = lo + 10;
    for (let j = 0; j < 2; j++) {
      const a = -18 + j * 21.35,
        d = a + 20;
      const floor = (x: number, y: number, z = 0.21) => at(x, y, z);
      b.quad(
        floor(a, lo),
        floor(d, lo),
        floor(d, hi),
        floor(a, hi),
        i + j === 2 ? 0x557999 : 0x508067,
      );
      for (const x of [a, d]) {
        member(b, floor(x, lo, 2.9), floor(x, hi, 2.9), 0.073, 0.081, metal);
        member(b, floor(x, lo, 0.26), floor(x, hi, 0.26), 0.085, 0.06, trim);
        for (let v = lo; v <= hi; v += 2)
          member(b, floor(x, v), floor(x, v, 2.95), 0.095, 0.094, metal);
      }
      for (const side of [lo, hi]) {
        member(b, floor(a, side, 2.9), floor(d, side, 2.9), 0.08, 0.08, metal);
        member(
          b,
          floor(a, side, 0.26),
          floor(d, side, 0.26),
          0.071,
          0.075,
          trim,
        );
        if (detail)
          for (let u = a + 2; u < d; u += 2)
            member(b, floor(u, side), floor(u, side, 2.9), 0.069, 0.069, metal);
      }
      for (const u of [a + 3, d - 3])
        member(b, floor(u, lo, 0.25), floor(u, hi, 0.25), 0.082, 0.04, trim);
      member(
        b,
        floor(a + 10, lo, 1.12),
        floor(a + 10, hi, 1.12),
        0.054,
        0.045,
        trim,
      );
      member(
        b,
        floor(a + 3, lo + 5, 0.25),
        floor(d - 3, lo + 5, 0.25),
        0.068,
        0.05,
        trim,
      );
    }
  }
  for (const u of [-12, 0, 12, 24]) {
    member(b, at(u, -41, 0.85), at(u, -34, 0.85), 5.2, 1.69, 0x909da1);
    if (detail)
      for (let j = 0; j < 11; j++)
        member(
          b,
          at(u - 2, -40 + j * 0.5, 1.72),
          at(u + 2, -40 + j * 0.5, 1.72),
          0.21,
          0.083,
          metal,
        );
  }
}
