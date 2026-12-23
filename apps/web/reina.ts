import type { Batch, V } from "./world.ts";
import type { Pair } from "../../core/pilar.ts";
import { member } from "./matias.ts";
import patches from "../../core/plaza-play.json";
import { diagonal } from "../../core/reina.ts";

// OSM garden 552401411 and playground 1300774477 in the local grid.
// The degraded asphalt and the small equipment are artistic estimates.
export const palmBed: Pair[] = [
  [-228.78, 0.2],
  [-218.08, 15.8],
  [-206.68, 7.6],
  [-206.08, 6.7],
  [-205.88, 5.8],
  [-205.68, 4.6],
  [-205.88, 3.2],
  [-206.38, 1.9],
  [-207.08, 1.1],
  [-207.78, 0.6],
  [-208.68, 0],
  [-209.68, -0.3],
  [-210.88, -0.4],
];
export const playGround: Pair[] = [
  [-244.78, 16.1],
  [-242.58, 17.4],
  [-240.08, 17.9],
  [-237.58, 17.5],
  [-235.38, 16.3],
  [-233.68, 14.5],
  [-232.68, 12.2],
  [-232.48, 9.6],
  [-233.08, 7.2],
  [-234.58, 5.1],
  [-235.98, 4],
  [-236.58, 3.6],
  [-238.88, 2.9],
  [-241.28, 3],
  [-243.58, 3.7],
  [-245.48, 5.2],
  [-246.78, 7.2],
  [-247.48, 9.4],
  [-247.38, 11.8],
  [-247.18, 12.3],
  [-246.48, 14.2],
];
export const apron: Pair[] = [
  [-246.3, 1.26],
  [-236.3, -1.62],
  [-227.85, -0.56],
  [-212.1, -0.46],
  [-207.69, 1.01],
  [-206.25, 4.4],
  [-207.01, 7.49],
  [-213.45, 12.38],
  [-222.4, 19.65],
  [-237.52, 30.52],
  [-244.87, 36.03],
  [-250.83, 33.85],
  [-249.71, 20.07],
  [-251.14, 6.19],
];
export const hillside: Pair[] = [
  [-164.43, 0.57],
  [-157.69, 0.67],
  [-161.85, 17.01],
  [-146.72, 53.35],
  [-153.23, 63.74],
  [-187.66, 68.32],
  [-226.17, 58.4],
  [-240.86, 49.81],
  diagonal(-11, 8.35),
  diagonal(10, 8.25),
  diagonal(20, 6.04),
  [-188.11, 12.29],
  [-173.12, 2.7],
];

