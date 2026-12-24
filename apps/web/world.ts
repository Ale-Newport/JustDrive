import {
  entranceMesh,
  entranceType,
  entranceTypes,
  entryShader,
} from "./entrance.ts";
import { asphaltGrain, roadAggregate, sampleAggregate } from "./aggregate.ts";
import { partyWalls } from "./party-walls.ts";
import {
  StreetWalls,
  wallSurface,
  wallUniforms,
  wallVaryings,
  wallVertex,
  frontageSeed,
  wallLayout,
} from "./street-wall.ts";
import { mimosaTrim, mimosaWalk } from "../../core/mimosa.ts";
import {
  mimosaScene,
  mimosaFinish,
  acaciaFinish,
  cocoteroFinish,
  violetaScene,
  nardoScene,
  acaciaScene,
  cocoteroScene,
} from "./mimosa.ts";
import { ojedaScene, ojedaFinish } from "./ojeda.ts";
import { ojedaWays, ojedaTrim, ojedaWalk } from "../../core/ojeda.ts";
import { cityBlocks, ramblasPart } from "../../core/ramblas.ts";
import { ramblasBuilding, ramblasGates, ramblasPlaza } from "./ramblas.ts";
import { juanScene, juanFinish } from "./juan-carlos.ts";
import {
  juanBand,
  juanSignal,
  juanPoint,
  juanTrim,
} from "../../core/juan-carlos.ts";
import { gregorioScene, gregorioFinish } from "./gregorio.ts";
import {
  gregorioTrim,
  gregorioWalks,
  gregorioWays,
} from "../../core/gregorio.ts";
import { insideBuilding } from "../../core/archivero-blocks.ts";
import { archResidence, archCourts } from "./archivero-blocks.ts";
import { archCars } from "../../core/archivero.ts";
import albahacaBank from "../../core/albahaca-talud.json";
import { profesorScene, profesorFinish, profesorSlope } from "./profesor.ts";
import { profesorTrim, profesorWays } from "../../core/profesor-road.ts";
import { islandFinish } from "./valeriano.ts";
import { plazaRoof } from "./barranco.ts";
import { barryCars } from "../../core/barry.ts";
import { plazaCars } from "../../core/barranco.ts";
import { reinaFacade } from "./reina.ts";
import { reinaCars, reinaPoles } from "../../core/reina.ts";
import { radaCars, radaStop } from "../../core/pablo-rada.ts";
import { westYield } from "../../core/pilar-west.ts";
import { roofPart, diegoDeck } from "./diego-roofs.ts";
import { lotCover } from "./barry.ts";
import { pilarScene, pilarFinish } from "./pilar.ts";
import {
  pilarCars,
  pilarTrim,
  pilarPoint,
  donanteStop,
} from "../../core/pilar.ts";
import { penichetScene, penichetFinish, penichetFront } from "./penichet.ts";
import { acaciaCars } from "../../core/acacia.ts";
import { cocoteroCars } from "../../core/cocotero.ts";
import { penichetCars, penichetStop, westCars } from "../../core/penichet.ts";
import { dobleScene, dobleFinish } from "./diego-norte.ts";
import {
  dobleTrim,
  dobleCars,
  doblePoint,
  lip,
} from "../../core/diego-norte.ts";
import {
  StreetLighting,
  streetUniforms,
  streetContribution,
  lensChannel,
  streetLens,
  tunnelLens,
} from "./street-lighting.ts";
import {
  forecourt,
  forecourtBuilding,
  omitService,
  padCars,
} from "../../core/forecourt.ts";
import { buildForecourt, padMaterial, padLight } from "./forecourt.ts";
import { Skylight, nearAtlas, skyShade } from "./skylight.ts";
import { canopyShade } from "./streets.ts";
import {
  farinos,
  farinosClip,
  farinosBars,
  farinosZebras,
  signalMount,
} from "../../core/farinos.ts";
import { buildFarinos, farinosLights, farinosMaterial } from "./farinos.ts";
import {
  eastLip,
  parkAccess,
  signalAccess,
  driveHalfWidth,
  northCentre,
  homeLength,
  westLip,
  southCentre,
  parkEnd,
  approachEnd,
} from "../../core/home.ts";
import { SectorQueue, DepartureWindow } from "./sector-queue.ts";
import {
  pavingLevel,
  upperIndex,
  upperLip,
  upperRoad,
  upperZebra,
} from "../../core/alferez-sur.ts";
import { harald, armIndex, replacedArm, flickWalk } from "../../core/harald.ts";
import { buildHarald, flickShader } from "./harald.ts";
import { buildUpperRoad, upperParking } from "./alferez-sur.ts";
import { upperResidence, upperFinish } from "./hoya-alta.ts";
import { buildPlot, buildUpperPlot, plotShader } from "./hoya-plot.ts";
import { privateFrontage } from "./hoya-private.ts";
import { hoyaAxis } from "./hoya-axis.ts";
import { coversAxis } from "../../core/hoya-axis.ts";
import { podium, upperFloors } from "./ballena.ts";
import { alferezZebras, alferezClip } from "../../core/alferez.ts";
import { alferezParking, buildAlferez, alferezShader } from "./alferez.ts";
import { schoolLot } from "./feria-grounds.ts";
import { feria, feriaClip, feriaZebras } from "../../core/feria.ts";
import { buildFeria, feriaShader } from "./feria.ts";
import {
  ringWays,
  ringArms,
  radius as valerianoRadius,
  outer as valerianoOuter,
} from "../../core/valeriano.ts";
import { radialTrim, radialNodes } from "../../core/radiales.ts";
import { avenuesScene, avenueFacade, avenueShader } from "./avenue.ts";
import {
  avenueEdge,
  avenueTrim,
  crossingAt,
  crossSection,
  splitInfill,
} from "../../core/avenue.ts";
import { eastResidence } from "./central-house.ts";
import { signalHead } from "./lights.ts";
import { signalPlaza, rampWalk } from "./signal-plaza.ts";
import {
  signalPlan,
  slipSignal,
  central,
  setback,
  nearbySignal,
  frame as signalFrame,
} from "../../core/lights.ts";
import {
  centralParking,
  avenueParking,
  radialCars,
  shoppingParking,
} from "../../core/parking.ts";
import { vilelaRender, vilelaPart, vilelaRoof, vilelaFront } from "./vilela.ts";
import { seguraRoof, smallPart } from "./segura.ts";
import { fondosStreet, fondosFacade } from "./fondos.ts";
import { section as fondosSection } from "../../core/fondos.ts";
import { fondosParking } from "../../core/parking.ts";
import {
  westBuilding,
  isWest,
  cemeteryRow,
  frontage as trackFrontage,
  arenaTerrain,
  courts,
} from "./matias.ts";
import { Cyclist } from "./cyclist.ts";
import { type Rider } from "../../core/cycling.ts";
import {
  arenaCrossings,
  arenaWay,
  coordinates as arenaCoords,
  arenaStart,
  arenaEnd,
} from "../../core/matias.ts";
import {
  Glazing,
  windowLight,
  paneVaryings,
  paneVertex,
  blindSlats,
  roomShader,
} from "./facade.ts";
import type { Trunk } from "../../core/contact.ts";
import { eastPatios, sharedStreet } from "./patios.ts";
import {
  terraceCars,
  terraceLink,
  terraceTerrain,
} from "../../core/alferez-terrace.ts";
import { palmFrontage } from "./alferez-terrace.ts";
import { stepElevation } from "../../core/palm-steps.ts";
import { exitCut } from "../../core/mouth-frame.ts";
import { northCars } from "../../core/alferez-norte.ts";
import { northCut, northSurvey } from "../../core/norte-frame.ts";
import { diegoScene, diegoFinish, diegoFront, diegoRoof } from "./diego.ts";
import { miniScene, miniFinish, miniFront } from "./mini.ts";
import { miniTrim, miniCars } from "../../core/mini.ts";
import { paradaSection, paradaCars } from "../../core/parada.ts";
import { stop74, stop76, retailBuilding } from "./parada.ts";
import { diegoCars, diegoSection } from "../../core/diego.ts";
import { serviceScene, serviceTerrain } from "./fondo-saco.ts";
import { sackWay, sackCars, sackEnd } from "../../core/fondo-saco.ts";
import { patioFinish, sportsHall } from "./patio-alto.ts";
import { hillTerrain } from "../../core/graderio.ts";
import { mouthCars } from "../../core/alferez-mouth.ts";
import { forkCars } from "../../core/pirez-fork.ts";
import { palmWay, palmCars } from "../../core/palm-crossing.ts";
import { riseLink } from "../../core/pirez-rise.ts";
import { riseGround } from "./pirez-rise.ts";
import { courtGround, courtResidence } from "./pirez-court.ts";
import { courtLink, courtCars } from "../../core/pirez-court.ts";
import { schoolStreet } from "./school-street.ts";
import { aulagaBank } from "./aulaga-bank.ts";
import { pirezLot } from "./pirez-lot.ts";
import { schoolArea, schoolParking } from "./albahaca.ts";
import { busBays, schoolCrossing } from "../../core/saramago.ts";
import { gardenBuilding, Ponds } from "./ponds.ts";
import { raisedRoad, kerbParking } from "./calming.ts";
import { centre, inJunction } from "../../core/lazaro.ts";
import { buildJunction, lotOccupancy, surroundings } from "./lazaro.ts";
import {
  Pavement,
  pavementCode,
  pavementShader,
  panelShader,
} from "./pavement.ts";
import { distanceCoverage, distanceShader } from "./distance-coverage.ts";
import { roadMaterial } from "../../core/surface.ts";
import { outing, strolling, type Rest } from "../../core/rest-walk.ts";
import {
  routeNear,
  strollerAt,
  Trail,
  type Stroll,
  type Stroller,
} from "../../core/strolls.ts";
import {
  bayWidth,
  measured,
  pavementHeight,
  pavements,
  street,
  StreetField,
  type Cover,
  type StreetCar,
} from "../../core/pavements.ts";
import { crossingGround } from "./street-gait.ts";
import { Crowd } from "./crowd.ts";
import { slopes, slopeSink } from "./embankments.ts";
import { Pedestrian } from "./pedestrian.ts";
import type { Walker } from "../../core/crossing.ts";
import { Skyline, buildingHeight } from "./skyline.ts";
import {
  buildSouth,
  southBuilding,
  southShader,
  southSite,
} from "./hoya-sur.ts";
import { buildPark, parkTerrain } from "./parque.ts";
import parkStripe from "../../core/hoya-crossing.json";
import { bindHomePanel } from "./home-mask.ts";
import {
  sidewalk,
  signalWalk,
  frontage,
  hoyaBlock,
  parkApron,
  roofDetails,
  setback as upperStep,
} from "./hoya.ts";
import {
  boulevard as shoppingRoad,
  mallZebras,
  replacedMall,
} from "../../core/mall.ts";
import { arcade, shopWindow, shoppingCenter, mallIndex } from "./mall.ts";
import { boulevardMaterial, commercialStreet } from "./boulevard.ts";
import { buildVenues, venueId, arenaGlass } from "./venues.ts";
import {
  escaleritas,
  roundWays,
  upperWay,
  radius as roundRadius,
} from "../../core/escaleritas.ts";
import { diaz, diazPost } from "../../core/diaz.ts";
import { buildDiaz, diazLights } from "./diaz.ts";
import { buildEscaleritas } from "./escaleritas.ts";
import rada from "../../core/pablo-rada.json";
import { bankCover } from "./reina-bank.ts";
import { countryRoad, pylons, terrace } from "./tamaraceite.ts";
import { hillside } from "../../core/tamaraceite.ts";
import { approach } from "./ramal.ts";
import { gallery } from "./gc23.ts";
import { bore, lining, outside, type Volume } from "../../core/tunnel.ts";
import type { StreetReflections } from "./reflections.ts";
import { WetReflection, wetRoad } from "./weather.ts";
import { streets, leafTexture } from "./streets.ts";
import { lateralSpace, falla } from "../../core/formation.ts";
import { hoyaBay, offset, type Bay, type Parked } from "../../core/parking.ts";
import * as T from "three";
import { streetBounds } from "./street-bounds.ts";
import { strFromU8 } from "fflate";
import {
  Network,
  sharedWay,
  angle,
  read,
  width,
  lanes,
  rng,
  type Point,
  type Pose,
  clamp,
  distance,
} from "../../core/network.ts";
import {
  applies,
  controlled,
  signalPhase,
  pedestrianPhase,
  resident,
} from "../../core/traffic.ts";
import { dispose } from "./car.ts";
export type V = [number, number, number];
export class Batch {
  constructor(
    private sky?: T.DataTexture,
    private field?: StreetLighting,
  ) {}
  // Wall and street-furniture batches never carry the road or terrain layers.
  architecture = false;
  angledParking = false;
  ovalLights = false;
  wear?: T.DataTexture;
  paint?: T.DataTexture;
  lamps: V[] = [];
  xyz: number[] = [];
  pavement = new Pavement();
  glazing = new Glazing();
  walls = new StreetWalls();
  rgb: number[] = [];
  color = new T.Color();
  cuts?: Volume[];
  overlay?: Batch;
  tri(a: V, b: V, c: V, col: number) {
    // Split only surface geometry that can protrude through the tunnel.
    // The clipped faces remain available to cars travelling above it.
    if (this.cuts?.length) {
      let pieces: V[][] | undefined;
      const hidden: V[][] = [];
      let found = false;
      const left = Math.min(a[0], b[0], c[0]),
        right = Math.max(a[0], b[0], c[0]),
        north = Math.min(a[2], b[2], c[2]),
        south = Math.max(a[2], b[2], c[2]);
      for (const volume of this.cuts) {
        if (
          right < volume.minX ||
          left > volume.maxX ||
          south < volume.minZ ||
          north > volume.maxZ
        )
          continue;
        const contained: V[][] = [];
        pieces = (pieces ?? [[a, b, c]]).flatMap((poly) =>
          outside(poly, volume, contained),
        );
        for (const poly of contained) {
          found = true;
          if (!volume.blocks?.(poly)) hidden.push(poly);
        }
      }
      if (pieces && found) {
        for (const v of pieces)
          for (let k = 2; k < v.length; k++)
            this.face(v[0], v[k - 1], v[k], col);
        for (const v of hidden)
          for (let k = 2; k < v.length; k++)
            this.overlay?.face(v[0], v[k - 1], v[k], col);
        return;
      }
    }
    this.face(a, b, c, col);
  }
  private face(a: V, b: V, c: V, col: number) {
    this.xyz.push(...a, ...b, ...c);
    const { r: red, g, b: blue } = this.color.setHex(col & 0xffffff);
    const r = lensChannel(col, red);
    this.rgb.push(r, g, blue, r, g, blue, r, g, blue);
  }
  quad(a: V, b: V, c: V, d: V, col: number) {
    this.tri(a, b, c, col);
    this.tri(c, d, a, col);
  }
  private inward: number[] = [];
  // The pane UVs and the compact wall attributes follow the direction
  // of the footprint. Preserve that order and orient only the normal
  // used to offset the receiver in the projector and sun shadow maps.
  wallQuad(a: V, b: V, c: V, d: V, col: number, exterior: number) {
    const from = this.xyz.length;
    this.quad(a, b, c, d, col);
    if (exterior <= 0 || from === this.xyz.length) return;
    const intervals = this.inward;
    if (intervals.at(-1) === from)
      intervals[intervals.length - 1] = this.xyz.length;
    else intervals.push(from, this.xyz.length);
  }
  beam(a: V, b: V, r: number, c: number) {
    const [x, y, z] = a,
      [X, Y, Z] = b;
    this.quad([x - r, y, z], [x + r, y, z], [X + r, Y, Z], [X - r, Y, Z], c);
    this.quad([x, y, z - r], [x, y, z + r], [X, Y, Z + r], [X, Y, Z - r], c);
  }
  circle(
    x: number,
    y: number,
    z: number,
    r: number,
    c: number,
    height?: (x: number, z: number) => number,
    sides = 12,
  ) {
    const point = (angle: number): V => {
      const a = x + r * Math.cos(angle),
        b = z + r * Math.sin(angle);
      return [a, height ? height(a, b) - 0.018 : y, b];
    };
    for (let j = 0; j < sides; j++) {
      const u = (j * Math.PI * 2) / sides,
        v = ((j + 1) * Math.PI * 2) / sides;
      this.tri([x, y, z], point(v), point(u), c);
    }
  }
  mesh(
    ortho?: T.Texture,
    wet?: WetReflection,
    landmark = false,
    extended = false,
    shade?: ReturnType<typeof canopyShade>,
    probe?: StreetReflections,
  ) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
    g.computeVertexNormals();
    if (this.inward.length) {
      const normals = g.getAttribute("normal").array;
      for (let j = 0; j < this.inward.length; j += 2)
        for (let i = this.inward[j]; i < this.inward[j + 1]; i++)
          normals[i] = -normals[i];
    }
    const angled = this.angledParking,
      oval = this.ovalLights,
      field = this.field,
      sky = this.sky;
    const paved = this.pavement.bind(g);
    const road =
      !this.architecture || !!(ortho || wet || paved || angled || oval);
    const glazed = this.glazing.bind(g);
    const fronts = this.walls.bind(g);
    const m = new T.Mesh(
      g,
      new T.MeshLambertMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        flatShading: true,
      }),
    );
    // Procedural roughness is fixed in projected space, so it remains stable when the origin moves.
    const wear = this.wear ?? this.paint;
    const panels = paved && (this.pavement.detailed || !!wear);
    if (wear) m.material.addEventListener("dispose", () => wear.dispose());
    m.material.customProgramCacheKey = () =>
      (road ? "" : "facade-") +
      (field ? "streets-" : "") +
      (angled ? "angled-" : "") +
      (oval ? "oval-" : "") +
      (probe ? "store-" : "") +
      (sky ? "skylight-" : "") +
      (shade && !sky ? "canopy-" : "") +
      (fronts ? "street-walls-" : "") +
      (glazed ? "glazed-" : "") +
      (panels ? "panels-" : paved ? "paving-" : "") +
      (extended ? "extended-" : "") +
      (wet ? "rain" : ortho ? "ortho" : landmark ? "venues" : "walls");
    const coverage =
      extended || landmark ? distanceCoverage(m.material) : undefined;
    m.material.onBeforeCompile = (shader) => {
      if (road) {
        shader.uniforms.gcStoneMap = { value: roadAggregate() };
        shader.fragmentShader =
          "uniform sampler2D gcStoneMap;\n" + shader.fragmentShader;
      }
      if (field) {
        shader.uniforms.gcDusk = field.power;
        shader.uniforms.gcLightOrigin = field.origin;
        shader.uniforms.gcLightGrid = field.grid;
      } else shader.uniforms.gcDusk = { value: 0 };
      if (coverage) {
        shader.uniforms.gcMultisample = coverage;
        shader.fragmentShader = distanceShader + shader.fragmentShader;
      }
      // Share the program across adjacent paved sectors. The optional
      // wear mask belongs to the material and can unload independently.
      if (panels) {
        shader.uniforms.gcWear = { value: wear ?? null };
        shader.uniforms.gcWearBounds = {
          value: wear?.userData.bounds ?? new T.Vector3(0, 0, 1),
        };
        shader.uniforms.gcHasWear = { value: !!this.wear };
        shader.fragmentShader =
          "uniform sampler2D gcWear; uniform bool gcHasWear; uniform vec3 gcWearBounds;\n" +
          shader.fragmentShader;
      }
      if (glazed) probe?.bindShop(shader);
      if (shade || sky) {
        // The first southern row of sectors blends the local sky atlas
        // with tree shadows. Use the same programs as the inner rows,
        // avoiding two synchronous links just as the car starts moving.
        // A missing tree map never samples its fallback texture.
        shader.uniforms.gcCanopy = { value: shade?.map ?? sky };
        shader.uniforms.gcOrigin = { value: shade?.origin ?? new T.Vector2() };
        shader.uniforms.gcHasCanopy = { value: !!shade };
        if (sky) shader.uniforms.gcStreetSky = { value: sky };
        shader.fragmentShader =
          (sky ? "uniform sampler2D gcStreetSky;\n" : "") +
          "uniform sampler2D gcCanopy; uniform vec2 gcOrigin; uniform bool gcHasCanopy;\n" +
          shader.fragmentShader.replace(
            "#include <lights_fragment_end>",
            `
        #include <lights_fragment_end>
        float shaded=0.;
        if(gcHasCanopy){
          vec2 locGC=(gcPosition.xz-gcOrigin)/256.;
          float edgeGC=max(abs(locGC.x-.5),abs(locGC.y-.5));
          shaded=texture2D(gcCanopy,locGC).r*(1.-smoothstep(.45,.5,edgeGC));
        }
        ${sky ? skyShade : ""}
        reflectedLight.indirectDiffuse*=1.-shaded;
       `,
          );
      }
      if (ortho) shader.uniforms.gcTerrain = { value: ortho };
      shader.vertexShader =
        (fronts ? "attribute vec4 front;" + wallVaryings : "") +
        (glazed ? "attribute vec3 pane;" + paneVaryings : "") +
        (paved ? "attribute vec3 pavingType; varying vec3 gcPaving;\n" : "") +
        "varying vec3 gcPosition; varying float gcLuminaire;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n gcPosition=position;gcLuminaire=floor(vColor.r*.5);vColor.r-=2.*gcLuminaire;" +
            (fronts ? wallVertex : "") +
            (glazed ? paneVertex : "") +
            (paved ? "gcPaving=pavingType;" : ""),
        );
      shader.fragmentShader =
        (fronts || glazed ? roomShader + entryShader : "") +
        (fronts ? wallUniforms : "") +
        (glazed ? paneVaryings : "") +
        (paved ? "varying vec3 gcPaving;\n" : "#define gcPaving vec3(0.)\n") +
        (wet ? "#define WET_STREET\n" : "") +
        (ortho ? "uniform sampler2D gcTerrain;\n#define LOCAL_TERRAIN\n" : "") +
        (field ? streetUniforms : "uniform float gcDusk;\n") +
        `varying float gcLuminaire; varying vec3 gcPosition;
     float hash2(vec2 p) {vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
     float gcNoise(vec2 p){
       vec2 q=floor(p),u=fract(p);u=u*u*(3.0-2.0*u);
       return mix(mix(hash2(q),hash2(q+vec2(1,0)),u.x),mix(hash2(q+vec2(0,1)),hash2(q+vec2(1,1)),u.x),u.y);
     }
     ` +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
     ${road ? asphaltGrain : ""}
     vec2 surface=gcPosition.xz+.6*gcPosition.yy;
     float grain=mix(hash2(floor(surface*42.)),.5,smoothstep(.017,.046,length(fwidth(surface))));
     if(gcPaving.x< -9.5){
       vec2 p=gcPaving.yz;
       float closeUp=1.-smoothstep(.004,.023,length(fwidth(p)));
       if(closeUp>.001){
         vec2 fine=mat2(.8,.6,-.6,.8)*p;
         grain=mix(grain,.48*gcNoise(fine*53.)+.52*gcNoise(p*161.),closeUp);
       }
     }
     vec2 deltaFS=gcPosition.xz-vec2(45226.2,11744.6);
     vec2 avenue=vec2(dot(deltaFS,vec2(.373898,-.92747)),dot(deltaFS,vec2(.92747,.373898)));
     avenue.y+=.006997*avenue.x-.7105;
     bool onFondos=avenue.x>0. && avenue.x<275. && abs(avenue.y)<13.;
     vec2 localXZ=gcPosition.xz-vec2(45831.3,11304.9);
     vec2 street=vec2(dot(localXZ,vec2(.98167,.19061)),dot(localXZ,vec2(-.19061,.98167)));
     ${
       road
         ? `if(distance(vColor.rgb,vec3(.063,.067,.072))<.012 || distance(vColor.rgb,vec3(.034,.044,.051))<.009){
       ${sampleAggregate}
       if(gcPosition.x>46135. && gcPosition.x<46224. && gcPosition.z>10690. && gcPosition.z<10715.){
         vec2 delta=gcPosition.xz-vec2(46149.8,10697.7);
         vec2 uv=vec2(dot(delta,vec2(.991757,.128133)),dot(delta,vec2(-.128133,.991757)));
         float t=uv.x;
         float lateral=uv.y-.2295-.006*t;
         float grit=gcNoise(uv*vec2(.97,2.1))*.51+grain*.49;
         float stain=gcNoise(uv*vec2(.81,.55));
         float gutter=smoothstep(2.58,3.13,abs(lateral));
         float tires=abs(abs(lateral+.17*(stain-.5))-.78);
         float track=1.-smoothstep(.07,.38,tires);
         float fade=smoothstep(2.8,7.3,t)*(1.-smoothstep(62.,70.,t));
         float park=smoothstep(1.23,1.64,abs(lateral));
         float oil=smoothstep(.57,.77,.67*stain+.33*grit);
         diffuseColor.rgb*=1.-fade*(.135*track+.31*gutter+.29*park*oil);
         vec2 seam=abs(fract(uv*vec2(.135,.61)+.21*stain)-.5);
         float joint=1.-smoothstep(.003,.007+length(fwidth(seam)),min(seam.x,seam.y));
         diffuseColor.rgb*=1.-joint*.28*smoothstep(.51,.68,grit);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.15,.077),fade*gutter*.42*oil);
       }
       float base=gcNoise(surface*.33)*.41+gcNoise(surface*2.7)*.34+grain*.25;
       diffuseColor.rgb*=.72+.57*base;
       diffuseColor.rgb*=1.-.18*smoothstep(.76,.84,gcNoise(surface*vec2(.73,.18)));
       if(vColor.r<.05) diffuseColor.rgb+=vec3(.017,.026,.037)*(.6+.4*base);
       if(onFondos){
          float axle=avenue.y>0.?1.71:-1.54;
          float rubber=1.-smoothstep(.085,.51,abs(abs(avenue.y-axle)-.762));
          float edge=abs(avenue.y)-abs(axle)*2.;
          ${
            angled
              ? `if(avenue.y<0.){
             float across=avenue.x+.67*avenue.y;
             float track=abs(abs(mod(across+1.48,2.96)-1.48)-.93);
             float fade=1.-smoothstep(.15,.55,length(fwidth(avenue)));
             rubber=(1.-smoothstep(.09,.49,track))*fade*smoothstep(0.,1.7,-avenue.y)*.62;
             edge=-.46*avenue.y;
          }`
              : ""
          }
          float stain=gcNoise(avenue*vec2(.47,1.04));
          diffuseColor.rgb*=1.05-rubber*(.107+.124*gcNoise(avenue*vec2(.147,3.8)));
          diffuseColor.rgb*=1.-smoothstep(0.,2.05,edge)*(.17+.22*stain);
          vec2 uv=avenue*vec2(.076,.29);
          vec2 rect=abs(fract(uv)-.5);
          float seam=max(rect.x,.82*rect.y);
          float sealFS=step(.73,hash2(floor(uv)))*(1.-smoothstep(.32,.33+length(fwidth(uv)),seam));
          diffuseColor.rgb*=1.-sealFS*(.054+.17*smoothstep(.306,.33,seam));
       }
       vec2 district=gcPosition.xz-vec2(45929.7,10801.7);
       vec2 lane=vec2(dot(district,vec2(.99313,.117)),dot(district,vec2(.117,-.99313)));
       if(lane.y> -5. && lane.y<143. && abs(lane.x-.3)<6.13){
         float q=abs(lane.x-.3);
         float parking=smoothstep(3.9,4.1,q);
         float wheel=abs(abs(q-2.)-.82+.13*(gcNoise(lane*.19)-.5));
         float track=1.-smoothstep(.085,.42,wheel);
         float stain=gcNoise(lane*vec2(2.4,.51));
         float depot=smoothstep(3.11,4.37,q)*(1.-smoothstep(15.,28.,lane.y));
         diffuseColor.rgb*=1.08-track*(.081+.176*stain)-.34*smoothstep(5.52,6.14,q);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.103,.087,.069),parking*(.091+.18*stain));
         diffuseColor.rgb*=1.-depot*(.06+.35*smoothstep(.43,.69,gcNoise(lane*1.42)));
       }
       vec2 delta=gcPosition.xz-vec2(45736.58,11663.48);
       float radial=length(delta);
       if(radial>5.5 && radial<14.15){
         float mark=min(abs(abs(radial-7.5)-.78),abs(abs(radial-11.9)-.78));
         float lane=smoothstep(.04,.37,mark+.11*(base-.5));
         diffuseColor.rgb*=mix(.84,1.,lane);
         diffuseColor.rgb*=mix(.62,1.,smoothstep(5.5,6.1,radial));
       }
       if(street.y> -115. && street.y<213.1 && abs(street.x)<5.72){
         float q=abs(street.x);
         bool housing=street.x>0.;
         float localGC=min(street.y,(housing?${homeLength.toFixed(3)}:${parkEnd.toFixed(3)})-street.y);
         float lipGC=mix(5.33,housing?${eastLip(60).toFixed(3)}:${westLip(60).toFixed(3)},smoothstep(0.,9.,localGC));
         float pathGC=mix(1.56,housing?${northCentre.toFixed(3)}:${southCentre.toFixed(3)},smoothstep(0.,18.,housing?localGC:min(street.y,${approachEnd.toFixed(3)}-street.y)));
         float wheel=abs(abs(q-pathGC)-.78+(gcNoise(street.yx*.13)-.5)*.11);
         float scuff=1.-smoothstep(.085,.42,wheel);
         float shoulder=smoothstep(pathGC+1.32,pathGC+1.95,q);
         float gutter=smoothstep(lipGC-.65,lipGC-.13,q);
         if(q>lipGC-1.7){
           vec2 local=vec2(lipGC-q,street.y);
           float drain=gcNoise(local*vec2(8.7,.34));
           float buildup=1.-smoothstep(.20,.24+.39*drain,local.x);
           float pieces=smoothstep(.57,.84,gcNoise(local*32.)*.55+.45*grain);
           float fallen=buildup*pieces*smoothstep(.28,.65,drain);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.187,.055),fallen*.83);
         }
         float wear=gcNoise(street*vec2(3.2,.23));
         diffuseColor.rgb*=1.02-scuff*(.085+.15*wear)-gutter*.33;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.067,.058,.048),shoulder*(.18+.28*wear));
         vec2 repairs=abs(fract((street+vec2(.34,1.3))*vec2(.39,.101))-.5);
         float cut=1.-smoothstep(.006,.026+fwidth(repairs.x),abs(max(repairs.x,repairs.y)-.41));
         diffuseColor.rgb*=1.-cut*.22*step(.79,hash2(floor((street+vec2(.34,1.3))*vec2(.39,.101))));
       }
     }
     ${boulevardMaterial}
     ${avenueShader}
     ${patioFinish}
     ${diegoFinish}
     ${miniFinish}
     ${dobleFinish}
     ${islandFinish}
     ${penichetFinish}
     ${pilarFinish}
     ${gregorioFinish}
     ${ojedaFinish}
     ${mimosaFinish}
     ${acaciaFinish}
     ${cocoteroFinish}
     ${juanFinish}
     ${profesorFinish}
     ${feriaShader}`
         : ""
     }
     ${southShader}
     ${plotShader}
     ${upperFinish}
     ${farinosMaterial}
     ${padMaterial}
     ${alferezShader}
     vec2 plaza=gcPosition.xz-vec2(44966.4,11725.5);
     vec2 sports=vec2(dot(plaza,vec2(.15358,-.98814)),dot(plaza,vec2(.98814,.15358)));
     if(sports.x>0. && sports.x<580. && sports.y> -12. && sports.y<150.){
       bool west=distance(vColor.rgb,vec3(.485,.402,.3005))<.006;
       bool wall=distance(vColor.rgb,vec3(.34,.33,.298))<.04;
       if(west||wall){
          vec2 uv=vec2(west||sports.y<35.8?sports.x:sports.y,gcPosition.y);
          vec2 block=uv*(west?vec2(1.48,3.8):vec2(.644,1.02));
          block.x+=west?.5*mod(floor(block.y),2.):0.;
          vec2 edge=abs(fract(block)-.5);
          float seam=smoothstep(.454,.496,max(edge.x,edge.y))*(1.-smoothstep(.07,.6,length(fwidth(block))));
          float wash=gcNoise(uv*vec2(5.,.26))*.31+gcNoise(uv*vec2(.77,.15))*.48+grain*.21;
          diffuseColor.rgb*=.71+.31*wash+.16*hash2(floor(block))+.081*grain-.23*seam;
          if(!west){
            vec2 hole=(fract(block)-.5)*vec2(1.55,.98);
            float recess=length(abs(hole)-vec2(.54,.29));
            diffuseColor.rgb*=.98-.61*(1.-smoothstep(.009,.028+length(fwidth(hole)),recess))*(1.-smoothstep(.05,.18,length(fwidth(block))));
          }
       } else if(distance(vColor.rgb,vec3(.3185,.0782,.0685))<.005 || distance(vColor.rgb,vec3(.15,.292,.25))<.007){
          float dust=gcNoise(sports*vec2(.38,1.91));
          float faded=gcNoise(sports*5.7)*.43+grain*.24+dust*.33;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.232,.211,.185),smoothstep(.57,.84,faded)*.53);
          float gap=min(abs(sports.x-335.9),abs(sports.x-562.6));
          diffuseColor.rgb*=.64+.48*faded+.125*grain-.064*step(gap,2.1);
          #ifdef WET_STREET
          diffuseColor.rgb*=.81;
          #endif
       } else if(distance(vColor.rgb,vec3(.0222,.0561,.0823))<.006){
          float sky=clamp(normalize(vViewPosition).y*-.96+.22,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.47,.54),sky*(.67+.12*grain));
       }
     }
     ${panels ? panelShader : ""}
     ${paved ? pavementShader : ""}
     ${panels ? flickShader : ""}
     if(distance(vColor.rgb,vec3(.863,.815,.694))<.008||distance(vColor.rgb,vec3(.913,.888,.738))<.007 || distance(vColor.rgb,vec3(.738,.73,.665))<.007){
        float wear=smoothstep(.49,.81,grain*.54+gcNoise(gcPosition.xz*4.85)*.46);
        diffuseColor.rgb*=.92-.61*wear;
     }
     if(gcPosition.x>45145. && gcPosition.x<45371. && gcPosition.z>11808. && gcPosition.z<12227. &&
       (distance(vColor.rgb,vec3(.033,.054,.0185))<.003 || distance(vColor.rgb,vec3(.0513,.0908,.0203))<.003 ||distance(vColor.rgb,vec3(.125,.175,.038))<.004)){
        vec2 face=vec2(dot(gcPosition.xz-vec2(45249.,12045.),vec2(-.37,.929)),gcPosition.y);
        float speck=gcNoise(face*23.)*.53+grain*.47;
        float patchGC=gcNoise(face*5.1);
        diffuseColor.rgb*=.42+.59*patchGC+.64*smoothstep(.33,.72,speck);
     }
     if(distance(vColor.rgb,vec3(.138,.1,.06))<.007 || distance(vColor.rgb,vec3(.1,.061,.038))<.011){
       vec2 bark=vec2(dot(localXZ,vec2(.81,.52))+gcNoise(surface*.43)*.13,gcPosition.y);
       vec2 crossGC=vec2(dot(localXZ,vec2(-.52,.81)),gcPosition.y);
       bark.x+=.042*(gcNoise(crossGC*vec2(4.,1.24))-.5);
       float ridges=gcNoise(bark*vec2(46.,2.3));
       float salt=gcNoise(crossGC*vec2(8.5,2.4))*.47+grain*.29+.24*ridges;
       diffuseColor.rgb*=.44+.67*ridges+.32*gcNoise(bark*vec2(19.,.72));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.18,.115),.56*smoothstep(.57,.79,salt));
     }
     if(distance(vColor.rgb,vec3(.539,.462,.332))<.01 || distance(vColor.rgb,vec3(.27,.216,.168))<.009){
       vec2 coords=gcPosition.xz-vec2(45929.7,10801.7);
       vec2 pos=vec2(dot(coords,vec2(.117,-.99313)),gcPosition.y);
       vec2 stone=pos*vec2(1.59,3.36);
       stone.x+=.5*mod(floor(stone.y),2.);
       vec2 edge=abs(fract(stone)-.5);
       float cement=smoothstep(.45,.5,max(edge.x,edge.y));
       diffuseColor.rgb*=(.73+.24*hash2(floor(stone))+.12*grain-.19*cement);
       diffuseColor.rgb*=.79+.37*gcNoise(vec2(pos.x*3.,pos.y*.34));
     }
     if(street.x>7.5&&street.x<37. && street.y>10. && street.y<145.){
       if(distance(vColor.rgb,vec3(.799,.624,.413))<.007 || distance(vColor.rgb,vec3(.815,.645,.456))<.007){
         vec2 wall=vec2(dot(street,vec2(.76,.83)),gcPosition.y);
         float wash=gcNoise(wall*vec2(1.43,.22))*.63+gcNoise(wall*vec2(9.4,.51))*.37;
         float drips=smoothstep(.57,.815,wash);
         diffuseColor.rgb*=.83+.24*grain+.116*gcNoise(surface*.43)-.21*drips;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.211,.157),.17*drips);
       }else if(distance(vColor.rgb,vec3(.287,.238,.202))<.008){
         vec2 block=vec2(dot(street,vec2(.98,.93)),gcPosition.y)*vec2(1.46,3.8);
         block.x+=.5*mod(floor(block.y),2.);
         vec2 edge=abs(fract(block)-.5);
         float seam=smoothstep(.45,.5,max(edge.x,edge.y))*(1.-smoothstep(.085,.62,length(fwidth(block))));
         diffuseColor.rgb*=.66+.22*hash2(floor(block))+.27*grain+.12*gcNoise(surface*2.7)-seam*.33;
       }else if(distance(vColor.rgb,vec3(.381,.133,.093))<.007||distance(vColor.rgb,vec3(.445,.162,.091))<.007){
         vec2 uv=street*2.86;
         vec2 tile=abs(fract(uv)-.5);
         float grout=smoothstep(.45,.497,max(tile.x,tile.y))*(1.-smoothstep(.1,.45,length(fwidth(uv))));
         float stain=gcNoise(street*.52)*.7+gcNoise(street*3.1)*.3;
         diffuseColor.rgb*=.65+.19*hash2(floor(uv))+.12*grain+.4*stain-.18*grout;
       }
     }
     if(street.y>5.&&street.y<204.&&abs(street.x)<3.9&&distance(vColor.rgb,vec3(.839,.815,.665))<.007){
       float scar=gcNoise(street*vec2(13.2,5.3))*.41+grain*.59;
       diffuseColor.rgb*=.9-.63*smoothstep(.52,.79,scar);
     }
     if(distance(vColor.rgb,vec3(.034,.067,.08))<.007){
       float sky=clamp(normalize(vViewPosition).y*-.93+.18,0.,1.);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.418,.51),sky*(.52+.19*grain));
     }
     ${
       road
         ? `if(distance(vColor.rgb,vec3(.402,.386,.347))<.014){
       bool onHoya=abs(street.x)<11. && street.y> -31. && street.y<270.;
       vec2 v=gcPosition.xz-vec2(45929.7,10801.7);
       vec2 walk=vec2(dot(v,vec2(.99313,.117)),dot(v,vec2(.117,-.99313)));
       bool onAlbahaca=walk.y> -6. && walk.y<144. && abs(walk.x)<12.;
       vec2 paving=(inFelo?felo:onFondos?avenue:onHoya ? street : onAlbahaca? walk : (sports.x>0. && sports.x<561. && abs(sports.y)<21.)?sports:gcPosition.xz)*2.5;
       vec2 grid=abs(fract(paving)-.5);
       diffuseColor.rgb*=.71+.28*smoothstep(.008,.025+length(fwidth(surface)),min(grid.x,grid.y));
       diffuseColor.rgb*=.91+.14*hash2(floor(paving+.5));
       if(onHoya){
         bool housing=street.x>0.;
         float sideEnd=housing?${homeLength.toFixed(3)}:${parkEnd.toFixed(3)};
         float margin=abs(street.x)-mix(5.33,housing?${eastLip(60).toFixed(3)}:${westLip(60).toFixed(3)},smoothstep(0.,9.,min(street.y,sideEnd-street.y)));
         float stain=gcNoise(street*vec2(1.72,.35))*.56+.44*gcNoise(street*2.35);
         float dark=1.-smoothstep(.3,1.18,margin)+smoothstep(3.9,5.,margin);
         diffuseColor.rgb*=1.08-.18*stain-dark*.26;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.224,.152,.093),.31*smoothstep(.64,.89,stain));
       }
     }
     `
         : ""
     }
     if(distance(vColor.rgb,vec3(.130,.231,.063))<.006 || distance(vColor.rgb,vec3(.141,.231,.080))<.006 || distance(vColor.rgb,vec3(.138,.191,.063))<.006){
       float blades=gcNoise(surface*23.);
       float clump=gcNoise(surface*3.1)*.43+blades*.33+grain*.24;
       float dry=smoothstep(.35,.76,gcNoise(surface*.124)*.5+gcNoise(surface*.42)*.26+clump*.24);
       vec3 gcTurf=mix(vec3(.048,.108,.028),vec3(.254,.239,.083),dry);
       diffuseColor.rgb=gcTurf*(.49+1.07*clump);
     }
     ${fronts ? wallSurface : ""}
     diffuseColor.rgb*=.87+.17*grain+.10*gcNoise(surface*2.);
     ${
       road
         ? `if((abs(vColor.r-.323)<.006&&abs(vColor.g-.258)<.006)||distance(vColor.rgb,vec3(.175,.188,.054))<.009){
      vec3 slope=normalize(cross(dFdx(gcPosition),dFdy(gcPosition)));
      float upright=abs(slope.y);
      vec2 uv=gcPosition.xz+gcPosition.yy*vec2(.52,-.72);
      float blocks=.53*gcNoise(uv*.82)+.32*gcNoise(uv*3.1)+grain*.15;
      float cover=.55*gcNoise(uv*.091)+.28*gcNoise(uv*.62)+blocks*.17;
      float layer=gcNoise(vec2(dot(gcPosition.xz,vec2(.19,.132)),gcPosition.y*.91+cover*.56));
      vec3 rock=mix(vec3(.065,.049,.043),vec3(.31,.22,.154),.46*blocks+.54*layer);
      rock*=.58+.64*smoothstep(.22,.6,blocks)+.33*grain;
      vec3 grass=mix(vec3(.055,.078,.025),vec3(.39,.297,.168),smoothstep(.33,.63,cover))*(.55+blocks*.81);
      diffuseColor.rgb=mix(rock,grass,smoothstep(.59,.89,upright+cover*.19-.08));
       #ifdef LOCAL_TERRAIN
       vec2 uvGC=(gcPosition.xz-vec2(44000.,9600.))/3200.;
       float dist=min(min(uvGC.x,1.-uvGC.x),min(uvGC.y,1.-uvGC.y));
       vec3 aerial=texture2D(gcTerrain,vec2(uvGC.x,1.-uvGC.y)).rgb;
       // The bright roofs, cars and dark tree shadows are already in the
       // orthophoto. Near the player use its hue with a bounded luminance.
       float lum=dot(aerial,vec3(.213,.715,.072));
       float local=1.-smoothstep(42.,124.,length(vViewPosition));
       vec3 soil=mix(vec3(.12,.088,.061),vec3(.32,.259,.183),blocks);
       vec3 ground=mix(soil,aerial*clamp(.24/max(lum,.012),.22,1.),.61);
       ${profesorSlope}
       if(abs(gcPosition.x-46038.)<99. && abs(gcPosition.z-10338.)<132.){
          // Weathered hillside behind the surveyed retaining wall.
          vec2 offset=gcPosition.xz-vec2(46008.5,10367.4);
          float u=dot(offset,vec2(.711024,-.703168));
          float v=dot(offset,vec2(.703168,.711024))+.118*max(u-48.,0.)-.14*max(-u-47.,0.);
          float edge=smoothstep(8.,12.,v)*(1.-smoothstep(19.,34.,v))*smoothstep(-96.,-59.,u)*(1.-smoothstep(103.,142.,u));
          float bed=gcNoise(vec2(u*.18,gcPosition.y*1.32+v*.19+cover));
          float specks=smoothstep(.52,.77,.41*grain+.59*gcNoise(surface*9.));
          vec3 bank=mix(vec3(.023,.021,.022),vec3(.148,.121,.11),.33*bed+.44*blocks+.23*grain);
          float cut=gcNoise(vec2(u*.39+grain*.19,v*.82+blocks*.65));
          bank*=.43+.75*smoothstep(.29,.74,cut);
          float seam=abs(gcNoise(vec2(1.43*u+.29*v,1.9*v+2.2*bed))-.5);
          bank*=.68+.37*smoothstep(.018,.1,seam+min(.09,fwidth(seam)*.35));
          bank=mix(bank,vec3(.045,.047,.024),.55*smoothstep(.58,.8,cover));
          ground=mix(ground,bank*(.62+.54*bed+.32*specks),edge*.98);
          local=max(local,edge);
       }
       if(gcPosition.x>46046.&&gcPosition.x<46141.&&gcPosition.z<10101.){
          vec2 lot=gcPosition.xz-vec2(46092.,10065.);
          float edge=(1.-smoothstep(27.,43.,abs(lot.x)))*(1.-smoothstep(16.,32.,abs(lot.y)));
          float shale=.53*gcNoise(surface*.43)+.24*gcNoise(surface*2.7)+.23*blocks;
          float stone=smoothstep(.57,.74,.43*grain+.57*gcNoise(surface*13.));
          vec3 bank=mix(vec3(.073,.057,.046),vec3(.244,.209,.167),smoothstep(.21,.76,shale));
          bank*=.56+.61*blocks+.32*grain+.42*stone;
          ground=mix(ground,bank,edge*.93);
          local=max(local,edge);
       }
       if(street.y< -5. && street.y> -371. && street.x< -11. && street.x> -87.){
          ground=mix(vec3(.046,.089,.023),vec3(.234,.187,.085),smoothstep(.26,.77,cover))*(.4+blocks*1.24);
          local=max(local,.91);
       }
       if(gcPosition.z>11716.&&gcPosition.z<12280.&&gcPosition.x>46202.&&gcPosition.x<46423.){
          // Blend out baked roof and shadow detail on the exposed banks.
          float rampMask=smoothstep(11716.,11760.,gcPosition.z)*(1.-smoothstep(12219.,12280.,gcPosition.z));
          float fissure=gcNoise(surface*vec2(.31,1.14));
          vec3 mineral=mix(vec3(.066,.052,.04),vec3(.304,.222,.145),.47*blocks+.53*fissure);
          mineral=mix(mineral,vec3(.097,.115,.039),smoothstep(.59,.8,cover)*.67);
          ground=mix(ground,mineral*(.65+.37*grain+.39*blocks),rampMask*.93);
          local=max(local,.92*rampMask);
       }
       if(gcPosition.x>44358.&&gcPosition.x<44691.&&gcPosition.z>11400.&&gcPosition.z<11845.){
          // Dry terraces and volcanic scree around the western approaches.
          vec2 uv=gcPosition.xz-vec2(44551.,11444.);
          float patch340=gcNoise(uv*vec2(.23,.17))*.58+.42*gcNoise(uv*vec2(.35,.68));
          float dry340=smoothstep(.57,.74,patch340+.11*cover);
          vec3 sand340=mix(vec3(.067,.043,.028),vec3(.269,.208,.129),.25*blocks+.75*patch340);
          sand340=mix(sand340,vec3(.066,.099,.037),dry340*.73);
          float extent=smoothstep(11400.,11462.,gcPosition.z)*(1.-smoothstep(11761.,11845.,gcPosition.z));
          extent*=smoothstep(44358.,44482.,gcPosition.x)*(1.-smoothstep(44650.,44691.,gcPosition.x));
          ground=mix(ground,sand340*(.6+.41*grain+.36*blocks),extent*.82);
          local=max(local,.92*extent);
       }
       aerial=mix(aerial,ground,local);
       diffuseColor.rgb=mix(diffuseColor.rgb, pow(max(aerial,vec3(.001)),vec3(.80))*(.92+grain*.1)+vec3(.018),smoothstep(.0,.015,dist)*.92*smoothstep(.54,.87,upright));
       #endif
     }`
         : ""
     }
     `,
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        ${glazed ? (landmark ? shopWindow + arenaGlass : windowLight) : ""}
        ${fronts ? "outgoingLight+=gcInterior;" : ""}
        ${oval ? diazLights : ""}
        ${farinosLights}
        ${padLight}
        ${field ? streetContribution : ""}
        ${
          !road && !landmark
            ? `
        // Roll off very bright headlamp reflections on plaster at night.
        // Scale all channels together to preserve the painted hue.
        if(gcDusk>0. && gcLuminaire<.5 ${glazed ? "&& abs(gcPane.z)<.005" : ""} ${fronts ? "&& gcInterior.r<.002" : ""}){
          float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
          float excess=max(0.,peak-.34);
          outgoingLight*=1.-gcDusk*excess*excess/((excess+.63)*max(.34,peak));
        }`
            : ""
        }
        if(gcLuminaire>.5){
          if(gcLuminaire<1.5) outgoingLight+=gcDusk*vec3(6.,4.7,3.1);
          else outgoingLight+=vec3(.93,.75,.49);
        }
        #include <opaque_fragment>`,
      );
      if (extended && !landmark) {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <fog_fragment>",
          `
          #ifdef USE_FOG
            float d=length(vViewPosition);
            float fade=smoothstep(fogFar*.77,fogFar,d);
            gl_FragColor.a=gcCoverage(1.-fade);
            float amount=mix(.02,.31,smoothstep(.15*fogNear,fogFar,d));
            gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,amount);
          #endif
        `,
        );
      }
      if (landmark) {
        // Large silhouettes can span multiple streaming cells. Extend the
        // daylight visibility only. Retain the meteorological fog in low visibility.
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <fog_fragment>",
          `
          #ifdef USE_FOG
            float endDist=fogFar<100.?fogFar:fogFar*2.15;
            float amount=smoothstep(fogNear,endDist,vFogDepth);
            gl_FragColor.a=gcCoverage((1.-amount)/.12);
            gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,amount);
          #endif
        `,
        );
      }
      if (wet) {
        shader.uniforms.gcFilm = wet.film;
        shader.uniforms.gcWetTime = wet.time;
        shader.uniforms.gcProjection = { value: wet.matrix };
        shader.uniforms.gcReflection = { value: wet.target.texture };
        shader.fragmentShader =
          "uniform float gcFilm,gcWetTime; uniform mat4 gcProjection;\nuniform sampler2D gcReflection;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            wetRoad + "\n#include <opaque_fragment>",
          );
      }
    };
    streetBounds(m);
    m.receiveShadow = true;
    return m;
  }
}
const localVenues = (net: Network) => !!net.meta.files["tiles/45_11.gz"];
const covers: Record<Cover, number> = {
  slab: 0xaaa79f,
  kerb: 0xd4cfc5,
  gutter: 0x76746e,
  road: 0x47494c,
  tactile: 0xa85c48,
  skirt: 0x897d6d,
};
const asphalt = 0x47494c,
  stone = 0xaaa79f;
