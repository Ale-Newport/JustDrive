import { Color } from "three";
import type { Batch, V } from "./world.ts";

// Estimated finishes only. One table fixes the same glass aperture,
// casing and paint for both the mesh and the compact wall shader.
// Rows contain half-width of glass, bottom, top and colour of the door.
export const entranceTypes = [
  [0.34, 0.78, 1.98, 0x284243],
  [0.47, 0.65, 2.1, 0x513524],
  [0.39, 0.72, 1.94, 0x5b3730],
  [0.33, 0.81, 2.05, 0x41494c],
  [0.43, 0.76, 1.98, 0x785e48],
  [0.54, 0.63, 2.12, 0x334857],
] as const;
export const entranceType = (key: number) => (key >> 3) % entranceTypes.length;
export const entryShader = `
int entryIndex(float code){
 return int(mod(floor(code*.125),${entranceTypes.length}.));
}
const vec3 lightsGC[${entranceTypes.length}]=vec3[](
 ${entranceTypes.map(([w, s, h]) => "vec3(" + [w, s, h].join(",") + ")").join(",\n ")}
);
const vec3 doorsGC[${entranceTypes.length}]=vec3[](
 ${entranceTypes
   .map(
     ([, , , tint]) =>
       "vec3(" +
       new Color(tint)
         .toArray()
         .map((c) => c.toFixed(5))
         .join(",") +
       ")",
   )
   .join(",\n ")}
);
`;

type PointAt = (x: number, y: number, offset: number) => V;
type Panel = (
  u: number,
  v: number,
  lo: number,
  hi: number,
  offset: number,
  tint: number,
) => void;
export function entranceMesh(
  b: Batch,
  f: PointAt,
  panel: Panel,
  sign: number,
  mid: number,
  y: number,
  key: number,
  pavement: number,
) {
  const kind = entranceType(key),
    [glass, sill, head, finish] = entranceTypes[kind];
  const wide = glass + 0.21,
    post = wide + 0.07,
    edge = wide + 0.14;
  const side = key & 1 ? 1 : -1;
  const trim = key % 3 === 0 ? 0xab9d87 : 0xd5cfbe;
  const metal = key & 4 ? 0xb5b0a7 : 0xb1956b;
  const face = (
    u: number,
    v: number,
    l: number,
    r: number,
    d: number,
    t: number,
  ) => panel(mid + u, mid + v, y + l, y + r, d * sign, t);
  const jamb = (u: number, d: number, h: number) => f(mid + u, y + h, d * sign);
  face(-wide, wide, -0.64, 2.258, 0.09, finish);
  const start = b.xyz.length;
  face(-glass, glass, sill, head, 0.118, 0x263443);
  b.glazing.lobby(b.xyz, start, key);
  const handle = side * (glass + 0.094),
    lever = kind === 2 || kind === 0;
  if (lever) {
    const h = handle - side * 0.114;
    face(h - 0.132, h + 0.132, 1.06, 1.097, 0.157, metal);
  } else {
    const half = kind === 5 ? 0.49 : kind === 3 ? 0.16 : 0.26;
    face(
      handle - 0.022,
      handle + 0.022,
      1.12 - half,
      1.12 + half,
      0.167,
      metal,
    );
  }
  // Level threshold above the higher jamb. Sink the riser below the
  // lower one. The two stone cheeks cover the ends along a steep street.
  const floor = pavement - y;
  face(-wide, wide, -0.63, floor, 0.217, 0x78736d);
  b.quad(
    jamb(-wide, 0.058, floor),
    jamb(wide, 0.058, floor),
    jamb(wide, 0.217, floor),
    jamb(-wide, 0.217, floor),
    0xc9bdac,
  );
  if (sill - floor > 0.22) {
    face(
      -glass,
      glass,
      floor + 0.054,
      sill - 0.067,
      0.107,
      kind === 5 ? metal : 0x302a25,
    );
    if (kind !== 5)
      face(
        -glass + 0.027,
        glass - 0.027,
        floor + 0.079,
        sill - 0.094,
        0.115,
        finish,
      );
  }
  for (const s of [-1, 1]) {
    face(s * post - 0.07, s * post + 0.07, -0.54, 2.39, 0.141, trim);
    const x = s * wide;
    b.quad(
      jamb(x, 0.058, -0.5),
      jamb(x, 0.217, -0.5),
      jamb(x, 0.217, floor),
      jamb(x, 0.058, floor),
      0x938879,
    );
  }
  face(-wide, wide, 2.258, 2.39, 0.141, trim);
  if (key % 3 !== 1) {
    const x = side * post;
    face(x - 0.056, x + 0.056, 1.08, 1.43, 0.152, 0x444544);
    face(x - 0.044, x + 0.044, 1.14, 1.19, 0.162, 0xcac9b8);
  }
  if (key % 3 !== 0) {
    const e = edge + 0.045;
    face(-e, e, 2.382, 2.54, 0.244, 0xcbbdaf);
    for (const h of [2.382, 2.54])
      b.quad(
        jamb(-e, 0, h),
        jamb(e, 0, h),
        jamb(e, 0.244, h),
        jamb(-e, 0.244, h),
        0xcbbdaf,
      );
    for (const t of [-e, e])
      b.quad(
        jamb(t, 0, 2.382),
        jamb(t, 0, 2.54),
        jamb(t, 0.244, 2.54),
        jamb(t, 0.244, 2.382),
        0xa49484,
      );
  }
}