export const reinaFinish = `
 if(abs(gcPosition.x-46134.)<79.&&abs(gcPosition.z-10167.)<91.){
   vec2 p=gcPosition.xz-vec2(46365.48,10128.6);
   bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
   bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
   float stains=gcNoise(p*.21)*.43+gcNoise(p*.92)*.27+gcNoise(p*3.1)*.19+grain*.11;
   float diagonal=dot(p-vec2(-223.18,30.1),vec2(.5696,.8219));
   float t=p.y+8.68+.01*(p.x+228.);
   if(road||paint){
     float k=smoothstep(-258.,-246.,p.x)*(1.-smoothstep(-173.,-161.,p.x))*smoothstep(-32.,-21.,p.y)*(1.-smoothstep(59.,71.,p.y));
     float bend=length((p-vec2(-209.11,1.48))*vec2(1.,.96))-8.95;
     float path=min(abs(abs(t)-1.74),abs(abs(diagonal)-1.72));
     if(p.x> -214.&&p.x< -198.&&p.y<10.&&p.y> -8.1)path=min(abs(bend),path);
     float marks=1.-smoothstep(.056,.51,abs(path-.79+.14*(stains-.5)));
     float edge=smoothstep(3.2,5.7,min(abs(t),abs(diagonal))+.35*grain);
     float seal=smoothstep(.71,.81,gcNoise(p*.64)*.7+stains*.3);
     if(road){
       diffuseColor.rgb*=1.+k*(.61*(stains-.5)-.167*marks-.25*seal+.17*edge);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.124,.107,.084),edge*k*(.19+.23*stains));
     }else{
       float wear=smoothstep(.57,.81,.32*grain+.34*stains+.34*gcNoise(p*9.));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.056,.062,.072),k*(.08+.123*marks+.69*wear));
     }
   }
   if(distance(vColor.rgb,vec3(.41788,.38133,.30947))<.008||distance(vColor.rgb,vec3(0.445201,0.391572,0.313989))<.006){
     vec2 local=p.x> -246.&&p.y>5.?vec2(dot(p,vec2(.8219,-.5696)),diagonal):p;
     vec2 g=local*2.52;
     vec2 cut=abs(fract(g)-.5);
     float seam=(1.-smoothstep(.017,.068,min(cut.x,cut.y)))*(1.-smoothstep(.036,.58,length(fwidth(g))));
     float apron=smoothstep(-310.,-300.,p.x)*(1.-smoothstep(-165.,-154.,p.x))*smoothstep(-52.,-38.,p.y)*(1.-smoothstep(116.,129.,p.y));
     diffuseColor.rgb*=1.+apron*(-.21+.18*hash2(floor(g+.5))+.31*stains-.28*seam);
   }
   if(distance(vColor.rgb,vec3(0.080220,0.046665,0.061246))<.004){
     vec2 g=(p-vec2(-240.,10.4))*2.;
     vec2 t0=abs(fract(g)-.5);
     float joint=(1.-smoothstep(.007,.05,min(t0.x,t0.y)))*(1.-smoothstep(.03,.46,length(fwidth(g))));
     diffuseColor.rgb*=.51+.41*stains+.19*hash2(floor(g+.5))+.24*grain-.19*joint;
   }
   if(distance(vColor.rgb,vec3(0.181164,0.141263,0.046665))<.005)diffuseColor.rgb=mix(vec3(.065,.057,.032),vec3(.178,.152,.079),smoothstep(.33,.6,stains))*(.74+.44*grain);
   if(p.x> -258.&&distance(vColor.rgb,vec3(0.234551,0.138432,0.076185))<.005){
     float path=abs(diagonal-14.4-.92*gcNoise(p*.14));
     float dust=smoothstep(.17,.79,stains)+.21*(1.-smoothstep(.73,2.2,path));
     diffuseColor.rgb=mix(vec3(.062,.047,.035),vec3(.315,.245,.178),dust)*(.74+.52*grain);
   }
 }
`;

// Use both resolved pairs. The older image has just one separable
// cluster, so it cannot establish an angle between the two structures.
export const playCentres = patches["reina-oeste.jpg"].map((p, i) => {
  const old = patches["reina-oeste21.jpg"][i];
  return p.centre.map((v, k) => (v + old.centre[k]) * 0.5);
});
const [[westX, westZ], [eastX, eastZ]] = playCentres;
const playSpan = Math.hypot(eastX - westX, eastZ - westZ);
const c = (eastX - westX) / playSpan,
  s = (eastZ - westZ) / playSpan;

