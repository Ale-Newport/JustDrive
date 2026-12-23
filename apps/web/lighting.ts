import { mist, mistUniforms, projectBeams } from "./mist.ts";
import type { Headlights } from "./headlights.ts";
import { droplets, refraction, type windscreen } from "./weather.ts";
import * as T from "three";

// Ambient obscurance from the current camera depth. A single visibility
// buffer serves the whole car and street, including moving tyres and trees.
// The reflection and mirror cameras retain their own direct rendering path.
const vertexShader = `
  varying vec2 uv0;
  void main(){
    uv0=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`;
const depthFunctions = `
  uniform sampler2D cameraDepth;
  uniform vec2 inverseSize;
  uniform vec2 clipZ;
  varying vec2 uv0;
  float metres(vec2 uv){
    float depth=texture2D(cameraDepth,uv).r;
    return clipZ.x/(1.-depth*(1.-clipZ.x/clipZ.y));
  }
`;
const occlusion =
  depthFunctions +
  `
  ${mist}
  uniform vec2 halfFov;
  vec3 reconstruct(vec2 uv){
    return vec3((2.*uv-1.)*halfFov,-1.)*metres(uv);
  }
  vec3 closer(vec3 a,vec3 b){
    return abs(a.z)<abs(b.z)?a:b;
  }
  void main(){
    vec2 uv=(floor(uv0/inverseSize)+.5)*inverseSize;
    vec3 p=reconstruct(uv);
    float d=-p.z;
    float random=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    float haze=0.,pool=0.;
    #ifdef MIST
      haze=scattered(p,random);pool=streetMist(p);
    #endif
    if(d>65.){
      gl_FragColor=vec4(1.,65.,haze,pool);
      return;
    }
    vec2 stepX=vec2(inverseSize.x,0.),stepY=vec2(0.,inverseSize.y);
    vec3 dx=closer(reconstruct(uv+stepX)-p,p-reconstruct(uv-stepX));
    vec3 dy=closer(reconstruct(uv+stepY)-p,p-reconstruct(uv-stepY));
    vec3 n=normalize(cross(dx,dy));
    float radius=clamp(.19*d,.13,1.45);
    float angle=6.283185*random;
    vec2 v=vec2(cos(angle),sin(angle));
    float sum=0.;
    vec2 scale=min(vec2(.115),radius/(2.*d*halfFov));
    for(int i=0;i<STEPS;i++){
      float r=(float(i)+random+.4)/float(STEPS);
      vec2 s=uv+v*(.07+.93*r*r)*scale;
      v=mat2(-.73737,.67549,-.67549,-.73737)*v;
      vec3 delta=reconstruct(s)-p;
      float d2=dot(delta,delta);
      float atten=max(0.,1.-d2/(radius*radius));
      sum+=max(0.,(dot(n,delta)-.003*radius)*inversesqrt(d2+.00001)-.075)*atten;
    }
    float visibility=max(.43,1.-sum*(2.85/float(STEPS))*(1.-smoothstep(27.,65.,d)));
    gl_FragColor=vec4(visibility,d,haze,pool);
  }`;
// The main camera stores linear half-float radiance before tone mapping.
// Extract emitters at quarter resolution. Apply a separable Gaussian to
// this buffer only so occluded sources never produce billboard halos.
const highlights = `
  uniform sampler2D hdrScene;
  uniform vec2 inverseSize;
  varying vec2 uv0;
  void main(){
    vec3 sum=vec3(0.);
    for(int j=0;j<2;j++)for(int i=0;i<2;i++){
      vec2 uv=uv0+inverseSize*(vec2(float(i),float(j))*2.-1.);
      vec3 rgb=texture2D(hdrScene,uv).rgb;
      float v=max(rgb.r,max(rgb.g,rgb.b));
      // Bound the energy of a bright patch without turning the reflected
      // colour of a nearby car into a white emitter.
      sum+=rgb*(3.25/max(3.25,v))*smoothstep(.67,1.59,v);
    }
    gl_FragColor=vec4(sum*.25,1.);
  }`;
