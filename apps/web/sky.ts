// Linear radiance. Project cloud noise onto an elevated layer in view direction.
export const atmosphere = `
varying vec3 point;
uniform vec3 top,bottom,solar;
uniform float cover,clockTime,dayLight;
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
 float sun=max(0.,dot(ray,normalize(solar)));
 vec3 radiance=mix(bottom,top,1.-exp(-v*4.4));
 vec2 uv=ray.xz/(v+.065)*1.3+vec2(0.,.005*clockTime);
 float cloud=clouds(uv);
 float dens=smoothstep(.72-cover,.91-cover,cloud)*smoothstep(.0,.11,v);
 vec3 rim=mix(vec3(1.,.992,.98),vec3(.31,.38,.42),smoothstep(.58-cover*.3,.9,cloud));
 radiance=mix(radiance,rim*dayLight,dens*.92);
 radiance+=vec3(1.,.88,.65)*dayLight*(1.-dens)*(.36*pow(sun,12.)+.69*pow(sun,540.)+4.*smoothstep(.99989,.99998,sun));
 gl_FragColor=vec4(radiance,1.);
 #include <colorspace_fragment>
}`;
