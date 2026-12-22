import * as T from "three";

// Encode local coordinates only on glazed quads. The heading shares the
// third signed component, with a sentinel outside the range of valid angles.
export class Glazing {
  private panes: number[] = [];
  pane(start: number, dx: number, dz: number) {
    this.panes.push(start, Math.atan2(dz, dx));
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
    for (let j = 0; j < this.panes.length; j += 2) {
      let idx = this.panes[j];
      const axis = Math.round(16000 + this.panes[j + 1] * 4800);
      for (const [x, y] of corners) {
        data[idx++] = 32767 * x;
        data[idx++] = 32767 * y;
        data[idx++] = axis;
      }
    }
    g.setAttribute("pane", new T.BufferAttribute(data, 3, true));
    return true;
  }
}

// Ray-box intersection in a shallow virtual room. Procedural fabric and
// shutters have different depths. The sky reflection is an analytic proxy.
export const windowLight = `
if(gcPane.z>.005){
  float heading=(gcPane.z*32767.-16000.)/4800.;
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
  float horizon=smoothstep(-.097,.23,-eye.y);
  vec3 sky=mix(vec3(.052,.073,.083),vec3(.24,.43,.65),horizon);
  float fresnel=.14+.74*pow(1.-facing,4.);
  vec3 glass=interior*(1.-fresnel)+sky*(.095+day*.91)*fresnel;
  outgoingLight=mix(outgoingLight*.63+lit*vec3(.23,.12,.064),glass*trim,fade*.9);
}
`;