const soften = `
  uniform sampler2D source;
  uniform vec2 axis;
  varying vec2 uv0;
  void main(){
    vec3 rgb=texture2D(source,uv0).rgb*.158;
    for(int i=1;i<=6;i++){
      vec2 off=float(i)*axis;
      float w=.158*exp(-.077*float(i*i));
      rgb+=w*(texture2D(source,uv0+off).rgb+texture2D(source,uv0-off).rgb);
    }
    gl_FragColor=vec4(rgb,1.);
  }`;
const composite =
  depthFunctions +
  `
  uniform sampler2D colorBuffer;
  #ifdef WINDSCREEN
  ${droplets}
  ${refraction}
  #endif
  uniform sampler2D aoBuffer;
  uniform vec3 disc;
  uniform vec2 tangentSize;
  float unobstructed(vec2 uv){
    // A sky pixel has no geometry between the camera and the sun.
    return step(.9999998,texture2D(cameraDepth,uv).r);
  }
  #ifdef GLOW
   uniform sampler2D bloom;uniform bool showBloom;
  #endif
  uniform vec2 aoSize;
  void main(){
    vec3 color=texture2D(colorBuffer,uv0).rgb;
    float d=metres(uv0);
    float weight=.035,lum=weight,haze=0.,pool=0.;
    #ifdef MIST
      d=min(d,65.);
      {
    #else
    if(d<65.){
    #endif
      // Bilateral reconstruction keeps the dark side of an edge from bleeding
      // onto the sky or the windscreen. Only mix samples close in eye space.
      vec2 grid=uv0*aoSize-.5;
      for(int y=0;y<2;y++)for(int x=0;x<2;x++){
        vec2 cell=floor(grid)+vec2(float(x),float(y));
        vec4 sampleAO=texture2D(aoBuffer,(cell+.5)/aoSize);
        vec2 offset=cell-grid;
        float w=exp2(-dot(offset,offset)*1.5-abs(sampleAO.y-d)*34./max(.7,d));
        weight+=w;
        lum+=sampleAO.x*w;
        haze+=sampleAO.z*w;pool+=sampleAO.w*w;
      }
    }
    color*=lum/weight;
    #ifdef MIST
      color+=(vec3(1.,.865,.67)*haze+vec3(1.,.685,.401)*pool)/weight;
    #endif
    #ifdef GLOW
      if(showBloom)color+=texture2D(bloom,uv0).rgb*.32;
    #endif
    if(disc.z>0.){
      // Five points across the projected solar disc. A pillar, roof,
      // ridge or tree can block all or part of the glare.
      vec2 ds=vec2(.0033)/tangentSize;
      float sun=(unobstructed(disc.xy)+unobstructed(disc.xy+vec2(ds.x,0.))+
        unobstructed(disc.xy-vec2(ds.x,0.))+unobstructed(disc.xy+vec2(0.,ds.y))+
        unobstructed(disc.xy-vec2(0.,ds.y)))*.2;
      vec2 delta=(uv0-disc.xy)*tangentSize;
      float r2=dot(delta,delta);
      float veil=.091/(1.+r2*6.4)+.34/(1.+r2*115.);
      color+=vec3(1.,.693,.38)*sun*disc.z*veil;
    }
    #ifdef WINDSCREEN
      color=wetView(color,uv0,d);
    #endif
    // Roll off the brightest component and apply the same gain to all
    // channels. Reserve a little headroom for the final saturation pass.
    float peak=max(color.r,max(color.g,color.b));
    if(peak>.58){
      float over=peak-.58;
      float target=.58+over/(1.+2.59*over);
      color*=target/peak;
    }
    float grey=dot(color,vec3(.2126,.7152,.0722));
    color=max(vec3(0.),mix(vec3(grey),color,1.065));
    vec2 p=uv0-.5;
    color*=1.025-.24*dot(p,p);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`;

