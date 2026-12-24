import * as T from "three";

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
    m.customProgramCacheKey = () => prior + "-vehicle-light";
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
