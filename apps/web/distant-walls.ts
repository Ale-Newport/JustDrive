import * as T from "three";
import { paints } from "./house.ts";
export const openingFilter = `
// Box-filter a centred interval repeated every metre in local bay space.
// The integral handles windows that have become smaller than a pixel.
float openingIntegral(float x,float width){
 return floor(x)*width+clamp(fract(x)-.5+.5*width,0.,width);
}
float opening(float u,float width,float footprint){
 float f=clamp(footprint,.018,8.);
 return clamp((openingIntegral(u+.5*f,width)-openingIntegral(u-.5*f,width))/f,0.,1.);
}
`;

// The footprint and eaves come from the block geometry. Windows and
// blinds are procedural. Each edge has its own metre coordinate so a
// window cannot straddle a corner or drift as the camera moves.
const enamel = paints.map((hex) => {
  const c = new T.Color(hex);
  return `vec3(${[c.r, c.g, c.b].map((v) => (0.96 * v).toFixed(3))})`;
});
export const distantWalls = `
const vec3 housePaints[${paints.length}]=vec3[${paints.length}](${enamel});
float random(vec2 v){
 vec3 a=fract(vec3(v.xyx)*.1031);
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
${openingFilter}
// The light of the street: direct sun, and what comes from above and below.
uniform vec3 sunLight,skyLight,groundLight;
vec3 blockColour(vec4 wall,vec3 n,float dist,vec3 sky,vec3 solar,float day){
 float key=wall.x;
 float model=random(vec2(key,.36));
 float variant=random(vec2(key,2.7));
 vec3 base=housePaints[min(int(mod(key,32.)+.5),${paints.length - 1})];
 vec3 diffuse=sunLight*max(0.,dot(n,solar))+mix(groundLight,skyLight,.5+.5*n.y);
 vec3 rgb=base*diffuse;
 if(abs(n.y)>.2)return vec3(.617,.515,.418)*diffuse;
 float levels=wall.y/3.1;
 float bays=max(1.,floor(.5+wall.w/(2.91+variant*.82)));
 vec2 uv=vec2(wall.z*bays/max(.05,wall.w),levels-.18);
 vec2 footprint=fwidth(uv);
 float unresolved=smoothstep(.17,.79,max(footprint.x,footprint.y));
 float farView=smoothstep(495.,1030.,dist);
 vec2 cell=floor(uv);
 float salt=key+floor(wall.w*2.)*11.;
 float blind=random(cell+vec2(salt,13.2));
 float row=random(vec2(salt,cell.y));
 float side=random(vec2(salt+.21,cell.x));
 float balconies=step(.49,model)*step(.25,side);
 float detail=(1.-unresolved)*(1.-farView);
 // The band under an overhang and the lip of a balcony remain separate
 // until they can no longer be resolved by a pixel.
 float edge=opening(uv.y+.5,.057,footprint.y);
 float shadow=opening(uv.y+.39,.19,footprint.y);
 float wallBays=opening(uv.x,.72,footprint.x);
 float ledge=opening(uv.y-.32,.145,footprint.y);
 float glassH=.45+.21*balconies;
 float w=.42+variant*.22+.15*balconies;
 float aperture=opening(uv.x,w,footprint.x)*opening(uv.y,glassH,footprint.y);
 float allowed=smoothstep(1.72,2.69,wall.w)*smoothstep(.085,.29,levels);
 float window=allowed*mix(aperture,.303,farView);
 vec3 band=mix(vec3(.578,.327,.218),vec3(.305,.356,.394),step(.46,variant));
 float trim=step(.62,model)*opening(uv.y+.48,.294,footprint.y);
 rgb=mix(rgb,band*diffuse,.63*trim);
 rgb*=1.+(.085*(row-.5)+.095*(side-.5))*detail;
 rgb*=1.+(1.-farView)*(.11*edge-.24*shadow*(.42+.58*wallBays));
 // Fade subpixel dwellings to the mean glass and lamp coverage.
 float lit=mix(step(.747,blind),.253,1.-detail)*(1.-smoothstep(.027,.32,day));
 vec3 interior=mix(vec3(1.,.616,.295),vec3(.862,.899,1.),smoothstep(.963,1.,blind)*detail);
 vec3 reflected=vec3(.028,.057,.086)*day+sky*(.03+.048*side*detail);
 float shade=mix(.16,step(.56,blind)*smoothstep(.16,.29,blind-fract(uv.y)),detail);
 vec3 pane=mix(reflected,base*diffuse*.66,shade);
 float divider=opening(uv.x,.042,footprint.x)*detail;
 pane=mix(pane+lit*interior*.56,base*diffuse*.78,divider*.79);
 rgb=mix(rgb,pane,window);
 rgb=mix(rgb,base*diffuse*.74,balconies*wallBays*ledge*detail);
 // A light coping and a narrow shadow outline the actual roof.
 float lip=clamp(.5+(.105-levels)/max(footprint.y,.016),0.,1.);
 rgb=mix(rgb,vec3(.81,.784,.754)*diffuse,lip);
 return rgb;
}
`;
