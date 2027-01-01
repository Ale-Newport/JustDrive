import { prepareLightBlocks } from "./light-blocks.ts";
import { installSpotlightFilter } from "./spotlight.ts";
import {
  prepareVehicleUniforms,
  trafficFinishes,
  vehicleLight,
} from "./vehicle-light.ts";
import { streetPower } from "./street-lighting.ts";
import { RowModels, loadDetail } from "./row-models.ts";
import { ParkedFleet } from "./fleet.ts";
import {
  DistantCars,
  prepareOutlines,
  StreetRows,
  TrafficCars,
  trafficCapacity,
} from "./traffic-cars.ts";
import { DriverReach, HeadMotion } from "../../core/head-motion.ts";
import { seatedDriver } from "./driver.ts";
import type { FreeCamera } from "./free-camera.ts";
import { wheelDegrees } from "../../core/steering.ts";
import { Pedestrian } from "./pedestrian.ts";
import { seatWheels } from "./tyre.ts";
import { axleOffsets, ContactShade } from "./contact-shade.ts";
import { Gearbox } from "./gearbox.ts";
import { NightStreet, tailBeam } from "./night.ts";
import {
  solarAt,
  solarTimestamp,
  sunlight,
  timeLabel,
} from "../../core/daylight.ts";
import { Headlights } from "./headlights.ts";
import { signLight } from "./road-furniture.ts";
import { blindSpot, sight, type Glass } from "../../core/mirrors.ts";
import { dashboard } from "./dashboard.ts";
import {
  glassMaterial,
  likeScreen,
  mirrorCamera,
  inspectGlass,
  consoleScreen,
  type GlanceTarget,
  MirrorRefresh,
  ScreenMirrors,
} from "./mirror.ts";
import {
  cluster,
  lamps,
  door,
  pillars,
  steering,
  leather,
  upholstery,
} from "./cockpit.ts";
import { InstrumentClock } from "./instrument-clock.ts";
import { ReverseScreen } from "./reverse.ts";
import { scanBumper, type Scan } from "../../core/proximity.ts";
import { Guagua } from "./bus.ts";
import { Lighting } from "./lighting.ts";
import { FrameRoot } from "./frame-root.ts";
import {
  prepareStreetViews,
  programsReady,
  requestPrograms,
} from "./programs.ts";
import { StreetReflections } from "./reflections.ts";
import { Skyline } from "./skyline.ts";
import { trafficModel, bodyCenter } from "../../core/contact.ts";
import { viewHorizon } from "../../core/horizon.ts";
import { Horizon, Ranges } from "./horizon.ts";
import { sea } from "./sea.ts";
import { Vegetation } from "./vegetation.ts";
import type { Ghost } from "../../core/fleet.ts";
import type { Participant } from "../../core/traffic.ts";
import { prevailing, windAt } from "../../core/wind.ts";
import { Spray } from "./spray.ts";
import { filmSetting } from "../../core/water.ts";
import { Wipers } from "../../core/wipers.ts";
import { doorCover } from "./door-glass.ts";
import { RainCover, glassCover } from "../../core/rainfall.ts";
import { applyCover, rainfall, windscreen, blades } from "./weather.ts";
import { atmosphere } from "./sky.ts";
import * as T from "three";
import { carGlass } from "./glass-faces.ts";
import {
  trafficWheels,
  animateCar,
  box,
  dispose,
  studio,
  vehicleMesh,
} from "./car.ts";
import { World } from "./world.ts";
import { parkedVisibility } from "../../core/parked-neighborhood.ts";
import {
  type Vehicle,
  type Input,
  cars,
  cabinPose,
  drivingSpec,
} from "../../core/vehicle.ts";
import {
  Network,
  type Pose,
  type RoadPlane,
  clamp,
  angle,
  distance,
} from "../../core/network.ts";
import { type Settings, $ } from "./state.ts";
export const cameras = [
  "Exterior",
  "Conductor",
  "Capó",
  "Parachoques",
  "Acompañante",
  "Rueda",
  "Trasera",
  "Panorámica",
  "Instructor",
];
// Outer mirrors over the picture, by the setting of the driver.
const onScreen: Glass[][] = [[], [1], [-1, 1]];
export class View {
  renderer: T.WebGLRenderer;
  scene = new T.Scene();
  world: World;
  cam: T.PerspectiveCamera;
  rear = mirrorCamera(0);
  root = new FrameRoot();
  model: T.Group;
  actors: T.Group[] = [];
  buses = new Map<number, Guagua>();
  s: Settings;
  light = new T.DirectionalLight();
  private sunRight = new T.Vector3();
  private sunUp = new T.Vector3();
  private alignSun(x: number, y: number, z: number, dx: number, dz: number) {
    const shadow = this.light.shadow,
      camera = shadow.camera;
    const half = this.s.quality === 2 ? 52 : 39,
      step = (2 * half) / shadow.mapSize.x;
    // The renderer moves the world under a camera near zero. Quantize the
    // shadow centre in absolute light space so leaf shadows stay attached.
    const centre = (axis: T.Vector3) => {
      const position = x * axis.x + y * axis.y + z * axis.z;
      const ahead = (axis.x * dx + axis.z * dz) * half * 0.34;
      return Math.round((position + ahead) / step) * step - position;
    };
    const u = centre(this.sunRight),
      v = centre(this.sunUp);
    camera.left = u - half;
    camera.right = u + half;
    camera.bottom = v - half;
    camera.top = v + half;
    camera.updateProjectionMatrix();
  }
  parkingCamera = false;
  reverse: ReverseScreen;
  scan?: Scan;
  horizon?: Horizon;
  readonly vegetation: Vegetation;
  private ranges?: Ranges;
  private observer = { x: Infinity, z: Infinity, eye: 0 };
  ridge = { angle: 0, distance: 0, visible: 1 };
  lighting?: Lighting;
  reflections?: StreetReflections;
  sky: T.Mesh<T.SphereGeometry, T.ShaderMaterial>;
  private readonly departure: number;
  private hemisphere = new T.HemisphereLight(0xd3e6ff, 0xa08c76);
  solar: ReturnType<typeof sunlight>;
  readonly headlights: Headlights;
  private street?: NightStreet;
  get night() {
    return this.solar.altitude < 5 ? this.street : undefined;
  }
  private glare = 0;
  private reverseLamp = new T.SpotLight(0xf4f7ff, 0, 8, 1.02, 0.54, 1.62);
  private head = new HeadMotion();
  readonly reach = new DriverReach();
  private reachShift = new T.Vector3();
  cabin = new T.Group();
  wheel = new T.Group();
  mirror = new T.WebGLRenderTarget(684, 180);
  sideMirrors = [
    new T.WebGLRenderTarget(336, 204),
    new T.WebGLRenderTarget(336, 204),
  ];
  sideCamera = mirrorCamera(1);
  lastMirror = -1;
  limitReflections = false;
  private mirrorRefresh: MirrorRefresh;
  focus?: GlanceTarget;
  private focusStrength = 1;
  get viewedMirror() {
    return this.focusStrength > 0.87 && this.focus !== "navigation"
      ? this.focus
      : undefined;
  }
  glance(side: GlanceTarget | undefined, dt: number) {
    if (this.mode !== 1) {
      this.focus = undefined;
      this.focusStrength = 0;
      return;
    }
    if (this.focus === undefined) {
      this.focusStrength = 0;
      this.focus = side;
    }
    const direction = side === undefined || this.focus !== side ? -1 : 1;
    this.focusStrength = clamp(this.focusStrength + direction * dt * 5, 0, 1);
    if (!this.focusStrength) this.focus = side;
  }
  driverSeat: T.Object3D;
  occupant: ReturnType<typeof seatedDriver>;
  readonly guides = new Map<Glass, { value: number }>();
  // Lamps of the blind spots, in the glass of each outer mirror.
  readonly alerts = new Map<Glass, { value: number }>();
  private onScreen: ScreenMirrors;
  readonly mirrorFilms = new Map<Glass, T.Uniform<T.Vector4>>();
  // What the teacher or the examiner covers, in heights of the screen.
  covered?: { left: number; right: number; bottom: number };
  private dashboard: ReturnType<typeof dashboard>;
  // Pixels of the instruments for each unit of their drawing.
  private sharp = 1;
  rain?: ReturnType<typeof rainfall>;
  glass?: ReturnType<typeof windscreen>;
  lastCell = "";
  edge = 0;
  free?: FreeCamera;
  mode = 0;
  look = 0;
  tilt = 0;
  private instrumentsDue = new InstrumentClock();
  time = 0;
  panel = new T.CanvasTexture(document.createElement("canvas"));
  dash = new T.CanvasTexture(document.createElement("canvas"));
  private spray?: Spray;
  private blades: T.Group[];
  readonly sweep = new Wipers();
  readonly rainCover = new RainCover();
  flash = false;
  indicator = 0;
  braking = false;
  wiping = false;
  high = false;
  belt = true;
  fogLights = false;
  pedals?: Input;
  gearbox: Gearbox;
  parked = new Map<number, T.Group>();
  private parkingRevision = -1;
  private readonly fleet = new ParkedFleet();
  private rows?: RowModels;
  private closed = false;
  private clock = 0;
  shade: ContactShade;
  private actorShades: ContactShade[] = [];
  // Detailed cars in use, with the time when each one was last drawn.
  private shown = new Map<number, number>();
  private readonly finishes = trafficFinishes();
  private traffic: TrafficCars;
  // Fleet cars that only need an outline. The rest of `actors` stay detailed.
  distant: Ghost[] = [];
  private far = new DistantCars();
  private streetRows = new StreetRows();