function palm(b: Batch, x: number, y: number, z: number, h: number) {
  b.beam([x, y - 0.35, z], [x + 0.26, y + h, z], 0.17, 0x806045);
  for (let j = 0; j < 21; j++) {
    const a = j * 2.39,
      l = 1.6 + j * 0.064,
      f = (t: number, d: number): V => [
        x + 0.26 + l * t * Math.cos(a) - d * Math.sin(a),
        y + h + (1 - j * 0.081) * t + 3 * t * (1 - t),
        z + l * t * Math.sin(a) + d * Math.cos(a),
      ];
    for (let k = 0; k < 5; k++) {
      const t = k / 5,
        w = 0.29 * Math.sin(Math.PI * t);
      b.quad(
        f(t, -w),
        f(t, w),
        f(t + 0.2, w * 0.68),
        f(t + 0.2, -w * 0.68),
        [0x536e25, 0x839038, 0x355d2b][j % 3],
      );
    }
  }
}
export function building(
  b: Batch,
  raw: number[],
  net: Network,
  near: boolean,
  shared?: ReadonlySet<number>,
) {
  if (
    archResidence(b, raw, net, near) ||
    upperResidence(b, raw, net, near) ||
    eastResidence(b, raw, net, near) ||
    terrace(b, raw, net, near)
  )
    return;
  const corners: T.Vector2[] = [];
  for (let j = 1; j < raw.length; j += 2)
    corners.push(new T.Vector2(raw[j] / 10, raw[j + 1] / 10));
  const levels = corners.map((v) => net.height(v.x, v.y)),
    ground = Math.min(...levels) - 1;
  const seed = Math.floor(raw[1] + raw[2]),
    rand = rng(seed);
  const niches = cemeteryRow(raw),
    hoya = hoyaBlock(raw),
    h = buildingHeight(raw, net) - (hoya ? upperStep : 0),
    top = Math.max(...levels) + h;
  if (retailBuilding(b, raw, top, ground, near)) return;
  const walls = [
      0xead8b9, 0xdfd7c8, 0xe3b87c, 0xdda796, 0xf1eddd, 0xb7d3d5, 0xf5edd9,
      0xd5c4aa,
    ],
    wall = niches ? 0xb9aa95 : hoya ? 0xe7cfac : walls[seed % walls.length];
  const small = smallPart(raw),
    vilela = vilelaPart(raw),
    deck = roofPart(raw);
  const exterior = T.ShapeUtils.isClockWise(corners) ? -1 : 1;
  if (hoya) roofDetails(b, raw, top + upperStep, near);
  else if (!seguraRoof(b, raw, corners, ground, top, near)) {
    const roof = corners.map((p) => [p.x, top, p.y] as V);
    const triangles = T.ShapeUtils.triangulateShape(corners.slice(), []);
    if (vilela) vilelaRoof(b, vilela, roof, triangles, top, near);
    else if (deck) diegoDeck(b, deck, roof, triangles, near);
    else if (
      !plazaRoof(b, raw, top, near) &&
      !diegoRoof(b, raw, triangles, top, near)
    )
      for (const [a, d, c] of triangles)
        b.tri(roof[a], roof[d], roof[c], 0xcebead);
  }
  const base = podium(raw);
  if (base) upperFloors(b, base, top, near);
  for (let j = 0; j < corners.length; j++) {
    const a = corners[j],
      d = corners[(j + 1) % corners.length],
      w = a.distanceTo(d);
    if (w < 0.01) continue;
    const dx = (d.x - a.x) / w,
      dz = (d.y - a.y) / w;
    const f = (t: number, y: number, o = 0): V => [
      a.x + dx * t + dz * o,
      y,
      a.y + dz * t - dx * o,
    ];
    const panel = (
      l: number,
      r: number,
      y: number,
      Y: number,
      o: number,
      c: number,
    ) =>
      b.wallQuad(f(l, y, o), f(r, y, o), f(r, Y, o), f(l, Y, o), c, exterior);
    // The triangular structure has no verified residential frontage.
    if (deck?.src === "triangle") {
      panel(0, w, ground, top, 0, 0x928676);
      if (near) {
        const n = Math.ceil(w / 2.82);
        for (let i = 0; i < n; i++) {
          const left = (w * i) / n,
            right = (w * (i + 1)) / n;
          const pigment = [0xbab5a8, 0xb6b0a5, 0xbdb7a9, 0xb9b4a7][
            (j + 3 * i) % 4
          ];
          panel(
            left + 0.02,
            right - 0.02,
            top - 2.52,
            top - 0.21,
            0.018 * exterior,
            pigment,
          );
          panel(
            left + 0.01,
            right - 0.01,
            top - 2.61,
            top - 2.52,
            0.045 * exterior,
            0x73695d,
          );
          panel(
            left,
            right,
            top - 0.245,
            top - 0.173,
            0.064 * exterior,
            0x726f66,
          );
        }
        panel(0, w, top - 0.173, top, 0.048 * exterior, 0xd7d3c7);
      }
      continue;
    }
    const wallStart = b.xyz.length;
    panel(
      0,
      w,
      ground,
      top,
      0,
      small ? 0xd8cbb8 : vilela ? vilelaRender[vilela.zone] : wall,
    );
    if (small) continue;
    if (reinaFacade(b, raw, w, top, ground, exterior, f, near, net)) continue;
    if (miniFront(b, raw, w, top, ground, exterior, f, near)) continue;
    if (diegoFront(b, raw, w, top, ground, exterior, f, near)) continue;
    if (penichetFront(b, raw, w, top, ground, exterior, f, near)) continue;
    if (palmFrontage(b, raw, net, w, top, ground, exterior, f, near)) continue;
    if (courtResidence(b, raw, w, top, ground, h, exterior, f, near)) continue;
    if (avenueFacade(b, raw, net, w, top, ground, f, near)) continue;
    if (fondosFacade(b, a, d, w, top, ground, f, near, net)) continue;
    if (vilela) {
      vilelaFront(b, vilela, j, w, top, ground, f, near);
      continue;
    }
    if (niches) {
      panel(0, w, top - 0.24, top, 0.09 * exterior, 0xe3ded3);
      panel(0, w, ground, top - 2.85, 0.06 * exterior, 0x897d70);
      continue;
    }
    // Do not install a balcony, entrance or luminous room in the
    // adjoining building. Leave the exposed gable above its roof solid.
    if (shared?.has(j)) continue;
    const middle = net.height((a.x + d.x) * 0.5, (a.y + d.y) * 0.5);
    const layout = wallLayout(w, h, top - middle);
    const houseKey = frontageSeed(a.x, a.y, d.x, d.y),
      left = levels[j],
      right = levels[(j + 1) % levels.length];
    function balconySlab(x: number, y: number, out: number) {
      b.quad(
        f(x - 0.97, y),
        f(x + 0.97, y),
        f(x + 0.97, y, out),
        f(x - 0.97, y, out),
        0xd6c6b1,
      );
      panel(x - 0.97, x + 0.97, y - 0.19, y, out, 0xc0ad98);
      panel(x - 0.97, x + 0.97, y + 0.83, y + 0.89, out, 0x514b44);
    }
    if (!near) {
      if (!b.cuts?.length)
        b.walls.add(
          wallStart,
          b.xyz.length,
          w,
          top - ground,
          layout.height,
          top - middle,
          houseKey,
          top - left,
          top - right,
          hoya,
        );
      // The balcony slab and outline affect the silhouette even where
      // the glass, shutters and inset frames are evaluated on the wall.
      if (hoya && !b.cuts?.length)
        for (let i = 0; i < layout.bays; i++) {
          const x = (w * (i + 0.5)) / layout.bays;
          for (let row = 0; row < 3; row++) {
            if (row === 2 && w > 9 && Math.abs(x - 0.5 * w) < 1.5) continue;
            const y = top - 2.63 - row * 3.15;
            const out = exterior * 0.69;
            balconySlab(x, y, out);
            for (const d of [-0.95, 0, 0.95])
              panel(x + d - 0.023, x + d + 0.023, y, y + 0.85, out, 0x544d46);
          }
        }
      continue;
    }
    for (const sign of [exterior]) {
      panel(0, w, top - 0.24, top, 0.06 * sign, 0xf3ebdb);
      // Split the footing at the height sampled for the doorway.
      // Keep the cap below the lower window frame even on a steep slope.
      const foot = (x: number, y: number) =>
        f(x, Math.min(top - layout.height + 0.57, y + 0.59), 0.04 * sign);
      const plinth = (u: number, v: number, p: number, q: number) =>
        b.wallQuad(
          f(u, ground, 0.04 * sign),
          f(v, ground, 0.04 * sign),
          foot(v, q),
          foot(u, p),
          0x92867c,
          sign,
        );
      plinth(0, w * 0.5, left, middle);
      plinth(w * 0.5, w, middle, right);
    }
    const count = layout.bays;
    const entrance = hoya ? w > 9 : layout.entrance;
    if (hoya) {
      frontage(
        b,
        f,
        w,
        exterior,
        top,
        net.height((a.x + d.x) * 0.5, (a.y + d.y) * 0.5) - 0.12,
        entrance,
      );
    } else if (entrance) {
      // Estimate the top of the pavement at the two ends of the step.
      // Keep the doorway upright even when its foot crosses a steep grade.
      const half = entranceTypes[entranceType(houseKey)][0] + 0.21;
      const lip = (side: number) => {
        const [x, , z] = f(w * 0.5 + side * half, middle, 0.215 * exterior);
        return net.height(x, z);
      };
      const floor = Math.min(
        middle + 0.39,
        Math.max(lip(-1), lip(1), middle) + 0.178,
      );
      entranceMesh(b, f, panel, exterior, w * 0.5, middle, houseKey, floor);
    }
    for (let i = 0; i < count; i++) {
      const x = (w * (i + 0.5)) / count;
      for (
        let y = top - (hoya ? 2.63 : layout.sill);
        y > top - (hoya ? h + 0.1 : layout.height);
        y -= hoya ? 3.15 : layout.pitch
      ) {
        if (!hoya && !layout.rows) break;
        if (
          entrance &&
          Math.abs(x - w * 0.5) < (hoya ? 1.5 : 1.77) &&
          y < (hoya ? top - h + 2.45 : middle + 2.65)
        )
          continue;
        const row = Math.round(
          (top - y - (hoya ? 2.63 : layout.sill)) /
            (hoya ? 3.15 : layout.pitch),
        );
        const shade = rand() > 0.82 ? 0x879a9b : 0x344950;
        for (const sign of [exterior]) {
          panel(x - 0.78, x + 0.78, y - 0.07, y + 1.68, sign * 0.044, 0x443f39);
          const glass = b.xyz.length;
          panel(x - 0.65, x + 0.65, y, y + 1.6, sign * 0.08, shade);
          if (b.xyz.length - glass === 18)
            b.glazing.pane(glass, dx, dz, houseKey, i, row);
          panel(x - 0.035, x + 0.035, y, y + 1.58, sign * 0.113, 0xe6e1d4);
          panel(x - 0.69, x + 0.69, y + 1.4, y + 1.62, sign * 0.12, 0x24292d);
          if (hoya) {
            const drop = blindSlats(houseKey, i, row);
            for (let k = 0; k < drop; k++) {
              const sill = y + 1.57 - k * 0.097;
              panel(
                x - 0.65,
                x + 0.65,
                sill - 0.089,
                sill,
                sign * 0.134,
                0xe1d7bc,
              );
            }
            for (const side of [-0.78, 0.78]) {
              b.quad(
                f(x + side, y - 0.11),
                f(x + side, y + 1.69),
                f(x + side, y + 1.69, sign * 0.16),
                f(x + side, y - 0.11, sign * 0.16),
                0xb9a893,
              );
            }
          }
          if (hoya || ((i + seed) % 4 === 1 && w > 7 && y > middle + 2.8)) {
            const depth = hoya ? 0.69 : 0.47;
            balconySlab(x, y, sign * depth);
            if (hoya) {
              for (const side of [-0.97, 0.97]) {
                const u = x + side;
                b.quad(
                  f(u, y - 0.19),
                  f(u, y),
                  f(u, y, sign * depth),
                  f(u, y - 0.19, sign * depth),
                  0xd3c0a9,
                );
                b.beam(
                  f(u, y + 0.86, sign * depth),
                  f(u, y + 0.86),
                  0.026,
                  0x514b44,
                );
                for (const d of [0.07, 0.32, 0.56])
                  b.beam(
                    f(u, y, sign * d),
                    f(u, y + 0.86, sign * d),
                    0.016,
                    0x544d46,
                  );
              }
            }
            for (let u = -0.95; u <= 0.98; u += 0.31)
              panel(
                x + u - 0.016,
                x + u + 0.016,
                y,
                y + 0.85,
                sign * depth,
                0x544d46,
              );
          }
          panel(x - 0.8, x + 0.8, y - 0.12, y, sign * 0.16, 0xfcf1dc);
          if (seed % 3 === 0)
            panel(
              x - 0.72,
              x + 0.72,
              y + 1.29,
              y + 1.62,
              sign * 0.14,
              0x61786e,
            );
        }
      }
    }
  }
}
const size = 160;
type Footprint = {
  polygon: number[];
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};
function footprint(data: number[]): Footprint {
  const xs = [],
    zs = [];
  for (let i = 1; i < data.length; i += 2) {
    xs.push(data[i] / 10);
    zs.push(data[i + 1] / 10);
  }
  return {
    polygon: data,
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
}
function contains(f: Footprint, x: number, z: number) {
  if (x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) return false;
  return insideBuilding(f.polygon, x, z);
}

// Clothes of a person. Those without a number of their own use the first.
const styleOf = (p: Pose | Walker) =>
  "route" in p && p.route === "palmeras"
    ? 0
    : (("style" in p ? p.style : undefined) ?? 0);
export class World {
  root = new T.Group();
  leaves = leafTexture();
  readonly sway = new T.Uniform(new T.Vector3());
  ortho = new T.TextureLoader().load("./palmas/palmas.jpg");
  sectors = new Map<string, T.Group>();
  pending = new Map<string, Promise<void>>();
  private needed = new Set<string>();
  tiles = new Map<string, Promise<number[][]>>();
  // Cars parked along ordinary streets, for each loaded sector.
  readonly rows = new Map<string, StreetCar[]>();
  // Walks along the pavements, and where those pavements are.
  readonly routes = new Map<string, Stroll[]>();
  private readonly fields = new Map<string, StreetField>();
  rowsVersion = 0;
  parkedNear(p: Point, reach: number) {
    const res: StreetCar[] = [];
    for (const row of this.rows.values())
      for (const car of row)
        if (Math.abs(car.x - p.x) < reach && Math.abs(car.z - p.z) < reach)
          res.push(car);
    return res;
  }
  net: Network;
  quality: number;
  closed = false;
  wet: boolean;
  reflection?: WetReflection;
  crossings = new Map<number, number>();
  signalOffset = 0;
  signals = new Map<number, ReturnType<typeof signalHead>>();
  people: Pedestrian[] = [];
  parkWalker?: Walker;
  junctionWalker?: Walker;
  arenaWalker?: Walker;
  avenueWalkers: Walker[] = [];
  riders: Rider[] = [];
  cyclists: Cyclist[] = [];
  bay?: Bay;
  parked: Parked[];
  shopReflection?: StreetReflections;
  footprints = new Map<string, Footprint[]>();
  trunks = new Map<string, Trunk[]>();
  readonly lamps = new StreetLighting();
  blocked(p: Pose, w: number, l: number) {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    for (const entries of this.footprints.values())
      for (const f of entries) {
        if (
          f.maxX < p.x - 4 ||
          f.minX > p.x + 4 ||
          f.maxZ < p.z - 4 ||
          f.minZ > p.z + 4
        )
          continue;
        if (contains(f, p.x, p.z)) return true;
        for (const x of [-l * 0.48, l * 0.48])
          for (const z of [-w * 0.46, w * 0.46])
            if (contains(f, p.x + c * x - s * z, p.z + s * x + c * z))
              return true;
      }
    return false;
  }
  constructor(net: Network, q: number, wet: boolean) {
    this.ortho.colorSpace = T.SRGBColorSpace;
    this.ortho.anisotropy = 4;
    this.net = net;
    this.quality = q;
    if (q > 0) this.sky = new Skylight(net);
    this.wet = wet;
    this.root.add(this.crowd.mesh);
    if (wet && q > 0) this.reflection = new WetReflection(q);
    this.bay = hoyaBay(net);
    this.parked = [
      ...(this.bay?.parked ?? []),
      ...fondosParking(net),
      ...centralParking(net),
      ...avenueParking(net),
      ...shoppingParking(net),
      ...lotOccupancy(net),
      ...padCars,
      ...kerbParking(net),
      ...schoolParking(net),
      ...courtCars,
      ...palmCars,
      ...forkCars,
      ...mouthCars,
      ...northCars,
      ...terraceCars,
      ...schoolLot(),
      ...alferezParking(net),
      ...upperParking(net),
      ...radialCars,
      ...sackCars,
      ...diegoCars,
      ...paradaCars,
      ...miniCars,
      ...dobleCars,
      ...penichetCars,
      ...pilarCars,
      ...radaCars,
      ...reinaCars,
      ...archCars,
      ...plazaCars,
      ...barryCars,
      ...westCars,
      ...acaciaCars,
      ...cocoteroCars,
    ];
  }
  markBay(bay: Bay) {
    const b = new Batch(undefined, this.lamps);
    const point = (along: number, right: number): V => {
      const { x, z } = offset(bay.center, along, right);
      return [x, this.height(x, z) + 0.051, z];
    };
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const x = i * bay.length * 0.5,
          z = j * bay.width * 0.5;
        const stripe = (u: number, v: number) =>
          b.quad(point(x, z), point(u, z), point(u, v), point(x, v), 0x6fffcc);
        stripe(x - i * 0.88, z - j * 0.095);
        stripe(x - i * 0.095, z - j * 0.54);
      }
    const marker = b.mesh();
    marker.name = "Referencia de estacionamiento de Academia";
    marker.material.emissive.setHex(0x238461);
    this.root.add(marker);
  }
  height = (x: number, z: number) => this.net.height(x, z);
  skyline?: Skyline;
  private shops?: T.Group;
  private venues?: T.Mesh;
  private bikePath?: T.Mesh;
  private park?: T.Mesh;
  ponds?: Ponds;
  private junction?: T.Mesh;
  private plaza?: T.Mesh;
  private tile(k: string) {
    if (!this.tiles.has(k))
      this.tiles.set(
        k,
        read("tiles/" + k + ".gz", this.net.meta)
          .then((data) => {
            const rows = JSON.parse(strFromU8(data));
            return k === "45_10" ? cityBlocks(rows) : rows;
          })
          .catch((error) => {
            this.tiles.delete(k);
            throw error;
          }),
      );
    return this.tiles.get(k)!;
  }
  private sky?: Skylight;
  private generation = 0;
  readonly departure = new DepartureWindow();
  private readonly queue = new SectorQueue();
  async update(p: Point, travelling = false) {
    const generation = ++this.generation;
    await Promise.all([this.net.prepareTerrain(p), this.sky?.prepare(p)]);
    if (this.closed || generation !== this.generation) return;
    const { x, z } = this.departure.focus(p),
      radius = this.quality === 2 ? 2 : 1,
      keys = new Set<string>(),
      jobs: Promise<void>[] = [];
    this.needed = keys;
    // Build the whole window for a cold start or teleport. At a normal
    // crossing the active cell and its colliders are already present.
    this.queue.focus(
      x,
      z,
      travelling && this.sectors.has(x + "_" + z) ? radius : 0,
    );
    for (let a = x - radius; a <= x + radius; a++)
      for (let d = z - radius; d <= z + radius; d++) {
        const k = a + "_" + d;
        keys.add(k);
        if (this.sectors.has(k)) continue;
        if (!this.pending.has(k))
          this.pending.set(
            k,
            this.make(a, d)
              .then((g) => {
                if (!g) return;
                if (this.closed || !this.needed.has(k)) {
                  dispose(g);
                  this.footprints.delete(k);
                  this.rows.delete(k);
                  this.routes.delete(k);
                  this.fields.delete(k);
                  this.trunks.delete(k);
                  this.lamps.delete(k);
                  return;
                }
                this.sectors.set(k, g);
                this.root.add(g);
              })
              .finally(() => this.pending.delete(k)),
          );
        jobs.push(this.pending.get(k)!);
      }
    for (const [k, g] of this.sectors)
      if (!keys.has(k)) {
        this.root.remove(g);
        dispose(g);
        this.sectors.delete(k);
        this.footprints.delete(k);
        if (this.rows.delete(k)) this.rowsVersion++;
        this.routes.delete(k);
        this.fields.delete(k);
        this.trunks.delete(k);
        this.lamps.delete(k);
      }
    for (const k of this.tiles.keys()) {
      const [a, d] = k.split("_").map(Number);
      if (
        Math.abs(a + 0.5 - p.x / 1000) > 2 ||
        Math.abs(d + 0.5 - p.z / 1000) > 2
      )
        this.tiles.delete(k);
    }
    const atRing = distance(p, centre) < (this.junction ? 680 : 620);
    if (atRing && !this.junction) {
      const model = new Batch(this.sky?.map, this.lamps);
      buildJunction(model, this.net, this.wet, this.quality > 0);
      this.junction = model.mesh(
        this.ortho,
        this.reflection,
        false,
        !!this.skyline,
      );
      if (this.reflection) this.junction.layers.set(1);
      this.junction.name = "Hoya · Lomo San Lázaro";
      this.root.add(this.junction);
      const props = new Batch(this.sky?.map, this.lamps);
      surroundings(props, this.net, this.quality > 0);
      this.plaza = props.mesh();
      this.plaza.castShadow = this.quality > 0;
      this.root.add(this.plaza);
    } else if (!atRing && this.junction) {
      this.root.remove(this.junction);
      dispose(this.junction);
      this.junction = undefined;
      if (this.plaza) {
        this.root.remove(this.plaza);
        dispose(this.plaza);
        this.plaza = undefined;
      }
    }
    const north =
      !!this.net.palmas &&
      Math.hypot(p.x - 45829, p.z - 11122) < (this.ponds ? 715 : 650);
    if (this.bay && north && !this.ponds) {
      this.ponds = new Ponds(
        new Batch(this.sky?.map, this.lamps),
        this.net,
        this.bay.origin,
        this.quality,
      );
      this.root.add(this.ponds.root);
    } else if (!north && this.ponds) {
      this.root.remove(this.ponds.root);
      this.ponds.reflection?.target.dispose();
      dispose(this.ponds.root);
      this.ponds = undefined;
    }
    const parkLocal =
      !!this.net.palmas &&
      Math.hypot(p.x - 45765, p.z - 11440) < (this.park ? 570 : 510);
    if (this.bay && parkLocal && !this.park) {
      const model = new Batch(this.sky?.map, this.lamps);
      buildPark(model, this.net, this.bay.origin, this.quality > 0);
      eastPatios(model, this.net, this.bay.origin, this.quality > 0);
      const shade =
        this.quality > 0 ? canopyShade(this.net, 285, 71) : undefined;
      const park = model.mesh(undefined, undefined, true, false, shade);
      this.park = park;
      if (shade)
        park.material.addEventListener("dispose", () => shade.map.dispose());
      this.park.name = "Parque Juan Pablo II";
      this.park.castShadow = this.quality > 0;
      this.root.add(this.park);
    } else if (!parkLocal && this.park) {
      this.root.remove(this.park);
      dispose(this.park);
      this.park = undefined;
    }
    const shopping =
      Math.hypot(p.x - 45188, p.z - 12016) < 1180 &&
      localVenues(this.net) &&
      !!this.net.meta.files["tiles/45_12.gz"];
    if (shopping && !this.shops)
      jobs.push(
        Promise.all([this.tile("45_11"), this.tile("45_12")]).then((tiles) => {
          if (this.closed || this.shops || generation !== this.generation)
            return;
          const model = new Batch(this.sky?.map, this.lamps),
            group = new T.Group(),
            colliders: Footprint[] = [],
            posts: Trunk[] = [];
          for (const rows of tiles)
            for (const row of rows) {
              const index = mallIndex(row);
              if (index < 0) continue;
              if (index > 1) {
                arcade(model, this.net, index, posts);
                continue;
              }
              shoppingCenter(model, group, this.net, index, this.quality > 0);
              colliders.push(footprint(row));
            }
          if (!colliders.length) return;
          const mesh = model.mesh(
            undefined,
            undefined,
            true,
            false,
            undefined,
            this.shopReflection,
          );
          mesh.castShadow = this.quality > 0;
          group.name = "Pintor Felo Monzón · Centros comerciales";
          group.add(mesh);
          this.footprints.set("comercio", colliders);
          this.trunks.set("comercio", posts);
          this.shops = group;
          this.root.add(group);
        }),
      );
    if (!shopping && this.shops) {
      this.root.remove(this.shops);
      dispose(this.shops);
      this.shops = undefined;
      this.footprints.delete("comercio");
      this.trunks.delete("comercio");
    }
    const local =
      Math.hypot(p.x - 45125, p.z - 11460) < 1230 && localVenues(this.net);
    if (local && !this.venues)
      jobs.push(
        this.tile("45_11").then((rows) => {
          if (this.closed || this.venues || generation !== this.generation)
            return;
          const model = new Batch(this.sky?.map, this.lamps),
            colliders: Footprint[] = [];
          buildVenues(rows, model, this.net, this.quality > 0);
          if (!model.xyz.length) return;
          for (const row of rows) {
            const id = venueId(row);
            if ((id && id !== 838660717) || westBuilding(model, row, this.net))
              colliders.push(footprint(row));
          }
          const track = new Batch(this.sky?.map, this.lamps);
          trackFrontage(track, this.net, this.wet);
          fondosStreet(track, model, this.net, this.wet, this.quality);
          this.bikePath = track.mesh(undefined, this.reflection);
          this.bikePath.name =
            "Matías Vega Guerra · Carril bici y Fondos del Segura";
          if (this.reflection) this.bikePath.layers.set(1);
          this.root.add(this.bikePath);
          courts(model, this.net, this.quality > 0);
          this.footprints.set("venues", colliders);
          this.venues = model.mesh(undefined, undefined, true);
          this.venues.name = "Ciudad Deportiva de Siete Palmas";
          this.venues.castShadow = true;
          this.lamps.set("venues", [...model.lamps, ...track.lamps]);
          this.root.add(this.venues);
        }),
      );
    if (!local && this.venues) {
      if (this.bikePath) {
        this.root.remove(this.bikePath);
        dispose(this.bikePath);
        this.bikePath = undefined;
      }
      this.root.remove(this.venues);
      dispose(this.venues);
      this.venues = undefined;
      this.footprints.delete("venues");
      this.lamps.delete("venues");
    }
    await Promise.all(jobs);
    if (!this.closed && generation === this.generation)
      this.skyline?.update(p, (k) => this.tile(k));
  }
  async make(cx: number, cz: number) {
    const originX = cx * size,
      originZ = cz * size,
      net = this.net,
      H = this.height,
      group = new T.Group();
    const inside = (x: number, z: number) =>
      x >= originX && x < originX + size && z >= originZ && z < originZ + size;
    const tiles: Promise<number[][]>[] = [];
    for (
      let x = Math.floor(originX / 1000);
      x <= Math.floor((originX + size) / 1000);
      x++
    )
      for (
        let z = Math.floor(originZ / 1000);
        z <= Math.floor((originZ + size) / 1000);
        z++
      ) {
        const k = x + "_" + z,
          file = "tiles/" + k + ".gz";
        if (!net.meta.files[file]) continue;
        tiles.push(this.tile(k));
      }
    const blocks = await Promise.all(tiles);
    const sector = cx + "_" + cz;
    if (this.closed || !this.needed.has(sector)) return;
    await this.queue.wait(cx, cz);
    // The car may have crossed back while waiting. No geometry, signals
    // or collision data have been allocated for this sector yet.
    if (this.closed || !this.needed.has(sector)) return;
    const budget = this.queue.budget(cx, cz);
    // Keep incomplete geometry and colliders private until every phase
    // has finished. A refocus can release a waiter just to cancel it.
    const cancelled = async () => {
      const wait = budget?.();
      if (wait) await wait;
      if (!this.closed && this.needed.has(sector)) return false;
      dispose(group);
      return true;
    };
    const sky = nearAtlas({ x: originX + 80, z: originZ + 80 }, 80)
      ? this.sky?.map
      : undefined;
    const b = new Batch(sky, this.lamps),
      houses = new Map<number, Batch>(),
      props = new Batch(sky, this.lamps),
      rand = rng(cx * 573 + cz);
    const nearby = net.near(originX + 80, originZ + 80, 110);
    const bores = Array.from(nearby)
      .filter(
        (i) =>
          net.way(i)[8] < 0 && net.len(i) > 0.05 && !net.gc23.byEdge.has(i),
      )
      .map((i) => bore(net, i));
    const local =
      originX < 46460 &&
      originX + size > 46365 &&
      originZ < 11810 &&
      originZ + size > 11025;
    const tunnels = local ? [...bores, ...net.gc23.cuts(nearby)] : bores;
    let earthCuts = local ? [...bores, ...net.gc23.cuts(nearby, true)] : bores;
    const western =
      !!net.bends.byEdge.size &&
      originX < 44688 &&
      originX + size > 44511 &&
      originZ < 11812 &&
      originZ + size > 11410;
    if (
      net.bends.byEdge.size &&
      originX < 44746 &&
      originX + size > 44321 &&
      originZ < 11541 &&
      originZ + size > 11430
    )
      pylons(props, net, inside, this.quality === 0);
    if (
      net.palmas &&
      originX < 46703 &&
      originX + size > 45968 &&
      originZ < 10455 &&
      originZ + size > 9890
    )
      pylons(props, net, inside, this.quality === 0, rada.towers);
    if (western) {
      const road = countryRoad(
        new Batch(undefined, this.lamps),
        props,
        net,
        inside,
        this.quality === 0,
        this.reflection,
      );
      if (road) group.add(road);
    }
    if (
      net.ramp.byEdge.size &&
      originX < 46410 &&
      originX + size > 46235 &&
      originZ < 12242 &&
      originZ + size > 11708
    ) {
      earthCuts = [...earthCuts, ...net.ramp.cuts(originZ, originZ + size)];
      const road = approach(
        new Batch(undefined, this.lamps),
        props,
        net,
        inside,
        this.quality === 0,
        this.reflection,
      );
      if (road) group.add(road);
    }
    if (budget && (await cancelled())) return;
    if (local) {
      const road = gallery(
        new Batch(undefined, this.lamps),
        net,
        nearby,
        inside,
        this.quality > 0,
        this.reflection,
      );
      if (road) group.add(road);
    }
    if (budget && (await cancelled())) return;
    const overlay = new Batch(undefined, this.lamps);
    if (tunnels.length)
      for (const parts of [b, props]) {
        parts.cuts = tunnels;
        parts.overlay = overlay;
      }
    let ramblasBatch: Batch | undefined;
    const trees: Trunk[] = [];
    const footprints: Footprint[] = [];
    const key = cx * 512 + cz;
    const additions = net.palmas?.city.additions[key] || [];
    const shared = additions.length
      ? partyWalls(net.palmas!.city.additions, key)
      : undefined;
    for (const rows of [...blocks, additions, western ? hillside : []])
      for (const pts of rows) {
        if (inside(pts[1] / 10, pts[2] / 10)) {
          if (mallIndex(pts) >= 0 || venueId(pts) || isWest(pts)) continue;
          const part = ramblasPart(pts);
          if (part) {
            const gates = ramblasGates(part, net);
            if (part.floors) footprints.push(footprint(gates?.ground ?? pts));
            if (gates) footprints.push(footprint(gates.rail));
            ramblasBatch ??= new Batch(sky, this.lamps);
            ramblasBatch.architecture = true;
            ramblasBuilding(
              ramblasBatch,
              part,
              net,
              this.quality > 0,
              trees,
              group,
              gates,
            );
            continue;
          }
          const station = forecourtBuilding(pts);
          if (station === 0 || station === 3) continue;
          footprints.push(footprint(pts));
          if (station >= 0 || southBuilding(pts) || sportsHall(pts)) continue;
          if (gardenBuilding(pts)) continue;
          // Split the detailed frontages around the sector centre. Each
          // mirror, sun and reflection camera can then reject a whole
          // block, without changing the triangles or cutting a building.
          let section = 0;
          if (this.quality > 0) {
            let x = 0,
              z = 0;
            const n = (pts.length - 1) / 2;
            for (let j = 1; j < pts.length; j += 2) {
              x += pts[j];
              z += pts[j + 1];
            }
            section =
              Number(x >= 10 * n * (originX + size / 2)) +
              2 * Number(z >= 10 * n * (originZ + size / 2));
          }
          let batch = houses.get(section);
          if (!batch) {
            batch = new Batch(sky, this.lamps);
            batch.architecture = true;
            if (tunnels.length) {
              batch.cuts = tunnels;
              batch.overlay = overlay;
            }
            houses.set(section, batch);
          }
          building(batch, pts, net, this.quality > 0, shared?.get(pts));
        }
      }
    if (budget && (await cancelled())) return;
    if (ramblasBatch) {
      const mesh = ramblasBatch.mesh(
        undefined,
        undefined,
        true,
        !!this.skyline,
        undefined,
        this.shopReflection,
      );
      mesh.name = "las-ramblas";
      mesh.castShadow = true;
      group.add(mesh);
    }
    streets(
      group,
      b,
      props,
      net,
      key,
      this.leaves,
      this.quality,
      palm,
      trees,
      this.sway,
    );
    schoolArea(group, b, props, net, inside, trees);
    if (
      Math.abs(originX + 80 - 46011) < 160 &&
      Math.abs(originZ + 80 - 10668) < 166
    )
      courtGround(b, props, net, inside, (data) =>
        footprints.push(footprint(data)),
      );
    if (
      Math.abs(originX + 80 - 46043) < 114 &&
      Math.abs(originZ + 80 - 10762) < 144
    )
      riseGround(b, props, net, inside, trees, this.quality > 0, (data) =>
        footprints.push(footprint(data)),
      );
    pirezLot(b, props, net, inside, (data) => footprints.push(footprint(data)));
    if (
      Math.abs(originX + 80 - 45952) < 168 &&
      Math.abs(originZ + 80 - 10592) < 164
    )
      aulagaBank(b, props, net, inside, (data) =>
        footprints.push(footprint(data)),
      );
    if (Math.abs(originX - 45837) < 255 && Math.abs(originZ - 11273) < 495) {
      hoyaAxis(props, net, inside);
      privateFrontage(b, net, inside, this.wet ? 0x343b40 : asphalt);
    }
    for (const batch of houses.values()) {
      if (!batch.xyz.length) continue;
      const mesh = batch.mesh(
        undefined,
        undefined,
        false,
        !!this.skyline,
        undefined,
        this.shopReflection,
      );
      mesh.castShadow = true;
      group.add(mesh);
    }
    if (budget && (await cancelled())) return;
    b.cuts = undefined;
    const arenaBase =
      net.palmas &&
      Math.abs(originX - 45100) < 365 &&
      Math.abs(originZ - 11300) < 455
        ? net.groundHeight(45034, 11302.5)
        : 0;
    const terrain = (x: number, z: number): V => {
      const h =
        x >= 46085 && x <= 46155 && z >= 10635 && z <= 10710
          ? hillTerrain(net, x, z, H(x, z))
          : H(x, z);
      const ground =
        x > 46129 && x < 46225 && z > 10690 && z < 10735
          ? serviceTerrain(net, x, z, h)
          : h;
      return [
        x,
        (x > 46040 && x < 46110 && z > 10608 && z < 10898
          ? terraceTerrain(x, z, h, net)
          : western
            ? net.bends.terrain(net, x, z, h)
            : arenaBase
              ? arenaTerrain(x, z, h, arenaBase)
              : this.bay
                ? parkTerrain(x, z, ground)
                : ground) -
          0.48 -
          (net.levels?.touches(x, z)
            ? net.levels.onSlope(x, z)
              ? slopeSink
              : net.levels.behind(x, z)
            : 0) -
          // Clear the coarse terrain triangles beneath the staircase only.
          (x === 46050 && (z === 10795 || z === 10800) ? 1.45 : 0),
        z,
      ];
    };
    const intersection =
      cx >= 287 && cx <= 288 && cz >= 67 && cz <= 69
        ? new Batch(sky, this.lamps)
        : undefined;
    if (intersection)
      buildAlferez(
        intersection,
        props,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality > 0,
      );
    if (inside(forecourt.x, forecourt.z)) {
      const shop = new Batch(undefined, this.lamps);
      shop.architecture = true;
      buildForecourt(b, props, group, net, this.wet, this.quality > 0, shop);
      const mesh = shop.mesh(
        undefined,
        undefined,
        true,
        !!this.skyline,
        undefined,
        this.shopReflection,
      );
      mesh.castShadow = true;
      group.add(mesh);
    }
    if (
      originX < 45971 &&
      originX + size > 45888 &&
      originZ < 11605 &&
      originZ + size > 11330 &&
      Array.from(nearby).some(
        (i) => upperIndex(net.way(i)[0], net.segment(i).a.z) >= 0,
      )
    )
      buildUpperRoad(b, props, net, this.wet, inside);
    if (inside(harald.x, harald.z) && net.palmas)
      buildHarald(b, props, net, this.wet);
    if (this.bay && inside(45824, 11468)) {
      buildPlot(props, net, this.quality > 0);
      buildUpperPlot(props, net, this.quality > 0);
    }
    if (inside(southSite.x, southSite.z)) {
      const school = new Batch(undefined, this.lamps);
      buildSouth(school, net, this.quality > 0);
      const mesh = school.mesh(undefined, undefined, false, !!this.skyline);
      mesh.name = "Hoya · Los Tarahales";
      mesh.castShadow = true;
      group.add(mesh);
    }
    if (inside(diaz.x, diaz.z) && net.diaz.size)
      buildDiaz(b, props, net, this.wet, this.quality > 0);
    if (inside(escaleritas.x, escaleritas.z))
      buildEscaleritas(b, props, net, this.wet, this.quality > 0);
    const commercial =
      Math.abs(originX + 80 - 45250) <= 300 &&
      Math.abs(originZ + 80 - 12010) <= 330
        ? new Batch(sky, this.lamps)
        : undefined;
    if (commercial && inside(farinos.x, farinos.z))
      buildFarinos(
        b,
        props,
        net,
        this.wet ? 0x343b40 : asphalt,
        this.quality > 0,
        commercial,
      );
    // This sector also carries the longitudinal map for Hoya. Use a
    // separate material for the four arms without recompiling the shader.
    const junction = inside(feria.x, feria.z)
      ? new Batch(sky, this.lamps)
      : undefined;
    if (junction)
      buildFeria(
        junction,
        props,
        net,
        this.wet ? 0x343b40 : asphalt,
        this.quality > 0,
      );
    if (commercial)
      commercialStreet(
        group,
        b,
        props,
        net,
        inside,
        commercial,
        this.wet ? 0x343b40 : asphalt,
      );
    const schoolRoad =
      Math.abs(originX + 80 - 45993) < 175 &&
      Math.abs(originZ + 80 - 10716) < 248
        ? new Batch(sky, this.lamps)
        : undefined;
    if (schoolRoad)
      schoolStreet(
        b,
        props,
        schoolRoad,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        trees,
        (data) => footprints.push(footprint(data)),
      );
    const promenade =
      Math.abs(originX + 80 - 45512) < 219 &&
      Math.abs(originZ + 80 - 11254) < 365
        ? new Batch(sky, this.lamps)
        : undefined;
    if (
      Math.abs(originX + 80 - 46181) < 140 &&
      Math.abs(originZ + 80 - 10703) < 110
    )
      serviceScene(b, props, net, inside, trees, this.wet ? 0x343b40 : asphalt);
    if (
      Math.abs(originX + 80 - 46231) < 110 &&
      Math.abs(originZ + 80 - 10688) < 144
    )
      diegoScene(b, props, net, inside, trees, this.wet ? 0x343b40 : asphalt);
    if (
      Math.abs(originX + 80 - 46245) < 112 &&
      Math.abs(originZ + 80 - 10607) < 133
    ) {
      diegoScene(
        b,
        props,
        net,
        inside,
        trees,
        this.wet ? 0x343b40 : asphalt,
        true,
      );
      stop74(group, props, net, inside, trees);
    }
    if (
      Math.abs(originX + 80 - 46253) < 122 &&
      Math.abs(originZ + 80 - 10554) < 126
    )
      miniScene(b, props, net, inside, trees, this.wet ? 0x343b40 : asphalt);
    if (
      Math.abs(originX + 80 - 46280) < 148 &&
      Math.abs(originZ + 80 - 10394) < 225
    ) {
      dobleScene(b, props, net, inside, trees, this.wet ? 0x343b40 : asphalt);
      stop76(group, props, net, inside, trees);
    }
    if (
      Math.abs(originX + 80 - 46328) < 148 &&
      Math.abs(originZ + 80 - 10230) < 161
    )
      penichetScene(
        b,
        props,
        net,
        inside,
        trees,
        this.wet ? 0x343b40 : asphalt,
      );
    if (
      Math.abs(originX + 80 - 46322) < 399 &&
      Math.abs(originZ + 80 - 10151) < 338
    )
      pilarScene(
        b,
        props,
        net,
        inside,
        trees,
        this.wet ? 0x343b40 : asphalt,
        group,
        this.quality,
        this.sway,
      );
    if (
      net.palmas &&
      ((cx === 285 && cz === 64) ||
        ((cx === 286 || cx === 287) && (cz === 64 || cz === 65)))
    )
      profesorScene(
        b,
        props,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && (cx === 286 || cx === 287) && (cz === 62 || cz === 63))
      ramblasPlaza(props, net, inside, trees, this.quality > 0);
    if (net.palmas && cx === 286 && cz >= 61 && cz <= 62)
      nardoScene(
        b,
        props,
        trees,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && cx >= 286 && cx <= 287 && cz >= 60 && cz <= 62)
      acaciaScene(
        b,
        props,
        trees,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && cx === 287 && cz >= 60 && cz <= 61)
      cocoteroScene(
        b,
        props,
        trees,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && cx >= 285 && cx <= 286 && cz >= 61 && cz <= 62)
      violetaScene(
        b,
        props,
        trees,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && cx >= 285 && cx <= 286 && cz >= 61 && cz <= 62)
      mimosaScene(
        b,
        props,
        trees,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && cx >= 286 && cx <= 287 && cz >= 62 && cz <= 63)
      ojedaScene(
        b,
        props,
        trees,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && cx >= 285 && cx <= 287 && cz >= 62 && cz <= 64)
      juanScene(
        b,
        props,
        trees,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && cx >= 285 && cx <= 286 && cz >= 63 && cz <= 64)
      gregorioScene(
        b,
        props,
        trees,
        net,
        inside,
        this.wet ? 0x343b40 : asphalt,
        this.quality,
      );
    if (net.palmas && cx >= 285 && cx <= 286 && cz >= 64 && cz <= 65)
      archCourts(b, net, inside);
    if ((cx === 287 || cx === 288) && (cz === 62 || cz === 63))
      lotCover(props, inside, terrain, this.quality);
    if ((cx === 287 || cx === 288) && (cz === 63 || cz === 64 || cz === 65))
      bankCover(props, inside, terrain, this.quality);
    if (net.palmas && (cx === 286 || cx === 287) && (cz === 65 || cz === 66))
      bankCover(props, inside, terrain, this.quality, albahacaBank);
    avenuesScene(
      b,
      props,
      net,
      group,
      inside,
      originX + 80,
      originZ + 80,
      this.wet ? 0x343b40 : asphalt,
      promenade,
      trees,
      (data) => footprints.push(footprint(data)),
    );
    if (budget && (await cancelled())) return;
    const sideways = !measured({ x: originX + 80, z: originZ + 80 });
    const field = sideways
      ? new StreetField(
          net,
          net.near(originX + 80, originZ + 80, 135),
          [...blocks, additions].flat().filter((r) => {
            const x = r[1] / 10 - originX - 80,
              z = r[2] / 10 - originZ - 80;
            return Math.abs(x) < 190 && Math.abs(z) < 190;
          }),
        )
      : undefined;
    const cars: StreetCar[] = [],
      trail = field && new Trail(originX, originZ, size);
    if (field) {
      for (const bay of field.bays)
        for (const car of field.parked(net, bay))
          if (inside(car.x, car.z)) cars.push(car);
      // The filling between carriageways stays out of the tunnels.
      b.cuts = tunnels.length ? tunnels : undefined;
      const work = pavements(
        field,
        originX,
        originZ,
        size,
        (p, q, r, cover) => {
          // A pavement ends at the edge of an underpass.
          if (
            net.levels?.touches(p[0], p[2]) &&
            cover !== "road" &&
            [p, q, r].some((v) => net.levels!.below(v[0], v[2]))
          )
            return;
          const at = ([x, h, z]: V): V => [x, H(x, z) + h, z];
          const color = cover === "road" && this.wet ? 0x343b40 : covers[cover];
          b.tri(at(p), at(q), at(r), color);
        },
        trail,
      );
      while (!work.next().done) if (budget && (await cancelled())) return;
      b.cuts = undefined;
    }
    if (budget && (await cancelled())) return;
    for (const i of nearby) {
      if (
        net.gc23.byEdge.has(i) ||
        net.ramp.byEdge.has(i) ||
        net.bends.byEdge.has(i) ||
        net.bends.accessRoad(i) ||
        ojedaWays.has(net.way(i)[0]) ||
        gregorioWays.has(net.way(i)[0]) ||
        profesorWays.has(net.way(i)[0]) ||
        ringWays.has(net.way(i)[0]) ||
        roundWays.has(net.way(i)[0])
      )
        continue;
      const { a, yaw } = net.segment(i),
        r = net.way(i),
        w = width(r),
        l = net.len(i),
        n = lanes(r),
        cos = Math.cos(yaw),
        sin = Math.sin(yaw);
      b.cuts = r[8] < 0 ? undefined : tunnels;
      // Meet the adjacent pavement at the bisector of the corner. Parallel
      // offsets at two independent headings otherwise leave triangular holes.
      const miter = (side: number) => {
        if (r[0] !== 32196776 && !falla(r, a.z)) return 0;
        const next = net
          .choices(i * side)
          .find(
            (j) =>
              net.way(j)[0] === r[0] ||
              (falla(r, a.z) &&
                falla(net.way(j), net.segment(Math.abs(j)).a.z)),
          );
        if (!next) return 0;
        const bend = angle(net.segment(next).yaw - net.segment(i * side).yaw);
        return Math.abs(bend) < 0.35 ? -Math.tan(bend * 0.5) : 0;
      };
      const byPark = i === -(this.bay?.edge ?? 0);
      const atStart = miter(-1),
        atEnd = miter(1);
      const groundPoint = (
        station: number,
        q: number,
        h = 0,
        d = station,
      ): V => {
        const x = a.x + cos * station - sin * q,
          z = a.z + sin * station + cos * q;
        const deck = net.decks.get(i);
        return [
          x,
          (deck
            ? deck[0] + (deck[1] - deck[0]) * clamp(d / l, 0, 1)
            : net.ramp.north.has(i) || net.ramp.approach(i)
              ? net.roadHeight({ x, z }, i)
              : H(x, z)) + h,
          z,
        ];
      };
      const f = (d: number, q: number, h = 0): V => {
        if (byPark && q < -3.5)
          q -= (eastLip(d) - 5.33) * Math.min(1, (-q - 3.5) / 1.34);
        // Preserve the inner edge of the lane and the line of the park
        // fence. Only the shoulder, gutter and near paving follow the lip.
        if (byPark && q > 3.12)
          q +=
            (westLip(d) - 5.33) *
            clamp(Math.min((q - 3.12) / 1.7, (10.18 - q) / 3.9), 0, 1);
        return groundPoint(
          d + q * (d === 0 ? atStart : d === l ? atEnd : 0),
          q,
          h,
          d,
        );
      };
      const [low, high] = r[8] < 0 ? lining(net, i) : [0, 0],
        roof = (d: number) => low + ((high - low) * d) / l;
      // A barrier leaves the way clear where another road joins.
      let beside: number[] | undefined;
      const joined = (d: number, end: number, q: number, sign: number) => {
        if (!field) return false;
        beside ??= [
          ...net.near(a.x + (cos * l) / 2, a.z + (sin * l) / 2, l / 2 + 14),
        ].filter((j) => j !== i && net.len(j) > 0.1);
        const [x, y, z] = f((d + end) / 2, q + sign * 0.2);
        return beside.some(
          (j) =>
            net.project({ x, z }, j).d < width(net.way(j)) / 2 - 0.1 &&
            Math.abs(net.roadHeight({ x, z }, j) - y) < 1,
        );
      };
      let homeSurface = false;
      const panel = (
        d: number,
        end: number,
        u: number,
        v: number,
        h: number,
        color: number,
      ) => {
        const start = b.xyz.length;
        b.quad(f(d, u, h), f(end, u, h), f(end, v, h), f(d, v, h), color);
        if (homeSurface && h === 0) bindHomePanel(b, start, originZ, size);
      };
      const surface = pavementCode[roadMaterial(r[12].surface)];
      const kerbed = !!field && street(net, i),
        houses =
          kerbed &&
          [-1, 1].some((side) =>
            field.onPavement(
              a.x + (cos * l) / 2 - side * sin * (w / 2 + 1),
              a.z + (sin * l) / 2 + side * cos * (w / 2 + 1),
            ),
          );
      const urban = field
        ? houses
        : r[3] >= 4 &&
          r[3] <= 7 &&
          !r[8] &&
          (surface < 4 ||
            ["both", "left", "right", "yes"].includes(r[12].sidewalk));
      if (
        !inside(a.x, a.z) &&
        !inside(a.x + l * cos, a.z + l * sin) &&
        (Math.max(a.x, a.x + l * cos) < originX ||
          Math.min(a.x, a.x + l * cos) > originX + size ||
          Math.max(a.z, a.z + l * sin) < originZ ||
          Math.min(a.z, a.z + l * sin) > originZ + size)
      )
        continue;
      if (fondosSection(r[0], a.z)) continue;
      const boulevard = falla(r, a.z);
      const platform = busBays(r, a.z),
        northExit = r[0] === 44886592 && Math.abs(a.z - 10662.5) < 0.2;
      const southExit = r[0] === 1248256105 && Math.abs(a.z - 10818.1) < 0.2;
      const pirezEntry = r[0] === 158895468 && Math.abs(a.x - 45948.2) < 0.1;
      const bendLink = r[0] === 158895468 ? courtLink(a) : -1;
      const upperLink = r[0] === 158895468 ? riseLink(a.z) : -1;
      const northJoin = r[0] === palmWay && Math.abs(a.z - 10607) < 0.05;
      const southPalm = r[0] === palmWay && Math.abs(a.z - 10797.8) < 0.05;
      const pirezCut =
        r[0] === palmWay && Math.abs(a.z - 10873.1) < 0.05 ? exitCut : 0;
      const schoolSection =
        pirezEntry ||
        (r[0] === palmWay &&
          (Math.abs(a.z - 10651.7) < 0.05 || Math.abs(a.z - 10629) < 0.05)) ||
        southPalm ||
        (r[0] === palmWay && Math.abs(a.z - 10831.6) < 0.05) ||
        upperLink === 3 ||
        bendLink >= 0 ||
        upperLink === 1 ||
        upperLink === 2 ||
        (r[0] === 44886592 && Math.abs(a.z - 10645.6) < 0.1) ||
        (r[0] === 159554256 &&
          (Math.abs(a.x - 45920.2) < 0.1 || Math.abs(a.x - 45936.8) < 0.1)) ||
        platform ||
        northExit ||
        southExit ||
        (r[0] === 158895484 && Math.abs(a.z - 10824.7) < 0.2);
      const hoya = r[0] === 32196776,
        crossing = byPark;
      const city = !!net.palmas && a.x > 38000 && a.x < 54000 && a.z < 18000;
      const roadColor = r[8] < 0 ? 0x393936 : this.wet ? 0x343b40 : asphalt;
      if ((r[0] === parkAccess || r[0] === signalAccess) && this.bay) {
        if (inside(a.x, a.z))
          parkApron(b, net, f, w / 2, roadColor, r[0] === signalAccess);
        continue;
      }
      const raised = net.devices.edges.get(i);
      if (raised)
        for (const d of raised)
          if (d.owner === i && inside(d.x, d.z))
            raisedRoad(b, net, d, roadColor);
      const avenue = avenueEdge(r[0], a);
      const trim =
        mimosaTrim(i, l) ??
        ojedaTrim(i, l) ??
        juanTrim(i, l) ??
        gregorioTrim(i, l) ??
        profesorTrim(i, l) ??
        pilarTrim(i, l) ??
        dobleTrim(i, l) ??
        miniTrim(i, l) ??
        (paradaSection(r[0], a.z) ||
        diegoSection(r[0], a.z) ||
        (r[0] === 1304250006 && a.x === 46235.5 && a.z === 10660.1)
          ? { start: 0, end: 0 }
          : r[0] === sackWay
            ? { start: 0, end: Math.max(0, l - sackEnd) }
            : !avenue &&
              (avenueTrim(r[0], a, net.segment(i).b, l) ??
                radialTrim(r[0], a, net.segment(i).b, l)));
      const ringArm = ringArms.has(r[0]);
      const mouth = ringArm && (r[0] === 820950676 || r[0] === 158857616);
      if (mouth && !trim && !avenue && valerianoRadius(a) < 34) continue;
      const roadStart = trim ? trim.start : pirezCut,
        roadEnd = trim ? trim.end : l;
      const arm = armIndex(r[0], a);
      const court = r[0] === arenaWay && localVenues(net);
      const startU = court ? arenaCoords(a).u : Infinity;
      const southApproach =
        court &&
        startU < arenaStart &&
        Math.abs(arenaCoords(net.segment(i).b).u) < 0.01;
      const fitted =
        terraceLink(r[0], a.z) ||
        schoolSection ||
        upperIndex(r[0], a.z) >= 0 ||
        (startU >= arenaStart && startU < arenaEnd - 0.01);
      for (const d of avenue || fitted || net.diaz.has(i) ? [] : [0, l]) {
        if (
          (northJoin && d === l) ||
          d < roadStart ||
          d > roadEnd ||
          (trim && !trim.end) ||
          replacedArm(arm, d) ||
          (southApproach && d === l)
        )
          continue;
        const [x, y, z] = f(d, 0);
        if (
          inside(x, z) &&
          !(ringArm && valerianoRadius({ x, z }) < valerianoOuter + 1) &&
          !(upperWay(r[0]) && roundRadius({ x, z }) < 40.85) &&
          !omitService(r[0], { x, z }) &&
          !farinosClip(r[0], { x, z }) &&
          !feriaClip(r[0], { x, z }) &&
          !alferezClip(r[0], { x, z }) &&
          !inJunction(r[0], { x, z })
        ) {
          const start = b.xyz.length;
          if (!(net.ramp.north.has(i) && Math.abs(z - 11968) < 1))
            b.circle(
              x,
              y - 0.018,
              z,
              w * 0.5,
              roadColor,
              r[8]
                ? undefined
                : net.ramp.approach(i)
                  ? (x, z) => net.roadHeight({ x, z }, i)
                  : H,
            );
          if (surface) b.pavement.add(start, b.xyz.length, surface, cos, sin);
        }
      }
      for (
        let d = roadStart;
        !avenue &&
        !fitted &&
        !net.diaz.has(i) &&
        d < (northJoin ? northCut : roadEnd);
        d += 3
      ) {
        const end = Math.min(d + 3, roadEnd);
        const mid = (end + d) / 2;
        if (replacedArm(arm, mid) || (southApproach && d >= 63)) continue;
        if (!inside(a.x + cos * mid, a.z + sin * mid)) continue;
        if (inJunction(r[0], { x: a.x + cos * mid, z: a.z + sin * mid }))
          continue;
        const midPoint = { x: a.x + cos * mid, z: a.z + sin * mid };
        if (upperWay(r[0]) && roundRadius(midPoint) < 39.6) continue;
        if (
          omitService(r[0], midPoint) ||
          replacedMall(i, mid, l) ||
          farinosClip(r[0], midPoint) ||
          shoppingRoad(r[0], midPoint)
        )
          continue;
        if (feriaClip(r[0], midPoint) || alferezClip(r[0], midPoint)) continue;
        if (ringArm && valerianoRadius(midPoint) < valerianoOuter - 2) continue;
        const survey = nearbySignal(r[0], midPoint);
        const uSurvey =
          hoya || survey ? signalFrame(midPoint, survey).u : Infinity;
        if (r[0] === sharedWay) {
          sharedStreet(b, f, d, end, cos, sin);
          continue;
        }
        // Cover the outer stop bars on both adjoining segments as well.
        homeSurface =
          hoya && !!this.bay && midPoint.z >= 10965 && midPoint.z <= 11517;
        for (let j = 0; j < n; j++) {
          const u = -w / 2 + (w * j) / n,
            v = u + w / n;
          const start = b.xyz.length;
          panel(d, end, u, v, 0, roadColor);
          if (surface) b.pavement.add(start, b.xyz.length, surface, cos, sin);
          if (
            j &&
            !homeSurface &&
            !(ringArm && valerianoRadius(midPoint) < valerianoOuter + 1.6) &&
            !(hoya ? coversAxis(uSurvey) : Math.abs(uSurvey) < 6) &&
            surface < 4 &&
            !inJunction(r[0], { x: a.x + cos * mid, z: a.z + sin * mid }, 43) &&
            d % 6 === 0 &&
            d > 0 &&
            end < l - 0.2 &&
            !raised?.some(
              (dev) =>
                Math.hypot(dev.x - a.x - cos * mid, dev.z - a.z - sin * mid) <
                dev.half + 2.2,
            ) &&
            !crossing &&
            (r[0] !== arenaWay || Math.abs(a.z - 11393.5 + sin * mid) > 5)
          )
            panel(d, end, u - 0.068, u + 0.068, 0.032, 0xf5f2df);
        }
        for (const sign of [-1, 1]) {
          if (splitInfill(r[0], midPoint, sign)) continue;
          if (ringArm && valerianoRadius(midPoint) < valerianoOuter + 1.6)
            continue;
          if (
            r[0] === 1248256105 &&
            Math.abs(a.z - 10839.9) < 0.2 &&
            sign > 0 &&
            d >= 18
          )
            continue;
          if (r[0] === arenaWay && a.z <= 11725.6 && a.z > 11190) continue;
          const extra = lateralSpace(r, l, a.z);
          const q = sign * (w / 2 + extra);
          if (extra) {
            panel(d, end, (sign * w) / 2, q, 0, roadColor);
            if (
              !homeSurface &&
              (sign < 0 || boulevard) &&
              !raised?.some(
                (dev) =>
                  Math.hypot(dev.x - a.x - cos * mid, dev.z - a.z - sin * mid) <
                  dev.half + 2.2,
              ) &&
              d > 3 &&
              end < l - 4 &&
              d % 6 === 0 &&
              !crossing
            ) {
              panel(
                d,
                d + 1,
                (sign * w) / 2 - 0.055,
                (sign * w) / 2 + 0.055,
                0.032,
                0xdfded5,
              );
            }
          }
          if (!urban && !r[8]) {
            const outer = q + sign * (surface >= 4 ? 1.19 : 0.76);
            const start = b.xyz.length;
            b.quad(
              f(d, q),
              f(end, q),
              f(end, outer, -0.62),
              f(d, outer, -0.62),
              0x847563,
            );
            b.pavement.add(
              start,
              b.xyz.length,
              surface >= 4 ? surface : 5,
              cos,
              sin,
            );
          }
          if (!urban && r[3] < 5 && surface < 4)
            panel(d, end, q - 0.24 * sign, q - 0.11 * sign, 0.03, 0xeee9d9);
          const frontageWalk = hoya && a.z >= 10962 && a.z < 11570;
          if (
            !frontageWalk &&
            urban &&
            d >= 3 &&
            end < l - 3 &&
            d % 33 === 6 &&
            sign === 1 &&
            (!crossing || d < 202)
          ) {
            // Lamp posts stand next to the kerb.
            // Rows of parked cars move the kerb.
            const rows = [0.6, 0.6 + bayWidth].find((o) => {
                const [x, , z] = f(d, q + o);
                return field?.onPavement(x, z, 0.4);
              }),
              back = field ? (rows ?? 0.6) : 1.24,
              pos = f(d, q + back * sign);
            if (rows)
              trees.push({
                x: pos[0],
                z: pos[2],
                radius: 0.075,
                fixture: "lamp",
              });
            if (
              field
                ? rows
                : net.nearest({ x: pos[0], z: pos[2] }, 10).d > w / 2 + 0.5
            ) {
              b.beam(pos, f(d, q + back, 6.4), 0.065, 0x494e4a);
              b.beam(f(d, q + back, 6.4), f(d, q - 0.67, 6.8), 0.07, 0x41494e);
              b.beam(
                f(d, q - 0.66, 6.8),
                f(d, q - 1.42, 6.8),
                0.14,
                streetLens(0xffefd1),
              );
              props.lamps.push(f(d, q - 1.04, 6.6));
            }
          }
          if (boulevard) {
            // Keep both pavements continuous around the platforms. Extend
            // the paving to the facade and leave space for the north junction.
            if (a.z > 12135 || d >= 3) {
              sidewalk(b, f, d, end, q, false, false);
              const outer = q + sign * 4.85;
              b.quad(
                f(d, outer, 0.12),
                f(end, outer, 0.12),
                f(end, outer + sign * 6.4, -0.19),
                f(d, outer + sign * 6.4, -0.19),
                0x9e9786,
              );
            }
          } else if (field) {
            // Walls, bridges and barriers follow below.
            const by = f(d, q + sign * 0.8),
              paved =
                urban &&
                d >= 3 &&
                end <= l - 3 &&
                field.onPavement(by[0], by[2]);
            if (paved && d % 24 === 12)
              for (let k = -1; k < 6; k++)
                panel(
                  d + 0.08 * k + (k < 0 ? 0.08 : 0),
                  d + (k < 0 ? 0.57 : 0.08 * k + 0.032),
                  q - sign * 0.37,
                  q - sign * 0.05,
                  k < 0 ? 0.025 : 0.033,
                  k < 0 ? 0x272d31 : 0x64666a,
                );
            if (
              paved &&
              !city &&
              d % 24 === 12 &&
              sign === -1 &&
              rand() > 0.35
            ) {
              for (const o of [0.72, 0.72 + bayWidth]) {
                const [x, y, z] = f(d, q - o);
                if (!field.onPavement(x, z, 0.6)) continue;
                palm(b, x, y, z, 4.6 + rand() * 2.5);
                trees.push({ x, z, radius: 0.16 });
                break;
              }
            }
          } else if (survey && survey !== central && Math.abs(uSurvey) < 9.6) {
            rampWalk(b, survey, f, d, end, uSurvey - mid, sign);
          } else if (frontageWalk) {
            const driveway = (z: number) =>
              sign < 0 &&
              (Math.abs(z - 11073.5) < 0.2 ||
                Math.abs(z - 11226.7) < 0.2 ||
                Math.abs(z - 11299.4) < 0.2 ||
                Math.abs(z - 11514) < 0.2);
            const cutStart = driveway(a.z),
              cutEnd = driveway(a.z + sin * l);
            const from = cutStart ? Math.max(d, driveHalfWidth) : d;
            const to = cutEnd ? Math.min(end, l - driveHalfWidth) : end;
            const { fromU: lo, toU: hi } = parkStripe;
            if (survey === central && Math.abs(uSurvey) < 6.5) {
              signalWalk(b, f, from, to, q, uSurvey - mid);
              continue;
            }
            const low = lo,
              high = hi;
            const ramp = (x: number) => crossing && x >= low && x <= high;
            const cuts = [
              from,
              ...(crossing
                ? [low - 1, low, high, high + 1].filter(
                    (x) => x > from && x < to,
                  )
                : []),
              to,
            ];
            for (let k = 1; k < cuts.length; k++) {
              const x = cuts[k - 1],
                z = cuts[k];
              if (z > x + 0.001)
                sidewalk(
                  b,
                  f,
                  x,
                  z,
                  q,
                  ramp(x) || (cutStart && x === driveHalfWidth),
                  ramp(z) || (cutEnd && z === l - driveHalfWidth),
                  4.85,
                  crossing || homeSurface,
                );
            }
          } else if (
            urban &&
            !(upperWay(r[0]) && roundRadius(midPoint) < 43) &&
            (i === 56596 ||
              i === 20884 ||
              d >= 3 ||
              net.devices.nodes.has(net.from(i)) ||
              (Math.abs(a.x - diaz.x) < 52 &&
                Math.abs(a.z - diaz.z) < 61 &&
                net.choices(-i).some((e) => net.diaz.has(-e)))) &&
            (i === 56595 ||
              i === 20883 ||
              i === 89702 ||
              end < l - 3 ||
              (pirezCut > 0 && d === pirezCut) ||
              net.devices.nodes.has(net.to(i)) ||
              (Math.abs(midPoint.x - diaz.x) < 52 &&
                Math.abs(midPoint.z - diaz.z) < 61 &&
                net.choices(i).some((e) => net.diaz.has(e))))
          ) {
            const outer = q + sign * (hoya ? 4.85 : 2.1);
            panel(d, end, q, outer, 0.122, stone);
            panel(d, end, q, q + sign * 0.22, 0.144, 0xd4cfc5);
            panel(d, end, q - sign * 0.18, q, 0.018, 0x76746e);
            b.quad(
              f(d, outer, -0.72),
              f(end, outer, -0.72),
              f(end, outer, 0.122),
              f(d, outer, 0.122),
              0x897d6d,
            );
            if (d % 24 === 12) {
              panel(
                d,
                d + 0.57,
                q - sign * 0.37,
                q - sign * 0.05,
                0.025,
                0x272d31,
              );
              for (let k = 0; k < 6; k++)
                panel(
                  d + 0.08 * k,
                  d + 0.08 * k + 0.032,
                  q - sign * 0.37,
                  q - sign * 0.05,
                  0.033,
                  0x64666a,
                );
            }
            if (hoya && sign === 1) {
              const off = q + 4.4;
              b.quad(
                f(d, off, -0.64),
                f(end, off, -0.64),
                f(end, off, 0.5),
                f(d, off, 0.5),
                0x918675,
              );
              panel(d, end, off - 0.16, off + 0.16, 0.51, 0xd5c8ad);
              for (let k = 0; k < 8; k++)
                props.beam(
                  f(d + k * 0.375, off, 0.5),
                  f(d + k * 0.375, off, 1.52),
                  0.021,
                  0x394445,
                );
              props.beam(f(d, off, 1.52), f(end, off, 1.52), 0.034, 0x3e4746);
            }
            b.quad(
              f(d, q),
              f(d, q, 0.13),
              f(end, q, 0.13),
              f(end, q),
              0xe2ded0,
            );
            if (!city && sign === 1) {
              const off = q + 2.35;
              const [x, y, z] = f(d, off);
              if (net.nearest({ x, z }, 12).d > w / 2 + 1.5) {
                b.quad(
                  f(d, off, -0.5),
                  f(end, off, -0.5),
                  f(end, off, 0.52),
                  f(d, off, 0.52),
                  0x89715c,
                );
                panel(d, end, off - 0.05, off + 0.31, 0.53, 0xddd4bd);
                if (d % 18 === 0) palm(b, x, y - 0.3, z, 3.8 + rand() * 1.8);
                for (let j = 0; j < 7; j++) {
                  const height = rand() * 0.65 + 0.55;
                  const anchor = f(d + j * 0.43, off + 0.73, 0.27);
                  for (let k = 0; k < 8; k++) {
                    const a = k * 0.785;
                    const tip: V = [
                      anchor[0] + Math.cos(a) * 0.58,
                      anchor[1] + height * rand(),
                      anchor[2] + Math.sin(a) * 0.58,
                    ];
                    b.tri(
                      anchor,
                      [
                        anchor[0] + Math.cos(a + 0.5) * 0.51,
                        anchor[1] + 0.36,
                        anchor[2] + Math.sin(a + 0.5) * 0.51,
                      ],
                      tip,
                      [0x607a35, 0x43652d, 0x72954b][k % 3],
                    );
                  }
                }
              }
            }
            if (!city && d % 24 === 12 && sign === -1 && rand() > 0.18) {
              const [x, y, z] = f(d, q - 1.15);
              if (net.nearest({ x, z }, 10).d > w / 2 + 0.48)
                palm(b, x, y, z, 4.6 + rand() * 2.5);
            }
          }
          if (r[8] < 0) {
            const up = roof(d),
              far = roof(end);
            b.quad(f(d, q), f(end, q), f(end, q, far), f(d, q, up), 0x6a6864);
            b.quad(
              f(d, 0, up),
              f(end, 0, far),
              f(end, q, far),
              f(d, q, up),
              0x45443e,
            );
            const inner = q - sign * 0.04;
            b.quad(
              f(d, inner, 0.72),
              f(end, inner, 0.72),
              f(end, inner, 0.86),
              f(d, inner, 0.86),
              0xf0cd75,
            );
            b.quad(
              f(d, inner, 0),
              f(end, inner, 0),
              f(end, inner, 0.47),
              f(d, inner, 0.47),
              0x363834,
            );
            panel(d, end, q - sign * 0.18, q - sign * 0.31, 0.025, 0xf7edd6);
            b.quad(
              f(d, q, up - 0.76),
              f(end, q, far - 0.76),
              f(end, q - sign * 0.78, far),
              f(d, q - sign * 0.78, up),
              0x636260,
            );
            if (d % 12 === 0) {
              panel(
                d,
                Math.min(end, d + 1.85),
                q * 0.61,
                q * 0.61 + sign * 0.25,
                Math.min(up, far) - 0.06,
                tunnelLens(0xffedb5),
              );
              b.quad(
                f(d, inner - sign * 0.02, 0.64),
                f(d + 0.12, inner - sign * 0.02, 0.64),
                f(d + 0.12, inner - sign * 0.02, 1.08),
                f(d, inner - sign * 0.02, 1.08),
                0xfff6df,
              );
            }
          }
          const deck = r[8] > 0 || !!net.levels?.spans.has(i);
          if (deck) {
            b.quad(
              f(d, q),
              f(end, q),
              f(end, q, -0.67),
              f(d, q, -0.67),
              0x938e85,
            );
            panel(d, end, 0, q, -0.67, 0x67665f);
          }
          if ((deck || (r[3] === 0 && !r[8])) && !joined(d, end, q, sign)) {
            b.beam(f(d, q), f(d, q, 0.85), 0.072, 0x818994);
            b.quad(
              f(d, q, 0.52),
              f(end, q, 0.52),
              f(end, q, 0.85),
              f(d, q, 0.85),
              0xb2b8bf,
            );
          }
        }
      }
      for (const signed of r[4] ? [i] : [i, -i]) {
        const control = applies(net, signed);
        if (!control || l < 1) continue;
        if (control[1] === northSurvey.stop) continue;
        const kind = control[2],
          d = signed > 0 ? l : 0,
          sg = Math.sign(signed),
          q = sg * (w / 2 + 0.48);
        if (!inside(a.x + cos * d, a.z + sin * d)) continue;
        const crossing = kind === "crossing",
          site = signalPlan(control[1]);
        if (site && signed > 0) signalPlaza(b, props, net, site);
        if (crossing) {
          if (
            localVenues(net) &&
            arenaCrossings.some((s) => s.node === control[1])
          )
            continue;
          if (!this.crossings.has(control[0]))
            this.crossings.set(control[0], signed);
          if (
            this.crossings.get(control[0]) === signed &&
            !site &&
            !crossingAt(control[1]) &&
            !radialNodes.has(control[1]) &&
            !feriaZebras.has(control[1]) &&
            !alferezZebras.has(control[1]) &&
            control[1] !== upperRoad.node &&
            !flickWalk(control[1]) &&
            !farinosZebras.has(control[1]) &&
            !mallZebras.has(control[1]) &&
            !mimosaWalk(control[1]) &&
            !ojedaWalk(control[1]) &&
            !juanSignal(control[1]) &&
            !gregorioWalks.some((w) => w.node === control[1]) &&
            !schoolCrossing(control[1]) &&
            !net.devices.nodes.has(control[0]) &&
            !inJunction(r[0], net.node(control[0]))
          ) {
            for (let t = -w / 2 + 0.16; t < w / 2 - 0.54; t += 1.02)
              panel(d - 1.62, d + 1.62, t, t + 0.52, 0.047, 0xe8e5d8);
          }
          if (!controlled(control)) continue;
        }
        if (
          !crossing &&
          !["stop", "give_way", "traffic_signals"].includes(kind)
        )
          continue;
        const signD =
          d -
          (crossing
            ? (net.devices.nodes.get(control[0])?.half ?? 1.62) + 0.83
            : 0.66) *
            sg;
        const post = q + sg * lateralSpace(r, l, a.z);
        const pole =
          reinaPoles.get(control[1]) ??
          (control[1] === radaStop
            ? pilarPoint(-119.73, -17.74)
            : control[1] === westYield
              ? pilarPoint(-86.55, -2.62)
              : control[1] === donanteStop.node
                ? pilarPoint(-0.88, 32.42)
                : control[1] === penichetStop
                  ? doblePoint(440.59, 14.21)
                  : signed === 56717
                    ? doblePoint(170.78, lip(170.78, 0) - 0.46)
                    : net.diaz.has(i)
                      ? diazPost(control[1])
                      : undefined);
        // Mapped posts of a wide junction can fall on another carriageway.
        const kept = (v: V): V => {
          if (!field || pole) return v;
          const { x, z } = field.aside({ x: v[0], z: v[2] });
          return x === v[0] && z === v[2]
            ? v
            : [x, H(x, z) + v[1] - H(v[0], v[2]), z];
        };
        if (
          (signed === 56717 ||
            control[1] === penichetStop ||
            control[1] === westYield ||
            control[1] === radaStop ||
            reinaPoles.has(control[1]) ||
            control[1] === donanteStop.node) &&
          pole
        )
          trees.push({ x: pole.x, z: pole.z, radius: 0.05, fixture: "sign" });
        const tip = (h: number): V =>
          pole
            ? [pole.x, H(pole.x, pole.z) + h, pole.z]
            : kept(f(signD, post, h));
        const base = tip(-0.4),
          top = tip(2.4);
        if (controlled(control)) {
          const mounting = site
            ? d -
              sg * (setback(site, signed) - (site === central ? 2.54 : 1.12))
            : signD;
          const lane =
            avenue && site ? crossSection(avenue, mounting - d) : undefined;
          const slip = site === slipSignal;
          const jc = juanSignal(control[1]);
          const mount = (side: number): V => {
            const road = jc!,
              u = road.mid - 3;
            const section = juanBand(road, u);
            const { x, z } = juanPoint(
              road,
              u,
              section.mid + side * (section.half + 0.52),
            );
            trees.push({ x, z, radius: 0.075, fixture: "lamp" });
            return [x, H(x, z) + 0.135, z];
          };
          const local = signalMount(control[1], signed, net.node(control[0]));
          const arm = signalHead(
            group,
            jc
              ? mount(1)
              : local
                ? [local.x, H(local.x, local.z), local.z]
                : (site ? (v: V) => v : kept)(
                    f(
                      mounting,
                      lane
                        ? lane.right + 0.48
                        : slip
                          ? 4.65
                          : control[1] === 1868115706
                            ? 4.82
                            : post,
                    ),
                  ),
            local?.yaw ?? yaw + (signed < 0 ? Math.PI : 0),
            crossing,
            jc
              ? mount(-1)
              : crossing && r[4] && !local
                ? (site ? (v: V) => v : kept)(
                    f(mounting, lane ? lane.left - 0.48 : slip ? -2.96 : -post),
                  )
                : undefined,
          );
          this.signals.set(signed, arm);
          if (!site && !jc && !farinosBars.has(control[1]))
            panel(
              signD - 0.64 * sg,
              signD - 0.31 * sg,
              r[4] ? -w / 2 : 0,
              (w / 2) * sg,
              0.042,
              0xeee9da,
            );
        } else {
          b.beam(base, top, 0.046, 0x777e84);
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 128;
          const ctx = canvas.getContext("2d")!,
            stop = kind === "stop",
            sides = stop ? 8 : 3;
          ctx.fillStyle = stop ? "#c0180b" : "#ffffff";
          ctx.strokeStyle = stop ? "white" : "#c6190a";
          ctx.lineWidth = stop ? 5 : 12;
          ctx.beginPath();
          for (let j = 0; j < sides; j++) {
            const v =
              (j * 2 * Math.PI) / sides + (stop ? Math.PI / 8 : Math.PI / 2);
            ctx.lineTo(64 + Math.cos(v) * 57, 64 + Math.sin(v) * 57);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (stop) {
            ctx.fillStyle = "#fff";
            ctx.textAlign = "center";
            ctx.font = "bold 34px sans-serif";
            ctx.fillText("STOP", 64, 77);
          }
          const tex = new T.CanvasTexture(canvas);
          tex.colorSpace = T.SRGBColorSpace;
          const sign = new T.Mesh(
            new T.PlaneGeometry(0.91, 0.91),
            new T.MeshBasicMaterial({
              map: tex,
              alphaTest: 0.3,
              side: T.DoubleSide,
            }),
          );
          // From behind a sign the driver sees the metal backplate.
          sign.material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <map_fragment>",
              "#include <map_fragment>\nif(!gl_FrontFacing) diffuseColor.rgb=vec3(.23,.25,.255);",
            );
          };
          sign.position.set(...top);
          sign.rotation.y = -yaw - (sg * Math.PI) / 2;
          // Place the front face on the near side of its mounting pole.
          sign.translateZ(0.064);
          group.add(sign);
          if (
            net.diaz.has(i) ||
            signed === 56717 ||
            signed === 160790 ||
            reinaPoles.has(control[1]) ||
            control[1] === penichetStop ||
            control[1] === westYield ||
            control[1] === donanteStop.node
          )
            continue;
          panel(
            d - 1.7 * sg,
            d - 1.38 * sg,
            r[4] ? -w / 2 : 0,
            (w / 2) * sg,
            0.048,
            0xffffff,
          );
        }
      }
    }
    // Draw the coarse terrain after the streets that cover it. Terrain
    // has its own excavation masks, independent of the last road.
    b.cuts = undefined;
    const patch = (x: number, z: number, side: number) => {
      const a = terrain(x, z),
        u = terrain(x + side, z),
        v = terrain(x + side, z + side),
        w = terrain(x, z + side);
      // Below sea level only where the ground is, not in an underpass.
      const level = net.levels?.touches(x, z)
        ? H(x, z) - net.levels.at(x, z) - 0.48
        : a[1];
      const color =
        level <= -0.3 ? 0x367688 : level > 450 ? 0x747842 : 0x9a8b65;
      let pieces: V[][] | undefined;
      for (const cut of earthCuts) {
        if (
          x > cut.maxX ||
          x + side < cut.minX ||
          z > cut.maxZ ||
          z + side < cut.minZ
        )
          continue;
        pieces = (
          pieces ?? [
            [a, u, v],
            [v, w, a],
          ]
        ).flatMap((poly) => outside(poly, cut));
      }
      if (!pieces) b.quad(a, u, v, w, color);
      else
        for (const poly of pieces)
          for (let k = 2; k < poly.length; k++)
            b.tri(poly[0], poly[k - 1], poly[k], color);
    };
    // The sides of trenches and embankments need a finer grid.
    const { levels } = net;
    slopes(b, net, originX, originZ, size, H, 0x9a8b65, earthCuts);
    for (let x = originX; x < originX + size; x += 5)
      for (let z = originZ; z < originZ + size; z += 5)
        if (!levels?.touches(x + 2.5, z + 2.5)) patch(x, z, 5);
        else
          for (let u = 0; u < 5; u += 1.25)
            for (let v = 0; v < 5; v += 1.25) patch(x + u, z + v, 1.25);
    this.footprints.set(sector, footprints);
    if (cars.length) {
      this.rows.set(sector, cars);
      this.rowsVersion++;
    }
    if (trees.length) this.trunks.set(sector, trees);
    if (trail) {
      const posts = [...this.trunks.values()].flat();
      const routes = trail.routes(
        posts,
        net.palmas && originX > 38000 && originX < 54000 && originZ < 18000
          ? 38
          : 62,
      );
      if (routes.length) this.routes.set(sector, routes);
    }
    if (field) this.fields.set(sector, field);
    if (props.lamps.length) this.lamps.set(sector, props.lamps);
    if (props.xyz.length) {
      props.architecture = true;
      const mesh = props.mesh(undefined, undefined, false, !!this.skyline);
      mesh.castShadow = true;
      group.add(mesh);
    }
    if (overlay.xyz.length) {
      const cover = overlay.mesh(this.ortho, this.reflection);
      cover.layers.set(2);
      group.add(cover);
    }
    const insideSky =
      sky && nearAtlas({ x: originX + 80, z: originZ + 80 }, -153);
    const shade =
      this.quality > 0 && !insideSky ? canopyShade(net, cx, cz) : undefined;
    const ground = b.mesh(
      this.ortho,
      this.reflection,
      false,
      !!this.skyline,
      shade,
    );
    if (shade)
      ground.material.addEventListener("dispose", () => shade.map.dispose());
    ground.name = "street-ground";
    ground.renderOrder = 3;
    if (this.reflection) ground.layers.set(1);
    group.add(ground);
    for (const local of [
      junction,
      intersection,
      commercial,
      promenade,
      schoolRoad,
    ]) {
      if (!local?.xyz.length) continue;
      const mesh = local.mesh(
        this.ortho,
        this.reflection,
        false,
        !!this.skyline,
        shade,
      );
      if (local === commercial) mesh.name = "mall-ground";
      if (this.reflection) mesh.layers.set(1);
      group.add(mesh);
    }
    return group;
  }
  animate(t: number, p: Point) {
    this.lamps.update(p.x, p.z, this.height);
    if (this.ponds) this.ponds.time.value = t;
    const clock = t + this.signalOffset;
    for (const [i, head] of this.signals) {
      if (!head.group.parent?.parent) {
        this.signals.delete(i);
        continue;
      }
      head.show(
        signalPhase(this.net, i, clock),
        pedestrianPhase(this.net, i, clock),
        clock,
      );
    }
    for (const n of this.crossings.keys())
      if (distance(this.net.node(n), p) > 680) this.crossings.delete(n);
    let shown = 0;
    for (const rider of this.riders) {
      const d = distance(rider, p);
      if (d > 148) continue;
      if (!this.cyclists[shown]) {
        const actor = new Cyclist();
        this.cyclists.push(actor);
        this.root.add(actor.root);
      }
      this.cyclists[shown++].move(rider, this.net, d < 46);
    }
    this.cyclists.forEach((g, i) => (g.root.visible = i < shown));
    const near = this.pedestrians(t, p, 172)
      .map((pos) => ({ pos, d: distance(pos, p) }))
      .sort((a, b) => a.d - b.d);
    this.crowd.begin();
    let detailed = 0;
    for (const { pos, d } of near) {
      const elevation =
        "elevation" in pos && typeof pos.elevation === "number"
          ? pos.elevation
          : 0;
      const stair =
        "steps" in pos && pos.steps
          ? stepElevation(this.net, pos.steps.fraction)
          : undefined;
      const originY = stair
        ? stair.y + 0.012
        : ("path" in pos
            ? this.pavementLevel(pos)
            : this.height(pos.x, pos.z)) +
          elevation +
          ("stride" in pos && pos.stride ? 0 : 0.018);
      if (detailed >= 14 || d > 42) {
        this.crowd.add(
          pos,
          originY,
          styleOf(pos),
          !("walking" in pos) || pos.walking,
          ("distanceWalked" in pos ? pos.distanceWalked : undefined) ??
            t * 1.31,
        );
        continue;
      }
      const index = detailed++;
      if (!this.people[index]) {
        const person = new Pedestrian(index);
        this.people.push(person);
        this.root.add(person.mesh);
      }
      this.people[index].move(
        pos,
        originY,
        t,
        stair?.pitch,
        d < 26,
        "crossingNode" in pos || "leg" in pos
          ? crossingGround(pos, this.height, originY)
          : undefined,
      );
    }
    this.crowd.end();
    this.people.forEach((g, i) => {
      if (i >= detailed) g.standby();
    });
  }
  private readonly crowd = new Crowd();
  // Heights of the routes, asked for once as people walk along them.
  private readonly levels = new WeakMap<Stroll, Float32Array>();
  private pavementLevel({ path, from, to, blend }: Stroller) {
    let levels = this.levels.get(path);
    if (!levels)
      this.levels.set(
        path,
        (levels = new Float32Array(path.x.length).fill(Infinity)),
      );
    for (const j of [from, to])
      if (levels[j] === Infinity) levels[j] = this.height(path.x[j], path.z[j]);
    return levels[from] + (levels[to] - levels[from]) * blend;
  }
  // Traffic setting that also sets how many people go out.
  crowdLevel = 0;
  // People between two crossings in the surveyed streets.
  resting: Rest[] = [];
  private outing(end: Walker): [number, number] {
    const key = Math.round(end.x * 4) * 65536 + Math.round(end.z * 4),
      { dir, reach } = outing(end, key % 2 ? 1 : -1, (at, dir) =>
        this.freeWalk(key, at, dir),
      );
    return [dir, reach];
  }
  private readonly soles = new Map<string, number[]>();
  // Height of the drawn pavement along a stroll. The surveyed streets have
  // their own meshes, so look for the triangles under each step once.
  private footing(end: Walker, pos: Pose & { away: number }) {
    const base = end.elevation ?? 0;
    if (pos.away < 0.05) return base;
    const yaw = Math.atan2(pos.z - end.z, pos.x - end.x),
      key = [end.x, end.z, yaw].map((v) => Math.round(v * 10)).join();
    let levels = this.soles.get(key);
    if (!levels) {
      const at = (d: number) => ({
        x: end.x + Math.cos(yaw) * d,
        z: end.z + Math.sin(yaw) * d,
      });
      const points = Array.from({ length: 13 }, (_, d) => at(d));
      const found = this.surface(points);
      levels = points.map(({ x, z }, d) => found[d] - this.height(x, z));
      if (this.sectors.size) this.soles.set(key, levels);
    }
    const d = Math.min(11.99, pos.away),
      j = Math.floor(d),
      level = levels[j] + (levels[j + 1] - levels[j]) * (d - j);
    // Start from the height used while crossing.
    return base + (level - base) * Math.min(1, pos.away);
  }
  private surface(points: Point[]) {
    const ground = points.map(({ x, z }) => this.height(x, z)),
      best = ground.slice(),
      minX = Math.min(...points.map((p) => p.x)),
      maxX = Math.max(...points.map((p) => p.x)),
      minZ = Math.min(...points.map((p) => p.z)),
      maxZ = Math.max(...points.map((p) => p.z));
    this.root.traverse((o) => {
      if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh) return;
      if (o.position.x || o.position.z || o.parent?.position.x) return;
      const v = (o.geometry as T.BufferGeometry).attributes.position?.array,
        index = (o.geometry as T.BufferGeometry).index?.array;
      if (!v) return;
      const n = index ? index.length : v.length / 3;
      for (let k = 0; k + 2 < n; k += 3) {
        const a = 3 * (index ? index[k] : k),
          b = 3 * (index ? index[k + 1] : k + 1),
          c = 3 * (index ? index[k + 2] : k + 2);
        if (
          Math.min(v[a], v[b], v[c]) > maxX ||
          Math.max(v[a], v[b], v[c]) < minX ||
          Math.min(v[a + 2], v[b + 2], v[c + 2]) > maxZ ||
          Math.max(v[a + 2], v[b + 2], v[c + 2]) < minZ
        )
          continue;
        const ux = v[b] - v[a],
          uz = v[b + 2] - v[a + 2],
          wx = v[c] - v[a],
          wz = v[c + 2] - v[a + 2],
          area = ux * wz - uz * wx;
        if (Math.abs(area) < 1e-5) continue;
        for (const [j, p] of points.entries()) {
          const px = p.x - v[a],
            pz = p.z - v[a + 2],
            s = (px * wz - pz * wx) / area,
            t = (ux * pz - uz * px) / area;
          if (s < 0 || t < 0 || s + t > 1) continue;
          const y =
            v[a + 1] + s * (v[b + 1] - v[a + 1]) + t * (v[c + 1] - v[a + 1]);
          // Kerbs and slabs, never benches or roofs.
          if (y > best[j] && y < ground[j] + 0.32) best[j] = y;
        }
      }
    });
    return best;
  }
  private fieldAt(p: Point) {
    return this.fields.get(
      Math.floor(p.x / size) + "_" + Math.floor(p.z / size),
    );
  }
  private readonly rests = new Map<string, number>();
  // Straight stretch of pavement beside a crossing, without obstacles.
  private freeWalk = (node: number, p: Pose, dir: number) => {
    const key =
      node + (dir > 0 ? "+" : "-") + (Math.cos(p.yaw) > 0 ? "a" : "b");
    const known = this.rests.get(key);
    if (known !== undefined) return known;
    const sector = Math.floor(p.x / size) + "_" + Math.floor(p.z / size);
    if (!this.sectors.has(sector)) return 0;
    const field = this.fields.get(sector),
      yaw = p.yaw + (dir * Math.PI) / 2,
      posts = [...this.trunks.values()]
        .flat()
        .filter((o) => distance(o, p) < 16);
    // The surveyed streets have kerbs of their own. Their paving is above
    // the road, except for the first metres next to the crossing.
    const slab = field
      ? undefined
      : this.surface(
          Array.from({ length: 12 }, (_, d) => ({
            x: p.x + Math.cos(yaw) * (d + 1),
            z: p.z + Math.sin(yaw) * (d + 1),
          })),
        );
    let d = 0;
    for (; d < 12; d++) {
      const q = {
        x: p.x + Math.cos(yaw) * (d + 1),
        z: p.z + Math.sin(yaw) * (d + 1),
        yaw,
      };
      if (posts.some((o) => distance(o, q) < o.radius + 0.55)) break;
      if (this.blocked(q, 0.7, 0.7)) break;
      if (field) {
        if (!field.onPavement(q.x, q.z, 0.4)) break;
      } else {
        if (d > 2 && slab![d] - this.height(q.x, q.z) < 0.07) break;
        const road = this.net.nearest(q, 14);
        if (road.edge && road.d < width(this.net.way(road.edge)) / 2 + 0.7)
          break;
      }
    }
    if (!field && d < 4) d = 0;
    this.rests.set(key, d);
    return d;
  };
  // Sample the crossing at simulation time, even when several physics
  // substeps are processed between consecutive frames.
  pedestrians(t: number, p: Point, reach = 110) {
    const active: (Pose | Walker | Stroller)[] = [];
    for (const person of this.avenueWalkers)
      if (distance(person, p) < reach + 1) active.push(person);
    if (this.arenaWalker && distance(this.arenaWalker, p) < 118)
      active.push(this.arenaWalker);
    if (this.parkWalker && distance(this.parkWalker, p) < 110)
      active.push(this.parkWalker);
    if (this.junctionWalker) active.push(this.junctionWalker);
    for (const r of this.resting) {
      const { end, since, until } = r;
      if (distance(end, p) > reach + 14) continue;
      const pos = strolling(
        end,
        Math.min(t, until) - since,
        until - since,
        ...this.outing(end),
      );
      if (distance(pos, p) > reach) continue;
      pos.elevation = this.footing(end, pos);
      active.push(pos);
    }
    for (const [n, i] of this.crossings) {
      if (
        this.junctionWalker &&
        alferezZebras.has(this.net.controls.get(n)?.[1] ?? 0)
      )
        continue;
      if (
        this.net.controls.get(n)?.[1] === 352930539 ||
        distance(this.net.node(n), p) > reach + 20
      )
        continue;
      const clock =
        t + (controlled(this.net.controls.get(n)) ? this.signalOffset : 0);
      const pos = resident(this.net, i, clock, (at, dir) =>
        this.freeWalk(n, at, dir),
      );
      if (!pos || distance(pos, p) > reach) continue;
      const field = this.fieldAt(pos);
      if (field) {
        const s = field.sample(pos.x, pos.z);
        pos.elevation = s.d > 0 ? pavementHeight(s.d, s.u) : 0;
      } else if (this.net.controls.get(n)?.[1] === upperRoad.node) {
        const over =
          Math.abs((pos.progress - 0.5) * 12.8) -
          upperLip(upperZebra, (pos.progress - 0.5) * 12.8);
        pos.elevation = over > 0 ? pavingLevel(upperZebra, over) : 0;
      } else pos.elevation ??= this.net.liftAt(pos, i);
      active.push(pos);
    }
    if (this.crowdLevel)
      for (const list of this.routes.values())
        for (const route of list) {
          if (!routeNear(route, p, reach)) continue;
          const people = Math.ceil((route.people * this.crowdLevel) / 3);
          for (let k = 0; k < people; k++) {
            const pos = strollerAt(route, k, t);
            if (distance(pos, p) < reach) active.push(pos);
          }
        }
    return active;
  }
  destroy() {
    this.closed = true;
    this.queue.focus(0, 0, 0);
    this.lamps.dispose();
    this.sky?.dispose();
    this.skyline?.dispose();
    this.leaves.dispose();
    this.ponds?.reflection?.target.dispose();
    this.reflection?.target.dispose();
    this.ortho.dispose();
    dispose(this.root);
  }
}
