import * as T from "three";
import { rng, type Point } from "../../core/network.ts";
import { step } from "../../core/vehicle.ts";
import { fallSpeed, maxSpans, type RainCover } from "../../core/rainfall.ts";

import {
  heel,
  pivots,
  sweepBase,
  sweepLimit,
  sweepRate,
  tip,
} from "../../core/wipers.ts";
import { WakeMap, clearedFilm } from "./wake-map.ts";
import type { WheelWake } from "../../core/wheel-wake.ts";
import { pondShader } from "../../core/water.ts";
import { box } from "./car.ts";
import {
  front,
  frontHit,
  frontPane,
  doorPanes,
  paneHit,
  paneFilm,
} from "./door-glass.ts";

export function blades(cabin: T.Group, dark: T.Material, trim: T.Material) {
  return pivots.map((x) => {
    const arm = new T.Group();
    cabin.add(arm);
    // The rotation about local Z stays in the plane of the raked glass.
    arm.rotation.x = front.rake;
    arm.position.set(x, 0.05 + front.pivot, -0.92 + front.depth(front.pivot));
    arm.translateZ(0.011);
    box(arm, trim, 0, 0, 0.005, 0.041, 0.035, 0.017, 0.007);
    box(arm, dark, 0.182, 0.014, 0.002, 0.365, 0.012, 0.014).rotation.z = 0.083;
    box(arm, trim, 0.324, 0.018, 0, 0.059, 0.009, 0.012).rotation.z = -0.49;
    box(arm, dark, 0.346, 0.005, -0.002, 0.059, 0.022, 0.018, 0.005);
    for (const dir of [-1, 1]) {
      const hinge = dir < 0 ? 0.345 : 0.35;
      box(
        arm,
        dark,
        hinge + 0.082 * dir,
        0.008,
        -0.006,
        0.17,
        0.008,
        0.008,
      ).rotation.z = -dir * 0.067;
      box(arm, trim, hinge + 0.171 * dir, 0.004, -0.007, 0.093, 0.005, 0.006);
    }
    box(arm, dark, (tip + heel) * 0.5, 0, -0.008, tip - heel, 0.009, 0.006);
    return arm;
  });
}

