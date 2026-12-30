import * as T from "three";

// A 10-bit facade index plus row and column. The same unsigned
// integer mixing is used for physical shutters and virtual rooms.
export function blindSlats(seed: number, bay: number, row: number) {
  const key = seed + (bay + 32 * row) * 1024;
  let n = Math.imul(key, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  const k = n >>> 22;
  return Math.floor((14 * k * k) / 1048576);
}
export const roomShader = `
float blindDrop(vec2 room){
 uint n=uint(max(0.,room.x+room.y*1024.))*0x9e3779b1u;
 n=(n^(n>>16u))*0x85ebca6bu;
 float k=float(n>>22u);
 return max(.20,.03+.097*floor(14.*k*k/1048576.));
}
`;

// Encode local coordinates only on glazed quads. The heading shares the
// third signed component, with a sentinel outside the range of valid angles.
export class Glazing {
  private panes: number[] = [];
  pane(start: number, dx: number, dz: number, seed?: number, bay = 0, row = 0) {
    this.panes.push(
      start,
      Math.atan2(dz, dx),
      1,
      seed === undefined ? 32767 : seed + 1,
      seed === undefined ? 32767 : 1 + bay + 32 * row,
    );
  }
  // For curtain walls, store signed centimetres above the floor at
  // both horizontal edges. Leave the 10-bit residential keys and the
  // untagged value 32767 free. No extra vertex attribute is required.
  display(start: number, dx: number, dz: number, low: number, high: number) {
    const encode = (v: number) => 16385 + Math.round(v * 100);
    this.panes.push(start, Math.atan2(dz, dx), 1, encode(low), encode(high));
  }
  // Opposite signs of the packed angle distinguish an entrance from
  // an upstairs window without allocating another vertex attribute.
  lobby(xyz: number[], start: number, seed?: number) {
    if (xyz.length - start !== 18) return;
    const dx = xyz[start + 3] - xyz[start],
      dz = xyz[start + 5] - xyz[start + 2];
    this.panes.push(
      start,
      Math.atan2(dz, dx),
      -1,
      seed === undefined ? 32767 : seed + 1,
      32767,
    );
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
    for (let j = 0; j < this.panes.length; j += 5) {
      let idx = this.panes[j];
      const axis = Math.round(16000 + this.panes[j + 1] * 4800);
      for (const [x, y] of corners) {
        data[idx++] = this.panes[j + 3] * x;
        data[idx++] = this.panes[j + 4] * y;
        data[idx++] = axis * this.panes[j + 2];
      }
    }
    g.setAttribute("pane", new T.BufferAttribute(data, 3, true));
    return true;
  }
}

// The corner signs give the local UVs. Optional integer magnitudes
// identify the same bay and storey as the low-detail masonry shader.
// Full magnitude is the sentinel for custom glazing and shop windows.
export const paneVaryings = `
varying vec3 gcPane;
varying vec2 gcRoom;
`;
export const paneVertex = `
  gcPane=vec3(sign(pane.xy),pane.z);
  gcRoom=floor(abs(pane.xy)*32767.+.5)-1.;
`;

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
  bool tagged=!lobby && gcRoom.x<1024. && gcRoom.x>=0.;
  if(tagged)roomKey=floor(gcRoom+.5);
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
  // Light on the plane of the window, for its frame.
  vec3 daylight=outgoingLight/max(diffuseColor.rgb,vec3(.01));
  float day=1.;
  #if NUM_HEMI_LIGHTS > 0
    day=smoothstep(.14,1.1,hemisphereLights[0].skyColor.b);
  #endif
  float lit=(tagged?gcDusk:1.-day)*step(tagged?.76:.70,hash2(roomKey+vec2(77.,29.)));
  vec3 interior=mix(vec3(.11,.091,.074),vec3(.043,.061,.077),variant)*shade;
  if(tagged && fade>0.){
    // Separate the screen, cabinet and floor lamp from the back wall.
    // Stop rays at a return or ceiling so nothing leaks across flats.
    float soft=clamp(.004+.0009*length(vViewPosition)/max(.26,facing),.007,.086);
    float handGC=variant>.5?1.:-1.;
    vec2 tv=point+ray*2.83;
    float backGC=step(2.83,depth);
    float screen=backGC*(1.-smoothstep(.0,soft,max(abs(tv.x+.31*handGC)-.622,abs(tv.y+.155)-.34)));
    vec3 screenTone=mix(vec3(.006,.010,.014),vec3(.069,.129,.151),smoothstep(.61,.88,variant)*(.38+.55*smoothstep(-.4,.15,tv.y)));
    interior=mix(interior,screenTone+.018*max(.0,tv.y),screen);
    vec2 wood=point+ray*2.51;
    float cabinet=max(abs(wood.x+.31*handGC)-.88,abs(wood.y+.833)-.282);
    float joinery=smoothstep(.004,.01+soft,abs(fract((wood.x+.31*handGC)*1.71+.5)-.5));
    vec3 oak=mix(vec3(.21,.132,.071),vec3(.061,.083,.086),variant)*(.72+.28*joinery);
    interior=mix(interior,oak*(.37+.53*lit),step(2.51,depth)*(1.-smoothstep(.0,soft,cabinet)));
    vec2 lamp=point+ray*(1.15+.66*variant);
    lamp.x-=handGC*(.81+.22*variant);
    float zShade=lamp.y-.245;
    float cone=max(abs(zShade)-.178,abs(lamp.x)-.24+.32*zShade);
    float stem=max(abs(lamp.x)-.014,abs(lamp.y+.66)-.73);
    float inRoom=step(1.15+.66*variant,depth);
    interior=mix(interior,vec3(.043,.029,.016),inRoom*(1.-smoothstep(.0,soft,stem)));
    float shadeGC=inRoom*(1.-smoothstep(.0,soft,cone));
    vec3 paper=mix(vec3(.26,.196,.12),vec3(.237,.292,.29),variant);
    interior=mix(interior,paper*.71,shadeGC);
    // Light the same objects as the room, maintaining silhouettes at night.
    shade*=1.-.86*screen-.67*inRoom*(1.-smoothstep(.0,soft,stem));
    shade+=shadeGC*1.83;
    float hem=1.-smoothstep(.016,.03+soft,abs(curtain.y+.49-.033*sin(curtain.x*9.)));
    fibres*=1.-.4*hem;
  }
  interior=mix(interior,vec3(.188,.164,.135)*fibres,cloth*.69);
  interior*=.25+.75*day;
  vec3 bulb=tagged&&variant>.93?vec3(.56,.71,.83):vec3(.94,.509,.195);
  interior+=lit*bulb*mix(shade,fibres,cloth*.81);
  float shutter=0.;
  if(tagged){
    float closed=blindDrop(roomKey);
    float v=.8-point.y;
    float footprint=fwidth(v);
    float slats=.82+.18*cos(v*67.);
    float fabric=mix(.82,slats,1.-smoothstep(.02,.07,footprint));
    shutter=1.-smoothstep(-.012-footprint*.5,.012+footprint*.5,v-closed);
    interior=mix(interior,vec3(.535,.496,.403)*fabric*(.063+.76*day+.064*lit),shutter);
  }
  if(lobby){
    // Project the glass onto an entrance hall. Compare distances to the
    // floor, ceiling, side walls and lift at the back before adding detail.
    bool compact=gcRoom.x<1024.;
    float house=floor(gcRoom.x+.5);
    int kind=entryIndex(house);
    float style=float(kind);
    vec3 hole=lightsGC[kind];
    vec2 p=gcPane.xy*(compact?vec2(hole.x,.5*(hole.z-hole.y)):vec2(.94,1.19));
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
    }else if(abs(uv.x)>1.94 && t>1. && t<2.8 && abs(uv.y-.1)<.47 && (!compact || style>=3.)){
      float columns=compact?2.+mod(house,3.):3.;
      vec2 slot=fract(vec2(t*columns,uv.y*(compact?3.+mod(house,4.):5.)));
      float plate=step(.07,min(slot.x,slot.y));
      hall=mix(vec3(.047),vec3(.38,.34,.29),plate);
      if(slot.y>.58 && slot.y<.76 && abs(slot.x-.51)<.27)hall=vec3(.038);
    }
    if(!compact){
      // Floor contact at the back wall and a recessed mat inside the
      // paired doors. Keep it in the lobby's floor plane, not on glass.
      if(uv.y< -1.335){
        float border=min(1.95-abs(uv.x),4.6-t);
        hall*=.61+.39*smoothstep(.0,.56,border);
        vec2 mat=abs(vec2(uv.x,t-.714))-vec2(.74,.49);
        float sd=max(mat.x,mat.y);
        float rib=.902+.098*cos(uv.x*142.);
        hall=mix(hall,mix(vec3(.016),vec3(.078,.06,.044)*rib,1.-smoothstep(-.05,-.03,sd)),1.-smoothstep(-.014,.0,sd));
      }else if(uv.y<1.335){
        hall*=.58+.42*smoothstep(-1.34,-.88,uv.y);
        if(uv.y< -1.196)hall*=.47;
        // Steel jambs, the return of the lift and the call button.
        if(t>4.59){
          vec2 box=vec2(abs(uv.x)-.883,uv.y-.89);
          if(max(box.x,box.y)<.06 && (box.x>-.056||box.y>.0))hall=vec3(.073,.078,.079);
          vec2 dial=uv-vec2(1.08,-.14);
          if(abs(dial.x)<.069&&abs(dial.y)<.135)hall=vec3(.069,.079,.089);
          if(length(dial)<.026)hall=vec3(.93,.546,.166);
        }
      }
    }
    if(compact){
      // A shallow porch behind the small door light. Metal glazing bars
      // and the transom stay in the door plane as the observer moves.
      float warm=hash2(vec2(house,13.));
      vec3 enamel=mix(vec3(.032,.039,.043),vec3(.52,.467,.36),step(.64,warm));
      vec2 bars=abs(fract(p*vec2(4.,3.)+.5)-.5);
      float pixel=max(.004,.6*fwidth(p.x));
      float frame=1.-smoothstep(.013,.013+pixel,abs(p.x));
      float split=1.-smoothstep(.028,.028+pixel,abs(p.y-.38));
      float grid=1.-smoothstep(.036,.036+pixel*3.,min(bars.x,bars.y));
      float mask=style<1.?grid:style<2.?max(split,frame):style<3.?split:style<4.?frame:style<5.?0.:max(split,frame);
      if(style<3.){
        // Small street doors have a shallow, tiled vestibule. The
        // narrow upper light and bars belong to the moving leaf.
        float tile=1.-smoothstep(.45,.5,max(joint.x,joint.y));
        hall*=mix(vec3(.42,.49,.5),vec3(.73,.65,.56),tile);
        if(uv.y<-.72)hall*=.47;
      }
      float frost=style==3.?.86:style==4.?.55:.03;
      hall=mix(hall,vec3(.165,.214,.225),frost*(.8+.2*sin(p.y*85.)));
      hall*=mix(vec3(.54,.69,.76),vec3(.97,.84,.62),warm);
      hall*=.36+.44*day+.62*step(.59,warm)*gcDusk;
      hall=mix(hall,enamel*(.13+.73*day),mask*fade);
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
  float fresnel=(lobby?(gcRoom.x<1024.?.43:.31):.14)+(lobby?.56:.74)*pow(1.-min(1.,facing),4.);
  vec3 glass=interior*(1.-fresnel)+sky*(.095+day*.91)*fresnel;
  if(tagged){
    glass=mix(glass,interior,.75*shutter);
    // The lintel shades the top of the window.
    glass*=mix(.5,1.,smoothstep(0.,.27,.8-point.y));
    outgoingLight=mix(outgoingLight*.55+lit*bulb*.39*(1.-.8*shutter),glass,fade*.91);
    // Frame and the two sliding leaves: aluminium, bronze, wood or green.
    vec2 rail=(1.-abs(gcPane.xy))*vec2(.65,.8);
    vec2 pixel=max(vec2(.004),fwidth(rail));
    vec2 bars=1.-smoothstep(vec2(.052),.052+pixel,rail);
    float leaf=(1.-smoothstep(.03,.03+pixel.x,abs(point.x)))*(1.-shutter);
    float house=hash2(vec2(gcRoom.x,5.));
    vec3 metal=house<.45?vec3(.62,.62,.59):house<.68?vec3(.066,.058,.052):house<.87?vec3(.155,.083,.043):vec3(.04,.092,.066);
    outgoingLight=mix(outgoingLight,metal*daylight*mix(.7,1.,smoothstep(0.,.2,.8-point.y)),max(max(bars.x,bars.y),leaf));
  }else outgoingLight=mix(outgoingLight*.63+lit*vec3(.23,.12,.064),glass*trim,fade*.9);
}
`;
