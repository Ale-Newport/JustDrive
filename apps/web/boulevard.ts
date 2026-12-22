import { platform } from "./albahaca.ts";
import type { Group } from "three";
import {
  boulevards,
  kerbWidth,
  stripeCenters,
  stripeQ,
  paintBands,
} from "../../core/mall.ts";
import { at } from "../../core/light-frame.ts";
import type { Network, Pose } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";

// One joint frame per carriageway, including the node at the bus stop.
export function commercialStreet(
  group: Group,
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  x: number,
  z: number,
  asphalt: number,
) {
  if (Math.abs(x - 45250) > 300 || Math.abs(z - 12010) > 330) return;
  const white = 0xecebdd;
  for (const [index, r] of boulevards.entries()) {
    const pos = (u: number, q: number, h = 0, base: Pose = r): V => {
      const p = at(u, q, base);
      return [p.x, net.height(p.x, p.z) + h, p.z];
    };
    const owns = (u: number) => {
      const p = at(u, 0, r);
      return inside(p.x, p.z);
    };
    const grade = (u: number) =>
      0.023 +
      0.117 *
        Math.max(0, Math.min(1, (Math.min(u, r.length - u) - 3.25) / 1.44));
    for (let u = 0; u < r.length; u++) {
      if (!owns(u + 0.5)) continue;
      const d = Math.min(u + 1, r.length);
      const panel = (a: number, c: number, h: number, color: number) =>
        b.quad(pos(u, a, h), pos(d, a, h), pos(d, c, h), pos(u, c, h), color);
      for (const side of [-1, 1]) {
        const q = kerbWidth(r, u, side),
          w = kerbWidth(r, d, side);
        const a = side * q,
          c = side * w,
          edge = side * 3.2;
        panel(0, edge, 0, asphalt);
        b.quad(pos(u, edge), pos(d, edge), pos(d, c), pos(u, a), asphalt);
        const y = grade(u),
          Y = grade(d);
        const strip = (
          left: number,
          right: number,
          col: number,
          l = 0,
          k = 0,
        ) =>
          b.quad(
            pos(u, a + left * side, y + l),
            pos(d, c + left * side, Y + l),
            pos(d, c + right * side, Y + k),
            pos(u, a + right * side, y + k),
            col,
          );
        strip(0, 0, 0x948f88, -0.45, -0.018);
        strip(0, 0.026, 0xbab5ac, -0.018, 0);
        strip(0.026, 0.18, u % 4 === 0 ? 0xc2bdb2 : 0xb6b0a7);
        // Modelled channel and expansion joints stay parallel to the
        // variable pavement edge. Keep the dropped kerbs clear.
        if (Math.min(y, Y) > 0.128) {
          const tile = (
            x: number,
            end: number,
            l: number,
            v: number,
            h: number,
            color: number,
          ) => {
            const at = (t: number, dq: number) =>
              pos(u + t, a + (c - a) * t + dq * side, h);
            b.quad(at(x, l), at(end, l), at(end, v), at(x, v), color);
          };
          tile(0, d - u, -0.224, -0.025, 0.009, 0x73716d);
          tile(0, d - u, -0.025, 0, 0.012, 0x464441);
          tile(0, 0.014, 0.026, 0.18, 0.142, 0x8d8982);
          tile(0, 0.014, -0.224, -0.025, 0.011, 0x57534c);
          if (u % 24 === 11 && side === 1) {
            tile(0.16, 0.84, -0.38, -0.022, 0.018, 0x544e46);
            tile(0.19, 0.81, -0.345, -0.048, 0.022, 0x26282a);
            for (let j = 0; j < 8; j++) {
              const x = 0.21 + j * 0.075;
              tile(x, x + 0.029, -0.345, -0.048, 0.025, 0x626264);
            }
            tile(0.19, 0.81, -0.21, -0.19, 0.027, 0x656765);
          }
        }
        strip(0.18, 0.24, 0x837d77);
        const ramp = y < 0.04 && Y < 0.04;
        strip(0.24, 0.89, ramp ? 0xc47356 : 0xb6aa9d);
        if (side < 0) {
          const reach = index < 2 ? 10.88 : 11.21;
          const median = reach - (q + w) * 0.5;
          const bed = !ramp && y > 0.1 && Math.abs((u % 9) - 4) < 2.6;
          strip(0.89, 2.77, bed ? 0x757340 : 0xc2b1a1);
          strip(2.77, 2.92, 0x837a6c);
          strip(2.92, median + 0.04, 0xb7a694);
        } else {
          const width = (index % 2 === 0 ? 11.2 : 7.7) - (r.outer - 4.93);
          for (let j = 0; j < 4; j++) {
            const s = 0.89 + (j * (width - 0.89)) / 4,
              e = 0.89 + ((j + 1) * (width - 0.89)) / 4;
            strip(s, e - 0.056, u % 5 ? 0xbfb8ab : 0xb4aca0);
            strip(e - 0.056, e, 0x9c948b);
          }
          strip(width, width + 0.38, 0x918975, 0, -0.52);
        }
      }
      if (u % 30 === 16 && u < r.length - 6) {
        const pole = (d: number, h: number) =>
          pos(u, -kerbWidth(r, u, -1) - 0.66 + d, h);
        member(props, pole(0, 0), pole(0, 8.35), 0.121, 0.121, 0x57616a);
        member(props, pole(0, 8.25), pole(2.4, 8.8), 0.085, 0.085, 0x56606a);
        member(props, pole(2, 8.74), pole(3.2, 8.74), 0.38, 0.14, 0x525b60);
        member(
          props,
          pole(2.21, 8.66),
          pole(3.16, 8.66),
          0.32,
          0.032,
          0xffedc4,
        );
        props.lamps.push(pole(2.7, 8.53));
      }
    }
    for (const { start, end, half, line } of paintBands(r)) {
      for (let u = start; u < end; u += 1) {
        const d = Math.min(u + 1, end);
        if (!owns((u + d) * 0.5)) continue;
        const a = stripeQ(line, u),
          c = stripeQ(line, d);
        b.quad(
          pos(u, a - half, 0.032),
          pos(d, c - half, 0.032),
          pos(d, c + half, 0.032),
          pos(u, a + half, 0.032),
          white,
        );
      }
    }
    for (const s of r.stops) {
      if (!owns(s.u)) continue;
      const p = at(s.u, Math.max(s.q, kerbWidth(r, s.u, 1) + 0.69), r);
      platform(group, props, net, p, s.ref, s.shelter, "BUS", s.bench);
    }
    for (const z of r.crossings) {
      if (!inside(z.x, z.z)) continue;
      for (const q of stripeCenters(z.count)) {
        const n = Math.ceil(z.length);
        for (let i = 0; i < n; i++) {
          const a = z.length * (i / n - 0.5),
            d = z.length * ((i + 1) / n - 0.5);
          b.quad(
            pos(a, q - 0.25, 0.048, z),
            pos(d, q - 0.25, 0.048, z),
            pos(d, q + 0.25, 0.048, z),
            pos(a, q + 0.25, 0.048, z),
            white,
          );
        }
      }
    }
  }
}