// The mesh in the low-cost renderer and the depth-aware HDR pass share
// one set of droplet normals, timing and blade footprints in glass metres.
export const droplets = `
  uniform float flow,phase,previous,idle,soak,sheltered,across,light,mist;
  uniform vec2 rimMist,rimSoak,rimSheltered;
  float dropHash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*.1031);
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float age(vec2 p,float shelterTime){
    float angle=atan(p.y,p.x)-${sweepBase};
    float r=length(p);
    if(angle<0.||angle>${sweepLimit}||r>${tip}||r<${heel})return 10.;
    float stroke=acos(clamp(1.-2.*angle/${sweepLimit},-1.,1.));
    float motor=phase*${sweepRate}.0;
    float last=motor>=6.2831853-stroke?6.2831853-stroke:stroke;
    float elapsed=(motor-last)/${sweepRate}.0;
    if(elapsed<0.){
      if(previous<0.)return 10.;
      elapsed=phase+previous+stroke/${sweepRate}.0;
    }
    return max(0.,idle+elapsed-shelterTime);
  }
  // Randomise each impact independently of the size and position of
  // its predecessor. The clock stays fixed to the pane as the eye moves.
  vec3 impactHash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yxz+33.33);
    return fract((a.xxy+a.yzz)*a.zyx);
  }
  vec4 beads(vec2 p,float scale,float t,float drift){
    vec2 uv=p*scale;
    // Compute the screen footprint before crossing cell boundaries.
    vec2 pixel=fwidth(uv);
    uv.x+=fract(floor(uv.y)*.618034);
    vec2 cell=floor(uv);
    float seed=dropHash(cell);
    float clock=t*(.22+.39*seed)+seed*13.39;
    float life=fract(clock);
    vec3 rnd=impactHash(cell+floor(clock)*vec2(13.71,7.23));
    float size=rnd.z*rnd.z;
    float base=.029+.15*size;
    float radius=base*smoothstep(0.,.052,life)*(1.-smoothstep(.85,1.,life));
    // Reserve room for the belly to elongate without the lower edge
    // disappearing across the tile. Small beads can sit much closer.
    float fall=(.08+.22*rnd.y)*size;
    float travel=smoothstep(.33,.96,life);
    float tilt=.12*drift+.085*(seed-.5);
    float border=.038+base*1.35;
    vec2 lo=vec2(border,.029+1.35*base+fall);
    vec2 hi=vec2(1.-border,.97-1.04*base);
    vec2 q=fract(uv)-mix(lo,hi,rnd.xy);
    // A mobile bead can leave a much smaller volume at the original
    // contact line. It stays there as the main drop slides under it.
    vec2 pinned=q-base*vec2((seed-.5)*1.45,.65+.16*rnd.x);
    q.y+=fall*travel;
    q.x+=fall*travel*.127*drift+q.y*tilt;
    float pull=travel*size;
    q.y*=1.-.205*pull-.048*seed;
    // Vary the pinning angle at the upper edge and the drag below.
    q.x*=1.+clamp(q.y*3.,-.16,.6)*(.25+.68*pull);
    float d2=dot(q,q);
    float edge=clamp(.53*max(pixel.x,pixel.y),.008,.12);
    // Scale is constant per layer. Fine spray never needs a satellite.
    // Mask its overlap with the moving bead without divergent early exits.
    vec4 residue=vec4(0.);
    if(scale<37.){
      float wet=smoothstep(.03,.20,travel)*smoothstep(.36,.6,size)*(1.-smoothstep(.83,1.,life));
      float small=(.022+.03*rnd.y)*wet;
      float dotSize=1.-smoothstep(small-edge,small+edge,length(pinned));
      vec2 bead=pinned/max(.024,small);
      residue=vec4(bead*.34,.08+.29*max(-bead.y,0.),.72)*(dotSize*wet*step(radius+edge,sqrt(d2)));
    }
    float alpha=(1.-smoothstep(radius-edge,radius+edge,sqrt(d2)))*smoothstep(0.,.034,radius);
    vec2 n=q/max(.032,radius);
    // The bright crescent shifts with the angle of the pinned head.
    vec2 h=n-vec2(-.37+.41*seed-.09*drift,.54-.29*rnd.y);
    float glint=1.-smoothstep(.002,.105,dot(h,h));
    float lip=smoothstep(.34,.88,dot(n,n))*clamp(.11-.73*n.y+.37*n.x*(seed-.5),0.,1.);
    return residue+vec4(n*(.38+.62*rnd.z),.01+glint*(.32+.54*rnd.x)+lip*(.29+.22*seed),1.)*alpha;
  }
  // Sparse sliding drops occupy longer cells. A narrow thread remains
  // pinned behind the moving head and recedes from the top as it drains.
  vec4 rivulets(vec2 p){
    vec2 uv=p*vec2(21.,6.);
    uv.y+=fract(.381966*floor(uv.x));
    vec2 cell=floor(uv);
    float seed=dropHash(cell+31.7);
    float clock=flow*(.23+.19*seed)+seed*17.;
    float life=fract(clock);
    vec3 rnd=impactHash(cell+floor(clock)*7.17);
    float travel=smoothstep(.1,.94,life);
    float path=.39+.23*rnd.y;
    float start=.84-.1*seed;
    float y=fract(uv.y);
    float dy=(y-start+path*travel)*3.5;
    float x=fract(uv.x)-(.26+.48*rnd.x)+across*.16*(start-y);
    x+=.023*sin(y*25.+seed*32.)+.029*sin(y*10.+rnd.x*8.);
    vec2 n=vec2(x,dy*.68);
    float r=(.059+.067*rnd.z)*smoothstep(.0,.11,life)*(1.-smoothstep(.84,1.,life));
    float d=length(n);
    float aa=clamp(.58*fwidth(d),.008,.064);
    float head=(1.-smoothstep(r-aa,r+aa,d))*smoothstep(.0,.03,r);
    float neck=1.-smoothstep(.0,.078,abs(x));
    float breakup=.55+.45*smoothstep(-.8,.55,sin(dy*27.+seed*38.));
    float line=breakup*neck*neck*smoothstep(0.,.1,dy)*(1.-smoothstep(.06,.17+rnd.y*.94,dy))*
      (1.-smoothstep(start-.055,start,y))*(1.-smoothstep(.69,1.,life));
    n/=max(.035,r);
    float shine=1.-smoothstep(0.,.41,length(n-vec2(-.28,.34)));
    return (head*vec4(n,.022+.72*shine+.42*smoothstep(.46,1.,-n.y),1.)
      +line*vec4(3.2*x,.006,.065,.37))*smoothstep(.38,.57,rnd.z);
  }
  vec4 rainGlass(vec2 p){
    vec4 drop=beads(p,28.,flow,across);
    vec4 fine=beads(p+4.4,72.,flow*1.1,across);
    // Sample one film in glass space before transforming into the two
    // pivot frames. The overlap of the two blades shares the same rain.
    float wetBlend=smoothstep(0.,.55,abs(p.x-.62));
    float shelterTime=mix(sheltered,p.x<.62?rimSheltered.x:rimSheltered.y,wetBlend);
    float collected=mix(soak,p.x<.62?rimSoak.x:rimSoak.y,wetBlend);
    // A parked blade that has not moved cannot have cleared the glass.
    // Once idle longer than the refill window all swept pixels are wet.
    float delay=10.;
    if((phase>0.||previous>=0.) && idle-shelterTime<2.1)
      delay=min(age(p,shelterTime),age(p-vec2(${pivots[1] - pivots[0]},0.),shelterTime));
    float trail=(1.-smoothstep(.025,.36,delay))*smoothstep(.002,.021,delay);
    float streak=sin(min(length(p),length(p-vec2(${pivots[1] - pivots[0]},0.)))*479.)*.37+.5;
    // The local x origin is 62 cm left of the glass centre.
    // Blend in glass coordinates so camera yaw does not switch sides.
    float localMist=mix(mist,p.x<.62?rimMist.x:rimMist.y,smoothstep(0.,.62,abs(p.x-.62)));
    if(localMist>.002){
      // The passing rubber clears this fine layer as well as the larger
      // rain drops. Avoid a full-screen haze over the mirrors and dash.
      vec4 atomized=beads(p+8.13,94.,flow*1.72,across);
      float splash=localMist*smoothstep(.018,.39,delay)*(1.-.49*smoothstep(.15,.55,p.y));
      fine+=splash*(atomized*vec4(1.7,1.7,1.9,1.7)+vec4(.0,.0,.078,.22));
    }
    // Fresh specks collect first. Runoff needs an uninterrupted film;
    // a pair of closely spaced strokes cannot restore a previous thread.
    return collected*(drop*smoothstep(.12,1.52,delay)
      +rivulets(p)*smoothstep(.82,2.1,delay)
      +fine*vec4(.38,.38,.43,.48)*smoothstep(.035,.87,delay)
      +vec4(.002,0.,.0024,.019)*trail*(.4+streak));
  }
`;

