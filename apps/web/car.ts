import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cars, type Vehicle } from "../../core/vehicle.ts";
export function box(
  group: T.Object3D,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  l: number,
  r = 0,
) {
  const m = new T.Mesh(
    r ? new RoundedBoxGeometry(w, h, l, 3, r) : new T.BoxGeometry(w, h, l),
    mat,
  );
  m.position.set(x, y, z);
  group.add(m);
  return m;
}
export function dispose(g: T.Object3D) {
  g.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
      o.geometry.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
      for (const m of [o.material].flat()) {
        if (!(o instanceof T.InstancedMesh)) m.map?.dispose();
        m.dispose();
      }
    }
  });
}
export function studio() {
  const w = 256,
    h = 128,
    data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = y / h,
        f = x / w,
        k = (y * w + x) * 4;
      let value =
        t < 0.44
          ? 0.09
          : t < 0.49
            ? 0.6
            : t < 0.55
              ? 0.05
              : t < 0.62
                ? 0.65
                : t < 0.82
                  ? 1.65
                  : 1;
      if (
        t > 0.53 &&
        t < 0.87 &&
        ((f > 0.1 && f < 0.19) || (f > 0.74 && f < 0.9))
      )
        value = 4;
      if (t > 0.54 && t < 0.87 && f > 0.3 && f < 0.43) value = 0.1;
      if (t > 0.72 && t < 0.757) value = 5;
      data.set([value * 0.94, value, value * 1.1, 1], k);
    }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
