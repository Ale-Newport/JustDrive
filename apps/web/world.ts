import { StreetSector } from "./frame-root.ts";
import {
  entranceMesh,
  entranceType,
  entranceTypes,
  entryShader,
} from "./entrance.ts";
import {
  asphaltGrain,
  roadAggregate,
  roadTone,
  sampleAggregate,
} from "./aggregate.ts";
import { StreetDetail } from "./street-detail.ts";
import {
  partyWalls,
  PartySides,
  divideWall,
  type WallPart,
} from "./party-walls.ts";
import {
  StreetWalls,
  wallSurface,
  wallUniforms,
  wallVaryings,
  wallVertex,
  frontageSeed,
  hoyaOpening,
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
import { guillermoBlock, guillermoFront } from "./guillermo-front.ts";
import { paseo } from "../../core/guillermo.ts";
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
import { canopyShade, treeBark } from "./streets.ts";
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
import { serviceApron } from "./hoya-service.ts";
import { hoyaAxis } from "./hoya-axis.ts";
import { hoyaWalks, landingWalks } from "../../core/hoya-walk.ts";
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
import { ParkedNeighborhood } from "../../core/parked-neighborhood.ts";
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
  pavingFilter,
  panelShader,
} from "./pavement.ts";
import {
  DistrictPhoto,
  GroundPhoto,
  groundSample,
  groundUniforms,
} from "./ground-photo.ts";
import { distanceCoverage, distanceShader } from "./distance-coverage.ts";
import { roadMaterial } from "../../core/surface.ts";
import { outing, strolling, type Rest } from "../../core/rest-walk.ts";
import {
  companionOf,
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
import {
  broken,
  lineAt,
  lineOver,
  longLines,
  shown,
  stopWord,
  yieldTriangle,
  zebraAt,
} from "../../core/paint.ts";
import {
  landingClock,
  type LandingDelay,
  type LandingSteps,
  landingStance,
} from "../../core/landing-watch.ts";
import { crossingGround } from "./street-gait.ts";
import { SoleShade } from "./sole-shade.ts";
import { Crowd } from "./crowd.ts";
import { slopes } from "./embankments.ts";
import { Roadside } from "../../core/roadside.ts";
import { streetLamps } from "../../core/street-lamps.ts";
import {
  type Front,
  facesStreet,
  hasShops,
  rooftop,
  shops,
  shopSigns,
  tiledRoof,
} from "./town-front.ts";
import {
  type Barrier,
  boards,
  commonSigns,
  furnish,
  guardRail,
  type Setting,
} from "./road-furniture.ts";
import { buried } from "../../core/bumps.ts";
import { childSize, Pedestrian } from "./pedestrian.ts";
import type { Walker } from "../../core/crossing.ts";
import { Skyline, buildingHeight, terraces } from "./skyline.ts";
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
  entranceStations,
  HoyaSlabs,
  sidewalk,
  signalWalk,
  frontage,
  balconyTrim,
  railGarden,
  balconyScreen,
  balconyShade,
  shutterFrame,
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
import { shopper, visitors, type GalleryWalk } from "./gallery-walk.ts";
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
import { pavementJoint, jointStation } from "./pavement-joint.ts";
import {
  hoyaLanding,
  approachSpan,
  parkingOffset,
  landingParking,
} from "../../core/hoya-landing.ts";
import { hoyaLot, lotFinish } from "./hoya-lot.ts";
import {
  solarPaving,
  landingPanels,
  landingZebra,
  landingBar,
} from "./hoya-landing.ts";
import rada from "../../core/pablo-rada.json";
import { bankCover } from "./reina-bank.ts";
import { countryRoad, pylons, terrace } from "./tamaraceite.ts";
import { hillside } from "../../core/tamaraceite.ts";
import { isSea, sea, seaColour, seaShader, seaUniforms } from "./sea.ts";
import { approach } from "./ramal.ts";
import { gallery } from "./gc23.ts";
import {
  bore,
  closed,
  covered,
  earth,
  lining,
  outside,
  type Volume,
} from "../../core/tunnel.ts";
import type { StreetReflections } from "./reflections.ts";
import { WetReflection, wetRoad } from "./weather.ts";
import { streets, leafTexture } from "./streets.ts";
import { buildPalms } from "./palms.ts";
import {
  Plaster,
  houseFront,
  frontages,
  garageOf,
  parapet,
  housePaint,
  paintSeed,
  houseStyle,
  plasterSurface,
} from "./house.ts";
import { lateralSpace, falla } from "../../core/formation.ts";
import { hoyaBay, offset, type Bay, type Parked } from "../../core/parking.ts";
import * as T from "three";
import { shopSpan, sectorSpan, clipComplex } from "./draw-span.ts";
import { packPanels } from "./pack-panels.ts";
import { streetBounds, divideStreet } from "./street-bounds.ts";
import { strFromU8 } from "fflate";
import { ledges, slitHeight } from "../../core/ledges.ts";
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
  landingPair,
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
  plaster = new Plaster();
  rgb: number[] = [];
  bark: number[] = [];
  color = new T.Color();
  cuts?: Volume[];
  overlay?: Batch;
  // Slope of the open ground, for normals without facets. The triangles
  // added while it is set keep it at each corner.
  relief?: (x: number, z: number) => readonly [number, number];
  private smooth: { from: number; slopes: number[] }[] = [];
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
    if (this.relief) {
      const from = this.xyz.length / 3;
      let run = this.smooth.at(-1);
      if (!run || run.from + run.slopes.length / 2 !== from)
        this.smooth.push((run = { from, slopes: [] }));
      for (const v of [a, b, c]) run.slopes.push(...this.relief(v[0], v[2]));
    }
    this.xyz.push(...a, ...b, ...c);
    const { r: red, g, b: blue } = this.color.setHex(col & 0xffffff);
    const r = lensChannel(col, red);
    this.rgb.push(r, g, blue, r, g, blue, r, g, blue);
  }
  quad(a: V, b: V, c: V, d: V, col: number) {
    this.tri(a, b, c, col);
    this.tri(c, d, a, col);
  }
  // Static occlusion on architectural returns. The first edge faces the
  // recess, the opposite edge opens to the sky. Do not shade light lenses.
  reveal(a: V, b: V, c: V, d: V, col: number, inner: number, outer = 1) {
    const start = this.rgb.length;
    this.quad(a, b, c, d, col);
    if (this.rgb.length !== start + 18) return;
    for (let j = 0; j < 18; j++) {
      // a b c, c d a
      this.rgb[start + j] *= j < 6 || j >= 15 ? inner : outer;
    }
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
  // Take back the last wall, to build it again with openings.
  retract(from: number) {
    this.xyz.length = this.rgb.length = from;
    const list = this.inward;
    while (list.length && list[list.length - 2] >= from) list.length -= 2;
    if (list.length && list[list.length - 1] > from)
      list[list.length - 1] = from;
  }
  // Round post, thinner at the top.
  post(a: V, b: V, r: number, R: number, c: number, sides = 7) {
    const [x, y, z] = a,
      [X, Y, Z] = b;
    for (let k = 0; k < sides; k++) {
      const u = (2 * Math.PI * k) / sides,
        v = (2 * Math.PI * (k + 1)) / sides;
      this.quad(
        [x + r * Math.cos(v), y, z + r * Math.sin(v)],
        [x + r * Math.cos(u), y, z + r * Math.sin(u)],
        [X + R * Math.cos(u), Y, Z + R * Math.sin(u)],
        [X + R * Math.cos(v), Y, Z + R * Math.sin(v)],
        c,
      );
    }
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
    if (this.smooth.length) {
      const data = new Int8Array((this.xyz.length / 3) * 4);
      for (const { from, slopes } of this.smooth)
        for (let k = 0; k < slopes.length; k += 2) {
          const l = Math.hypot(slopes[k], slopes[k + 1], 1),
            at = (from + k / 2) * 4;
          data[at] = (-127 * slopes[k]) / l;
          data[at + 1] = (-127 * slopes[k + 1]) / l;
          data[at + 2] = 127;
        }
      g.setAttribute("gcSmooth", new T.BufferAttribute(data, 4, true));
    }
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
    // Wood only uses positive blue components. Carry its material tag
    // in the sign bit on the GPU copy. The red lens tag, packed panels,
    // attribute count and the program shared with treeless sectors stay intact.
    if (!road && this.bark.length) {
      const colors = g.attributes.color.array;
      for (let j = 0; j < this.bark.length; j += 2)
        for (let i = this.bark[j] + 2; i < this.bark[j + 1]; i += 3)
          colors[i] = -colors[i];
    }
    const glazed = this.glazing.bind(g);
    const fronts = this.walls.bind(g);
    const plastered = this.plaster.bind(g);
    const m = new T.Mesh(
      g,
      new T.MeshLambertMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        flatShading: true,
      }),
    );
    // Procedural roughness is fixed in projected space, so it remains stable when the origin moves.
    // Do not capture the Batch in a long-lived material callback. Its
    // JS vertex arrays have already been copied into GPU attributes.
    const hasWear = !!this.wear;
    const wear = this.wear ?? this.paint;
    const panels = paved && (this.pavement.detailed || !!wear);
    // A fragment program may read sixteen textures. In the rain, a paved
    // sector under the sky atlas would need one more. The atlas replaces the
    // shadow of the trees except along its border: leave that one out.
    const crowded = !!(sky && ortho && wet && panels);
    if (wear) m.material.addEventListener("dispose", () => wear.dispose());
    m.material.customProgramCacheKey = () =>
      (road ? "" : "facade-") +
      (field ? "streets-" : "") +
      (angled ? "angled-" : "") +
      (oval ? "oval-" : "") +
      (probe ? "store-" : "") +
      (sky ? "skylight-" : "") +
      (shade && !sky ? "canopy-" : "") +
      (crowded ? "crowded-" : "") +
      (fronts ? "street-walls-" : "") +
      (plastered ? "plaster-" : "") +
      (glazed ? "glazed-" : "") +
      (panels ? "panels-" : paved ? "paving-" : "") +
      (extended ? "extended-" : "") +
      (wet ? "rain" : ortho ? "ortho" : landmark ? "venues" : "walls");
    const coverage =
      extended || landmark ? distanceCoverage(m.material) : undefined;
    m.material.onBeforeCompile = (shader) => {
      if (road) {
        shader.uniforms.gcStoneMap = {
          value: wet?.aggregate.map ?? roadAggregate(),
        };
        if (wet) shader.uniforms.gcWake = wet.aggregate.origin;
        shader.fragmentShader =
          (wet
            ? `uniform highp sampler2DArray gcStoneMap;
            uniform vec4 gcWake;
            vec3 gcMineral(vec2 p,vec2 dx,vec2 dy){
              return textureGrad(gcStoneMap,vec3(p*.5,0.),dx*.5,dy*.5).rgb;
            }\n`
            : `uniform sampler2D gcStoneMap;
            vec3 gcMineral(vec2 p,vec2 dx,vec2 dy){
              return textureGrad(gcStoneMap,p,dx,dy).rgb;
            }\n`) + shader.fragmentShader;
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
        shader.uniforms.gcHasWear = { value: hasWear };
        shader.fragmentShader =
          "uniform sampler2D gcWear; uniform bool gcHasWear; uniform vec3 gcWearBounds;\n" +
          shader.fragmentShader;
      }
      if (road) shader.fragmentShader = pavingFilter + shader.fragmentShader;
      if (glazed) probe?.bindShop(shader);
      if (shade || sky) {
        // The first southern row of sectors blends the local sky atlas
        // with tree shadows. Use the same programs as the inner rows,
        // avoiding two synchronous links just as the car starts moving.
        // A missing tree map never samples its fallback texture.
        if (!crowded) shader.uniforms.gcCanopy = { value: shade?.map ?? sky };
        shader.uniforms.gcOrigin = { value: shade?.origin ?? new T.Vector2() };
        shader.uniforms.gcHasCanopy = { value: !!shade };
        if (sky) shader.uniforms.gcStreetSky = { value: sky };
        shader.fragmentShader =
          (sky ? "uniform sampler2D gcStreetSky;\n" : "") +
          (crowded ? "" : "uniform sampler2D gcCanopy;\n") +
          "uniform vec2 gcOrigin; uniform bool gcHasCanopy;\n" +
          shader.fragmentShader.replace(
            "#include <lights_fragment_end>",
            `
        #include <lights_fragment_end>
        float shaded=0.;
        ${
          crowded
            ? ""
            : `if(gcHasCanopy){
          vec2 locGC=(gcPosition.xz-gcOrigin)/256.;
          float edgeGC=max(abs(locGC.x-.5),abs(locGC.y-.5));
          shaded=texture2D(gcCanopy,locGC).r*(1.-smoothstep(.45,.5,edgeGC));
        }`
        }
        ${sky ? skyShade : ""}
        reflectedLight.indirectDiffuse*=1.-shaded;
       `,
          );
      }
      if (ortho) {
        shader.uniforms.gcTerrain = { value: ortho };
        Object.assign(shader.uniforms, sea);
        Object.assign(shader.uniforms, ortho.userData.ground);
      }
      // Subtract the origin before rasterization. Interpolating the full
      // easting quantizes the gravel and its screen gradients to millimetres.
      const stoneUV = "varying vec2 gcStone;\n";
      // On walls, use elevation and the longer horizontal axis. Projecting
      // both X and Z diagonally along Y gave plaster a woven pattern.
      const grainAxes = road
        ? ""
        : `
        if(vColor.b>=0. && abs(normal.y)<.707)
          gcStone=vec2(abs(normal.x)>abs(normal.z)?gcStone.y:gcStone.x,position.y);
      `;
      shader.vertexShader =
        stoneUV +
        (fronts ? "attribute vec4 front;" + wallVaryings : "") +
        (plastered ? "attribute vec4 plaster; varying vec4 gcWall;\n" : "") +
        (glazed ? "attribute vec3 pane;" + paneVaryings : "") +
        (paved ? "attribute vec3 pavingType; varying vec3 gcPaving;\n" : "") +
        (ortho ? "attribute vec4 gcSmooth; varying vec3 gcSlope;\n" : "") +
        "varying vec3 gcPosition; varying float gcLuminaire;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n " +
            (ortho ? "gcSlope=gcSmooth.xyz;" : "") +
            "gcPosition=position;gcLuminaire=floor(vColor.r*.5);vColor.r-=2.*gcLuminaire;" +
            "gcStone=position.xz-vec2(45800.,10800.);" +
            grainAxes +
            (fronts ? wallVertex : "") +
            (plastered ? "gcWall=plaster;" : "") +
            (glazed ? paneVertex : "") +
            (paved ? "gcPaving=pavingType;" : ""),
        );
      shader.fragmentShader =
        stoneUV +
        (fronts || glazed ? roomShader + entryShader : "") +
        (fronts ? wallUniforms : "") +
        (plastered ? "varying vec4 gcWall;\n" : "") +
        (glazed ? paneVaryings : "") +
        (paved ? "varying vec3 gcPaving;\n" : "#define gcPaving vec3(0.)\n") +
        (wet ? "#define WET_STREET\n" : "") +
        (ortho
          ? "uniform sampler2D gcTerrain;varying vec3 gcSlope;\n#define LOCAL_TERRAIN\n" +
            groundUniforms +
            groundSample +
            seaUniforms +
            seaShader
          : "") +
        (field ? streetUniforms : "uniform float gcDusk;\n") +
        `varying float gcLuminaire; varying vec3 gcPosition;
     float hash2(vec2 p) {vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
     float gcNoise(vec2 p){
       vec2 q=floor(p),u=fract(p);u=u*u*(3.0-2.0*u);
       return mix(mix(hash2(q),hash2(q+vec2(1,0)),u.x),mix(hash2(q+vec2(0,1)),hash2(q+vec2(1,1)),u.x),u.y);
     }
     float gcNoise(vec3 p){
       float k=floor(p.y),u=p.y-k;u=u*u*(3.-2.*u);
       return mix(gcNoise(p.xz+k*vec2(37.,17.)),gcNoise(p.xz+(k+1.)*vec2(37.,17.)),u);
     }
     ` +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
     ${road ? asphaltGrain : ""}
     vec2 surface=gcPosition.xz+.6*gcPosition.yy;
     #ifdef WET_STREET
       float gcSlabSheen=0.;
     #endif
     #ifdef LOCAL_TERRAIN
     vec2 gcAcross=dFdx(gcPosition.xz),gcAlong=dFdy(gcPosition.xz);
     #endif
     ${
       road
         ? "float grain=mix(hash2(floor(surface*42.)),.5,smoothstep(.017,.046,length(fwidth(surface))));"
         : `
     float gcFootprint=length(fwidth(gcStone));
     float gcRisePixel=fwidth(gcPosition.y);
     if(vColor.b<0.)gcFootprint=max(gcFootprint,gcRisePixel);
     float grain=.5;
     if(gcFootprint<.043){
       vec2 finish=mat2(.8,.6,-.6,.8)*gcStone;
       grain+=.60*(gcNoise(finish*33.)-.5)*(1.-smoothstep(.006,.043,gcFootprint));
       if(gcFootprint<.016)grain+=.40*(gcNoise(gcStone*103.)-.5)*(1.-smoothstep(.002,.016,gcFootprint));
     }`
     }
     ${road ? "" : treeBark}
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
     vec2 localXZ=${road ? "gcStone-vec2(31.3,504.9)" : "gcPosition.xz-vec2(45831.3,11304.9)"};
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
       ${roadTone}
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
       // The kerb-following strips already carry local joint coordinates.
       // Do not project a second, differently oriented grid over them.
       vec2 tileSpan=fwidth(paving);
       if(abs(gcPaving.x+2.)>.1){
         float joint=gcTileJoint(grid,tileSpan);
         float detail=1.-smoothstep(.1,.77,length(tileSpan));
         float tileTone=detail*(hash2(floor(paving+.5))-.5);
         diffuseColor.rgb*=(.99-.34*joint)*(.98+.14*tileTone);
         #ifdef WET_STREET
           // These slabs follow the street frame, including the bays
           // with wall clearance stored in code 11.
           if(onHoya || inFelo) gcSlabSheen=(.56+.43*tileTone)*(1.-.84*joint);
         #endif
       }
       // Cement tiles trodden for years, with the marks of the rain.
       float trodden=gcNoise(surface*.83)*.55+gcNoise(surface*3.7)*.45;
       diffuseColor.rgb*=(.66+.2*trodden)*vec3(1.,.985,.955);
       if(onHoya){
         bool housing=street.x>0.;
         float sideEnd=housing?${homeLength.toFixed(3)}:${parkEnd.toFixed(3)};
         float margin=abs(street.x)-mix(5.33,housing?${eastLip(60).toFixed(3)}:${westLip(60).toFixed(3)},smoothstep(0.,9.,min(street.y,sideEnd-street.y)));
         float px=max(.002,.57*length(fwidth(street)));
         float close=1.-smoothstep(.008,.04,px);
         grain=.5+(.57*gcNoise(paving*16.)+.43*gcNoise(paving*39.)-.5)*close;
         float stain=gcNoise(street*vec2(1.72,.35))*.56+.44*gcNoise(street*2.35);
         float dark=1.-smoothstep(.3,1.18,margin)+smoothstep(3.9,5.,margin);
         float aged=hash2(floor(paving+.5)+vec2(27.,81.));
         float grit=gcNoise(street*12.)*.61+.39*grain;
         float chip=smoothstep(.57,.84,grit)*smoothstep(.57,.79,aged);
         float seam=min(grid.x,grid.y)*.4;
         float lip=(1.-smoothstep(.004,.013+px,seam)) * close;
         diffuseColor.rgb*=(1.08-.18*stain-dark*.26)*(1.-chip*(.19+.45*lip)+.09*lip);
         #ifdef WET_STREET
           diffuseColor.rgb*=.72+.17*stain;
         #endif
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
     ${plastered ? plasterSurface : ""}
     diffuseColor.rgb*=.87+.17*grain+.10*gcNoise(surface*2.);
     ${
       road
         ? `if((abs(vColor.r-.323)<.006&&abs(vColor.g-.258)<.006)||distance(vColor.rgb,vec3(.175,.188,.054))<.009){
      // From the camera. Far from the origin of the map the coordinates are
      // rounded to 4 mm, too coarse for the derivatives of one pixel.
      vec3 slope=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      float upright=abs(dot(slope,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));
      #ifdef LOCAL_TERRAIN
      if(gcSlope.z>.5)upright=sqrt(max(.0,1.-dot(gcSlope.xy,gcSlope.xy)));
      #endif
      // Noise in three dimensions. A projection smears it down the steep faces
      // of a cutting.
      vec2 uv=gcPosition.xz;
      grain=mix(gcNoise(gcPosition*29.),.5,smoothstep(.012,.046,length(fwidth(gcPosition))));
      // Each scale fades out before it is smaller than a pixel.
      float texel=length(fwidth(gcPosition));
      float blocks=.36*mix(gcNoise(gcPosition*.82),.5,smoothstep(.35,1.1,texel))+.36*mix(gcNoise(gcPosition*3.1),.5,smoothstep(.09,.3,texel))+grain*.28;
      float cover=.55*gcNoise(uv*.091)+.28*gcNoise(gcPosition*.62)+blocks*.17;
      float layer=gcNoise(vec2(dot(gcPosition.xz,vec2(.19,.132)),gcPosition.y*.91+cover*.56));
      vec3 rock=mix(vec3(.065,.049,.043),vec3(.31,.22,.154),.46*blocks+.54*layer);
      rock*=.58+.64*smoothstep(.22,.6,blocks)+.33*grain;
      vec3 grass=mix(vec3(.055,.078,.025),vec3(.39,.297,.168),smoothstep(.33,.63,cover))*(.55+blocks*.81);
      diffuseColor.rgb=mix(rock,grass,smoothstep(.59,.89,upright+cover*.19-.08));
       #ifdef LOCAL_TERRAIN
       vec2 uvGC=(gcPosition.xz-vec2(44000.,9600.))/3200.;
       float dist=min(min(uvGC.x,1.-uvGC.x),min(uvGC.y,1.-uvGC.y));
       float district=smoothstep(.0,.015,dist);
       vec3 aerial=gcGroundColour(gcPosition.xz,gcAcross,gcAlong);
       if(district>0.)aerial=mix(aerial,texture2DGradEXT(gcTerrain,uvGC,gcAcross/3200.,gcAlong/3200.).rgb,district);
       // The bright roofs, cars and dark tree shadows are already in the
       // orthophoto. Near the player use its hue with a bounded luminance.
       float lum=dot(aerial,vec3(.213,.715,.072));
       float local=1.-smoothstep(42.,124.,length(vViewPosition));
       vec3 soil=mix(vec3(.12,.088,.061),vec3(.32,.259,.183),blocks);
       vec3 ground=mix(soil,aerial*clamp(.24/max(lum,.012),.22,1.),.61);
       if(district<1.){
          // Stones, dry tufts and strata over the colour of the photograph.
          vec3 tone=aerial/max(lum,.03);
          float stones=smoothstep(.58,.8,.62*gcNoise(gcPosition*6.7)+.38*grain);
          float tuft=smoothstep(.5,.74,.52*gcNoise(surface*1.7)+.48*gcNoise(surface*.39));
          vec3 open=tone*clamp(lum,.05,.25)*(.6+.42*blocks+.34*stones);
          open=mix(open,open*vec3(.66,.72,.42)+vec3(.012,.012,0.),.6*tuft);
          ground=mix(open,ground,district);
          float wash=gcNoise(gcPosition*.31),crack=gcNoise(gcPosition*vec3(1.3,2.9,1.3)+3.*wash);
          vec3 cliff=mix(vec3(.05,.041,.037),vec3(.23,.175,.13),clamp(.2*layer+.42*wash+.38*crack,0.,1.));
          cliff*=.62+.5*smoothstep(.2,.62,crack)+.34*grain;
          cliff=mix(cliff,tone*dot(cliff,vec3(.213,.715,.072)),.55);
          rock=mix(cliff,rock,district);
          diffuseColor.rgb=mix(rock,grass,district*smoothstep(.59,.89,upright+cover*.19-.08));
       }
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
       ${lotFinish}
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
       if(district<1.){
          // The same ravines and bushes as in the relief beyond the streets.
          float pixelGC=max(length(gcAcross),length(gcAlong));
          vec2 seenGC=1.-smoothstep(vec2(2.8,.7),vec2(13.,3.4),vec2(pixelGC));
          float coverGC=.6*gcNoise(uv*.017+11.)+.4*gcNoise(uv*.06);
          float bushGC=smoothstep(.56,.74,gcNoise(uv*.31)*.6+gcNoise(uv*.13+5.)*.4+.3*(coverGC-.5));
          aerial*=mix(1.,.72+.36*gcNoise(uv*.07+7.)+.24*gcNoise(uv*.27+3.),seenGC.x);
          aerial=mix(aerial,vec3(.036,.05,.022)+.22*aerial,bushGC*seenGC.y*.7*(1.-local));
          aerial=mix(aerial,aerial*vec3(.62,.72,.5),smoothstep(.45,.75,coverGC)*.4);
       }
       aerial=mix(aerial,ground,local);
       diffuseColor.rgb=mix(diffuseColor.rgb, pow(max(aerial,vec3(.001)),vec3(mix(.88,.8,district)))*(.92+grain*.1)+vec3(mix(.008,.018,district)),.92*smoothstep(mix(.6,.54,district),mix(.8,.87,district),upright+(1.-district)*.12*(blocks-.5)));
       #endif
     }`
         : ""
     }
     `,
        );
      if (ortho)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_begin>",
          `#include <normal_fragment_begin>
          if(gcSlope.z>.5)
            normal=normalize((viewMatrix*vec4(gcSlope.x,sqrt(max(.01,1.-dot(gcSlope.xy,gcSlope.xy))),gcSlope.y,0.)).xyz);`,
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
          paved
            ? `
        // Diffuse spill from shop windows and recessed entrances. Only
        // the adjacent tiled deck receives it, never the road or a roof.
        if(gcDusk>0. && gcPaving.x>10.5 && gcPaving.x<18.1){
          float pool;
          if(gcPaving.x>11.5){
            float wall=max(0.,gcPaving.x-12.1);
            vec2 post=max(abs(gcPaving.yz)-.18,vec2(0.));
            pool=.42*exp(-.85*wall)*smoothstep(.0,.28,length(post));
          }else{
            float along=${entranceStations.map((u) => "abs(street.y-" + u.toFixed(3) + ")").reduce((a, c) => "min(" + a + "," + c + ")")};
            float back=max(0.,gcPaving.y-.5);
            pool=.53*exp(-.48*along*along-.58*back*back)*smoothstep(.29,.64,gcPaving.z);
          }
          outgoingLight+=gcDusk*diffuseColor.rgb*vec3(1.,.67,.38)*pool;
        }`
            : ""
        }
        ${
          ortho
            ? `if${isSea}{
          vec3 eyeGC=normalize(vViewPosition*mat3(viewMatrix));
          outgoingLight=gcSea(gcPosition.xz,eyeGC,length(fwidth(gcPosition.xz)),smoothstep(-.48,-.31,gcPosition.y));
        }`
            : ""
        }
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
        ${
          glazed && !landmark
            ? `
        if(gcLuminaire<0.) outgoingLight+=gcDusk*(-gcLuminaire/32.)*vec3(1.,.72,.44)*diffuseColor.rgb;
        `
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
            float amount=mix(.02,.13,smoothstep(.15*fogNear,fogFar,d));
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
    m.userData.streetBatch = true;
    if (extended && !landmark) m.userData.streetFade = true;
    m.receiveShadow = true;
    return m;
  }
}
const paint = 0xe8e5d8;
type Corner = [number, number];
type Corners = [Corner, Corner, Corner, Corner];
const localVenues = (net: Network) => !!net.meta.files["tiles/45_11.gz"];
const covers: Record<Cover, number> = {
  slab: 0xaaa79f,
  kerb: 0xb5b0a6,
  gutter: 0x76746e,
  road: 0x47494c,
  tactile: 0xa85c48,
  skirt: 0x897d6d,
  soil: 0x9a8b65,
};
const asphalt = 0x47494c,
  stone = 0xaaa79f;
// Without a survey of its own.
const ordinary = (raw: number[]) =>
  !measured({ x: raw[1] / 10, z: raw[2] / 10 }) &&
  !cemeteryRow(raw) &&
  !hoyaBlock(raw) &&
  !smallPart(raw) &&
  !vilelaPart(raw) &&
  !roofPart(raw) &&
  !podium(raw);
export function building(
  b: Batch,
  raw: number[],
  net: Network,
  near: boolean,
  shared?: ReadonlySet<number>,
  front?: Front,
  tone?: number,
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
  const seed = tone ?? paintSeed(raw),
    rand = rng(seed);
  if (tone === undefined && ordinary(raw)) {
    const steps = terraces(raw, net);
    if (steps.length > 1) {
      for (const part of steps)
        building(b, part, net, near, undefined, front, seed);
      return;
    }
  }
  const curve = guillermoBlock(raw);
  const niches = cemeteryRow(raw),
    hoya = hoyaBlock(raw),
    h = buildingHeight(raw, net) - (hoya ? upperStep : 0),
    top = Math.max(...levels) + h;
  if (retailBuilding(b, raw, top, ground, near)) return;
  let tiled = false;
  const facing = niches ? 0xb9aa95 : hoya ? 0xe7cfac : housePaint(seed);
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
      if (
        !front ||
        h > 7.5 ||
        // The hills have tiles, the coast flat roofs.
        levels[0] < 260 ||
        seed % 5 < 2 ||
        !(tiled = tiledRoof(b, corners, top, seed))
      ) {
        // The upper face carries the normal, which keeps the roof out of its
        // own shadow.
        for (const [a, d, c] of triangles) {
          const [p, q, r] = [roof[a], roof[d], roof[c]],
            up = (q[2] - p[2]) * (r[0] - p[0]) > (q[0] - p[0]) * (r[2] - p[2]);
          if (up) b.tri(p, q, r, 0xcebead);
          else b.tri(p, r, q, 0xcebead);
        }
        if (front && !curve) rooftop(b, corners, top, seed, facing);
      }
  }
  const base = podium(raw);
  if (base) upperFloors(b, base, top, near);
  const stretches: WallPart[] = frontages(
    ordinary(raw) ? corners : [],
    h,
    seed,
  );
  if (!stretches.length)
    corners.forEach((a, side) => {
      const to = a.distanceTo(corners[(side + 1) % corners.length]);
      stretches.push({ side, from: 0, to, house: seed });
    });
  for (const [
    order,
    { side: j, from, to, house, solid },
  ] of stretches.entries()) {
    const end = (j + 1) % corners.length,
      length = corners[j].distanceTo(corners[end]);
    if (to - from < 0.01) continue;
    const a = from
        ? corners[j].clone().lerp(corners[end], from / length)
        : corners[j],
      d =
        to < length
          ? corners[j].clone().lerp(corners[end], to / length)
          : corners[end],
      w = a.distanceTo(d);
    const wall = house === seed ? facing : housePaint(house),
      style = houseStyle(house, wall);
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
    if (
      curve &&
      !from &&
      Math.abs(to - length) < 1e-6 &&
      guillermoFront(
        b,
        j,
        w,
        top,
        ground,
        levels[j],
        levels[end],
        f,
        near,
        wall,
      )
    )
      continue;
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
    if (solid === undefined) {
      if (reinaFacade(b, raw, w, top, ground, exterior, f, near, net)) continue;
      if (miniFront(b, raw, w, top, ground, exterior, f, near)) continue;
      if (diegoFront(b, raw, w, top, ground, exterior, f, near)) continue;
      if (penichetFront(b, raw, w, top, ground, exterior, f, near)) continue;
      if (palmFrontage(b, raw, net, w, top, ground, exterior, f, near))
        continue;
      if (courtResidence(b, raw, w, top, ground, h, exterior, f, near))
        continue;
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
      // Resolve only ordinary walls after all surveyed fronts have had
      // first refusal. Never retract a triangle clipped into a tunnel overlay.
      const runs =
        !hoya &&
        !base &&
        !b.cuts?.length &&
        shared instanceof PartySides &&
        shared.partial.get(j);
      if (runs) {
        b.retract(wallStart);
        stretches.push(...divideWall(stretches[order], runs));
        continue;
      }
    }
    // Do not install a balcony, entrance or luminous room in the
    // adjoining building. Leave the exposed gable above its roof solid.
    if (solid || (!hoya && !base && shared?.has(j))) {
      if (near)
        b.plaster.add(
          wallStart,
          b.xyz.length,
          0,
          w,
          ground,
          top,
          net.height((a.x + d.x) / 2, (a.y + d.y) / 2),
          top,
          style.key,
        );
      continue;
    }
    const middle = net.height((a.x + d.x) * 0.5, (a.y + d.y) * 0.5);
    // Where the street runs well below the house, the windows go on down.
    const layout = wallLayout(
      w,
      front ? Math.max(h, top - middle) : h,
      top - middle,
    );
    const houseKey = frontageSeed(a.x, a.y, d.x, d.y),
      left = from ? net.height(a.x, a.y) : levels[j],
      right = to < length ? net.height(d.x, d.y) : levels[end];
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
    // Next to a tunnel the wall stays whole, with the windows on it.
    const whole = !!b.cuts?.some(
      (v) =>
        Math.max(a.x, d.x) + 1 > v.minX &&
        Math.min(a.x, d.x) - 1 < v.maxX &&
        Math.max(a.y, d.y) + 1 > v.minZ &&
        Math.min(a.y, d.y) - 1 < v.maxZ,
    );
    if (!near) {
      if (!whole)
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
      if (hoya && !whole && w > 9)
        frontage(b, f, w, exterior, top, middle - 0.12, true, net, false);
      if (hoya && !whole)
        for (let i = 0; i < layout.bays; i++) {
          const x = (w * (i + 0.5)) / layout.bays;
          for (let row = 0; row < 3; row++) {
            if (row === 2 && w > 9 && Math.abs(x - 0.5 * w) < hoyaOpening)
              continue;
            const y = top - 2.63 - row * 3.15;
            const out = exterior * 0.69;
            balconySlab(x, y, out);
            railGarden(b, f, x, y, exterior, houseKey, i, row, false);
            balconyScreen(b, f, x, y, exterior, houseKey, i, row, false);
            balconyShade(b, f, x, y, exterior, houseKey, i, row, false);
            for (const d of [-0.95, 0, 0.95])
              panel(x + d - 0.023, x + d + 0.023, y, y + 0.85, out, 0x544d46);
          }
        }
      continue;
    }
    const count = layout.bays;
    const entrance = hoya ? w > 9 : layout.entrance;
    // Shops at street level, where the pavement is almost flat.
    const trade =
      !!front &&
      !hoya &&
      layout.rows > 0 &&
      count > 1 &&
      w > 5 &&
      Math.max(left, middle, right) - Math.min(left, middle, right) <
        0.045 * w + 0.25 &&
      layout.sill < layout.height &&
      hasShops(
        net,
        (a.x + d.x) / 2,
        (a.y + d.y) / 2,
        dz * exterior,
        -dx * exterior,
        houseKey,
      );
    const level = (t: number) =>
      t < w / 2
        ? left + ((middle - left) * t * 2) / w
        : middle + ((right - middle) * (2 * t - w)) / w;
    const garage =
      !!front &&
      !hoya &&
      !trade &&
      facesStreet(
        net,
        (a.x + d.x) / 2,
        (a.y + d.y) / 2,
        dz * exterior,
        -dx * exterior,
      )
        ? garageOf(style, layout, w, level)
        : undefined;
    // The openings are let into the wall, which is built again around them.
    const inset = hoya && !whole && count > 0;
    if (!whole && (!hoya || inset)) b.retract(wallStart);
    for (const sign of [exterior]) {
      panel(0, w, top - 0.24, top, 0.06 * sign, hoya ? 0xf3ebdb : style.trim);
      // Split the footing at the height sampled for the doorway.
      // Keep the cap below the lower window frame even on a steep slope.
      const foot = (x: number, y: number) =>
        f(
          x,
          Math.min(
            top - layout.height + 0.57,
            y + (hoya ? 0.59 : style.skirting),
          ),
          0.04 * sign,
        );
      const plinth = (u: number, v: number, p: number, q: number) =>
        b.wallQuad(
          f(u, ground, 0.04 * sign),
          f(v, ground, 0.04 * sign),
          foot(v, q),
          foot(u, p),
          hoya ? 0x92867c : style.plinth,
          sign,
        );
      const cuts = [0, w * 0.5, w];
      if (garage) cuts.push(garage.l, garage.r);
      cuts.sort((p, q) => p - q);
      for (let k = 1; k < cuts.length; k++)
        if (cuts[k - 1] !== garage?.l)
          plinth(cuts[k - 1], cuts[k], level(cuts[k - 1]), level(cuts[k]));
      if (front && !hoya && !tiled && h < 13)
        parapet(b, f, style, w, top, sign);
    }
    if (trade)
      shops(
        b,
        front,
        f,
        panel,
        w,
        count,
        entrance,
        level,
        exterior,
        houseKey,
        dx,
        dz,
      );
    if (hoya) {
      frontage(b, f, w, exterior, top, middle - 0.12, entrance, net);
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
    if (!hoya) {
      houseFront(b, style, f, {
        width: w,
        ground,
        top,
        street: middle,
        layout,
        ends: [left, right],
        exterior,
        index: order,
        roomSeed: houseKey,
        entrance,
        trade,
        whole,
        garage,
        dx,
        dz,
      });
      continue;
    }
    // The three Hoya apartment blocks have a continuous outer render.
    // Cut each opening out of it and return the masonry to the recessed
    // frame. The canopy and balcony slabs keep their surveyed plan.
    const reveal = inset ? 0.255 : 0;
    const render = (l: number, r: number, low: number, high: number) => {
      if (r <= l || high <= low) return;
      const at = b.xyz.length;
      panel(l, r, low, high, 0, wall);
      // The clear strips below the recess end 12 cm above the
      // underside of the slab. Flag only these panels, never the outer
      // pilasters or the wall over the highest opening.
      b.plaster.add(
        at,
        b.xyz.length,
        l,
        r,
        low,
        high,
        middle,
        high,
        style.key,
        high < top,
      );
    };
    for (let i = 0; i < count; i++) {
      const x = (w * (i + 0.5)) / count;
      let endY = top;
      if (inset) {
        render((w * i) / count, x - 0.78, ground, top);
        render(x + 0.78, (w * (i + 1)) / count, ground, top);
      }
      for (let y = top - 2.63; y > top - h - 0.1; y -= 3.15) {
        const row = Math.round((top - y - 2.63) / 3.15);
        if (entrance && row === 2 && Math.abs(x - w * 0.5) < hoyaOpening)
          continue;
        const shade = rand() > 0.82 ? 0x879a9b : 0x344950;
        const sign = exterior;
        if (inset) {
          render(x - 0.78, x + 0.78, y + 1.68, endY);
          endY = y - 0.07;
          for (const [h, tint] of [
            [y + 1.68, 0x897864],
            [y - 0.07, 0xd4c4a8],
          ]) {
            b.quad(
              f(x - 0.78, h),
              f(x + 0.78, h),
              f(x + 0.78, h, -0.211 * sign),
              f(x - 0.78, h, -0.211 * sign),
              tint,
            );
          }
        }
        panel(
          x - 0.78,
          x + 0.78,
          y - 0.07,
          y + 1.68,
          sign * (0.044 - reveal),
          0x443f39,
        );
        const glass = b.xyz.length;
        panel(x - 0.65, x + 0.65, y, y + 1.6, sign * (0.08 - reveal), shade);
        if (b.xyz.length - glass === 18)
          b.glazing.pane(glass, dx, dz, houseKey, i, row);
        panel(
          x - 0.035,
          x + 0.035,
          y,
          y + 1.58,
          sign * (0.113 - reveal),
          0xe6e1d4,
        );
        panel(
          x - 0.69,
          x + 0.69,
          y + 1.4,
          y + 1.62,
          sign * (0.12 - reveal),
          0x24292d,
        );
        const drop = blindSlats(houseKey, i, row);
        for (let k = 0; k < drop; k++) {
          const sill = y + 1.57 - k * 0.097;
          // Fold the slats outwards. A narrow, darker return casts a
          // shadow without laying another coplanar quad over the blind.
          const outer = sign * (0.149 - reveal),
            inner = sign * (0.129 - reveal);
          b.quad(
            f(x - 0.65, sill - 0.089, outer),
            f(x + 0.65, sill - 0.089, outer),
            f(x + 0.65, sill, inner),
            f(x - 0.65, sill, inner),
            houseKey % 3 === 0 ? 0xc7c8c0 : 0xe1d7bc,
          );
          if (k === drop - 1)
            b.quad(
              f(x - 0.65, sill - 0.089, outer),
              f(x + 0.65, sill - 0.089, outer),
              f(x + 0.65, sill - 0.103, inner),
              f(x - 0.65, sill - 0.103, inner),
              0x6a645b,
            );
        }
        // Keep the blind slats contiguous with the window for both LODs.
        if (inset) shutterFrame(b, f, x, y, sign, reveal, drop);
        for (const side of [-0.78, 0.78]) {
          b.quad(
            f(x + side, y - 0.07, inset ? -0.211 * sign : 0),
            f(x + side, y + 1.68, inset ? -0.211 * sign : 0),
            f(x + side, y + 1.68, sign * (inset ? 0.025 : 0.16)),
            f(x + side, y - 0.07, sign * (inset ? 0.025 : 0.16)),
            0xb9a893,
          );
        }
        const depth = 0.69;
        balconySlab(x, y, sign * depth);
        for (const side of [-0.97, 0.97]) {
          const u = x + side;
          b.quad(
            f(u, y - 0.19),
            f(u, y),
            f(u, y, sign * depth),
            f(u, y - 0.19, sign * depth),
            0xd3c0a9,
          );
          b.beam(f(u, y + 0.86, sign * depth), f(u, y + 0.86), 0.026, 0x514b44);
          for (const d of [0.07, 0.32, 0.56])
            b.beam(
              f(u, y, sign * d),
              f(u, y + 0.86, sign * d),
              0.016,
              0x544d46,
            );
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
        panel(x - 0.8, x + 0.8, y - 0.12, y, sign * 0.16, 0xfcf1dc);
        if (inset) {
          // A single folded sill across the threshold, and an underside
          // to the slab. Neither should float above a gap from below.
          b.quad(
            f(x - 0.78, y, -0.211 * sign),
            f(x + 0.78, y, -0.211 * sign),
            f(x + 0.78, y),
            f(x - 0.78, y),
            0xebe2ce,
          );
          b.reveal(
            f(x - 0.97, y - 0.19),
            f(x + 0.97, y - 0.19),
            f(x + 0.97, y - 0.19, sign * depth),
            f(x - 0.97, y - 0.19, sign * depth),
            0xb39d80,
            0.46,
          );
        }
        railGarden(b, f, x, y, sign, houseKey, i, row, true);
        balconyTrim(b, f, x, y, sign, houseKey, i, row);
        balconyScreen(b, f, x, y, sign, houseKey, i, row, true);
        balconyShade(b, f, x, y, sign, houseKey, i, row, true);
        if (seed % 3 === 0)
          panel(
            x - 0.72,
            x + 0.72,
            y + 1.29,
            y + 1.62,
            sign * (0.14 - reveal),
            0x61786e,
          );
      }
      if (inset) render(x - 0.78, x + 0.78, ground, endY);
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
// The light over the Díaz roundabout belongs to two batches in a
// single sector. It enters the streaming window before the southbound
// car reaches Escaleritas. Keep both programs alive across unloads,
// including the smooth terrain layout used for the wet road.
export function diazSamples(
  sky: T.DataTexture | undefined,
  lamps: StreetLighting,
  ortho: T.Texture,
  reflection: WetReflection | undefined,
  extended: boolean,
) {
  const posts = new Batch(sky, lamps);
  const road = new Batch(sky, lamps);
  road.relief = () => [0, 0];
  for (const batch of [posts, road]) {
    batch.ovalLights = true;
    batch.tri([0, -90, 0], [0, -90, 0.01], [0.01, -90, 0], asphalt);
  }
  // The actual deck uses a wear map. A detailed panel selects the
  // same shader without allocating a second copy of the map.
  road.pavement.add(0, road.xyz.length, -4, 1, 0);
  const ground = road.mesh(ortho, reflection, false, extended);
  if (reflection) ground.layers.set(1);
  const fixtures = posts.mesh(undefined, undefined, false, extended);
  fixtures.castShadow = true;
  return [fixtures, ground] as const;
}

export class World {
  root = new T.Group();
  leaves = leafTexture();
  readonly sway = new T.Uniform(new T.Vector3());
  readonly ortho = new DistrictPhoto();
  readonly photo = new GroundPhoto();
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
  // Geometry is immutable during a drive. Reuse the anchor for both
  // pedestrian sampling at physics rate and the renderer's larger radius.
  readonly crossings = new Map<
    number,
    Point & { node: number; edge: number }
  >();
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
  readonly nearbyParking = new ParkedNeighborhood();
  shopReflection?: StreetReflections;
  footprints = new Map<string, Footprint[]>();
  trunks = new Map<string, Trunk[]>();
  // Guard rails and walls beside the open road.
  barriers = new Map<string, Barrier[]>();
  private roadside?: Roadside;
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
  // One speck of ground for each kind of sector outside the surveyed district:
  // with and without paving or trees, and the layer over the roadway. The
  // first sector of a kind would otherwise link its shader on the move.
  specks() {
    const shade = {
      map: new T.DataTexture(new Uint8Array(1), 1, 1, T.RedFormat),
      origin: new T.Vector2(),
    };
    const speck = (paved: boolean) => {
      const b = new Batch(undefined, this.lamps);
      b.tri([0, -90, 0], [0, -90, 0.01], [0.01, -90, 0], asphalt);
      if (paved) b.pavement.add(0, 9, pavementCode.paving, 1, 0);
      return b;
    };
    const res = [false, true].flatMap((paved) =>
      [undefined, this.quality > 0 ? shade : undefined].map((trees) =>
        speck(paved).mesh(
          this.ortho,
          this.reflection,
          false,
          !!this.skyline,
          trees,
        ),
      ),
    );
    if (this.reflection) for (const mesh of res) mesh.layers.set(1);
    if (this.net.diaz.size && this.sky?.map)
      res.push(
        ...diazSamples(
          this.sky.map,
          this.lamps,
          this.ortho,
          this.reflection,
          !!this.skyline,
        ),
      );
    const cover = speck(false).mesh(this.ortho, this.reflection);
    cover.layers.set(2);
    res.push(cover);
    const signs = commonSigns();
    signs.common([0, -90, 0], 0, 0.01, 0.01, "white");
    res.push(signs.mesh());
    for (const mesh of res) mesh.frustumCulled = false;
    this.root.add(...res);
    return res;
  }
  constructor(net: Network, q: number, wet: boolean) {
    this.ortho.userData.ground = this.photo.uniforms;
    this.net = net;
    this.quality = q;
    if (q > 0) this.sky = new Skylight(net);
    this.wet = wet;
    this.root.add(this.crowd.mesh, this.shoeShade.mesh);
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
      ...landingParking(net),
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
  private gallery: GalleryWalk[] = [];
  private venues?: T.Mesh;
  private bikePath?: T.Mesh;
  private park?: T.Mesh;
  ponds?: Ponds;
  private junction?: T.Mesh;
  private plaza?: T.Mesh;
  // Tells the pavements of a drawn sector.
  pavements(x: number, z: number) {
    const key = Math.floor(x / size) + "_" + Math.floor(z / size);
    if (!this.sectors.has(key)) return undefined;
    const field = this.fields.get(key);
    // Neither on them nor on the roadway and its parking bays.
    return (x: number, z: number) =>
      !!field && (field.kerb(x, z).d < 0.35 || field.onPavement(x, z, -0.25));
  }
  // Height of the drawn ground of the open country above the streets' level.
  groundOffset(x: number, z: number) {
    const field = this.fieldAt({ x, z });
    return Math.max(
      field ? field.ground(x, z) : -Infinity,
      -buried(this.net, x, z),
    );
  }
  // Trees of the open country near the car, to run into.
  grove: readonly Trunk[] = [];
  tile(k: string) {
    if (!this.tiles.has(k))
      this.tiles.set(
        k,
        Promise.all([
          read("tiles/" + k + ".gz", this.net.meta),
          this.net.blocks?.load(k),
        ])
          .then(([data]) => {
            const rows = JSON.parse(strFromU8(data));
            if (k === "45_10") return cityBlocks(rows);
            return this.net.blocks?.trim(rows) ?? rows;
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
  // Let all reserved materials reach the lighting and mirror passes at
  // startup. Only draw the ordinary window once the player is in control.
  private reserveReady = false;
  showWindow(p: Point) {
    this.reserveReady = true;
    const { x, z } = this.departure.focus(p);
    for (const [key, sector] of this.sectors) {
      const [a, d] = key.split("_").map(Number);
      sector.visible = Math.max(Math.abs(a - x), Math.abs(d - z)) <= 2;
    }
  }
  async update(p: Point, travelling = false) {
    const generation = ++this.generation;
    await Promise.all([
      this.net.prepareTerrain(p),
      this.photo.prepare(p),
      this.ortho.ready,
      this.net.blocks?.prepare(p),
      this.sky?.prepare(p),
    ]);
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
    for (const [k, { x: a, z: d }] of this.departure.window(x, z, radius)) {
      keys.add(k);
      if (this.sectors.has(k)) continue;
      if (!this.pending.has(k))
        this.pending.set(
          k,
          this.make(a, d, travelling)
            .then((g) => {
              if (!g) return;
              if (this.closed || !this.needed.has(k)) {
                dispose(g);
                this.footprints.delete(k);
                if (this.rows.delete(k)) this.rowsVersion++;
                this.routes.delete(k);
                this.fields.delete(k);
                this.trunks.delete(k);
                this.barriers.delete(k);
                this.lamps.delete(k);
                return;
              }
              g.freezeLayout();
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
        this.barriers.delete(k);
        this.lamps.delete(k);
      }
    if (this.reserveReady) this.showWindow(p);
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
      (this.departure.alongMotorway ||
        Math.hypot(p.x - 45829, p.z - 11122) < (this.ponds ? 715 : 650));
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
      this.ponds.reflection?.dispose();
      dispose(this.ponds.root);
      this.ponds = undefined;
    }
    // The straight spans two sectors. Keep the same walkers active when
    // either half of the pavement is visible, including on the return trip.
    if (
      this.net.palmas &&
      this.districtHour !== undefined &&
      Math.hypot(p.x - 45485, p.z - 12023) < 365
    ) {
      if (!this.routes.has("solar"))
        this.routes.set("solar", landingWalks(this.net, this.districtHour));
    } else this.routes.delete("solar");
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
      if (!travelling) packPanels(this.park.geometry);
      divideStreet(this.park, 90);
      if (!travelling && this.quality > 0) clipComplex(this.park);
      this.root.add(this.park);
      // A single owner for both sides, across the sector boundary.
      if (this.districtHour !== undefined)
        this.routes.set("hoya", hoyaWalks(this.districtHour));
    } else if (!parkLocal && this.park) {
      this.routes.delete("hoya");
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
            columns: Barrier[] = [],
            walks: GalleryWalk[] = [],
            posts: Trunk[] = [];
          for (const rows of tiles)
            for (const row of rows) {
              const index = mallIndex(row);
              if (index < 0) continue;
              if (index > 1) {
                arcade(model, this.net, index, posts);
                continue;
              }
              shoppingCenter(
                model,
                group,
                this.net,
                index,
                this.quality > 0,
                columns,
                walks,
              );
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
          if (!travelling) packPanels(mesh.geometry);
          shopSpan(mesh);
          group.name = "Pintor Felo Monzón · Centros comerciales";
          group.add(mesh);
          this.footprints.set("comercio", colliders);
          this.trunks.set("comercio", posts);
          this.barriers.set("comercio", columns);
          this.shops = group;
          this.gallery = walks;
          this.root.add(group);
        }),
      );
    if (!shopping && this.shops) {
      this.root.remove(this.shops);
      dispose(this.shops);
      this.shops = undefined;
      this.gallery = [];
      this.footprints.delete("comercio");
      this.trunks.delete("comercio");
      this.barriers.delete("comercio");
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
          if (!travelling) packPanels(this.venues.geometry);
          divideStreet(this.venues, 125);
          if (!travelling && this.quality > 0) clipComplex(this.venues);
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
      this.skyline?.update(p, (k) => this.tile(k), this.departure);
  }
  async make(cx: number, cz: number, travelling = false) {
    const originX = cx * size,
      originZ = cz * size,
      net = this.net,
      H = this.height,
      group = new StreetSector();
    const inside = (x: number, z: number) =>
      x >= originX && x < originX + size && z >= originZ && z < originZ + size;
    const tiles: Promise<number[][]>[] = [];
    // Include origins in all eight adjacent sectors for party-wall
    // matching, even across kilometre tiles. Only the local tiles build.
    const extra: Promise<number[][]>[] = [];
    const district = measured({ x: originX + 80, z: originZ + 80 });
    const pad = district ? size : 0;
    for (
      let x = Math.floor((originX - pad) / 1000);
      x <= Math.floor((originX + size + pad - 1) / 1000);
      x++
    )
      for (
        let z = Math.floor((originZ - pad) / 1000);
        z <= Math.floor((originZ + size + pad - 1) / 1000);
        z++
      ) {
        const k = x + "_" + z,
          file = "tiles/" + k + ".gz";
        if (!net.meta.files[file]) continue;
        const nearby =
          x * 1000 >= originX + size ||
          (x + 1) * 1000 <= originX ||
          z * 1000 >= originZ + size ||
          (z + 1) * 1000 <= originZ;
        (nearby ? extra : tiles).push(this.tile(k));
      }
    const [blocks, neighbours] = await Promise.all([
      Promise.all(tiles),
      Promise.all(extra),
    ]);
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
    // From the first signal on, the caller discards what nobody needs.
    const rest = async () => {
      const wait = budget?.();
      if (wait) await wait;
    };
    const sky = nearAtlas({ x: originX + 80, z: originZ + 80 }, 80)
      ? this.sky?.map
      : undefined;
    const b = new Batch(sky, this.lamps),
      houses = new Map<number, Batch>(),
      previews = new Map<Batch, number[][]>(),
      props = new Batch(sky, this.lamps),
      rand = rng(cx * 573 + cz);
    const nearby = net.near(originX + 80, originZ + 80, 110);
    const bores = Array.from(nearby)
      .filter(
        (i) =>
          net.way(i)[8] < 0 && net.len(i) > 0.05 && !net.gc23.byEdge.has(i),
      )
      .flatMap((i) => bore(net, i));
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
    const front: Front | undefined =
      this.quality > 0 && !measured({ x: originX + 80, z: originZ + 80 })
        ? { net, signs: shopSigns() }
        : undefined;
    const shared =
      net.palmas && (additions.length || district)
        ? partyWalls(
            net.palmas.city.additions,
            key,
            district ? blocks.concat(neighbours) : [],
          )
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
          building(batch, pts, net, this.quality > 0, shared?.get(pts), front);
          // Keep the original in tunnels (the clipping overlay is shared)
          // and in streets whose storefronts use a separate sign atlas.
          if (this.quality > 0 && !tunnels.length && !front) {
            let rows = previews.get(batch);
            if (!rows) previews.set(batch, (rows = []));
            rows.push(pts);
          }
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
    // Palms of the ordinary streets. Their size is an estimate.
    const palms: Parameters<typeof buildPalms>[2] = [],
      palm = (_: Batch, x: number, y: number, z: number, h: number) => {
        const node = Math.abs(Math.round(x * 7) * 31 + Math.round(z * 7) * 17);
        palms.push({
          node,
          x,
          y,
          z,
          estimate: { height: h, radius: 1.75 + 0.13 * h + (node % 5) * 0.09 },
        });
      };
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
      field,
    );
    schoolArea(group, b, props, net, inside, trees);
    if (
      net.palmas &&
      originX < 45596 &&
      originX + size > 45448 &&
      originZ < 12162 &&
      originZ + size > 11886
    )
      hoyaLot(props, net, inside, this.quality);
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
      // Compact only while the loading screen is up. New sectors in
      // motion have a tight CPU budget and keep their original triangles.
      if (!travelling) packPanels(mesh.geometry);
      const rows = previews.get(batch);
      if (rows && batch.xyz.length > 9000) {
        const small = new Batch(sky, this.lamps);
        small.architecture = true;
        for (const raw of rows)
          building(small, raw, net, false, shared?.get(raw));
        if (small.xyz.length && small.xyz.length < batch.xyz.length * 0.7) {
          const preview = small.mesh(
            undefined,
            undefined,
            false,
            !!this.skyline,
            undefined,
            this.shopReflection,
          );
          if (!travelling) packPanels(preview.geometry);
          group.add(new StreetDetail(mesh, preview));
          continue;
        }
      }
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
          buried(net, x, z) -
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
        trees,
        this.quality > 0,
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
    const cars: StreetCar[] = [],
      trail = field && new Trail(originX, originZ, size);
    if (field) {
      for (const bay of field.bays)
        for (const car of field.parked(net, bay))
          if (inside(car.x, car.z)) cars.push(car);
      // Slope of the ground, once for each corner of the paving.
      const slopes = new Map<string, number>();
      const steepness = ([x, , z]: V) => {
        const key = Math.round(x * 50) + "_" + Math.round(z * 50);
        let s = slopes.get(key);
        if (s === undefined) {
          s = Math.hypot(
            H(x + 0.4, z) - H(x - 0.4, z),
            H(x, z + 0.4) - H(x, z - 0.4),
          );
          slopes.set(key, s);
        }
        return s / 0.8 - 0.55;
      };
      // Part of a triangle of paving that does not climb a bank. It ends
      // along the foot of the bank, without teeth.
      const gentle = (poly: V[]) => {
        const s = poly.map(steepness);
        if (s.every((v) => v <= 0)) return poly;
        const res: V[] = [];
        poly.forEach((a, k) => {
          const n = (k + 1) % poly.length,
            c = poly[n];
          if (s[k] <= 0) res.push(a);
          if (s[k] > 0 !== s[n] > 0) {
            const t = s[k] / (s[k] - s[n]);
            res.push([
              a[0] + (c[0] - a[0]) * t,
              a[1] + (c[1] - a[1]) * t,
              a[2] + (c[2] - a[2]) * t,
            ]);
          }
        });
        return res;
      };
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
          // Nor is there one on the bank between a street and another that
          // runs well above it.
          if (
            cover !== "road" &&
            [
              [p, q],
              [q, r],
              [r, p],
            ].some(
              ([a, c]) =>
                Math.abs(H(a[0], a[2]) - H(c[0], c[2])) >
                0.2 + 1.1 * Math.hypot(a[0] - c[0], a[2] - c[2]),
            )
          )
            return;
          const color =
            cover === "road" && this.wet
              ? 0x343b40
              : cover === "soil" && H(p[0], p[2]) > 450
                ? 0x747842
                : covers[cover];
          const poly =
            cover === "road" || cover === "soil"
              ? [p, q, r]
              : gentle([p, q, r]);
          const corners = poly.map(at),
            tall = corners.map((v) => v[1]);
          if (cover === "road" && Math.max(...tall) - Math.min(...tall) > 0.3)
            for (const v of corners) v[1] = slitHeight(net, v[0], v[2], v[1]);
          for (let k = 2; k < corners.length; k++)
            b.tri(corners[0], corners[k - 1], corners[k], color);
        },
        trail,
      );
      while (!work.next().done) if (budget && (await cancelled())) return;
      b.cuts = undefined;
    }
    if (budget && (await cancelled())) return;
    const barriers: Barrier[] = [],
      signs = commonSigns(),
      setting: Setting = {
        net,
        props,
        common: signs,
        posts: trees,
        barriers,
        inside,
        clear: (x, z) =>
          !field || (!field.onPavement(x, z, -0.1) && field.wall(x, z) > 0.35),
        room: (x, z) => !field || field.wall(x, z) > 0.3,
        paved: (x, z) => !!field?.onPavement(x, z, -0.1),
      };
    const mappedLamps = props.lamps.map(([x, , z]) => ({ x, z }));
    this.roadside ??= new Roadside(net);
    for (const i of nearby) {
      await rest();
      if (
        net.gc23.byEdge.has(i) ||
        net.ramp.byEdge.has(i) ||
        net.bends.byEdge.has(i) ||
        net.bends.accessRoad(i) ||
        ojedaWays.has(net.way(i)[0]) ||
        gregorioWays.has(net.way(i)[0]) ||
        profesorWays.has(net.way(i)[0]) ||
        ringWays.has(net.way(i)[0]) ||
        (i >= 19711 && i <= 19713) ||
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
        if (field && r[0] !== 32196776 && !falla(r, a.z)) {
          const [next, other] =
            net.levels
              ?.around(side > 0 ? net.to(i) : net.from(i))
              .filter((j) => Math.abs(j) !== i) ?? [];
          if (!next || other) return 0;
          const bend = angle(net.segment(next).yaw - net.segment(i * side).yaw);
          if (Math.abs(bend) > 1.5) return 0;
          // The shortest edges cannot give more than a part of themselves.
          const most = Math.min(0.9, (0.42 * Math.min(l, 6)) / (w / 2 + 0.8));
          return clamp(-Math.tan(bend / 2), -most, most);
        }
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
      const startJoint = field ? undefined : pavementJoint(net, -i),
        endJoint = field ? undefined : pavementJoint(net, i);
      const atStart = startJoint === undefined ? miter(-1) : 0,
        atEnd = endJoint === undefined ? miter(1) : 0;
      const startRamp =
        startJoint === undefined ? undefined : hoyaLanding(net, net.from(i));
      const endRamp =
        endJoint === undefined ? undefined : hoyaLanding(net, net.to(i));
      // The wheels follow the same curve as the mesh.
      const lifted =
          net.decks.has(i) || net.ramp.north.has(i) || net.ramp.approach(i),
        strand = net.alignment?.strand(i);
      const roadAt = (x: number, z: number) => {
        if (lifted) return net.roadHeight({ x, z }, i);
        const h = H(x, z);
        // The ground is that of the street below where two of them overlap.
        return strand && Math.abs(net.alignment!.height(strand, x, z) - h) > 0.3
          ? net.roadHeight({ x, z }, i)
          : h;
      };
      const groundPoint = (station: number, q: number, h = 0): V => {
        const x = a.x + cos * station - sin * q,
          z = a.z + sin * station + cos * q;
        return [x, roadAt(x, z) + h, z];
      };
      const f = (d: number, q: number, h = 0): V => {
        if (i === 26555 || i === 26557) q = parkingOffset(i, d, l, q);
        if (byPark && q < -3.5)
          q -= (eastLip(d) - 5.33) * Math.min(1, (-q - 3.5) / 1.34);
        // Preserve the inner edge of the lane and the line of the park
        // fence. Only the shoulder, gutter and near paving follow the lip.
        if (byPark && q > 3.12)
          q +=
            (westLip(d) - 5.33) *
            clamp(Math.min((q - 3.12) / 1.7, (10.18 - q) / 3.9), 0, 1);
        if (startJoint !== undefined || endJoint !== undefined)
          return groundPoint(jointStation(d, l, q, startJoint, endJoint), q, h);
        return groundPoint(
          d + q * (d === 0 ? atStart : d === l ? atEnd : 0),
          q,
          h,
        );
      };
      const [low, high] = r[8] < 0 ? lining(net, i) : [0, 0],
        roof = (d: number) => low + ((high - low) * d) / l;
      // A tunnel only has a ceiling where the ground or a building covers it.
      // The rest is a cutting between two walls.
      const natural =
        r[8] < 0 && !!field && !!net.relief && !measured(net.point(i, 0.5));
      const roofed = (d: number) => {
        if (!natural || covered(net, i, d, [low, high])) return true;
        const x = a.x + d * cos,
          z = a.z + d * sin;
        return (
          field!.wall(x, z) < 0 ||
          !!net.levels?.portals.some(
            (p) => Math.hypot(p.x - x, p.z - z) < 5 && closed(net, p),
          )
        );
      };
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
      if (field) furnish(setting, this.roadside, i, f);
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
      // A long line, interrupted where it would cross another street.
      let over: ReturnType<typeof lineOver> | null = null;
      const line = (
        d: number,
        end: number,
        u: number,
        v: number,
        h: number,
        color: number,
        edge: boolean,
      ) => {
        if (over === null) over = own ? lineOver(net, i) : undefined;
        if (!over) return panel(d, end, u, v, h, color);
        const parts = Math.max(1, Math.round((end - d) / 0.75)),
          size = (end - d) / parts;
        let from = d;
        for (let k = 0; k <= parts; k++) {
          const state =
            k < parts ? over(d + (k + 0.5) * size, (u + v) / 2, edge) : -1;
          if (state === shown || (state === broken && k % 2 === 0)) continue;
          const until = k === parts ? end : d + k * size;
          if (until > from) panel(from, until, u, v, h, color);
          from = d + (k + 1) * size;
        }
      };
      // Paint of any shape, by its corners: metres along the edge and to the
      // right of its axis.
      const stroke = (...corners: Corners) => {
        const at = corners.map(([d, q]) => f(d, q, 0.047)) as [V, V, V, V];
        // Same side up in both directions of the street.
        const [a, , c] = corners,
          [, e, , g] = corners;
        if ((c[0] - a[0]) * (g[1] - e[1]) - (c[1] - a[1]) * (g[0] - e[0]) > 0)
          b.quad(...at, paint);
        else b.quad(at[3], at[2], at[1], at[0], paint);
      };
      const surface = pavementCode[roadMaterial(r[12].surface)];
      const kerbed = !!field && street(net, i),
        houses =
          kerbed &&
          // Behind the parked cars where there are.
          [-1, 1, -1 - bayWidth, 1 + bayWidth].some((out) => {
            const q = out + (Math.sign(out) * w) / 2;
            return field.onPavement(
              a.x + (cos * l) / 2 - sin * q,
              a.z + (sin * l) / 2 + cos * q,
            );
          });
      const urban = field
        ? houses
        : r[3] >= 4 &&
          r[3] <= 7 &&
          !r[8] &&
          (surface < 4 ||
            ["both", "left", "right", "yes"].includes(r[12].sidewalk));
      // Lamp posts stand next to the kerb and hang over the roadway.
      const lampPost = (d: number, q: number, half: number) => {
        const over = Math.sign(q) * half;
        b.post(f(d, q), f(d, q, 0.62), 0.105, 0.095, 0x3f4441);
        b.post(f(d, q, 0.62), f(d, q, 6.42), 0.078, 0.047, 0x4d524e);
        b.beam(
          f(d, q, 6.4),
          f(d, over - Math.sign(q) * 0.67, 6.8),
          0.07,
          0x41494e,
        );
        b.beam(
          f(d, over - Math.sign(q) * 0.66, 6.8),
          f(d, over - Math.sign(q) * 1.42, 6.8),
          0.14,
          streetLens(0xffefd1),
        );
        props.lamps.push(f(d, over - Math.sign(q) * 1.04, 6.6));
      };
      if (field && urban)
        for (const lamp of streetLamps(net, field, i, mappedLamps)) {
          if (!inside(lamp.x, lamp.z)) continue;
          lampPost(lamp.d, lamp.q, w / 2);
          trees.push({ x: lamp.x, z: lamp.z, radius: 0.075, fixture: "lamp" });
        }
      const own = !measured(net.point(i, 0.5)),
        [centre, edging] = own
          ? longLines(r, urban)
          : [2, !urban && r[3] < 5 ? 3 : 1],
        // The line between the two directions of an ordinary street.
        axis = own && !r[4];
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
      const openColor = this.wet ? 0x343b40 : asphalt,
        roadColor = r[8] < 0 ? 0x393936 : openColor;
      // Where a driveway or a paved lane meets a street, the street is on top.
      const drop = measured(net.point(i, 0.5))
        ? 0
        : (r[3] === 8 || r[3] > 13 ? 0.03 : 0) + (surface ? 0.015 : 0);
      const above = drop
        ? [
            ...net.near(a.x + (cos * l) / 2, a.z + (sin * l) / 2, l / 2 + 12),
          ].filter((j) => j !== i && net.way(j)[3] < 8 && !net.way(j)[8])
        : [];
      const under = (x: number, z: number) => {
        let depth = 0;
        for (const j of above)
          depth = Math.max(
            depth,
            width(net.way(j)) / 2 - net.project({ x, z }, j).d,
          );
        return drop + 0.16 * Math.min(1, depth);
      };
      if (r[0] === 158895500 && i === 56752 && this.bay) {
        if (inside(a.x, a.z))
          serviceApron(b, props, net, roadColor, this.quality > 0);
        continue;
      }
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
              y - 0.018 - (above.length ? under(x, z) : drop),
              z,
              w * 0.5,
              natural && !roofed(d) ? openColor : roadColor,
              lifted
                ? roadAt
                : r[8]
                  ? undefined
                  : net.levels?.touches(x, z)
                    ? // It must not climb the wall over the mouth of a tunnel.
                      (u, v) =>
                        clamp(roadAt(u, v), y - 0.2 * w, y + 0.2 * w) -
                        (above.length ? under(u, v) : drop)
                    : drop
                      ? (u, v) => H(u, v) - under(u, v)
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
        // Where two carriageways become one, the lanes past the middle belong
        // to the other side.
        const apart = own && r[4] ? net.halves(i, mid) : undefined;
        for (let j = 0; j < n; j++) {
          const u = -w / 2 + (w * j) / n,
            v = u + w / n;
          const start = b.xyz.length;
          const color = natural && !roofed(mid) ? openColor : roadColor;
          if (above.length) {
            const p = (s: number, q: number): V => {
              const [x, y, z] = f(s, q);
              return [x, y - under(x, z), z];
            };
            b.quad(p(d, u), p(end, u), p(end, v), p(d, v), color);
          } else panel(d, end, u, v, -drop, color);
          if (surface) b.pavement.add(start, b.xyz.length, surface, cos, sin);
          else if (own && !homeSurface && b.xyz.length - start === 18)
            b.pavement.lane(b.xyz.length, w / n, d, end, u + w / 2, v + w / 2);
          if (
            j &&
            !homeSurface &&
            !(ringArm && valerianoRadius(midPoint) < valerianoOuter + 1.6) &&
            !(hoya ? coversAxis(uSurvey) : Math.abs(uSurvey) < 6) &&
            surface < 4 &&
            !inJunction(r[0], { x: a.x + cos * mid, z: a.z + sin * mid }, 43) &&
            (axis && 2 * j === n
              ? centre > 1 && (centre === 3 || d % 6 === 0)
              : d % 6 === 0) &&
            (d > 0 || (axis && centre === 3)) &&
            (end < l - 0.2 || (axis && centre === 3)) &&
            !raised?.some(
              (dev) =>
                Math.hypot(dev.x - a.x - cos * mid, dev.z - a.z - sin * mid) <
                dev.half + 2.2,
            ) &&
            !crossing &&
            !(apart !== undefined && u < 0.3 - apart / 2) &&
            (r[0] !== arenaWay || Math.abs(a.z - 11393.5 + sin * mid) > 5)
          )
            line(d, end, u - 0.068, u + 0.068, 0.032, 0xf5f2df, false);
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
              (sign < 0 || boulevard || i === 26556) &&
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
          // One line in the middle where the two halves of a street overlap.
          const [near, far] = [d, end].map((s) =>
            sign < 0 && own && r[4] ? net.halves(i, s) : undefined,
          );
          if (
            near !== undefined &&
            far !== undefined &&
            Math.min(near, far) < w - 0.34
          ) {
            const [u, v] = [near, far].map((s) =>
              Math.max(s / -2, 0.17 - w / 2),
            );
            stroke(
              [d, u - 0.07],
              [end, v - 0.07],
              [end, v + 0.07],
              [d, u + 0.07],
            );
          } else if (edging > 1 && surface < 4 && !crossing)
            line(
              d,
              end,
              // Beside the gutter of a kerb, not over it.
              q - (kerbed ? 0.38 : 0.24) * sign,
              q - (kerbed ? 0.25 : 0.11) * sign,
              0.032,
              0xeee9d9,
              true,
            );
          const frontageWalk = hoya && a.z >= 10962 && a.z < 11570;
          if (
            !field &&
            !frontageWalk &&
            urban &&
            d >= 3 &&
            end < l - 3 &&
            (i === 26556 ? d % 33 === 12 : d % 33 === 6) &&
            sign === 1 &&
            (!crossing || d < 202)
          ) {
            const post = q + (i === 26556 ? 0.48 : 1.24);
            const [x, , z] = f(d, post);
            if (net.nearest({ x, z }, 10).d > w / 2 + 0.5) {
              lampPost(d, post, w / 2);
              if (i === 26556)
                trees.push({ x, z, radius: 0.105, fixture: "lamp" });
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
                  byPark ? this.hoyaSlabs : undefined,
                );
            }
          } else if (
            urban &&
            !(upperWay(r[0]) && roundRadius(midPoint) < 43) &&
            (i === 56596 ||
              i === 20884 ||
              startJoint !== undefined ||
              d >= 3 ||
              net.devices.nodes.has(net.from(i)) ||
              (Math.abs(a.x - diaz.x) < 52 &&
                Math.abs(a.z - diaz.z) < 61 &&
                net.choices(-i).some((e) => net.diaz.has(-e)))) &&
            (i === 56595 ||
              i === 20883 ||
              i === 89702 ||
              endJoint !== undefined ||
              end < l - 3 ||
              (pirezCut > 0 && d === pirezCut) ||
              net.devices.nodes.has(net.to(i)) ||
              (Math.abs(midPoint.x - diaz.x) < 52 &&
                Math.abs(midPoint.z - diaz.z) < 61 &&
                net.choices(i).some((e) => net.diaz.has(e))))
          ) {
            if (startRamp && d === 0) {
              landingPanels(b, net, startRamp, 1, sign, end);
              continue;
            }
            if (endRamp && end >= l - approachSpan) {
              if (d < l - approachSpan)
                landingPanels(
                  b,
                  net,
                  endRamp,
                  -1,
                  sign,
                  l - d,
                  i === 26556 ? l : 0,
                );
              continue;
            }
            const outer = q + sign * (hoya ? 4.85 : 2.1);
            if (i === 26556) solarPaving(b, f, d, end, q, sign);
            else {
              panel(d, end, q, outer, 0.122, stone);
              panel(d, end, q, q + sign * 0.22, 0.144, 0xd4cfc5);
            }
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
            if (i !== 26556)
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
          if (natural && !roofed(mid)) {
            // Retaining wall up to the ground, or skirt down to it.
            const k = sign < 0 ? 0 : 2,
              near = earth(net, i, d)[k],
              far = earth(net, i, end)[k];
            const top = (h: number) =>
              h > 0.1 ? h + 0.12 : Math.min(h, 0) - 0.4;
            b.quad(
              f(d, q),
              f(end, q),
              f(end, q, top(far)),
              f(d, q, top(near)),
              0x8d887e,
            );
            panel(d, end, q - sign * 0.18, q - sign * 0.31, 0.025, 0xf7edd6);
            // Face over the mouth, where the covered part begins.
            for (const [s, beyond] of [
              [d, d - 1.5],
              [end, end + 1.5],
            ])
              if (roofed(beyond)) {
                const h = roof(clamp(s, 0, l)),
                  above = Math.max(h + 0.3, earth(net, i, beyond)[k] + 0.2);
                b.quad(
                  f(s, 0, h),
                  f(s, q, h),
                  f(s, q, above),
                  f(s, 0, above),
                  0x8d887e,
                );
              }
          } else if (r[8] < 0) {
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
          const [x, y, z] = f(mid, q + sign * 0.12);
          if (
            (deck || (r[3] === 0 && !r[8])) &&
            !joined(d, end, q, sign) &&
            !(field && this.roadside.obstructs(i, { x, z, yaw }, end - d, 0.2))
          ) {
            if (field)
              barriers.push({ x, y, z, yaw, length: end - d, width: 0.2 });
            if (field && !deck) guardRail(props, f, d, end, q, sign);
            else {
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
      }
      // Low concrete wall between two carriageways at different heights.
      if (own)
        for (const { from, to, side, gap, ends, drop } of ledges(net, i)) {
          const centre = side * (w / 2 + clamp(gap / 2, -0.05, 0.6)),
            [x, y, z] = f((from + to) / 2, centre);
          if (!inside(x, z)) continue;
          // It always stands on its own carriageway, whichever of the two is
          // nearer to the wall.
          const lane = side * (w / 2 - 0.3),
            at = (d: number, q: number, h: number): V => {
              const p = f(d, lane),
                o = f(d, q);
              return [o[0], net.roadHeight({ x: p[0], z: p[2] }, i) + h, o[2]];
            };
          const [m, n] = ends.map(
              (g) => side * (w / 2 + clamp(g / 2, -0.05, 0.6)),
            ),
            half = side * 0.11,
            foot = (k: number) => -Math.max(0, drop[k]) - 0.3,
            // It fades out where both meet.
            top = (k: number) => clamp(drop[k] - 0.05, 0.02, 0.42),
            [u, v, s, t] = [foot(0), foot(1), top(0), top(1)];
          b.quad(
            at(from, m + half, u),
            at(to, n + half, v),
            at(to, n + half, t),
            at(from, m + half, s),
            0x9a968c,
          );
          b.quad(
            at(from, m - half, -0.3),
            at(to, n - half, -0.3),
            at(to, n - half, t),
            at(from, m - half, s),
            0x9a968c,
          );
          b.quad(
            at(from, m - half, s),
            at(to, n - half, t),
            at(to, n + half, t),
            at(from, m + half, s),
            0xaaa69b,
          );
          for (const [d, k, c] of [
            [from, 0, m],
            [to, 1, n],
          ])
            b.quad(
              at(d, c - half, foot(k)),
              at(d, c + half, foot(k)),
              at(d, c + half, top(k)),
              at(d, c - half, top(k)),
              0x9a968c,
            );
          if (field && Math.min(...drop) > 0.35)
            barriers.push({ x, y, z, yaw, length: to - from, width: 0.22 });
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
            this.crossings.set(control[0], {
              ...net.node(control[0]),
              node: control[0],
              edge: signed,
            });
          const firstEdge = this.crossings.get(control[0])?.edge === signed;
          const landing = firstEdge && hoyaLanding(net, control[0]);
          if (landing) {
            landingZebra(b, net, landing, paint);
            landingBar(b, net, landing, paint);
          } else if (
            firstEdge &&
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
            const { depth, from, to, skew, bars } = zebraAt(
                control[0],
                yaw,
              ) ?? {
                depth: 3.24,
                from: -w / 2,
                to: w / 2,
                skew: 0,
                bars: [0, 0],
              },
              // The axis of the map may run some metres to one side of the
              // street of the photograph.
              shift = Math.max(0, -w / 2 - from) - Math.max(0, to - w / 2),
              lo = Math.max(from + shift, -w / 2) + 0.16,
              hi = Math.min(to + shift, w / 2) - 0.12,
              deep = depth / 2;
            for (let t = lo; t < hi - 0.3; t += 1.02) {
              const c = d + skew * (t + 0.26 - shift - (from + to) / 2);
              panel(
                c - deep,
                c + deep,
                t,
                Math.min(t + 0.52, hi),
                0.047,
                paint,
              );
            }
            // Line where a driver waits, one for each direction.
            for (const [k, back] of bars.entries()) {
              if (!back) continue;
              const s = k ? -1 : 1,
                [u, v] = r[4] ? [lo, hi] : s > 0 ? [0.1, hi] : [lo, -0.1],
                e = d - s * back;
              stroke([e - 0.2, u], [e + 0.2, u], [e + 0.2, v], [e - 0.2, v]);
            }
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
          // Keep the exit sign on the corner, outside the five metre bar.
          (signed === 224648 ? pilarPoint(...paseo(21.42, 4.65)) : undefined) ??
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
            signed === 224648 ||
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
          // The photograph may already have given the line of this crossing.
          const drawn =
            crossing && zebraAt(control[0], yaw)?.bars[signed > 0 ? 0 : 1];
          if (!site && !jc && !drawn && !farinosBars.has(control[1]))
            panel(
              signD - 0.64 * sg,
              signD - 0.31 * sg,
              r[4] ? -w / 2 : 0,
              (w / 2) * sg,
              0.042,
              0xeee9da,
            );
        } else {
          b.post(base, top, 0.034, 0.034, 0x8b9196, 6);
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
            signed === 224648 ||
            reinaPoles.has(control[1]) ||
            control[1] === penichetStop ||
            control[1] === westYield ||
            control[1] === donanteStop.node
          )
            continue;
          const line = lineAt(signed),
            right = Math.min(line?.to ?? w / 2, w / 2) - 0.08,
            left = Math.max(line?.from ?? (r[4] ? -w / 2 : 0), -w / 2) + 0.08,
            middle = (left + right) / 2,
            front = line?.before ?? 1.54,
            // Metres that an oblique line moves away from the middle of the
            // lane at each side.
            lean = (q: number) => (line?.skew ?? 0) * (q - middle),
            // Metres before the end of the street and to the driver's right.
            at = (back: number, q: number): [number, number] => [
              d - sg * back,
              sg * q,
            ];
          const across = (u: number, v: number) =>
            stroke(
              at(front + 0.2 - lean(u), u),
              at(front - 0.2 - lean(u), u),
              at(front - 0.2 - lean(v), v),
              at(front + 0.2 - lean(v), v),
            );
          // Continuous where one must stop, broken where one gives way.
          if (stop) across(left, right);
          else
            for (let q = left; q < right - 0.2; q += 1.2)
              across(q, Math.min(q + 0.8, right));
          if (line?.symbol) {
            for (const [p, q, u, v] of stop ? stopWord() : yieldTriangle())
              stroke(
                ...([p, q, u, v].map(([back, side]) =>
                  at(front + line.back + back, middle + side),
                ) as Corners),
              );
          }
        }
      }
    }
    if (field)
      for (const mesh of boards(setting, this.roadside.within(cx, cz)))
        group.add(mesh);
    if (!signs.empty) group.add(signs.mesh());
    if (front && !front.signs.empty) group.add(front.signs.mesh());
    if (barriers.length) this.barriers.set(sector, barriers);
    // Draw the coarse terrain after the streets that cover it. Terrain
    // has its own excavation masks, independent of the last road.
    b.cuts = undefined;
    const { levels } = net,
      fine = 1.25,
      // Ground of the sector and of a border around it, on a fine grid.
      border = 4,
      row = size / fine + 2 * border + 1,
      known = new Float64Array(row * row).fill(NaN),
      level = (i: number, j: number) => {
        const k = (j + border) * row + i + border;
        if (known[k] !== known[k])
          known[k] = H(originX + i * fine, originZ + j * fine);
        return known[k];
      },
      last = size / fine + border - 1,
      incline = (i: number, j: number): [number, number] => {
        const a = clamp(i, 1 - border, last),
          d = clamp(j, 1 - border, last);
        return [
          (level(a + 1, d) - level(a - 1, d)) / (2 * fine),
          (level(a, d + 1) - level(a, d - 1)) / (2 * fine),
        ];
      };
    const relief = (x: number, z: number): [number, number] => {
      const u = (x - originX) / fine,
        v = (z - originZ) / fine,
        i = Math.floor(u),
        j = Math.floor(v),
        s = u - i,
        t = v - j;
      const a = incline(i, j);
      if (s < 1e-6 && t < 1e-6) return a;
      const c = incline(i + 1, j),
        d = incline(i, j + 1),
        e = incline(i + 1, j + 1);
      const mix = (k: 0 | 1) =>
        (a[k] * (1 - s) + c[k] * s) * (1 - t) + (d[k] * (1 - s) + e[k] * s) * t;
      return [mix(0), mix(1)];
    };
    // Squares of 5 m, or of 1.25 m beside a street that leaves the ground.
    const whole = (x: number, z: number) => !levels?.touches(x + 2.5, z + 2.5);
    // Along a whole square the small ones follow its straight side, or the
    // sky shows through the joint.
    const corner = (x: number, z: number, u: number, v: number): V => {
      const p = terrain(x + u, z + v),
        onX = u % 5 === 0,
        onZ = v % 5 === 0;
      if (onX === onZ) return p;
      const along = onZ
        ? whole(x, v ? z + 5 : z - 5) && ([x, z + v, x + 5, z + v] as const)
        : whole(u ? x + 5 : x - 5, z) && ([x + u, z, x + u, z + 5] as const);
      if (!along) return p;
      const [a, c, d, e] = along,
        t = (onZ ? u : v) / 5;
      p[1] = terrain(a, c)[1] * (1 - t) + terrain(d, e)[1] * t;
      return p;
    };
    // The terrain hangs half a metre below its height, and the sea with it.
    const tide = -0.3;
    const patch = (a: V, u: V, v: V, w: V, side: number, [x, , z]: V = a) => {
      // Below sea level only where the ground is, not in an underpass.
      const corners = [a, u, v, w],
        depth = corners.map((p) =>
          p[1] > tide || !levels?.touches(p[0], p[2])
            ? p[1] - tide
            : H(p[0], p[2]) - levels.at(p[0], p[2]) - 0.48 - tide,
        ),
        wet = depth.filter((d) => d <= 0).length;
      const color = wet === 4 ? seaColour : a[1] > 450 ? 0x747842 : 0x9a8b65;
      if (wet && wet < 4 && !earthCuts.length) {
        // The shore follows the water, not the squares of the terrain.
        for (const side of [1, -1]) {
          const poly: V[] = [];
          for (let k = 0; k < 4; k++) {
            const n = (k + 1) % 4,
              [d, e] = [side * depth[k], side * depth[n]];
            if (d >= 0) poly.push(corners[k]);
            if (d < 0 === e < 0) continue;
            const t = d / (d - e);
            poly.push(
              corners[k].map((c, i) => c + (corners[n][i] - c) * t) as V,
            );
          }
          for (let k = 2; k < poly.length; k++)
            b.tri(
              poly[0],
              poly[k - 1],
              poly[k],
              side > 0 ? 0x9a8b65 : seaColour,
            );
        }
        return;
      }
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
      if (!pieces) {
        // Split each square along the slope, or a cutting shows teeth.
        if (sideways && Math.abs(a[1] - v[1]) > Math.abs(u[1] - w[1]))
          b.quad(u, v, w, a, color);
        else b.quad(a, u, v, w, color);
      } else
        for (const poly of pieces)
          for (let k = 2; k < poly.length; k++)
            b.tri(poly[0], poly[k - 1], poly[k], color);
    };
    // The sides of trenches and embankments need a finer grid.
    await rest();
    slopes(b, net, originX, originZ, size, H, 0x9a8b65, earthCuts, relief);
    b.relief = relief;
    for (let x = originX; x < originX + size; x += 5) {
      await rest();
      for (let z = originZ; z < originZ + size; z += 5)
        if (whole(x, z))
          patch(
            terrain(x, z),
            terrain(x + 5, z),
            terrain(x + 5, z + 5),
            terrain(x, z + 5),
            5,
          );
        else
          for (let u = 0; u < 5; u += fine)
            for (let v = 0; v < 5; v += fine)
              patch(
                corner(x, z, u, v),
                corner(x, z, u + fine, v),
                corner(x, z, u + fine, v + fine),
                corner(x, z, u, v + fine),
                fine,
              );
    }
    b.relief = undefined;
    await rest();
    buildPalms(group, props, palms, Math.min(1, this.quality), this.sway);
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
        this.districtHour,
      );
      if (routes.length) this.routes.set(sector, routes);
    }
    if (field) this.fields.set(sector, field);
    if (props.lamps.length) this.lamps.set(sector, props.lamps);
    if (props.xyz.length) {
      props.architecture = true;
      const mesh = props.mesh(undefined, undefined, false, !!this.skyline);
      mesh.castShadow = true;
      if (!travelling) packPanels(mesh.geometry);
      divideStreet(mesh);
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
    // Build bounds only during the loading screen. Do not scan large
    // vertex arrays on the driving thread as new sectors arrive.
    if (!travelling && this.quality > 0)
      group.traverse((o) => {
        if (o instanceof T.Mesh) sectorSpan(o);
      });
    return group;
  }
  animate(t: number, p: Point) {
    this.lamps.update(p.x, p.z, this.height);
    if (this.ponds) this.ponds.time.value = t;
    sea.gcSeaTime.value = t;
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
    for (const at of this.crossings.values())
      if (distance(at, p) > 680) this.crossings.delete(at.node);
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
    this.shoeShade.begin();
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
          !("walking" in pos) || pos.walking
            ? (("pace" in pos ? pos.pace : undefined) ?? 1)
            : 0,
          ("distanceWalked" in pos ? pos.distanceWalked : undefined) ??
            t * 1.31,
          "child" in pos && pos.child ? childSize : 1,
        );
        continue;
      }
      // People by the kerb look at the car that comes, unless they are busy.
      if ("action" in pos && pos.action === "look" && d < 17) {
        const turn = angle(Math.atan2(p.z - pos.z, p.x - pos.x) - pos.yaw);
        if (Math.abs(turn) < 1.9)
          pos.gaze = -clamp(turn, -1.05, 1.05) * clamp((17 - d) / 5, 0, 1);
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
          ? crossingGround(pos, this.height, originY, this.net)
          : undefined,
        this.shoeShade,
        clamp((30 - d) / 10, 0, 1),
      );
    }
    this.crowd.end();
    this.shoeShade.end();
    this.people.forEach((g, i) => {
      if (i >= detailed) g.standby();
    });
  }
  private readonly crowd = new Crowd();
  readonly shoeShade = new SoleShade();
  // Heights of the routes, asked for once as people walk along them.
  private readonly levels = new WeakMap<Stroll, Float32Array>();
  private readonly hoyaSlabs = new HoyaSlabs();
  private pavementLevel(pos: Stroller) {
    const { path, from, to, blend } = pos;
    if (this.routes.get("hoya")?.includes(path)) {
      const slab = this.hoyaSlabs.level(pos);
      if (slab !== undefined) return slab - (pos.elevation ?? 0);
    }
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
  districtHour?: number;
  landingDelay?: LandingDelay;
  landingSteps?: LandingSteps;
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
      if (
        !(o instanceof T.Mesh) ||
        o instanceof T.InstancedMesh ||
        (o.parent instanceof StreetDetail && o.parent.compact === o)
      )
        return;
      if (o.position.x || o.position.z || o.parent?.position.x) return;
      // These bounds already enclose all vertices in the draw, even
      // when divideStreet shares its position attribute across cells.
      // Compare in map coordinates, before the floating origin shift.
      const bounds = (o.geometry as T.BufferGeometry).boundingBox;
      if (
        bounds &&
        (bounds.min.x > maxX ||
          bounds.max.x < minX ||
          bounds.min.z > maxZ ||
          bounds.max.z < minZ)
      )
        return;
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
    const radius = reach + 20;
    for (const at of this.crossings.values()) {
      if (
        Math.abs(at.x - p.x) > radius ||
        Math.abs(at.z - p.z) > radius ||
        distance(at, p) > radius
      )
        continue;
      const { node: n, edge: i } = at;
      const control = this.net.controls.get(n);
      if (
        (this.junctionWalker && alferezZebras.has(control?.[1] ?? 0)) ||
        control?.[1] === 352930539
      )
        continue;
      const clock =
        landingClock(n, t, this.landingDelay, this.landingSteps) +
        (controlled(control) ? this.signalOffset : 0);
      const pair = landingPair(
        this.net,
        i,
        clock,
        this.districtHour,
        this.crowdLevel,
      );
      if (pair) {
        for (const member of pair)
          if (distance(member, p) <= reach)
            active.push(landingStance(member, this.landingSteps));
        continue;
      }
      const pos = resident(this.net, i, clock, (at, dir) =>
        this.freeWalk(n, at, dir),
      );
      if (!pos || distance(pos, p) > reach) continue;
      const field = this.fieldAt(pos);
      if (field) {
        const s = field.sample(pos.x, pos.z);
        pos.elevation = s.d > 0 ? pavementHeight(s.d, s.u) : 0;
      } else if (control?.[1] === upperRoad.node) {
        const over =
          Math.abs((pos.progress - 0.5) * 12.8) -
          upperLip(upperZebra, (pos.progress - 0.5) * 12.8);
        pos.elevation = over > 0 ? pavingLevel(upperZebra, over) : 0;
      } else
        pos.elevation ??=
          hoyaLanding(this.net, n)?.level(pos) ?? this.net.liftAt(pos, i);
      active.push(landingStance(pos, this.landingSteps));
    }
    if (
      this.districtHour !== undefined &&
      this.crowdLevel &&
      this.gallery.length &&
      Math.abs(p.x - 45225) < reach + 120 &&
      Math.abs(p.z - 12025) < reach + 200
    ) {
      for (const row of this.gallery) {
        if (
          Math.abs(row.x - p.x) > reach + row.length ||
          Math.abs(row.z - p.z) > reach + row.length
        )
          continue;
        const count = visitors(row, this.districtHour, this.crowdLevel);
        for (let j = 0; j < count; j++) {
          const person = shopper(row, t, count === 2, j === 1);
          if (distance(person, p) < reach) active.push(person);
        }
      }
    }
    if (this.crowdLevel)
      for (const list of this.routes.values())
        for (const route of list) {
          if (!routeNear(route, p, reach)) continue;
          const people = Math.ceil((route.people * this.crowdLevel) / 3);
          for (let k = 0; k < people; k++) {
            const pos = strollerAt(route, k, t);
            if (distance(pos, p) >= reach) continue;
            active.push(pos);
            const friend = companionOf(route, k, t, pos);
            if (friend) active.push(friend);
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
    this.ponds?.reflection?.dispose();
    this.reflection?.dispose();
    this.ortho.dispose();
    this.photo.dispose();
    dispose(this.root);
  }
}