export class Lighting {
  private image: T.WebGLRenderTarget;
  private ao: T.WebGLRenderTarget;
  private quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private size = new T.Vector2();
  private visibility: T.ShaderMaterial;
  private finish: T.ShaderMaterial;
  private glass?: ReturnType<typeof windscreen>;
  bindGlass(glass: ReturnType<typeof windscreen>) {
    this.glass = glass;
    glass.visible = false;
    this.finish.defines.WINDSCREEN = 1;
    Object.assign(this.finish.uniforms, glass.material.uniforms, {
      eyeToGlass: { value: new T.Matrix4() },
      glassFov: this.visibility.uniforms.halfFov,
      onGlass: { value: false },
    });
    this.finish.needsUpdate = true;
  }
  // Submit the cabin and one mesh per pavement shader before issuing
  // the first draw. The driver can link them while the environment
  // cube is being filled. Use the actual HDR target and light counts,
  // and leave all link checks and camera passes in place.
  queueMaterials(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    cabin: T.Group,
    ground: T.Object3D,
  ) {
    const target = renderer.getRenderTarget();
    const face = renderer.getActiveCubeFace();
    const mip = renderer.getActiveMipmapLevel();
    const { x: w, y: h } = renderer.getDrawingBufferSize(this.size);
    if (w < 2 || h < 2) return;
    const queued = new Set<string>();
    this.image.setSize(w, h);
    try {
      renderer.setRenderTarget(this.image);
      renderer.compile(cabin, camera, scene);
      ground.traverseVisible((mesh) => {
        if (
          !(mesh instanceof T.Mesh) ||
          !(mesh.material instanceof T.MeshLambertMaterial)
        )
          return;
        if (
          mesh.name !== "street-ground" &&
          !mesh.geometry.hasAttribute("pavingType")
        )
          return;
        const key = mesh.material.customProgramCacheKey();
        if (queued.has(key)) return;
        queued.add(key);
        renderer.compile(mesh, camera, scene);
      });
    } finally {
      renderer.setRenderTarget(target, face, mip);
    }
  }