// The glass meets the A pillars inside the rounded headliner. Test
// against the outer skin of the trim (up to 14 cm further along the
// ray at the top). Keep the physical hit, normals and UVs unchanged.
const trimDepth = 1.27;

// Intersect each eye ray with the physical windscreen. The opaque depth
// rejects mirrors, pillars, moving arms and the dashboard before refraction.
export const refraction = `
  ${frontHit}
  ${paneHit}
  ${paneFilm}
  uniform mat4 eyeToGlass;
  uniform vec2 glassFov;
  uniform bool onGlass;
  vec3 wetView(vec3 color,vec2 coord,float depth){
    if(!onGlass)return color;
    vec3 origin=eyeToGlass[3].xyz;
    vec3 ray=mat3(eyeToGlass)*vec3((2.*coord-1.)*glassFov,-1.);

    vec3 pane;
    vec4 drop;
    vec2 bend;
    bool windshield=hitsFront(origin,ray,depth/${trimDepth},pane);
    if(windshield){
      drop=rainGlass(vec2(pane.x+.62,(pane.y-(${front.pivot}))*${front.stretch}));
      vec3 normal=vec3(drop.x,drop.y*${Math.cos(front.rake)},drop.y*${Math.sin(front.rake)});
      bend=vec2(dot(normal,eyeToGlass[0].xyz),dot(normal,eyeToGlass[1].xyz));
    }else if(hitsDoor(origin,ray,depth,pane)){
      drop=doorRain(pane);
      // The glass tangent runs towards the rear, projecting in opposite
      // directions through the left and right windows.
      vec3 normal=vec3(0.,drop.y,drop.x);
      bend=vec2(dot(normal,eyeToGlass[0].xyz),dot(normal,eyeToGlass[1].xyz));
    }else return color;
    if(drop.w<.0001)return color;
    vec2 uv=coord-bend*.014/glassFov;
    vec3 street=textureLod(colorBuffer,uv,0.).rgb;
    float opacity=clamp(drop.w,0.,1.);
    // A ray bent near a pillar can hit the mirror housing or the roof.
    // Keep cabin surfaces out of the lens, even when the centre is clear.
    float z=textureLod(cameraDepth,uv,0.).r;
    float sampleDepth=clipZ.x/(1.-z*(1.-clipZ.x/clipZ.y));
    float paneDepth=length(pane-origin)/length(ray);
    float safe=smoothstep(.016,.14,sampleDepth-paneDepth*(windshield?${trimDepth}:1.));
    street=mix(color,street,safe);
    // Let a headlamp or a warm shop window colour the caustic. The
    // neutral sky contribution remains when looking into deep shade.
    vec3 tint=street/(.34+max(street.r,max(street.g,street.b)));
    vec3 spec=(vec3(.71,.81,.94)*light+(.23+.23*light)*tint)*drop.z;
    return mix(color,street*(.89-.29*bend.y),.84*opacity)+spec;
  }
`;

