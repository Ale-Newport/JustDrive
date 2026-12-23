import { streetLens, tunnelLens } from "./street-lighting.ts";
import { Float32BufferAttribute } from "three";
import type { Network } from "../../core/network.ts";
import {
  axis,
  firstZ,
  lastZ,
  edgeX,
  markings,
  southbound,
  strip,
  type Section,
} from "../../core/gc23.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import type { WetReflection } from "./weather.ts";

const paint = 0xe7e6d9,
  steel = 0x50565c,
  reflector = 0xffefb5;
const cement = 0x9a968b,
  tile = 0xd0c8b3;

// In the model the motorway runs below the two roundabouts and alongside
// the upper decks in between. Portal ribs and lighting are interpretive.
export function gallery(
  b: Batch,
  net: Network,
  nearby: Iterable<number>,
  inside: (x: number, z: number) => boolean,
  detail: boolean,
  wet?: WetReflection,
) {
  const attributes: number[] = [];
  const h = (s: Section, z: number) => net.gc23.height(s, z);
  for (const i of nearby) {
    const s = net.gc23.byEdge.get(i);
    if (!s) continue;
    const south = southbound(s);
    const viaduct = s.way === 700496098;
    const decks = viaduct
      ? [...net.near(46414, 11493, 135)].filter((i) =>
          [820510169, 652483292, 820510171].includes(net.way(i)[0]),
        )
      : [];
    const opposite = viaduct
      ? [...net.gc23.byEdge.values()].filter((s) => !southbound(s))
      : [];
    const start = firstZ(s),
      end = lastZ(s);
    const loc = (z: number, q: number, y = 0): V => [
      axis(s, z) + q,
      h(s, z) + y,
      z,
    ];
    const side = (sign: number, z: number, inset: number, y: number): V => [
      edgeX(s, z, sign) - sign * inset,
      h(s, z) + y,
      z,
    ];
    const steps = [start, end];
    // Subdivide at every marking boundary and tile seam.
    for (let z = Math.floor(start) + 1; z < end; z++)
      if (z % 2 === 0 || z % 15 === 0 || z % 15 === 5) steps.push(z);
    if (viaduct) steps.push(11401.6);
    steps.sort((a, b) => a - b);
    for (let j = 1; j < steps.length; j++) {
      const a = steps[j - 1],
        d = steps[j],
        mid = (a + d) * 0.5;
      if (!inside(axis(s, mid), mid)) continue;
      const wall = (
        sign: number,
        v: number,
        y: number,
        r: number,
        k: number,
        col: number,
      ) =>
        b.quad(
          side(sign, a, v, y),
          side(sign, d, v, y),
          side(sign, d, r, k),
          side(sign, a, r, k),
          col,
        );
      const road = s.covered ? 0x47494c : wet ? 0x343b40 : 0x47494c;
      b.quad(
        side(-1, a, -0.12, 0),
        side(-1, d, -0.12, 0),
        side(1, d, -0.12, 0),
        side(1, a, -0.12, 0),
        road,
      );
      const marks = markings(s, mid);
      const edge = (z: number, k: number) => {
        const { half, lane, right } = strip(s, z);
        return k < 2 ? (k ? half : -half) : right * (half - lane * (k - 1));
      };
      for (let k = 0; k < marks.length; k++) {
        const w = k < 2 ? 0.1 : 0.075;
        b.quad(
          loc(a, edge(a, k) - w, 0.012),
          loc(d, edge(d, k) - w, 0.012),
          loc(d, edge(d, k) + w, 0.012),
          loc(a, edge(a, k) + w, 0.012),
          paint,
        );
      }
      for (const sign of [-1, 1]) {
        const v = (z: number, r: number, y: number) => side(sign, z, r, y);
        const rail = (y: number, inset: number, r: number, col: number) =>
          b.beam(v(a, inset, y), v(d, inset, y), r, col);
        const gutter = sign === strip(s, mid).right ? 0.46 : 0.26;
        wall(sign, gutter + 0.18, 0.008, gutter, 0.008, 0x353639);
        wall(sign, gutter, 0.01, gutter - 0.045, 0.16, 0x676863);
        wall(sign, gutter - 0.045, 0.16, -0.02, 0.16, 0xaaa79c);
        if (detail && a % 12 === 0) {
          for (let k = 0; k < 7; k++) {
            const t = a + k * 0.05;
            b.quad(
              v(t, gutter, 0.012),
              v(t + 0.022, gutter, 0.012),
              v(t + 0.022, gutter + 0.18, 0.012),
              v(t, gutter + 0.18, 0.012),
              0x1e2022,
            );
          }
        }
        if (s.covered) {
          wall(sign, 0, -0.02, 0, 0.54, 0x555552);
          wall(sign, 0, 0.54, 0, 1.21, tile);
          wall(sign, 0, 1.21, 0, 1.44, 0x376b65);
          wall(sign, 0, 1.44, 0, 2.52, tile);
          wall(sign, 0, 2.52, 0, 4.2, 0x89857a);
          wall(sign, 0, 4.2, 0.95, 5.25, 0x625f59);
          rail(3.77, 0.115, 0.074, steel);
          rail(5.11, 1.84, 0.086, steel);
          if (detail) {
            rail(3.55, 0.085, 0.043, 0x373a3d);
            rail(1.02, 0.066, 0.032, 0x535553);
            if (a % 6 === 0) {
              member(
                b,
                v(a, 0.03, 3.98),
                v(a, 0.03, 2.53),
                0.063,
                0.055,
                0x464441,
              );
              member(b, v(a, 0.03, 4.74), v(a, 1.9, 5.11), 0.085, 0.06, steel);
            }
          }
          if (a % 6 === 0 && a + 1.5 < end) {
            member(b, v(a, 1.85, 5), v(a + 1.5, 1.85, 5), 0.44, 0.15, 0x363834);
            member(
              b,
              v(a + 0.05, 1.85, 4.913),
              v(a + 1.45, 1.85, 4.913),
              0.32,
              0.044,
              tunnelLens(0xffefd1),
            );
            // Wall-mounted marker below the service conduit.
            member(
              b,
              v(a, 0.035, 0.68),
              v(a + 0.21, 0.035, 0.68),
              0.054,
              0.097,
              reflector,
            );
          }
          if (
            a % 48 === 0 &&
            detail &&
            sign === strip(s, a).right &&
            a + 1 < end
          ) {
            member(
              b,
              v(a, 0.12, 1.23),
              v(a + 0.8, 0.12, 1.23),
              0.24,
              1.33,
              0x93241e,
            );
            member(
              b,
              v(a + 0.08, 0.25, 1.33),
              v(a + 0.72, 0.25, 1.33),
              0.03,
              0.82,
              0x402c29,
            );
            member(
              b,
              v(a + 0.14, 0.26, 1.5),
              v(a + 0.66, 0.26, 1.5),
              0.035,
              0.13,
              paint,
            );
            member(
              b,
              v(a + 0.13, 0.09, 2.1),
              v(a + 0.67, 0.09, 2.1),
              0.115,
              0.21,
              reflector,
            );
          }
        } else {
          const top = (z: number) => {
            const x = edgeX(s, z, sign) + sign * 0.6;
            const median =
              sign !== strip(s, z).right && z >= 11401.6 && z <= 11593;
            const y = median ? 0 : net.height(x, z) - h(s, z);
            const portal = Math.min(
              ...[11257, 11401, 11594, 11727].map((p) => Math.abs(p - z)),
            );
            if (viaduct && sign < 0)
              return Math.max(
                y + 0.6,
                10.8 - (z - 11400) * 0.058,
                4.2,
                5.84 - 0.3 * portal,
              );
            return Math.max(0.83, y + 0.39, 5.84 - 0.3 * portal);
          };
          const u = top(a),
            w = top(d);
          b.quad(v(a, 0, -0.5), v(d, 0, -0.5), v(d, 0, w), v(a, 0, u), cement);
          b.quad(
            v(a, 0, u),
            v(d, 0, w),
            v(d, -0.45, w),
            v(a, -0.45, u),
            0xc0bcb2,
          );
          b.quad(
            v(a, -0.45, u),
            v(d, -0.45, w),
            v(d, -0.45, -4),
            v(a, -0.45, -4),
            0x787970,
          );
          if (detail && Math.min(u, w) > 2.7 && a % 6 === 0) {
            member(
              b,
              v(a, 0.011, 0.79),
              v(a, 0.011, u),
              0.036,
              0.022,
              0x555453,
            );
            for (const y of [1.32, 2.4, 3.56, 4.62, 5.83, 7, 8.2, 9.35]) {
              if (y > u - 0.3) break;
              member(
                b,
                v(a + 0.27, 0.01, y),
                v(a + 0.34, 0.01, y),
                0.027,
                0.058,
                0x565654,
              );
            }
          }
          wall(sign, 0.15, 0.13, 0.15, 0.38, 0x777670);
          wall(sign, 0.15, 0.38, 0.04, 0.77, 0xaaa79f);
          wall(sign, 0.04, 0.77, 0, 0.77, 0xc3bfb7);
          if (a % 4 === 0) {
            b.beam(v(a, -0.22, u), v(a, -0.22, u + 0.75), 0.057, steel);
            if (a % 8 === 0)
              member(
                b,
                v(a, 0.075, 0.68),
                v(a + 0.18, 0.075, 0.68),
                0.07,
                0.145,
                reflector,
              );
          }
          b.beam(v(a, -0.22, u + 0.72), v(d, -0.22, w + 0.72), 0.055, 0x778389);
          if (detail)
            b.beam(v(a, -0.22, u + 0.37), v(d, -0.22, w + 0.37), 0.031, steel);
        }
      }
      if (viaduct && mid > 11401.6) {
        const oppositeSide = (z: number): V => {
          const other = opposite.find((r) => firstZ(r) <= z && lastZ(r) >= z)!;
          return [edgeX(other, z, -1), h(s, z) + 0.21, z];
        };
        b.quad(
          side(1, a, 0, 0.21),
          side(1, d, 0, 0.21),
          oppositeSide(d),
          oppositeSide(a),
          0x6a6457,
        );
        // Seat both elevated carriageways on cap beams in the median.
        if (a % 28 === 0 && a > 11408 && a < 11582) {
          for (const j of decks) {
            const r = net.segment(j);
            const t = (a - r.a.z) / (r.b.z - r.a.z);
            if (t < 0 || t > 1) continue;
            const p = net.point(j, t),
              y = net.roadHeight(p, j) - 0.69;
            const x = Math.max(
              edgeX(s, a, 1) + 1.4,
              Math.min(p.x, oppositeSide(a)[0] - 1.4),
            );
            member(
              b,
              [x, h(s, a) + 0.16, a],
              [x, y - 0.45, a],
              1.22,
              1.56,
              0x9e9a90,
            );
            member(
              b,
              [p.x - 2.95, y - 0.34, a],
              [p.x + 2.95, y - 0.34, a],
              1.42,
              0.68,
              0xaba69d,
            );
            if (detail)
              for (const k of [-1, 1])
                member(
                  b,
                  [x, h(s, a) + 0.16, a + k * 0.62],
                  [x, y - 0.51, a + k * 0.62],
                  0.12,
                  0.52,
                  0x867f74,
                );
          }
        }
      }
      if (s.covered) {
        b.quad(
          side(-1, a, 0.95, 5.25),
          side(-1, d, 0.95, 5.25),
          side(1, d, 0.95, 5.25),
          side(1, a, 0.95, 5.25),
          0x4f4f4a,
        );
        b.quad(
          side(-1, a, -0.6, 5.51),
          side(-1, d, -0.6, 5.51),
          side(1, d, -0.6, 5.51),
          side(1, a, -0.6, 5.51),
          0x939087,
        );
        if (a % 12 === 0 && detail)
          member(
            b,
            side(-1, a, 0.74, 5.19),
            side(1, a, 0.74, 5.19),
            0.16,
            0.11,
            0x363739,
          );
      } else if (a % 32 === 0 && a < 11232 && south) {
        const pole = (q: number, y: number) => side(1, a, q, y);
        member(b, pole(-0.35, 0), pole(-0.35, 10.36), 0.19, 0.18, 0x646b6b);
        for (const k of [-1, 1]) {
          member(
            b,
            pole(-0.35, 9.58),
            pole(-0.35 + k * 3.1, 10.54),
            0.09,
            0.12,
            0x737d7f,
          );
          member(
            b,
            pole(-0.35 + k * 2.88, 10.54),
            pole(-0.35 + k * 4, 10.54),
            0.46,
            0.17,
            0x495258,
          );
          member(
            b,
            pole(-0.35 + k * 3.05, 10.45),
            pole(-0.35 + k * 3.96, 10.45),
            0.33,
            0.038,
            streetLens(0xffefd1),
          );
        }
      }
    }
    if (s.covered)
      for (const z of [start, end]) {
        if (!inside(axis(s, z), z)) continue;
        const sig = z === start ? -1 : 1;
        const rib = (
          dz: number,
          y: number,
          w: number,
          r: number,
          col: number,
        ) => {
          const a = side(-1, z, -0.62, y),
            d = side(1, z, -0.62, y);
          a[2] = d[2] = z + sig * dz;
          member(b, a, d, w, r, col);
        };
        const rise = Math.max(6, net.height(axis(s, z), z) - h(s, z) + 0.7);
        rib(0, (rise + 5.23) / 2, 1.17, rise - 5.23, cement);
        rib(0.61, 5.56, 0.12, 0.17, 0x393e3f);
        rib(0, rise, 0.98, 0.25, 0xc2bdb2);
        for (const sign of [-1, 1]) {
          const at = (y: number) => side(sign, z, -0.32, y);
          member(b, at(-0.32), at(rise), 1.2, 0.68, 0xb7b2a7);
          member(b, at(4.1), side(sign, z, 1.07, 5.45), 0.94, 0.18, 0xbcb9ad);
        }
        if (z < 11260) {
          for (const dz of [4, 9, 14]) {
            rib(dz, 5.64 + dz * 0.027, 0.61, 0.66, 0xaaa89d);
            for (const k of [-1, 1]) {
              const foot = side(k, z - dz, -0.24, 0);
              member(
                b,
                foot,
                [foot[0], h(s, z) + 5.97 + dz * 0.027, z - dz],
                0.68,
                0.56,
                cement,
              );
            }
          }
        }
      }
    // Local metric coordinates for tyre paths, joints and tunnel luminaires.
    for (let k = attributes.length; k < b.xyz.length; k += 3) {
      const x = b.xyz[k],
        z = b.xyz[k + 2];
      const { half, lane, right } = strip(s, z);
      const cover = s.covered
        ? Math.max(0.001, Math.min(z - start, end - z))
        : -1;
      attributes.push(
        (half - (x - axis(s, z)) * right) / lane,
        b.xyz[k + 1] - h(s, z),
        cover,
      );
    }
  }
  if (!b.xyz.length) return;
  const mesh = b.mesh(undefined, wet);
  mesh.name = "GC-23 · Pasos inferiores";
  mesh.geometry.setAttribute(
    "motorway",
    new Float32BufferAttribute(attributes, 3),
  );
  const mat = mesh.material;
  const compile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => (wet ? "gc23-wet" : "gc23-day");
  mat.onBeforeCompile = (shader, renderer) => {
    compile.call(mat, shader, renderer);
    shader.vertexShader =
      "attribute vec3 motorway; varying vec3 vRoad;\n" +
      shader.vertexShader.replace(
        "gcPosition=position;",
        "gcPosition=position;vRoad=motorway;",
      );
    shader.fragmentShader =
      "varying vec3 vRoad;\n" +
      shader.fragmentShader
        .replace(
          "#include <lights_fragment_begin>",
          `
    float station=gcPosition.z;
    vec2 lining=vec2(station,vRoad.y);
    float stains=.34*gcNoise(lining*vec2(4.3,.28))+.5*gcNoise(lining*vec2(.73,.17))+.16*grain;
    float seam=1.-smoothstep(.012,.024+fwidth(station),abs(mod(station+.01,6.)-.01));
    float path=abs(abs(fract(vRoad.x)-.5)-.227);
    if(vRoad.y<.025){
      float deposits=gcNoise(vec2(station*.15,vRoad.x*5.2));
      float tyre=1.-smoothstep(.017,.121,path);
      diffuseColor.rgb*=1.08+deposits*.12-tyre*(.1+.2*deposits);
      if(vColor.r>.68)diffuseColor.rgb*=.72+.33*grain;
    }else{
      diffuseColor.rgb*=.72+.49*stains-.16*seam;
      if(vRoad.y<2.52&&vRoad.y>.54&&vRoad.z>0.){
        vec2 uv=lining*vec2(2.5,5.);
        vec2 mortar=(1.-smoothstep(vec2(0.),fwidth(uv)+.019,abs(fract(uv+.5)-.5)))*(1.-smoothstep(vec2(.08),vec2(.45),fwidth(uv)));
        diffuseColor.rgb*=1.-.33*max(mortar.x,mortar.y);
      }
      diffuseColor.rgb*=.73+.27*smoothstep(0.,.86,vRoad.y);
    }
    #include <lights_fragment_begin>
    `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
    if(vRoad.z<0. && station<11248.){
      #if NUM_HEMI_LIGHTS > 0
        float nightGC=gcDusk;
        vec2 deltaGC=vec2(mod(station+16.,32.)-16.,(vRoad.x-2.32)*3.56);
        outgoingLight+=nightGC*diffuseColor.rgb*exp(-dot(deltaGC,deltaGC)/100.)*vec3(.76,.57,.37);
      #endif
    }
    if(vRoad.z>0.){
      // Soft pools with energy falling off towards the road surface.
      float dl=mod(station+2.25,6.)-3.;
      float beamGC=exp(-dl*dl*(.12+.14*smoothstep(.8,5.,vRoad.y)));
      float powerGC=.29+.38*beamGC+.35*exp(-vRoad.z*.14);
      vec3 tunnelLight=diffuseColor.rgb*powerGC*vec3(1.,.81,.59);
      float strengthGC=.91*smoothstep(0.,16.,vRoad.z);
      outgoingLight=mix(outgoingLight,tunnelLight+.27*reflectedLight.directDiffuse,strengthGC);
      if(gcLuminaire>1.5)outgoingLight+=vec3(4.,3.45,2.84);
    }
    #include <opaque_fragment>
    `,
        );
  };
  mesh.castShadow = true;
  if (wet) mesh.layers.set(1);
  return mesh;
}