  get bloom() {
    return !!this.halo && !!this.finish.uniforms.showBloom.value;
  }
  setBloom(active: boolean) {
    this.finish.uniforms.showBloom.value = active;
  }
  private haloReady = false;
  private halo?: {
    a: T.WebGLRenderTarget;
    b: T.WebGLRenderTarget;
    extract: T.ShaderMaterial;
    blur: T.ShaderMaterial;
  };
  static supported(gl: T.WebGLRenderer, quality: number) {
    if (!quality || !gl.extensions.has("EXT_color_buffer_float")) return false;
    const context = gl.getContext() as WebGL2RenderingContext;
    const samples = context.getInternalformatParameter(
      context.RENDERBUFFER,
      context.RGBA16F,
      context.SAMPLES,
    ) as Int32Array | null;
    return samples?.some((n) => n >= (quality === 2 ? 4 : 2)) ?? false;
  }
  constructor(quality: number, night = false, range = 0) {
    this.image = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      samples: quality === 2 ? 4 : 2,
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    });
    this.ao = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      format: range ? T.RGBAFormat : T.RGFormat,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    });
    const shared = {
      cameraDepth: { value: this.image.depthTexture },
      clipZ: { value: new T.Vector2() },
      inverseSize: { value: new T.Vector2() },
    };
    this.visibility = new T.ShaderMaterial({
      vertexShader,
      fragmentShader: occlusion,
      defines: {
        STEPS: quality === 2 ? 16 : 10,
        ...(range
          ? {
              MIST: 1,
              FOG_STEPS: quality === 2 ? 24 : 14,
              ...(quality === 2 ? { BEAM_SHADOWS: 1 } : {}),
            }
          : {}),
      },
      depthTest: false,
      depthWrite: false,
      uniforms: {
        ...shared,
        ...(range ? mistUniforms(range) : {}),
        halfFov: { value: new T.Vector2() },
      },
    });
    if (night) {
      const target = () =>
        new T.WebGLRenderTarget(1, 1, {
          type: T.HalfFloatType,
          depthBuffer: false,
        });
      this.halo = {
        a: target(),
        b: target(),
        extract: new T.ShaderMaterial({
          vertexShader,
          fragmentShader: highlights,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            inverseSize: shared.inverseSize,
            hdrScene: { value: this.image.texture },
          },
        }),
        blur: new T.ShaderMaterial({
          vertexShader,
          fragmentShader: soften,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            source: { value: null },
            axis: { value: new T.Vector2() },
          },
        }),
      };
    }
    this.finish = new T.ShaderMaterial({
      defines: { ...(night ? { GLOW: 1 } : {}), ...(range ? { MIST: 1 } : {}) },
      vertexShader,
      fragmentShader: composite,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        ...shared,
        colorBuffer: { value: this.image.texture },
        bloom: { value: this.halo?.a.texture },
        showBloom: { value: night },
        aoBuffer: { value: this.ao.texture },
        disc: { value: new T.Vector3() },
        tangentSize: { value: new T.Vector2() },
        aoSize: { value: new T.Vector2() },
      },
    });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.visibility);
    this.quad.frustumCulled = false;
  }
  render(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    sun?: T.Vector3,
    glare = 0,
    head?: Headlights,
    street?: T.SpotLight[],
  ) {
    const { x: w, y: h } = renderer.getDrawingBufferSize(this.size);
    if (w < 2 || h < 2) return;
    const u = this.visibility.uniforms;
    this.image.setSize(w, h);
    this.ao.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    u.clipZ.value.set(camera.near, camera.far);
    u.inverseSize.value.set(1 / w, 1 / h);
    u.halfFov.value.set(
      1 / camera.projectionMatrix.elements[0],
      1 / camera.projectionMatrix.elements[5],
    );
    this.finish.uniforms.aoSize.value.set(this.ao.width, this.ao.height);
    const disc = this.finish.uniforms.disc.value as T.Vector3;
    disc.set(0, 0, 0);
    if (sun && glare > 0) {
      camera.updateMatrixWorld();
      this.finish.uniforms.tangentSize.value
        .copy(u.halfFov.value)
        .multiplyScalar(2);
      disc
        .copy(sun)
        .add(camera.position)
        .project(camera)
        .multiplyScalar(0.5)
        .addScalar(0.5);
      const margin = Math.min(disc.x, 1 - disc.x, disc.y, 1 - disc.y);
      disc.z =
        disc.z > 0 && disc.z < 1
          ? glare * T.MathUtils.smoothstep(margin, 0, 0.033)
          : 0;
    }
    renderer.setRenderTarget(this.image);
    renderer.render(scene, camera);
    if (head && u.power) projectBeams(u, camera, head, street);
    this.quad.material = this.visibility;
    renderer.setRenderTarget(this.ao);
    renderer.render(this.quad, this.camera);
    // A running solar clock can reach dusk while the vehicle is moving.
    // Submit the real HDR highlights and both blur passes once during
    // camera preparation. The composite still obeys the current sun angle.
    if (this.halo && (!this.haloReady || this.bloom)) {
      const { a, b, extract, blur } = this.halo;
      a.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
      b.setSize(a.width, a.height);
      this.quad.material = extract;
      renderer.setRenderTarget(a);
      renderer.render(this.quad, this.camera);
      this.quad.material = blur;
      for (const horizontal of [true, false]) {
        blur.uniforms.source.value = horizontal ? a.texture : b.texture;
        blur.uniforms.axis.value.set(
          horizontal ? 1 / a.width : 0,
          horizontal ? 0 : 1 / a.height,
        );
        renderer.setRenderTarget(horizontal ? b : a);
        renderer.render(this.quad, this.camera);
      }
      this.haloReady = true;
    }
    renderer.setRenderTarget(null);
    if (this.glass) {
      const params = this.finish.uniforms;
      params.onGlass.value = !!this.glass.parent?.visible;
      if (params.onGlass.value)
        params.eyeToGlass.value
          .copy(this.glass.matrixWorld)
          .invert()
          .multiply(camera.matrixWorld);
    }
    this.quad.material = this.finish;
    renderer.render(this.quad, this.camera);
  }
  dispose() {
    this.quad.geometry.dispose();
    this.image.dispose();
    this.ao.dispose();
    this.visibility.dispose();
    this.finish.dispose();
    if (this.halo) for (const item of Object.values(this.halo)) item.dispose();
  }
}
