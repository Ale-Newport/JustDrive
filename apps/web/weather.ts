import * as T from "three";
import { rng } from "../../core/network.ts";

// Local windscreen coordinates in metres, relative to the pivot of the blade.
export function windscreen() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      time: { value: 0 },
      lastPass: { value: -10 },
      speed: { value: 0 },
      light: { value: 1 },
    },
    vertexShader: `
    varying vec2 pos;
    void main(){
      pos=position.xy+vec2(.62,.285);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 pos;
    uniform float time,lastPass,speed,light;
    float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float age(vec2 p){
      float a=atan(p.y,p.x);
      float r=length(p);
      if(a<=0.||a>=1.56||r>.625||r<.06||lastPass<0.)return 5.;
      float first=acos(clamp(1.-a/.78,-1.,1.));
      vec2 elapsed=mod(vec2(5.*lastPass)-vec2(first,6.283185-first),6.283185);
      return time-lastPass+min(elapsed.x,elapsed.y)/5.;
    }
    vec2 droplets(vec2 p,float scale,float t){
      vec2 uv=p*scale;
      vec2 cell=floor(uv);
      float id=hash(cell);
      float delay=hash(cell+7.61);
      float life=fract(t*.57+delay);
      vec2 offset=vec2(id,hash(cell-2.85))*.62+.19;
      offset.y-=smoothstep(.72,1.,life)*.175;
      vec2 q=fract(uv)-offset;
      q.y*=.95-.28*life;
      float radius=(.035+.113*id)*smoothstep(.0,.11,life)*(1.-smoothstep(.83,1.,life));
      float dist=length(q);
      float edge=clamp(.65*fwidth(dist),.009,.12);
      float alpha=(1.-smoothstep(radius-edge,radius+edge,dist))*step(.02,radius);
      float spec=1.-smoothstep(.0,.065,length(q+vec2(.035,-.026)));
      return vec2(.09+spec*.88+smoothstep(radius*.55,radius+.0001,dist)*.4,alpha);
    }
    void main(){
      float t=time*(1.+speed*.008);
      vec2 drops=droplets(pos,26.,t)+droplets(pos+4.4,53.,t*1.1)*vec2(.66,.65);
      float mask=smoothstep(.03,1.3,age(pos));
      gl_FragColor=vec4(vec3(.81,.89,1.)*min(1.0,drops.x)*light,clamp(drops.y*.49*mask,0.,.78));
      #include <colorspace_fragment>
    }`,
  });
  const glass = new T.Mesh(new T.PlaneGeometry(1.65, 0.57), material);
  glass.position.set(0.31, 0.05, -0.817);
  glass.renderOrder = 3;
  return glass;
}

