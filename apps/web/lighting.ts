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
    if(d>65.){
      gl_FragColor=vec4(1.,65.,0.,1.);
      return;
    }
    vec2 stepX=vec2(inverseSize.x,0.),stepY=vec2(0.,inverseSize.y);
    vec3 dx=closer(reconstruct(uv+stepX)-p,p-reconstruct(uv-stepX));
    vec3 dy=closer(reconstruct(uv+stepY)-p,p-reconstruct(uv-stepY));
    vec3 n=normalize(cross(dx,dy));
    float radius=clamp(.19*d,.13,1.45);
    float random=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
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
    gl_FragColor=vec4(visibility,d,0.,1.);
  }`;
const composite =
  depthFunctions +
  `
  uniform sampler2D colorBuffer;
  uniform sampler2D aoBuffer;
  uniform vec2 aoSize;
  void main(){
    vec3 color=texture2D(colorBuffer,uv0).rgb;
    float d=metres(uv0);
    float weight=.035,lum=weight;
    if(d<65.){
      // Bilateral reconstruction keeps the dark side of an edge from bleeding
      // onto the sky or the windscreen. Only mix samples close in eye space.
      vec2 grid=uv0*aoSize-.5;
      for(int y=0;y<2;y++)for(int x=0;x<2;x++){
        vec2 cell=floor(grid)+vec2(float(x),float(y));
        vec2 sampleAO=texture2D(aoBuffer,(cell+.5)/aoSize).rg;
        vec2 offset=cell-grid;
        float w=exp2(-dot(offset,offset)*1.5-abs(sampleAO.y-d)*34./max(.7,d));
        weight+=w;
        lum+=sampleAO.x*w;
      }
    }
    color*=lum/weight;
    // Gentle highlight rolloff retains bright paint and headlamp details.
    vec3 excess=max(color-.58,vec3(0.));
    color= min(color,vec3(.58))+excess/(1.+excess*2.);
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
  constructor(quality: number) {
    this.image = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      samples: quality === 2 ? 4 : 2,
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    });
    this.ao = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      format: T.RGFormat,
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
      defines: { STEPS: quality === 2 ? 16 : 10 },
      depthTest: false,
      depthWrite: false,
      uniforms: { ...shared, halfFov: { value: new T.Vector2() } },
    });
    this.finish = new T.ShaderMaterial({
      vertexShader,
      fragmentShader: composite,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        ...shared,
        colorBuffer: { value: this.image.texture },
        aoBuffer: { value: this.ao.texture },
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
    renderer.setRenderTarget(this.image);
    renderer.render(scene, camera);
    this.quad.material = this.visibility;
    renderer.setRenderTarget(this.ao);
    renderer.render(this.quad, this.camera);
    renderer.setRenderTarget(null);
    this.quad.material = this.finish;
    renderer.render(this.quad, this.camera);
  }
  dispose() {
    this.quad.geometry.dispose();
    this.image.dispose();
    this.ao.dispose();
    this.visibility.dispose();
    this.finish.dispose();
  }
}
