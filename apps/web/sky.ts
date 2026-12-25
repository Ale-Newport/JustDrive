// Linear radiance. Project cloud noise onto an elevated layer in view direction.
export const atmosphere = `
varying vec3 point;
uniform vec3 top,bottom,solar;
uniform vec2 advection;
uniform float cover,clockTime,dayLight,visibleSun,contrast;
uniform sampler2D ridges;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),u.x),u.y);
}
float clouds(vec2 p){
 float s=0.,amp=.54;
 for(int i=0;i<6;i++){s+=noise(p)*amp;p=mat2(1.61,1.22,-1.22,1.61)*p+13.31;amp*=.49;}
 return s;
}
void main(){
 vec3 ray=normalize(point);float v=max(.0,ray.y);
 vec3 lightDir=normalize(solar);
 float sun=max(0.,dot(ray,lightDir));
 float above=smoothstep(-.02,.024,lightDir.y);
 float clear=1.-smoothstep(.19,.62,cover);
 float dusk=1.-smoothstep(.0,.32,abs(lightDir.y));
 vec3 radiance=mix(bottom,top,1.-exp(-v*4.4));
 vec2 plane=ray.xz/(v+.065);
 // Fine streaks and a lower broken layer move at different speeds.
 vec2 upper=(plane-advection*clockTime/2900.)*vec2(.73,2.7)+vec2(.002*clockTime,.3);
 // There are none below the horizon.
 bool aloft=ray.y>0.;
 float ice=aloft ? noise(upper)*.62+noise(upper*2.7)*.25+noise(upper*5.7)*.13 : 0.;
 float cirrus=smoothstep(.57,.84,ice)*smoothstep(.01,.27,v);
 radiance=mix(radiance,vec3(.83,.88,.93)*dayLight,cirrus*.25*clear);
 vec2 uv=plane*1.14+(length(advection)>.1 ? -advection/1100. : vec2(.0009,.006))*clockTime;
 float cloud=aloft ? clouds(uv) : 0.;
 float horizon=smoothstep(.0,.15,v);
 float dens=smoothstep(.735-cover,.914-cover,cloud)*horizon;
 // A second sample towards the light estimates the shadow below a crest.
 vec2 delta=lightDir.xz-ray.xz*lightDir.y/(v+.065);
 float neighbor=dens>0. ? clouds(uv+.136*delta) : cloud;
 float crest=smoothstep(-.04,.119,cloud-neighbor);
 float optical=smoothstep(.62-cover*.55,.84,neighbor*.53+cloud*.47);
 vec3 shadow=mix(vec3(.29,.375,.492),vec3(.118,.156,.186),1.-clear);
 vec3 bright=mix(vec3(1.,.992,.98),vec3(1.,.56,.31),dusk*(.44+.56*sun));
 vec3 rim=mix(shadow,bright,(.29+.48*clear)*(1.-optical)+crest*.32);
 rim+=bright*(1.-dens)*(.26+.79*pow(sun,9.))*above;
 radiance=mix(radiance,rim*dayLight,dens*.97);
 vec3 gold=mix(vec3(1.,.903,.756),vec3(1.,.425,.164),dusk);
 radiance+=gold*dayLight*clear*(.27*dusk*pow(sun,4.)*exp(-v*6.)+above*(1.-dens)*(.36*pow(sun,12.)+(.17+.52*visibleSun)*pow(sun,540.)+visibleSun*(1.9*pow(sun,17000.)+9.*smoothstep(.999981,.999995,sun))));
 // At civil twilight the high cloud layer still catches direct light
 // while the road and the lower cloud bank have already fallen into shade.
 float twilight=smoothstep(-.109,-.026,lightDir.y)*(1.-smoothstep(.0,.11,lightDir.y));
 vec3 band=mix(vec3(.085,.075,.142),vec3(.69,.157,.041),pow(sun,2.1));
 radiance+=twilight*clear*band*(.57*exp(-v*5.2)+.32*crest*dens+cirrus*.2);
 // Warm urban skyglow concentrated near the horizon and reflected
 // in the lower cloud layer. The clear zenith keeps its cooler tint.
 float night=1.-smoothstep(.017,.16,dayLight);
 radiance+=night*vec3(.039,.022,.011)*(exp(-v*8.)+.31*dens);
 radiance+=night*vec3(.003,.006,.014)*exp(-v*2.);
 // Atmospheric perspective across the actual island profile. Keep the
 // aureole in the air but suppress direct light on the shaded road.
 if(contrast>0. && ray.y<.56){
   float m=ray.y/max(.1,length(ray.xz));
   vec3 heights=texture2D(ridges,vec2(atan(ray.z,ray.x)/6.2831853,.5)).rgb;
   vec3 crest=1.-smoothstep(heights-vec3(.001),heights+vec3(.001),vec3(m));
   vec3 air=mix(bottom,radiance,.26);
   vec3 shade=mix(vec3(.065,.098,.157),vec3(.172,.102,.116),dusk)*dayLight;
   shade+=vec3(.011,.013,.024)*night;
   // The distant silhouette must remain paler than the last ring of
   // terrain in front. Otherwise the ridge looks detached from its foot.
   float mask=max(.213*crest.x,max(.133*crest.y,.077*crest.z));
   radiance=mix(radiance,mix(air,shade,mask*contrast),max(crest.x,max(crest.y,crest.z)));
 }
 gl_FragColor=vec4(radiance,1.);
 #include <colorspace_fragment>
}`;
