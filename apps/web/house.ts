import * as T from "three";
import type { Batch, V } from "./world.ts";
import type { wallLayout } from "./street-wall.ts";

type PointAt = (t: number, y: number, out?: number) => V;
type Layout = ReturnType<typeof wallLayout>;

// Stable number between 0 and 1 for a house and a detail of it.
export function pick(key: number, salt: number) {
  let n = Math.imul(key + 1013 * salt + 7, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 15), 0x85ebca6b);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

// Painted plaster of the island: mostly white and cream, with some ochre,
// pink, blue, green and red houses among them.
export const paints = [
  0xf1eddd, 0xf5edd9, 0xeae6da, 0xf4f1e8, 0xe6e1d3, 0xf0e8d4, 0xead8b9,
  0xe3cfa4, 0xdfd7c8, 0xd5c4aa, 0xe3b87c, 0xd6a263, 0xdda796, 0xc98c78,
  0xb7d3d5, 0xa3bcc9, 0xbac7a6, 0xb4694c, 0xc6c3bb, 0xf1eddd, 0xeee6d6,
];
export const paintSeed = (raw: number[]) => Math.floor(raw[1] + raw[2]);
export const paintIndex = (seed: number) =>
  Math.floor(pick(seed, 1) * paints.length);
export const housePaint = (seed: number) => paints[paintIndex(seed)];

// Part of a side of a building, in metres from its first corner, and the seed
// of the house it belongs to.
export type Stretch = { side: number; from: number; to: number; house: number };
// The map draws whole blocks of terraced houses as one building. Share out
// its low, long sides among houses of some nine metres. A house on a corner
// has both sides of it. Taller blocks keep their paint, with an entrance
// every twenty metres.
export function frontages(
  corners: readonly { x: number; y: number }[],
  h: number,
  seed: number,
): Stretch[] {
  const n = corners.length,
    long = corners.map((a, j) => {
      const d = corners[(j + 1) % n];
      return Math.hypot(d.x - a.x, d.y - a.y);
    });
  const whole = (): Stretch[] =>
    long.map((to, side) => ({ side, from: 0, to, house: seed }));
  const most = Math.max(...long);
  if (most < 20) return whole();
  let area = 0;
  corners.forEach((a, j) => {
    const d = corners[(j + 1) % n];
    area += (a.x * d.y - d.x * a.y) / 2;
  });
  area = Math.abs(area);
  const terraced =
    h < 10.5 && area > 180 && area < 5000 && pick(seed, 30) > 0.2;
  const res: Stretch[] = [];
  if (!terraced) {
    long.forEach((w, side) => {
      const parts = w < 27 ? 1 : Math.round(w / 21);
      for (let k = 0; k < parts; k++)
        res.push({
          side,
          from: (w * k) / parts,
          to: (w * (k + 1)) / parts,
          house: seed,
        });
    });
    return res;
  }
  // Corners joined by a short side belong to the same house.
  const owner = corners.map((_, j) => j);
  const root = (j: number): number => (owner[j] === j ? j : root(owner[j]));
  long.forEach((w, j) => {
    if (w >= 13) return;
    const [a, b] = [root(j), root((j + 1) % n)];
    owner[Math.max(a, b)] = Math.min(a, b);
  });
  const home = (id: number) =>
    id ? (Math.imul(seed + 1, 7919) + Math.imul(id, 104729)) & 0xffffff : seed;
  long.forEach((w, side) => {
    const next = (side + 1) % n;
    if (w < 13) {
      res.push({ side, from: 0, to: w, house: home(root(side)) });
      return;
    }
    const parts = Math.max(2, Math.round(w / 8.7));
    let from = 0;
    for (let k = 0; k < parts; k++) {
      const to =
        k === parts - 1
          ? w
          : (w * (k + 1)) / parts +
            1.6 * (pick(seed + 31 * side, 50 + k) - 0.5);
      const house = home(
        k === 0 ? root(side) : k === parts - 1 ? root(next) : n + 64 * side + k,
      );
      res.push({ side, from, to, house });
      from = to;
    }
  });
  return res;
}

