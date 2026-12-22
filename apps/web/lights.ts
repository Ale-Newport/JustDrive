import * as T from "three";
import { box } from "./car.ts";
import type { V } from "./world.ts";

// White LED mask with a tinted lens. The outline stays dark behind the hood
// when switched off. Reuse the canvases across streamed sections.
type Icon = "disc" | "stop" | "walk" | "bloom";
const masks = new Map<Icon, HTMLCanvasElement>();
function mask(icon: Icon) {
  let canvas = masks.get(icon);
  if (!canvas) {
    canvas = document.createElement("canvas");
    masks.set(icon, canvas);
    canvas.width = canvas.height = 128;
    const c = canvas.getContext("2d")!;
    if (icon === "bloom") {
      const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      gradient.addColorStop(0, "#ffffffff");
      gradient.addColorStop(0.32, "#ffffff55");
      gradient.addColorStop(1, "#ffffff00");
      c.fillStyle = gradient;
      c.fillRect(0, 0, 128, 128);
    } else {
      c.fillStyle = "#151515";
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = c.strokeStyle = "#fff";
      c.lineWidth = 12;
      c.lineCap = c.lineJoin = "round";
      if (icon === "disc") c.fillRect(0, 0, 128, 128);
      else {
        const walk = icon === "walk";
        c.beginPath();
        c.arc(walk ? 68 : 64, 23, 11, 0, Math.PI * 2);
        c.fill();
        const line = (...points: number[]) => {
          c.beginPath();
          for (let j = 0; j < points.length; j += 2)
            c.lineTo(points[j], points[j + 1]);
          c.stroke();
        };
        if (walk) {
          line(59, 43, 41, 53, 36, 68);
          line(63, 46, 76, 61, 92, 64);
          line(55, 70, 44, 90, 28, 102);
          line(55, 68, 76, 82, 86, 106);
        } else {
          line(46, 73, 46, 47, 63, 42, 82, 47, 82, 73);
          line(56, 68, 56, 105);
          line(72, 68, 72, 105);
        }
        c.lineWidth = 21;
        line(walk ? 63 : 64, 47, walk ? 55 : 64, 69);
      }
      c.fillStyle = "#0006";
      for (let j = 0; j < 128; j += 6) {
        c.fillRect(j, 0, 1.35, 128);
        c.fillRect(0, j, 128, 1.35);
      }
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}
const shades = [0xff2411, 0xffae0c, 0x04ff6b];
function lamp(
  g: T.Group,
  y: number,
  r: number,
  icon: Icon,
  color: number,
  black: T.Material,
) {
  const lip = new T.Mesh(
    new T.CylinderGeometry(
      r * 1.12,
      r * 1.16,
      r * 1.39,
      24,
      1,
      true,
      -1.69,
      3.38,
    ),
    black,
  );
  lip.rotation.x = -Math.PI * 0.5;
  lip.position.set(0, y, r * 0.58);
  lip.castShadow = true;
  g.add(lip);
  const rim = new T.Mesh(
    new T.TorusGeometry(r * 1.055, r * 0.067, 6, 24),
    black,
  );
  rim.position.set(0, y, 0);
  g.add(rim);
  const lens = new T.Mesh(
    new T.CircleGeometry(r, 28),
    new T.MeshBasicMaterial({ map: mask(icon), toneMapped: false }),
  );
  lens.position.set(0, y, 0.003);
  g.add(lens);
  const glow = new T.Mesh(
    new T.PlaneGeometry(6 * r, 6 * r),
    new T.MeshBasicMaterial({
      map: mask("bloom"),
      transparent: true,
      opacity: 0.43,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: shades[color],
      toneMapped: false,
    }),
  );
  glow.position.set(0, y, 0.014);
  g.add(glow);
  let last: boolean | undefined;
  return (on: boolean) => {
    if (last === on) return;
    last = on;
    lens.material.color.setHex(
      on ? shades[color] : [0x4c201b, 0x44351c, 0x123827][color],
    );
    glow.visible = on;
  };
}
export function signalHead(
  parent: T.Group,
  p: V,
  yaw: number,
  foot: boolean,
  left?: V,
) {
  const group = new T.Group();
  group.position.set(...p);
  group.rotation.y = -yaw - Math.PI / 2;
  parent.add(group);
  const body = new T.MeshStandardMaterial({ color: 0x1e2929, roughness: 0.65 }),
    hood = new T.MeshStandardMaterial({ color: 0x101715, side: T.DoubleSide }),
    green = new T.MeshStandardMaterial({
      color: 0x176457,
      roughness: 0.43,
      metalness: 0.28,
    }),
    amber = new T.MeshStandardMaterial({ color: 0xf4b328 }),
    steel = new T.MeshStandardMaterial({ color: 0x8c9492 });
  type L = ReturnType<typeof lamp>;
  const vehicle: L[] = [],
    walk: L[] = [],
    stop: L[] = [];
  for (const point of left ? [p, left] : [p]) {
    const pole = new T.Group();
    group.add(pole);
    if (point === left)
      pole.position.copy(group.worldToLocal(new T.Vector3(...point)));
    const cylinder = (
      bottom: number,
      top: number,
      r: number,
      R: number,
      mat: T.Material,
    ) => {
      const m = new T.Mesh(new T.CylinderGeometry(R, r, top - bottom, 12), mat);
      m.position.y = (top + bottom) / 2;
      m.castShadow = true;
      pole.add(m);
    };
    cylinder(-0.36, 0.21, 0.156, 0.154, body);
    cylinder(0.21, 0.56, 0.127, 0.097, green);
    cylinder(0.56, point === left ? 2.45 : 3.26, 0.072, 0.054, green);
    cylinder(0.54, 0.58, 0.103, 0.101, steel);
    if (point !== left) {
      const g = new T.Group();
      pole.add(g);
      g.position.z = 0.347;
      box(g, body, 0, 2.95, -0.14, 0.42, 1.095, 0.27, 0.055).castShadow = true;
      box(g, hood, 0, 2.95, -0.038, 0.47, 1.16, 0.038, 0.018);
      for (let j = 0; j < 3; j++)
        vehicle.push(lamp(g, 3.28 - j * 0.33, 0.131, "disc", j, hood));
    }
    if (foot) {
      const g = new T.Group();
      pole.add(g);
      g.rotation.y = point === left ? Math.PI / 2 : -Math.PI / 2;
      g.position.x = point === left ? 0.282 : -0.282;
      box(g, body, 0, 2.115, -0.112, 0.304, 0.58, 0.216, 0.041).castShadow =
        true;
      stop.push(lamp(g, 2.25, 0.106, "stop", 0, hood));
      walk.push(lamp(g, 1.98, 0.106, "walk", 2, hood));
      box(g, amber, 0, 1.13, -0.159, 0.163, 0.264, 0.098, 0.024);
      const pad = new T.Mesh(
        new T.CylinderGeometry(0.051, 0.055, 0.032, 20),
        body,
      );
      pad.rotation.x = Math.PI / 2;
      pad.position.set(0, 1.13, -0.104);
      g.add(pad);
    }
  }
  return {
    group,
    show(
      color: "red" | "amber" | "green",
      pedestrian: "red" | "green" | "flash",
      t: number,
    ) {
      vehicle.forEach((v, j) => v(j === { red: 0, amber: 1, green: 2 }[color]));
      walk.forEach((v) =>
        v(pedestrian === "green" || (pedestrian === "flash" && t % 1 < 0.52)),
      );
      stop.forEach((v) => v(pedestrian === "red"));
    },
  };
}
