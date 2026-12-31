import * as T from "three";
import { type Network } from "../../core/network.ts";
import { offset, bumperAt } from "../../core/parking.ts";
import { type Scan } from "../../core/proximity.ts";
import { type Vehicle, cabinPose, drivingSpec } from "../../core/vehicle.ts";
import { feedMaterial, likeScreen } from "./mirror.ts";

// The scene and the overlay share one projection. Mirroring both gives the
// driver the same left/right convention as the interior mirror.
export class ReverseScreen {
  readonly camera = new T.PerspectiveCamera(82, 512 / 300, 0.04, 320);
  private feed = new T.WebGLRenderTarget(512, 300);
  private canvas = document.createElement("canvas");
  private overlay = new T.CanvasTexture(this.canvas);
  private screen = new T.Group();
  private last = -Infinity;
  constructor(
    parent: T.Group,
    private navigation: T.Mesh,
    private quality: number,
    direct = false,
  ) {
    if (direct) likeScreen(this.feed);
    this.canvas.width = 512;
    this.canvas.height = 300;
    this.overlay.colorSpace = T.SRGBColorSpace;
    this.camera.layers.enable(1);
    this.screen.position.copy(navigation.position);
    const video = new T.Mesh(
      navigation.geometry,
      feedMaterial(this.feed.texture),
    );
    video.scale.x = -1;
    this.screen.add(video);
    const guides = new T.Mesh(
      navigation.geometry,
      new T.MeshBasicMaterial({
        map: this.overlay,
        transparent: true,
        depthWrite: false,
      }),
    );
    guides.position.z = 0.0006;
    guides.renderOrder = 5;
    this.screen.add(guides);
    this.screen.visible = false;
    parent.add(this.screen);
  }
  render(
    gl: T.WebGLRenderer,
    scene: T.Scene,
    net: Network,
    edge: number,
    c: Vehicle,
    t: number,
    scan?: Scan,
  ) {
    this.screen.visible = !!scan;
    this.navigation.visible = !scan;
    if (!scan) {
      this.last = -Infinity;
      return;
    }
    if (t >= this.last && t - this.last < (this.quality === 0 ? 0.1 : 0.04))
      return;
    this.last = t;
    const eye = this.camera,
      spec = drivingSpec(c),
      anchor = cabinPose(c),
      rear = bumperAt(c, 0);
    const altitude = net.roadHeight(anchor, edge);
    const { grade, bank } = net.contactPlane(c, edge, spec);
    const lift = c.bodyRise ?? 0,
      nose = c.bodyPitch ?? 0;
    eye.position.set(
      rear.x - anchor.x,
      net.roadHeight(rear, edge) -
        altitude +
        spec.height * 0.47 +
        lift -
        spec.length * 0.5 * (nose - c.pitch),
      rear.z - anchor.z,
    );
    eye.lookAt(
      eye.position.x - Math.cos(c.yaw),
      eye.position.y - Math.tan(0.56 + Math.atan(grade + nose) - c.pitch),
      eye.position.z - Math.sin(c.yaw),
    );
    eye.rotateZ(-Math.atan(bank + (c.bodyRoll ?? 0)) - c.roll);
    if (net.decks.has(Math.abs(edge)) && net.way(edge)[8] < 0)
      eye.layers.disable(2);
    else eye.layers.enable(2);
    const target = gl.getRenderTarget(),
      auto = gl.shadowMap.autoUpdate;
    try {
      gl.shadowMap.autoUpdate = false;
      gl.setRenderTarget(this.feed);
      gl.render(scene, eye);
    } finally {
      gl.setRenderTarget(target);
      gl.shadowMap.autoUpdate = auto;
    }
    const g = this.canvas.getContext("2d")!;
    g.clearRect(0, 0, 512, 300);
    const marker = (d: number, q: number) => {
      const p = offset(bumperAt(c, d), 0, (q * spec.width) / 2);
      const v = new T.Vector3(
        p.x - anchor.x,
        net.roadHeight(p, edge) - altitude + 0.02,
        p.z - anchor.z,
      ).project(eye);
      g.lineTo((1 - v.x) * 256, (1 - v.y) * 150);
    };
    const stroke = (color: string) => {
      g.lineWidth = 7;
      g.strokeStyle = "#05122299";
      g.stroke();
      g.lineWidth = 4;
      g.strokeStyle = color;
      g.stroke();
    };
    for (const [a, b, color] of [
      [0.28, 0.6, "#ff4936"],
      [0.6, 1.5, "#ffd14f"],
      [1.5, 3, "#5bf6b1"],
    ] as const) {
      for (const side of [-1, 1]) {
        g.beginPath();
        for (let k = 0; k <= 12; k++) marker(a + ((b - a) * k) / 12, side);
        marker(b, side * 0.73);
        stroke(color);
      }
    }
    g.fillStyle = "#08131dd9";
    g.fillRect(0, 0, 512, 41);
    g.font = "bold 21px system-ui";
    g.fillStyle = "#ffda60";
    g.fillText("R", 14, 28);
    g.fillStyle = "#fff";
    g.font = "600 19px system-ui";
    g.fillText("Comprueba el entorno", 50, 27);
    if (Number.isFinite(scan.nearest))
      g.fillText(Math.round(scan.nearest * 100) + " cm", 413, 27);
    scan.distances.forEach((v, j) => {
      g.fillStyle =
        v <= 0.35
          ? "#ff5545"
          : v < 0.9
            ? "#ffd14f"
            : v < Infinity
              ? "#63e8b6"
              : "#607685";
      g.fillRect(286 + 29 * j, 16, 24, 10);
    });
    this.overlay.needsUpdate = true;
  }
  dispose() {
    this.feed.dispose();
  }
}