export function vehicleMesh(index: number, lite = false) {
  const s = cars[index],
    g = new T.Group();
  const mat = (color: string, metalness = 0.1, roughness = 0.38) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const paint = lite
      ? mat(s.color, 0.48, 0.225)
      : new T.MeshPhysicalMaterial({
          color: s.color,
          metalness: 0.48,
          roughness: 0.245,
          clearcoat: 1,
          clearcoatRoughness: 0.11,
        }),
    glass = mat("#101b28", 0.5, 0.16),
    rubber = mat("#131518", 0, 0.86),
    black = mat("#090d13"),
    rim = mat("#acb2be", 0.77, 0.25),
    white = mat("#d6edff"),
    red = mat("#b5000b");
  red.name = "brake";
  white.name = "head";
  red.emissive.setHex(0x710105);
  const axles: T.Group[] = [];
  white.emissive.setHex(0x9ca5c5);
  const add = (
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    r = 0,
  ) => box(g, m, x, y, z, w, h, l, lite ? 0 : r);
  const wagon = [10, 11, 6].includes(index),
    saloon = [4, 7, 9].includes(index);
  // Swept sections in metres. Local forward is negative Z.
  function shell(profile: number[][], m: T.Material) {
    const arr: number[] = [],
      inds: number[] = [];
    profile.forEach(([z, w, b, t], j) => {
      const f = t - b;
      const line = [
        [0, t],
        [0.65 * w, t - 0.015],
        [0.88 * w, t - 0.045],
        [0.98 * w, t - 0.14 * f],
        [w, t - 0.27 * f],
        [w, b + 0.25 * f],
        [0.94 * w, b + 0.035],
        [0.86 * w, b],
      ];
      const ring = [
        ...line,
        ...line
          .slice()
          .reverse()
          .map(([x, y]) => [-x, y]),
      ];
      for (let i = 0; i < 16; i++) {
        arr.push(ring[i][0], ring[i][1], z);
        const u = 16 * j + i,
          v = 16 * j + ((i + 1) % 16);
        if (j) inds.push(u - 16, u, v, v, v - 16, u - 16);
        if (i > 0 && i < 15 && j === 0) inds.push(0, i, i + 1);
        if (i > 0 && i < 15 && j === profile.length - 1)
          inds.push(j * 16, v, u);
      }
    });
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
    geom.setIndex(inds);
    geom.computeVertexNormals();
    m.side = T.DoubleSide;
    g.add(new T.Mesh(geom, m));
  }
  shell(
    [
      [-2.13, 0.685, 0.24, 0.715],
      [-2.09, 0.806, 0.175, 0.776],
      [-1.95, 0.87, 0.17, 0.81],
      [-1.68, 0.898, 0.16, 0.855],
      [-1.28, 0.92, 0.16, 0.902],
      [-0.95, 0.903, 0.16, 0.918],
      [-0.3, 0.882, 0.16, 0.938],
      [0.58, 0.89, 0.16, 0.963],
      [1.32, 0.924, 0.17, 0.995],
      [1.83, 0.875, 0.185, 1.008],
      [2.05, 0.81, 0.21, 0.97],
      [2.115, 0.72, 0.255, 0.88],
    ],
    paint,
  );
  const end = saloon ? 0.85 : wagon ? 1.58 : 1.28;
  shell(
    [
      [-1.09, 0.83, 0.853, 0.94],
      [-0.48, 0.746, 0.866, 1.375],
      [-0.29, 0.736, 0.875, 1.443],
      [0.18, 0.74, 0.892, 1.47],
      [end - 0.26, 0.73, 0.92, 1.457],
      [end, 0.725, 0.935, 1.406],
      [saloon ? 1.64 : 1.906, 0.804, 0.96, 1.01],
    ],
    glass,
  );
  add(paint, 0, 1.451, (end - 0.39) / 2, 1.366, 0.05, end + 0.24, 0.025);
  add(black, 0, 0.209, -2.066, 1.6, 0.083, 0.167, 0.04);
  add(black, 0, 0.376, -2.113, 1.13, 0.271, 0.095, 0.041);
  add(black, 0, 0.636, -2.114, 1.16, 0.124, 0.058, 0.025);
  add(rim, 0, 0.672, -2.149, 1.08, 0.015, 0.01);
  add(black, 0, 0.242, 2.057, 1.51, 0.169, 0.145, 0.05);
  add(black, 0, 0.77, 2.112, 1.48, 0.118, 0.053, 0.025);
  add(white, 0, 0.479, 2.124, 0.446, 0.113, 0.024, 0.01);
  add(white, 0, 0.437, -2.167, 0.446, 0.109, 0.016, 0.009);
  if (!lite) {
    const canvas = document.createElement("canvas");
    canvas.width = 448;
    canvas.height = 112;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#edece3";
    c.fillRect(0, 0, 448, 112);
    c.fillStyle = "#184b96";
    c.fillRect(0, 0, 46, 112);
    c.font = "bold 38px sans-serif";
    c.fillStyle = "#fff";
    c.fillText("E", 11, 92);
    c.fillStyle = "#171716";
    c.font = "bold 86px monospace";
    c.fillText("JD 0" + String(index + 1).padStart(2, "0"), 61, 88);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    const plate = new T.Mesh(
      new T.PlaneGeometry(0.436, 0.107),
      new T.MeshStandardMaterial({ map: tex }),
    );
    plate.position.set(0, 0.481, 2.142);
    g.add(plate);
    add(black, 0, 0.599, 2.139, 0.34, 0.033, 0.031, 0.009);
    add(black, 0, 0.883, 2.052, 1.36, 0.017, 0.024);
    add(red, 0, 1.402, end + 0.174, 0.48, 0.023, 0.009);
    if (!saloon) {
      add(black, 0, 1.054, 1.8, 0.53, 0.019, 0.027).rotation.x = -0.58;
      add(black, 0.12, 1.018, 1.87, 0.081, 0.044, 0.019, 0.009);
    }
    for (const d of [-1, 1]) {
      const amber = mat("#542313");
      amber.name = d === -1 ? "left" : "right";
      amber.emissive.setHex(0xff8104);
      amber.emissiveIntensity = 0;
      add(
        amber,
        d * 0.705,
        0.79,
        2.163,
        0.169,
        0.034,
        0.015,
        0.006,
      ).rotation.y = d * 0.176;
      add(
        amber,
        d * 0.82,
        0.64,
        -2.108,
        0.088,
        0.035,
        0.026,
        0.008,
      ).rotation.y = -d * 0.31;
      add(red, d * 0.595, 0.826, 2.16, 0.41, 0.026, 0.017, 0.006).rotation.y =
        d * 0.176;
      add(red, d * 0.633, 0.299, 2.124, 0.16, 0.029, 0.017, 0.007);
      add(black, d * 0.601, 0.194, 2.12, 0.238, 0.082, 0.084, 0.025);
      add(rim, d * 0.601, 0.194, 2.16, 0.21, 0.057, 0.024, 0.016);
      add(black, d * 0.601, 0.194, 2.178, 0.18, 0.04, 0.019, 0.01);
    }
    add(black, 0, 0.337, 2.128, 1.35, 0.028, 0.012);
    add(rim, 0, 0.762, 2.153, 0.093, 0.093, 0.021, 0.01).rotation.z =
      Math.PI / 4;
    add(red, 0, 1.39, end + 0.13, 0.53, 0.031, 0.047);
    add(black, 0, 0.441, -2.179, 0.3, 0.042, 0.009);
    add(rim, 0, 0.628, -2.151, 0.084, 0.08, 0.019, 0.008).rotation.z =
      Math.PI / 4;
    for (let k = 0; k < 4; k++)
      add(rim, 0, 0.278 + k * 0.047, -2.163, 1.01, 0.006, 0.003);
    if (!saloon) add(paint, 0, 1.402, end, 1.46, 0.046, 0.33, 0.02);
  }
  if (lite) {
    add(red, 0, 1.39, end + 0.13, 0.53, 0.031, 0.047);
    add(rim, 0, 0.762, 2.153, 0.093, 0.093, 0.021).rotation.z = Math.PI / 4;
    add(black, 0, 0.337, 2.128, 1.35, 0.028, 0.012);
    add(black, 0, 0.599, 2.139, 0.34, 0.033, 0.031);
    for (const d of [-1, 1]) {
      const amber = mat("#542313");
      amber.name = d < 0 ? "left" : "right";
      amber.emissive.setHex(0xff8104);
      amber.emissiveIntensity = 0;
      add(amber, d * 0.705, 0.79, 2.163, 0.169, 0.034, 0.015).rotation.y =
        d * 0.176;
      add(amber, d * 0.82, 0.64, -2.108, 0.088, 0.035, 0.026).rotation.y =
        -d * 0.31;
      add(red, d * 0.633, 0.299, 2.124, 0.16, 0.029, 0.017);
      add(black, d * 0.601, 0.194, 2.12, 0.238, 0.082, 0.084);
      add(rim, d * 0.601, 0.194, 2.16, 0.21, 0.057, 0.024);
    }
    red.emissiveIntensity = white.emissiveIntensity = 0.08;
  }
  for (const d of [-1, 1]) {
    const bar = (
      m: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      a = 0,
      b = 0,
      c = 0,
      r = 0.009,
    ) => {
      const part = add(m, x * d, y, z, w, h, l, r);
      part.rotation.set(a, b * d, c * d);
      return part;
    };
    bar(black, 0.704, 0.638, -2.061, 0.451, 0.15, 0.077, 0, -0.31, 0, 0.034);
    bar(white, 0.7, 0.664, -2.104, 0.391, 0.052, 0.033, 0, -0.31, 0.061);
    bar(black, 0.708, 0.361, -2.09, 0.218, 0.173, 0.069, 0, -0.24, 0, 0.03);
    bar(red, 0.59, 0.795, 2.113, 0.49, 0.105, 0.073, 0, 0.176, 0.024);
    bar(red, 0.836, 0.798, 1.897, 0.067, 0.095, 0.367, 0, -0.276);
    bar(paint, 0.795, 1.161, -0.722, 0.065, 0.75, 0.068, 0.92, 0, 0.135);
    bar(
      paint,
      0.787,
      1.19,
      (end + (saloon ? 1.64 : 1.906)) / 2,
      0.09,
      0.643,
      0.168,
      -0.952,
      0,
      0.157,
    );
    bar(black, 0.748, 1.16, 0.222, 0.067, 0.483, 0.089, 0, 0, 0.058);
    bar(black, 0.929, 0.987, -0.774, 0.266, 0.052, 0.076);
    bar(paint, 1.033, 1.017, -0.764, 0.206, 0.103, 0.188, 0, 0, 0, 0.047);
    bar(black, 0.885, 0.216, 0, 0.057, 0.105, 2.32);
    if (!lite) {
      bar(black, 0.828, 0.943, 0.217, 0.022, 0.021, 2.484, -0.037);
      bar(rim, 0.906, 0.704, -0.012, 0.025, 0.02, 1.903, -0.045);
      for (const z of [0.064, 0.955])
        bar(paint, 0.902, 0.841, z, 0.038, 0.044, 0.177);
      for (const z of [-0.866, 0.229, 0.99])
        bar(black, 0.897, 0.578, z, 0.012, 0.585, 0.008);
      bar(white, 0.729, 0.411, -2.127, 0.116, 0.016, 0.011, 0, 0.295);
      bar(black, 0.51, 0.89, -1.333, 0.008, 0.008, 0.576, -0.116);
    }
    for (const e of [-1, 1]) {
      const wheel = new T.Group();
      wheel.position.set(
        0.84 * d,
        0.325,
        (((e * s.base) / 2) * 4.27) / s.length,
      );
      const pivot = new T.Group();
      pivot.position.copy(wheel.position);
      wheel.position.set(0, 0, 0);
      wheel.rotation.z = Math.PI / 2;
      if (lite) g.add(pivot);
      else {
        pivot.name = "tyre" + ((e > 0 ? 2 : 0) + (d > 0 ? 1 : 0));
        pivot.userData.rest = pivot.position.y;
        axles.push(pivot);
      }
      pivot.add(wheel);
      const disk = (r: number, h: number, m: T.Material, y: number) => {
        const mesh = new T.Mesh(
          new T.CylinderGeometry(r, r, h, lite ? 12 : 40),
          m,
        );
        mesh.position.y = -d * y;
        wheel.add(mesh);
      };
      disk(0.341, 0.236, rubber, 0);
      disk(0.253, 0.243, rim, 0);
      disk(0.219, 0.249, black, 0);
      if (!lite) {
        disk(0.083, 0.253, rim, 0);
        for (let j = 0; j < 7; j++) {
          const spoke = new T.Group();
          spoke.rotation.y = (j * Math.PI * 2) / 7;
          wheel.add(spoke);
          box(spoke, rim, 0.14, -d * 0.13, 0, 0.175, 0.018, 0.036).rotation.y =
            0.22;
        }
        const arc = new T.Mesh(
          new T.TorusGeometry(0.36, 0.023, 6, 36, Math.PI),
          black,
        );
        arc.rotation.y = Math.PI / 2;
        arc.position.set(d * 0.918, 0.31, pivot.position.z);
        g.add(arc);
      }
    }
  }
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  g.updateMatrixWorld();
  g.traverse((o) => {
    if (o instanceof T.Mesh) {
      const parts = groups.get(o.material) || [];
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      if (!o.material.map) geo.deleteAttribute("uv");
      geo.applyMatrix4(o.matrixWorld);
      parts.push(geo);
      groups.set(o.material, parts);
    }
  });
  const car = new T.Group();
  for (const [m, parts] of groups) {
    const mesh = new T.Mesh(mergeGeometries(parts), m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    car.add(mesh);
  }
  if (axles.length) car.add(...axles);
  car.scale.set(s.width / 1.8, s.height / 1.46, s.length / 4.27);
  return car;
}
export function animateCar(
  model: T.Group,
  c: Vehicle | undefined,
  brake: boolean,
  lights: boolean,
  turn: number,
) {
  for (const node of model.children) {
    if (node.name.startsWith("tyre")) {
      const t = c?.tyres?.[Number(node.name[4])];
      if (!t) continue;
      node.rotation.y = -t.steer;
      node.children[0].rotation.order = "ZXY";
      node.children[0].rotation.y = t.angle;
      node.position.y = node.userData.rest + t.compression / model.scale.y;
    } else if (node instanceof T.Mesh) {
      const m = node.material;
      if (m.name === "brake")
        m.emissiveIntensity = brake ? 7 : lights ? 1.32 : 0.28;
      if (m.name === "head") m.emissiveIntensity = lights ? 3 : 0.28;
      if (m.name === "left" || m.name === "right")
        m.emissiveIntensity =
          turn === 2 || turn === (m.name === "left" ? -1 : 1) ? 4 : 0;
    }
  }
}
export function preview(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setSize(740, 320, false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(24, 740 / 320, 0.1, 80);
  scene.environment = studio();
  scene.environmentIntensity = 0.52;
  const sun = new T.DirectionalLight(0xfff6e8, 1.32);
  sun.position.set(3, 6, -3);
  scene.add(sun, new T.HemisphereLight(0xffffff, 0x444455, 1.05));
  let model: T.Group;
  return (index: number) => {
    if (model) {
      scene.remove(model);
      dispose(model);
    }
    model = vehicleMesh(index);
    scene.add(model);
    const s = cars[index];
    camera.position
      .set(5.24, 1.99, -4.66)
      .multiplyScalar((s.length + 1.6) / 5.87);
    camera.lookAt(0, s.height * 0.52, 0);
    renderer.render(scene, camera);
  };
}
