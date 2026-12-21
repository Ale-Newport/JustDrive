import { clamp, type Pose } from "./network.ts";
export const step = 1 / 120;
type Spec = [
  string,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  number,
];
const specs: Spec[] = [
  // Nombre, caja, kg, batalla, longitud, ancho, alto, kW, Nm, grupo, CdA, tracción, pintura, litros o kWh
  [
    "Compacto escuela",
    "Automático",
    1340,
    2.64,
    4.27,
    1.8,
    1.46,
    96,
    225,
    3.8,
    0.65,
    "F",
    "#ffbd19",
    48,
  ],
  [
    "Compacto escuela",
    "Manual",
    1290,
    2.62,
    4.24,
    1.8,
    1.46,
    85,
    200,
    3.9,
    0.65,
    "F",
    "#d9e6ef",
    50,
  ],
  [
    "Urbano",
    "Manual",
    982,
    2.4,
    3.66,
    1.66,
    1.48,
    53,
    98,
    4.4,
    0.61,
    "F",
    "#58bcc4",
    36,
  ],
  [
    "Urbano",
    "Automático",
    1050,
    2.46,
    3.8,
    1.68,
    1.5,
    65,
    136,
    4.1,
    0.63,
    "F",
    "#d94135",
    38,
  ],
  [
    "Berlina",
    "Automático",
    1540,
    2.85,
    4.82,
    1.83,
    1.43,
    145,
    310,
    3.4,
    0.57,
    "R",
    "#4177bd",
    60,
  ],
  [
    "SUV compacto",
    "Manual",
    1460,
    2.68,
    4.36,
    1.84,
    1.63,
    110,
    250,
    4.1,
    0.79,
    "F",
    "#c66b3c",
    50,
  ],
  [
    "SUV grande",
    "Automático",
    2110,
    2.94,
    4.95,
    1.98,
    1.81,
    194,
    420,
    3.65,
    0.91,
    "4",
    "#748980",
    72,
  ],
  [
    "Deportivo",
    "Manual",
    1410,
    2.51,
    4.39,
    1.92,
    1.28,
    236,
    415,
    3.45,
    0.64,
    "R",
    "#e32c35",
    56,
  ],
  [
    "Eléctrico urbano",
    "Eléctrico",
    1310,
    2.54,
    4.02,
    1.74,
    1.54,
    90,
    250,
    8.5,
    0.58,
    "F",
    "#79b495",
    44,
  ],
  [
    "Gran turismo EV",
    "Eléctrico",
    2030,
    2.97,
    4.89,
    1.91,
    1.45,
    285,
    520,
    9.3,
    0.51,
    "4",
    "#b0c1d9",
    83,
  ],
  [
    "Furgoneta ligera",
    "Manual",
    1730,
    2.97,
    4.76,
    1.91,
    1.93,
    100,
    310,
    4.25,
    0.99,
    "F",
    "#e1e4dc",
    65,
  ],
  [
    "Familiar",
    "Automático",
    1615,
    2.78,
    4.71,
    1.84,
    1.52,
    130,
    320,
    3.7,
    0.67,
    "4",
    "#853745",
    58,
  ],
];
export const cars = specs.map(
  (
    [
      name,
      box,
      mass,
      base,
      length,
      width,
      height,
      kw,
      torque,
      final,
      drag,
      drive,
      color,
      tank,
    ],
    i,
  ) => ({
    name,
    box,
    mass,
    base,
    length,
    width,
    height,
    kw,
    torque,
    final,
    drag,
    drive,
    color,
    tank,
    ev: box === "Eléctrico",
    auto: box !== "Manual",
    wheel: 0.29 + (height - 1.3) * 0.1,
    cg: height * 0.36,
    steer: 0.6 - (base - 2.5) * 0.11,
    brake: i === 7 ? 11 : 9.6,
    ratios:
      box === "Eléctrico"
        ? [0, 1]
        : box === "Manual"
          ? [0, 3.62, 2.05, 1.36, 1.03, 0.82, 0.68]
          : [0, 4.1, 2.43, 1.62, 1.13, 0.91, 0.72, 0.59],
  }),
);
export type Input = {
  gas: number;
  brake: number;
  clutch: number;
  steer: number;
  hand: boolean;
};
export function vehicle(index: number, p: Pose) {
  const s = cars[index];
  return {
    ...p,
    v: 0,
    side: 0,
    spin: 0,
    wheel: 0,
    ax: 0,
    roll: 0,
    pitch: 0,
    rpm: s.ev ? 0 : 850,
    gear: s.auto ? 1 : 0,
    park: false,
    on: true,
    dist: 0,
    index,
    energy: s.tank,
  };
}
export type Vehicle = ReturnType<typeof vehicle>;
export function shift(c: Vehicle, n: number, clutch: number, assist = false) {
  const s = cars[c.index];
  if (!s.auto && !assist && clutch < 0.7 && n !== 0) return false;
  if (
    n < -1 ||
    n >= s.ratios.length ||
    (Math.abs(c.v) > 0.4 && ((n < 0 && c.v > 0) || (n > 0 && c.v < 0)))
  )
    return false;
  c.park = false;
  c.gear = n;
  return true;
}
export function advance(
  c: Vehicle,
  u: Input,
  grade: number,
  wet = false,
  assist = false,
  rough = false,
) {
  const s = cars[c.index],
    dt = step,
    m = s.mass,
    g = 9.81,
    mu = (wet ? 0.61 : 0.97) * (rough ? 0.54 : 1);
  const speed = Math.abs(c.v),
    auto = s.auto || assist;
  c.wheel += clamp(
    (u.steer * s.steer) / (1 + 0.012 * speed ** 2) - c.wheel,
    -dt * 1.65,
    dt * 1.65,
  );
  if (c.park) {
    c.v = c.side = c.spin = 0;
    return;
  }
  if (auto && c.gear > 0 && !s.ev) {
    if (c.rpm > 3750 && c.gear < s.ratios.length - 1) c.gear++;
    else if (c.rpm < 1390 && c.gear > 1) c.gear--;
  }
  let ratio =
    (c.gear === -1 ? (s.ev ? -1 : -3.35) : s.ratios[c.gear]) * s.final;
  const coupled = ((c.v * ratio) / s.wheel) * 9.5493;
  const grip = auto
    ? clamp((speed + u.gas * 4) / 2.1, 0, 1)
    : clamp((0.81 - u.clutch) / 0.52, 0, 1);
  let drive = 0;
  if (c.energy <= 0) c.on = false;
  if (s.ev) {
    c.rpm = Math.abs(coupled);
    drive = c.on
      ? Math.sign(ratio) *
        u.gas *
        Math.min(
          (s.torque * Math.abs(ratio)) / s.wheel,
          (s.kw * 1000) / Math.max(1, speed),
        )
      : 0;
  } else if (c.on) {
    const rpm = c.rpm,
      limit = clamp((6600 - rpm) / 480, 0, 1);
    const throttle = Math.max(u.gas, clamp((895 - rpm) / 460, 0, 0.7));
    const engine =
      s.torque * throttle * limit * clamp(0.53 + rpm / 4800, 0.52, 1) -
      s.torque * (0.075 + rpm * 0.000019);
    const clutch = ratio
      ? clamp(
          (rpm - (auto ? Math.max(835, coupled) : coupled)) * 0.78,
          -s.torque * 1.65 * grip,
          s.torque * 1.65 * grip,
        )
      : 0;
    c.rpm = clamp(
      rpm + ((engine - clutch) * 9.55 * dt) / 0.24,
      auto ? 810 : 0,
      7400,
    );
    if (c.rpm < 415) {
      c.on = false;
      c.rpm = 0;
    }
    drive = (clutch * ratio * 0.91) / s.wheel;
    if (auto && ratio && speed < 2 && u.gas > 0)
      drive =
        Math.sign(ratio) *
        Math.max(
          Math.abs(drive),
          (s.torque * Math.abs(ratio) * u.gas * 0.53) / s.wheel,
        );
  }
  // Normal loads with pitch transfer. Saturate lateral forces on each axle.
  const front = clamp(
    (s.drive === "F" ? 0.59 : 0.51) - (c.ax * s.cg) / (s.base * g),
    0.24,
    0.8,
  );
  const traction = s.drive === "4" ? 1 : s.drive === "F" ? front : 1 - front;
  const power = (s.kw * 1000) / Math.max(1, speed);
  const push = clamp(
    drive,
    -Math.min(mu * m * g * traction, power),
    Math.min(mu * m * g * traction, power),
  );
  const coast =
    (s.ev ? 0.73 : 0.13) * (1 - u.gas) * Number(Boolean(ratio && c.on));
  const drag = (0.61 * s.drag * c.v * speed) / m;
  const accel = push / m - g * Math.sin(Math.atan(grade)) - drag;
  const brake = Math.min(
    mu * g,
    u.brake * s.brake + (u.hand ? 5 : 0) + coast + (rough ? 0.8 : 0.115),
  );
  const v = c.v + dt * accel;
  c.v = Math.sign(v) * Math.max(0, Math.abs(v) - dt * brake);
  c.ax = (c.v - (v - dt * accel)) / dt;
  const lf = s.base * 0.44,
    lr = s.base - lf,
    den = Math.max(speed, 2.7);
  const slipF =
      Math.atan((c.side + lf * c.spin) / den) - c.wheel * Math.sign(c.v),
    slipR = Math.atan((c.side - lr * c.spin) / den);
  const lateral = Math.sqrt(
    Math.max(
      0.02,
      (mu * g) ** 2 - clamp(c.ax + g * grade, -mu * g, mu * g) ** 2,
    ),
  );
  const f = -Math.tanh(11 * slipF) * front * lateral,
    b = -Math.tanh(12 * slipR) * (1 - front) * lateral * (u.hand ? 0.3 : 1);
  const mix = clamp((speed - 1) / 3, 0, 1);
  c.spin +=
    (mix * ((lf * f - lr * b) / (0.21 * s.base ** 2) - 0.33 * c.spin) +
      (1 - mix) * ((c.v * Math.tan(c.wheel)) / s.base - c.spin) * 20) *
    dt;
  c.side +=
    (mix * (f + b - c.spin * c.v) + (1 - mix) * (lr * c.spin - c.side) * 20) *
    dt;
  c.roll += ((f + b) * s.cg * 0.012 - c.roll) * dt * 6;
  c.pitch += (-c.ax * 0.005 - c.pitch) * dt * 7;
  c.yaw += c.spin * dt;
  c.x += (Math.cos(c.yaw) * c.v - Math.sin(c.yaw) * c.side) * dt;
  c.z += (Math.sin(c.yaw) * c.v + Math.cos(c.yaw) * c.side) * dt;
  c.dist += Math.hypot(c.v, c.side) * dt;
  c.energy = Math.max(
    0,
    c.energy -
      (Math.max(push * c.v, 0) / (s.ev ? 3.3e6 : 9e6) +
        (c.on && !s.ev ? 0.0002 : 0)) *
        dt,
  );
}
