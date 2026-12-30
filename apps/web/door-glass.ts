import * as T from "three";
import { glassCover, type RainCover } from "../../core/rainfall.ts";
import type { Network, Point } from "../../core/network.ts";

// Front glass frame in metres. The lower seal sits in the door trim,
// the top behind the headliner. The front edge follows the A pillar.
export const pane = {
  bottom: -0.206,
  top: 0.229,
  rear: 1.261,
  front: 0.005,
  rise: 0.38 / 0.6,
  foot: -0.25,
  half: 0.812,
  slope: 0.12,
};

// The front window joins the two doors along the A pillars. Work in
// the same fixed cabin frame as doorPanes so seats and head turns never
// change either seam. Blade lengths and the water film use surface metres.
const rake = Math.atan(pane.rise);
export const front = {
  bottom: -0.325,
  pivot: -0.285,
  top: 0.31, // inside the roof lining, just above the sun visors
  rake,
  stretch: Math.hypot(1, pane.rise),
  side: (y: number) => pane.half - pane.slope * (y - pane.foot),
  depth: (y: number) => pane.front + pane.rise * (y - pane.foot),
};

export function frontPane() {
  const geo = new T.BufferGeometry();
  const corners: number[] = [];
  for (const y of [front.bottom, front.top]) {
    const x = front.side(y),
      z = front.depth(y);
    corners.push(-x, y, z, x, y, z);
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
  geo.setIndex([0, 1, 2, 1, 3, 2]);
  return geo;
}

// Eye rays have unit axial depth. Use that parameter directly against
// the depth buffer to keep droplets behind the mirror, roof and rubber.
export const frontHit = `
  bool hitsFront(vec3 origin,vec3 ray,float depth,out vec3 p){
    float denom=${pane.rise}*ray.y-ray.z;
    if(denom<=.0001)return false;
    float t=(origin.z-${pane.front}-${pane.rise}*(origin.y-(${pane.foot})))/denom;
    if(t<=0.||depth<=t)return false;
    p=origin+t*ray;
    return p.y>=${front.bottom}&&p.y<=${front.top}
      &&abs(p.x)<=${pane.half}-${pane.slope}*(p.y-(${pane.foot}));
  }
`;

// Sample the horizontal centre line of each window, behind the windscreen.
// Rotating the sampling frame puts the three strips along the length of the car.
export function doorCover(
  spans: RainCover["spans"],
  p: Point,
  c: number,
  s: number,
  h: number,
  wind: Point,
  portals?: Network["portals"],
  edge = 0,
): [number, number] {
  const front = pane.front - pane.foot * pane.rise;
  const half = pane.half + pane.foot * pane.slope;
  const u = 0.7 - (front + pane.rear) * 0.5;
  function side(q: number) {
    const sample = glassCover(
      spans,
      { x: p.x + c * u - s * q, z: p.z + s * u + c * q },
      s,
      -c,
      h,
      wind,
      portals,
      edge,
      pane.rear - front,
    );
    return (sample[0] + sample[1] + sample[2]) / 3;
  }
  return [side(-half), side(half)];
}

export function doorPanes() {
  const p = pane;
  const vertices: number[] = [];
  const triangles: number[] = [];
  for (const sign of [-1, 1]) {
    const i = vertices.length / 3;
    for (const y of [p.bottom, p.top]) {
      const x = sign * (p.half - p.slope * (y - p.foot));
      vertices.push(x, y, p.front + p.rise * (y - p.foot), x, y, p.rear);
    }
    triangles.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(triangles);
  return geo;
}

// Same half planes as the mesh. Depth is axial distance in view space,
// not the ray length. Rays originate between the two door panels.
export const paneHit = `
  bool hitsDoor(vec3 origin,vec3 ray,float depth,out vec3 p){
    float side=sign(ray.x);
    float slope=${pane.slope};
    float denom=abs(ray.x)+slope*ray.y;
    if(denom<=.0001)return false;
    float t=(${pane.half}-side*origin.x-slope*(origin.y-(${pane.foot})))/denom;
    if(t<=0.||depth<=t)return false;
    p=origin+t*ray;
    return p.y>=${pane.bottom}&&p.y<=${pane.top}&&p.z<=${pane.rear}
      &&p.z>=${pane.front}+${pane.rise}*(p.y-(${pane.foot}));
  }
`;

// Inflow from the left has a positive lateral component. Neither blade
// passes over the doors. Each side dries at its own rate under a deck.
export const paneFilm = `
  uniform float draft;
  uniform vec2 doorSoak;
  vec4 doorRain(vec3 p){
    float side=sign(p.x);
    vec2 uv=p.zy+vec2(4.7*side,2.1);
    float load=side<0.?doorSoak.x:doorSoak.y;
    float spray=side<0.?rimMist.x:rimMist.y;
    float feed=load*clamp(.65-side*across*.42+spray*.27,0.,1.);
    vec4 drop=beads(uv,36.,flow*.78,-draft);
    vec4 mist=beads(uv+2.32,75.,flow*.57,-draft*.23);
    return feed*(drop*vec4(.48,.48,.47,.69)+mist*vec4(.19,.19,.24,.31));
  }
`;
