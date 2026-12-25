import * as T from "three";

// Water around the island: swell, reflection of the sky, glitter of the sun
// and surf at the shore. The same function draws the squares next to the
// street and the open sea of the horizon, so there is no seam between them.
export const sea = {
  gcSeaTime: { value: 0 },
  gcSeaLow: { value: new T.Color(0xd9ecf5) },
  gcSeaHigh: { value: new T.Color(0x318ad2) },
  gcSeaSun: { value: new T.Vector3(0, 1, 0) },
  gcSeaGlitter: { value: new T.Color(0) },
  gcSeaDay: { value: 1 },
};
// Colour of the terrain squares under water, and the same one once linear.
export const seaColour = 0x367688;
const tone = new T.Color(seaColour);
export const isSea = `(distance(vColor.rgb,vec3(${tone
  .toArray()
  .map((v) => v.toFixed(4))
  .join(",")}))<.006)`;
export const seaUniforms = `
uniform float gcSeaTime,gcSeaDay; uniform vec3 gcSeaLow,gcSeaHigh,gcSeaSun,gcSeaGlitter;
`;
export const seaShader = `
float gcSeaHash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gcSeaNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(gcSeaHash(i),gcSeaHash(i+vec2(1,0)),f.x),mix(gcSeaHash(i+vec2(0,1)),gcSeaHash(i+vec2(1,1)),f.x),f.y);
}
float gcSwell(vec2 p,vec4 seen){
  float t=gcSeaTime;
  // The trade wind blows from the north-east.
  vec2 q=mat2(.83,.56,-.56,.83)*p;
  return 1.5*seen.x*gcSeaNoise(q*vec2(.034,.079)+vec2(.02,.11)*t)
    +.62*seen.y*gcSeaNoise(q*vec2(.13,.24)+vec2(-.05,.27)*t)
    +.21*seen.z*gcSeaNoise(q*vec2(.55,.83)+vec2(.23,.58)*t)
    +.062*seen.w*gcSeaNoise(q*vec2(2.3,3.1)+vec2(-.7,1.3)*t);
}
// Point of the map, direction to the eye, size of a pixel in metres and how
// close the shore is, from 0 to 1.
vec3 gcSea(vec2 p,vec3 eye,float pixel,float shore){
  vec4 seen=1.-smoothstep(vec4(9.,3.,.8,.18),vec4(30.,10.,2.6,.6),vec4(pixel));
  float e=max(.22,pixel*.6),h=gcSwell(p,seen);
  vec2 slope=vec2(gcSwell(p+vec2(e,0.),seen),gcSwell(p+vec2(0.,e),seen))-h;
  vec3 n=normalize(vec3(-slope.x/e,1.,-slope.y/e));
  float facing=max(dot(n,eye),0.);
  // Far away the crests hide the troughs and the water looks less like a mirror.
  float mirror=.02+.98*pow(1.-max(facing,.055+.12*(1.-seen.y)),5.);
  vec3 r=reflect(-eye,n);
  vec3 sky=mix(gcSeaLow,gcSeaHigh,pow(clamp(r.y,0.,1.),.45));
  float broad=gcSeaNoise(p*.0041+3.);
  vec3 body=mix(vec3(.006,.043,.077),vec3(.013,.078,.112),broad);
  body=mix(body,vec3(.045,.225,.232),.8*smoothstep(.05,.85,shore));
  body+=vec3(.004,.03,.032)*smoothstep(.95,1.9,h)*seen.y;
  vec3 res=mix(body*gcSeaDay,sky*.86,mirror);
  float rough=mix(42.,260.,seen.z);
  vec3 middle=normalize(eye+normalize(gcSeaSun));
  res+=gcSeaGlitter*pow(max(dot(n,middle),0.),rough)*mix(.35,1.7,seen.z);
  // Waves that break on the last metres, and some caps in the open sea.
  float lace=.55*gcSeaNoise(p*1.7+vec2(.1,-.16)*gcSeaTime)+.45*gcSeaNoise(p*5.3-vec2(.2,.1)*gcSeaTime);
  float wash=.5+.5*sin(gcSeaTime*.62+6.*gcSeaNoise(p*.045));
  float surf=smoothstep(.62-.3*wash,1.05,shore+.34*(lace-.5))*seen.w;
  surf=max(surf,smoothstep(.35,1.,shore)*.5*(1.-seen.w));
  float caps=smoothstep(.74,.83,gcSeaNoise(p*vec2(.16,.23)+vec2(.04,.2)*gcSeaTime))*smoothstep(.45,.62,lace)*.42*seen.y;
  return mix(res,vec3(.62,.67,.69)*(.12+.88*gcSeaDay),clamp(max(surf*(.35+.65*smoothstep(.3,.62,lace)),caps),0.,.92));
}
`;