const shade = (hex: number, k: number) => {
  const c = [16, 8, 0].map((n) =>
    Math.min(255, Math.round(((hex >> n) & 255) * k)),
  );
  return (c[0] << 16) | (c[1] << 8) | c[2];
};
const garageDoors = [
  0xd9d6cc, 0xb9bbb8, 0x6f4a33, 0x51594f, 0x8d9296, 0xe4e0d4,
];
export function houseStyle(seed: number, wall: number) {
  const plinth = pick(seed, 2);
  return {
    key: seed & 1023,
    wall,
    trim: pick(seed, 3) < 0.7 ? 0xf1ebdf : shade(wall, 0.72),
    plinth:
      plinth < 0.34
        ? shade(wall, 0.66)
        : plinth < 0.6
          ? 0x92867c
          : plinth < 0.8
            ? 0x77736e
            : 0x8d5f4a,
    skirting: 0.32 + 0.27 * pick(seed, 4),
    surround: pick(seed, 5) < 0.27,
    band: pick(seed, 6) < 0.36,
    box: pick(seed, 7) < 0.42,
    solid: pick(seed, 8) < 0.42,
    balconies: pick(seed, 9),
    // Iron bars at the ground floor windows, a garage, and the height of the
    // parapet over the flat roof.
    bars: pick(seed, 15) < 0.45,
    garage: pick(seed, 16) < 0.4,
    door: garageDoors[Math.floor(pick(seed, 17) * garageDoors.length)],
    parapet: pick(seed, 18) < 0.3 ? 0 : 0.2 + 0.65 * pick(seed, 19),
  };
}
export type House = ReturnType<typeof houseStyle>;

// Where the plaster is, for the stains that the rain and the street leave:
// metres along the wall, above the street and below the eaves or the sill.
export class Plaster {
  private rows: number[] = [];
  add(
    from: number,
    to: number,
    l: number,
    r: number,
    y: number,
    Y: number,
    street: number,
    edge: number,
    key: number,
    beneathSlab = false,
  ) {
    if (to - from === 18)
      this.rows.push(
        from / 3,
        l,
        r,
        y - street,
        Y - street,
        edge - street,
        // Low ten bits retain the per-building weathering seed.
        key + (beneathSlab ? 1024 : 0),
      );
  }
  bind(g: T.BufferGeometry) {
    if (!this.rows.length) return false;
    const data = new Uint16Array(g.getAttribute("position").count * 4),
      cm = (v: number) => Math.max(0, Math.min(65535, Math.round(v * 100)));
    for (let k = 0; k < this.rows.length; k += 7) {
      const [first, l, r, y, Y, edge, key] = this.rows.slice(k, k + 7);
      const low = [cm(y + 20), cm(edge - y), key + 1],
        high = [cm(Y + 20), cm(edge - Y), key + 1],
        [a, b] = [cm(l), cm(r)];
      data.set(
        [
          [a, ...low],
          [b, ...low],
          [b, ...high],
          [b, ...high],
          [a, ...high],
          [a, ...low],
        ].flat(),
        4 * first,
      );
    }
    g.setAttribute("plaster", new T.BufferAttribute(data, 4));
    return true;
  }
}
export const plasterSurface = `
if(gcWall.w>.5){
  vec2 p=vec2(gcWall.x*.01,gcWall.y*.01-20.);
  float down=gcWall.z*.01,key=gcWall.w;
  if(key>1024.5){
    key-=1024.;
    // Diffuse sky occlusion from the 69 cm balcony, measured from its
    // underside. The rain streaks start at the outer drainage lip.
    float gap=max(0.,down-.12);
    float cover=.69*inversesqrt(.69*.69+gap*gap);
    diffuseColor.rgb*=1.-cover*cover*(.18+.33*exp(-gap*6.));
  }
  float px=max(fwidth(p.x),fwidth(p.y));
  float wash=gcNoise(vec2(p.x*.55+key*.37,p.y*.3));
  float runs=.62*gcNoise(vec2(p.x*4.7+key,p.y*.21))+.38*gcNoise(vec2(p.x*15.,p.y*.5+key));
  float drip=smoothstep(.44,.84,runs)*exp(-down*.95);
  float splash=(1.-smoothstep(.1,1.5,p.y+.9*(wash-.5)))*(.45+.55*gcNoise(p*vec2(1.7,2.6)+key));
  // Some houses were painted not long ago.
  float age=.3+.9*hash2(vec2(key,3.));
  diffuseColor.rgb*=.955+.09*wash;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.5,.47,.42),clamp(age*(.6*drip+.42*splash),0.,.75));
  surface=p*vec2(1.7,1.3)+key;
  // Roughcast up close.
  grain=mix(gcNoise(p*46.)*.6+gcNoise(p*121.)*.4,.5,smoothstep(.006,.03,px));
}
`;