// Return signed distances to the two lane centres and edge lines.
// Interpolate along the measured road, including the opposing carriageway.
function wearFrame(index: number) {
  const r = boulevards[index],
    { left, middle, right } = r;
  const params = (u: number) => {
    const m = stripeQ(middle, u),
      a = left ? stripeQ(left, u) : -4.93,
      d = stripeQ(right, u);
    return (
      "vec4(" +
      [(a + m) / 2, (d + m) / 2, a, d].map((n) => n.toFixed(5)).join(",") +
      ")"
    );
  };
  const c = Math.cos(r.yaw),
    s = Math.sin(r.yaw);
  return `{
 vec2 delta=gcPosition.xz-vec2(${r.x.toFixed(2)},${r.z.toFixed(2)});
 vec2 axis=vec2(${c.toFixed(7)},${s.toFixed(7)});
 float q=dot(delta,vec2(-axis.y,axis.x));
 float u=dot(delta,axis);
 float reach=q>0.?${r.outer.toFixed(3)}:4.93;
 float lip=mix(reach,${(r.crossings[0].count * 0.5).toFixed(2)},clamp(1.-u/9.,0.,1.))+
  (${(r.crossings[1].count * 0.5).toFixed(2)}-reach)*clamp(1.-(${r.length.toFixed(3)}-u)/9.,0.,1.);
 gutterMall=lip-abs(q);
 lanesMall=vec4(q)-mix(${params(0)},${params(r.length)},dot(delta,axis)/${r.length.toFixed(3)});
 }`;
}

