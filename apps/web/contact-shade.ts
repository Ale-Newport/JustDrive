import * as T from "three";
import { clamp, type Network, type Pose } from "../../core/network.ts";
import type { Vehicle } from "../../core/vehicle.ts";

type Body = {
  length: number;
  width: number;
  base: number;
  track: number;
};

// Chassis poses for traffic are centred between the two axles. YXZ is
// the same order used to orient the car. Correct vertical travel in local
// space before merging a parked car into a single static mesh.
export function axleOffsets(
  net: Network,
  p: Pose,
  edge: number,
  body: Body,
  base: number,
  pitch: number,
  roll: number,
) {
  const cos = Math.cos(p.yaw),
    sin = Math.sin(p.yaw);
  const raised = net.devices.edges.has(Math.abs(edge));
  return [0, 1, 2, 3].map((j) => {
    const u = (j < 2 ? 0.5 : -0.5) * body.base,
      v = (j % 2 ? 0.5 : -0.5) * body.track;
    const pt = { x: p.x + u * cos - v * sin, z: p.z + u * sin + v * cos };
    const road = net.roadHeight(pt, edge) + (raised ? net.liftAt(pt, edge) : 0);
    const plane =
      base + Math.sin(pitch) * u + Math.cos(pitch) * Math.sin(roll) * v;
    return clamp(
      (road - plane) / (Math.cos(pitch) * Math.cos(roll)),
      -0.115,
      0.115,
    );
  });
}

// Near-field occlusion from the floor pan and each contact patch. The road
// mesh sits below the body in the scene graph so all mirrors, probes and
// camera exclusions follow the same visibility rules as the car.
export class ContactShade extends T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> {
  private readonly ground = new T.Matrix4();
  private readonly weights = new T.Vector4(1, 1, 1, 1);
  private readonly sample = { x: 0, z: 0 };
  constructor(
    body: Body,
    private player = false,
  ) {
    const geometry = new T.PlaneGeometry(
      body.width + 1.72,
      body.length + 1.72,
      player ? 10 : 4,
      player ? 20 : body.length > 7 ? 14 : 8,
    );
    geometry.rotateX(-Math.PI / 2);
    (geometry.getAttribute("position") as T.BufferAttribute).setUsage(
      T.DynamicDrawUsage,
    );
    const material = new T.MeshBasicMaterial({
      color: 0x030711,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    super(geometry, material);
    this.matrixAutoUpdate = false;
    this.renderOrder = -2;
    this.name = "Oclusión bajo el vehículo";
    const size = new T.Vector4(
      body.width * 0.5,
      body.length * 0.5,
      body.track * 0.5,
      body.base * 0.5,
    );
    material.customProgramCacheKey = () => "contact-shade";
    material.onBeforeCompile = (shader) => {
      shader.uniforms.contactExtent = { value: size };
      shader.uniforms.contactWeight = { value: this.weights };
      shader.vertexShader =
        "varying vec2 panXZ;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n panXZ=position.xz;",
        );
      shader.fragmentShader =
        "varying vec2 panXZ; uniform vec4 contactExtent,contactWeight;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `
       #include <color_fragment>
       vec2 p=abs(panXZ);
       vec2 d=p-contactExtent.xy+vec2(.21,.32);
       float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-.19;
       float width=min(.14,.5*length(fwidth(panXZ)));
       float skirt=1.-smoothstep(-.4-width,.26+width,edge);
       float broad=1.-smoothstep(-.32-width,.68+width,edge);
       vec2 delta=p-contactExtent.zw;
       vec2 patchSize=vec2(.14,.205)*(contactExtent.x+.14);
       float tyre=length(delta/(patchSize+width));
       float close=1.-smoothstep(.42,1.51,tyre);
       float roll=1.-smoothstep(.18,2.7,tyre);
       vec2 pair=panXZ.y<0.?contactWeight.xy:contactWeight.zw;
       float weight=panXZ.x<0.?pair.x:pair.y;
       float chassis=.42*skirt+.32*broad;
       diffuseColor.a=(1.-(1.-chassis)*(1.-(.56*close+.39*roll)*weight));
     `,
        );
    };
  }
  project(net: Network, p: Pose, edge: number, tyres?: Vehicle["tyres"]) {
    const group = this.parent!;
    group.updateMatrix();
    // Undo body pitch, roll, heave, and the per-model scale, leaving only
    // yaw. Use roadHeight with the actual edge even at multilevel junctions.
    const h = group.position.y;
    this.ground.makeRotationY(-p.yaw - Math.PI / 2).setPosition(p.x, h, p.z);
    this.matrix.copy(group.matrix).invert().multiply(this.ground);
    this.matrixWorldNeedsUpdate = true;
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    const verts = this.geometry.getAttribute("position");
    const lifted = net.devices.edges.has(Math.abs(edge));
    for (let i = 0; i < verts.count; i++) {
      const u = -verts.getZ(i),
        v = verts.getX(i);
      this.sample.x = p.x + c * u - s * v;
      this.sample.z = p.z + s * u + c * v;
      const y =
        net.roadHeight(this.sample, edge) +
        (lifted ? net.liftAt(this.sample, edge) : 0);
      // The dense player mesh can follow the asphalt closely. A high
      // transparent overlay otherwise cuts across the tyre sidewall.
      verts.setY(i, y - h + (this.player ? 0.008 : 0.048));
    }
    verts.needsUpdate = true;
    if (tyres)
      for (let i = 0; i < 4; i++) {
        const t = tyres[i],
          gap = Math.max(0, (t.hub ?? t.roadRise ?? 0) - (t.roadRise ?? 0));
        this.weights.setComponent(i, Math.exp(-gap / 0.042));
      }
  }
}
