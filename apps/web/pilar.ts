import {
  curbCourses,
  capWidth,
  bevelWidth,
  bevelDrop,
  overlapStart,
} from "./guillermo-kerb.ts";
import { bendPoint, hillPoint } from "../../core/reina-talud.ts";
import { straightPoint } from "../../core/reina-recta.ts";
import type * as T from "three";
import {
  reinaFinish,
  reinaPark,
  playGround,
  palmBed,
  apron as reinaApron,
  hillside,
} from "./reina.ts";
import {
  plazaFurniture,
  platformLevel,
  planting,
  plazaFinish,
} from "./barranco.ts";
import {
  estateFinish,
  gardenLevel,
  gardenPath,
  gardenPlanting,
} from "./mercedes.ts";
import { mercedesGarden, mercedesPoint } from "../../core/mercedes.ts";
import { southPoint } from "../../core/reina-sur.ts";
import { stopIsland, plazaWalks } from "../../core/barranco.ts";
import { reinaIsland, reinaSlab, reinaLand } from "../../core/reina.ts";
import { radaDivider, radaIslands } from "../../core/pablo-rada.ts";
import { pilarCourt } from "./pilar-west.ts";
import {
  bayFloors,
  southAprons,
  bayKerbs,
  bayLip,
  bendRim,
  bendBack,
  bendInside,
  innerPaving,
  bendPaint,
  parkingWalks,
  parkingRamps,
  parkingDeck,
  parkingLink,
  linkLift,
} from "../../core/guillermo-parking.ts";
import { paseo, paseoJoin } from "../../core/guillermo.ts";
import { treeWell } from "./hoya.ts";
import { blend } from "../../core/profile.ts";
import {
  outerEdge,
  entryIsland,
  entryEdge,
  parkEdge,
  aislePoint,
  aisleTrees,
  aisleEnds,
} from "../../core/donante.ts";
import {
  frameScene,
  parkDetail,
  bankOutline,
  bankZ,
  byLastRoof,
  apron as parkApron,
} from "./pilar-park.ts";
import { buildPalms, parkPalms } from "./palms.ts";
import type { Network } from "../../core/network.ts";
import {
  barryFinish,
  paintCourt,
  ridgeFoot,
  courtFoot,
  cornerFoot,
  ridgeWall,
} from "./barry.ts";
import type { Trunk } from "../../core/contact.ts";
import {
  pilarPoint,
  pilarBoundary,
  pilarLanding,
  pilarSlab,
  banks,
  pilarRims,
  parkingRim,
  parkingStation,
  pilarMarks,
  type Pair,
} from "../../core/pilar.ts";
import { penichetDeck } from "./penichet.ts";
import { paintStrokes } from "./diego.ts";
import { streetPole } from "./street-pole.ts";
import type { Batch, V } from "./world.ts";

