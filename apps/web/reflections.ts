import * as T from "three";

// A shared, local environment probe for paint and glazing. Keep the last
// complete cube readable while drawing the next one, one face per frame.
export class StreetReflections {
  private pending: T.WebGLCubeRenderTarget;
  private complete: T.WebGLCubeRenderTarget;
  private eye: T.CubeCamera;
  private face = 0;
  private origin = new T.Vector3();
  private last = -1;
  private street = new T.Uniform<T.CubeTexture | null>(null);
  private strength = new T.Uniform(0);
  constructor(private quality: number) {
    const target = () =>
      new T.WebGLCubeRenderTarget(quality === 2 ? 256 : 128, {
        generateMipmaps: false,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      });
    this.pending = target();
    this.complete = target();
    this.eye = new T.CubeCamera(0.17, 680, this.pending);
    this.eye.coordinateSystem = T.WebGLCoordinateSystem;
    this.eye.updateCoordinateSystem();
    this.eye.layers.enable(2);
  }
  apply(model: T.Group) {
    for (const node of model.children) {
      if (!(node instanceof T.Mesh)) continue;
      const material = node.material;
      const glass = material.name === "glazing";
      if (!glass && material.name !== "paint") continue;
      material.customProgramCacheKey = () =>
        glass ? "local-windows" : "local-paint";
      material.onBeforeCompile = (
        shader: T.WebGLProgramParametersWithUniforms,
      ) => {
        shader.uniforms.streetEnvironment = this.street;
        shader.uniforms.streetIntensity = this.strength;
        shader.fragmentShader =
          "uniform samplerCube streetEnvironment;\nuniform float streetIntensity;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
            vec3 observer=normalize(vViewPosition);
            vec3 ray=inverseTransformDirection(reflect(-observer,normal),viewMatrix);
            vec3 streetSample=textureCube(streetEnvironment,ray).rgb;
            float grazing=pow(1.-clamp(dot(observer,normal),0.,1.),4.);
            ${
              glass
                ? `vec3 tint=vec3(.46,.59,.65);
                float above=smoothstep(-.1,.68,ray.y);
                vec3 reflected=streetSample*tint*(.84-.35*above);
                outgoingLight=mix(outgoingLight*.82,reflected,streetIntensity*(.25+grazing*.59));`
                : "outgoingLight=mix(outgoingLight,streetSample,streetIntensity*(.065+grazing*.35));"
            }
            #include <opaque_fragment>
          `,
          );
      };
    }
  }
  render(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    root: T.Group,
    player: T.Group,
    t: number,
    speed: number,
    tunnel: boolean,
  ) {
    const interval =
      Math.abs(speed) < 0.1 ? 0.085 : this.quality === 2 ? 0.015 : 0.031;
    if (this.strength.value && t >= this.last && t - this.last < interval)
      return;
    this.last = t;
    // The local origin follows the driver. Capture a coherent panorama around
    // the same world point across all six frames, including a change in grade.
    if (this.face === 0) this.origin.copy(root.position);
    this.eye.position.subVectors(root.position, this.origin);
    this.eye.position.y += 1.3;
    if (tunnel) this.eye.layers.disable(2);
    else this.eye.layers.enable(2);
    this.eye.updateMatrixWorld();
    const update = renderer.shadowMap.autoUpdate,
      target = renderer.getRenderTarget(),
      visible = player.visible;
    player.visible = false;
    renderer.shadowMap.autoUpdate = false;
    try {
      renderer.setRenderTarget(this.pending, this.face);
      renderer.render(scene, this.eye.children[this.face] as T.Camera);
      if (++this.face === 6) {
        this.face = 0;
        [this.pending, this.complete] = [this.complete, this.pending];
        this.street.value = this.complete.texture;
        this.strength.value = 1;
      }
    } finally {
      renderer.setRenderTarget(target);
      renderer.shadowMap.autoUpdate = update;
      player.visible = visible;
    }
  }
  dispose() {
    this.complete.dispose();
    this.pending.dispose();
  }
}
