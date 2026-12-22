import * as T from "three";
import type { Headlights } from "./headlights.ts";

// Each camera ray intersects two independently shadowed projector volumes.
// The homogeneous projection is affine along the ray, so clip once against
// each side of the light frustum before integrating. All distances in metres.
export const mist = `
  #ifdef MIST
  uniform mat4 projectionL,projectionR;
  uniform float power,sigma;
  uniform vec4 bulbs[5];
  uniform vec3 up;
  // Approximate the warm pool below each lit street lamp by two
  // Gaussian lobes. Clip their analytic line integrals to the visible
  // part of this camera ray. tanh approximates the error function.
  float lobe(vec3 center,vec3 ray,float limit,float radius){
    float t=dot(center,ray);
    vec3 delta=center-t*ray;
    float r2=dot(delta,delta)/(radius*radius);
    if(r2>8. || t>limit+radius*3. || t< -radius*3.)return 0.;
    float volume=.5*(tanh(1.16*(limit-t)/radius)+tanh(1.16*t/radius));
    return volume*exp(-r2-sigma*max(t,0.));
  }
  float streetMist(vec3 p){
    float limit=length(p);
    vec3 ray=p/limit;
    float sum=0.;
    for(int i=0;i<5;i++){
      vec4 bulb=bulbs[i];
      if(bulb.w<=0.)continue;
      float elevation=dot(ray,up);
      float height=dot(bulb.xyz,up);
      float top=elevation>.001?min(limit,max(height+.22,0.)/elevation):limit;
      sum+=bulb.w*(.14*lobe(bulb.xyz-up*.58,ray,top,1.12)
                   +.043*lobe(bulb.xyz-up*3.27,ray,top,3.54));
    }
    return sum*sigma;
  }
  uniform vec3 lensL,lensR;
  uniform sampler2D profileMap;

  #ifdef BEAM_SHADOWS
    uniform highp sampler2DShadow depthL,depthR;
  #endif
  void clipSide(float a,float b,inout vec2 interval){
    if(abs(b)<1e-6){
      if(a<0.) interval.y=-1.;
    }else if(b>0.) interval.x=max(interval.x,-a/b);
    else interval.y=min(interval.y,-a/b);
  }
  float integrateBeam(mat4 matrix,vec3 lens,vec3 ray,float distanceLimit,float jitter,bool leftBeam){
    vec4 origin=matrix[3],delta=matrix*vec4(ray,0.);
    vec2 span=vec2(0.,min(distanceLimit,105.));
    clipSide(origin.w-.18,delta.w,span);
    clipSide(origin.w-origin.z,delta.w-delta.z,span);
    clipSide(origin.x,delta.x,span);
    clipSide(origin.y,delta.y,span);
    clipSide(origin.w-origin.x,delta.w-delta.x,span);
    clipSide(origin.w-origin.y,delta.w-delta.y,span);
    if(span.x>=span.y)return 0.;
    float sum=0.;
    float lengthScale=span.y-span.x;
    for(int i=0;i<FOG_STEPS;i++){
      float r=(float(i)+jitter)/float(FOG_STEPS);
      // Concentrate samples near the lens for both forward and reverse views.
      float q=delta.w>0.?r:1.-r;
      float d=delta.w>0.?span.x+q*q*lengthScale:span.y-q*q*lengthScale;
      vec4 projected=origin+d*delta;
      vec3 uvz=projected.xyz/projected.w;
      float v=textureLod(profileMap,uvz.xy,0.).r;
      if(v<.0004)continue;
      #ifdef BEAM_SHADOWS
        uvz.z-=.000034;
        v*=leftBeam?texture(depthL,uvz):texture(depthR,uvz);
      #endif
      vec3 leg=d*ray-lens;
      float d2=dot(leg,leg);
      float transmission=exp(-sigma*(d+sqrt(d2)));
      sum+=v*transmission*2.*q/(1.4+d2);
    }
    return sum*(lengthScale/float(FOG_STEPS));
  }
  float scattered(vec3 p,float jitter){
    if(power<=0.)return 0.;
    float len=length(p);
    vec3 ray=p/len;
    float light=integrateBeam(projectionL,lensL,ray,len,jitter,true)
      +integrateBeam(projectionR,lensR,ray,len,1.-jitter,false);
    // Single scattering with a fitted phase and camera response.
    return power*sigma*.005*light;
  }
  #endif
`;

export function mistUniforms(range: number) {
  return {
    projectionL: { value: new T.Matrix4() },
    projectionR: { value: new T.Matrix4() },
    lensL: { value: new T.Vector3() },
    lensR: { value: new T.Vector3() },
    depthL: { value: null },
    depthR: { value: null },
    profileMap: { value: null },
    bulbs: {
      value: Array.from({ length: 5 }, () => new T.Vector4(0, 0, 0, 0)),
    },
    up: { value: new T.Vector3() },
    power: { value: 0 },
    sigma: { value: 3 / range },
  };
}

export function projectBeams(
  u: Record<string, T.IUniform>,
  camera: T.Camera,
  head: Headlights,
  street?: T.SpotLight[],
) {
  u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
  for (const [i, p] of (u.bulbs.value as T.Vector4[]).entries()) {
    const lamp = street?.[i];
    p.w = 0;
    if (lamp?.intensity) {
      p.set(lamp.position.x, lamp.position.y, lamp.position.z, 1).applyMatrix4(
        camera.matrixWorldInverse,
      );
      p.w = lamp.intensity;
    }
  }
  u.power.value = head.lamps[0].intensity;
  u.profileMap.value = head.lamps[0].map;
  for (const [i, lamp] of head.lamps.entries()) {
    const side = i ? "R" : "L";
    u["projection" + side].value.multiplyMatrices(
      lamp.shadow.matrix,
      camera.matrixWorld,
    );
    u["lens" + side].value
      .copy(lamp.position)
      .applyMatrix4(camera.matrixWorldInverse);
    u["depth" + side].value = lamp.shadow.map?.depthTexture;
  }
}
