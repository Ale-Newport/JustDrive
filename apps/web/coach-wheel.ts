import * as T from "three";
import { busBody } from "../../core/bus-body.ts";

// Radius and lateral station in metres. The hub is visible from both
// sides of a cloned wheel. Four grooves separate the five tread ribs.
function section() {
  const R = busBody.wheel;
  const shoulder = [
    [0.292, -0.139],
    [0.321, -0.146],
    [0.326, -0.149],
    [0.331, -0.146],
    [0.357, -0.152],
    [0.391, -0.154],
    [0.406, -0.151],
    [0.413, -0.152],
    [0.418, -0.149],
    [0.443, -0.143],
    [R - 0.007, -0.132],
    [R - 0.001, -0.119],
  ];
  const ribs = [[R, -0.107]];
  for (const q of [-0.081, -0.027, 0.027, 0.081])
    ribs.push(
      [R, q - 0.006],
      [R - 0.009, q - 0.003],
      [R - 0.009, q + 0.003],
      [R, q + 0.006],
    );
  ribs.push([R, 0.107]);
  return [...shoulder, ...ribs, ...shoulder.reverse().map(([r, q]) => [r, -q])];
}

export function coachWheel() {
  const g = new T.Group();
  const finish = (color: number, metalness: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const rubber = finish(0x17191b, 0.03, 0.78);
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
  lathe(rubber, section());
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