export function windscreen(meshSides = true) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      flow: { value: 0 },
      phase: { value: 0 },
      previous: { value: -1 },
      idle: { value: 0 },
      soak: { value: 1 },
      rimSoak: { value: new T.Vector2(1, 1) },
      rimSheltered: { value: new T.Vector2() },
      mist: { value: 0 },
      rimMist: { value: new T.Vector2() },
      sheltered: { value: 0 },
      across: { value: 0 },
      draft: { value: 0 },
      doorSoak: { value: new T.Vector2(1, 1) },
      light: { value: 1 },
    },
    vertexShader: `
    varying vec2 pos;
    void main(){
      pos=vec2(position.x+.62,(position.y-(${front.pivot}))*${front.stretch});
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      // Project the same point at trimDepth * view depth, without
      // scaling clip.w or changing perspective-correct interpolation.
      gl_Position.z+=projectionMatrix[3][2]*(1./${trimDepth}-1.);
    }`,
    fragmentShader:
      droplets +
      `
    varying vec2 pos;
    void main(){
      vec4 drop=rainGlass(pos);
      gl_FragColor=vec4(vec3(.81,.89,1.)*min(1.0,drop.z)*light,clamp(drop.w*.59,0.,.78));
      #include <colorspace_fragment>
    }`,
  });
  const glass = new T.Mesh(frontPane(), material);
  glass.position.set(0.31, 0.05, -0.92);
  glass.renderOrder = 3;
  if (meshSides) {
    const sides = new T.Mesh(
      doorPanes(),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        uniforms: material.uniforms,
        vertexShader: `
        varying vec3 pane;
        void main(){
          pane=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
        fragmentShader:
          droplets +
          paneFilm +
          `
        varying vec3 pane;
        void main(){
          vec4 drop=doorRain(pane);
          gl_FragColor=vec4(vec3(.81,.89,1.)*min(1.0,drop.z)*light,clamp(drop.w*.59,0.,.78));
          #include <colorspace_fragment>
        }`,
      }),
    );
    sides.material.forceSinglePass = true;
    sides.renderOrder = 3;
    glass.add(sides);
  }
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
      air: { value: new T.Vector2() },
      spanCount: { value: 0 },
      originSpan: {
        value: Array.from({ length: maxSpans }, () => new T.Vector4()),
      },
      spanAxis: {
        value: Array.from({ length: maxSpans }, () => new T.Vector4()),
      },
    },
    vertexShader: `uniform float time; uniform vec2 speed,air; varying float opacity;
    uniform int spanCount;
    uniform vec4 originSpan[${maxSpans}],spanAxis[${maxSpans}];
    const float fall=${fallSpeed};
    bool blockedByDeck(vec3 p){
      for(int i=0;i<${maxSpans};i++){
        if(i>=spanCount)break;
        vec4 o=originSpan[i],axis=spanAxis[i];
        vec3 delta=p-o.xyz;
        float u=dot(delta.xz,axis.xy);
        float dt=(u*o.w-delta.y)/(fall+o.w*dot(air,axis.xy));
        if(dt<=0.)continue;
        vec2 impact=delta.xz-air*dt;
        float v=dot(impact,axis.xy);
        float q=dot(impact,vec2(-axis.y,axis.x));
        if(v>=0.&&v<=axis.z&&abs(q)<=axis.w)return true;
      }
      return false;
    }
    void main(){
      vec3 p=position;
      float y=position.y;
      float cell=floor((y+13.-time*fall)/26.);
      p.y=y-time*fall-cell*26.;
      p.xz+=p.y*speed/fall;
      if((gl_VertexID%2)==1){
        float shutter=.008+.006*fract(y*63.);
        p+=shutter*vec3(speed.x,fall,speed.y);
      }
      opacity=.22*(1.-smoothstep(5.,17.,length(p)))*smoothstep(1.5,2.4,length(p.xz));
      if(opacity>0. && blockedByDeck(p))opacity=0.;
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

export function applyCover(
  rain: ReturnType<typeof rainfall>,
  cover: RainCover,
  wind: Point,
  x: number,
  y: number,
  z: number,
) {
  const u = rain.material.uniforms;
  u.air.value.set(wind.x, wind.z);
  u.spanCount.value = cover.spans.length;
  for (const [j, d] of cover.spans.entries()) {
    u.originSpan.value[j].set(d.x - x, d.base - y, d.z - z, d.slope);
    u.spanAxis.value[j].set(d.c, d.s, d.length, d.half);
  }
}

// A small, linear-colour render of the real scene reflected about the current
// road tangent. Road surfaces are on layer 1 so they never read their own target.
export class WetReflection {
  private tiles?: WakeMap;
  get aggregate() {
    return (this.tiles ??= new WakeMap());
  }
  dispose() {
    this.tiles?.map.dispose();
    this.target.dispose();
  }
  wake?: WheelWake;
  readonly target: T.WebGLRenderTarget;
  readonly matrix = new T.Matrix4();
  readonly film = new T.Uniform(0);
  readonly time = new T.Uniform(0);
  private view = new T.PerspectiveCamera();
  private normal = new T.Vector3();
  private tangent = new T.Vector3();
  private height = 0;
  private forward = new T.Vector3();
  private updated = -1;
  private source = new T.Vector3();
  private rotation = new T.Quaternion();
  private anchor = new T.Vector3();
  constructor(private quality: number) {
    this.view.userData.wetRoad = true;
    this.view.userData.streetOverview = 28;
    this.target = new T.WebGLRenderTarget(
      quality === 2 ? 768 : 416,
      quality === 2 ? 432 : 234,
      { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter },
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
    bank = 0,
    limited = false,
    lead = 0,
  ) {
    // At a pause or seek, camera motion is independent of the clock.
    // In particular a change from the driver's seat to a low exterior
    // shot must never project the old image across the new viewpoint.
    // The waves run at display rate even when the reflected image is
    // reused. A turn or change of grade can rotate the plane without
    // moving the eye (especially during replay).
    const dt = t - this.updated;
    const axis = this.normal
      .set(-dx * grade + dz * bank, 1, -dz * grade - dx * bank)
      .normalize();
    this.time.value = t;
    if (this.wake || this.tiles)
      this.aggregate.update(this.wake, root.position);
    if (
      dt >= 0 &&
      dt + lead < this.period(limited) &&
      this.source.distanceToSquared(camera.position) <
        (dt === 0 ? 1e-10 : 0.16) &&
      this.anchor.distanceToSquared(root.position) < (dt === 0 ? 1e-10 : 4) &&
      Math.abs(this.rotation.dot(camera.quaternion)) >
        (dt === 0 ? 1 - 1e-10 : 0.9994) &&
      this.tangent.distanceToSquared(axis) < (dt === 0 ? 1e-12 : 0.000016) &&
      Math.abs((level ?? 0) - this.height) < (dt === 0 ? 1e-8 : 0.015) &&
      camera.far === this.view.far &&
      camera.fov === this.view.fov &&
      camera.aspect === this.view.aspect
    )
      return false;
    this.source.copy(camera.position);
    this.rotation.copy(camera.quaternion);
    this.anchor.copy(root.position);
    this.updated = t;
    this.tangent.copy(axis);
    this.height = level ?? 0;
    const view = this.view;
    view.position.copy(camera.position).reflect(axis);
    view.position.addScaledVector(axis, 2 * (level ?? 0) * axis.y);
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
    clipSurface(view, axis, level ?? 0);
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
    return true;
  }

  private period(limited: boolean) {
    return this.quality === 2 ? (limited ? 0.046 : 0.032) : 0.065;
  }

  mirrorLead(
    t: number,
    dt: number,
    probe: boolean | undefined,
    limited: boolean,
    faceWithinTwo: boolean,
  ) {
    if (dt < 0 || dt > 0.018 || this.quality !== 2 || limited) return 0;
    // At 120 Hz the compositor can present the same physics tick twice
    // and then jump two ticks. The second presentation has no cube work.
    // Use it for one *other* pane already near its deadline. Never draw
    // the same pane again or touch camera invalidation on a seek.
    if (dt === 0)
      return t > 0 && this.updated >= 0 && probe === false ? 2 * step : 0;
    if (this.updated === t) return 0;
    // At walking pace the next cube face is still four ticks away.
    // Leave this one alone. The following two slots can cover a pane
    // and a road update, in either order.
    if (probe && !faceWithinTwo && dt <= 0.009) return 0;
    if (!probe && dt <= 0.009) return faceWithinTwo ? 2 * dt : dt;
    // A missed tick can bring both the road and cube due together.
    // Anticipate one mirror only when the road is within that window.
    if (dt <= 0.009 && t + 2 * dt - this.updated >= this.period(limited))
      return 2 * dt;
    return t + dt - this.updated >= this.period(limited) ? dt : 0;
  }
}

export const wetRoad = `
  // A broad, low-contrast lobe on rough cement, broken up by the joints.
  // Read only an existing mip of the wet-road target. The raised pavement
  // is above its reference plane, so fade out the approximation locally.
  if(gcSlabSheen>0. && gcFilm>.001){
    vec4 projected=gcProjection*vec4(gcPosition,1.);
    vec2 uv=projected.xy/max(.01,projected.w)*.5+.5;
    float margin=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    float rangeGC=length(vViewPosition);
    float strength=smoothstep(.15,.55,projected.w)*smoothstep(.015,.1,margin)
      *(1.-smoothstep(12.,32.,rangeGC))*smoothstep(.01,.9,gcFilm);
    if(strength>0.){
      float top=smoothstep(.78,.97,abs(transformNormalByInverseViewMatrix(normal,viewMatrix).y));
      float grazing=clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.);
      float lobe=.035+.25*grazing*grazing*grazing;
      float lod=log2(max(1.,float(textureSize(gcReflection,0).y)*.027))+.72*(1.-gcSlabSheen);
      vec3 surroundings=textureLod(gcReflection,uv,lod).rgb;
      outgoingLight=mix(outgoingLight,surroundings,strength*top*lobe*gcSlabSheen);
    }
  }
  // 20 + lane width describes asphalt with wheel tracks. 4–7 are
  // unsealed surfaces. The colour alone cannot tell them apart.
  if((gcPaving.x<3.5 || gcPaving.x>19.5) && distance(vColor.rgb,vec3(.034,.044,.051))<.009){
    vec4 reflectedCoord=gcProjection*vec4(gcPosition,1.);
    vec2 uv=reflectedCoord.xy/max(.01,reflectedCoord.w)*.5+.5;
    float margin=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    float rangeGC=length(vViewPosition);
    float strength=smoothstep(.05,.4,reflectedCoord.w)*smoothstep(.00,.09,margin)*(1.-smoothstep(20.,50.,rangeGC));
    float pixelGC=max(length(gcDx),length(gcDy));
    vec3 nGC=transformNormalByInverseViewMatrix(normal,viewMatrix);
    float gradeGC=length(nGC.xz)/max(.001,abs(nGC.y));
    ${pondShader}
    ${clearedFilm}
    // Separate the broad undulations and small capillary ripples. Once
    // individual waves fit inside a pixel they broaden the lobe instead
    // of displacing one ray by their full amplitude.
    float pool=smoothstep(.28,.77,gcNoise(gcStone*.52)*.7+gcNoise(gcStone*1.9)*.3);
    float puddle=mix(pool,.15+.85*basin,clamp(depth*.43,0.,1.));
    float fine=1.-smoothstep(.012,.065,pixelGC);
    float middle=1.-smoothstep(.036,.16,pixelGC);
    vec2 rough=vec2(gcNoise(gcStone*6.7)-.5,gcNoise(gcStone*15.3)-.5)*vec2(middle,fine);
    rough.y+=(gcNoise(gcStone*vec2(2.4,1.8))-.5)*(.5-.35*fine)*(1.-smoothstep(.14,.55,pixelGC));
    // A passing tread exposes the darker wet binder and breaks up the
    // continuous specular surface. The rain then replenishes it.
    puddle*=1.-cleared;
    outgoingLight*=1.-cleared*.22;
    float scatter=1.2-.84*puddle;
    uv+=rough*vec2(.007,.036)*scatter;
    if(depth>.3&&pixelGC<.03){
      vec2 cell=rel*1.52;
      float seq=hash2(floor(cell));
      float phase=fract(seq+gcWetTime*.97);
      vec2 d=fract(cell)-.5+vec2(.21,-.19)*(seq-.5);
      float wavefront=length(d)-phase*.374;
      float ring=sin(wavefront*115.)*exp(-abs(wavefront)*17.)*(1.-phase);
      uv+=vec2(.022,.056)*d*ring*basin*(1.-smoothstep(.007,.03,pixelGC));
    }
    vec2 blur=vec2(.0007,.008-.005*puddle);
    float lod=log2(1.+float(textureSize(gcReflection,0).y)*scatter*(.002+.003*(1.-fine)));
    vec3 reflection=textureLod(gcReflection,uv,lod).rgb*.4+
      (textureLod(gcReflection,uv+blur,lod).rgb+textureLod(gcReflection,uv-blur,lod).rgb)*.3;
    float fresnel=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
    outgoingLight=mix(outgoingLight,reflection,strength*(1.-.74*cleared)*(.06+fresnel*.38+.058*depth)*(.41+.59*puddle));
  }
`;

// Reflecting a camera below a pool would otherwise see the underside of
// the terrain. Put the near plane at the water surface in view space.
export function clipBasin(view: T.PerspectiveCamera, level: number) {
  clipSurface(view, new T.Vector3(0, 1, 0), level);
}

// Clip away the underside of embankments and the road deck, including
// on a cross slope. Only the depth row changes, preserving projected UVs.
function clipSurface(
  view: T.PerspectiveCamera,
  normal: T.Vector3,
  level: number,
) {
  const water = new T.Plane(
    normal.clone(),
    -level * normal.y + 0.006,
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