export function reinaPark(
  b: Batch,
  own: (x: number, z: number) => boolean,
  pos: (x: number, z: number, h?: number) => V,
  quality: number,
) {
  for (const ring of [playGround, palmBed]) {
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [X, Z] = ring[(i + 1) % ring.length];
      const n = Math.ceil(Math.hypot(X - x, Z - z) / 1.14);
      for (let k = 0; k < n; k++) {
        const pt = (t: number) =>
          pos(x + ((X - x) * t) / n, z + ((Z - z) * t) / n, 0.162);
        if (!own(x + ((X - x) * (k + 0.5)) / n, z + ((Z - z) * (k + 0.5)) / n))
          continue;
        member(
          b,
          pt(k),
          pt(k + 1),
          0.163,
          0.118,
          ring === playGround ? 0x887b6c : 0x9e9180,
        );
      }
    }
  }
  // The posts, railings, bridge and chute are interpretations. The
  // roof peaks use the centres of the two recurring coloured patches.
  if (own(eastX, eastZ)) {
    const [x, y, z] = pos(eastX, eastZ, 0.18);
    const p = (u: number, v: number, h: number): V => [
      x + u * c - v * s,
      y + h,
      z + u * s + v * c,
    ];
    const rail = (a: V, d: V, width: number, color: number) =>
      member(b, a, d, width, width, color);
    const deck = 1.04;
    const west = -playSpan;
    for (const [j, u] of [0, west].entries()) {
      const color = j ? 0x335e91 : 0x369283;
      const light = j ? 0x537cad : 0x55af9c;
      for (const dir of [-1, 1]) {
        for (const t of [-1, 1]) {
          const a = u + dir * 0.55,
            d = t * 0.54;
          rail(p(a, d, -0.24), p(a, d, 2.1), 0.093, 0x985e34);
          rail(p(a, d, -0.12), p(a, d, 0.18), 0.117, 0x46525b);
          if (quality) rail(p(a, d, 1.94), p(a, d, 2.12), 0.116, light);
        }
        rail(
          p(u - 0.54, dir * 0.54, 1.76),
          p(u + 0.54, dir * 0.54, 1.76),
          0.062,
          color,
        );
        for (let i = 0; i < 6; i++) {
          const a = u - 0.416 + i * 0.166;
          rail(
            p(a, dir * 0.54, deck),
            p(a, dir * 0.54, 1.72),
            0.064,
            i % 2 ? light : color,
          );
        }
      }
      const top = p(u, 0, 2.53);
      for (let i = 0; i < 4; i++) {
        const end = (k: number) =>
          p(
            u + (k % 4 < 2 ? -0.72 : 0.72),
            k % 4 === 0 || k % 4 === 3 ? -0.73 : 0.73,
            2.09,
          );
        const a = end(i),
          d = end(i + 1);
        b.tri(a, d, top, i % 2 ? color : light);
        member(b, a, d, 0.053, 0.08, color);
        if (quality) rail(a, top, 0.046, light);
      }
    }
    const panels = Math.ceil((playSpan + 1.17) / 0.147);
    const size = (playSpan + 1.17) / panels;
    for (let i = 0; i < panels; i++) {
      const u = west - 0.585 + (i + 0.5) * size;
      member(
        b,
        p(u, -0.585, deck - 0.065),
        p(u, 0.585, deck - 0.065),
        size - 0.006,
        0.13,
        i % 2 ? 0xa16434 : 0xb6773b,
      );
    }
    for (const dir of [-1, 1]) {
      const v = dir * 0.51;
      rail(p(west + 0.5, v, 1.7), p(-0.5, v, 1.7), 0.059, 0xe29d3f);
      rail(p(west + 0.5, v, 1.28), p(-0.5, v, 1.28), 0.045, 0xe29d3f);
      rail(p(0.47, v, 1.46), p(0.83, v, 1.46), 0.055, 0xe1b44d);
      rail(p(0.83, v, 1.46), p(1.43, v, 0.29), 0.055, 0xe1b44d);
      rail(
        p(0.51, dir * 0.37, deck),
        p(1.29, dir * 0.37, -0.13),
        0.082,
        0x45645a,
      );
    }
    for (let j = 0; j < 5; j++) {
      const h = 0.16 + j * 0.176;
      member(
        b,
        p(1.13 - 0.118 * j, -0.37, h),
        p(1.13 - 0.118 * j, 0.37, h),
        0.14,
        0.073,
        0xc29255,
      );
    }
    // A flat entry and an up-curving runout avoid abrupt ends.
    const slide = [
      [0.51, 1.025],
      [0.84, 1.025],
      [1.14, 0.927],
      [2.12, 0.421],
      [2.44, 0.329],
      [2.81, 0.302],
    ];
    for (let i = 1; i < slide.length; i++) {
      const [a, h] = slide[i - 1],
        [d, H] = slide[i];
      member(b, p(west - a, 0, h), p(west - d, 0, H), 0.71, 0.075, 0xb6ccd1);
      for (const dir of [-1, 1])
        member(
          b,
          p(west - a, dir * 0.363, h + 0.079),
          p(west - d, dir * 0.363, H + 0.079),
          0.071,
          0.223,
          0x387ca0,
        );
    }
    for (const dir of [-1, 1])
      rail(
        p(west - 2.42, dir * 0.246, -0.135),
        p(west - 2.42, dir * 0.246, 0.307),
        0.059,
        0x43575c,
      );
  }
  for (const [x, z, a] of [
    [-226.77, 17.34, -0.61],
    [-235.13, 25.27, -0.63],
    [-245.7, 18.19, 0.33],
    [-193.56, -16.31, 0],
  ]) {
    if (!own(x, z)) continue;
    const pt = (u: number, v: number, h: number) =>
      pos(
        x + u * Math.cos(a) - v * Math.sin(a),
        z + v * Math.cos(a) + u * Math.sin(a),
        h,
      );
    for (const s of [-0.73, 0.73]) {
      member(b, pt(s, 0.18, 0.09), pt(s, -0.18, 0.61), 0.065, 0.104, 0x37423d);
      member(b, pt(s, -0.19, 0.11), pt(s, -0.31, 1.04), 0.065, 0.071, 0x37423d);
    }
    for (let k = 0; k < 4; k++) {
      member(
        b,
        pt(-0.94, -0.17 + k * 0.123, 0.584),
        pt(0.94, -0.17 + k * 0.123, 0.584),
        0.112,
        0.05,
        0x985e37,
      );
      member(
        b,
        pt(-0.94, -0.219 - k * 0.025, 0.72 + k * 0.094),
        pt(0.94, -0.219 - k * 0.025, 0.72 + k * 0.094),
        0.046,
        0.078,
        0x845431,
      );
    }
  }
  if (!quality) return;
  // Irregular low plantings inside the garden, clear of the pavement.
  for (let j = 0; j < 134; j++) {
    const k = j % (palmBed.length - 1);
    const [a, c] = palmBed[k],
      [d, e] = palmBed[k + 1],
      t = (j * 0.754878) % 1;
    const r = 0.68 + 0.207 * Math.sin(j * 51.41);
    const u = -216 + (a + (d - a) * t + 216) * r,
      v = 5 + (c + (e - c) * t - 5) * r;
    if (!own(u, v)) continue;
    const [x, y, z] = pos(u, v, 0.151);
    const h = 0.126 + 0.23 * Math.pow(Math.sin(j * 34.7), 2);
    for (let i = 0; i < 9; i++) {
      const a = j + i * 2.39,
        c = Math.cos(a),
        s = Math.sin(a);
      const l = h * (0.41 + 0.09 * i);
      const tip: V = [x + c * l, y + h * (1.17 - 0.092 * i), z + s * l];
      const root = (k: number): V => [
        x + s * 0.058 * k,
        y - 0.016,
        z - c * 0.058 * k,
      ];
      const leaf = (k: number): V => [
        x + 0.36 * c * l + 0.067 * s * k,
        y + 0.59 * h,
        z + 0.36 * s * l - 0.067 * c * k,
      ];
      b.quad(root(-1), root(1), leaf(1), leaf(-1), 0x434429);
      b.tri(
        leaf(-1),
        leaf(1),
        tip,
        [0x868641, 0x59702f, 0x5c5a26, 0x717333][(j + i) % 4],
      );
    }
  }
  for (let j = 0; j < 321; j++) {
    const t = (j * 0.61803398875) % 1,
      s = (j * 0.39711) % 1;
    const [u, v] = diagonal(-17 + 73 * t, 9 + 22 * s);
    if (!own(u, v) || (s > 0.14 && s < 0.32) || v > 55 || u > -165) continue;
    const [x, y, z] = pos(u, v);
    const h = 0.19 + 0.63 * Math.pow((j * 0.863) % 1, 2);
    for (let k = 0; k < 13; k++) {
      const a = j + k * 2.39,
        c = Math.cos(a),
        d = Math.sin(a),
        l = h * (0.26 + 0.066 * k);
      const tip: V = [x + c * l, y + h * (1.12 - 0.046 * k), z + d * l];
      const P = (s: number): V => [
        x + l * c * 0.42 + s * d * 0.091,
        y + h * 0.63,
        z + l * d * 0.42 - s * c * 0.091,
      ];
      const col = [0x675a3e, 0x646431, 0x7d793d, 0x61612f, 0x41402e][
        (j + k) % 5
      ];
      b.tri([x, y - 0.08, z], P(-1), P(1), 0x484629);
      b.tri(P(-1), P(1), tip, col);
    }
  }
}

