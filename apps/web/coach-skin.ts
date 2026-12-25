import { cars } from "../../core/vehicle.ts";
import { windscreenProfile } from "../../core/body.ts";

// One continuous painted skin per body. A plan outline runs from the middle
// of the front bumper, round the corner, along the doors and round the rear
// corner. Each station is pushed in or out by a vertical section. Normals are
// taken from the surface itself, never from the triangles, so the panels stay
// smooth whatever the tessellation. Unscaled body frame: forward is -Z.
export type P = [number, number, number];

// Height at the wing, leading edge drop, corner exponent, clearance and
// half-width of the upper grille.
export const noses = [
  [0.839, 0.067, 4.2, 0.133, 0.434],
  [0.832, 0.069, 4.5, 0.146, 0.462],
  [0.798, 0.103, 3.2, 0.163, 0.362],
  [0.805, 0.076, 3.65, 0.147, 0.396],
  [0.821, 0.073, 4.9, 0.13, 0.485],
  [0.888, 0.056, 5.1, 0.171, 0.482],
  [0.906, 0.037, 5.8, 0.184, 0.504],
  [0.738, 0.127, 3.82, 0.095, 0.34],
  [0.791, 0.107, 3.35, 0.147, 0.409],
  [0.764, 0.113, 4.27, 0.116, 0.417],
  [0.852, 0.061, 5.4, 0.155, 0.435],
  [0.846, 0.066, 4.81, 0.135, 0.471],
];
// Slope of the shoulder crease, depth of the door scallop, arch flare, lean
// of the front and relief of the bonnet.
const stamps = [
  [0.036, 0.014, 0.012, 0.062, 0.008],
  [0.03, 0.012, 0.012, 0.055, 0.007],
  [0.012, 0.008, 0.018, 0.05, 0.004],
  [0.042, 0.013, 0.014, 0.058, 0.006],
  [0.028, 0.013, 0.01, 0.068, 0.009],
  [0.03, 0.017, 0.016, 0.042, 0.011],
  [0.014, 0.016, 0.017, 0.032, 0.012],
  [0.05, 0.02, 0.021, 0.105, 0.011],
  [0.032, 0.016, 0.014, 0.066, 0.005],
  [0.036, 0.017, 0.015, 0.09, 0.008],
  [0.004, 0.009, 0.01, 0.034, 0.006],
  [0.026, 0.014, 0.013, 0.05, 0.009],
];
const saloons = [4, 7, 9];
const lipRows = [0, 0.008, 0.02, 0.036, 0.056, 0.084, 0.12, 0.16];
export const cowl = 0.934;
const front = -2.124,
  tail = 2.1238;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
// Quarter ellipse: flush with the panel at 0, level with the cap at 1.
const roll = (q: number) =>
  1 - Math.sqrt(Math.max(0, 1 - Math.min(1, Math.max(0, q)) ** 2));

