import * as T from "three";
import { box, dispose, studio, vehicleMesh } from "./car.ts";
import { World } from "./world.ts";
import { type Vehicle, cars } from "../../core/vehicle.ts";
import { Network, type Pose, clamp } from "../../core/network.ts";
import { type Settings, $ } from "./state.ts";
export const cameras = [
  "Exterior",
  "Conductor",
  "Capó",
  "Parachoques",
  "Acompañante",
  "Rueda",
  "Trasera",
  "Panorámica",
];
export class View {
  renderer: T.WebGLRenderer;
  scene = new T.Scene();
  world: World;
  cam: T.PerspectiveCamera;
  rear = new T.PerspectiveCamera(42, 3.8, 0.12, 200);
  root = new T.Group();
  model: T.Group;
  actors: T.Group[] = [];
  s: Settings;
  light = new T.DirectionalLight();
  sky: T.Mesh;
  lamp = new T.SpotLight(0xfff1bc, 125, 65, 0.58, 0.58, 1.22);
  cabin = new T.Group();
  wheel = new T.Group();
  mirror = new T.WebGLRenderTarget(456, 120);
  rain?: T.Points;
  lastCell = "";
  mode = 0;
  look = 0;
  tilt = 0;
  time = 0;
  constructor(net: Network, s: Settings) {
    this.s = s;
    const gl = (this.renderer = new T.WebGLRenderer({
      antialias: s.quality > 0,
      powerPreference: "high-performance",
    }));
    $("sim").prepend(gl.domElement);
    gl.domElement.id = "view";
    gl.setPixelRatio(
      Math.min(window.devicePixelRatio, [0.75, 1, 1.55][s.quality]),
    );
    gl.shadowMap.enabled = s.quality > 0;
    gl.shadowMap.type = T.PCFShadowMap;
    const max = s.quality === 2 ? 390 : 200;
    this.cam = new T.PerspectiveCamera(s.fov, 1, 0.04, max * 1.6);
    this.scene.add(this.cam, this.root);
    this.world = new World(net, s.quality, s.weather === 2);
    this.root.add(this.world.root);
    this.scene.environment = studio();
    this.scene.environmentIntensity = 0.58;
    const date = new Date(),
      day = (+date - Date.UTC(date.getUTCFullYear(), 0, 1)) / 86400000;
    const dec = 0.409 * Math.sin((2 * Math.PI * (day - 81)) / 365),
      lat = (28 * Math.PI) / 180,
      hr = ((s.hour - 13) * Math.PI) / 12;
    const sunY =
      Math.sin(lat) * Math.sin(dec) +
      Math.cos(lat) * Math.cos(dec) * Math.cos(hr);
    const dayLight = clamp(sunY * 3 + 0.18, 0.015, 1),
      evening = clamp(1 - Math.abs(sunY) * 4, 0, 1);
    const top = new T.Color(
      [0x318ad2, 0x7291ae, 0x606f86, 0xaab3b8, 0xbca775][s.weather],
    ).multiplyScalar(dayLight);
    const bottom = new T.Color(s.weather === 4 ? 0xf9dcad : 0xd9ecf5)
      .lerp(new T.Color(0xff9053), evening * 0.68)
      .multiplyScalar(dayLight);
    this.scene.fog = new T.Fog(
      bottom,
      s.weather === 3 ? 4 : max * 0.29,
      s.weather === 3 ? 75 : s.weather === 4 ? max * 0.69 : max * 0.89,
    );
    this.sky = new T.Mesh(
      new T.SphereGeometry(max * 1.35, 24, 16),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { top: { value: top }, bottom: { value: bottom } },
        vertexShader:
          "varying vec3 point;void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec3 point;uniform vec3 top,bottom;void main(){float v=normalize(point).y;gl_FragColor=vec4(mix(bottom,top,smoothstep(-.075,.65,v)),1.);\n#include <colorspace_fragment>\n}",
      }),
    );
    this.scene.add(this.sky);
    const sun = this.light;
    sun.position.set(
      -Math.sin(hr) * 47,
      Math.max(8, sunY * 55),
      30 * Math.cos(hr),
    );
    sun.color.setHex(0xffedd3);
    sun.intensity = dayLight * (s.weather === 0 ? 2.45 : 0.85);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(s.quality === 2 ? 2048 : 1024);
    Object.assign(sun.shadow.camera, {
      left: -36,
      right: 36,
      top: 36,
      bottom: -36,
      near: 0.1,
      far: 130,
    });
    sun.shadow.normalBias = 0.034;
    sun.shadow.bias = -0.00036;
    this.scene.add(
      sun,
      sun.target,
      new T.HemisphereLight(0xe4efff, 0x9c8a78, 0.27 + dayLight * 1.9),
      this.lamp,
      this.lamp.target,
    );
    this.model = vehicleMesh(s.car);
    this.root.add(this.model);
    const dark = new T.MeshStandardMaterial({
        color: 0x151d27,
        roughness: 0.72,
      }),
      trim = new T.MeshStandardMaterial({ color: 0x55606c, metalness: 0.6 });
    box(this.cabin, dark, 0.31, -0.34, -0.67, 1.9, 0.37, 0.45, 0.09);
    box(this.cabin, trim, 0.31, -0.223, -0.43, 1.83, 0.023, 0.021);
    box(this.cabin, dark, 0, -0.224, -0.58, 0.49, 0.221, 0.28, 0.085);
    box(this.cabin, dark, 0.42, -0.19, -0.45, 0.31, 0.225, 0.04, 0.019);
    box(
      this.cabin,
      new T.MeshBasicMaterial({ color: 0x283646 }),
      0.42,
      -0.18,
      -0.425,
      0.269,
      0.177,
      0.012,
    );
    for (const x of [-0.49, 1.11])
      box(
        this.cabin,
        dark,
        x,
        0.08,
        -0.64,
        0.077,
        1.08,
        0.085,
        0.025,
      ).rotation.x = 0.47;
    const rim = new T.Mesh(new T.TorusGeometry(0.181, 0.018, 10, 48), dark);
    this.wheel.add(rim);
    box(this.wheel, dark, 0, 0, 0, 0.136, 0.105, 0.065, 0.028);
    box(this.wheel, trim, 0, 0, 0, 0.343, 0.032, 0.024);
    box(this.wheel, trim, 0, -0.1, 0, 0.043, 0.15, 0.025);
    this.wheel.position.set(0, -0.235, -0.388);
    this.wheel.rotation.x = -0.19;
    this.cabin.add(this.wheel);
    const mirror = new T.Mesh(
      new T.PlaneGeometry(0.275, 0.072),
      new T.MeshBasicMaterial({ map: this.mirror.texture, side: T.DoubleSide }),
    );
    mirror.position.set(0.252, 0.167, -0.53);
    mirror.scale.x = -1;
    this.cabin.add(mirror);
    box(this.cabin, dark, 0.252, 0.167, -0.544, 0.289, 0.087, 0.018, 0.008);
    this.cam.add(this.cabin);
    if (s.weather === 2) {
      const pos = new Float32Array(4200);
      for (let i = 0; i < pos.length; i++) pos[i] = Math.random() * 34 - 17;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(pos, 3));
      this.rain = new T.Points(
        g,
        new T.PointsMaterial({
          color: 0xbad8ff,
          transparent: true,
          opacity: 0.58,
          size: 0.04,
        }),
      );
      this.scene.add(this.rain);
    }
    this.resize();
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  render(car: Vehicle, actors: Pose[], t: number, lights: boolean) {
    const { world, cam, root, model, s, mode, renderer } = this;
    const { x, z, yaw } = car,
      H = world.height,
      h = H(x, z),
      dx = Math.cos(yaw),
      dz = Math.sin(yaw);
    const cell = Math.floor(x / 160) + "_" + Math.floor(z / 160);
    if (cell !== this.lastCell) {
      this.lastCell = cell;
      world.update(car).catch((e) => {
        this.lastCell = "";
        console.warn(e);
      });
    }
    root.position.set(-x, -h, -z);
    const incline = (p: Pose) =>
      (H(p.x + Math.cos(p.yaw) * 1.7, p.z + Math.sin(p.yaw) * 1.7) -
        H(p.x - Math.cos(p.yaw) * 1.7, p.z - Math.sin(p.yaw) * 1.7)) /
      3.4;
    const grade = clamp(incline(car), -0.37, 0.37);
    const place = (g: T.Group, p: Pose) => {
      g.position.set(p.x, H(p.x, p.z) + 0.041, p.z);
      g.rotation.set(Math.atan(incline(p)), -p.yaw - Math.PI / 2, 0, "YXZ");
    };
    place(model, car);
    model.rotation.x -= car.pitch;
    model.rotation.z -= car.roll;
    actors.forEach((p, i) => {
      if (!this.actors[i]) {
        const g = vehicleMesh([1, 4, 5, 8, 2, 10, 9, 7][i % 8], true);
        this.actors.push(g);
        root.add(g);
      }
      place(this.actors[i], p);
    });
    this.actors.forEach((g, i) => (g.visible = i < actors.length));
    world.animate(t, car);
    const inside = mode === 1 || mode === 4;
    model.visible = mode === 0 || mode === 7 || mode === 5;
    const lateral =
      mode === 1 ? -0.345 : mode === 4 ? 0.36 : mode === 5 ? 1.12 : 0;
    const offset =
      mode === 0
        ? -6.65
        : mode === 2
          ? 1.36
          : mode === 3
            ? 2.2
            : mode === 5
              ? 1.2
              : mode === 7
                ? -11
                : mode === 6
                  ? -2.4
                  : -0.14;
    const y =
      mode === 0
        ? 3.14
        : inside
          ? cars[s.car].height * 0.834 + s.seat / 100
          : mode === 2
            ? 1.08
            : mode === 7
              ? 11
              : mode === 5
                ? 0.55
                : 0.68;
    const rot = yaw + this.look + (mode === 6 ? Math.PI : 0);
    const heading = model.visible && mode !== 5 ? rot : yaw;
    const cx = offset * Math.cos(heading) - lateral * dz,
      cz = offset * Math.sin(heading) + lateral * dx;
    cam.position.set(
      cx,
      y + Math.max(H(x + cx, z + cz) - h, grade * offset - 0.29),
      cz,
    );
    cam.lookAt(
      cx + Math.cos(rot),
      cam.position.y +
        (mode === 6 ? -grade : grade) +
        this.tilt -
        (mode === 0 ? 0.285 : mode === 7 ? 0.86 : inside ? 0.055 : 0.035),
      cz + Math.sin(rot),
    );
    this.sky.position.copy(cam.position);
    this.lamp.visible = lights;
    this.lamp.position.set(2 * dx, 0.72, 2 * dz);
    this.lamp.target.position.set(dx * 14, grade * 14, dz * 14);
    if (this.rain) {
      this.rain.position.copy(cam.position);
      this.rain.position.y -= (t * 13) % 9;
    }
    this.cabin.visible = false;
    if (inside) {
      this.rear.position.set(-dx * 1.93, 1.18, -dz * 1.93);
      this.rear.lookAt(-dx * 10, 1 - grade * 10, -dz * 10);
      renderer.setRenderTarget(this.mirror);
      renderer.render(this.scene, this.rear);
      renderer.setRenderTarget(null);
      this.cabin.visible = true;
      this.cabin.position.x = mode === 4 ? -0.705 : 0;
      this.wheel.rotation.z = -car.wheel * 13;
    }
    renderer.render(this.scene, cam);
  }
  destroy() {
    this.world.closed = true;
    dispose(this.scene);
    this.scene.environment?.dispose();
    this.mirror.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
