import { CoachWheel, coachRim, seatCoach } from "./coach-wheel.ts";
import { CoachGlass } from "./coach-glass.ts";
import { ContactShade } from "./contact-shade.ts";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { busBody, type Coach } from "../../core/transit.ts";
import { lineDisplay } from "../../core/transit.ts";
import { clamp, type Network } from "../../core/network.ts";
import { box } from "./car.ts";
import { Pedestrian } from "./pedestrian.ts";

// A single draw per finish on the rigid shell. Keep steerable wheels,
// sliding doors and their glass in separate local coordinate systems.
function combine(g: T.Group) {
  const buckets = new Map<T.Material, T.BufferGeometry[]>();
  for (const o of [...g.children]) {
    if (!(o instanceof T.Mesh)) continue;
    o.updateMatrix();
    const geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    geometry.applyMatrix4(o.matrix);
    if (!buckets.has(o.material)) buckets.set(o.material, []);
    buckets.get(o.material)!.push(geometry);
    g.remove(o);
  }
  for (const [m, parts] of buckets) {
    const piece = new T.Mesh(mergeGeometries(parts), m);
    piece.castShadow = !m.transparent;
    piece.receiveShadow = true;
    g.add(piece);
  }
}
function fleetPlate(number: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 84;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#edeae2";
  ctx.fillRect(0, 0, 384, 84);
  ctx.fillStyle = "#265293";
  ctx.fillRect(0, 0, 36, 84);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 23px sans-serif";
  ctx.fillText("E", 11, 73);
  ctx.fillStyle = "#181f21";
  ctx.font = "bold 75px monospace";
  ctx.fillText("JD 0" + number, 48, 68);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map });
}
function led(text: string) {
  const buf = document.createElement("canvas");
  buf.width = 704;
  buf.height = 96;
  const ctx = buf.getContext("2d")!;
  ctx.fillStyle = "#0e1516";
  ctx.fillRect(0, 0, 704, 96);
  ctx.font = "bold 80px monospace";
  ctx.fillStyle = "#ffb430";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 352, 54, 660);
  ctx.fillStyle = "#171f1cb3";
  for (let i = 0; i < 704; i += 5) ctx.fillRect(i, 0, 1.5, 96);
  for (let i = 0; i < 96; i += 5) ctx.fillRect(0, i, 704, 1.5);
  const tex = new T.CanvasTexture(buf);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshBasicMaterial({ map: tex, toneMapped: false });
}
const enamel = (color: number, metalness = 0.16, roughness = 0.46) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
export class Guagua {
  model = new T.Group();
  body = new T.Group();
  wheels: CoachWheel[] = [];
  doors: T.Group[] = [];
  boarding = new Pedestrian(2);
  brake = enamel(0x75100a, 0.05, 0.28);
  tail = enamel(0x5c0a08, 0.08, 0.33);
  front = enamel(0xe4f3fc);
  marker = enamel(0xe68c1c);
  blink = [enamel(0xa75810), enamel(0xa75810)];
  readonly screen: CoachGlass;
  private readonly shade = new ContactShade(busBody);
  constructor(direction: number) {
    const { line, destination } = lineDisplay(direction);
    const g = this.body,
      paint = enamel(0xf6b619, 0.35, 0.28),
      trim = enamel(0x171f23),
      silver = enamel(0xb9c3c0, 0.53, 0.35),
      rail = enamel(0xffbf32),
      seat = enamel(0x294e6a),
      ivory = enamel(0xe4e5d7),
      glass = enamel(0x203337, 0.32, 0.15);
    paint.name = "paint";
    glass.name = "glazing";
    glass.transparent = true;
    glass.opacity = 0.63;
    glass.depthWrite = false;
    this.brake.emissive.setHex(0xff2a11);
    this.tail.emissive.setHex(0xf41609);
    this.front.emissive.setHex(0xd3f4ff);
    this.marker.emissive.setHex(0xff9a28);
    for (const light of this.blink) light.emissive.setHex(0xff8500);
    const panel = (
      m: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      r = 0,
    ) => box(g, m, x, y, z, w, h, l, r);
    // The lens and its recessed surround share a material across all
    // clusters. Short bars behind the ribs brighten under braking.
    const stopLamp = (
      x: number,
      y: number,
      w: number,
      h: number,
      n: number,
    ) => {
      panel(trim, x, y, 5.183, w + 0.018, h + 0.016, 0.038, 0.009);
      panel(this.tail, x, y, 5.203, w, h, 0.014, 0.006);
      const step = (w - 0.01) / n;
      for (let j = 0; j < n; j++)
        panel(
          this.brake,
          x + step * (j - (n - 1) / 2),
          y,
          5.211,
          step * 0.83,
          h * 0.76,
          0.005,
        );
    };
    const display = led(line + " " + destination.toUpperCase());
    const code = led(line || destination.toUpperCase());
    const plate = fleetPlate(351 + direction);
    const sign = (
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      angle: number,
    ) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
      m.position.set(x, y, z);
      m.rotation.y = angle;
      g.add(m);
    };
    // Passenger compartment, raised rear engine cover and air conditioning.
    panel(trim, 0, 0.31, 0, 2.24, 0.18, 10.23, 0.074);
    panel(ivory, 0, 2.84, 0, 2.435, 0.275, 10.32, 0.124);
    panel(silver, 0, 3.012, 0.49, 1.79, 0.235, 4.12, 0.11);
    for (let i = 0; i < 22; i++)
      panel(trim, 0, 3.133, 2.15 - i * 0.062, 1.44, 0.012, 0.032);
    panel(trim, 0, 1.1, 4.4, 2.38, 1.62, 1.31);
    panel(trim, 0, 1.04, -4.88, 2.3, 0.33, 0.41, 0.13);
    for (const s of [-1, 1]) {
      const light = this.blink[Number(s > 0)];
      panel(rail, s * 0.58, 2.31, -0.23, 0.041, 0.046, 8.94);
      for (let j = 0; j < 7; j++) {
        const z = -3.37 + j * 1.065;
        if (s === 1 && (j === 3 || j === 4)) continue;
        const h = j < 2 || j >= 5 ? 0.3 : 0;
        panel(seat, s * 0.864, 0.762 + h, z, 0.54, 0.144, 0.51, 0.051);
        panel(
          seat,
          s * 0.864,
          1.022 + h,
          z + 0.22,
          0.54,
          0.62,
          0.125,
          0.061,
        ).rotation.x = 0.099;
        panel(rail, s * 0.578, 1.39, z + 0.318, 0.041, 1.884, 0.042);
        panel(silver, s * 0.818, 1.36 + h, z + 0.32, 0.53, 0.056, 0.055);
      }
      for (const z of [-2.6, 2.6]) {
        // Keep the wheel well behind the inboard sidewall. A solid
        // housing through the axle used to mask the rotating rim.
        panel(trim, s * 0.763, 0.668, z, 0.148, 0.81, 1.32, 0.056);
        panel(trim, s * 0.99, 1.037, z, 0.426, 0.082, 1.27, 0.035);
        for (let i = 0; i < 15; i++) {
          const a = ((i + 0.5) * Math.PI) / 15;
          const u = z + Math.cos(a) * 0.533;
          const edge = panel(
            trim,
            s * 1.19,
            0.47 + 0.535 * Math.sin(a),
            u,
            0.091,
            0.092,
            0.125,
          );
          edge.rotation.x = Math.PI / 2 - a;
        }
      }
      // The side skin stops at the two real openings in the mesh.
      for (const [a, b] of s > 0
        ? [
            [-5.08, -4.8],
            [-3.52, -0.72],
            [0.72, 5.08],
          ]
        : [[-5.08, 5.08]]) {
        const l = b - a,
          z = (a + b) / 2;
        panel(trim, s * 1.178, 2.69, z, 0.115, 0.26, l);
        panel(paint, s * 1.173, 2.838, z, 0.1, 0.132, l);
        panel(glass, s * 1.216, 1.903, z, 0.016, 1.304, l);
        panel(trim, s * 1.18, 1.235, z, 0.116, 0.096, l);
        panel(paint, s * 1.167, 1.108, z, 0.117, 0.204, l);
        for (const [lo, hi] of [
          [-5.08, -3.14],
          [-2.06, 2.06],
          [3.14, 5.08],
        ]) {
          const u = Math.max(lo, a),
            v = Math.min(hi, b);
          if (v - u < 0.015) continue;
          panel(paint, s * 1.167, 0.658, (v + u) / 2, 0.117, 0.779, v - u);
          panel(trim, s * 1.18, 0.295, (v + u) / 2, 0.12, 0.074, v - u);
          panel(silver, s * 1.218, 0.551, (v + u) / 2, 0.021, 0.027, v - u);
        }
        const count = Math.ceil(l / 1.76);
        for (let i = 0; i <= count; i++)
          panel(
            trim,
            s * 1.174,
            1.91,
            a + (l * i) / count,
            0.124,
            1.358,
            0.063,
          );
        panel(trim, s * 1.216, 2.339, z, 0.039, 0.037, l);
      }
      for (const z of [-5.054, 5.054]) {
        panel(trim, s * 1.104, 1.949, z, 0.263, 1.827, 0.242, 0.11);
        panel(paint, s * 1.094, 0.644, z, 0.27, 0.823, 0.239, 0.074);
        panel(
          light,
          s * 1.114,
          0.753,
          z > 0 ? 5.179 : -5.179,
          0.126,
          0.119,
          0.022,
        );
        panel(light, s * 1.239, 0.984, z, 0.024, 0.094, 0.111);
      }
      // Mirror arms and rounded housings.
      panel(trim, s * 1.292, 2.476, -4.94, 0.584, 0.049, 0.051);
      panel(trim, s * 1.553, 2.29, -4.94, 0.046, 0.421, 0.047);
      panel(trim, s * 1.555, 2.016, -4.947, 0.188, 0.406, 0.144, 0.07);
      panel(silver, s * 1.555, 2.016, -4.869, 0.155, 0.331, 0.017);
      // Light clusters and marker lights.
      panel(trim, s * 0.877, 0.611, -5.172, 0.444, 0.317, 0.052, 0.025);
      // Paired recessed reflectors and the separate strip below them.
      for (const x of [0.786, 0.968]) {
        panel(silver, s * x, 0.63, -5.195, 0.167, 0.147, 0.024, 0.012);
        panel(trim, s * x, 0.63, -5.206, 0.154, 0.135, 0.014, 0.006);
        panel(this.front, s * x, 0.63, -5.205, 0.133, 0.113, 0.04, 0.019);
      }
      panel(this.front, s * 0.877, 0.499, -5.201, 0.355, 0.021, 0.019, 0.009);
      panel(trim, s * 0.973, 0.766, 5.176, 0.224, 0.83, 0.04);
      for (const h of [0.46, 0.65, 0.944, 1.082])
        stopLamp(s * 0.973, h, 0.182, 0.094, 6);
      panel(light, s * 0.973, 0.792, 5.2, 0.182, 0.081, 0.026);
      stopLamp(s * 0.999, 2.741, 0.175, 0.064, 6);
      for (const z of [-3.34, -1.69, 1.69, 3.36]) {
        // A rounded lens above its gasket exposes a luminous edge to
        // traffic looking back along the flank in a mirror.
        panel(trim, s * 1.23, 0.412, z, 0.018, 0.079, 0.152, 0.008);
        panel(this.marker, s * 1.245, 0.412, z, 0.029, 0.059, 0.132, 0.012);
      }
    }
    // Driver, steering wheel, swept windscreen and two wiper arms.
    panel(seat, -0.69, 1.338, -4.09, 0.49, 0.59, 0.382, 0.14);
    panel(enamel(0xb8805d), -0.69, 1.789, -4.133, 0.263, 0.342, 0.26, 0.124);
    panel(trim, -0.69, 1.908, -4.109, 0.276, 0.149, 0.271, 0.071);
    const steering = new T.Mesh(new T.TorusGeometry(0.221, 0.021, 7, 24), trim);
    steering.position.set(-0.682, 1.224, -4.491);
    steering.rotation.x = -1.05;
    g.add(steering);
    panel(paint, 0, 0.645, -5.08, 2.308, 0.819, 0.181, 0.074);
    panel(trim, 0, 1.04, -5.113, 2.113, 0.186, 0.139);
    panel(glass, 0, 1.822, -5.092, 2.095, 1.433, 0.034).rotation.x = 0.072;
    panel(trim, 0, 2.691, -5.068, 2.191, 0.451, 0.16, 0.073);
    sign(display, 0, 2.693, -5.157, 1.991, 0.299, Math.PI);
    this.screen = new CoachGlass(trim, combine);
    g.add(this.screen.root);
    panel(trim, 0, 0.65, -5.182, 1.229, 0.15, 0.025);
    panel(silver, 0, 0.661, -5.196, 0.915, 0.025, 0.024);
    // Tailgate, cooling intake, high stop light and route repeater.
    panel(paint, 0, 1.471, 5.078, 2.14, 2.486, 0.166, 0.078);
    panel(trim, 0, 2.217, 5.131, 2.184, 1.12, 0.121, 0.046);
    panel(glass, 0, 2.212, 5.193, 1.965, 0.929, 0.012);
    sign(code, 0, 2.34, 5.208, 1.576, 0.365, 0);
    // The previous central stop sat inside the roof above the rear glass.
    stopLamp(0, 2.818, 0.65, 0.056, 22);
    panel(trim, 0, 1.346, 5.163, 1.698, 0.472, 0.014);
    for (const x of [-0.56, -0.28, 0, 0.28, 0.56])
      panel(silver, x, 1.34, 5.171, 0.011, 0.448, 0.012);
    for (let j = 0; j < 11; j++)
      panel(paint, 0, 1.55 - j * 0.041, 5.181, 1.661, 0.015, 0.025).rotation.x =
        0.32;
    panel(trim, 0, 0.325, 5.127, 2.32, 0.193, 0.115, 0.054);
    panel(trim, 0, 0.87, 5.163, 1.706, 0.031, 0.023);
    for (const s of [-1, 1]) {
      panel(trim, 0, 0.48, s * 5.184, 0.503, 0.133, 0.029, 0.012);
      sign(plate, 0, 0.48, s * 5.201, 0.477, 0.104, s < 0 ? Math.PI : 0);
      // Rubber corner rub strips and engine access hatches.
      panel(trim, s * 0.822, 0.322, -5.17, 0.738, 0.092, 0.057, 0.024);
      for (const z of [-1.955, -0.835, 0.843, 1.951, 3.349, 4.542]) {
        panel(trim, s * 1.229, 0.813, z, 0.012, 0.463, 0.012);
        if (z > 3)
          panel(silver, s * 1.236, 0.923, z + 0.115, 0.019, 0.05, 0.141);
      }
      panel(trim, s * 1.227, 0.8, 4.071, 0.009, 0.279, 0.842);
      for (let j = 0; j < 6; j++)
        panel(
          paint,
          s * 1.235,
          0.69 + j * 0.044,
          4.071,
          0.014,
          0.016,
          0.82,
        ).rotation.z = -s * 0.32;
      panel(silver, s * 1.222, 1.099, 3.94, 0.014, 0.021, 1.512);
      panel(trim, s * 0.687, 0.71, 5.174, 0.021, 0.252, 0.017);
      panel(silver, s * 0.511, 0.898, 5.179, 0.191, 0.042, 0.022);
      panel(trim, s * 0.827, 0.434, 5.176, 0.192, 0.055, 0.021);
      for (const z of [-2.6, 2.6])
        panel(trim, s * 1.091, 0.366, z + 0.577, 0.256, 0.396, 0.051);
    }
    for (const j of [-1, 1])
      panel(silver, j * 0.629, 1.661, 5.175, 0.242, 0.043, 0.033);
    const exhaust = new T.Mesh(
      new T.CylinderGeometry(0.076, 0.063, 0.174, 14),
      trim,
    );
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(-0.79, 0.215, 5.127);
    g.add(exhaust);
    panel(trim, 1.218, 2.283, -2.522, 0.067, 0.331, 1.83);
    sign(display, 1.256, 2.287, -2.522, 1.77, 0.265, Math.PI / 2);
    combine(g);
    for (const center of [-4.16, 0]) {
      const w = center === 0 ? 0.72 : 0.64;
      panel(rail, 1.137, 0.404, center, 0.196, 0.035, w * 2);
      for (const dir of [-1, 1]) {
        const d = new T.Group();
        box(d, trim, 0, 0.247, 0, 0.057, 0.27, w);
        box(d, glass, 0, 1.05, 0, 0.024, 1.984, w);
        for (const z of [-1, 1])
          box(d, trim, 0, 1.052, z * (w / 2 - 0.022), 0.059, 2.123, 0.042);
        for (const y of [0.05, 1.053, 2.083])
          box(d, trim, 0, y, 0, 0.059, 0.069, w);
        combine(d);
        g.add(d);
        this.doors.push(d);
        d.userData = { center, w, dir };
      }
      panel(trim, 1.174, 2.643, center, 0.112, 0.329, w * 2);
    }
    this.model.add(this.shade, g, this.boarding.mesh);
    const template = coachRim();
    combine(template);
    for (let i = 0; i < 4; i++) {
      const w = new CoachWheel(i ? template.clone() : template);
      w.position.set(
        (i % 2 ? 0.5 : -0.5) * busBody.track,
        busBody.wheel,
        (i < 2 ? -0.5 : 0.5) * busBody.base,
      );
      this.wheels.push(w);
      this.model.add(w);
    }
    this.model.name = "Guagua " + line + " · " + destination;
  }
  animate(
    a: Coach,
    net: Network,
    t: number,
    lights: boolean,
    rain = false,
    illumination = 1,
    hdr = true,
  ) {
    this.screen.update(t, a.bus, rain, illumination);
    const road = seatCoach(this.model, this.wheels, net, a);
    this.shade.project(net, a, a.edge);
    this.body.rotation.set(a.pitch, 0, a.roll - 0.051 * a.kneel);
    this.body.position.y = -0.068 * a.kneel;
    for (const d of this.doors) {
      const { w, center, dir } = d.userData;
      d.position.set(
        1.217 + 0.082 * clamp(a.doors * 5, 0, 1),
        0.385,
        center + dir * (w * 0.5 + (w - 0.055) * a.doors),
      );
    }
    this.tail.emissiveIntensity = a.braking ? 0.55 : lights ? 0.13 : 0.005;
    this.brake.emissiveIntensity = a.braking ? 3.35 : lights ? 0.19 : 0.007;
    // Without the floating point pass there is no highlight roll-off.
    this.front.emissiveIntensity = lights ? (hdr ? 2.55 : 0.71) : 0.05;
    this.marker.emissiveIntensity = lights ? 1.8 : 0.04;
    this.blink.forEach(
      (m, i) =>
        (m.emissiveIntensity =
          (i ? 1 : -1) === a.indicator && t % 1 < 0.52 ? 3.9 : 0.03),
    );
    const u = clamp((a.dwell - 1.8) / 2.74, 0, 1);
    this.boarding.mesh.visible =
      (a.platform === 663 || a.platform === 670) && u < 1;
    if (this.boarding.mesh.visible) {
      const q = 2.59 - 2.15 * u,
        along = 2.25 + 1.85 * clamp(u * 2.15, 0, 1);
      const lift = clamp((u - 0.39) * 3.11, 0, 1);
      this.boarding.move(
        {
          x: q,
          z: -along,
          yaw: u < 0.45 ? -2.01 : Math.PI,
          walking: u > 0,
          progress: 0,
        },
        0.123 + lift * 0.164,
        t,
      );
    }
    return road;
  }
}
