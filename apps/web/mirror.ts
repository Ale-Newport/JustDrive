import * as T from "three";
import {
  aperture,
  mirrors,
  eyeRay,
  type Glass,
  type Position,
} from "../../core/mirrors.ts";

export function mirrorCamera(side: Glass) {
  const { fov, aspect } = aperture(side);
  return new T.PerspectiveCamera(fov, aspect, side ? 0.15 : 0.12, 650);
}

// Without the HDR image the scene is drawn with the colours of the screen. A
// view that keeps them in the same form shares every program with it, instead
// of compiling a second copy of each one.
export function likeScreen(target: T.WebGLRenderTarget) {
  target.texture.colorSpace = T.SRGBColorSpace;
  // The renderer only heeds the colour space of a target with this mark.
  Object.assign(target, { isXRRenderTarget: true });
}
const encoded = (map: T.Texture) => map.colorSpace === T.SRGBColorSpace;
// Video of a view on a screen of the cabin.
export function feedMaterial(map: T.Texture) {
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  if (encoded(map)) {
    material.customProgramCacheKey = () => "feed";
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        "diffuseColor *= sRGBTransferEOTF(texture2D(map, vMapUv));",
      );
    };
  }
  return material;
}

// The glass works with linear light. Apply the tint and the occlusion of the
// rubber lip before the cabin passes through the display transform.
export function glassMaterial(map: T.Texture, outer: boolean) {
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  const focus = { value: 0 };
  material.userData.focus = focus;
  const raw = encoded(map);
  material.customProgramCacheKey = () => (raw ? "glass-encoded" : "glass");
  material.onBeforeCompile = (shader) => {
    shader.uniforms.guideMirror = focus;
    shader.uniforms.convexMirror = { value: outer ? 1 : 0 };
    shader.fragmentShader =
      "uniform float convexMirror, guideMirror;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      vec2 p = vMapUv * 2.0 - 1.0;
      vec2 r = abs(p);
      float rim = max(r.x, r.y);
      vec2 lens = p * (1.0 - convexMirror * 0.046 * smoothstep(0.20,0.65,rim) * (1.0-rim*rim));
      vec4 image = texture2D(map, lens * 0.5 + 0.5);
      vec3 silver = ${raw ? "sRGBTransferEOTF(image)" : "image"}.rgb;
      silver *= mix(vec3(0.94,0.96,0.97),vec3(0.81,0.92,0.96),convexMirror);
      silver *= 1.0 - 0.46*smoothstep(0.87,1.0,rim);
      silver += 0.006 + 0.014*pow(max(p.y,0.0),5.0);
      // Four brackets delimit the same region as the geometric test.
      vec2 dr = abs(r - vec2(0.13,0.19));
      float bracket = max(
        (1.0-smoothstep(0.005,0.015,dr.x))*step(0.104,r.y)*step(r.y,0.19),
        (1.0-smoothstep(0.012,0.027,dr.y))*step(0.077,r.x)*step(r.x,0.13));
      silver = mix(silver,guideMirror>1.5 ? vec3(0.18,1.,0.60) : vec3(1.,0.74,0.12),bracket*step(0.5,guideMirror));
      diffuseColor.rgb *= silver;
      `,
      );
  };
  return material;
}

export function inspectGlass(
  cam: T.PerspectiveCamera,
  reference: T.Quaternion,
  side: Glass,
  s: Position,
  strength = 1,
  shift = 0,
  fore = 0,
) {
  const v = eyeRay(side, s, shift, fore);
  const mix = strength * strength * (3 - 2 * strength);
  const before = cam.quaternion.clone();
  const target = new T.Vector3(v.x, v.y, v.z).applyQuaternion(reference);
  const fov =
    (2 * Math.atan2(side ? 0.186 : 0.239, 2 * target.length()) * 180) / Math.PI;
  cam.fov = T.MathUtils.lerp(
    s.fov,
    T.MathUtils.clamp((fov * 1.72) / Math.min(1.7, cam.aspect), 7, 78),
    mix * mix,
  );
  cam.updateProjectionMatrix();
  cam.lookAt(cam.position.clone().add(target));
  cam.quaternion.slerp(before, 1 - mix);
}

// The three pieces of glass are rigid in cabin space. Transform their
// bounds once, including the angled mounts. Each frame only the cabin
// pose relative to the camera and its projection need to change.
export class MirrorRefresh {
  private clip = new T.Matrix4();
  private frustum = new T.Frustum();
  private scheduled: Glass[] = [];
  private panes: { side: Glass; bounds: T.Box3; next: number }[];

  constructor(private cabin: T.Group) {
    this.panes = mirrors.map((side) => {
      const pane = cabin.getObjectByName("mirror-" + side) as T.Mesh;
      const bounds = new T.Box3().setFromBufferAttribute(
        pane.geometry.getAttribute("position") as T.BufferAttribute,
      );
      for (let part: T.Object3D = pane; part !== cabin; part = part.parent!) {
        part.updateMatrix();
        bounds.applyMatrix4(part.matrix);
      }
      return { side, bounds: bounds.expandByScalar(0.001), next: -1 };
    });
  }

  due(projection: T.Matrix4, t: number, previous: number, period: number) {
    this.cabin.updateMatrix();
    this.clip.multiplyMatrices(projection, this.cabin.matrix);
    this.frustum.setFromProjectionMatrix(this.clip);
    const list = this.scheduled;
    list.length = 0;
    for (const pane of this.panes) {
      // Warm all three targets during camera preparation. Refresh a
      // returning pane immediately, including a glance while paused.
      if (t !== 0 && !this.frustum.intersectsBox(pane.bounds)) pane.next = -1;
      else if (t < previous || previous < 0 || t >= pane.next)
        list.push(pane.side);
    }
    // If two panes just entered together, bring one deadline forward
    // to separate the draws. Never defer a frame beyond its old period.
    for (let i = 0; i < list.length; i++) {
      const pane = this.panes.find((p) => p.side === list[i])!;
      pane.next = t + (period * (i + 1)) / list.length;
    }
    return list;
  }
}