// Preserve the exact footprint and height of the five tall slabs around
// the garden. Bay spacing, blinds, railings and pigments are interpretive.
const westSlabs = new Map([
  [460777, 100944],
  [461832, 100430],
  [461364, 100891],
  [461727, 100326],
  [462214, 99835],
]);
// Two 36-corner lp-1 volumes face the zebra near the bend. Project
// the eight rear projections onto each long street elevation and use
// their paired spacing as an estimate for four vertical service bays.
// Their actual use, fenestration and entrances have not been surveyed.
export function pilarFront(raw: number[]) {
  if (
    raw.length !== 73 ||
    raw[0] !== 310 ||
    (raw[1] !== 461364 && raw[1] !== 461727) ||
    westSlabs.get(raw[1]) !== raw[2]
  )
    return;
  const x = raw[3],
    z = raw[4],
    dx = raw[5] - x,
    dz = raw[6] - z;
  const w = Math.hypot(dx, dz);
  const ledges: number[] = [];
  for (let i = 1; i < raw.length; i += 2) {
    const u = raw[i] - x,
      q = raw[i + 1] - z;
    if ((dx * q - dz * u) / w > 90) ledges.push((dx * u + dz * q) / (10 * w));
  }
  if (ledges.length !== 16) return;
  ledges.sort((a, b) => a - b);
  const centres = Array.from(
    { length: 4 },
    (_, j) => ledges.slice(4 * j, 4 * j + 4).reduce((a, b) => a + b) / 4,
  );
  return { centres, width: w / 10 };
}

