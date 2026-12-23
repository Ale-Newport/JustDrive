import * as T from "three";
import { box } from "./car.ts";

// Local coordinates in the inclined plane of the coach windscreen.
// The two parallel links keep each blade upright throughout the sweep.
const spacing = 0.52,
  base = -0.693,
  radius = 0.772,
  swing = 0.665,
  half = 0.503;
const period = 1.64;
export function coachSweep(t: number, fleet: number, rain: boolean) {
  const cycle = rain ? t / period + fleet * 0.173 : 0;
  const phase = cycle - Math.floor(cycle);
  const angle = swing * Math.cos(phase * 2 * Math.PI);
  return {
    phase,
    angle,
    x: -radius * Math.sin(angle),
    y: base + radius * Math.cos(angle),
  };
}

function glassFilm() {
  const mat = new T.ShaderMaterial({
    uniforms: { phase: { value: 0 }, illumination: { value: 1 } },
    transparent: true,
    depthWrite: false,
    side: T.BackSide,
    vertexShader: `
    varying vec2 pane;
    void main(){
      pane=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 pane;
    uniform float phase,illumination;
    float hash(vec2 p){
      vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
      a+=dot(a,a.yzx+19.19);
      return fract((a.x+a.y)*a.z);
    }
    void main(){
      // Invert the linkage at this point on the glass. Of the two
      // passes per cycle, use the most recent, including wraparound.
      float x=abs(pane.x)-${spacing};
      float theta=asin(clamp(-x*sign(pane.x)/${radius},-1.,1.));
      float side=acos(clamp(theta/${swing},-1.,1.))*.15915494;
      float age=min(fract(phase-side),fract(phase+side));
      float edge=max(abs(theta)-${swing},abs(pane.y- (${base}+${radius}*cos(theta)))-${half});
      float wet=mix(smoothstep(.02,.85,age)*.72,1.,smoothstep(-.004,.003,edge));
      vec2 uv=pane*vec2(65.,51.);
      vec2 id=floor(uv);
      vec2 p=fract(uv)-.2-.6*vec2(hash(id),hash(id+48.7));
      float r=length(p);
      float lens=(1.-smoothstep(.085,.196,r))*step(hash(id+81.2),wet);
      float glint=smoothstep(.035,.18,p.y-.27*p.x);
      float aa=1.-smoothstep(.3,1.35,length(fwidth(uv)));
      float run=pow(hash(vec2(floor(pane.x*163.),17.)),18.)*smoothstep(.0,.63,abs(pane.y));
      vec3 c=mix(vec3(.027,.052,.061),vec3(.93,1.,1.),mix(.51,glint,lens))*illumination;
      gl_FragColor=vec4(c,.07*wet+aa*(.62*lens+.24*run*wet));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const film = new T.Mesh(new T.PlaneGeometry(2.07, 1.41), mat);
  film.position.z = -0.021;
  film.name = "coach-glass-film";
  film.renderOrder = 1;
  return film;
}

export class CoachGlass {
  root = new T.Group();
  film = glassFilm();
  arms: T.Group[] = [];
  rubbers: T.Group[] = [];
  constructor(trim: T.Material, merge: (g: T.Group) => void) {
    this.root.position.set(0, 1.822, -5.092);
    this.root.rotation.x = 0.072;
    this.root.add(this.film);
    for (const dir of [-1, 1]) {
      const blade = new T.Group();
      box(blade, trim, 0, 0, -0.033, 0.021, half * 2, 0.021);
      box(blade, trim, 0, 0, -0.054, 0.031, 0.24, 0.026);
      for (const side of [-1, 1]) {
        box(blade, trim, 0, side * 0.216, -0.047, 0.015, 0.274, 0.012);
        box(blade, trim, side * 0.024, 0, -0.076, 0.048, 0.045, 0.02);
      }
      merge(blade);
      this.root.add(blade);
      this.rubbers.push(blade);
      for (const side of [-1, 1]) {
        const arm = new T.Group();
        arm.position.set(dir * spacing + side * 0.024, base, -0.083);
        box(
          arm,
          trim,
          0,
          radius / 2,
          0,
          side > 0 ? 0.021 : 0.014,
          radius,
          0.015,
        );
        box(arm, trim, 0, 0.097, 0, 0.036, 0.212, 0.026);
        merge(arm);
        this.root.add(arm);
        this.arms.push(arm);
      }
    }
    this.update(0, 0, false, 1);
  }
  update(time: number, fleet: number, rain: boolean, illumination: number) {
    const sweep = coachSweep(time, fleet, rain);
    for (const arm of this.arms) arm.rotation.z = sweep.angle;
    for (const [i, blade] of this.rubbers.entries())
      blade.position.set((i ? spacing : -spacing) + sweep.x, sweep.y, 0);
    this.film.visible = rain;
    this.film.material.uniforms.phase.value = sweep.phase;
    this.film.material.uniforms.illumination.value = illumination;
  }
}