function build(index: number) {
  const s = cars[index],
    [wing, drop, power, lip] = noses[index],
    [slope, scallop, flare, lean, dome] = stamps[index],
    saloon = saloons.includes(index),
    { foot, rear } = windscreenProfile(index);
  const scale = {
    x: s.width / 1.8,
    y: s.height / 1.46,
    z: s.length / 4.27,
  };
  const brow = wing - drop;
  const axles = [-0.5, 0.5].map((k) => (k * s.base) / scale.z);
  const hub = (s.wheel - 0.017) / scale.y,
    arch = s.wheel + 0.053;
  // Plan outline, resampled at a constant arc length.
  const raw: [number, number][] = [];
  const half = 0.885,
    z1 = -1.5,
    z2 = 1.55;
  const N = 420;
  for (let i = 0; i <= N; i++) {
    const a = (1 - i / N) * 0.5 * Math.PI;
    raw.push([
      half * Math.cos(a) ** (2 / power),
      z1 + (front - z1) * Math.sin(a) ** (2 / 2.3),
    ]);
  }
  const side = (z: number) =>
    half + 0.013 * smooth(z1, 0.75, z) - 0.006 * smooth(0.85, z2, z);
  for (let i = 1; i < 160; i++) {
    const z = mix(z1, z2, i / 160);
    raw.push([side(z), z]);
  }
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * 0.5 * Math.PI;
    raw.push([
      side(z2) * Math.cos(a) ** (2 / 6),
      z2 + (tail - z2) * Math.sin(a) ** (2 / 2.7),
    ]);
  }
  const run = [0];
  for (let i = 1; i < raw.length; i++)
    run.push(
      run[i - 1] +
        Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]),
    );
  const length = run[run.length - 1],
    M = 900;
  const px = new Float64Array(M + 1),
    pz = new Float64Array(M + 1),
    nx = new Float64Array(M + 1),
    nz = new Float64Array(M + 1);
  for (let i = 0, j = 1; i <= M; i++) {
    const d = (length * i) / M;
    while (j < run.length - 1 && run[j] < d) j++;
    const t = (d - run[j - 1]) / (run[j] - run[j - 1] || 1);
    px[i] = mix(raw[j - 1][0], raw[j][0], t);
    pz[i] = mix(raw[j - 1][1], raw[j][1], t);
  }
  for (let i = 0; i <= M; i++) {
    const a = Math.max(0, i - 4),
      b = Math.min(M, i + 4);
    const x = i < 4 || i > M - 4 ? 0 : pz[b] - pz[a],
      z = i < 4 ? -1 : i > M - 4 ? 1 : px[a] - px[b],
      l = Math.hypot(x, z);
    nx[i] = x / l;
    nz[i] = z / l;
  }
  const sample = (a: Float64Array, d: number) => {
    const u = Math.min(M, Math.max(0, (d / length) * M)),
      i = Math.min(M - 1, Math.floor(u));
    return mix(a[i], a[i + 1], u - i);
  };
  const search = (a: Float64Array, v: number, from: number, to: number) => {
    // The coordinate grows from `from` to `to`.
    let l = from,
      h = to;
    for (let j = 0; j < 24; j++) {
      const m = (l + h) / 2;
      if (sample(a, m) < v) l = m;
      else h = m;
    }
    return (l + h) / 2;
  };
  const middle = search(pz, 0, 0, length);
  const atZ = (z: number) => search(pz, z, 0, length);
  const atFront = (x: number) => search(px, x, 0, middle);
  const atRear = (x: number) => search(px, x, length, middle);

  // Bonnet and boot lid as height fields. The edge of the outline lies on them.
  const nose = front + lean + 0.036;
  const reach = foot - 0.02 - nose;
  const bonnet = (x: number, z: number) => {
    const w = Math.min(1.1, Math.max(0, (z - nose) / reach));
    const ridge = 0.35 + 0.2 * w;
    return (
      brow +
      (cowl - brow) * (1 - Math.abs(1 - w) ** 2.2) -
      0.036 * (Math.abs(x) / 0.83) ** 2.4 +
      1.25 *
        dome *
        smooth(ridge + 0.035, ridge - 0.02, Math.abs(x)) *
        smooth(0.04, 0.35, w)
    );
  };
  const last = tail - 0.077;
  const deck = (x: number, z: number) => {
    const w = Math.min(1.1, Math.max(0, (z - rear) / (last - rear)));
    const fall = saloon
      ? 0.022 * w - 0.026 * smooth(0.72, 0.97, w)
      : 0.046 * w * w;
    return 1.003 - fall - 0.022 * (Math.abs(x) / 0.82) ** 2.2;
  };
  const swell = index === 7 ? 0.055 : index === 2 ? 0.027 : 0.01;
  const belt = (z: number) => {
    const t = Math.min(1, Math.max(0, (z - foot - 0.048) / (rear - foot)));
    return mix(cowl - 0.033, 0.98, t) + swell * Math.sin(t * Math.PI) + 0.004;
  };
  // Share of the front or rear panel. Both wrap well round the corner.
  const facing = (d: number) => smooth(0.015, 0.6, sample(nz, d) ** 2);
  const inset = (d: number) => {
    const a = facing(d),
      ahead = sample(nz, d) < 0;
    return (
      -(1 - a) * 0.05 -
      (ahead ? a * (lean + 0.036) : 0) -
      (ahead ? 0 : a * 0.077)
    );
  };
  const crest = (d: number) => {
    const k = inset(d),
      x = sample(px, d) + sample(nx, d) * k,
      z = sample(pz, d) + sample(nz, d) * k;
    if (z < 0)
      return mix(bonnet(x, z), belt(z), smooth(foot - 0.22, foot + 0.05, z));
    return mix(belt(z), deck(x, z), smooth(rear - 0.1, rear + 0.02, z));
  };
  const crests = Float64Array.from({ length: M + 1 }, (_, i) =>
    crest((length * i) / M),
  );
  const top = (d: number) => sample(crests, d);
  // Slanted shoulder line along the doors.
  const line = (z: number) => 0.8 + slope * z;
  const ridge = 0.37;
  function flank(z: number, y: number, t: number) {
    const h = t - y,
      c = Math.min(line(z), t - 0.075),
      hc = t - c;
    const doors =
      smooth(axles[0] + 0.12, axles[0] + 0.62, z) *
      (1 - smooth(axles[1] - 0.62, axles[1] - 0.12, z));
    let out = 0;
    if (y > c) {
      out -= 0.026 * ((hc - h) / (hc - 0.04)) ** 1.35;
      if (h < 0.04) out -= 0.013 * roll(1 - h / 0.04);
    } else if (y > ridge) {
      const w = (c - y) / (c - ridge);
      out -=
        1.5 *
        scallop *
        (0.3 + 0.7 * doors) *
        Math.sin(Math.PI * Math.min(1, w) ** 0.62);
    } else out -= 0.03 * ((ridge - y) / 0.2) ** 2;
    // The rear bumper carries its ledge on to the wheel arch.
    out +=
      0.017 *
      (1 - smooth(0.497, 0.537, y)) *
      smooth(
        axles[1] + arch / scale.z + 0.02,
        axles[1] + arch / scale.z + 0.2,
        z,
      );
    for (const a of axles) {
      const e = Math.hypot((z - a) * scale.z, (y - hub) * scale.y) - arch;
      if (e < 0.2) out += flare * Math.exp(-((Math.max(0, e) / 0.06) ** 2));
    }
    return out;
  }
  function nosePanel(y: number, t: number) {
    const h = t - y;
    let out = 0;
    if (y > 0.5) {
      const q = Math.min(1, (y - 0.5) / (t - 0.5));
      out -= lean * q ** 1.9;
      if (h < 0.05) out -= 0.036 * roll(1 - h / 0.05);
    } else if (y > 0.21) out -= 0.01 * Math.sin((Math.PI * (0.5 - y)) / 0.29);
    else out -= 0.03 * ((0.21 - y) / 0.08) ** 2;
    return out;
  }
  function rearPanel(y: number, t: number) {
    const h = t - y;
    let out = -0.026 * smooth(0.497, 0.537, y);
    if (y > 0.537 && y < 0.7) out += 0.012 * smooth(0.55, 0.7, y);
    else if (y >= 0.7) {
      const q = Math.min(1, (y - 0.7) / (t - 0.7));
      out += 0.012 - 0.033 * q ** 1.5;
      if (h < 0.05) out -= 0.03 * roll(1 - h / 0.05);
    } else if (y < 0.33) out -= 0.034 * ((0.33 - y) / 0.17) ** 2;
    return out;
  }
  // Every row of a station shares its place on the outline.
  type Frame = {
    x: number;
    z: number;
    nx: number;
    nz: number;
    a: number;
    t: number;
  };
  const frames = new Map<number, Frame>();
  const frame = (d: number) => {
    let f = frames.get(d);
    if (!f) {
      if (frames.size > 6000) frames.clear();
      f = {
        x: sample(px, d),
        z: sample(pz, d),
        nx: sample(nx, d),
        nz: sample(nz, d),
        a: facing(d),
        t: top(d),
      };
      frames.set(d, f);
    }
    return f;
  };
  // Point at distance `d` along the outline, height `y`, `bias` off the skin.
  const point = (sign: number, d: number, y: number, bias = 0): P => {
    const { x, z, nx, nz, a, t } = frame(d);
    let k = bias;
    if (a < 0.999) k += (1 - a) * flank(z, y, t);
    if (a > 0.001) k += a * (nz < 0 ? nosePanel(y, t) : rearPanel(y, t));
    return [sign * (x + nx * k), y, z + nz * k];
  };
  const normal = (sign: number, d: number, y: number): P => {
    const { t, nx, nz } = frame(d);
    const lo = Math.max(0, d - 0.004),
      hi = Math.min(length, d + 0.004);
    const a = point(1, lo, Math.min(y, frame(lo).t)),
      b = point(1, hi, Math.min(y, frame(hi).t)),
      c = point(1, d, Math.min(y, t - 1e-5) - 0.0025),
      f = point(1, d, Math.min(t, y + 0.0025));
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = f[0] - c[0],
      vy = f[1] - c[1],
      vz = f[2] - c[2];
    const x = vy * uz - vz * uy,
      y1 = vz * ux - vx * uz,
      z = vx * uy - vy * ux;
    const l = (x * nx + z * nz < 0 ? -1 : 1) / (Math.hypot(x, y1, z) || 1);
    return [sign * x * l, y1 * l, z * l];
  };
  const sill = (z: number) =>
    mix(lip + 0.015, 0.166, smooth(-1.95, axles[0] - arch / scale.z, z));
  const bottom = (d: number) => {
    const z = sample(pz, d);
    for (const a of axles) {
      const r = Math.abs(z - a) * scale.z;
      if (r <= arch + 0.0001)
        return hub + Math.sqrt(Math.max(0, arch ** 2 - r * r)) / scale.y;
    }
    return sill(z);
  };
  // Rows follow the folds of the panel they cross.
  const rows = 17;
  const heights = (d: number) => {
    const n = sample(nz, d),
      a = facing(d),
      t = top(d),
      z = sample(pz, d),
      low = sill(z),
      c = Math.min(line(z), t - 0.075),
      span = c - ridge;
    const doors = [
      t,
      t - 0.003,
      t - 0.01,
      t - 0.022,
      t - 0.04,
      (t - 0.04 + c) / 2,
      c + 0.004,
      c - 0.006,
      c - 0.12 * span,
      c - 0.34 * span,
      c - 0.6 * span,
      c - 0.82 * span,
      ridge,
      ridge - 0.05,
      0.26,
      0.21,
      low,
    ];
    const head = [t, t - 0.004, t - 0.013, t - 0.028, t - 0.05];
    const ends =
      n < 0
        ? [
            ...head,
            mix(t - 0.05, 0.5, 0.25),
            mix(t - 0.05, 0.5, 0.5),
            mix(t - 0.05, 0.5, 0.75),
            0.5,
            0.45,
            0.4,
            0.35,
            0.3,
            0.25,
            0.215,
            0.19,
            low,
          ]
        : [
            ...head,
            (t - 0.05 + 0.705) / 2,
            0.705,
            0.695,
            0.62,
            0.55,
            0.537,
            0.517,
            0.497,
            0.42,
            0.33,
            0.25,
            low,
          ];
    const base = bottom(d),
      last = doors.length - 1;
    const k = Math.max(
      a,
      smooth(axles[1] + arch / scale.z, axles[1] + arch / scale.z + 0.12, z),
    );
    // Rows gather above a wheel, where the lip of the arch needs them.
    const raised = base > low + 0.004,
      room = Math.max(0.1, Math.min(1, (c - 0.012 - base) / 0.16));
    return doors.map((y, j) =>
      Math.min(
        t,
        Math.max(
          base + (raised ? (lipRows[last - j] ?? 0.16) * room : 0),
          (1 - k) * y + k * ends[j],
        ),
      ),
    );
  };
  return {
    index,
    scale,
    axles,
    hub,
    arch,
    length,
    middle,
    foot,
    rear,
    brow,
    lip,
    rows,
    atZ,
    atFront,
    atRear,
    top,
    bottom,
    line,
    belt,
    bonnet,
    deck,
    point,
    normal,
    heights,
    planZ: (d: number) => sample(pz, d),
    // Surface point of a door, wing or quarter at a given station along Z.
    door: (sign: number, z: number, y: number, bias = 0) => {
      const d = atZ(z);
      return point(sign, d, Math.min(y, top(d)), bias);
    },
  };
}
export type CoachSkin = ReturnType<typeof build>;
const skins: CoachSkin[] = [];
export const coachSkin = (index: number) => (skins[index] ??= build(index));

// Slope of a height field, for the bonnet and the boot lid.
export function fieldNormal(
  f: (x: number, z: number) => number,
  x: number,
  z: number,
): P {
  const e = 0.004;
  const a = (f(x + e, z) - f(x - e, z)) / (2 * e),
    b = (f(x, z + e) - f(x, z - e)) / (2 * e),
    l = Math.hypot(a, 1, b);
  return [-a / l, 1 / l, -b / l];
}
