import type { Batch, V } from "./world.ts";

// Model the fittings of the wide glazed door (entrance type 5). All
// distances are relative to the back of the recess, like entranceMesh.
// Keep even the outermost pull behind the 36 cm-deep opening.
export function portalFittings(
  b: Batch,
  p: (u: number, h: number, depth: number) => V,
) {
  const dark = 0x29363a,
    rim = 0x586467,
    brass = 0xb1956b,
    gold = 0xd4b982;
  const face = (
    l: number,
    r: number,
    y: number,
    h: number,
    d: number,
    color: number,
  ) => b.quad(p(l, y, d), p(r, y, d), p(r, h, d), p(l, h, d), color);
  // Fold a face back to the plane on which it is mounted.
  const box = (
    l: number,
    r: number,
    y: number,
    h: number,
    back: number,
    d: number,
    color: number,
  ) => {
    face(l, r, y, h, d, color);
    for (const x of [l, r])
      b.quad(p(x, y, back), p(x, y, d), p(x, h, d), p(x, h, back), rim);
    for (const z of [y, h])
      b.quad(
        p(l, z, back),
        p(r, z, back),
        p(r, z, d),
        p(l, z, d),
        z === h ? 0xa9a89f : dark,
      );
  };
  // Frame the glass and align the transom with its projected counterpart.
  for (const s of [-1, 1]) {
    const x = s * 0.553;
    box(x - 0.019, x + 0.019, 0.593, 2.155, 0.09, 0.132, rim);
  }
  for (const y of [0.618, 2.132])
    box(-0.534, 0.534, y - 0.021, y + 0.021, 0.09, 0.132, rim);
  box(-0.016, 0.016, 0.639, 2.111, 0.118, 0.139, dark);
  box(-0.534, 0.534, 1.729, 1.781, 0.118, 0.142, dark);
  // Standoffs, escutcheons and the return edges of the existing pull.
  for (const y of [0.69, 1.55]) {
    box(0.59, 0.678, y - 0.049, y + 0.049, 0.09, 0.104, brass);
    box(0.618, 0.65, y - 0.017, y + 0.017, 0.104, 0.152, gold);
  }
  box(0.612, 0.656, 0.63, 1.61, 0.15, 0.171, brass);
  face(0.616, 0.622, 0.638, 1.602, 0.174, gold);
  box(0.672, 0.736, 1.073, 1.177, 0.09, 0.117, brass);
  face(0.697, 0.711, 1.105, 1.143, 0.121, dark);
  for (const y of [0.37, 1.25, 2.012]) {
    box(-0.763, -0.693, y - 0.042, y + 0.042, 0.09, 0.148, rim);
    b.post(
      p(-0.751, y - 0.071, 0.153),
      p(-0.751, y + 0.071, 0.153),
      0.019,
      0.019,
      0x9c9b8f,
    );
  }
  // Screws and a recessed lower panel. Keep its threshold unobstructed.
  for (const y of [0.239, 0.539]) {
    face(-0.539, 0.539, y - 0.008, y + 0.008, 0.112, gold);
    for (const x of [-0.505, 0, 0.505])
      face(x - 0.008, x + 0.008, y - 0.007, y + 0.007, 0.116, dark);
  }
}

// Bake a local pool from the underside of the soffit, limited to its own
// recess. The existing vertex decoder reserves positive values for lenses.
// Negative values interpolate the warm spill, in units of 1/32. The
// original daylight albedo stays in the fractional part of the channel.
export function lightPortal(b: Batch, start: number, lamp: V) {
  for (let k = start; k < b.xyz.length; k += 3) {
    if (b.rgb[k] >= 2) continue;
    const dx = b.xyz[k] - lamp[0],
      drop = lamp[1] - b.xyz[k + 1],
      dz = b.xyz[k + 2] - lamp[2];
    if (drop < 0) continue;
    const r2 = dx * dx + dz * dz;
    const depth = drop * drop + r2;
    const down = (drop + 0.09) / Math.sqrt(depth + 0.18);
    const flux =
      ((0.21 + 0.95 * down) / (0.75 + depth)) * Math.max(0, 1 - r2 / 2.1);
    b.rgb[k] -= 2 * Math.round(32 * flux);
  }
}
