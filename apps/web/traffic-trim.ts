import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// The coloured body, windows, occupant, wheels, two front-side plates
// and main brake light retain their individual finishes. Everything below
// shares one double-sided opaque pass and the same shadow silhouette.
export const trimName = "traffic-trim";
const lights = ["", "head", "fog", "brakeGuide", "reverse", "left", "right"];
export function joinTrafficTrim(car: T.Group) {
  const parts: T.BufferGeometry[] = [];
  for (const node of [...car.children]) {
    if (!(node instanceof T.Mesh)) continue;
    const m = node.material;
    if (
      !(m instanceof T.MeshStandardMaterial) ||
      m.side !== T.DoubleSide ||
      m.transparent ||
      m.vertexColors ||
      m.map ||
      m.name === "paint" ||
      m.name === "brake" ||
      !node.castShadow ||
      !node.receiveShadow ||
      m.envMapIntensity !== 1
    )
      continue;
    const channel = lights.indexOf(m.name);
    if (channel < 0 && (m.name !== "reflector" || m.emissive.getHex() !== 0))
      continue;
    // The mould is also used to build the parked fleet. Leave the source
    // attributes and vertex order unchanged, including flat panel normals.
    const src = node.geometry as T.BufferGeometry;
    const part = src.index ? src.toNonIndexed() : new T.BufferGeometry();
    for (const key of ["position", "normal"])
      if (!src.index) part.setAttribute(key, src.getAttribute(key));
    const n = part.attributes.position.count;
    const rgb = new Float32Array(3 * n),
      finish = new Float32Array(2 * n),
      lamp = new Float32Array(4 * n);
    for (let i = 0; i < n; i++) {
      m.color.toArray(rgb, 3 * i);
      finish[2 * i] = m.metalness;
      finish[2 * i + 1] = m.roughness;
      if (channel > 0) {
        m.emissive.toArray(lamp, 4 * i);
        lamp[4 * i + 3] = channel;
      }
    }
    part.setAttribute("color", new T.BufferAttribute(rgb, 3));
    part.setAttribute("trimFinish", new T.BufferAttribute(finish, 2));
    part.setAttribute("trimLamp", new T.BufferAttribute(lamp, 4));
    parts.push(part);
    car.remove(node);
  }
  if (!parts.length) return;
  const m = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  m.name = trimName;
  const shell = new T.Mesh(mergeGeometries(parts), m);
  shell.castShadow = shell.receiveShadow = true;
  // Preserve the material ordering of the leading black trim when Three
  // resolves depth ties with the painted shell in a close view.
  const remaining = car.children.slice();
  car.remove(...remaining);
  car.add(shell, ...remaining);
}

// Materials are cloned per car. Link their own two lamp registers before
// applying the common vehicle response, including all reflection passes.
type Signals = { fixed: T.Vector4; turn: T.Vector3 };
const states = new WeakMap<T.Material, Signals>();
export function trafficTrimShader(m: T.MeshStandardMaterial) {
  const fixed = new T.Vector4(0, 0.08, 0, 0),
    turn = new T.Vector3();
  states.set(m, { fixed, turn });
  m.customProgramCacheKey = () => trimName;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.gcTrafficFixed = { value: fixed };
    shader.uniforms.gcTrafficTurn = { value: turn };
    shader.vertexShader =
      `
      attribute vec2 trimFinish;
      attribute vec4 trimLamp;
      uniform vec4 gcTrafficFixed;
      uniform vec3 gcTrafficTurn;
      flat varying vec2 gcSurface;
      flat varying vec3 gcLamp;
      flat varying vec3 gcTint;
    ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      gcSurface=trimFinish;
      gcTint=color;
      int channel=int(trimLamp.w);
      gcLamp=trimLamp.rgb*(channel<4 ? gcTrafficFixed[channel] : gcTrafficTurn[channel-4]);
    `,
      );
    shader.fragmentShader =
      "flat varying vec2 gcSurface; flat varying vec3 gcLamp; flat varying vec3 gcTint;\n" +
      shader.fragmentShader
        .replace("#include <color_fragment>", "diffuseColor.rgb=gcTint;")
        .replace(
          "#include <metalnessmap_fragment>",
          "float metalnessFactor=gcSurface.x;",
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=gcSurface.y;",
        )
        .replace(
          "#include <emissivemap_fragment>",
          "totalEmissiveRadiance=gcLamp;",
        );
  };
}

export function updateTrim(
  m: T.Material,
  head: number,
  fog: number,
  brakeGuide: number,
  reverse: number,
  left: number,
  right: number,
) {
  const state = states.get(m)!;
  state.fixed.set(0, head, fog, brakeGuide);
  state.turn.set(reverse, left, right);
}

// Preserve the program when all active cars have left the sector.
export function emptyTrafficTrim() {
  const g = new T.BufferGeometry();
  for (const [name, n] of Object.entries({
    position: 3,
    normal: 3,
    color: 3,
    trimFinish: 2,
    trimLamp: 4,
  }))
    g.setAttribute(name, new T.Float32BufferAttribute([], n));
  const m = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  m.name = trimName;
  trafficTrimShader(m);
  const empty = new T.Mesh(g, m);
  empty.frustumCulled = false;
  empty.receiveShadow = true;
  return empty;
}
