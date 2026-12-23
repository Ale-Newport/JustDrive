import { waste as upperWaste } from "../../core/diego-giro.json";
import { waste } from "../../core/diego-norte.json";
import { member } from "./matias.ts";
import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import {
  dobleAxis,
  doblePoint,
  dobleMarks,
  stations,
  edges,
  lip,
  midQ,
  slab,
  sign,
  opening,
  outside,
  end,
} from "../../core/diego-norte.ts";
import { paintStrokes } from "./diego.ts";
import { streetPole } from "./street-pole.ts";
import type { Batch, V } from "./world.ts";

const cos = Math.cos(dobleAxis.yaw),
  sin = Math.sin(dobleAxis.yaw);
export const dobleFinish = `
    if(gcPosition.x>46219.&&gcPosition.x<46347.&&gcPosition.z>10248.&&gcPosition.z<10535.){
      vec2 m=gcPosition.xz-vec2(${dobleAxis.x},${dobleAxis.z});
      vec2 p=vec2(dot(m,vec2(${cos},${sin})),dot(m,vec2(${-sin},${cos})));
      bool pavement=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
      bool stripe=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
      if(pavement||stripe){
        float drive=smoothstep(165.,193.,p.x)*(1.-smoothstep(398.,415.,p.x))*(1.-smoothstep(18.,22.,abs(p.y+3.)));
        float dust=gcNoise(p*vec2(.27,2.4))*.35+grain*.32+gcNoise(p*1.1)*.33;
        float meander=gcNoise(vec2(p.x*.095,1.))*.28-.14;
        float centre=mix(4.45,5.22+(p.x-299.)*.0115,smoothstep(290.,302.,p.x));
        float wheel=abs(abs(p.y-centre)-1.77);
        float bay=smoothstep(362.,378.,p.x)*(1.-smoothstep(389.,405.,p.x));
        wheel=min(wheel,abs(p.y-mix(centre-1.66,1.66,bay))+.12*(1.-bay));
        float lane=mix(abs(p.y+14.25),wheel,step(-6.,p.y));
        float inlet=abs((p.x-322.22-.55*p.y)*.876);
        lane=mix(lane,inlet,smoothstep(312.,318.,p.x)*(1.-smoothstep(-2.,1.4,p.y)));
        float ruts=1.-smoothstep(.05,.49,abs(lane-.78+meander)+.082*(dust-.5));
        if(stripe){
          float chip=gcNoise(p*19.)*.32+grain*.41+.27*dust;
          float wear=.073+.17*ruts+.63*smoothstep(.57,.84,chip+.092*ruts);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.073,.073,.068),drive*wear);
        }else{
          float oil=gcNoise(p*1.52)*.36+gcNoise(p*.47)*.34+.3*dust;
          float parked=1.-smoothstep(1.,2.46,abs(abs(p.y+5.51)-3.05));
          float edge=1.-smoothstep(.08,.51,abs(abs(p.y+5.51)-.63));
          float upper=smoothstep(291.,301.,p.x);
          edge*=1.-smoothstep(309.,319.,p.x);
          parked=max(parked*(1.-smoothstep(311.,320.,p.x)),upper*smoothstep(9.7,11.1,p.y)*(1.-smoothstep(370.,380.,p.x)));
          float kerb=smoothstep(325.,331.,p.x)*(1.-smoothstep(.0,.56,p.y));
          float settle=bay*(1.-smoothstep(.08,.57,abs(abs(p.y-1.66)-.96)));
          float dark=.16*ruts+.31*parked*smoothstep(.55,.78,oil)+.22*edge+.3*kerb+.18*settle*(.48+oil);
          diffuseColor.rgb*=1.+drive*(.25*(dust-.5)-dark);
        }
      }
    }
`;