export type Garage = {
  bay: number;
  l: number;
  r: number;
  y: number;
  Y: number;
};
// Garage of a house: in a bay beside the entrance, where the street is
// almost level.
export function garageOf(
  house: House,
  layout: Layout,
  width: number,
  level: (t: number) => number,
): Garage | undefined {
  if (!house.garage || !layout.rows || layout.bays < 3 || width > 15) return;
  const bay = pick(house.key, 21) < 0.5 ? 0 : layout.bays - 1,
    x = (width * (bay + 0.5)) / layout.bays,
    [l, r] = [x - 1.2, x + 1.2];
  if (l < 0.18 || r > width - 0.18 || Math.abs(x - width / 2) < 2.55) return;
  const [a, b] = [level(l), level(r)];
  if (Math.abs(a - b) > 0.16) return;
  const y = Math.max(a, b) + 0.02;
  return { bay, l, r, y, Y: y + 2.22 };
}

const windows = {
  usual: [0.65, 0, 1.6],
  small: [0.36, 0.55, 1.5],
  wide: [0.95, 0.3, 1.6],
  door: [0.65, -0.68, 1.6],
} as const;
type Opening = keyof typeof windows;

// Wall of an ordinary house with its openings let into it.
export function houseFront(
  b: Batch,
  house: House,
  f: PointAt,
  {
    width: w,
    ground,
    top,
    street,
    layout,
    ends,
    exterior: sign,
    index,
    roomSeed,
    entrance,
    trade,
    whole,
    garage,
    dx,
    dz,
  }: {
    width: number;
    ground: number;
    top: number;
    street: number;
    layout: Layout;
    ends: readonly [number, number];
    exterior: number;
    index: number;
    roomSeed: number;
    entrance: boolean;
    trade: boolean;
    whole: boolean;
    garage?: Garage;
    dx: number;
    dz: number;
  },
) {
  const { key, wall, trim } = house,
    back = (whole ? 0.03 : -0.13) * sign,
    count = layout.bays,
    here = key + 1031 * (index + 1);
  const panel = (
    l: number,
    r: number,
    y: number,
    Y: number,
    o: number,
    c: number,
  ) => b.wallQuad(f(l, y, o), f(r, y, o), f(r, Y, o), f(l, Y, o), c, sign);
  const plaster = (l: number, r: number, y: number, Y: number, edge = top) => {
    if (r - l < 0.001 || Y - y < 0.001) return;
    const from = b.xyz.length;
    panel(l, r, y, Y, 0, wall);
    b.plaster.add(from, b.xyz.length, l, r, y, Y, street, edge, key);
  };
  // Box fixed to the wall, without its back.
  const box = (
    l: number,
    r: number,
    y: number,
    Y: number,
    out: number,
    c: number,
    from = 0,
  ) => {
    const o = out * sign,
      p = from * sign;
    panel(l, r, y, Y, o, c);
    b.quad(f(l, y, p), f(l, y, o), f(l, Y, o), f(l, Y, p), c);
    b.quad(f(r, y, p), f(r, y, o), f(r, Y, o), f(r, Y, p), c);
    b.quad(f(l, Y, p), f(r, Y, p), f(r, Y, o), f(l, Y, o), c);
    b.quad(f(l, y, p), f(r, y, p), f(r, y, o), f(l, y, o), shade(c, 0.8));
  };
  // Left edge of the wall that has not been built yet.
  let left = 0;
  for (let i = 0; i < count; i++) {
    const x = (w * (i + 0.5)) / count,
      type = pick(here, 20 + i),
      balcony =
        w > 7 &&
        layout.rows > 1 &&
        pick(key, 40 + i) < 0.1 + 0.42 * house.balconies,
      kind: Opening = balcony
        ? "door"
        : type < 0.14
          ? "small"
          : type < 0.3 && w / count > 2.95
            ? "wide"
            : "usual",
      [half, low, high] = windows[kind];
    const port = garage?.bay === i ? garage : undefined;
    const holes: { y: number; row: number; bottom: number }[] = [];
    for (let row = layout.rows - 1; row >= 0; row--) {
      const y = top - layout.sill - row * layout.pitch;
      if (y <= top - layout.height) continue;
      if (trade && y < street + 3.15) continue;
      if (entrance && Math.abs(x - w * 0.5) < 1.77 && y < street + 2.65)
        continue;
      if (port && y + low < port.Y + 0.3) continue;
      // The door of a balcony is a window on the ground floor.
      const raised = kind === "door" && y < street + 2.8;
      holes.push({ y, row, bottom: y + (raised ? 0 : low) });
    }
    if (port) garageAt(b, f, panel, box, house, port, back, whole);
    if (port && !whole) {
      // The wall around the garage, up to the windows over it.
      plaster(left, port.l, ground, top);
      plaster(port.l - 0.005, port.r + 0.005, ground, port.y, port.y);
      left = port.r;
      if (!holes.length) {
        plaster(port.l - 0.005, port.r + 0.005, port.Y, top);
        continue;
      }
      plaster(port.l - 0.005, x - half, port.Y, top);
      plaster(x + half, port.r + 0.005, port.Y, top);
    }
    if (!holes.length) continue;
    const l = x - half,
      r = x + half;
    if (!whole) {
      if (!port) {
        plaster(left, l, ground, top);
        left = r;
      }
      let y = port ? port.Y : ground;
      for (const h of holes) {
        plaster(l - 0.005, r + 0.005, y, h.bottom, h.bottom);
        y = h.y + high;
      }
      plaster(l - 0.005, r + 0.005, y, top);
    }
    for (const { y, row, bottom } of holes) {
      const head = y + high,
        glass = b.xyz.length;
      panel(l, r, bottom, head, back, 0x344950);
      if (b.xyz.length - glass === 18)
        // The paint is shared by a whole house. Its individual windows
        // must keep the address used by the low-detail wall shader.
        b.glazing.pane(glass, dx, dz, roomSeed, i, row);
      if (!whole) {
        const side = shade(wall, 0.8);
        b.quad(
          f(l, bottom),
          f(l, bottom, back),
          f(l, head, back),
          f(l, head),
          side,
        );
        b.quad(
          f(r, bottom),
          f(r, bottom, back),
          f(r, head, back),
          f(r, head),
          side,
        );
        b.quad(
          f(l, head),
          f(r, head),
          f(r, head, back),
          f(l, head, back),
          shade(wall, 0.55),
        );
      }
      if (house.box && kind !== "small")
        panel(l, r, head - 0.17, head, back + 0.05 * sign, 0xcfcabd);
      if (house.surround) {
        const o = 0.028 * sign;
        panel(l - 0.13, l, bottom, head, o, trim);
        panel(r, r + 0.13, bottom, head, o, trim);
        panel(l - 0.13, r + 0.13, head, head + 0.15, o, trim);
      }
      if (bottom === y - 0.68) {
        balconyAt(b, f, box, panel, house, x, bottom, sign);
        continue;
      }
      if (house.bars && y < street + 2.4 && head - bottom < 1.7) {
        // Bars fixed to the wall, in front of the opening.
        const o = 0.045 * sign,
          iron = 0x33332f,
          n = Math.max(3, Math.round((r - l) / 0.15));
        for (let k = 1; k < n; k++) {
          const u = l + ((r - l) * k) / n;
          panel(u - 0.008, u + 0.008, bottom + 0.03, head - 0.03, o, iron);
        }
        for (const v of [bottom + 0.12, (bottom + head) / 2, head - 0.12])
          panel(l - 0.04, r + 0.04, v - 0.011, v + 0.011, o * 1.15, iron);
      }
      // Sill, a little beyond the wall.
      const lip = 0.055 * sign;
      panel(l - 0.05, r + 0.05, bottom - 0.065, bottom, lip, trim);
      b.quad(
        f(l - 0.05, bottom, whole ? 0 : back),
        f(r + 0.05, bottom, whole ? 0 : back),
        f(r + 0.05, bottom, lip),
        f(l - 0.05, bottom, lip),
        trim,
      );
      if (
        kind !== "wide" &&
        y > street + 2.9 &&
        pick(here, 80 + i + 32 * row) < 0.075
      ) {
        const u = x + (pick(here, 7 + i) < 0.5 ? -0.2 : 0.2);
        box(u - 0.4, u + 0.4, bottom - 0.82, bottom - 0.28, 0.31, 0xd6d4cc);
        panel(
          u - 0.33,
          u + 0.14,
          bottom - 0.77,
          bottom - 0.33,
          0.317 * sign,
          0x3b4043,
        );
      }
    }
  }
  if (!whole) plaster(left, w, ground, top);
  // String courses at the level of the floors.
  if (house.band)
    for (let row = 1; row < layout.rows; row++) {
      const y = top - row * layout.pitch;
      if (y > street + 2.6) panel(0, w, y - 0.09, y + 0.09, 0.03 * sign, trim);
    }
  if (w > 5 && layout.rows && pick(here, 11) < 0.42) {
    // Rainwater pipe, down to the pavement.
    const u = pick(here, 12) < 0.5 ? 0.24 : w - 0.24,
      y = street - 0.4,
      Y = top - 0.24,
      c = pick(key, 13) < 0.5 ? shade(wall, 0.84) : 0x83786c;
    b.quad(
      f(u - 0.055, y),
      f(u, y, 0.1 * sign),
      f(u, Y, 0.1 * sign),
      f(u - 0.055, Y),
      c,
    );
    b.quad(
      f(u + 0.055, y),
      f(u, y, 0.1 * sign),
      f(u, Y, 0.1 * sign),
      f(u + 0.055, Y),
      c,
    );
  }
  if (
    !trade &&
    layout.rows > 1 &&
    w > 3 &&
    Math.abs(ends[1] - ends[0]) < 0.07 * w &&
    pick(key, 14) < 0.62
  ) {
    // The cables of the street run along the first floor.
    const at = (t: number) => ends[0] + ((ends[1] - ends[0]) * t) / w + 3.02,
      o = 0.05 * sign;
    if (Math.min(at(0), at(w)) + 0.1 < top)
      b.wallQuad(
        f(0, at(0), o),
        f(w, at(w), o),
        f(w, at(w) + 0.035, o),
        f(0, at(0) + 0.035, o),
        0x2c2b2a,
        sign,
      );
  }
}
// Up and over door in its frame, set back like the windows.
function garageAt(
  b: Batch,
  f: PointAt,
  panel: (
    l: number,
    r: number,
    y: number,
    Y: number,
    o: number,
    c: number,
  ) => void,
  box: (
    l: number,
    r: number,
    y: number,
    Y: number,
    out: number,
    c: number,
  ) => void,
  house: House,
  { l, r, y, Y }: Garage,
  back: number,
  whole: boolean,
) {
  const sign = Math.sign(back) * (whole ? 1 : -1),
    c = house.door,
    near = back + 0.012 * sign;
  panel(l, r, y, Y, back, c);
  // Ribs of the sheet and the gaps of its leaves.
  for (let k = 1; k < 12; k++) {
    const v = y + ((Y - y) * k) / 12;
    panel(l + 0.05, r - 0.05, v - 0.007, v + 0.007, near, shade(c, 0.68));
  }
  panel(l, r, y, y + 0.05, near, 0x3a3a38);
  panel(l, l + 0.05, y, Y, near, shade(c, 0.8));
  panel(r - 0.05, r, y, Y, near, shade(c, 0.8));
  const x = (l + r) / 2;
  panel(x - 0.07, x + 0.07, y + 0.94, y + 0.99, back + 0.02 * sign, 0x4b4b49);
  if (whole) return;
  const side = shade(house.wall, 0.8);
  for (const u of [l, r])
    b.quad(f(u, y), f(u, y, back), f(u, Y, back), f(u, Y), side);
  b.quad(
    f(l, Y),
    f(r, Y),
    f(r, Y, back),
    f(l, Y, back),
    shade(house.wall, 0.55),
  );
  b.quad(f(l, y), f(r, y), f(r, y, back), f(l, y, back), 0x8b8880);
  if (house.surround) box(l - 0.12, r + 0.12, Y, Y + 0.14, 0.03, house.trim);
}

