import * as T from "three";
import type { Pose } from "../../core/network.ts";
import type { streetGait, Support } from "./street-gait.ts";

const capacity = 28; // Both feet of the fourteen close pedestrians.
type Foot = ReturnType<typeof streetGait>["left"];

// Contact occlusion belongs to the walking surface. One shared draw
// follows the soles, independent of the direction of the sun or lamps.
export class SoleShade {
  private matrix = new T.Matrix4();
  private weights = new T.InstancedBufferAttribute(
    new Float32Array(capacity),
    1,
  ).setUsage(T.DynamicDrawUsage);
  private warming = false;
  readonly mesh: T.InstancedMesh;
  constructor() {
    const plane = new T.PlaneGeometry();
    plane.setAttribute("weight", this.weights);
    const shader = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      vertexShader: `
        attribute float weight;
        varying float darkness;
        varying vec2 offset;
        void main(){
          darkness=weight;
          offset=2.*position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying float darkness;
        varying vec2 offset;
        void main(){
          float r=dot(offset,offset);
          float occlusion=.34*exp(-5.*r)+.32*exp(-14.*r);
          gl_FragColor=vec4(.003,.004,.008,darkness*occlusion*(1.-smoothstep(.64,1.,r)));
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.InstancedMesh(plane, shader, capacity);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.name = "Contacto del calzado";
    this.mesh.layers.set(1);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -2;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }
  prepare(on: boolean) {
    this.warming = on;
    this.mesh.visible = on || this.mesh.count > 0;
  }
  begin() {
    this.mesh.count = 0;
  }
  add(
    p: Pose,
    origin: number,
    foot: Foot,
    width: number,
    height: number,
    ground: Support,
    fade: number,
  ) {
    const i = this.mesh.count;
    if (i >= capacity || fade <= 0) return;
    const x = -foot.soleZ,
      z = foot.soleX * width;
    const base = ground(x, z);
    const air = Math.max(
      0,
      foot.soleY * height -
        base -
        height *
          Math.hypot(0.023 * Math.cos(foot.pitch), 0.15 * Math.sin(foot.pitch)),
    );
    if (air >= 0.125) return;
    const spread = 1 + 3.1 * air,
      w = 0.38 * width * spread,
      l = 0.57 * spread;
    // Keep the receiver parallel to the local ramp. Do not bridge a
    // kerb or extend a footprint onto a separate pavement level.
    const slope = (a: number, b: number, span: number) =>
      Math.max(-0.18, Math.min(0.18, (a - b) / span));
    const du = slope(ground(x + 0.12, z), ground(x - 0.12, z), 0.24);
    const dq = slope(ground(x, z + 0.075), ground(x, z - 0.075), 0.15);
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw);
    this.matrix.set(
      -s * w,
      c * l,
      0,
      p.x + c * x - s * z,
      dq * w,
      du * l,
      1,
      origin + base + 0.003,
      c * w,
      s * l,
      0,
      p.z + s * x + c * z,
      0,
      0,
      0,
      1,
    );
    this.mesh.setMatrixAt(i, this.matrix);
    this.weights.setX(i, fade * (1 - air / 0.125) ** 2);
    this.mesh.count++;
  }
  end() {
    this.mesh.visible = this.warming || this.mesh.count > 0;
    if (!this.mesh.count) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.weights.needsUpdate = true;
  }
}