export function reinaFacade(
  b: Batch,
  raw: number[],
  w: number,
  top: number,
  ground: number,
  sign: number,
  f: (t: number, y: number, d?: number) => V,
  near: boolean,
  net: { height: (x: number, z: number) => number },
) {
  if (westSlabs.get(raw[1]) !== raw[2]) return false;
  const long = raw[1] === 460777;
  const body = long ? 0xd4c7b1 : 0xd9d3c5;
  const trim = long ? 0x9b6b53 : 0x738a89;
  const stone = long ? 0x8c8074 : 0x7f7f78;
  const y0 = top - raw[0] * 0.1;
  const face = (x: number, y: number, d: number) => f(x, y, d * sign);
  const panel = (
    a: number,
    c: number,
    y: number,
    Y: number,
    d: number,
    col: number,
  ) => b.quad(face(a, y, d), face(c, y, d), face(c, Y, d), face(a, Y, d), col);
  const lip = (a: number, c: number, y: number, d: number, col: number) =>
    b.quad(face(a, y, 0), face(c, y, 0), face(c, y, d), face(a, y, d), col);
  const side = (a: number, y: number, Y: number, d: number, col: number) =>
    b.quad(face(a, y, 0), face(a, y, d), face(a, Y, d), face(a, Y, 0), col);
  panel(0, w, ground, y0 + 2.9, 0.012, stone);
  panel(0, w, y0 + 2.9, top, 0.012, body);
  panel(0, w, top - 0.4, top, 0.073, 0xf3ebd7);
  panel(0, w, top - 0.52, top - 0.4, 0.073, 0x806f60);
  if (w < 2.8) {
    panel(0.06, w - 0.06, y0 + 2.92, top - 0.52, 0.044, trim);
    return true;
  }
  const a = f(0, 0),
    c = f(w, 0);
  const dx = (c[0] - a[0]) / w,
    dz = (c[2] - a[2]) / w;
  const front = sign * (dz * (46157 - a[0]) - dx * (10127 - a[2])) > 0;
  const bays = Math.max(1, Math.round((w - 0.65) / 6.43)),
    pitch = (w - 0.65) / bays;
  const pane = (l: number, r: number, y: number, H: number, shade: number) => {
    panel(l - 0.08, r + 0.08, y - 0.09, y + H + 0.08, 0.047, 0x524e48);
    const start = b.xyz.length;
    panel(l, r, y, y + H, 0.068, shade);
    if (b.xyz.length - start === 18) b.glazing.pane(start, dx, dz);
    const mid = (r + l) / 2;
    panel(mid - 0.033, mid + 0.033, y, y + H, 0.104, 0xd3cfc3);
  };
  const levels = Math.round(raw[0] / 31);
  if (w < 6.9) {
    // Narrow stair faces follow the projections in the footprint.
    panel(w * 0.34, w * 0.66, y0 + 1, top - 0.52, 0.028, 0x837b70);
    for (let j = 1; j < levels; j++)
      panel(
        w * 0.38,
        w * 0.62,
        y0 + j * 3.1 - 0.67,
        y0 + j * 3.1 + 0.63,
        0.061,
        0x536669,
      );
    return true;
  }
  panel(0, w, y0 + 2.88, y0 + 3.09, 0.28, 0xd4c7b2);
  lip(0, w, y0 + 2.89, 0.28, 0x746a60);
  const frontage = w > 60 && pilarFront(raw);
  if (frontage && Math.abs(w - frontage.width) < 0.01) {
    const { centres } = frontage;
    const slate = raw[1] === 461364 ? 0x476467 : 0x786355;
    const bright = 0xefe9d9;
    const shadow = 0x373f41;
    const threshold = (u: number) => {
      const [x, , z] = face(u, 0, 0.33);
      return net.height(x, z) + 0.13;
    };
    const reveal = (
      l: number,
      r: number,
      y: number,
      Y: number,
      d: number,
      col: number,
    ) => {
      panel(l, r, y, Y, d, col);
      if (!near) return;
      side(l, y, Y, d, 0x72695e);
      side(r, y, Y, d, 0x968a77);
      lip(l, r, y, d, 0x514d47);
      lip(l, r, Y, d, bright);
    };
    // Tie sills and thresholds to the terrain at each bay, retaining
    // level floor slabs and the height from the original footprint.
    for (const [j, m] of centres.entries()) {
      const sill = threshold(m);
      const left = j ? (centres[j - 1] + m) / 2 : 0;
      const right = j + 1 < centres.length ? (m + centres[j + 1]) / 2 : w;
      panel(left, right, ground, y0 + 2.86, 0.03, 0xb4a995);
      panel(left, right, ground, sill + 0.37, 0.043, 0x645f56);
      reveal(m - 1.42, m + 1.42, y0 + 3.1, top - 0.54, 0.127, slate);
      panel(m - 1.28, m + 1.28, sill - 0.28, sill + 2.66, 0.08, shadow);
      const glass = b.xyz.length;
      panel(m - 0.95, m + 0.95, sill, sill + 2.33, 0.1, 0x2d464c);
      b.glazing.lobby(b.xyz, glass);
      for (const x of [m - 0.94, m, m + 0.94])
        panel(x - 0.042, x + 0.042, sill, sill + 2.38, 0.136, 0x96a099);
      panel(m - 1, m + 1, sill + 2.02, sill + 2.1, 0.139, 0xcac2ad);
      reveal(m - 1.66, m + 1.66, sill + 2.44, sill + 2.61, 1.05, slate);
      if (near) {
        reveal(m - 1.1, m + 1.1, sill - 0.29, sill, 0.45, 0x7d7368);
        for (const x of [m - 0.14, m + 0.14])
          panel(
            x - 0.021,
            x + 0.021,
            sill + 0.72,
            sill + 1.31,
            0.173,
            0xe2d7b8,
          );
        panel(m + 1.04, m + 1.22, sill + 1.1, sill + 1.54, 0.12, 0xd4cfc3);
        for (let i = 0; i < 5; i++)
          panel(
            m + 1.07,
            m + 1.19,
            sill + 1.14 + 0.068 * i,
            sill + 1.17 + 0.068 * i,
            0.14,
            0x475354,
          );
      }
      for (let row = 1; row < levels; row++) {
        const y = y0 + row * 3.1;
        panel(m - 0.87, m + 0.87, y + 0.12, y + 2.71, 0.155, shadow);
        if (near) {
          panel(
            m - 0.76,
            m + 0.76,
            y + 0.2,
            y + 2.6,
            0.18,
            row % 3 ? 0x61777b : 0x4b6168,
          );
          panel(m - 0.032, m + 0.032, y + 0.2, y + 2.6, 0.205, 0xcdcbc2);
          for (const h of [0.9, 1.84])
            panel(m - 0.76, m + 0.76, y + h, y + h + 0.053, 0.205, 0xbbbdb3);
          reveal(m - 1.16, m + 1.16, y - 0.11, y + 0.08, 0.28, bright);
        }
      }
      for (const dir of [-1, 1]) {
        const l = dir < 0 ? left + 0.19 : m + 1.62,
          r = dir < 0 ? m - 1.62 : right - 0.19;
        const base = threshold((l + r) * 0.5);
        // Louvred shutters and a lintel above each ground-floor bay.
        panel(l, r, base - 0.17, base + 2.56, 0.056, shadow);
        panel(
          l + 0.16,
          r - 0.16,
          base,
          base + 2.42,
          0.081,
          j % 2 ? 0x8c9792 : 0xa99f8c,
        );
        if (near) {
          for (let k = 1; k < 16; k++) {
            const y = base + 0.147 * k;
            panel(l + 0.17, r - 0.17, y, y + 0.024, 0.106, 0x64645b);
          }
          reveal(l - 0.04, r + 0.04, base + 2.42, base + 2.63, 0.24, 0xe2d8be);
          panel(r - 0.11, r - 0.025, base, base + 2.42, 0.099, 0xcfcbbd);
        }
        const count = Math.max(1, Math.round((r - l) / 3.2));
        for (let row = 1; row < levels; row++)
          for (let k = 0; k < count; k++) {
            const mid = l + ((k + 0.5) * (r - l)) / count;
            const radius = Math.min(0.99, ((r - l) / count) * 0.366);
            const L = mid - radius,
              R = mid + radius,
              y = y0 + 3.1 * row;
            const n =
              (raw[1] + 13 * j + 7 * k + row * (9 + j * 3 + k) + dir * 5) % 37;
            const shade = n < 9 ? 0x677c83 : n < 20 ? 0x33474e : 0x455959;
            if (!near) {
              panel(L, R, y + 0.78, y + 2.4, 0.077, shade);
              continue;
            }
            pane(L, R, y + 0.8, 1.57, shade);
            const drop = n < 10 ? 0.2 + n * 0.149 : 0.11;
            panel(
              L - 0.05,
              R + 0.05,
              y + 2.44 - drop,
              y + 2.45,
              0.142,
              n % 3 ? bright : 0xc2b7a3,
            );
            panel(L - 0.09, R + 0.09, y + 0.678, y + 0.773, 0.203, 0xe9e3ce);
            if (n % 7 === 1) {
              const cloth = n < 19 ? 0x548987 : 0xb67651;
              b.quad(
                face(L - 0.12, y + 2.52, 0.13),
                face(R + 0.12, y + 2.52, 0.13),
                face(R + 0.12, y + 2.02, 0.91),
                face(L - 0.12, y + 2.02, 0.91),
                cloth,
              );
              panel(L - 0.12, R + 0.12, y + 1.88, y + 2.02, 0.91, cloth);
              for (const x of [L + 0.05, R - 0.05])
                b.quad(
                  face(x, y + 1.37, 0.1),
                  face(x + 0.04, y + 1.37, 0.1),
                  face(x + 0.04, y + 2.02, 0.9),
                  face(x, y + 2.02, 0.9),
                  0xdcd6c8,
                );
            }
          }
      }
    }
    return true;
  }

  const detailed = near && front;
  for (let k = 0; k < bays; k++) {
    const l = 0.325 + pitch * k,
      r = l + pitch,
      mid = (l + r) / 2;
    const balcony = front && w > 15 && (k % 3 !== 2 || !long);
    const door = k % 4 === Math.min(1, bays - 1);
    if (door) {
      panel(mid - 1.11, mid + 1.11, y0 - 0.7, y0 + 2.78, 0.061, 0x615448);
      const start = b.xyz.length;
      panel(mid - 0.86, mid + 0.86, y0 + 0.11, y0 + 2.43, 0.088, 0x26373e);
      b.glazing.lobby(b.xyz, start);
      panel(mid - 0.055, mid + 0.055, y0 + 0.04, y0 + 2.47, 0.128, 0xbead93);
      lip(mid - 1.55, mid + 1.55, y0 + 2.63, 1.3, 0x876b56);
      panel(mid - 1.55, mid + 1.55, y0 + 2.62, y0 + 2.81, 1.3, trim);
    } else {
      panel(l + 0.31, r - 0.31, y0 + 0.25, y0 + 2.51, 0.045, 0x555453);
      panel(l + 0.39, r - 0.39, y0 + 0.25, y0 + 2.41, 0.054, 0x928e84);
      if (detailed)
        for (let y = 0.4; y < 2.4; y += 0.31)
          panel(l + 0.41, r - 0.41, y0 + y, y0 + y + 0.055, 0.072, 0x6a6b63);
    }
    if (k % 3 === 0) panel(l, l + 0.37, y0 + 3.09, top - 0.52, 0.089, trim);
    if (balcony) {
      panel(l + 0.48, mid + 0.42, y0 + 3.09, top - 0.52, 0.04, 0x736b60);
      side(l + 0.47, y0 + 3.09, top - 0.52, 0.74, 0xa59987);
      panel(l + 0.42, l + 0.58, y0 + 3.09, top - 0.52, 0.75, 0xeee7d7);
    }
    for (let row = 1; row < levels; row++) {
      const y = y0 + row * 3.1;
      const n = (raw[1] + 13 * k + 23 * row + 11 * k * row) % 31;
      const tone = n < 6 ? 0x788782 : n > 21 ? 0x40525c : 0x293d43;
      const L = mid + 0.62,
        R = r - 0.41;
      if (!near) {
        panel(l + 0.73, r - 0.45, y + 0.81, y + 2.39, 0.082, tone);
        continue;
      }
      if (R - L > 1.08) {
        pane(L, R, y + 0.84, 1.55, tone);
        const drop = n < 10 ? 0.14 + 0.129 * n : 0.11;
        panel(
          L - 0.05,
          R + 0.05,
          y + 2.42 - drop,
          y + 2.44,
          0.132,
          n < 5 ? 0xc6bbaa : 0xe9e5d7,
        );
        if (detailed)
          panel(L - 0.11, R + 0.11, y + 0.73, y + 0.84, 0.165, 0xf3eadc);
      }
      if (balcony) {
        pane(l + 0.71, mid + 0.26, y + 0.24, 2.1, n % 4 ? 0x304550 : 0x657980);
        lip(l + 0.5, mid + 0.43, y + 0.034, 0.84, 0x756754);
        panel(l + 0.5, mid + 0.43, y - 0.076, y + 0.13, 0.85, 0xdfd7c6);
        panel(
          l + 0.53,
          mid + 0.4,
          y + 0.13,
          y + 0.69,
          0.777,
          n % 9 ? trim : 0xc9beae,
        );
        panel(l + 0.53, mid + 0.4, y + 1.025, y + 1.1, 0.795, 0x454947);
        if (detailed) {
          for (let j = 0; j <= 4; j++) {
            const x = l + 0.57 + (mid - l - 0.21) * j * 0.25;
            panel(x - 0.025, x + 0.025, y + 0.69, y + 1.05, 0.786, 0x686b66);
          }
          if (n % 7 === 1) {
            const fabric = n < 14 ? 0xc1996c : 0x5a827a;
            b.quad(
              face(l + 0.58, y + 2.46, 0.12),
              face(mid + 0.43, y + 2.46, 0.12),
              face(mid + 0.43, y + 2.03, 1.06),
              face(l + 0.58, y + 2.03, 1.06),
              fabric,
            );
            panel(l + 0.58, mid + 0.43, y + 1.86, y + 2.03, 1.06, fabric);
          }
        }
      } else
        pane(l + 0.64, mid - 0.17, y + 0.83, 1.58, n % 3 ? tone : 0x7e8d8a);
    }
  }
  return true;
}
