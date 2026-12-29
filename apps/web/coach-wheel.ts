import * as T from "three";
import { busBody } from "../../core/bus-body.ts";

import { Casing, wheelSeat } from "./tyre.ts";
import { coachPlane } from "../../core/coach-contact.ts";
import { tyrePath } from "../../core/traffic-ride.ts";
import { clamp, type Network } from "../../core/network.ts";
import { offset } from "../../core/parking.ts";
import type { Coach } from "../../core/transit.ts";

export function coachRim() {
  const g = new T.Group();
  const finish = (color: number, metalness: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const steel = finish(0xc0c7ca, 0.53, 0.32);
  const recess = finish(0x303338, 0.29, 0.45);
  function lathe(m: T.Material, points: number[][]) {
    const geometry = new T.LatheGeometry(
      points.map(([r, q]) => new T.Vector2(r, q)),
      56,
    );
    const mesh = new T.Mesh(geometry, m);
    mesh.rotation.z = -Math.PI / 2;
    g.add(mesh);
  }
  const lip = [
    [0.185, 0.152],
    [0.222, 0.144],
    [0.254, 0.123],
    [0.272, 0.126],
    [0.279, 0.157],
    [0.289, 0.164],
    [0.301, 0.158],
    [0.304, 0.14],
  ];
  lathe(
    steel,
    [
      ...lip
        .slice()
        .reverse()
        .map(([r, q]) => [r, -q]),
      [0.304, 0.0],
      ...lip,
    ].reverse(),
  );
  function barrel(
    m: T.Material,
    r: number,
    depth: number,
    y = 0,
    z = 0,
    n = 28,
  ) {
    const mesh = new T.Mesh(new T.CylinderGeometry(r, r, depth, n), m);
    mesh.rotation.z = Math.PI / 2;
    mesh.position.set(0, y, z);
    g.add(mesh);
  }
  barrel(steel, 0.194, 0.306);
  barrel(recess, 0.134, 0.321);
  barrel(steel, 0.12, 0.359);
  barrel(recess, 0.091, 0.361);
  barrel(steel, 0.085, 0.372);
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5,
      b = a + Math.PI / 10;
    barrel(recess, 0.023, 0.31, 0.161 * Math.cos(a), 0.161 * Math.sin(a), 12);
    barrel(steel, 0.017, 0.35, 0.161 * Math.cos(a), 0.161 * Math.sin(a), 6);
    // Inset shadows of the ventilation holes on the pressed steel face.
    for (const s of [-1, 1]) {
      const aperture = new T.Mesh(new T.CircleGeometry(0.026, 14), recess);
      aperture.position.set(
        s * 0.142,
        0.233 * Math.cos(b),
        0.233 * Math.sin(b),
      );
      aperture.rotation.set(b, (Math.PI / 2) * s, 0, "XYZ");
      aperture.rotateX(-0.5);
      g.add(aperture);
    }
  }
  return g;
}

export class CoachWheel extends T.Group {
  readonly casing = new Casing(busBody, true, 0.292);
  constructor(readonly rim: T.Group) {
    super();
    this.add(this.casing, rim);
  }
}

// Fit the visual axle to the *current* four contact heights. The traffic
// integrator sampled the previous pose, up to 31 cm earlier at 30 Hz.
export function seatCoach(
  model: T.Group,
  wheels: CoachWheel[],
  net: Network,
  a: Coach,
) {
  const road = coachPlane(net, a);
  const heights = wheels.map(
    (w, i) =>
      net.roadHeight(offset(a, -w.position.z, w.position.x), a.edge) +
      (road.patches?.[i].height ?? 0),
  );
  const y = heights.reduce((s, n) => s + n, 0) / 4;
  const grade =
    (heights[0] + heights[1] - heights[2] - heights[3]) / (busBody.base * 2);
  const bank =
    (heights[1] - heights[0] + heights[3] - heights[2]) / (busBody.track * 2);
  model.position.set(a.x, y + 0.017, a.z);
  model.rotation.set(
    Math.atan(grade),
    -a.yaw - Math.PI / 2,
    Math.atan(bank),
    "YXZ",
  );
  const seat = wheelSeat(model);
  const curvature = Math.tan(a.steer) / busBody.base;
  wheels.forEach((w, i) => {
    const angle = a.chassis?.rotation[i] ?? a.travel / busBody.wheel;
    w.casing.roll(angle, a.loadRatios?.[i] ?? 1);
    w.rim.rotation.x = -angle;
    const patch = road.patches?.[i];
    const height = seat(
      w,
      -w.position.z,
      w.position.x,
      road.grade + (patch?.grade ?? 0),
      road.bank + (patch?.bank ?? 0),
      heights[i],
      busBody.wheel - w.casing.depth,
      tyrePath(busBody, i, curvature).steer,
    );
    const rest = busBody.wheel - 0.017;
    w.position.y = rest + clamp(height - rest, -0.14, 0.14);
  });
  return road;
}