export const pilarFinish =
  estateFinish +
  barryFinish +
  plazaFinish +
  reinaFinish +
  `
 if(abs(gcPosition.x-46233.)<37.&&abs(gcPosition.z-10073.)<56.){
  vec2 p=gcPosition.xz-vec2(46365.48,10128.6);
  bool road=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
  bool stripe=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
  float zone=smoothstep(-167.,-161.,p.x)*(1.-smoothstep(-110.,-102.,p.x))*smoothstep(-106.,-97.,p.y);
  if(road||stripe){
    float longitudinal=p.x+112.38-.047*(p.y+13.);
    float aisle=p.x+132.43-.048*(p.y+41.);
    float park=(1.-smoothstep(-5.4,-3.8,longitudinal))*(1.-smoothstep(-21.,-15.,p.y));
    float channel=p.y> -14.?p.y+9.47:mix(longitudinal,abs(aisle)-5.9,park);
    float tar=.38*gcNoise(p*.249)+.29*gcNoise(p*.76)+.19*gcNoise(p*2.7)+.14*grain;
    float tracks=1.-smoothstep(.055,.49,abs(abs(abs(channel)-1.75)-.78+(tar-.5)*.24));
    float wheelMarks=smoothstep(.57,.74,tar)*smoothstep(2.4,3.,abs(channel));
    if(road){
      diffuseColor.rgb*=1.+zone*(.56*(tar-.5)-.174*tracks+.13*park-.26*wheelMarks);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.106,.091),zone*park*smoothstep(2.6,4.3,abs(channel))*(.21+.34*grain));
    }else{
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.058,.065,.067),zone*(.104+.13*tracks+.56*smoothstep(.56,.85,.39*tar+.26*grain+.35*gcNoise(p*12.))));
    }
  }
  if(distance(vColor.rgb,vec3(.41788,.38133,.30947))<.008){
    vec2 g=mat2(.9989,.047,-.047,.9989)*p*vec2(2.56,2.52);
    float cut=min(abs(fract(g.x)-.5),abs(fract(g.y)-.5));
    float line=(1.-smoothstep(.014,.047,cut))*(1.-smoothstep(.027,.42,length(fwidth(g))));
    diffuseColor.rgb*=1.+zone*(.146*(hash2(floor(g+.5))-.6)+.25*(gcNoise(p*.54)-.54)-.3*line);
  }
 }
 if(abs(gcPosition.x-46390.)<200.&&abs(gcPosition.z-10120.)<69.&&distance(vColor.rgb,vec3(.20864,.16827,.10462))<.003){
  vec2 bed=gcPosition.xz-vec2(46365.48,10128.6);
  float patches=.36*gcNoise(bed*.21)+.41*gcNoise(bed*.71)+.23*gcNoise(bed*4.);
  vec3 soil=mix(vec3(.114,.095,.074),vec3(.278,.227,.152),smoothstep(.17,.65,patches));
  vec3 tufts=mix(vec3(.09,.124,.048),vec3(.192,.184,.073),gcNoise(bed*.46));
  diffuseColor.rgb=mix(soil,tufts,smoothstep(.55,.74,patches))*(.76+.48*grain+.31*(gcNoise(bed*7.)-.5));
  if(bed.x< -85.&&bed.y> -2.6){
    float grainB=gcNoise(bed*.86);
    float pathZ=1.14+.005*pow(max(0.,-bed.x-132.),2.)+.012*pow(max(0.,bed.x+120.),2.);
    float fork=11.2-.45*(bed.x+106.);
    float trail=min(abs(bed.y-pathZ),abs(bed.y-fork)+max(0.,-bed.x-122.));
    float pathMix=(1.-smoothstep(.75,2.52,trail+.72*(grainB-.5)))*smoothstep(-2.,.32,bed.y);
    float stain=.42*gcNoise(bed*.15)+.36*grainB+.22*gcNoise(bed*3.1);
    vec3 scree=mix(vec3(.073,.057,.044),vec3(.236,.176,.125),smoothstep(.24,.62,stain));
    vec3 dust=mix(scree,vec3(.357,.278,.193),.92*pathMix);
    float fade=smoothstep(0.,7.,min(min(bed.x+164.,-85.-bed.x),43.-bed.y));
    float rim=max(max(bed.y-18.,-bed.x-152.),bed.x+114.+.49*(bed.y-29.));
    float border=smoothstep(0.,10.,rim+6.*(grainB-.5))*smoothstep(7.,13.,bed.y);
    dust=mix(dust,vec3(.309,.248,.197)*(.74+.68*gcNoise(bed*.32)),border);
    diffuseColor.rgb=mix(diffuseColor.rgb,dust*(.69+.38*grain+.21*stain),fade);
  }
 }
 if(abs(gcPosition.x-46412.)<46.&&abs(gcPosition.z-10181.)<51.){
   vec2 local=gcPosition.xz-vec2(46379.58,10140.73);
   // One projection for all the bays, aligned with the two parking aisles.
   vec2 bay=mat2(.60898,-.79318,.79318,.60898)*local;
   float t=bay.x, q=bay.y;
   float fade=smoothstep(1.,11.,t)*(1.-smoothstep(74.,85.,t))*
     smoothstep(-13.,-9.,q+.291*t)*(1.-smoothstep(33.,36.,q));
   bool pitch=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
   bool paint=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
   if(fade>0. && (pitch||paint)){
     float noiseA=.51*gcNoise(bay*vec2(.24,.45))+.29*gcNoise(bay*1.52)+.20*grain;
     float oil=.56*gcNoise(bay*.79)+.27*gcNoise(bay*2.7)+.17*grain;
     float d=abs(q+7.26+.291*t)*.96;
     float track=min(min(abs(q-6.46),abs(q+4.38)),min(abs(q-28.17),abs(d-1.67)));
     float polish=1.-smoothstep(.064,.51,abs(track-.77+.16*(oil-.5)));
     float centre=abs(fract((t-6.8)/2.497)-.5)*2.497;
     float stall=min(min(abs(q-.59),abs(q+10.43)),abs(q-21.92));
     float spot=(1.-smoothstep(.15,.83,length(vec2(centre,stall))+.28*(noiseA-.5)))*smoothstep(.38,.76,oil);
     if(pitch){
       float edge=smoothstep(1.7,3.8,track)*(.32+.68*noiseA);
       diffuseColor.rgb*=1.+fade*(.47*(noiseA-.5)-.166*polish-.36*spot-.106*smoothstep(.56,.74,oil));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.097,.083),.29*fade*edge);
     }else{
       float chip=smoothstep(.5,.79,.53*grain+.47*gcNoise(bay*13.));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.068,.063,.057),fade*(.115+.53*chip+.093*polish));
     }
   }else if(distance(vColor.rgb,vec3(.41788,.38133,.30947))<.007 && local.y>43.){
     vec2 grid=bay*vec2(2.46,2.57);
     float j=min(abs(fract(grid.x)-.5),abs(fract(grid.y)-.5));
     float seam=(1.-smoothstep(.012,.058,j))*(1.-smoothstep(.06,.6,length(fwidth(grid))));
     diffuseColor.rgb*=1.+fade*(.17*(hash2(floor(grid+.5))-.5)+.22*(grain-.54)-.25*seam);
   }
 }

 if(abs(gcPosition.x-46388.48)<137.&&abs(gcPosition.z-10144.)<73.){
  vec2 p=gcPosition.xz-vec2(46365.48,10128.6);
  bool roadSurface=distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009;
  bool mark=distance(vColor.rgb,vec3(.84687,.80695,.67244))<.006;
  if(p.x>75. && p.y>36. && (roadSurface||mark)){
    vec2 g=mat2(.81156,-.58428,.58428,.81156)*(p-vec2(106.62,71.2));
    float lane=abs(g.y+.26);
    float amount=smoothstep(-36.,-24.,g.x)*(1.-smoothstep(8.,11.5,g.x))*(1.-smoothstep(3.43,4.,lane));
    float tar=.41*gcNoise(g*vec2(.31,1.3))+.29*gcNoise(g*1.72)+.3*grain;
    float scuff=1.-smoothstep(.04,.55,abs(abs(lane-1.82)-.8+.24*(tar-.5)));
    if(roadSurface){
      diffuseColor.rgb*=1.+amount*(.54*(tar-.55)-.174*scuff+.09*smoothstep(3.07,3.8,lane));
    }else{
      float fleck=smoothstep(.57,.84,.42*grain+.36*gcNoise(g*13.)+.22*tar);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.06,.065),amount*(.09+.16*scuff+.58*fleck));
    }
  }
  if(p.x< -26.&&p.y> -20.&&p.y<1.){
    float fade=smoothstep(-112.,-104.,p.x)*(1.-smoothstep(-36.,-26.,p.x));
    if((roadSurface||mark)&&p.y< -3.1&&p.y> -15.7){
      float lane=abs(p.y+9.84+.004*(p.x+76.));
      float textureA=.39*gcNoise(p*.41)+.42*gcNoise(p*1.6)+.19*grain;
      float wear=abs(abs(lane-1.79)-.78+(textureA-.5)*.24);
      float streak=1.-smoothstep(.043,.49,wear);
      float edge=smoothstep(3.13,5.82,lane+.37*textureA);
      if(roadSurface){
        float sealNoise=gcNoise(p*vec2(.217,.61));
        diffuseColor.rgb*=1.+fade*(.51*(textureA-.5)-.184*streak+.132*(sealNoise-.5)-.13*smoothstep(.72,.76,sealNoise));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.132,.115,.094),edge*fade*(.17+.28*textureA));
      }else{
        float chips=smoothstep(.59,.83,.26*textureA+.31*grain+.43*gcNoise(p*16.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.059,.062,.066),fade*(.07+.156*streak+.66*chips));
      }
    }
    if(distance(vColor.rgb,vec3(.41788,.38133,.30947))<.008){
      vec2 grid=p*vec2(2.5,2.5);
      float joint=min(abs(fract(grid.x)-.5),abs(fract(grid.y)-.5));
      float seam=(1.-smoothstep(.009,.027,joint))*(1.-smoothstep(.04,.44,length(fwidth(grid))));
      diffuseColor.rgb*=1.+fade*(.11*(hash2(floor(grid+.5))-.62)+.15*(grain-.5)-.29*seam);
    }
  }
  if((roadSurface||mark)&&p.x> -39.&&p.x<30.){
    float lane=p.y>8.&&p.x<4.?p.x+3.26+.269*(p.y-20.)+.0024*pow(max(p.y-44.,0.),2.):p.x<0.?p.y+9.87-.0125*pow(max(p.x+26.,0.),2.):.819*(p.y-.716*p.x+6.5);
    float jitter=.34*gcNoise(p*.59)+.47*gcNoise(p*.16)+.19*grain;
    float sweep=mix(abs(length(p)-6.19),abs(abs(lane)-1.81),smoothstep(7.5,12.,length(p)));
    float dark=1.-smoothstep(.064,.49,abs(sweep-.79+.14*(jitter-.5)));
    float stain=.25*gcNoise(p*.14)+.49*gcNoise(p*.72)+.26*grain;
    float fade=smoothstep(-36.,-26.,p.x)*(1.-smoothstep(21.,29.,p.x))*(1.-smoothstep(52.,62.,p.y));
    if(roadSurface){
      float seal=smoothstep(.71,.81,stain);
      float shoulder=smoothstep(3.,4.7,abs(lane))*smoothstep(10.,17.,length(p));
      diffuseColor.rgb*=1.+fade*(.38*(jitter-.51)-.15*dark-.16*seal+.22*(stain-.48));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.109,.092,.073),shoulder*fade*(.12+.32*grain));
    }else{
      float loss=smoothstep(.61,.86,.27*stain+.32*grain+.41*gcNoise(p*17.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.086,.08,.072),fade*(.07+.15*dark+.61*loss));
    }
  }
  if(distance(vColor.rgb,vec3(.52099,.27890,.19120))<.009 ||distance(vColor.rgb,vec3(.41788,.38133,.30947))<.008){
    vec2 g=mat2(.798,-.603,.603,.798)*p*vec2(2.49,3.98);
    float cut=min(abs(fract(g.x)-.5),abs(fract(g.y)-.5));
    float seam=(1.-smoothstep(.02,.068,cut))*(1.-smoothstep(.068,.6,length(fwidth(g))));
    diffuseColor.rgb*=.79+.25*hash2(floor(g+.5))+.17*gcNoise(p*2.)-.28*seam;
  }
 }
`;
const plazaBeds = planting.map(pave);
// The two narrow aprons continue behind the kerb ribbons on the outer
// sides of the short crossings. Leave clearance for their sloping lips.
const letterBoxApron = pave([
  [-276.28, -21.04],
  [-272.79, -28.76],
  [-272.21, -25.83],
  [-270.39, -20.71],
  // Keep the infill behind the sloping kerb on both tracks.
  [-269.75, -16.55],
  [-272.42, -13.68],
  [-273.47, -15.58],
  [-275.37, -19.72],
]);
const playApron = pave([
  [-249.27, 4.07],
  [-245.23, 0.52],
  [-242.79, -2.14],
  [-239.69, -5.24],
  [-235.91, -3.02],
  [-234.8, -1.15],
  [-245.33, 4.81],
]);
const barryPaving = [ridgeFoot, courtFoot, cornerFoot].map(pave);
const cornerPaving = pave(reinaApron),
  play = pave(playGround),
  garden = pave(palmBed),
  slope = pave(hillside);
