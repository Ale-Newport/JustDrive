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
  private period = 0;
  private inTunnel = false;
  private crawling = false;

  // The wet-road camera can use an earlier slot if its next update
  // would otherwise coincide with a face of the environment cube.
  due(t: number) {
    return t - this.last >= this.period;
  }
  // Separate the two 30 Hz views by two physics ticks at 120 Hz.
  // If a grade or a head turn forces an early road update, recover
  // the offset on the following cycle. Never delay a camera.
  roadLead(t: number, dt: number, limited: boolean) {
    if (
      t === this.last ||
      this.quality !== 2 ||
      this.period > 0.04 ||
      dt <= 0 ||
      dt > 0.018
    )
      return 0;
    // While easing the load the cube and wet camera repeat every
    // four and six ticks. An odd offset separates them. At 60 Hz the
    // shorter slot doesn't exist and would add extra draws instead.
    if (limited) return dt <= 0.009 && this.due(t + dt) ? dt : 0;
    const lead = dt <= 0.009 && this.period > 0.02 ? 2 * dt : dt;
    return this.due(t + lead) ? lead : 0;
  }
  private street = new T.Uniform<T.CubeTexture | null>(null);
  private strength = new T.Uniform(0);
  private location = new T.Uniform(new T.Vector3());
  private display = new T.Uniform(0);
  // A façade can sample the last full cube. Disable this path while a face
  // is being captured to avoid reflecting the old reflection in the new one.
  bindShop(shader: T.WebGLProgramParametersWithUniforms) {
    shader.uniforms.streetEnvironment = this.street;
    shader.uniforms.streetLocation = this.location;
    shader.uniforms.streetReady = this.display;
    shader.fragmentShader =
      `#define LOCAL_STORE_GLASS
      uniform samplerCube streetEnvironment;
      uniform vec3 streetLocation;
      uniform float streetReady;
      ` + shader.fragmentShader;
  }
  constructor(
    private quality: number,
    private wet = false,
  ) {
    const target = () =>
      new T.WebGLCubeRenderTarget(quality === 2 ? 256 : 128, {
        // Curved panels compress the street into a few pixels.
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
        magFilter: T.LinearFilter,
      });
    this.pending = target();
    this.complete = target();
    this.eye = new T.CubeCamera(0.17, 680, this.pending);
    this.eye.coordinateSystem = T.WebGLCoordinateSystem;
    this.eye.updateCoordinateSystem();
    for (const face of this.eye.children) face.userData.streetOverview = 20;
    this.eye.layers.enable(2);
  }
  apply(model: T.Group, car = true) {
    for (const node of model.children) {
      if (!(node instanceof T.Mesh)) continue;
      const material = node.material;
      const glass = material.name === "glazing";
      if (!glass && material.name !== "paint") continue;
      material.customProgramCacheKey = () =>
        [glass ? "local-windows" : "local-paint", car, this.wet].join("-");
      material.onBeforeCompile = (
        shader: T.WebGLProgramParametersWithUniforms,
      ) => {
        if (car) coachFinish(shader, glass, this.wet);
        shader.uniforms.streetEnvironment = this.street;
        shader.uniforms.streetIntensity = this.display;
        shader.fragmentShader =
          "uniform samplerCube streetEnvironment;\nuniform float streetIntensity;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
            vec3 observer=normalize(vViewPosition);
            vec3 ray=inverseTransformDirection(reflect(-observer,normal),viewMatrix);
            vec3 streetSample=textureCube(streetEnvironment,ray,.35).rgb;
            float grazing=pow(1.-clamp(dot(observer,normal),0.,1.),4.);
            ${
              glass
                ? `vec3 tint=vec3(.46,.59,.65);
                diffuseColor.a=mix(diffuseColor.a,.92,grazing);
                float above=smoothstep(-.1,.68,ray.y);
                vec3 reflected=streetSample*tint*(.84-.35*above);
                outgoingLight=mix(outgoingLight*.82,reflected,streetIntensity*(.36+grazing*.54));`
                : "outgoingLight=mix(outgoingLight,streetSample,streetIntensity*(.065+grazing*.35));"
            }
            ${car && this.wet ? "outgoingLight += streetSample*beads*.17*streetIntensity;" : ""}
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
    limited = false,
  ) {
    const v = Math.abs(speed);
    // At walking pace the driver moves at most 40 cm during six
    // faces at 30 Hz. Keep full resolution, and a hysteresis band
    // around the change of cadence. Restore fast capture in tunnels.
    this.crawling = v < (this.crawling ? 2 : 1.7);
    this.period =
      v < 0.1
        ? 0.085
        : this.quality === 2 && !limited && (tunnel || !this.crawling)
          ? 0.015
          : 0.031;
    // Invalidate before throttling. Otherwise a seek at constant time
    // could expose the old cubemap, or mix indoor and outdoor faces.
    if (
      t < this.last ||
      tunnel !== this.inTunnel ||
      root.position.distanceToSquared(this.origin) > 50 ** 2
    ) {
      this.face = 0;
      this.strength.value = this.display.value = 0;
    }
    this.inTunnel = tunnel;
    if (this.strength.value && !this.due(t)) return false;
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
    this.display.value = 0;
    player.visible = false;
    renderer.shadowMap.autoUpdate = false;
    try {
      // The smaller levels are only needed once the panorama is complete.
      this.pending.texture.generateMipmaps = this.face === 5;
      renderer.setRenderTarget(this.pending, this.face);
      renderer.render(scene, this.eye.children[this.face] as T.Camera);
      if (++this.face === 6) {
        this.face = 0;
        [this.pending, this.complete] = [this.complete, this.pending];
        this.street.value = this.complete.texture;
        this.location.value.copy(this.origin).negate();
        this.location.value.y += 1.3;
        this.strength.value = 1;
      }
    } finally {
      renderer.setRenderTarget(target);
      renderer.shadowMap.autoUpdate = update;
      this.display.value = this.strength.value;
      player.visible = visible;
    }
    return true;
  }
  dispose() {
    this.complete.dispose();
    this.pending.dispose();
  }
}

// Pattern in unscaled body coordinates. The panel axes follow the moving
// vehicle so reflections can travel across a stationary coat of droplets.
function coachFinish(
  shader: T.WebGLProgramParametersWithUniforms,
  glass: boolean,
  wet: boolean,
) {
  if (glass && !wet) return;
  shader.vertexShader =
    "varying vec3 coachPosition;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ncoachPosition=position;",
    );
  shader.fragmentShader =
    `
    varying vec3 coachPosition;
    // Floating point hashes avoid large trigonometric arguments on mobile.
    vec3 paintNoise(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yxz+33.33);
      return fract((q.xxy+q.yxx)*q.zyx);
    }
    float grain(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(
        mix(paintNoise(i).x,paintNoise(i+vec2(1.,0.)).x,f.x),
        mix(paintNoise(i+vec2(0.,1.)).x,paintNoise(i+1.).x,f.x),f.y
      );
    }
    ` +
    shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `
    #include <roughnessmap_fragment>
    vec3 panel=coachPosition;
    float nearPanel=1.-smoothstep(4.,19.,length(vViewPosition));
    ${
      glass
        ? ""
        : `
      // Soft film around the sills with more spray behind each tyre.
      vec2 skirt=vec2(panel.z+panel.x*.71,panel.y);
      float trail=1.-smoothstep(.0,.47,abs(abs(panel.z-.36)-1.31));
      float wash=grain(skirt*vec2(19.,7.));
      float mask=1.-smoothstep(.18,.68+.13*trail,panel.y+.082*(wash-.5));
      float dust=mask*(.46+.33*trail+.21*wash);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.112,.091),dust*.19);
      roughnessFactor+=dust*.19;
    `
    }
    ${
      wet
        ? `
      // A thin film lowers the roughness. The pearled highlights fade
      // before they are smaller than a pixel, including in the mirrors.
      roughnessFactor=max(.052,roughnessFactor*.69);
      vec2 skin=vec2(panel.x+panel.z*.81,panel.y+panel.z*.59);
      vec2 uv=skin*vec2(76.,58.);
      vec3 seed=paintNoise(floor(uv));
      vec2 d=fract(uv)-.5-(seed.xy-.5)*.49;
      float radius=.061+.164*seed.z;
      float footprint=max(length(dFdx(uv)),length(dFdy(uv)));
      float beads=nearPanel*(1.-smoothstep(.19,.62,footprint))
        *(1.-smoothstep(.1,1.,dot(d,d)/(radius*radius)));
      roughnessFactor=mix(roughnessFactor,.064,beads);
    `
        : ""
    }
  `,
    );
  if (wet)
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      `
      #include <normal_fragment_maps>
      vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
      vec3 a=cross(dy,normal),b=cross(normal,dx);
      float det=dot(dx,a);
      // Surface gradient of a shallow cap in view space.
      vec3 slope=dFdx(beads)*a+dFdy(beads)*b;
      normal=normalize(normal-.0014*sign(det)*slope/max(abs(det),1e-8));
    `,
    );
}