export function dobleScene(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  road: number,
) {
  const own = (u: number, q: number) => {
    const p = doblePoint(u, q);
    return inside(p.x, p.z);
  };
  const pos = (u: number, q: number, h = 0): V => {
    const p = doblePoint(u, q);
    return [p.x, net.height(p.x, p.z) + h, p.z];
  };
  for (let k = 1; k < stations.length; k++) {
    const a = stations[k - 1],
      c = stations[k],
      mid = (a + c) * 0.5;
    const span = (j: number, t: number) => {
      const l = lip(a, j),
        r = lip(a, t),
        L = lip(c, j),
        R = lip(c, t);
      if (!own(mid, (l + r + L + R) / 4)) return;
      let x = pos(a, l),
        y = pos(c, L);
      // Common integer cuts keep the two decks watertight at the nose.
      for (
        let i = Math.floor(Math.min(l, L)) + 1;
        i <= Math.ceil(Math.max(r, R));
        i++
      ) {
        const X = pos(a, Math.max(l, Math.min(i, r))),
          Y = pos(c, Math.max(L, Math.min(i, R)));
        b.quad(x, y, Y, X, road);
        x = X;
        y = Y;
      }
    };
    if (opening(mid, 1)) span(0, 3);
    else {
      span(0, 1);
      span(2, 3);
    }
    for (let j = 0; j < edges.length; j++) {
      if (opening(mid, j) || !own(mid, lip(mid, j))) continue;
      const out = outside(j),
        s = sign(j);
      const depth = (u: number) =>
        out
          ? j === 0 && u >= 372 && u <= 394
            ? 3.12
            : 1.95
          : Math.abs(midQ(u) - lip(u, j));
      const rim = (u: number, d: number, h = 0) => {
        const t = Math.min(d, depth(u));
        return pos(u, lip(u, j) + s * t, slab(u, t, j) + h);
      };
      const band = (
        d: number,
        D: number,
        h: number,
        H: number,
        color: number,
        tile = false,
      ) => {
        if (d > Math.max(depth(a), depth(c))) return;
        b.quad(rim(a, d, h), rim(c, d, h), rim(c, D, H), rim(a, D, H), color);
        if (tile)
          b.pavement.panel(
            b.xyz.length,
            -2,
            a,
            c,
            d,
            d,
            Math.min(D, depth(a)),
            Math.min(D, depth(c)),
          );
      };
      band(0, 0, -0.43, -0.014, 0x776b5e);
      band(0, 0.026, -0.014, 0, 0xd3cabc);
      band(0.026, 0.183, 0, 0, Math.floor(a * 1.64) % 2 ? 0xb7ac9a : 0xc9bdab);
      band(0.183, 0.207, 0, 0, 0x877b69);
      band(0.207, 1.56, 0, 0, 0xcac1ab, true);
      band(1.56, 8, 0, 0, 0xbfb5a4, true);
      if (out) {
        b.quad(
          rim(a, depth(a)),
          rim(c, depth(c)),
          rim(c, depth(c), -1.23),
          rim(a, depth(a), -1.23),
          0x968471,
        );
      }
      if (
        c === end ||
        (out && opening(c + 0.01, j)) ||
        (out && opening(a - 0.01, j))
      ) {
        const u = c === end || opening(c + 0.01, j) ? c : a;
        b.quad(
          rim(u, 0),
          rim(u, 8),
          rim(u, 8, -0.81),
          rim(u, 0, -0.81),
          0x897d6c,
        );
      }
    }
  }
  paintStrokes(b, pos, own, dobleMarks);
  // Match the mapped collection points. The casings, rollers, lid
  // hinges and reflective corners are a generic municipal design.
  for (const { u, q, node } of [...waste, ...upperWaste]) {
    if (!own(u, q)) continue;
    const [, base] = pos(u, q);
    const f = (t: number, d: number, h: number): V => {
      const p = doblePoint(u + t, q + d);
      return [p.x, base + h, p.z];
    };
    for (const t of [-0.28, 0.28]) {
      const { x, z } = doblePoint(u + t, q);
      posts.push({ x, z, radius: 0.47, fixture: "bin" });
    }
    const bar = (
      h: number,
      q: number,
      l: number,
      w: number,
      r: number,
      color: number,
    ) => member(props, f(-l, q, h), f(l, q, h), w, r, color);
    const tank = [0x56655f, 0x445652, 0x59645f][node % 3];
    for (const t of [-0.48, 0.48])
      for (const d of [-0.35, 0.35])
        props.beam(f(t, d, -0.06), f(t, d, 0.2), 0.083, 0x202323);
    bar(0.21, 0, 0.59, 0.78, 0.18, 0x272d2d);
    bar(0.675, 0, 0.658, 0.87, 0.91, tank);
    for (const s of [-1, 1]) {
      bar(0.754, 0.445 * s, 0.665, 0.023, 0.082, 0x34433f);
      bar(1.11, 0.392 * s, 0.715, 0.15, 0.082, 0x313939);
      bar(1.17, 0.23 * s, 0.687, 0.47, 0.074, 0x73847e);
      bar(1.21, 0.19 * s, 0.645, 0.37, 0.036, 0x43524f);
      bar(0.91, 0.466 * s, 0.187, 0.024, 0.153, 0xb7b9b0);
      bar(0.26, 0.497 * s, 0.337, 0.11, 0.031, 0x2a3031);
      for (const t of [-0.544, 0.544]) {
        const face = (z: number, h: number, col: number) =>
          member(
            props,
            f(t - 0.043, 0.46 * s, z),
            f(t + 0.043, 0.46 * s, z),
            0.023,
            h,
            col,
          );
        face(0.91, 0.23, 0xcb5544);
        face(0.92, 0.062, 0xf3e6cf);
        member(
          props,
          f(t, s * 0.438, 0.323),
          f(t, s * 0.438, 0.69),
          0.026,
          0.03,
          0x707973,
        );
      }
    }
  }
  for (const [j, u] of [
    [0, 196],
    [0, 224],
    [0, 251],
    [0, 279],
    [3, 176],
    [3, 203],
    [3, 231],
    [3, 263],
    [3, 285],
    [0, 306],
    [0, 338],
    [0, 355],
    [0, 373],
    [0, 399],
    [3, 310],
    [3, 336],
    [3, 363],
    [3, 390],
  ]) {
    const q = lip(u, j) + sign(j) * 0.56;
    if (!own(u, q)) continue;
    const [x, y, z] = pos(u, q, slab(u, 0.56, j));
    posts.push({ x, z, radius: 0.1, fixture: "lamp" });
    streetPole(
      props,
      (d, h, s = 0) => {
        const p = doblePoint(u + s, q - sign(j) * d);
        return [p.x, y + h, p.z];
      },
      3.55,
      8.35,
      0.1,
    );
  }
}
