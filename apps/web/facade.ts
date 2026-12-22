import * as T from "three";

// Encode local coordinates only on glazed quads. The heading shares the
// third signed component, with a sentinel outside the range of valid angles.
export class Glazing {
  private panes: number[] = [];
  pane(start: number, dx: number, dz: number) {
    this.panes.push(start, Math.atan2(dz, dx), 1);
  }
  // Opposite signs of the packed angle distinguish an entrance from
  // an upstairs window without allocating another vertex attribute.
  lobby(xyz: number[], start: number) {
    if (xyz.length - start !== 18) return;
    const dx = xyz[start + 3] - xyz[start],
      dz = xyz[start + 5] - xyz[start + 2];
    this.panes.push(start, Math.atan2(dz, dx), -1);
  }
  bind(g: T.BufferGeometry) {
    if (!this.panes.length) return false;
    const data = new Int16Array(g.getAttribute("position").count * 3);
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ];
    for (let j = 0; j < this.panes.length; j += 3) {
      let idx = this.panes[j];
      const axis = Math.round(16000 + this.panes[j + 1] * 4800);
      for (const [x, y] of corners) {
        data[idx++] = 32767 * x;
        data[idx++] = 32767 * y;
        data[idx++] = axis * this.panes[j + 2];
      }
    }
    g.setAttribute("pane", new T.BufferAttribute(data, 3, true));
    return true;
  }
}

// Ray-box intersection in a shallow virtual room. Procedural fabric and
// shutters have different depths. The sky reflection is an analytic proxy.
export const windowLight = `
if(abs(gcPane.z)>.005){
  bool lobby=gcPane.z<0.;
  float heading=(abs(gcPane.z)*32767.-16000.)/4800.;
  vec3 axis=vec3(cos(heading),0.,sin(heading));
  vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
  vec2 slope=vec2(dot(eye,axis),eye.y);
  float facing=sqrt(max(.002,1.-dot(slope,slope)));
  vec2 point=gcPane.xy*vec2(.65,.8);
  vec2 base=gcPosition.xz-vec2(45831.3,11304.9)-point.x*axis.xz;
  float floorY=gcPosition.y-point.y;
  vec2 roomKey=floor(base*1.7+.5)+floor(floorY*1.5);
  float variant=hash2(roomKey);
  vec2 ray=-slope/facing;
  vec2 limits=(vec2(1.7,1.43)-point*sign(ray))/max(vec2(.001),abs(ray));
  float depth=min(3.2,min(limits.x,limits.y));
  vec2 hit=point+ray*depth;
  float wall=step(3.19,depth);
  float ceiling=step(1.415,hit.y);
  float shade=.35+.33*wall+.19*ceiling;
  float frame=step(abs(hit.x-.28),.41)*step(abs(hit.y-.19),.29)*wall;
  float panel=step(abs(hit.x+.95),.39)*step(hit.y,.74)*wall;
  shade*=1.-.52*frame-.61*panel;
  vec2 curtain=point+ray*.205;
  float side=abs(curtain.x)+.088*curtain.y;
  float edge=smoothstep(.03,.93,variant);
  float fibres=.53+.32*sin(curtain.x*41.)+.12*sin(curtain.x*19.);
  float cloth=smoothstep(.13+.69*edge,.21+.69*edge,side);
  float fade=1.-smoothstep(27.,87.,length(vViewPosition));
  float rim=max(abs(gcPane.x),abs(gcPane.y));
  float trim=1.-smoothstep(.85,1.,rim)*.45;
  float day=1.;
  #if NUM_HEMI_LIGHTS > 0
    day=smoothstep(.14,1.1,hemisphereLights[0].skyColor.b);
  #endif
  float lit=(1.-day)*step(.70,hash2(roomKey+vec2(77.,29.)));
  vec3 interior=mix(vec3(.11,.091,.074),vec3(.043,.061,.077),variant)*shade;
  interior=mix(interior,vec3(.188,.164,.135)*fibres,cloth*.69);
  interior*=.25+.75*day;
  interior+=lit*vec3(.94,.509,.195)*mix(shade,fibres,cloth*.81);
  if(lobby){
    // Project the glass onto an entrance hall. Compare distances to the
    // floor, ceiling, side walls and lift at the back before adding detail.
    vec2 p=gcPane.xy*vec2(.94,1.19);
    vec2 bound=(vec2(1.95,1.34)-p*sign(ray))/max(vec2(.001),abs(ray));
    float t=min(4.6,min(bound.x,bound.y));
    vec2 uv=p+ray*t;
    vec2 joint=abs(fract(vec2(uv.x,t)/.53)-.5);
    float seam=smoothstep(.454,.5,max(joint.x,joint.y));
    vec3 hall=mix(vec3(.26,.211,.152),vec3(.39,.347,.273),smoothstep(-1.32,.7,uv.y));
    if(uv.y< -1.335){
      hall=vec3(.184,.164,.149)*(1.-seam*.37);
      hall+=.16*exp(-abs(uv.x-.12)*2.);
    }else if(uv.y>1.335){
      float light=1.-smoothstep(.09,.127,length(vec2(uv.x,mod(t,1.9)-.95)));
      hall=vec3(.28,.234,.188)+light*vec3(2.3,1.71,1.06);
    }else if(t>4.59 && abs(uv.x)<.84 && uv.y<.89){
      float metal=.17+.14*cos(uv.x*4.);
      hall=vec3(.82,.88,.92)*metal*smoothstep(.01,.036,abs(uv.x));
    }else if(abs(uv.x)>1.94 && t>1. && t<2.8 && abs(uv.y-.1)<.47){
      vec2 slot=fract(vec2(t*3.,uv.y*5.));
      float plate=step(.07,min(slot.x,slot.y));
      hall=mix(vec3(.047),vec3(.38,.34,.29),plate);
      if(slot.y>.58 && slot.y<.76 && abs(slot.x-.51)<.27)hall=vec3(.038);
    }
    interior=hall*(.74+.26*day)/(1.+t*.18);
    trim*=.81+.19*smoothstep(-1.,-.58,gcPane.y);
  }
  float horizon=smoothstep(-.097,.23,-eye.y);
  vec3 sky=mix(vec3(.052,.073,.083),vec3(.24,.43,.65),horizon);
  #ifdef LOCAL_STORE_GLASS
    if(streetReady>.5 && fade>0.){
      // Reproject to a plane across the road. Fade before the eye passes
      // behind the façade and as the probe gets too far from the pane.
      vec3 n=vec3(-axis.z,0.,axis.x);
      vec3 delta=gcPosition-streetLocation;
      vec3 target=delta+reflect(-eye,n)*(18./max(.16,facing));
      float weight=smoothstep(.3,1.8,-dot(delta,n)*sign(dot(n,eye)))*
                   (1.-smoothstep(24.,63.,length(delta)));
      vec3 local=textureCube(streetEnvironment,target).rgb;
      sky=mix(sky,local*vec3(.83,.93,1.02),weight*.94);
    }
  #endif
  float fresnel=(lobby?.31:.14)+(lobby?.56:.74)*pow(1.-min(1.,facing),4.);
  vec3 glass=interior*(1.-fresnel)+sky*(.095+day*.91)*fresnel;
  outgoingLight=mix(outgoingLight*.63+lit*vec3(.23,.12,.064),glass*trim,fade*.9);
}
`;
