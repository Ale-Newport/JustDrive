import * as T from "three";
import { emptyTrafficTrim } from "./traffic-trim.ts";

// Headlamps deliver far more irradiance to a vertical panel immediately
// ahead than to the road at grazing incidence. Compress the incident
// response before adding emissions or environment reflections. A common
// gain across channels preserves the paint hue in LDR and in the mirrors.
export const vehicleResponse = `
{
  vec3 gcIncident=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.001));
  float gcPeak=max(gcIncident.r,max(gcIncident.g,gcIncident.b));
  if(gcPeak>.42){
    float extra=gcPeak-.42;
    reflectedLight.directDiffuse*=(.42+extra/(1.+2.48*extra))/gcPeak;
  }
  vec3 gcGlint=reflectedLight.directSpecular;
  float gcShine=max(gcGlint.r,max(gcGlint.g,gcGlint.b));
  if(gcShine>.087){
    float extra=gcShine-.087;
    reflectedLight.directSpecular*=(.087+extra/(1.+3.45*extra))/gcShine;
  }
}
`;
// The last moving car can leave before its replacement arrives. Three
// releases its programs with it. Keep the two untextured trim variants
// in the scene for compile(), including a start with no nearby traffic.
// A hidden group has no draw calls and shares the scene's disposal path.
export function trafficFinishes() {
  const finishes = new T.Group();
  finishes.visible = false;
  const empty = new T.BufferGeometry();
  // Even with zero vertices both attributes participate in Three's
  // cache key. Without normals a flat-shaded variant would be prepared.
  for (const name of ["position", "normal"])
    empty.setAttribute(name, new T.Float32BufferAttribute([], 3));
  for (const side of [T.FrontSide, T.DoubleSide] as const) {
    const trim = new T.Mesh(empty, new T.MeshStandardMaterial({ side }));
    trim.receiveShadow = true;
    if (side === T.DoubleSide) {
      // The first double-sided panel in a headlight can otherwise link a
      // new depth program. Exercise the real shadow pass once during camera
      // preparation, with zero vertices and a private depth material. The
      // normal shared depth material may still be set up for a one-sided car.
      const depth = new T.MeshDepthMaterial({ side });
      trim.customDepthMaterial = depth;
      trim.castShadow = true;
      trim.frustumCulled = false;
      trim.material.addEventListener("dispose", () => depth.dispose());
    }
    finishes.add(trim);
  }
  finishes.add(emptyTrafficTrim());
  vehicleLight(finishes);
  return finishes;
}

const vehicleSuffix = "-vehicle-light";

// A hidden trim can link at departure but first appear several seconds
// later, in the reflection cube. Three asks for the driver logs and both
// uniform and attribute locations on the first getUniforms(). Do this
// after link completion, while the car is still on the loading screen.
export function prepareVehicleUniforms(
  programs: readonly { cacheKey: string; getUniforms(): unknown }[],
) {
  for (const program of programs)
    if (program.cacheKey.endsWith(vehicleSuffix)) program.getUniforms();
}

const treated = new WeakMap<T.Material, T.Material["onBeforeCompile"]>();
export function vehicleLight(model: T.Object3D) {
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material;
    if (
      !(m instanceof T.MeshStandardMaterial) ||
      treated.get(m) === m.onBeforeCompile
    )
      return;
    const original = m.onBeforeCompile,
      prior = m.customProgramCacheKey();
    m.customProgramCacheKey = () => prior + vehicleSuffix;
    m.onBeforeCompile = (shader, renderer) => {
      original.call(m, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <lights_fragment_end>",
        "#include <lights_fragment_end>\n" + vehicleResponse,
      );
    };
    treated.set(m, m.onBeforeCompile);
  });
}