export function rainfall() {
  const pos: number[] = [],
    random = rng(7742);
  for (let i = 0; i < 3200; i++) {
    const x = random() * 36 - 18,
      z = random() * 36 - 18,
      y = random() * 26 - 13;
    if (Math.hypot(x, z) < 1.9) continue;
    pos.push(x, y, z, x, y, z);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      speed: { value: new T.Vector2() },
      light: { value: 1 },
    },
    vertexShader: `uniform float time;uniform vec2 speed; varying float opacity;
    void main(){
      vec3 p=position;
      float y=position.y;
      float cell=floor((y+13.-time*12.8)/26.);
      p.y=y-time*12.8-cell*26.;
      if((gl_VertexID%2)==1)p+=vec3(.017,.147,.019);
      p.xz+=p.y*speed/12.8;
      opacity=.22*(1.-smoothstep(5.,17.,length(p)))*smoothstep(1.5,2.4,length(p.xz));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `varying float opacity;uniform float light;
    void main(){
      gl_FragColor=vec4(vec3(.78,.89,1.)*light,opacity);
      #include <colorspace_fragment>
    }`,
  });
  return new T.LineSegments(geo, mat);
}

// A small, linear-colour render of the real scene reflected about the current
// road tangent. Road surfaces are on layer 1 so they never read their own target.
export class WetReflection {
  readonly target: T.WebGLRenderTarget;
  readonly matrix = new T.Matrix4();
  private view = new T.PerspectiveCamera();
  private normal = new T.Vector3();
  private forward = new T.Vector3();
  private updated = -1;
  constructor(private quality: number) {
    this.target = new T.WebGLRenderTarget(
      quality === 2 ? 768 : 416,
      quality === 2 ? 432 : 234,
    );
  }
  render(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    root: T.Group,
    camera: T.PerspectiveCamera,
    t: number,
    dx: number,
    dz: number,
    grade: number,
    level?: number,
  ) {
    if (
      t >= this.updated &&
      t - this.updated < (this.quality === 2 ? 0.032 : 0.065)
    )
      return;
    this.updated = t;
    const axis = this.normal.set(-dx * grade, 1, -dz * grade).normalize();
    const view = this.view;
    view.position.copy(camera.position).reflect(axis);
    view.position.y += 2 * (level ?? 0);
    view.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(axis);
    view.lookAt(
      camera.getWorldDirection(this.forward).reflect(axis).add(view.position),
    );
    view.fov = camera.fov;
    view.aspect = camera.aspect;
    view.near = 0.15;
    view.far = camera.far;
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    if (level !== undefined) clipBasin(view, level);
    root.updateMatrix();
    this.matrix
      .multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
      .multiply(root.matrix);
    const old = renderer.getRenderTarget(),
      update = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    try {
      renderer.setRenderTarget(this.target);
      renderer.render(scene, view);
    } finally {
      renderer.setRenderTarget(old);
      renderer.shadowMap.autoUpdate = update;
    }
  }
}

export const wetRoad = `
  if(gcPaving.x<3.5 && distance(vColor.rgb,vec3(.034,.044,.051))<.009){
    vec4 reflectedCoord=gcProjection*vec4(gcPosition,1.);
    vec2 uv=reflectedCoord.xy/max(.01,reflectedCoord.w)*.5+.5;
    float margin=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    float strength=smoothstep(.00,.09,margin)*(1.-smoothstep(20.,50.,length(vViewPosition)));
    float puddle=smoothstep(.28,.77,gcNoise(gcPosition.xz*.52)*.7+gcNoise(gcPosition.xz*1.9)*.3);
    vec2 rough=vec2(gcNoise(surface*6.7),gcNoise(surface*15.3))-.5;
    uv+=rough*vec2(.007,.036)*(1.2-.84*puddle);
    vec2 blur=vec2(.0007,.008-.005*puddle);
    vec3 reflection=texture2D(gcReflection,uv).rgb*.4+
      (texture2D(gcReflection,uv+blur).rgb+texture2D(gcReflection,uv-blur).rgb)*.3;
    float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight=mix(outgoingLight,reflection,strength*(.06+fresnel*.38)*(.41+.59*puddle));
  }
`;

// Reflecting a camera below a pool would otherwise see the underside of
// the terrain. Put the near plane at the water surface in view space.
export function clipBasin(view: T.PerspectiveCamera, level: number) {
  const water = new T.Plane(
    new T.Vector3(0, 1, 0),
    -level + 0.006,
  ).applyMatrix4(view.matrixWorldInverse);
  const c = new T.Vector4(
    water.normal.x,
    water.normal.y,
    water.normal.z,
    water.constant,
  );
  const far = new T.Vector4(
    Math.sign(c.x) || 1,
    Math.sign(c.y) || 1,
    1,
    1,
  ).applyMatrix4(view.projectionMatrixInverse);
  const span = c.dot(far);
  if (span <= 0.00001) return;
  c.multiplyScalar(2 / span);
  const a = view.projectionMatrix.elements;
  a[2] = c.x - a[3];
  a[6] = c.y - a[7];
  a[10] = c.z - a[11];
  a[14] = c.w - a[15];
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
}