  lightSwitch = false;
  constructor(net: Network, s: Settings, start?: Pose) {
    this.s = s;
    installSpotlightFilter();
    const gl = (this.renderer = new T.WebGLRenderer({
      antialias: s.quality > 0,
      powerPreference: "high-performance",
    }));
    $("sim").prepend(gl.domElement);
    gl.domElement.id = "view";
    gl.setPixelRatio(
      Math.min(window.devicePixelRatio, [0.75, 1, 1.55][s.quality]),
    );
    this.solar = sunlight(s.solarDate, s.hour, s.minute, start);
    this.departure = this.solar.timestamp;
    const fogRange = [40, 75, 120, 180].includes(s.fogRange) ? s.fogRange : 75;
    if (Lighting.supported(gl, s.quality))
      this.lighting = new Lighting(
        s.quality,
        !!s.solarRate || this.solar.altitude < 5,
        s.weather === 3 ? fogRange : 0,
      );
    gl.shadowMap.enabled = s.quality > 0;
    gl.shadowMap.type = T.PCFShadowMap;
    const max = s.quality === 2 ? 390 : 200;
    this.cam = new T.PerspectiveCamera(
      s.fov,
      1,
      0.04,
      s.quality > 0 ? 7500 : max * 1.6,
    );
    this.scene.add(this.cam, this.root);
    this.sideCamera.userData.streetOverview = 46;
    this.rear.userData.streetOverview = 46;
    for (const camera of [this.cam, this.sideCamera, this.rear])
      camera.layers.enable(1);
    this.world = new World(net, s.quality, s.weather === 2);
    this.root.add(this.world.root);
    this.traffic = new TrafficCars(s.quality > 0, (car) => {
      this.reflections?.apply(car);
      vehicleLight(car);
    });
    this.root.add(this.far.root, this.streetRows.root, this.finishes);
    // Always retain the full cars while fetching the optional indices.
    void loadDetail().then((detail) => {
      if (!detail || this.closed) return;
      this.rows = new RowModels(detail);
      for (const [i, car] of this.parked)
        this.rows.attach(car, this.world.parked[i].index);
    });
    this.scene.environment = studio();
    this.headlights = new Headlights(this.scene, s.quality);
    const top = new T.Color(),
      bottom = new T.Color(),
      dayLight = 1;
    this.scene.fog = new T.Fog(
      bottom,
      s.weather === 3 ? 4 : max * 0.29,
      s.weather === 3 ? fogRange : s.weather === 4 ? max * 0.69 : max * 0.89,
    );
    if (s.quality > 0 && s.weather !== 3) this.ranges = new Ranges(net);
    this.sky = new T.Mesh(
      new T.SphereGeometry(max * 1.35, 24, 16),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: top },
          bottom: { value: bottom },
          solar: { value: new T.Vector3() },
          visibleSun: { value: 1 },
          ridges: { value: this.ranges?.map ?? null },
          contrast: {
            value: this.ranges ? [1, 0.82, 0.22, 0, 0.33][s.weather] : 0,
          },
          dayLight: { value: dayLight },
          clockTime: { value: 0 },
          advection: {
            value: new T.Vector2(prevailing(s.wind).x, prevailing(s.wind).z),
          },
          cover: { value: [0.19, 0.47, 0.59, 0.65, 0.36][s.weather] },
        },
        // At the far end of the depth range, behind everything.
        vertexShader:
          "varying vec3 point;void main(){point=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}",
        fragmentShader: atmosphere,
      }),
    );
    // Last of the solid objects. Its clouds are expensive and most of it is
    // hidden behind the streets, the car and the cabin.
    this.sky.renderOrder = 10;
    this.scene.add(this.sky);
    if (s.quality > 0 && s.weather !== 3) {
      this.horizon = new Horizon(
        net,
        bottom,
        this.light.position,
        dayLight,
        s.weather === 4 || s.weather === 2,
        this.world.ortho,
        this.world.photo,
        s.quality,
      );
      this.world.skyline = new Skyline(
        net,
        this.world.root,
        s.quality,
        bottom,
        this.light.position,
        dayLight,
        s.weather === 4 || s.weather === 2,
      );
      this.root.add(this.horizon.mesh);
    }
    this.vegetation = new Vegetation(
      net,
      s.quality,
      // Without a horizon the ordinary fog hides everything.
      s.quality > 0 && s.weather !== 3
        ? s.weather === 4 || s.weather === 2
          ? 1250
          : 5150
        : undefined,
      s.weather === 3 ? fogRange : Infinity,
      (k) =>
        net.meta.files["tiles/" + k + ".gz"] ? this.world.tile(k) : undefined,
      (x, z) => this.world.pavements(x, z),
      (x, z) => this.world.groundOffset(x, z),
    );
    this.vegetation.streets = (this.scene.fog as T.Fog).far;
    this.root.add(this.vegetation.root);
    const sun = this.light;
    sun.shadow.mapSize.setScalar(s.quality === 2 ? 3072 : 2048);
    sun.shadow.camera.near = 0.1;
    sun.shadow.camera.far = 140;
    sun.shadow.radius = 1.35;
    sun.shadow.normalBias = 0.034;
    sun.shadow.bias = -0.00036;
    this.scene.add(
      sun,
      sun.target,
      this.hemisphere,
      this.reverseLamp,
      this.reverseLamp.target,
    );
    this.model = vehicleMesh(s.car);
    carGlass(this.model);
    if (s.quality > 0) {
      this.reflections = new StreetReflections(s.quality, s.weather === 2);
      this.world.shopReflection = this.reflections;
      this.reflections.apply(this.model);
    }
    this.root.add(this.model);
    const dark = leather(0x151d27, s.quality),
      trim = new T.MeshStandardMaterial({
        color: 0x78838d,
        metalness: 0.76,
        roughness: 0.29,
      });
    const inlay = new T.MeshStandardMaterial({
        color: 0x080e13,
        roughness: 0.32,
      }),
      chrome = new T.MeshStandardMaterial({
        color: 0xbbc5c6,
        metalness: 0.8,
        roughness: 0.25,
      }),
      stitch = new T.MeshStandardMaterial({
        color: cars[s.car].color,
        roughness: 0.7,
      });
    // Woven lining of the roof and of the pillars.
    const cloth = leather(0x8b8d8c, s.quality);
    cloth.roughness = 0.95;
    const spec = cars[s.car];
    for (const sign of [-1, 1]) {
      box(
        this.cabin,
        inlay,
        0.31 + sign * 0.829,
        -0.394,
        -0.27,
        0.138,
        0.51,
        0.76,
        0.062,
      );
      box(
        this.cabin,
        trim,
        0.31 + sign * 0.758,
        -0.21,
        -0.276,
        0.022,
        0.016,
        0.734,
      );
      box(
        this.cabin,
        dark,
        0.31 + sign * 0.742,
        -0.27,
        -0.192,
        0.076,
        0.064,
        0.39,
        0.025,
      );
    }
    box(this.cabin, inlay, 0.374, -0.45, -0.293, 0.291, 0.183, 0.38, 0.033);
    box(this.cabin, chrome, 0.374, -0.354, -0.283, 0.122, 0.009, 0.151, 0.006);
    box(this.cabin, dark, 0.374, -0.348, -0.283, 0.108, 0.019, 0.139, 0.005);
    upholstery(this.cabin, dark, trim, inlay, cloth);
    this.driverSeat = this.cabin.getObjectByName("driver-seat")!;
    this.gearbox = new Gearbox(
      this.cabin,
      spec.auto,
      dark,
      trim,
      inlay,
      chrome,
    );
    box(this.cabin, cloth, 0.312, 0.377, -0.292, 1.87, 0.084, 0.733, 0.035);
    // Sun visors against the roof.
    for (const x of [0, 0.62])
      box(this.cabin, cloth, x, 0.327, -0.52, 0.36, 0.014, 0.15, 0.006);
    // Ball joint of the inner mirror and the housing of the front camera.
    box(this.cabin, dark, 0.252, 0.318, -0.63, 0.1, 0.05, 0.13, 0.018);
    box(
      this.cabin,
      dark,
      0.252,
      0.245,
      -0.571,
      0.013,
      0.12,
      0.013,
      0.005,
    ).rotation.x = -0.35;
    this.dashboard = dashboard(
      this.cabin,
      { dark, trim, inlay, chrome, accent: stitch },
      s.quality,
    );
    pillars(this.cabin, cloth);
    const steeringRadius = steering(
      this.wheel,
      this.cabin,
      s.car,
      s.quality,
      dark,
      inlay,
      trim,
      chrome,
      stitch,
    );
    this.occupant = seatedDriver(this.cabin, this.wheel, steeringRadius);
    if (!this.lighting)
      for (const target of [this.mirror, ...this.sideMirrors])
        likeScreen(target);
    const mirror = new T.Mesh(
      new T.PlaneGeometry(0.239, 0.062),
      glassMaterial(this.mirror.texture, false),
    );
    mirror.name = "mirror-0";
    mirror.position.set(0.252, 0.167, -0.53);
    mirror.scale.x = -1;
    this.guides.set(0, mirror.material.userData.focus);
    this.cabin.add(mirror);
    box(this.cabin, dark, 0.252, 0.167, -0.5425, 0.249, 0.072, 0.022, 0.01);
    this.cam.add(this.cabin);
    const display = (
      tex: T.CanvasTexture,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
    ) => {
      tex.image.width = 512 * this.sharp;
      tex.image.height = 192 * this.sharp;
      tex.anisotropy = 4;
      tex.colorSpace = T.SRGBColorSpace;
      const screen = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map: tex }),
      );
      screen.position.set(x, y, z);
      this.cabin.add(screen);
      return screen;
    };
    this.sharp = s.quality ? 2 : 1;
    display(this.panel, 0, -0.151, -0.441, 0.289, 0.109);
    const displayMap = display(
      this.dash,
      consoleScreen.x,
      consoleScreen.y,
      consoleScreen.z,
      consoleScreen.width,
      consoleScreen.height,
    );
    this.reverse = new ReverseScreen(
      this.cabin,
      displayMap,
      s.quality,
      !this.lighting,
    );
    this.dash.image.height = 300 * this.sharp;
    this.blades = blades(this.cabin, dark, trim);
    const paint = new T.MeshStandardMaterial({
      color: cars[s.car].color,
      roughness: 0.32,
      metalness: 0.2,
    });
    for (const sign of [-1, 1] as const) {
      const target = this.sideMirrors[sign > 0 ? 1 : 0];
      if (s.quality) target.setSize(560, 340);
      const { focus, alert, rainFilm } = door(
        this.cabin,
        sign,
        target.texture,
        dark,
        trim,
        inlay,
        cloth,
        paint,
      );
      this.guides.set(sign, focus);
      this.alerts.set(sign, alert);
      this.mirrorFilms.set(sign, rainFilm);
    }
    this.onScreen = new ScreenMirrors(
      this.sideMirrors.map((m) => m.texture),
      this.alerts,
      this.mirrorFilms,
    );
    this.mirrorRefresh = new MirrorRefresh(this.cabin);
    this.shade = new ContactShade(cars[s.car], true);
    this.model.add(this.shade);

    if (s.weather === 2) {
      this.glass = windscreen(!this.lighting);
      this.cabin.add(this.glass);
      this.lighting?.bindGlass(this.glass);
      this.rain = rainfall();
      this.scene.add(this.rain);
      if (s.quality > 0) {
        this.spray = new Spray();
        this.root.add(this.spray.mesh);
        this.world.reflection!.film.value = filmSetting(s.water);
      }
    }
    this.applySun();
    this.resize();
  }

  private applySun() {
    const { s, solar, light: sun } = this,
      { y, altitude } = solar;
    const night = altitude < 5;
    // Keep shader light and shadow counts fixed through the entire
    // cycle. Changing either forces a synchronous rebuild of every material.
    if (!this.street && (night || s.solarRate)) {
      this.street = new NightStreet(
        this.scene,
        s.quality,
        altitude,
        this.headlights.pattern("dipped"),
      );
    }
    this.street?.setAltitude(altitude);
    this.world.lamps.power.value = streetPower(altitude);
    this.lighting?.setBloom(night);
    this.glare =
      this.ridge.visible *
      [1, 0.18, 0.04, 0, 0.37][s.weather] *
      T.MathUtils.smoothstep(y, -0.003, 0.028) *
      (1 - T.MathUtils.smoothstep(y, 0.09, 0.43));
    const dayLight = clamp(y * 3 + 0.18, 0.015, 1),
      evening = clamp(1 - Math.abs(y) * 4, 0, 1);
    const u = this.sky.material.uniforms;
    u.visibleSun.value = this.ridge.visible;
    u.dayLight.value = dayLight;
    u.top.value
      .setHex([0x318ad2, 0x7291ae, 0x606f86, 0xaab3b8, 0xbca775][s.weather])
      .multiplyScalar(dayLight);
    u.bottom.value
      .setHex(s.weather === 4 ? 0xf9dcad : 0xd9ecf5)
      .lerp(new T.Color(0xff9053), evening * 0.68)
      .multiplyScalar(dayLight);
    this.scene.fog!.color.copy(u.bottom.value);
    sea.gcSeaLow.value.copy(u.bottom.value);
    sea.gcSeaHigh.value.copy(u.top.value);
    sea.gcSeaDay.value = dayLight;
    this.scene.environmentIntensity = 0.019 + 0.301 * dayLight;
    // Under a clear sky the sun gives several times the light of the sky, and
    // what it does not reach is lit by a blue sky and a warm ground.
    this.hemisphere.intensity =
      0.147 + dayLight * (s.weather === 0 ? 0.853 : 1.303);
    this.lighting?.setContrast(dayLight * (s.weather === 0 ? 1 : 0.55));
    if (this.horizon) this.horizon.mesh.material.uniforms.day.value = dayLight;
    if (this.glass)
      this.glass.material.uniforms.light.value = 0.15 + dayLight * 0.85;
    if (this.rain)
      this.rain.material.uniforms.light.value = 0.17 + dayLight * 0.83;
    // The projected disc follows the horizon even when limiting very
    // shallow shadow slopes to preserve resolution close to the car.
    u.solar.value.set(solar.x * 55, y * 55, solar.z * 55);
    sun.position.copy(u.solar.value).setY(Math.max(8, y * 55));
    sun.color.setHex(0xffeed8).lerp(new T.Color(0xff9d57), evening * 0.86);
    sun.intensity =
      this.ridge.visible *
      dayLight *
      clamp((y + 0.026) * 12, 0, 1) *
      (s.weather === 0 ? 3.75 : s.weather === 4 ? 2.5 : 0.72);
    sea.gcSeaSun.value.copy(sun.position).normalize();
    sea.gcSeaGlitter.value
      .copy(sun.color)
      .multiplyScalar(sun.intensity * (s.weather === 0 ? 1.4 : 0.3));
    this.world.skyline?.setDaylight(
      dayLight,
      sun,
      this.hemisphere,
      this.scene.environmentIntensity,
    );
    sun.castShadow = !!s.solarRate || altitude > -0.27;
    this.sunRight.crossVectors(sun.up, sun.position).normalize();
    this.sunUp.crossVectors(sun.position, this.sunRight).normalize();
  }
  instruments(car: Vehicle) {
    const c = this.panel.image.getContext("2d")!;
    c.setTransform(this.sharp, 0, 0, this.sharp, 0, 0);
    cluster(c, car);
    lamps(c, {
      dipped: this.lightSwitch && !this.high,
      high: this.high,
      fog: this.fogLights,
      brake: !!this.pedals?.hand,
      belt: !this.belt,
      battery: !car.on,
      abs: car.abs,
      esc: car.esc || car.tc,
      left: this.flash && (this.indicator === -1 || this.indicator === 2),
      right: this.flash && (this.indicator === 1 || this.indicator === 2),
    });
    this.panel.needsUpdate = true;
  }
  private navigation(car: Vehicle) {
    const d = this.dash.image.getContext("2d")!;
    d.setTransform(this.sharp, 0, 0, this.sharp, 0, 0);
    d.fillStyle = "#0a111a";
    d.fillRect(0, 0, 512, 300);
    d.save();
    d.beginPath();
    d.rect(0, 0, 223, 246);
    d.clip();
    d.drawImage($<HTMLCanvasElement>("mini"), -34, -16, 293, 293);
    d.restore();
    d.fillStyle = this.high ? "#69bfff" : "#ffcb49";
    d.font = "bold 25px sans-serif";
    d.fillText(
      this.high
        ? "LARGAS"
        : this.fogLights
          ? "ANTINIEBLA"
          : this.lightSwitch
            ? "CRUCE"
            : "NAVEGACIÓN",
      242,
      42,
      248,
    );
    d.font = "bold 23px sans-serif";
    d.fillStyle = "white";
    const title = $("streetNow").textContent || "Gran Canaria";
    const words = title.split(" ");
    d.fillText(words.slice(0, 2).join(" "), 242, 95, 246);
    d.fillText(words.slice(2).join(" "), 242, 125, 246);
    d.font = "21px sans-serif";
    d.fillStyle = "#bed1dc";
    // Two lines keep the letters at their width.
    const advice = ($("nav").textContent || "Conducción libre").split(" ");
    let line = "",
      y = 162;
    for (const word of advice) {
      if (line && d.measureText(line + " " + word).width > 250 && y < 180) {
        d.fillText(line, 242, y);
        line = "";
        y += 25;
      }
      line += (line && " ") + word;
    }
    d.fillText(line, 242, y, 252);
    d.fillStyle = "#72909e";
    d.fillText((car.dist / 1000).toFixed(2) + " km", 242, 224);
    d.fillStyle = "#192632";
    d.fillRect(0, 246, 512, 54);
    d.fillStyle = "#d8e6e9";
    // The stalk covers the lower left of the display in the driver's view.
    // Keep the full time and the model name clear of its silhouette.
    d.fillText(timeLabel(this.solar), 96, 281, 68);
    d.fillText(cars[car.index].name, 183, 281, 199);
    d.fillText(Math.round(car.temp ?? 20) + " °C", 402, 281);
    this.dash.needsUpdate = true;
  }
  resize() {
    const w = this.renderer.domElement.clientWidth || innerWidth,
      h = this.renderer.domElement.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }
  // The mirrors, HDR buffer and default framebuffer do not necessarily use
  // the same shader variants. Exercise their real render paths at t=0 before
  // accepting input. Compiling scene materials alone misses the mirror pass.
  private stage?: (name: string) => void;
  private linking = false;
  async prepareCameras(
    car: Vehicle,
    actors: Participant[],
    lights: boolean,
    progress: (name: string, fraction: number) => void,
    forecast?: (slot: number, seconds: number) => Pose,
  ) {
    const stages: [string, number, boolean?][] = [
      ["Iluminación de la calle", 0],
      ["Vista trasera", 6],
      ["Cabina y retrovisores", 1],
    ];
    // The local reflection cube captures one face per draw. With the
    // passenger view the sixth face is ready by the first playable frame.
    if (this.reflections) stages.push(["Vista del acompañante", 4]);
    if (!cars[car.index].auto) stages.push(["Pedales y cambio", 1, true]);
    stages.push(["Vista delantera", 2]);
    const { mode, look, tilt } = this;
    // The first walker may arrive long after the mirrors are ready.
    // Submit a clipped instance to the real shadow and colour targets.
    // The object stays in the pool for the first crossing.
    const people = this.world.people;
    const pedestrian = people[0] ?? new Pedestrian(0);
    if (!people.length) {
      people.push(pedestrian);
      this.world.root.add(pedestrian.mesh);
    }
    pedestrian.prepare(true);
    this.world.shoeShade.prepare(true);
    const pause = () => new Promise<void>((done) => setTimeout(done, 0));
    await prepareOutlines(pause);
    if (this.s.quality === 2 && this.s.density > 0)
      await this.traffic.prepare(pause);
    // They stay hidden afterwards, because a program goes with its last mesh.
    const specks = this.world.specks();
    const trace = (
      window as Window & { startupTrace?: { start: (name: string) => void } }
    ).startupTrace;
    try {
      // With the lights of the first view, but without drawing it.
      progress("Preparando materiales", 0);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      trace?.start("link");
      this.mode = 0;
      this.linking = true;
      this.render(car, actors, 0, lights);
      const linked = await programsReady(
        () => this.renderer.info.programs ?? [],
        (done) => progress("Preparando materiales", 0.6 * done),
      );
      if (linked) {
        prepareVehicleUniforms(this.renderer.info.programs ?? []);
        prepareLightBlocks(this.renderer);
      }
      for (const [i, [name, camera, lever]] of stages.entries()) {
        progress(name, 0.6 + (0.4 * (i + 1)) / (stages.length + 1));
        // Yield for a paint before submitting the next set of draw calls.
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => setTimeout(resolve, 0)),
        );
        this.finishes.visible = i === 0 && this.renderer.shadowMap.enabled;
        this.mode = camera;
        this.look = lever ? 0.91 : 0;
        this.tilt = lever ? -0.65 : 0;
        if (trace) {
          this.stage = (phase) => trace.start(camera + " " + phase);
          this.stage("scene");
        }
        const draw = () => this.render(car, actors, 0, lights);
        if (camera === 1 && !lever && this.lighting)
          prepareStreetViews(this.world.root, draw);
        else draw();
        this.stage?.("present");
      }
      if (forecast) {
        trace?.start("traffic");
        await this.traffic.anticipate(
          car,
          [...actors, ...this.distant],
          forecast,
          this.shown,
          (plate) => this.renderer.initTexture(plate),
          pause,
        );
      }
    } finally {
      trace?.start("ready");
      this.stage = undefined;
      this.finishes.visible = false;
      pedestrian.prepare(false);
      this.world.shoeShade.prepare(false);
      for (const speck of specks) speck.visible = false;
      if (this.world.departure.alongMotorway) this.world.showWindow(car);
      this.mode = mode;
      this.look = look;
      this.tilt = tilt;
      this.lastMirror = -1;
    }
  }
  private parkedCar(
    p: Pose & { index: number },
    place: (g: T.Group, p: Pose) => void,
  ) {
    const { net } = this.world,
      shape = cars[p.index];
    const alignment = net.contactPlane(p, 0, { ...shape, staticFront: 0.5 });
    const lift = axleOffsets(
      net,
      p,
      0,
      shape,
      net.roadHeight(p, 0),
      Math.atan(alignment.grade),
      Math.atan(alignment.bank),
    );
    const g = this.fleet.create(p.index, Math.round(p.x * 11 + p.z * 23), lift);
    this.reflections?.apply(g);
    vehicleLight(g);
    const shade = new ContactShade(shape);
    g.add(shade);
    place(g, p);
    g.rotation.x = Math.atan(alignment.grade);
    g.rotation.z = Math.atan(alignment.bank);
    shade.project(net, p, 0);
    return g;
  }
  render(
    car: Vehicle,
    actors: Participant[],
    t: number,
    lights: boolean,
    wind = this.world.net.shelter?.wind(
      this.s.wind,
      this.s.seed,
      t,
      car,
      this.edge,
    ) ??
      windAt(
        this.s.wind,
        this.s.seed,
        t,
        car,
        !!this.edge && this.world.net.way(this.edge)[8] < 0,
      ),
  ) {
    try {
      this.draw(car, actors, t, lights, wind);
    } finally {
      // Also release when a target is lost or an auxiliary draw fails.
      this.root.endViews();
    }
  }
  // Tyre deformation, wheel seating and the 231-point contact mesh are
  // visual only. Prepare them once if this frame draws the exterior.
  // Position, body attitude, sensors and projectors always stay current.
  private prepareExterior(
    car: Vehicle,
    lights: boolean,
    center: Pose,
    plane: RoadPlane,
  ) {
    const { world, model } = this;
    this.shade.project(world.net, center, this.edge, car.tyres);
    animateCar(
      model,
      car,
      this.braking,
      lights,
      this.flash ? this.indicator : 0,
      undefined,
      this.belt,
      this.fogLights,
    );
    seatWheels(model, world.net, car, center, this.edge, plane);
  }
  private draw(
    car: Vehicle,
    actors: Participant[],
    t: number,
    lights: boolean,
    wind: ReturnType<typeof windAt>,
  ) {
    const { world, cam, root, model, s, mode, renderer } = this;
    const anchor = cabinPose(car),
      { x, z, yaw } = anchor,
      H = world.height,
      h = world.net.roadHeight(anchor, this.edge),
      dx = Math.cos(yaw),
      dz = Math.sin(yaw);
    const eye = h + 1.24;
    this.ranges?.update(car, eye);
    const moved =
      Math.abs(x - this.observer.x) + Math.abs(z - this.observer.z) > 0.36 ||
      Math.abs(eye - this.observer.eye) > 0.08;
    const timestamp = solarTimestamp(this.departure, t, s.solarRate);
    if (
      moved ||
      Math.abs(timestamp - this.solar.timestamp) >= 500 ||
      timestamp < this.solar.timestamp ||
      Math.floor(timestamp / 60000) !== Math.floor(this.solar.timestamp / 60000)
    ) {
      this.solar = solarAt(timestamp, car);
      this.observer = { x, z, eye };
      this.ridge = viewHorizon(world.net, anchor, eye, this.solar);
      this.applySun();
    }
    const focus = world.departure.focus(car);
    const cell = focus.x + "_" + focus.z;
    if (cell !== this.lastCell) {
      this.lastCell = cell;
      world.update(car, true).catch((e) => {
        this.lastCell = "";
        console.warn(e);
      });
    }
    root.position.set(-x, -h, -z);
    // The first allocation happens during render, between solar updates.
    // Recheck the map every frame so a stationary night scene does not
    // redraw a 3072² depth texture until the sun or the car moves.
    const shadow = this.light.shadow;
    shadow.autoUpdate = this.light.intensity > 0 || !shadow.map;
    if (s.quality > 0 && shadow.autoUpdate) this.alignSun(x, h, z, dx, dz);
    world.photo.update(car, this.renderer);
    this.vegetation.update(car, this.renderer, world.sway.value);
    world.grove = this.vegetation.trunks;
    this.horizon?.update(car);
    const spec = drivingSpec(car),
      plane = world.net.contactPlane(car, this.edge, spec);
    const { grade, bank } = plane;
    const place = (
      g: T.Group,
      p: Pose,
      edge = (p as Pose & { edge?: number }).edge || 0,
    ) => {
      g.position.set(p.x, world.net.roadHeight(p, edge) + 0.021, p.z);
      g.rotation.set(
        Math.atan(world.net.grade(p, edge)),
        -p.yaw - Math.PI / 2,
        0,
        "YXZ",
      );
    };
    const center = bodyCenter(car, spec);
    place(model, center, this.edge);
    const rise = car.bodyRise ?? 0,
      nose = car.bodyPitch ?? 0,
      lean = car.bodyRoll ?? 0;
    model.position.y += rise;
    model.rotation.x = Math.atan(grade + nose) - car.pitch;
    model.rotation.z = Math.atan(bank + lean) + car.roll;
    for (const bus of this.buses.values()) bus.model.visible = false;
    const spray = this.spray;
    if (spray) {
      spray.wake = world.reflection?.wake;
      spray.begin(
        t,
        wind,
        renderer.domElement.height,
        this.rain!.material.uniforms.light.value,
      );
      spray.emit(
        world.net,
        center,
        this.edge,
        car.index,
        car.v,
        s.water,
        car.tyres,
        car.wheel,
        plane,
      );
    }
    // Live actors keep their mesh when a different car leaves the area.
    // Older replays and scripted lessons retain the original list order.
    for (const slot of this.shown.keys()) this.actors[slot].visible = false;
    let visibleCars = 0;
    const detail = [75, 110, 170][s.quality],
      // One that waits for its turn behind a queue stays in sight too.
      outlines = this.distant.filter(
        (p) => Math.hypot(p.x - x, p.z - z) >= Math.min(detail, 45),
      );
    const timetable = outlines.length;
    actors.forEach((p) => {
      const autoLights =
        this.solar.dipped ||
        s.weather === 2 ||
        s.weather === 3 ||
        (!!p.edge && world.net.way(p.edge)[8] < 0);
      if (p.bus !== undefined) {
        let bus = this.buses.get(p.bus);
        if (!bus) {
          bus = new Guagua(p.bus);
          this.reflections?.apply(bus.body, false);
          vehicleLight(bus.body);
          for (const wheel of bus.wheels) vehicleLight(wheel);
          root.add(bus.model);
          this.buses.set(p.bus, bus);
        }
        bus.model.visible = true;
        const contact = bus.animate(
          p,
          world.net,
          t,
          autoLights,
          s.weather === 2,
          this.rain?.material.uniforms.light.value ?? 1,
          !!this.lighting,
        );
        if (spray && Math.hypot(p.x - x, p.z - z) < 48)
          spray.emitCoach(world.net, p, s.water, contact);
        return;
      }
      const i = p.slot ?? visibleCars;
      visibleCars++;
      // The change to the outline has some slack, so that a car on the limit
      // does not alternate between both.
      if (
        p.leg !== undefined &&
        Math.hypot(p.x - x, p.z - z) > detail * (this.shown.has(i) ? 1.1 : 1)
      ) {
        outlines.push(p as Ghost);
        return;
      }
      if (!this.actors[i]) {
        const g = this.traffic.take(i);
        const shade = new ContactShade(cars[trafficModel(i)]);
        this.actorShades[i] = shade;
        g.add(shade);
        this.actors[i] = g;
        root.add(g);
      }
      const actor = this.actors[i];
      actor.visible = true;
      this.shown.set(i, this.clock);
      place(actor, p);
      const edge = p.edge ?? 0;
      if (spray && Math.hypot(p.x - x, p.z - z) < 48)
        spray.emit(
          world.net,
          p,
          edge,
          trafficModel(i),
          p.v ?? 0,
          s.water,
          undefined,
          p.wheel,
        );
      if (p.chassis) {
        actor.rotation.x = p.chassis.pitch;
        actor.rotation.z = p.chassis.roll;
        actor.position.y += p.chassis.rise;
      } else if (world.net.devices.edges.has(Math.abs(edge))) {
        const base = cars[trafficModel(i)].base;
        const at = (d: number) =>
          world.net.liftAt(
            { x: p.x + d * Math.cos(p.yaw), z: p.z + d * Math.sin(p.yaw) },
            edge,
          );
        const front = at(base / 2),
          rear = at(-base / 2);
        actor.position.y += (front + rear) / 2;
        actor.rotation.x += Math.atan((front - rear) / base);
      }
      if (s.quality > 0) {
        const lift = axleOffsets(
          world.net,
          p,
          edge,
          cars[trafficModel(i)],
          actor.position.y - 0.021,
          actor.rotation.x,
          actor.rotation.z,
        );
        for (const node of actor.children)
          if (node.name.startsWith("tyre"))
            node.position.y =
              node.userData.rest + lift[Number(node.name[4])] / actor.scale.y;
      }
      this.actorShades[i].project(world.net, p, edge);
      if (s.quality > 0) trafficWheels(this.actors[i], trafficModel(i), p);
      animateCar(
        this.actors[i],
        undefined,
        !!p.braking,
        autoLights,
        t % 1 < 0.52 ? p.indicator || 0 : 0,
        undefined,
        true,
        false,
        p.reversing,
      );
    });
    this.far.update(
      world.net,
      outlines,
      car,
      timetable,
      this.solar.dipped || s.weather === 2 || s.weather === 3,
      renderer.getPixelRatio(),
    );
    // Forget the cars that have been away for the longest time.
    this.traffic.trim(
      s.vehicles ? Math.max(0, trafficCapacity - this.shown.size) : 0,
    );
    if (this.shown.size > trafficCapacity)
      for (const [slot] of [...this.shown]
        .filter(([, at]) => at < this.clock)
        .sort((a, b) => a[1] - b[1])
        .slice(0, this.shown.size - trafficCapacity)) {
        this.actorShades[slot].geometry.dispose();
        this.traffic.discard(this.actors[slot]);
        delete this.actors[slot];
        delete this.actorShades[slot];
        this.shown.delete(slot);
      }
    this.clock++;
    // Camera preparation draws at t=0, before the first wet tyre moves.
    spray?.end(t === 0);
    const parkingRows = world.nearbyParking;
    parkingRows.update(car, world.parked);
    if (this.parkingRevision !== parkingRows.revision) {
      for (const g of this.parked.values()) g.visible = false;
      this.parkingRevision = parkingRows.revision;
    }
    for (let slot = 0; slot < parkingRows.ids.length; slot++) {
      const i = parkingRows.ids[slot],
        p = parkingRows.fixed[slot];
      let g = this.parked.get(i);
      const rx = p.x - car.x,
        rz = p.z - car.z;
      if (rx * rx + rz * rz > parkedVisibility ** 2) {
        if (g) g.visible = false;
        continue;
      }
      if (!g) {
        g = this.parkedCar(p, place);
        this.rows?.attach(g, p.index);
        this.parked.set(i, g);
        root.add(g);
      }
      g.visible = true;
    }
    this.streetRows.update(
      world,
      car,
      (p) => {
        const car = this.parkedCar(p, place);
        this.rows?.closeOnly(car, p.index);
        return car;
      },
      (g) => this.fleet.discard(g),
    );
    world.animate(t, car);
    const instructor = mode === 8;
    const inside = mode === 1 || mode === 4 || instructor;
    // Keep the outside camera on the road while the tail swings towards
    // the trees. The driver can still orbit or use the mirrors in the cabin.
    const bay = world.bay;
    const parking =
      mode === 0 && this.parkingCamera && bay
        ? clamp((13 - distance(bay.center, car)) / 4, 0, 1)
        : 0;
    model.visible = mode === 0 || mode === 7 || mode === 5;
    if (model.visible) this.prepareExterior(car, lights, center, plane);
    const lateral =
      mode === 1 ? -0.345 : mode === 4 ? 0.36 : mode === 5 ? 1.12 : 0;
    const offset =
      mode === 0
        ? -6.65 - parking * 1.35
        : mode === 2
          ? 1.36
          : mode === 3
            ? 2.2
            : mode === 5
              ? 1.2
              : mode === 7
                ? -11
                : mode === 6
                  ? -2.4
                  : (instructor ? -0.63 : -0.14) - (s.seatBack || 0) / 100;
    const trench =
      world.net.gc23.byEdge.has(Math.abs(this.edge)) ||
      world.net.ramp.byEdge.has(Math.abs(this.edge)) ||
      world.net.ramp.north.has(Math.abs(this.edge));
    const tunnel = !!this.edge && world.net.way(this.edge)[8] < 0;
    for (const eye of [cam, this.rear, this.sideCamera]) {
      if (tunnel || trench) eye.layers.disable(2);
      else eye.layers.enable(2);
    }
    const y =
      mode === 0
        ? 3.14 + parking * 1.77
        : inside
          ? cars[s.car].height * 0.834 + s.seat / 100 + (instructor ? 0.05 : 0)
          : mode === 2
            ? 1.08
            : mode === 7
              ? 11
              : mode === 5
                ? 0.55
                : 0.68;
    const rot =
      yaw +
      this.look +
      (mode === 6 ? Math.PI : 0) +
      (bay ? parking * angle(bay.center.yaw + 0.405 - yaw) : 0);
    const heading = model.visible && mode !== 5 ? rot : yaw;
    const cx = offset * Math.cos(heading) - lateral * dz,
      cz = offset * Math.sin(heading) + lateral * dx;
    const left =
      tunnel || trench || !this.edge
        ? undefined
        : world.net.tunnelBehind({ x: x + cx, z: z + cz }, this.edge);
    if (left !== undefined) cam.layers.disable(2);
    const stable = inside && s.steadyCamera;
    // Keep the road slope and the selected view while filtering body
    // motion. Vehicle position, tyre loads, headlamps and audio stay live.
    const nod = stable ? 0 : car.pitch * 0.7;
    const tilt = stable ? 0 : 0.78 * (Math.atan(bank + lean) + car.roll);
    cam.position.set(
      cx,
      (tunnel || trench || left !== undefined ? Math.min(3.9, y) : y) +
        (mode === 0 || mode === 7
          ? rise * 0.36
          : stable
            ? 0
            : rise + offset * nose + lateral * lean) +
        (trench || world.net.decks.has(Math.abs(this.edge))
          ? grade * offset
          : Math.max((left ?? H(x + cx, z + cz)) - h, grade * offset - 0.29)),
      cz,
    );

    this.head.update(
      t,
      car.ax,
      car.ay,
      inside && !stable && s.headMotion !== false,
    );
    if (inside) {
      const sideShift = this.head.side.position,
        foreShift = this.head.fore.position;
      cam.position.x += foreShift * dx - sideShift * dz;
      cam.position.z += foreShift * dz + sideShift * dx;
    }
    cam.lookAt(
      cam.position.x + Math.cos(rot),
      cam.position.y +
        (mode === 6
          ? -grade - nose
          : grade + (stable || mode === 0 || mode === 7 ? 0 : nose)) +
        this.tilt -
        (inside ? nod : 0) -
        (mode === 0
          ? 0.285 + 0.237 * parking
          : mode === 7
            ? 0.86
            : inside
              ? 0.113 + s.seat * 0.008
              : 0.035),
      cam.position.z + Math.sin(rot),
    );
    if (inside) cam.rotateZ(tilt);
    const reference = inside
      ? new T.Quaternion().setFromEuler(
          new T.Euler(
            Math.atan(grade + (stable ? 0 : nose) - nod - 0.055),
            -yaw - Math.PI / 2,
            tilt,
            "YXZ",
          ),
        )
      : undefined;
    let shift = (cam.position.z - cz) * dx - (cam.position.x - cx) * dz;
    let fore = (cam.position.x - cx) * dx + (cam.position.z - cz) * dz;
    if (mode === 1 && reference) {
      // Apply the same offset in the tilted cabin frame and in world space.
      // Keep the pillars fixed and use the displaced eye for mirror sightlines.
      const lean = this.reach.offset(this.look, s.seatBack || 0);
      shift += lean.side;
      fore += lean.fore;
      cam.position.add(
        this.reachShift
          .set(lean.side, 0, -lean.fore)
          .applyQuaternion(reference),
      );
    }
    if (this.focus !== undefined && reference)
      inspectGlass(
        cam,
        reference,
        this.focus,
        s,
        this.focusStrength,
        shift,
        fore,
      );
    else if (cam.fov !== s.fov) {
      cam.fov = s.fov;
      cam.updateProjectionMatrix();
    }
    if (this.free) {
      const floor =
        trench || tunnel ? 0 : H(x + this.free.x, z + this.free.z) - h;
      this.free.apply(cam, floor);
    }
    this.rows?.update(x, z, cam.position);
    this.sky.material.uniforms.clockTime.value = t;
    const ambient = tunnel ? windAt(s.wind, s.seed, t, car) : wind;
    world.sway.value.set(ambient.x, ambient.z, t);
    this.sky.position.copy(cam.position);
    this.lightSwitch = lights;
    this.night?.update(world, root.position, actors, this.actors);
    this.headlights.place(
      model,
      root.position,
      spec.width,
      spec.height,
      spec.length,
      !lights
        ? undefined
        : this.high
          ? "main"
          : this.fogLights
            ? "fog"
            : "dipped",
      car.electrical?.intensity ?? 1,
    );
    signLight.value =
      lights && this.solar.altitude < 5 ? (this.high ? 0.75 : 0.5) : 0;
    const reversing = car.gear === -1 && car.on;
    // Keep the projector in the lighting layout even between brake inputs.
    tailBeam(
      this.reverseLamp,
      model,
      root.position,
      spec.length,
      reversing,
      this.braking,
      lights,
      car.electrical?.intensity ?? 1,
    );
    const sweep = this.sweep;
    // A wide overpass can shelter the glass without hiding rain outside
    // either edge. Follow the windscreen, not the current camera.
    if (this.rain) this.rainCover.update(world.net, car);
    const glassX = x + 0.7 * dx,
      glassZ = z + 0.7 * dz;
    const shelter = this.rain
      ? glassCover(
          this.rainCover.spans,
          { x: glassX, z: glassZ },
          dx,
          dz,
          h + cars[s.car].height * 0.78,
          wind,
          world.net.portals,
          this.edge,
        )
      : Number(tunnel);
    const sample = (q: number) =>
      spray?.exposure(glassX - q * dz, glassZ + q * dx, h) ?? 0;
    // The mirror heads protrude beyond both doors. Trace drops at the
    // same physical origins used to draw their independent views.
    const mirrorBody = {
      yaw,
      grade: Math.tan(model.rotation.x),
      bank: Math.tan(model.rotation.z),
      rise,
      index: car.index,
    };
    const mirrorShelter = (side: -1 | 1) => {
      const { origin: o } = sight(s, side, mirrorBody);
      const cover = glassCover(
        this.rainCover.spans,
        { x: x + o.x, z: z + o.z },
        dx,
        dz,
        h + o.y,
        wind,
        world.net.portals,
        this.edge,
        0.196,
      );
      return (cover[0] + cover[1] + cover[2]) / 3;
    };
    sweep.update(
      t,
      this.wiping,
      shelter,
      Math.abs(car.v),
      -dz * wind.x + dx * wind.z - car.side,
      sample(0),
      sample(-0.62),
      sample(0.62),
      this.rain
        ? doorCover(
            this.rainCover.spans,
            anchor,
            dx,
            dz,
            h + cars[s.car].height * 0.78,
            wind,
            world.net.portals,
            this.edge,
          )
        : undefined,
      this.rain ? [mirrorShelter(-1), mirrorShelter(1)] : undefined,
    );
    for (const blade of this.blades) blade.rotation.z = sweep.angle;
    if (this.rain) {
      this.rain.visible = !tunnel;
      this.rain.position.copy(cam.position);
      applyCover(
        this.rain,
        this.rainCover,
        wind,
        x + cam.position.x,
        h + cam.position.y,
        z + cam.position.z,
      );
      this.rain.material.uniforms.time.value = t;
      const vx = dx * car.v - dz * car.side - wind.x,
        vz = dz * car.v + dx * car.side - wind.z;
      this.rain.material.uniforms.speed.value.set(vx, vz);
      const uniforms = this.glass!.material.uniforms;
      uniforms.flow.value = sweep.flow;
      uniforms.phase.value = sweep.phase;
      uniforms.idle.value = sweep.idle;
      uniforms.previous.value = sweep.previous;
      uniforms.sheltered.value = sweep.sheltered;
      uniforms.soak.value = sweep.soak;
      uniforms.rimSoak.value.set(sweep.leftSoak, sweep.rightSoak);
      uniforms.rimSheltered.value.set(
        sweep.leftSheltered,
        sweep.rightSheltered,
      );
      uniforms.mist.value = sweep.mist;
      uniforms.rimMist.value.set(sweep.leftMist, sweep.rightMist);
      uniforms.across.value = sweep.side;
      uniforms.doorSoak.value.set(sweep.doorLeft, sweep.doorRight);
      for (const [side, film] of this.mirrorFilms) {
        const soak = side < 0 ? sweep.mirrorLeft : sweep.mirrorRight;
        const mist = side < 0 ? sweep.leftMist : sweep.rightMist;
        film.value.set(
          soak * Math.min(1, 0.74 - 0.26 * side * sweep.side + 0.22 * mist),
          sweep.flow,
          uniforms.light.value,
          sweep.side,
        );
      }
      uniforms.draft.value = Math.tanh((vx * dx + vz * dz) / 12);
    }
    this.cabin.visible = false;
    if (this.linking) {
      this.linking = false;
      requestPrograms(
        renderer,
        this.scene,
        cam,
        // The screen shares them when there is no HDR image.
        [this.mirror],
      );
      return;
    }
    const limited = this.limitReflections || (this.lighting?.scale ?? 1) <= 0.9;
    this.rows?.preview(x, z);
    // The following passes change only visibility and camera-local
    // transforms. The next frame may add sectors or move every actor.
    root.beginViews();
    if (s.quality > 0) root.reuseSun(this.light.shadow.matrix);
    this.stage?.("environment");
    const passInterval = t - this.lastMirror;
    const probe = this.reflections?.render(
      renderer,
      this.scene,
      root,
      model,
      t,
      car.v,
      tunnel,
      limited,
    );
    if (world.ponds) {
      const lake = windAt(s.wind, s.seed, t, { x: 45835, z: 11039 });
      world.ponds.wind.value.set(lake.x, lake.z);
      world.ponds.light.value = Math.max(
        0.035,
        this.scene.environmentIntensity * 3,
      );
      world.ponds.reflect(renderer, this.scene, root, cam, t);
    }
    this.stage?.("asphalt");
    world.reflection?.render(
      renderer,
      this.scene,
      root,
      cam,
      t,
      dx,
      dz,
      grade,
      undefined,
      bank,
      limited,
      this.reflections?.roadLead(t, passInterval, limited),
    );
    this.stage?.("mirrors");
    this.scan =
      car.gear === -1 && s.parkingAid !== false && car.on
        ? scanBumper(
            car,
            world.net,
            this.edge,
            parkingRows.contacts(car, world),
            actors,
          )
        : undefined;
    if (inside) {
      this.reverse.render(
        renderer,
        this.scene,
        world.net,
        this.edge,
        car,
        t,
        this.scan,
      );
      // Cancel the head transform only. Seat offsets move the eye relative
      // to the dashboard and the passenger looks through the same cabin.
      this.cabin.quaternion.copy(cam.quaternion).invert().multiply(reference!);
      this.cabin.position
        .set(
          (mode === 4 ? -0.705 : instructor ? -0.345 : 0) - shift,
          -s.seat / 100 - (instructor ? 0.05 : 0),
          -(s.seatBack || 0) / 100 + fore - (instructor ? 0.49 : 0),
        )
        .applyQuaternion(this.cabin.quaternion);

      const soon = !!this.reflections?.due(t + 2 * passInterval);
      const due = this.mirrorRefresh.due(
        cam.projectionMatrix,
        t,
        this.lastMirror,
        s.quality === 0 ? 0.125 : 0.06,
        mode === 1 && this.focus === undefined
          ? (onScreen[s.mirrorHud] ?? [])
          : [],
        world.reflection?.mirrorLead(t, passInterval, probe, limited, soon),
        s.quality === 2 && !limited && !!world.reflection && !!probe && !soon,
      );
      const displays = this.instrumentsDue.due(t, this.lastMirror, !!this.scan);
      this.lastMirror = t;
      if (due.length) {
        if (due.some((side) => side !== 0)) {
          this.prepareExterior(car, lights, center, plane);
          // The wet road or environment may have drawn first. The shared
          // root can skip this pass, so refresh the wheel transforms now.
          model.updateMatrixWorld(true);
        }
        const shadow = renderer.shadowMap.autoUpdate,
          target = renderer.getRenderTarget();
        const body = mirrorBody;
        renderer.shadowMap.autoUpdate = false;
        try {
          for (const d of due) {
            const camera = d === 0 ? this.rear : this.sideCamera;
            const {
              origin: o,
              forward: v,
              up,
            } = sight(s, d, body, shift, fore);
            camera.up.set(up.x, up.y, up.z);
            camera.position.set(o.x, o.y, o.z);
            camera.lookAt(o.x + v.x, o.y + v.y, o.z + v.z);
            model.visible = d !== 0;
            renderer.setRenderTarget(
              d === 0 ? this.mirror : this.sideMirrors[d > 0 ? 1 : 0],
            );
            renderer.render(this.scene, camera);
          }
        } finally {
          model.visible = false;
          renderer.setRenderTarget(target);
          renderer.shadowMap.autoUpdate = shadow;
        }
      }
      this.driverSeat.position.set(0, s.seat / 100, s.seatBack / 100);
      this.cabin.visible = true;
      if (displays.panel) {
        this.instruments(car);
        this.time = t;
      }
      if (displays.map) this.navigation(car);
      this.wheel.rotation.z =
        (-wheelDegrees(car, s.steeringDegrees || 900) * Math.PI) / 180;
      this.occupant(
        instructor || mode === 4,
        this.driverSeat.position,
        this.belt,
      );
      this.gearbox.update(car, this.pedals);
      this.dashboard(this.indicator, this.flash, this.wiping, this.high);
      for (const side of [-1, 1] as const)
        this.alerts.get(side)!.value = blindSpot(car, actors, side) ? 1 : 0;
    } else this.lastMirror = -1;
    this.rows?.finishPreview();
    this.stage?.("lighting");
    if (this.lighting)
      this.lighting.render(
        renderer,
        this.scene,
        cam,
        this.sky.material.uniforms.solar.value,
        this.glare,
        this.headlights,
        this.night?.street,
      );
    else renderer.render(this.scene, cam);
    if (mode === 1 && this.focus === undefined && s.mirrorHud)
      this.onScreen.render(renderer, onScreen[s.mirrorHud] ?? [], this.covered);
  }
  destroy() {
    this.closed = true;
    this.root.remove(this.world.root);
    this.traffic.trim(0);
    this.world.destroy();
    this.street?.dispose();
    this.headlights.dispose();
    this.light.dispose();
    this.lighting?.dispose();
    this.reflections?.dispose();
    this.ranges?.map.dispose();
    this.vegetation.dispose();
    dispose(this.scene);
    this.scene.environment?.dispose();
    this.reverse.dispose();
    this.mirror.dispose();
    this.sideMirrors.forEach((m) => m.dispose());
    this.onScreen.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