// Parapet of a flat roof with its coping. Every house of a row has its own.
export function parapet(
  b: Batch,
  f: PointAt,
  house: House,
  width: number,
  top: number,
  sign: number,
) {
  const Y = top + house.parapet,
    thick = -0.16 * sign,
    lip = 0.045 * sign;
  if (!house.parapet || width < 1) return;
  b.wallQuad(f(0, top), f(width, top), f(width, Y), f(0, Y), house.wall, sign);
  b.wallQuad(
    f(0, top, thick),
    f(width, top, thick),
    f(width, Y, thick),
    f(0, Y, thick),
    shade(house.wall, 0.88),
    -sign,
  );
  for (const u of [0, width])
    b.quad(
      f(u, top),
      f(u, top, thick),
      f(u, Y, thick),
      f(u, Y),
      shade(house.wall, 0.92),
    );
  b.wallQuad(
    f(0, Y, lip),
    f(width, Y, lip),
    f(width, Y + 0.06, lip),
    f(0, Y + 0.06, lip),
    house.trim,
    sign,
  );
  b.quad(
    f(0, Y + 0.06, lip),
    f(width, Y + 0.06, lip),
    f(width, Y + 0.06, thick - lip),
    f(0, Y + 0.06, thick - lip),
    house.trim,
  );
}
function balconyAt(
  b: Batch,
  f: PointAt,
  box: (
    l: number,
    r: number,
    y: number,
    Y: number,
    out: number,
    c: number,
    from?: number,
  ) => void,
  panel: (
    l: number,
    r: number,
    y: number,
    Y: number,
    o: number,
    c: number,
  ) => void,
  house: House,
  x: number,
  y: number,
  sign: number,
) {
  const l = x - 1.12,
    r = x + 1.12,
    out = 0.72;
  box(l, r, y - 0.17, y - 0.01, out, shade(house.trim, 0.94));
  if (house.solid) {
    // Masonry parapet with its coping.
    const o = out * sign,
      c = house.wall;
    panel(l, r, y - 0.02, y + 0.9, o, c);
    for (const u of [l, r])
      b.quad(f(u, y), f(u, y, o), f(u, y + 0.9, o), f(u, y + 0.9), c);
    box(
      l - 0.03,
      r + 0.03,
      y + 0.9,
      y + 0.97,
      out + 0.03,
      house.trim,
      out - 0.12,
    );
    return;
  }
  const iron = 0x2f302f,
    o = (out - 0.04) * sign;
  panel(l + 0.03, r - 0.03, y + 0.92, y + 0.97, o, iron);
  panel(l + 0.03, r - 0.03, y + 0.07, y + 0.1, o, iron);
  for (let k = 0; k <= 12; k++) {
    const u = l + 0.04 + ((r - l - 0.08) * k) / 12;
    panel(u - 0.011, u + 0.011, y, y + 0.92, o, iron);
  }
  for (const u of [l + 0.04, r - 0.04]) {
    b.quad(
      f(u, y + 0.92),
      f(u, y + 0.92, o),
      f(u, y + 0.97, o),
      f(u, y + 0.97),
      iron,
    );
    for (const d of [0.16, 0.34, 0.52])
      b.quad(
        f(u, y, (d - 0.011) * sign),
        f(u, y, (d + 0.011) * sign),
        f(u, y + 0.92, (d + 0.011) * sign),
        f(u, y + 0.92, (d - 0.011) * sign),
        iron,
      );
  }
}