const entrances = aisleEnds.map(pave);
const deck = pave(pilarBoundary);
const parkingPaving = bayFloors.map(pave);
const southPaving = southAprons.map(pave);
const eastPaving = pave(curbCourses[0].fill.slice(0, -1));
// Close the wedge between the two kerb ribbons behind the landing.
// Keep the fill below the lowered lip and the two sloped shoulders.
const outerRamp = parkingRamps[0];
const inset = (p: Pair): Pair => [
  p[0] - 1.36 * Math.sin(outerRamp.centre.yaw),
  p[1] + 1.36 * Math.cos(outerRamp.centre.yaw),
];
const streetEnd = pave([
  ...entryEdge,
  outerRamp.rim[0],
  inset(outerRamp.rim[0]),
  inset(outerRamp.rim.at(-1)!),
]);
function pave(points: Pair[]) {
  const start = Math.floor(Math.min(...points.map(([x]) => x)));
  const end = Math.ceil(Math.max(...points.map(([x]) => x)));
  return penichetDeck(points, start, (end - start) * 2 + 1);
}
// Seat the raised fill within the kerb cap. At this easting the
// float32 deck vertices can otherwise cross the tyre boundary by mm.
function raised(loop: Pair[]) {
  const n = loop.length - 1;
  const inner = loop.slice(0, n).map(([x, z], i): Pair => {
    const a = loop[(i + n - 1) % n],
      b = loop[i + 1],
      u = b[1] - a[1],
      v = a[0] - b[0],
      scale = 0.056 / Math.hypot(u, v);
    return [x + scale * u, z + scale * v];
  });
  return pave(inner);
}
// Fill the block, splitter and triangular forecourt behind the kerb caps.
const forecourts = [
  pave([...outerEdge.slice(6, -1), [72, 72.6], [78.9, 71.8], [84.92, 64.9]]),
  pave([...banks[2], [64.87, 81.97], [66.72, 77.31]]),
  pave([...banks[3]]),
  pave([
    ...banks[4].slice(6, 16),
    [-6.78, 56.84],
    [-3.73, 58.74],
    [1.26, 57.16],
  ]),
];
const divider = raised(radaDivider),
  refuge = raised(reinaIsland),
  estate = raised(mercedesGarden),
  platform = raised(stopIsland);
