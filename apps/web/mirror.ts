import * as T from "three";
import {
  aperture,
  mirrors,
  eyeRay,
  screenPane,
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

// Beads are fixed to the glass, independent of the reflected camera and
// the driver's gaze. Height in metres sets both spatial frequencies.
// Sparse large beads slide a few millimetres before leaving each cell.
const mirrorBeads = `
  uniform vec4 gcMirrorFilm;
  vec4 glassDrops(vec2 uv, float grid, float runoff, float footprint) {
    vec2 cell=uv*grid;
    vec2 id=floor(cell);
    vec3 seed=fract(vec3(id.xyx)*vec3(.1031,.103,.0973));
    seed+=dot(seed,seed.yzx+33.33);
    vec3 rnd=fract((seed.xxy+seed.yzz)*seed.zyx);
    float t=fract(rnd.x+gcMirrorFilm.y*(.09+.13*rnd.z));
    float wet=gcMirrorFilm.x;
    float slide=smoothstep(.57,.98,t)*runoff;
    vec2 center=.5+.38*(rnd.yz-.5)+vec2(.07*gcMirrorFilm.w,.09-slide);
    vec2 p=fract(cell)-center;
    p.y*=1.-.23*slide;
    float radius=(.09+.14*rnd.z)*sqrt(wet)*smoothstep(0.,.17,t)*(1.-smoothstep(.88,1.,t));
    float pixel=max(.01,grid*footprint);
    float opacity=smoothstep(.15,.83,radius/pixel)*(1.-smoothstep(radius-.45*pixel,radius+.45*pixel,length(p)));
    vec2 n=p/max(.025,radius);
    float glint=pow(max(0.,1.-length(n-vec2(-.34,.4))),4.);
    return vec4(n*opacity,glint*opacity,opacity);
  }
`;

// The glass works with linear light. Apply the tint and the occlusion of the
// rubber lip before the cabin passes through the display transform.
export function glassMaterial(map: T.Texture, outer: boolean, side = 0) {
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  const focus = { value: 0 },
    alert = { value: 0 };
  const rainFilm = new T.Uniform(new T.Vector4(0, 0, 0, 0));
  Object.assign(material.userData, { focus, alert, rainFilm });
  const raw = encoded(map);
  material.customProgramCacheKey = () => (raw ? "glass-encoded" : "glass");
  material.onBeforeCompile = (shader) => {
    shader.uniforms.guideMirror = focus;
    shader.uniforms.gcMirrorFilm = rainFilm;
    shader.uniforms.alertMirror = alert;
    // The picture is reversed: this is the side away from the car.
    shader.uniforms.outerSide = { value: -side };
    shader.uniforms.convexMirror = { value: outer ? 1 : 0 };
    shader.fragmentShader =
      mirrorBeads +
      "uniform float convexMirror, guideMirror, alertMirror, outerSide;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      vec2 p = vMapUv * 2.0 - 1.0;
      vec2 r = abs(p);
      float rim = max(r.x, r.y);
      // Rounded outline of the glass and of the shade of its lip.
      float outline = mix(pow(r.x,26.0)+pow(r.y,5.0),pow(r.x,6.5)+pow(r.y,4.5),convexMirror);
      if (outline > 1.0) discard;
      vec2 lens = p * (1.0 - convexMirror * 0.046 * smoothstep(0.20,0.65,rim) * (1.0-rim*rim));
      vec4 droplet=vec4(0.);
      if(convexMirror>.5 && gcMirrorFilm.x>.001){
        vec2 point=p*vec2(.098,.0595)+vec2(outerSide*1.52,2.38);
        float px=max(length(dFdx(point)),length(dFdy(point)));
        droplet=glassDrops(point,85.,.16,px)+.51*glassDrops(point+.321,176.,.025,px);
        lens+=vec2(.023,.037)*droplet.xy;
      }
      vec4 image = texture2D(map, lens * 0.5 + 0.5);
      vec3 silver = ${raw ? "sRGBTransferEOTF(image)" : "image"}.rgb;
      silver *= 1.-.31*droplet.w;
      silver += vec3(.79,.88,1.)*gcMirrorFilm.z*(.038*droplet.w+.47*droplet.z);
      silver *= mix(vec3(0.94,0.96,0.97),vec3(0.81,0.92,0.96),convexMirror);
      silver *= 1.0 - 0.5*smoothstep(0.62,1.0,outline);
      // The outer part of the glass bends more: a dotted line marks it.
      float bend = (1.0-smoothstep(0.004,0.011,abs(p.x*outerSide-0.66)))*step(0.45,fract(p.y*17.0));
      silver = mix(silver,silver*0.55,convexMirror*bend);
      // Lamp of the blind spot, lit while somebody is in it.
      float lamp = length((p-vec2(outerSide*0.8,0.52))*vec2(1.65,1.0));
      silver = mix(silver,vec3(1.0,0.42,0.03),convexMirror*alertMirror*(1.0-smoothstep(0.075,0.1,lamp)));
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

export const consoleScreen = {
  x: 0.33,
  y: -0.151,
  z: -0.433,
  width: 0.242,
  height: 0.142,
};
export type GlanceTarget = Glass | "navigation";

export function inspectGlass(
  cam: T.PerspectiveCamera,
  reference: T.Quaternion,
  side: GlanceTarget,
  s: Position,
  strength = 1,
  shift = 0,
  fore = 0,
) {
  const screen = consoleScreen;
  const v =
    side === "navigation"
      ? {
          x: screen.x - shift,
          y: screen.y - s.seat * 0.01,
          z: screen.z - s.seatBack * 0.01 + fore,
        }
      : eyeRay(side, s, shift, fore);
  const mix = strength * strength * (3 - 2 * strength);
  const before = cam.quaternion.clone();
  const target = new T.Vector3(v.x, v.y, v.z).applyQuaternion(reference);
  const fov =
    (2 * Math.atan2(side ? 0.186 : 0.239, 2 * target.length()) * 180) / Math.PI;
  // Bound the oblique display by a sphere around its centre. Account
  // for the horizontal aperture on a portrait screen and leave a rim.
  const radius = Math.hypot(screen.width, screen.height) * 0.5;
  const angle = Math.asin(Math.min(1, radius / target.length()));
  const aperture =
    side === "navigation"
      ? (2 *
          Math.atan((1.12 * Math.tan(angle)) / Math.min(1, cam.aspect)) *
          180) /
        Math.PI
      : (fov * 1.72) / Math.min(1.7, cam.aspect);
  cam.fov = T.MathUtils.lerp(
    s.fov,
    T.MathUtils.clamp(aperture, 7, 78),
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
  private rebalanceUntil = -1;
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

  // The panes in "always" are also drawn on the screen.
  due(
    projection: T.Matrix4,
    t: number,
    previous: number,
    period: number,
    always: readonly Glass[] = [],
    lead = 0,
    slowFace = false,
  ) {
    this.cabin.updateMatrix();
    this.clip.multiplyMatrices(projection, this.cabin.matrix);
    this.frustum.setFromProjectionMatrix(this.clip);
    const list = this.scheduled;
    list.length = 0;
    for (const pane of this.panes) {
      // Warm all three targets during camera preparation. Refresh a
      // returning pane immediately, including a glance while paused.
      if (
        t !== 0 &&
        !always.includes(pane.side) &&
        !this.frustum.intersectsBox(pane.bounds)
      )
        pane.next = -1;
      else if (t < previous || previous < 0 || t >= pane.next)
        list.push(pane.side);
    }
    // Use spare time before the next wet-road pass for the earliest
    // pending pane. A hidden mirror has no deadline. Never postpone an
    // overdue pane or reuse a texture after seeking or turning the head.
    // A missed tick can lock a pane to every other cube face. During
    // just the next cycle, allow the idle slot before the wet road to
    // pick up a pane two ticks away. Keep all existing deadlines if
    // this frame already draws another view.
    if (t < previous || previous < 0) this.rebalanceUntil = -1;
    const dt = t - previous;
    if (slowFace && list.length === 1 && dt > 0 && dt <= 0.009)
      this.rebalanceUntil = t + 0.06;
    if (!list.length && lead > 0) {
      if (t < this.rebalanceUntil && dt > 0 && dt <= 0.009)
        lead = Math.max(lead, 2 * dt);
      let earliest = t + lead + 1e-8;
      let candidate: Glass | undefined;
      for (const pane of this.panes)
        if (pane.next > t && pane.next < earliest) {
          earliest = pane.next;
          candidate = pane.side;
        }
      if (candidate !== undefined) list.push(candidate);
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

// The outer mirrors over the picture, for the side that a screen in front of
// the driver cannot show.
export class ScreenMirrors {
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera(0, 1, 1, 0, -1, 1);
  private panes: T.Mesh<T.PlaneGeometry, T.Material>[];
  constructor(
    maps: T.Texture[],
    alerts: Map<Glass, { value: number }>,
    films: Map<Glass, T.Uniform<T.Vector4>>,
  ) {
    this.panes = maps.map((map, i) => {
      const side = i ? 1 : -1,
        glass = glassMaterial(map, true, side);
      glass.depthTest = false;
      glass.toneMapped = false;
      // The inset repeats both the warning lamp and the physical film.
      const compile = glass.onBeforeCompile;
      glass.onBeforeCompile = (shader, gl) => {
        compile.call(glass, shader, gl);
        shader.uniforms.alertMirror = alerts.get(side as Glass)!;
        shader.uniforms.gcMirrorFilm = films.get(side)!;
      };
      const pane = new T.Mesh(new T.PlaneGeometry(1, 1), glass);
      const rim = new T.Mesh(
        rimShape(),
        new T.MeshBasicMaterial({
          color: 0x05080b,
          depthTest: false,
          toneMapped: false,
        }),
      );
      rim.scale.set(-1.035, 1.055, 1);
      rim.renderOrder = -1;
      pane.add(rim);
      this.scene.add(pane);
      return pane;
    });
  }
  render(
    gl: T.WebGLRenderer,
    shown: readonly Glass[],
    panel?: Parameters<typeof screenPane>[2],
  ) {
    const { width, height } = gl.domElement;
    this.camera.right = width / height;
    this.camera.updateProjectionMatrix();
    this.panes.forEach((pane, i) => {
      const side = i ? 1 : -1,
        { x, y, w, h } = screenPane(
          side,
          width / height,
          panel,
          shown.length > 1,
        );
      pane.visible = shown.includes(side);
      pane.scale.set(-w, h, 1);
      pane.position.set(x, 1 - y, 0);
    });
    const clear = gl.autoClear;
    gl.autoClear = false;
    gl.render(this.scene, this.camera);
    gl.autoClear = clear;
  }
  dispose() {
    this.scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  }
}
// The outline of the glass as a flat shape of one unit.
function rimShape() {
  const shape = new T.Shape();
  for (let k = 0; k <= 96; k++) {
    const a = (k * Math.PI) / 48,
      x = Math.cos(a),
      y = Math.sin(a);
    // Scale the direction until it meets the edge.
    let lo = 0,
      hi = 2;
    for (let n = 0; n < 24; n++) {
      const m = (lo + hi) / 2;
      if (Math.abs(m * x) ** 6.5 + Math.abs(m * y) ** 4.5 > 1) hi = m;
      else lo = m;
    }
    if (k) shape.lineTo((lo * x) / 2, (lo * y) / 2);
    else shape.moveTo((lo * x) / 2, (lo * y) / 2);
  }
  return new T.ShapeGeometry(shape);
}