// Tile joints, repairs, wheel wear and parking strip dust in a shared
// map frame. Keep the two carriageways in phase across streaming cells.
export const boulevardMaterial = `
 if(gcPosition.x>45145. && gcPosition.x<45371. && gcPosition.z>11808. && gcPosition.z<12227.){
    bool north=gcPosition.z<12045.;
    vec2 deltaMall=gcPosition.xz-(north?vec2(45327.,11817.3):vec2(45221.8,12081.1));
    vec2 axisMall=north?vec2(-.367946,.929847):vec2(-.37749,.926014);
    float alongMall=dot(deltaMall,axisMall);
    float crossMall=dot(deltaMall,axisMall.yx*vec2(1.,-1.));
    float spacing=north?21.7:22.3;
    float offsetMall=abs(crossMall-(crossMall<spacing*.5?0.:spacing));
    if(offsetMall<17. && alongMall>0. && alongMall<(north?195.4:135.9)){
      vec2 uv=vec2(alongMall,crossMall);
      bool roadMall=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
      if(roadMall){
        vec4 lanesMall;float gutterMall;
        if(north){
          if(crossMall<spacing*.5)${wearFrame(0)}else${wearFrame(1)}
        }else{
          if(crossMall<spacing*.5)${wearFrame(2)}else${wearFrame(3)}
        }
        float rut=abs(min(abs(lanesMall.x),abs(lanesMall.y))-.78+(gcNoise(uv*vec2(.17,.61))-.5)*.11);
        vec2 repairsMall=uv+vec2(.085,.01)*gcNoise(uv*5.);
        float seams=abs(fract(repairsMall.x*.047)-.5);
        float border=1.-smoothstep(.0008,.0032+fwidth(seams),seams);
        vec2 key=floor(vec2(repairsMall.x*.047+.5,crossMall*.305));
        float scar=hash2(key);
        float rough=gcNoise(uv*vec2(.54,5.3))-.5;
        float dust=smoothstep(-.1,1.26,max(-lanesMall.z,lanesMall.w));
        diffuseColor.rgb*=1.02-.14*(1.-smoothstep(.035,.48,rut))+.132*rough+.118*(scar-.5)-.28*border;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.092,.071),dust*(.08+.33*grain));
        diffuseColor.rgb*=.59+.41*smoothstep(0.,.43,gutterMall);
        float grit=gcNoise(uv*vec2(2.5,17.))*.57+grain*.43;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.115,.063),.51*(1.-smoothstep(.2,.62,gutterMall))*smoothstep(.43,.88,grit));
      }else if(distance(vColor.rgb,vec3(.521,.479,.407))<.02 || distance(vColor.rgb,vec3(.456,.418,.352))<.021 || distance(vColor.rgb,vec3(.474,.392,.304))<.021){
        vec2 tiles=uv*vec2(2.06,2.1);
        vec2 edgeMall=abs(fract(tiles)-.5);
        float joint=(1.-smoothstep(.0,.034,min(edgeMall.x,edgeMall.y)))*(1.-smoothstep(.02,.4,length(fwidth(tiles))));
        diffuseColor.rgb*=.72+.21*hash2(floor(tiles+.5))+.17*grain+.13*gcNoise(uv*.74)-joint*.26;
      }
    }
 }
`;
