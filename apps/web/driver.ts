import * as T from "three";
import { box } from "./car.ts";
import { clamp } from "../../core/network.ts";

// Driver seen from the other seats. The torso follows the adjusted seat,
// while the palms are constrained in the frame of the handwheel.
type Vec = T.Vector3;
const up = new T.Vector3(0, 1, 0);
const pt = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

export function elbowAt(shoulder: Vec, wrist: Vec, side: number) {
  const reach = wrist.clone().sub(shoulder);
  const length = Math.max(0.001, reach.length());
  reach.divideScalar(length);
  const pole = pt(side * 0.54, -1, 0.29);
  pole.addScaledVector(reach, -pole.dot(reach)).normalize();
  const arm = 0.304,
    fore = 0.319;
  const along = clamp(
    (arm ** 2 - fore ** 2 + length ** 2) / (2 * length),
    0,
    length,
  );
  return shoulder
    .clone()
    .addScaledVector(reach, along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, arm * arm - along * along)));
}
export function seatedDriver(parent: T.Group, wheel: T.Group, radius: number) {
  const figure = new T.Group(),
    body = new T.Group(),
    strap = new T.Group();
  parent.add(figure);
  figure.add(body);
  body.add(strap);
  figure.name = "pupil";
  figure.visible = false;
  const paint = (color: number) =>
    new T.MeshStandardMaterial({ color, roughness: 0.8 });
  const skin = paint(0xa9795d),
    jacket = paint(0x384353),
    trim = paint(0x1e2733),
    hair = paint(0x291e1a),
    belt = paint(0x12141a);
  function sphere(
    g: T.Group,
    m: T.Material,
    pos: Vec,
    x: number,
    y: number,
    z: number,
  ) {
    const part = new T.Mesh(new T.SphereGeometry(1, 18, 14), m);
    part.scale.set(x, y, z);
    part.position.copy(pos);
    g.add(part);
    return part;
  }
  function link(m: T.Material, a: number, b: number) {
    const mesh = new T.Mesh(new T.CylinderGeometry(b, a, 1, 14), m);
    figure.add(mesh);
    return (p: Vec, q: Vec) => {
      const dir = q.clone().sub(p);
      mesh.position.lerpVectors(p, q, 0.5);
      mesh.scale.y = dir.length() + 0.017;
      mesh.quaternion.setFromUnitVectors(up, dir.normalize());
    };
  }
  sphere(body, jacket, pt(0, -0.303, 0.075), 0.213, 0.234, 0.14).rotation.x =
    0.19;
  sphere(body, trim, pt(0, -0.137, 0.095), 0.102, 0.045, 0.099);
  sphere(body, skin, pt(0, -0.104, 0.078), 0.066, 0.099, 0.063);
  sphere(body, skin, pt(0, -0.005, 0.047), 0.089, 0.124, 0.103).rotation.x =
    -0.11;
  sphere(body, skin, pt(0, -0.017, -0.052), 0.016, 0.025, 0.02);
  sphere(body, hair, pt(0, 0.044, 0.074), 0.095, 0.092, 0.098).rotation.x =
    -0.24;
  sphere(body, hair, pt(0, -0.006, 0.113), 0.081, 0.075, 0.061);
  const web = [
    pt(-0.294, 0.047, 0.212),
    pt(-0.151, -0.102, 0.045),
    pt(-0.089, -0.163, -0.052),
    pt(0.117, -0.362, -0.064),
    pt(0.241, -0.381, 0.063),
    pt(0.1, -0.369, -0.088),
    pt(-0.147, -0.38, -0.068),
    pt(-0.252, -0.434, 0.066),
  ];
  for (let i = 1; i < web.length; i++) {
    const a = web[i - 1],
      b = web[i];
    const part = box(
      strap,
      belt,
      0,
      0,
      0,
      0.043,
      a.distanceTo(b) + 0.01,
      0.006,
      0.002,
    );
    part.position.lerpVectors(a, b, 0.5);
    part.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
  }
  box(body, trim, 0.239, -0.414, 0.066, 0.029, 0.074, 0.054, 0.006);
  box(body, paint(0x990c05), 0.239, -0.375, 0.066, 0.022, 0.009, 0.038, 0.003);
  const arms = [-1, 1].map((d) => {
    sphere(body, skin, pt(d * 0.088, -0.013, 0.064), 0.015, 0.026, 0.016);
    const upper = link(jacket, 0.068, 0.054),
      lower = link(jacket, 0.052, 0.034);
    const elbow = sphere(figure, jacket, pt(0, 0, 0), 0.054, 0.054, 0.054);
    const cuff = link(trim, 0.038, 0.037);
    const palm = sphere(figure, skin, pt(0, 0, 0), 0.037, 0.048, 0.035);
    palm.name = d < 0 ? "left-hand" : "right-hand";
    const thumb = sphere(figure, skin, pt(0, 0, 0), 0.014, 0.028, 0.017);
    return () => {
      const start = pt(d * 0.156, -0.177, 0.066).add(body.position);
      // A bounded hand-over-hand approximation keeps left and right
      // grips on their own side once the wheel turns past a quarter turn.
      const a = d * 0.24 + 0.81 * Math.sin(wheel.rotation.z);
      const hand = pt(d * radius * Math.cos(a), d * radius * Math.sin(a), 0.011)
        .applyAxisAngle(pt(1, 0, 0), wheel.rotation.x)
        .add(wheel.position);
      const bend = elbowAt(start, hand, d);
      elbow.position.copy(bend);
      upper(start, bend);
      lower(bend, hand);
      cuff(bend.clone().lerp(hand, 0.78), bend.clone().lerp(hand, 0.89));
      palm.position.copy(hand);
      palm.rotation.z = a;
      thumb.position
        .copy(hand)
        .add(pt(-d * 0.031, 0.016, 0.006).applyAxisAngle(pt(0, 0, 1), a));
    };
  });
  return (visible: boolean, seat: Vec, fastened: boolean) => {
    figure.visible = visible;
    if (!visible) return;
    body.position.copy(seat);
    strap.visible = fastened;
    for (const arm of arms) arm();
  };
}