const plaza = pave([
  [-4.25, -14.86],
  [-3.04, -20.56],
  [7.54, -25.87],
  [8.65, -26.04],
  [24.52, -15.08],
  [20.33, -13.31],
  [29.87, -6.22],
  [35.54, -2.04],
  [37.05, -2.53],
  [40.8, 1.3],
  [46, 4.35],
  [51.4, 8.48],
  [60.13, 15.43],
  [64.37, 16.93],
  [67.42, 20.47],
  [72.61, 24.7],
  [78.9, 28.72],
  byLastRoof(9.8, -3.18),
  byLastRoof(13.45, -1.62),
  byLastRoof(17, parkApron[0]),
  byLastRoof(-9.8, parkApron[0]),
  [41.39, 12.28],
  [27.21, 1.15],
  [10.61, -8.22],
  [5.01, -11.22],
  [-4.67, -14.5],
]);
const promenade = pave([
  [24, -1.7],
  byLastRoof(-9.8, parkApron[0]),
  byLastRoof(17, parkApron[0]),
  paseo(-11, -8.97),
  paseo(-3, -9.05),
  paseo(5.1, -8.95),
  paseo(9, -9.08),
  paseo(13, -8.7),
  paseo(19, -8.85),
  paseo(25, -8.8),
  paseo(29.5, -8.94),
  paseoJoin(-8.1),
  // Join the existing kerb from behind. Its cap extends 1.79 m
  // towards the garden. Keep the apron beneath the last 20 cm.
  paseoJoin(-4.68),
  ...parkEdge
    .slice(3, -1)
    .reverse()
    .map(([x, z]): Pair => [
      x + 1.57 * Math.sin(0.624),
      z - 1.57 * Math.cos(0.624),
    ]),
  [51, 24.65],
  [34.36, 12.6],
  [26.9, 7.32],
  [24.57, 5.36],
]);
const island = raised(entryIsland);
const earth = pave(bankOutline);
const patch = pave([
  [-158.71, -1.69],
  [-115, -2.36],
  [-105.2, -2.43],
  [-74, -2.71],
  [-53, -1.92],
  [-44, -0.81],
  [-21, -0.45],
  [-14.45, 1.41],
  [-10.14, 5.2],
  [-9.47, 10.46],
  [-9.88, 18.42],
  [-12.54, 30.23],
  [-19.74, 58.2],
  [-38, 45.62],
  [-65, 26.15],
  [-93.6, 21.5],
  [-99.2, 22.86],
  [-102.6, 27.28],
  [-109.1, 29.03],
  [-112.51, 37.7],
  [-129.8, 36.64],
  [-132.45, 39.16],
  [-146.52, 32.09],
  [-155.7, 31.43],
  [-157.3, 25.9],
  [-163.9, 22.86],
  [-164.8, 12.95],
]);
const apron = pave([
  [-109.84, -82.47],
  [-107.63, -82.49],
  [-81.4, -46.61],
  [-66.13, -26.2],
  [-61.03, -19.05],
  [-105.1, -19.05],
  [-107.71, -21.2],
]);
const approach = pave([
  [-107.47, -35.23],
  [-93.21, -39.73],
  [-82.19, -45.31],
  [-80.09, -42.14],
  [-91.63, -36.81],
  [-107.41, -32.22],
]);
const bays: { a: Pair; b: Pair; width: number }[] = [];
for (const x of [-22.79]) {
  bays.push(
    { a: [x, -15.39], b: [x, -13.43], width: 0.143 },
    { a: [x - 0.27, -13.43], b: [x + 0.27, -13.43], width: 0.127 },
  );
}
export function pilarScene(
  b: Batch,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  road: number,
  group: T.Group,
  quality: number,
  sway: T.Uniform<T.Vector3>,
) {
  const own = (u: number, v: number) => inside(u + 46365.48, v + 10128.6);
  const pos = (u: number, v: number, h = 0): V => {
    const { x, z } = pilarPoint(u, v);
    return [x, net.height(x, z) + h, z];
  };
  // Limit interpolation error over the change in slope at the three throats.
  function surface(rows: typeof deck, color: number, h = 0) {
    const point =
      rows === estate
        ? (x: number, z: number) => pos(x, z, gardenLevel(x, z))
        : rows === platform
          ? (x: number, z: number) => pos(x, z, platformLevel(x, z))
          : rows === letterBoxApron || rows === playApron
            ? (x: number, z: number) => {
                const w = plazaWalks[rows === letterBoxApron ? 0 : 1];
                const dx = x + 46365.48 - w.axis.x,
                  dz = z + 10128.6 - w.axis.z;
                const c = Math.cos(w.axis.yaw),
                  s = Math.sin(w.axis.yaw);
                const d = Math.max(0, dz * c - dx * s - w.half);
                return pos(
                  x,
                  z,
                  reinaSlab(Math.abs(dx * c + dz * s), d) - 0.008,
                );
              }
            : pos;
    for (const { a, b: end, l, L, r, R } of rows) {
      if (!own((a + end) * 0.5, (l + L + r + R) * 0.25)) continue;
      // A nearly north-south edge can change station by more than ten
      // metres within one 50 cm strip. Slice it at the exact intersections
      // with the transverse grid, instead of building long, steep triangles.
      if (
        (a < -106 || a > 0) &&
        Math.max(Math.abs(L - l), Math.abs(R - r)) > 1.2
      ) {
        const rows = [l, L, r, R];
        for (
          let q = Math.floor(Math.min(l, L) * 2) * 0.5 + 0.5;
          q < Math.max(r, R);
          q += 0.5
        )
          rows.push(q);
        rows.sort((a, b) => a - b);
        let left: V | undefined,
          right: V | undefined,
          prev = -Infinity;
        for (const z of rows) {
          if (z === prev) continue;
          const t0 = Math.max(
            l > z ? (l - z) / (l - L) : 0,
            r < z ? (z - r) / (R - r) : 0,
          );
          const t1 = Math.min(
            L > z ? (z - l) / (L - l) : 1,
            R < z ? (r - z) / (r - R) : 1,
          );
          const A = point(a + (end - a) * t0, z, h),
            B = point(a + (end - a) * t1, z, h);
          if (left && right) b.quad(left, right, B, A, color);
          left = A;
          right = B;
          prev = z;
        }
        continue;
      }

      let x = point(a, l, h),
        y = point(end, L, h);
      for (
        let j = Math.floor(Math.min(l, L) * 2) + 1;
        j <= Math.ceil(Math.max(r, R) * 2);
        j++
      ) {
        const X = point(a, Math.max(l, Math.min(j * 0.5, r)), h),
          Y = point(end, Math.max(L, Math.min(j * 0.5, R)), h);
        b.quad(x, y, Y, X, color);
        x = X;
        y = Y;
      }
    }
  }
  surface(deck, road);
  // Both aisles and their link lie inside a single 160 m sector.
  if (inside(parkingWalks[0].axis.x, parkingWalks[0].axis.z)) {
    for (const walk of parkingWalks)
      surface(pave(parkingDeck(net, walk)), road);
    surface(pave(parkingLink), 0xaaa18f, linkLift);
    surface(streetEnd, 0xada698, 0.12);
    // Return the two open ends of the street island down to the bank.
    for (const [a, c] of [
      [entryEdge.at(-1)!, outerRamp.rim[0]],
      [inset(outerRamp.rim.at(-1)!), entryEdge[0]],
    ]) {
      const n = Math.ceil(Math.hypot(a[0] - c[0], a[1] - c[1]) / 0.32);
      const edge = (i: number, h: number) =>
        pos(blend(a[0], c[0], i / n), blend(a[1], c[1], i / n), h);
      for (let j = 0; j < n; j++)
        b.quad(
          edge(j, -0.68),
          edge(j + 1, -0.68),
          edge(j + 1, 0.121),
          edge(j, 0.121),
          0x847966,
        );
    }
  }
  for (const bay of parkingPaving) surface(bay, road, -0.006);
  for (const apron of southPaving) surface(apron, road, -0.012);
  const innerStart = b.xyz.length;
  surface(eastPaving, 0xaaa79f, bayLip);
  for (let i = innerStart; i < b.xyz.length; i += 3) {
    const [u, q] = innerPaving(b.xyz[i] - 46365.48, b.xyz[i + 2] - 10128.6);
    b.pavement.add(i, i + 3, -2, u, q);
  }
  // Keep the wear pattern continuous on the two lanes through the bend.
  let station = 0;
  for (const [j, { a, b: end }] of bendPaint.entries()) {
    const last = station;
    station += Math.hypot(end[0] - a[0], end[1] - a[1]);
    if (!own((a[0] + end[0]) * 0.5, (a[1] + end[1]) * 0.5)) continue;
    const sample = (i: number, k: number) => {
      const [x, z] = bendRim[i],
        [u, v] = bendInside[i];
      return pos(blend(x, u, k / 6), blend(z, v, k / 6));
    };
    for (let k = 0; k < 6; k++) {
      b.quad(
        sample(j, k),
        sample(j + 1, k),
        sample(j + 1, k + 1),
        sample(j, k + 1),
        road,
      );
      b.pavement.lane(
        b.xyz.length,
        3.12,
        last,
        station,
        k * 1.04,
        (k + 1) * 1.04,
      );
    }
  }
  // Continue the park promenade across the sector seam. Sample the
  // crossfall under each course of paving and close the bank behind it.
  // At exactly 3.12 m an ulp can switch the height sampler from
  // asphalt to verge. Take the slab height just inside the paving.
  const rimTop = (rim: Pair[], j: number): V => {
    const [x, z] = rim[j];
    if (rim !== bendRim) return pos(x, z, bayLip);
    const [r, s] = bendBack[j];
    const y = pos(blend(x, r, 0.002), blend(z, s, 0.002), bayLip)[1];
    return [46365.48 + x, y, 10128.6 + z];
  };
  // Measure along the kerb, including spans owned by another sector.
  // The promenade narrows at its northern end. Project real metres from
  // the lip rather than squeezing the last few courses to fit the taper.
  let run = 0;
  for (let i = 1; i < bendRim.length; i++) {
    const [a, c] = bendRim[i - 1],
      [x, z] = bendRim[i],
      [h, l] = bendBack[i - 1],
      [u, v] = bendBack[i];
    const start = run;
    run += Math.hypot(x - a, z - c);
    if (!own((a + u) / 2, (c + v) / 2)) continue;
    const tile = (j: number, k: number, h = bayLip) => {
      const [x, z] = bendRim[j],
        [r, s] = bendBack[j];
      return pos(blend(x, r, k / 10), blend(z, s, k / 10), h);
    };
    const d = -Math.hypot(h - a, l - c) / 10,
      D = -Math.hypot(u - x, v - z) / 10;
    const startCourse = (j: number) => pos(...curbCourses[1].fill[j], bayLip);
    let p = startCourse(i - 1),
      q = startCourse(i);
    for (let k = 1; k <= 10; k++) {
      const r = tile(i - 1, k),
        s = tile(i, k);
      const from = b.xyz.length;
      b.quad(p, q, s, r, k === 10 ? 0xbeb39f : 0xada798);
      if (b.xyz.length === from + 18)
        b.pavement.panel(
          b.xyz.length,
          -2,
          start,
          run,
          k === 1 ? -overlapStart : (k - 1) * d,
          k === 1 ? -overlapStart : (k - 1) * D,
          k * d,
          k * D,
        );
      p = r;
      q = s;
    }
    b.quad(p, q, tile(i, 10, -0.72), tile(i - 1, 10, -0.72), 0x897d6d);
  }
  for (const { rim, offsets } of curbCourses) {
    let edgeStation = 0;
    for (let i = 1; i < rim.length; i++) {
      const [x, z] = rim[i - 1],
        [u, v] = rim[i];
      const start = edgeStation;
      const length = Math.hypot(u - x, v - z);
      edgeStation += length;
      if (!own((x + u) * 0.5, (z + v) * 0.5)) continue;
      const cap = (j: number, width: number) => {
        if (width === 0) {
          const edge = rimTop(rim, j);
          edge[1] -= bevelDrop;
          return edge;
        }
        const [dx, dz] = offsets[j];
        return pos(
          rim[j][0] + dx * width,
          rim[j][1] + dz * width,
          bayLip + (width === capWidth ? 0.002 : 0.01),
        );
      };
      const face = b.xyz.length;
      b.quad(
        pos(x, z, -0.06),
        pos(u, v, -0.06),
        cap(i, 0),
        cap(i - 1, 0),
        0x897f71,
      );
      b.pavement.kerb(
        face,
        b.xyz.length,
        start,
        edgeStation,
        -bayLip - 0.06 + bevelDrop,
        0,
        true,
      );
      // Reuse the two top strips for a chamfer and the flat coping.
      for (const k of [0, bevelWidth]) {
        const finish = k === 0 ? bevelWidth : capWidth;
        const top = b.xyz.length;
        b.quad(
          cap(i - 1, k),
          cap(i, k),
          cap(i, finish),
          cap(i - 1, finish),
          0xc9bea8,
        );
        b.pavement.kerb(top, b.xyz.length, start, edgeStation, k, finish, true);
      }
    }
  }
  for (const loop of bayKerbs) {
    const n = loop.length - 1;
    for (let i = 0; i < n; i++) {
      const a = loop[i],
        c = loop[i + 1];
      if (!own((a[0] + c[0]) / 2, (a[1] + c[1]) / 2)) continue;
      b.quad(
        pos(...a, -0.05),
        pos(...c, -0.05),
        pos(...c, bayLip),
        pos(...a, bayLip),
        0x837b70,
      );
      if (i < n / 2 - 1)
        b.quad(
          pos(...a, bayLip),
          pos(...c, bayLip),
          pos(...loop[n - 2 - i], bayLip),
          pos(...loop[n - 1 - i], bayLip),
          i % 2 ? 0xb5ab9b : 0xc2b7a5,
        );
    }
  }
  for (const entry of entrances) surface(entry, road);
  surface(cornerPaving, 0xb2a898, 0.098);
  for (const paving of barryPaving) surface(paving, 0xada698, 0.123);
  ridgeWall(props, own, pos, posts, quality);
  surface(letterBoxApron, 0xada698);
  surface(playApron, 0xada698);
  surface(play, 0x503d46, 0.154);
  surface(garden, 0x76693d, 0.149);
  surface(slope, 0x85684e, 0.022);
  reinaPark(props, own, pos, quality);
  plazaFurniture(props, own, pos, posts, quality);
  for (const [i, bed] of plazaBeds.entries())
    surface(
      bed,
      [0xc7baa7, 0x77633e, 0x7d7548, 0x6a6541][i],
      i ? 0.122 : 0.103,
    );
  paintCourt(b, own, pos);
  surface(divider, 0xada698, 0.129);
  surface(refuge, 0xada698, 0.129);
  surface(estate, 0x806444);
  gardenPlanting(props, own, pos, quality);
  surface(platform, 0xada698, 0.129);
  for (const apron of forecourts) surface(apron, 0xada698, 0.129);
  surface(plaza, 0xbf9079, 0.116);
  surface(promenade, 0xada698, 0.129);
  surface(island, 0x76633d, 0.121);
  parkDetail(b, own, pos);
  frameScene(
    props,
    own,
    pos,
    ([x, , z]) => posts.push({ x, z, radius: 0.16 }),
    quality,
  );
  if (quality > 0)
    for (const [x, z] of [
      [-0.52, -18.95],
      [7.95, -21.65],
      [14.58, -16.48],
      [26.3, -9.41],
      [11.76, -7.31],
      [15.91, -4.76],
      [19.62, -1.6],
      [25.42, 2.1],
      [44.62, 17],
      [50.62, 21.3],
      [57.72, 25.8],
      [65.22, 31.5],
      [70.22, 35.6],
      [76.92, 40.4],
      ...parkPalms.slice(4).map(([x, z]) => [x, z]),
      ...aisleTrees,
    ]) {
      if (own(x, z))
        treeWell(
          b,
          net,
          46365.48 + x,
          10128.6 + z,
          false,
          0.812,
          0.584,
          0.64,
          () => 0.017,
        );
    }
  for (const row of earth) {
    const { a, b: end, l, L, r, R } = row;
    if (!own((a + end) * 0.5, (l + L + r + R) * 0.25)) continue;
    const count = Math.ceil(Math.max(r - l, R - L) / 1.6);
    let x = pos(a, l, -0.035),
      y = pos(end, L, -0.035);
    for (let i = 1; i <= count; i++) {
      const X = pos(a, l + ((r - l) * i) / count, -0.035),
        Y = pos(end, L + ((R - L) * i) / count, -0.035);
      b.quad(x, y, Y, X, 0x7e725b);
      x = X;
      y = Y;
    }
  }
  pilarCourt(props, own, pos, quality);
  surface(apron, 0x73706c, 0.018);
  surface(approach, 0xa69b85, 0.049);
  surface(patch, 0x7e725b, 0.006);
  paintStrokes(b, pos, own, pilarMarks);
  paintStrokes(b, pos, own, bays);
  for (const [k, line] of pilarRims.entries()) {
    const ramp = parkingRim(k);
    const normal = (a: Pair, b: Pair) => {
      const x = b[0] - a[0],
        z = b[1] - a[1],
        l = Math.hypot(x, z);
      return [z / l, -x / l];
    };
    const corners = line.map(([x, z], i) => {
      const [u, v] = normal(line[Math.max(0, i - 1)], line[Math.max(1, i)]),
        [U, V] = normal(
          line[Math.min(line.length - 2, i)],
          line[Math.min(line.length - 1, i + 1)],
        );
      const d = Math.max(1.09, 1 + u * U + v * V);
      let depth = k === 0 ? 2.79 : k === 1 ? 3.62 : k === 3 ? 1.86 : 1.75;
      if (k === 6) depth = 0.42;
      if (k === 16 && x > 81) depth = Math.min(2.26, 0.34 + (x - 81) * 0.33);
      if (k === 16 && x > 105) {
        const u = (x - 106.62) * 0.812 + (z - 71.2) * 0.584;
        depth = Math.max(0.39, Math.min(2.26, 2.26 - (u - 1.94) * 1.06));
      }
      // The island now has its own infill. A full-width strip on this
      // side would cover the lowered part of the opposite landing.
      if (k === 17) depth = 0.46;
      if (k === 18) depth = 0.24;
      if (ramp) depth = ramp.depth;
      if ((k === 16 && x <= 81) || (k === 2 && x > 9) || (k === 3 && x > 3.45))
        depth = 0.34;
      if (k === 1 && x > 23) depth = 1.79;
      if (k === 7) depth = 2.58;
      if (k === 8) depth = 2.19;
      if (k === 9) depth = 2.86;
      if (k === 8 && x < -244 && z < -6 && z > -38) depth = 1.3;
      if (k === 12) depth = 2.85;
      if (k === 15) depth = gardenPath(x, z);
      if (k === 10) depth = 0.22;
      if (k === 11) depth = reinaLand(x, z) < 2.13 ? 1.26 : 0.26;
      if (k === 5) depth = z < -73 ? 2.16 : 1.75;
      if (k === 1 && z < -26) depth = 1.27;
      if (k === 0 && x < -109) depth = 1.82;
      if (k === 0 && x > 87 && z > 49) depth = 1.79;
      if (k === 2 && x < 7.6 && z > 10.23) depth = 1.36;
      // Square the last slab to the new cross-section. Extending
      // the incoming tangent would overlap the first row of tiles.
      if (k === 1 && i === line.length - 1) {
        const corner = (s: number, h = 0) =>
          pos(...paseoJoin(-3.12 - s), bayLip + h);
        return { corner, depth };
      }
      const corner = (s: number, h = 0) =>
        pos(
          x + ((u + U) * s) / d,
          z + ((v + V) * s) / d,
          pilarSlab(x, z, Math.max(0, s), ramp) + h,
        );
      return { corner, depth };
    });
    let running = 0;
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j];
      running += Math.hypot(x - u, z - v);
      if (!own((x + u) / 2, (z + v) / 2)) continue;
      const landing = ramp
        ? Math.abs(parkingStation(ramp, (x + u) / 2, (z + v) / 2)) < 1.2
        : pilarLanding((x + u) / 2, (z + v) / 2) < (k >= 7 ? 1.9 : 1.86);
      const { corner: a, depth: d } = corners[j - 1],
        { corner: c, depth: D } = corners[j];
      b.quad(
        a(0.004, -0.32),
        c(0.004, -0.32),
        c(0.004, -0.018),
        a(0.004, -0.018),
        0x72685b,
      );
      // In the two short aisles the feet can land within a centimetre
      // of the lip. Use the flat top right up to its vertical face.
      const toe = ramp ? 0.007 : 0.033;
      b.quad(a(0.004, -0.018), c(0.004, -0.018), c(toe), a(toe), 0xd6cdbd);
      b.quad(
        a(toe),
        c(toe),
        c(0.194),
        a(0.194),
        Math.floor(running / 0.81) % 2 ? 0xb7af9f : 0xc2b7a5,
      );
      b.quad(a(0.194), c(0.194), c(0.23), a(0.23), 0x756f60);
      const divisions = ramp ? 10 : 5;
      if (ramp && (j === 1 || j === line.length - 1)) {
        const end = j === 1 ? a : c;
        const stations = [
          toe,
          0.194,
          ...Array.from(
            { length: divisions + 1 },
            (_, i) => 0.23 + ((ramp.depth - 0.23) * i) / divisions,
          ),
        ];
        if (j === 1) stations.reverse();
        for (let i = 1; i < stations.length; i++) {
          const from = stations[i - 1],
            to = stations[i];
          b.quad(
            end(from, -0.82),
            end(to, -0.82),
            end(to),
            end(from),
            0x847966,
          );
        }
      }
      for (let i = 0; i < divisions; i++) {
        const l = 0.23 + ((d - 0.23) * i) / divisions,
          L = 0.23 + ((D - 0.23) * i) / divisions;
        b.quad(
          a(l),
          c(L),
          c(L + (D - 0.23) / divisions),
          a(l + (d - 0.23) / divisions),
          landing && i === 0
            ? 0xb47c63
            : k === 1 && x > 12
              ? 0xaaa79f
              : 0xada698,
        );
      }
      // Keep warning studs on the same ruled surface as the sloped landing.
      if (quality > 0 && landing) {
        const f = (t: number, s: number, h = 0): V => {
          const edge = (g: typeof a, w: number) => {
            const r = g(0.23),
              q = g(0.23 + (w - 0.23) / divisions);
            return r.map((v, j) => v + (q[j] - v) * s + h * (j === 1 ? 1 : 0));
          };
          const A = edge(a, d),
            B = edge(c, D);
          return A.map((v, j) => v + (B[j] - v) * t) as V;
        };
        for (let l = 0; l < 4; l++)
          for (let m = 0; m < 3; m++) {
            const t = (l + 0.5) / 4,
              s = (m + 0.5) / 3,
              top = f(t, s, 0.012);
            const ring = [
              f(t - 0.068, s),
              f(t, s - 0.07),
              f(t + 0.068, s),
              f(t, s + 0.07),
            ];
            for (let j = 0; j < 4; j++)
              props.tri(ring[j], ring[(j + 1) % 4], top, 0xd39876);
          }
      }
      // The stop is one closed platform. Its ramp ribbons meet the
      // infill, so their inner edge cannot have an exposed vertical face.
      if (k !== 11) b.quad(a(d), c(D), c(D, -0.51), a(d, -0.51), 0x847966);
      // Asphalt-coloured drainage channel. Keep it within the kerb.
      if (!ramp && (k !== 2 || z < 9 || x > 10)) {
        b.quad(
          a(-0.23, 0.014 - pilarSlab(x, z, 0)),
          c(-0.23, 0.014 - pilarSlab(u, v, 0)),
          c(0.012, 0.01 - pilarSlab(u, v, 0)),
          a(0.012, 0.01 - pilarSlab(x, z, 0)),
          0x555351,
        );
      }
    }
  }
  for (const [u, v, a] of [
    [-282.81, -59.77, 2.11],
    [-249.21, -65.13, 0.87],
    [-232.64, -15.58, 1.58],
    [-204.98, -15.7, 1.58],
    [-256.47, -23.16, 2.43],
    [-242.6, -16.73, 1.56],
    [-260.72, -6.11, -1.23],
    [-297.82, 17.45, 0.42],
    [-302.1, 50.2, 0],
    [-280.82, 78.64, -2.61],
    [-271.6, 107.32, 0.08],
    [...southPoint(18.9, -11.55), 0.38],
    [...southPoint(-5.4, -11.6), 0.65],
    [...southPoint(6.7, 6.78), -2.49],
    [...hillPoint(-4.72, 8.05), -2.49],
    [...bendPoint(12.87, 8.13), -2.35],
    [...straightPoint(4.85, 8.07), -2.35],
    [...straightPoint(35.4, 8.17), -2.35],
    [...mercedesPoint(599, 909), 1.53],
    [...mercedesPoint(371, 1019), 0.24],
    [...mercedesPoint(620, 1336), -2.46],
    [...mercedesPoint(744, 1174), -2.49],
    [-269.93, 66.94, 0.37],
    [-242.53, 49.12, -2.16],
    [-178.26, -15.72, 1.56],
    [-236.32, 31.42, 0.97],
    [-213.05, 15.1, 0.95],
    [-194.42, 16.62, -2.16],
    [-146.79, -15.58, 1.56],
    [-109.19, -24.28, 3.09],
    [-110.19, -48.12, 3.09],
    [-111.37, -80.41, 3.09],
    [...radaIslands[0], 1.53],
    [...radaIslands[1], -1.62],
    [-59.14, -16.31, 1.58],
    [-41.96, -2.54, -1.63],
    [-1.11, -10.04, 1.86],
    [-9.26, 23.44, -0.24],
    [4.63, 12.12, 3.14],
    [22.48, 13.71, -1.03],
    [...aislePoint(19.2, -1.34), 2.49],
    [...aislePoint(39, -1.19), 2.49],
    [...aislePoint(58.86, -1.17), 2.49],
    [...aislePoint(78.8, -1.13), 2.49],
    [...paseo(-6.77, -4.91), 2.195],
    [...aislePoint(47.3, -13.41), -0.88],
    [...aislePoint(71.3, -15.58), -0.88],
    [-26.18, -15.91, 1.58],
    [-15.49, 49.84, 0.22],
  ]) {
    if (!own(u, v)) continue;
    const [x, y, z] = pos(u, v, 0.134);
    streetPole(
      props,
      (d, h, t = 0) => [
        x + d * Math.cos(a) - t * Math.sin(a),
        y + h,
        z + d * Math.sin(a) + t * Math.cos(a),
      ],
      3.3,
      8.48,
      0.105,
    );
    posts.push({ x, z, radius: 0.1, fixture: "lamp" });
  }
  const palms: Parameters<typeof buildPalms>[2] = [];
  for (const [i, [u, v, h, radius]] of parkPalms.entries()) {
    if (!own(u, v)) continue;
    const [x, y, z] = pos(u, v);
    palms.push({
      node: -7100 - i,
      x,
      y: y - 0.06,
      z,
      estimate: { height: h, radius },
    });
    posts.push({ x, z, radius: 0.14 + radius * 0.029 });
  }
  buildPalms(group, props, palms, quality, sway);
  // Small clumps leave clear sight lines over the descending park.
  let seed = 2179;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let j = 0; j < 398; j++) {
    const u = rand() * 113 - 33,
      v =
        -6.1 -
        rand() * 38 +
        (u > 44 ? rand() * Math.min(28, 0.72 * u - 28) : 0);
    const h = 0.29 + rand() * 0.84;
    if (
      !own(u, v) ||
      (u > 16 && Math.abs(v - bankZ(u)) < 2.1) ||
      (u > -8 && u < 25 && v > -32.5) ||
      (u <= -8 && v > -20.2) ||
      (u >= 25 && v > 0.72 * u - 30.8)
    )
      continue;
    const [x, y, z] = pos(u, v);
    const count = quality > 0 ? 18 : 8;
    for (let i = 0; i < count; i++) {
      const a = 2.399 * i + u,
        c = Math.cos(a),
        s = Math.sin(a),
        l = h * (0.36 + (0.74 * i) / count);
      const tip = h * (1.12 - (0.69 * i) / count);
      const p = (t: number, d: number): V => [
        x + l * t * c + s * d,
        y - 0.13 + tip * t + 0.31 * h * Math.sin(Math.PI * t),
        z + l * t * s - c * d,
      ];
      const col = [0x747439, 0x84834a, 0x52654a, 0x697149, 0x374733][
        (j + i) % 5
      ];
      props.tri(p(0, 0), p(0.41, 0.1 * h), p(0.41, -0.1 * h), col);
      props.tri(
        p(0.41, 0.1 * h),
        p(1, 0),
        p(0.41, -0.1 * h),
        i % 4 ? col : 0x999451,
      );
    }
  }
  // Low dark stone border of the triangular footprint.
  for (const [x, z, u, v] of [
    [-42, 4, -18.48, 4],
    [-18.48, 4, -14.8, 11],
    [-14.8, 11, -22.11, 38.91],
    [-22.11, 38.91, -25, 46],
  ]) {
    const l = Math.hypot(u - x, v - z),
      c = (u - x) / l,
      s = (v - z) / l;
    const n = Math.ceil(l / 0.84);
    for (let j = 0; j < n; j++) {
      const left = (j * l) / n,
        right = ((j + 1) * l) / n;
      if (!own(x + left * c, z + left * s)) continue;
      const pt = (t: number, d: number, h: number) =>
        pos(x + t * c - d * s, z + t * s + d * c, h);
      for (const d of [0, 0.28])
        for (let k = 0; k < 3; k++) {
          const C = k * 0.232;
          props.quad(
            pt(left, d, C - 0.09),
            pt(right, d, C - 0.09),
            pt(right, d, C + 0.14),
            pt(left, d, C + 0.14),
            [0x675a4e, 0x766858, 0x726459, 0x5e5952][(j * 3 + k) % 4],
          );
        }
      props.quad(
        pt(left, -0.027, 0.61),
        pt(right, -0.027, 0.61),
        pt(right, 0.307, 0.61),
        pt(left, 0.307, 0.61),
        0xb6a38c,
      );
    }
  }

  // Low scrub along the inside of the stone enclosure. Keep the service
  // projections of the triangular building clear. The individual clumps
  // are procedural and can be dropped on the lowest setting.
  if (quality > 0) {
    for (let i = 0; i < 690; i++) {
      const field = i >= 226;
      const west = i >= 336;
      const u = west
          ? -157 + rand() * 67
          : field
            ? -102 + rand() * 53
            : -44 + rand() * 28,
        v = west
          ? 0.72 + rand() * 27
          : field
            ? 1.64 + rand() * 11.36
            : 4.7 + rand() * 34;
      if (u < -85) {
        const trail =
          1.14 +
          0.005 * Math.max(0, -u - 132) ** 2 +
          0.012 * Math.max(0, u + 120) ** 2;
        if (
          Math.abs(v - trail) < 2 ||
          (u > -122 && Math.abs(v - 11.2 + 0.45 * (u + 106)) < 1.6) ||
          (v > 19 && u > -107)
        )
          continue;
      }
      if (
        !own(u, v) ||
        u > -19 + 0.41 * (v - 4) ||
        u > -15.48 - 0.264 * (v - 11)
      )
        continue;
      if (v > 7.93 && u > -47.5 + 0.56 * (v - 9) && u < -18.4 - 0.27 * (v - 9))
        continue;
      if (v > 23 && u > -27.8 && u < -21.6) continue;
      if (v > 28 && u > -38.6 && u < -29.8) continue;
      const [x, y, z] = pos(u, v);
      const h = field ? 0.18 + rand() ** 2 * 0.63 : 0.29 + rand() ** 2 * 0.91;
      for (let j = 0; j < 21; j++) {
        const a = 2.4 * j + v,
          c = Math.cos(a),
          s = Math.sin(a);
        const w = 0.074 + 0.082 * h,
          radius = h * (0.26 + (0.65 * j) / 21);
        const height = h * (1.12 - (0.72 * j) / 21);
        const tip: V = [x + c * radius, y + height, z + s * radius];
        const p: V = [
          x + 0.55 * c * radius - w * s,
          y + height * 0.83,
          z + 0.55 * s * radius + w * c,
        ];
        const q: V = [
          x + 0.55 * c * radius + w * s,
          y + height * 0.8,
          z + 0.55 * s * radius - w * c,
        ];
        props.tri([x, y - 0.08, z], p, q, 0x444725);
        props.tri(
          p,
          q,
          tip,
          [0x868343, 0x787732, 0x50602c, 0x928052, 0x777043][(j + i) % 5],
        );
      }
    }
  }

  // Three yield faces. Their setback, pole height and finish are estimates.
  for (const [u, v, a] of [
    [4.83, 10.42, -1.278],
    [-11.06, 1.25, 0.737],
    [10.73, -4.96, -2.548],
  ]) {
    if (!own(u, v)) continue;
    const [x, y, z] = pos(u, v, 0.136),
      c = Math.cos(a),
      s = Math.sin(a);
    const f = (t: number, d: number, h: number): V => [
      x + t * c - d * s,
      y + h,
      z + t * s + d * c,
    ];
    props.beam(f(0, 0, -0.18), f(0, 0, 2.79), 0.053, 0x686f74);
    const sign = (t: number, r: number, col: number) =>
      props.tri(
        f(t, -r, 2.56 + r * 0.576),
        f(t, r, 2.56 + r * 0.576),
        f(t, 0, 2.56 - r * 1.155),
        col,
      );
    sign(-0.048, 0.491, 0x8b908e);
    sign(-0.053, 0.466, 0xcd2e23);
    sign(-0.06, 0.332, 0xf5f2e7);
    posts.push({ x, z, radius: 0.061, fixture: "yield" });
  }
}
