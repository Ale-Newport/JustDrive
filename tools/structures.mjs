import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const issues = [];
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 750));
  });
  const url = process.argv[2] || "http://127.0.0.1:5173/";
  // Use the development modules unchanged, with the three fields the instruments read.
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>#view{display:block;width:100vw;height:100vh}</style><body style="margin:0"><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);
  const low = process.argv.includes("--low");
  const frontage = process.argv.includes("--frontage");
  const south = process.argv.includes("--hoya-sur");
  const bends = process.argv.includes("--bends");
  const ramal = process.argv.includes("--ramal");
  const gc23 = process.argv.includes("--gc23");
  const forecourt = process.argv.includes("--forecourt");
  const farinos = process.argv.includes("--farinos");
  const mall = process.argv.includes("--mall");
  const wind = process.argv.includes("--wind") ? 3 : 0;
  const dusk = process.argv.includes("--dusk");
  const night = process.argv.includes("--night") || dusk;
  const patios = process.argv.includes("--patios");
  const lake = process.argv.includes("--lake");
  const calming = process.argv.includes("--calming");
  const alferez = process.argv.includes("--alferez");
  const feria = process.argv.includes("--feria");
  const avenue = process.argv.includes("--avenue");
  const signals = process.argv.includes("--signals");
  const fondos = process.argv.includes("--fondos");
  const hour = Number(
    process.argv.find((arg) => arg.startsWith("--hour="))?.split("=")[1] ??
      (night ? 22 : 12),
  );
  const venues = process.argv.includes("--venues");
  const ring = process.argv.includes("--ring");
  const park = process.argv.includes("--park");
  const surface = process.argv.includes("--surface");
  const rain = process.argv.includes("--rain");
  const setup = await page.evaluateHandle(
    async ({ high, rain, hour, dusk, low, wind }) => {
      const { load } = await import("/core/network.ts");
      const { vehicle } = await import("/core/vehicle.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const net = await load();
      await net.loadSurface();
      if (wind) await net.loadShelter();
      const view = new View(
        net,
        high
          ? {
              ...settings,
              hour: dusk ? 17 : hour,
              minute: dusk ? 43 : 0,
              solarDate: "2026-12-21",
              wind,
              quality: low ? 0 : 2,
              weather: rain ? 2 : 0,
              water: rain ? 2 : 0,
            }
          : settings,
      );
      view.mode = 2;
      if (
        view.renderer.domElement.clientWidth !== innerWidth ||
        view.renderer.domElement.clientHeight !== innerHeight ||
        view.cam.aspect !== innerWidth / innerHeight
      )
        throw Error("La cámara no ocupa la ventana");
      return { net, view, vehicle };
    },
    {
      hour,
      dusk,
      low,
      wind,
      high:
        frontage ||
        south ||
        bends ||
        ramal ||
        gc23 ||
        forecourt ||
        farinos ||
        mall ||
        night ||
        alferez ||
        feria ||
        avenue ||
        signals ||
        fondos ||
        patios ||
        lake ||
        calming ||
        venues ||
        park ||
        surface ||
        ring,
      rain,
    },
  );
  const special = bends
    ? [
        [-78056, 0.28],
        [-78055, 0.18, 0, 0, 0, "cabin"],
        [-78055, 0.61],
        [-78054, 0.42],
        [-78052, 0.12, 0, 0, 0, "cabin"],
        [-78052, 0.74],
        [-78050, 0.56],
        [-78050, 0.71, 0, 0, 43],
        [188299, 0.22, 0, 0, 0, "cabin"],
        [188299, 0.84],
        [-188299, 0.58, 0, 0, 0, "cabin"],
        [-188298, 0.27],
        [188303, 0.35],
        [-78049, 0.62],
        [-78048, 0.66],
        [-78047, 0.32],
        [78047, 0.18, 0, 0, 0, "cabin"],
        [78048, 0.5],
        [78049, 0.65],
        [78051, 0.32, 0, 0, 0, "cabin"],
        [78052, 0.43],
        [78053, 0.42],
        [78055, 0.38, 0, 0, 0, "cabin"],
        [78056, 0.34],
      ]
    : south
      ? [
          [20021, 0.42, 0, 0, 36],
          [20021, 0.061, -1.041, 0.149],
          [-20021, 0.595, 0, 0, 37, "cabin"],
          [-20021, 0.738, 0, 0, 38, "cabin"],
          [20021, 0.71, -0.53, 0.1],
          [20021, 0.86, -1.37, 0.19],
          [20021, 0.95, -0.66, 0.08],
          [20022, 0.24, -1.13, 0.14],
          [20022, 0.72, -1.6, 0.15],
          [-20022, 0.32, 1.05, 0.13],
          [-20021, 0.05, 1.15, 0.18],
          [20021, 0.94, 0, 0, 32],
          [20022, 0.23, 0, 0, 33],
          [20022, 0.51, 0, 0, 34],
        ]
      : ramal
        ? [
            [56474, 0.2],
            [56474, 0.52, 0, 0, 41],
            [209518, 0.72, 0, 0, 42],
            [56474, 0.88, 0, 0, 0, "cabin"],
            [209516, 0.29],
            [209517, 0.46],
            [209518, 0.55],
            [209519, 0.68],
            [84836, 0.32, 0, 0, 0, "cabin"],
            [84836, 0.47, 0, 0, 0, "cabin"],
            [84836, 0.68],
            [84836, 0.75, 0, 0, 0, "cabin"],
            [208413, 0.52],
            [62398, 0.48],
            [84837, 0.52],
            [84838, 0.53],
            [84839, 0.67],
            [84841, 0.34],
            [84842, 0.76],
            [208463, 0.26],
            [208465, 0.65],
            [208413, 0.63],
            [62445, 0.51],
          ]
        : gc23
          ? [
              [56649, 0.49],
              [56649, 0.88],
              [7892, 0.08],
              [7892, 0.35],
              [7892, 0.76, 0, 0, 0, "cabin"],
              [7892, 0.96],
              [208467, 0.22],
              [208467, 0.79],
              [208466, 0.32],
              [208466, 0.89],
              [208462, 0.41],
              [208424, 0.29],
              [208423, 0.57],
              [84871, 0.45],
              [208421, 0.61],
              [208422, 0.5],
              [22162, 0.18],
              [21756, 0.5],
              [21753, 0.2, -1.27, 0.03],
              [228442, 0.42, -0.8, 0.12],
              [228436, 0.33, 0, 0, 30],
              [228434, 0.3, 0, 0, 31],
              [19713, 0.6],
              [60342, 0.5],
              [60343, 0.7, 0, 0, 0, "cabin"],
              [84805, 0.18],
              [211560, 0.1],
              [211557, 0.5],
            ]
          : forecourt
            ? [
                [213476, 0.35, 0, 0, 28],
                [213467, 0.31, 0, 0, 29],
                [213476, 0.29, 1.18, 0.03],
                [213476, 0.4, 0.15, 0.02, 0, "cabin"],
                [213464, 0.2, 0.59, 0.12],
                [213467, 0.04, 1.33, 0.06],
                [213468, 0.3, 0.52, 0.11],
                [213470, 0.25, -1.45, 0.14],
                [213469, 0.48, -1.2, 0.25],
                [213478, 0.81, -1.65, 0.18],
                [213469, 0.1, 1.1, 0.12],
                [234417, 0.13, -0.13, 0.09],
                [234417, 0.51, 0, 0, 0, "cabin"],
                [234420, 0.23, 0.12, 0.03],
                [213478, 0.38, 1.12, 0.02],
                [234400, 0.14, 1.22, 0.04],
                [234400, 0.62, 0.92, 0.07],
              ]
            : farinos
              ? [
                  [227774, 0.4, 0, 0, 26],
                  [227782, 0.3, 0, 0, 27],
                  [19417, 0.86, 0.06, 0.02],
                  [19418, 0.71, -0.25, 0.04],
                  [234400, 0.48, 0.0, 0, 0, "cabin"],
                  [234401, 0.43, -0.1, 0.09],
                  [79976, 0.8, 0, 0.03],
                  [79977, 0.6, -0.21, 0.08],
                  [-213487, 0.66, 0, 0.06],
                  [213485, 0.36, -0.31, 0.1],
                  [230280, 0.7, -0.31, 0.01],
                  [228588, 0.34, -0.6, 0.02],
                  [227781, 0.4, -0.54, 0.15],
                  [227775, 0.1, -0.28, 0.04, 0, "cabin"],
                ]
              : mall
                ? [
                    [19416, 0.5, 0.56, 0.11],
                    [19416, 0.93, 1.02, 0.37],
                    [19417, 0.25, 1.2, 0.36],
                    [19417, 0.07, 0.87, 0.19],
                    [19417, 0.34, 0.95, 0.14],
                    [19417, 0.65, 0.59, 0.19],
                    [19417, 0.83, 0.03, 0, 0, "cabin"],
                    [19417, 0.57, 0, 0, 24],
                    [19417, 0.58, 0, 0, 35],
                    [19422, 0.12, -0.59, 0.08],
                    [19422, 0.64, -0.91, 0.17],
                    [230985, 0.15, 0.61, 0.09],
                    [230985, 0.58, 0.68, 0.18],
                    [79976, 0.17, -0.87, 0.14],
                    [230985, 0.33, 0, 0, 25],
                    [165293, 0.5],
                    [19416, 0.7, 0, 0, 0, "exterior"],
                  ]
                : dusk
                  ? [
                      [20021, 0.15, 0.85, 0.16],
                      [20021, 0.63, 1.02, 0.15],
                      [20018, 0.03, 0.77, 0.1],
                      [20016, 0.57, 0.97, 0.06],
                      [56546, 0.72, 1.2, 0.09],
                      [56546, 0.23, 1.9, 0.13],
                      [56419, 0.3, 1.38, 0.15],
                      [20014, 0.15, 0.9, 0.03],
                    ]
                  : night
                    ? [
                        [-20021, 0.86, 0, 0, 0, "off"],
                        [-20021, 0.86],
                        [-20021, 0.86, 0, 0, 0, "main"],
                        [-20021, 0.86, 0, 0, 0, "fog"],
                        [-20021, 0.76, 0.04, 0, 0, "cabin"],
                        [-20020, 0.3],
                        [-20019, 0.21, 0, 0, 0, "cabin"],
                        [20021, 0.12],
                        [20021, 0.35, 0.1, 0.04, 0, "exterior"],
                        [20016, 0.62],
                        [20018, 0.28],
                        [56546, 0.45],
                        [56556, 0.52],
                        [56419, 0.55],
                        [56746, 0.22],
                      ]
                    : undefined;
  const standard = alferez
    ? [
        [56418, 0.72],
        [56419, 0.28],
        [56419, 0.57],
        [56419, 0.73, -0.84, 0.01],
        [56420, 0.18, 0, 0, 22],
        [56420, 0.24, 0, 0, 23],
        [-56421, 0.1],
        [-56422, 0.55],
        [-56423, 0.78],
        [56423, 0.14],
        [20004, 0.4],
        [-20005, 0.25],
        [-20010, 0.64],
        [56680, 0.23],
        [-56680, 0.16],
        [56679, 0.24],
      ]
    : feria
      ? [
          [-20015, 0.75],
          [-20015, 0.94],
          [-20014, 0.15],
          [-20014, 0.57, -0.61, 0.04],
          [-20014, 0.58, 0, 0.03],
          [-20014, 0.72, 0, 0, 20],
          [-20014, 0.79, 0, 0, 21],
          [20013, 0.13],
          [20012, 0.71],
          [30857, 0.12],
          [-222416, 0.41],
          [-222416, 0.94],
          [-222415, 0.04],
          [222416, 0.06],
          [229013, 0.22],
        ]
      : avenue
        ? [
            [19436, 0.91],
            [211667, 0.35],
            [211668, 0.12],
            [211668, 0.46],
            [211668, 0.81],
            [211669, 0.21],
            [56555, 0.82],
            [56556, 0.27],
            [56556, 0.4],
            [56556, 0.79],
            [56557, 0.6],
            [56558, 0.1],
            [229222, 0.61],
            [60105, 0.05],
            [60105, 0.49],
            [60105, 0.83],
            [19694, 0.67],
          ]
        : signals
          ? [
              [20016, 0.9, 0.09, 0.08],
              [20018, 0.11, -1.24, 0.08],
              [20018, 0.13, 0, 0, 18],
              [20018, 0.15, 0, 0, 19],
              [20018, 0.12, 0.58, 0.12],
              [20018, 0.52, 0.02, 0.08],
              [20018, 0.82, 0, 0],
              [20018, 0.83, 0.69, 0.08],
              [20018, 0.26, 0, 0, 6],
              [-20019, 0.55, 0.31, 0.06],
              [-20021, 0.95, 0, 0.1],
              [56556, 0.81],
              [211668, 0.86],
              [60105, 0.62],
              [202515, 0.2],
            ]
          : fondos
            ? [
                [56545, 0.94, 0.18, 0.11],
                [56546, 0.07, 0.07, 0.06],
                [56546, 0.14, 1.05, 0.21],
                [56546, 0.31, 0, 0, 6],
                [56546, 0.34, 0, 0, 6],
                [56546, 0.35, 0, 0, 6],
                [56546, 0.36, 0.03, 0.08],
                [56546, 0.39, -0.76, 0.19],
                [56546, 0.416, -1.34, 0.09],
                [56546, 0.46, -1.23, 0.21],
                [56546, 0.57, 0.11, 0.08],
                [56546, 0.74, 0.66, 0.23],
                [56546, 0.83, 0, 0, 39],
                [56546, 0.89, 0, 0, 5],
                [56546, 0.41, 0, 0, 40],
                [56547, 0.13, -0.29, 0.17],
              ]
            : patios
              ? [
                  [125047, 0.12, 0, -0.055],
                  [125047, 0.39, 0, -0.16],
                  [125047, 0.6, 0, -0.09],
                  [-125047, 0.115, 0, -0.095],
                  [125047, 0.501, 0, 0, 11],
                  [20021, 0.248, -1.3, -0.08],
                  [20021, 0.254, 0, 0, 12],
                  [20021, 0.452, 0, 0, 13],
                  [20021, 0.296, 0, 0, 14],
                  [165293, 0.5],
                  [125047, 0.52],
                ]
              : lake
                ? [
                    [20015, 0.13],
                    [20015, 0.29, 1.08, 0.031],
                    [20015, 0.48, 1.36, -0.011],
                    [20015, 0.51, 0, 0, 7],
                    [20015, 0.54, 0, 0, 8],
                    [20015, 0.67, 0, 0, 9],
                    [20016, 0.14],
                    [20018, 0.52, 0.9],
                    [20019, 0.76, 0, 0, 10],
                    [20019, 0.86, 1.14],
                    [165293, 0.5],
                    [20015, 0.42, 0, 0, 7],
                  ]
                : calming
                  ? [
                      [64211, 0.44],
                      [64211, 0.73, 0, -0.08],
                      [64211, 0.95, 0, 0, 5],
                      [20933, 0.015, 0, 0, 6],
                      [-20933, 0.87, 0, -0.07],
                      [20934, 0.53, 0, -0.05],
                      [80014, 0.45, 0, -0.09],
                      [132377, 0.16, 0, -0.08],
                      [165293, 0.5],
                      [64211, 0.81, 0, -0.18],
                    ]
                  : ring
                    ? [
                        [209340, 0.26],
                        [209341, 0.16],
                        [209341, 0.45, -0.53],
                        [56440, 0.3, 0, 0, 3],
                        [56442, 0.5],
                        [26570, 0.42],
                        [-26569, 0.8, 0.82, 0, 4],
                        [-26569, 0.83, 0.94],
                        [42554, 0.17],
                        [26579, 0.27],
                        [165293, 0.5],
                        [209341, 0.25, 0, 0, 3],
                      ]
                    : surface
                      ? [
                          76410, 201042, 184757, 125047, 173906, 191428, 90871,
                          20021,
                        ].map((i) => [i, 0.32, 0, -0.096])
                      : park
                        ? [
                            [20021, 0.42, 1.15, 0.05],
                            [20021, 0.49, 0, 0, 2],
                            [20021, 0.69, 0, 0, 2],
                            [20021, 0.86, 0.46, 0.03],
                            [20021, 0.91, 0, 0.03],
                            [20022, 0.26, 1.25, 0],
                            [20022, 0.29, 0, 0, 2],
                            [165293, 0.5],
                            [20021, 0.936, 0, -0.045],
                          ]
                        : venues
                          ? [
                              [211889, 0.973, 0, 0, 15],
                              [211890, 0.31, 0, 0, 16],
                              [211890, 0.85, 0, 0, 17],
                              [211889, 0.79, 0.11, 0.025],
                              [211889, 0.96, 0.17, 0],
                              [211889, 0.12, 0.54, 0.07],
                              [211889, 0.43, 1.22, 0.15],
                              [211890, 0.08, 0.72, 0.12],
                              [-211899, 0.24, -0.94, 0.2],
                              [56545, 0.16, -0.66, 0.18],
                              [56546, 0.07, 0.06, 0.04],
                              [56546, 0.14, 1.05, 0.21],
                              [56546, 0.31, 0, 0, 6],
                              [56546, 0.47, 0.95, 0.24],
                              [56546, 0.69, 0.31, 0.03],
                              [56546, 0.91, -0.81, 0.11],
                              [56546, 0.46, -1.23, 0.21],
                              [211889, 0.4, 0, 0, 1],
                              [211890, 0.42, 0, 0, 1],
                              [165293, 0.5],
                              [211889, 0.15, 0.42, 0.07],
                            ]
                          : [
                              [56746, 0.22],
                              [56746, 0.5],
                              [56746, 0.93],
                              [21139, 0.5],
                              [165293, 0.5],
                              [20021, 0.23],
                            ];
  // Keep the photometric comparison in the same Hoya frame, even when
  // a local itinerary such as --mall supplies all the other viewpoints.
  const route = frontage
    ? [
        [20021, 0.112, 0, 0.03],
        [20021, 0.124, 0, 0, 0, "cabin"],
        [20021, 0.27, 0.11, 0.08],
        [20021, 0.359, 0, 0, 0, "exterior"],
        [20021, 0.552, 0, 0.065],
        [20021, 0.58, 0, 0, 0, "cabin"],
        [20021, 0.692, -1.27, 0.09],
        [20021, 0.743, -1.56, 0.055],
        [20021, 0.766, 0, 0, 47],
        [-20021, 0.493, 0.086, 0.036],
        [-20021, 0.623, 0, 0, 0, "cabin"],
        [20021, 0.9, 0, 0.018],
      ]
    : fondos
      ? standard
      : (special ?? standard);
  const needsReference =
    night &&
    !dusk &&
    !route.some(
      ([id, t, , , , lamp]) => id === -20021 && t === 0.86 && lamp === "off",
    );
  const positions = needsReference
    ? [
        ...route,
        ...["off", "dipped", "main", "fog"].map((lamp) => [
          -20021,
          0.86,
          0,
          0,
          0,
          lamp,
        ]),
      ]
    : route;
  const readings = {};
  for (const [
    edge,
    t,
    look = 0,
    tilt = 0,
    inspection = 0,
    beam = dusk ? "off" : night ? "dipped" : undefined,
  ] of positions) {
    const data = await setup.evaluate(
      async (
        { net, view, vehicle },
        { edge, t, look, tilt, inspection, ring, beam },
      ) => {
        const { southSite } = await import("/apps/web/hoya-sur.ts");
        const c = vehicle(0, net.point(edge, t, true));
        const actors = [];
        view.world.avenueWalkers = [];
        if (edge === 56546 && (t === 0.34 || t === 0.36)) {
          const { Traffic } = await import("/core/traffic.ts");
          const traffic = new Traffic(net, 1, 1);
          for (let tick = 0; tick < 256; tick++)
            traffic.tick(1 / 30, tick / 30, c, edge);
          if (!traffic.stadium?.person?.walking)
            throw Error("Falta el peatón del estadio");
          view.world.avenueWalkers = [traffic.stadium.person];
        }
        if (
          (inspection >= 20 && inspection < 24) ||
          (inspection >= 26 && inspection < 28)
        ) {
          const feria =
            inspection >= 26
              ? (await import("/core/farinos.ts")).farinos
              : inspection >= 22
                ? (await import("/core/alferez.ts")).alferez
                : (await import("/core/feria.ts")).feria;
          const { Traffic } = await import("/core/traffic.ts");
          const traffic = new Traffic(net, 3, 5);
          const observer = { ...feria, yaw: 0 };
          for (let n = 0; n < (inspection >= 26 ? 1770 : 1060); n++) {
            if (n % 30 === 0) traffic.populate(observer);
            traffic.tick(1 / 30, n / 30, observer, 0);
          }
          actors.push(...traffic.participants);
          if (inspection >= 26)
            view.world.avenueWalkers = traffic.commercial.walkers;
        }
        if (
          (edge >= 211667 && edge <= 211670) ||
          (edge >= 56555 && edge <= 56559) ||
          edge === 19436
        ) {
          const { avenuePaths, Bus } = await import("/core/transit.ts");
          for (const path of avenuePaths(net)) {
            const run = new Bus(path, path.stops[0].station - 0.01);
            for (let i = 0; i < 100; i++)
              run.tick(1 / 30, net, c, edge, [], [], () => false);
            actors.push(run.actor);
          }
        }
        view.wiping = !!view.glass && inspection === 38;
        view.mode = 2;
        if (beam) {
          view.mode = beam === "exterior" ? 0 : beam === "cabin" ? 1 : 2;
          view.high = beam === "main";
          view.fogLights = beam === "fog";
          if (edge === -20021 || edge === -20019 || edge === -20020) {
            const { SignalLesson } = await import("/core/light-lesson.ts");
            const lesson = new SignalLesson(net, true);
            for (let i = 1; i < 1100; i++) lesson.move(i / 120);
            actors.push(...lesson.actors);
            view.world.signalOffset = 51;
          }
        }
        // Each sample restarts scene time, including the mirror render budget.
        view.lastMirror = -1;
        view.edge = edge;
        view.look = look;
        view.tilt = tilt;
        await view.world.update(c);
        // Complete the six cube faces at the new viewpoint before sampling
        // commercial glazing. Avoid mixing two sites in the same panorama.
        const frames = view.world.shops && view.reflections ? 7 : 4;
        for (let frame = 0; frame < frames; frame++) {
          view.render(
            c,
            actors,
            (inspection >= 26 ? 59 : 1) + frame * 0.1,
            beam ? beam !== "off" : net.way(edge)[8] < 0,
          );
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        if (inspection === 43) {
          view.cam.position.set(-23, 39, 58);
          view.cam.lookAt(12, 1, 16);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 41 || inspection === 42) {
          const yard = inspection === 41;
          const x = (yard ? 46366 : 46368) - c.x,
            z = (yard ? 11777 : 11955) - c.z;
          view.cam.position.set(
            x + (yard ? 28 : 37),
            yard ? 14 : 35,
            z - (yard ? 31 : 65),
          );
          view.cam.lookAt(x, yard ? 1.46 : 4, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 39 || inspection === 40) {
          const roof = inspection === 39;
          const x = (roof ? 45368 : 45273) - c.x,
            z = (roof ? 11488 : 11635) - c.z;
          view.cam.position.set(
            x - (roof ? 36 : 20),
            roof ? 78 : 45,
            z + (roof ? 31 : 56),
          );
          view.cam.lookAt(x, roof ? 10 : 2, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 37 || inspection === 38) {
          if (view.mode !== 1) throw Error("Inspección de cabina");
          if (inspection === 38 && view.glass && view.sweep.angle < 0.4)
            throw Error("Motor detenido");
        } else if (inspection === 36) {
          const x = 45838 - c.x,
            z = 11388 - c.z;
          view.cam.position.set(x - 92, 111, z - 62);
          view.cam.lookAt(x, 6, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 35) {
          const x = 45210 - c.x,
            z = 11936 - c.z;
          view.cam.position.set(x + 20, 139, z + 14);
          view.cam.lookAt(x, 21, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 34) {
          const x = 45876 - c.x,
            z = 11577 - c.z;
          view.cam.position.set(x + 53, 73, z - 73);
          view.cam.lookAt(x - 12, 7, z + 5);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection >= 32) {
          const x = 45830 - c.x,
            z = 11530 - c.z,
            top = inspection === 32;
          view.cam.position.set(
            x + (top ? 0 : -63),
            top ? 112 : 36,
            z + (top ? 0.01 : 34),
          );
          view.cam.lookAt(x, top ? 0 : 4, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection >= 30) {
          const { escaleritas: r } = await import("/core/escaleritas.ts");
          const x = r.x - c.x,
            z = r.z - c.z,
            top = inspection === 30;
          view.cam.position.set(
            x + (top ? 0 : 61),
            top ? 112 : 41,
            z + (top ? 0.01 : 57),
          );
          view.cam.lookAt(x, top ? 0 : 5, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection >= 28) {
          const { pad } = await import("/core/forecourt.ts");
          const top = inspection === 28,
            site = pad(top ? -18 : -35, 8),
            x = site.x - c.x,
            z = site.z - c.z;
          view.cam.position.set(
            x + (top ? 0 : 30),
            top ? 78 : 15,
            z + (top ? 0.01 : -31),
          );
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection >= 26) {
          const { farinos } = await import("/core/farinos.ts");
          const x = farinos.x - c.x,
            z = farinos.z - c.z,
            top = inspection === 26;
          view.cam.position.set(
            x + (top ? 0 : 47),
            top ? 105 : 32,
            z + (top ? 0.01 : 38),
          );
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection >= 24) {
          const north = inspection === 24;
          const x = (north ? 45224 : 45105) - c.x,
            z = (north ? 11901 : 12125) - c.z;
          view.cam.position.set(x + 149, 123, z + 74);
          view.cam.lookAt(x, 10, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection >= 20) {
          const feria =
            inspection >= 26
              ? (await import("/core/farinos.ts")).farinos
              : inspection >= 22
                ? (await import("/core/alferez.ts")).alferez
                : (await import("/core/feria.ts")).feria;
          const x = feria.x - c.x,
            z = feria.z - c.z,
            top = inspection === 20 || inspection === 22;
          view.cam.position.set(
            x + (top ? 0 : 9),
            top ? 68 : 22,
            z + (top ? 0.01 : 26),
          );
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 18 || inspection === 19) {
          const { at } = await import("/core/lights.ts");
          const gate = inspection === 19,
            from = gate ? at(-69, -4) : at(4, 28),
            aim = gate ? at(-42, 14) : at(-6, -14);
          view.cam.position.set(from.x - c.x, gate ? 14 : 33, from.z - c.z);
          view.cam.lookAt(aim.x - c.x, gate ? 1 : 3, aim.z - c.z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection >= 15) {
          const { atCourt } = await import("/core/matias.ts");
          const { CycleTraffic, RainLesson } = await import("/core/cycling.ts");
          const cycles = new CycleTraffic();
          cycles.lesson = new RainLesson();
          for (let n = 1; n < 450; n++)
            cycles.tick(net, 1 / 30, n / 30, c, [], 0);
          view.world.riders = cycles.riders;
          view.world.arenaWalker = cycles.person;
          view.world.animate(15, c);
          const [a, b, y, u, q, h] = {
            15: [327, 2.7, 2.15, 332, 6.6, 1.04],
            16: [313, 47, 10, 395, 82, 10],
            17: [602, -28, 43, 497, 74, 2],
          }[inspection];
          const from = atCourt(a, b),
            aim = atCourt(u, q);
          view.cam.position.set(from.x - c.x, y, from.z - c.z);
          view.cam.lookAt(aim.x - c.x, h, aim.z - c.z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection >= 7) {
          const [x, z, height, east, south, target] = {
            7: [45840, 11020, 63, 46, 26, 0],
            8: [45836, 11040, 7, 9, 13, 2.1],
            9: [45806, 11024, 10, 16, 5, 4],
            10: [45799, 11269, 27, 33, -11, 2],
            11: [48351, 9576, 29, 6, 6, 0],
            12: [45870, 11359, 26, 13, 16, 0],
            13: [45865, 11392, 62, 20, 14, 0],
            14: [45839, 11360, 5, -12, 6, 1.3],
          }[inspection];
          const h = net.height(x, z) - net.height(c.x, c.z);
          view.cam.position.set(x - c.x + east, h + height, z - c.z + south);
          view.cam.lookAt(x - c.x, h + target, z - c.z);
          view.sky.position.copy(view.cam.position);
          view.world.ponds?.reflect(
            view.renderer,
            view.scene,
            view.root,
            view.cam,
            3,
          );
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 6) {
          const { advance } = await import("/core/vehicle.ts");
          advance(
            c,
            { brake: 1, steer: 0, gas: 0, clutch: 1, hand: false },
            net.contactPlane(c, edge, {
              staticFront: 0.59,
              base: 2.6,
              track: 1.55,
            }),
          );
          view.mode = 0;
          view.render(c, actors, 1.45, !!beam && beam !== "off");
          view.mode = 2;
        } else if (inspection === 5) {
          view.cam.position.set(1, 18, 3);
          view.cam.lookAt(0, 0, 0);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 4) {
          const x = 45677.6 - c.x,
            z = 11706.2 - c.z;
          view.cam.position.set(x + 4, 58, z + 37);
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 3) {
          const x = 45736.58 - c.x,
            z = 11663.48 - c.z;
          view.cam.position.set(x + 4, 65, z + 25);
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection === 2) {
          const x = -32,
            z = 4;
          view.cam.position.set(x + 55, 47, z + 24);
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        } else if (inspection) {
          // Diagnostic overhead view of the same meshes. Not a driving camera.
          const stadium = edge === 211889;
          const x = (stadium ? 45136 : 45115) - c.x,
            z = (stadium ? 11595 : 11302) - c.z;
          view.cam.position.set(
            x + 92,
            stadium ? 187 : 94,
            z + (stadium ? 127 : 95),
          );
          view.cam.lookAt(x, 10, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        }
        if (inspection === 47) {
          const { at } = await import("/core/light-frame.ts");
          const { homeSite } = await import("/core/home.ts");
          const focus = at(164, -30, homeSite);
          const x = focus.x - c.x,
            z = focus.z - c.z;
          view.cam.position.set(x - 35, 40, z - 13);
          view.cam.lookAt(x, 0, z);
          view.sky.position.copy(view.cam.position);
          view.renderer.render(view.scene, view.cam);
        }
        const landmarks = view.world.root.children.filter(
          (o) =>
            o.name ===
            (ring
              ? "Hoya · Lomo San Lázaro"
              : [20021, 20022].includes(edge)
                ? "Parque Juan Pablo II"
                : "Ciudad Deportiva de Siete Palmas"),
        );
        const nearParked = view.world.parked.filter(
          (p) => Math.hypot(p.x - c.x, p.z - c.z) < 120,
        );
        return {
          mounted: [...view.parked.values()].filter(
            (g) =>
              g.visible &&
              g.children.filter((m) => m.material?.name === "parked").length ===
                1 &&
              g.children.some((m) => m.material?.name === "registration") &&
              g.children.filter((m) => m.name.startsWith("tyre")).length === 4,
          ).length,
          walking: view.world.avenueWalkers.length,
          poles: [...view.world.lamps.values()].flat().length,
          bloom: !!view.lighting?.bloom,
          refraction: !!view.lighting && !!view.glass,
          blade: view.sweep.angle,
          covered: view.sweep.sheltered,
          slabs: view.rain?.material.uniforms.spanCount.value,
          active: view.headlights.lamps.filter(
            (x) => x.visible && x.intensity > 0 && x.map,
          ).length,
          signals: view.world.signals.size,
          trunks: [...view.world.trunks.values()].flat().length,
          south: !!view.world.root.getObjectByName("Hoya · Los Tarahales"),
          // The north facade can be two 160 m sectors from the school.
          // Check both loading and eviction at the configured detail radius.
          schoolDistance: Math.max(
            Math.abs(Math.floor(c.x / 160) - Math.floor(southSite.x / 160)),
            Math.abs(Math.floor(c.z / 160) - Math.floor(southSite.z / 160)),
          ),
          bends: !!view.world.root.getObjectByName(
            "GC-340 · Carretera General a Tamaraceite",
          ),
          ramal: !!view.world.root.getObjectByName("GC-23 · Ramal sur"),
          gc23: !!view.world.root.getObjectByName("GC-23 · Pasos inferiores"),
          activeParking: nearParked.length,
          deckGlass: !!view.world.root.getObjectByName("Pistas · Siete Palmas"),
          blockedParking: nearParked.filter((p) =>
            view.world.blocked(p, 1.96, 4.84),
          ).length,
          pavement:
            net.contactPlane(c, edge, {
              staticFront: 0.59,
              base: 2.6,
              track: 1.55,
            }).patches?.[0]?.material ?? "asphalt",
          ponds: view.world.root.children.filter(
            (o) => o.name === "Estanques de Juan Pablo II",
          ).length,
          devices: net.devices.edges.get(Math.abs(edge))?.length ?? 0,
          count: landmarks.length,
          triangles:
            (landmarks[0]?.geometry.attributes.position.count ?? 0) / 3,
          parked: ring
            ? view.world.parked.filter(
                (p) => Math.hypot(p.x - 45736.58, p.z - 11663.48) < 100,
              ).length
            : 0,
          blocked:
            view.world.blocked(c, 1.85, 4.4) ||
            (ring &&
              view.world.parked.some(
                (p) =>
                  Math.hypot(p.x - 45736.58, p.z - 11663.48) < 100 &&
                  view.world.blocked(p, 1.85, 4.4),
              )),
          mall: +!!view.world.root.getObjectByName(
            "Pintor Felo Monzón · Centros comerciales",
          ),
          skylight: !!view.world.sky?.map,
          road: net.way(edge)[1] || net.way(edge)[2],
          deck: net.roadHeight(c, edge),
          terrain: net.height(c.x, c.z),
          grade: net.grade(c, edge),
        };
      },
      { edge, t, look, tilt, inspection, ring, beam },
    );
    const png = await page.screenshot({
      path:
        (low
          ? ".cache/low-" + beam + "-"
          : dusk
            ? ".cache/dusk-"
            : night
              ? ".cache/night-" + hour + (rain ? "-wet-" : "-") + beam + "-"
              : fondos
                ? ".cache/fondos-" + hour + (rain ? "-wet-" : "-")
                : rain
                  ? ".cache/rain-section-"
                  : ".cache/section-") +
        edge +
        "-" +
        t +
        ".png",
    });
    if (night && !dusk && edge === -20021 && t === 0.86) {
      // Measure the rendered road patch in all four switch positions.
      // Compare display values on the same GPU, not real-world lux.
      readings[beam] = await page.evaluate(
        async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = 180;
          canvas.height = 98;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image, 603, 359, 180, 98, 0, 0, 180, 98);
          const rgba = ctx.getImageData(0, 0, 180, 98).data;
          let sum = 0;
          for (let i = 0; i < rgba.length; i += 4)
            sum +=
              0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
          return sum / (rgba.length / 4);
        },
        "data:image/png;base64," + png.toString("base64"),
      );
    }
    console.log(edge, t, data);
    assert.deepEqual(issues, []);
    if (night) {
      assert.equal(data.active, beam === "off" ? 0 : 2);
      if (Math.abs(edge) === 20021) assert.ok(data.poles >= 3);
      assert.equal(data.blocked, false);
      if (needsReference && edge === -20021 && t === 0.86) continue;
    }
    if (frontage) {
      if (beam === "exterior") {
        // Compare the same camera, cycle time, aperture and tailgate with
        // and without braking. Count increases in red in each lamp region.
        await setup.evaluate(
          async ({ view, net, vehicle }, { edge, t }) => {
            view.braking = true;
            view.render(vehicle(0, net.point(edge, t, true)), [], 1.6, true);
            await new Promise((resolve) => requestAnimationFrame(resolve));
            view.braking = false;
          },
          { edge, t },
        );
        const brighter = await page.screenshot({
          path:
            ".cache/stop-" +
            hour +
            (rain ? "-wet" : "") +
            (low ? "-low" : "") +
            ".png",
        });
        const pixels = await page.evaluate(
          async (images) => {
            const canvas = document.createElement("canvas");
            canvas.width = 1280;
            canvas.height = 720;
            const ctx = canvas.getContext("2d");
            const [a, b] = await Promise.all(
              images.map(async (src) => {
                const image = new Image();
                image.src = src;
                await image.decode();
                ctx.drawImage(image, 0, 0);
                return ctx.getImageData(0, 0, 1280, 720).data;
              }),
            );
            return [
              [531, 582, 473, 530],
              [677, 738, 473, 530],
              [593, 692, 371, 431],
            ].map(([x, X, y, Y]) => {
              let count = 0;
              for (let v = y; v < Y; v++)
                for (let u = x; u < X; u++) {
                  const i = (1280 * v + u) * 4;
                  if (b[i] - a[i] > 12 && b[i] > b[i + 1] * 1.3) count++;
                }
              return count;
            });
          },
          [png, brighter].map(
            (image) => "data:image/png;base64," + image.toString("base64"),
          ),
        );
        console.log("Freno, incremento rojo", pixels);
        assert.ok(pixels.every((x) => x > 6));
      }
      assert.equal(data.blocked, false);
      assert.equal(data.blockedParking, 0);
      assert.ok(data.mounted >= data.activeParking && data.activeParking > 10);
      if (!low) assert.ok(data.skylight);
    }
    if (patios) {
      assert.equal(data.blocked, false);
      if (Math.abs(edge) === 125047) assert.equal(data.trunks, 3);
      else if (edge === 165293) assert.equal(data.trunks, 0);
      else assert.ok(data.trunks > 12);
    }
    if (south) {
      assert.equal(data.blocked, false);
      assert.equal(data.blockedParking, 0);
      assert.equal(data.south, data.schoolDistance <= (low ? 1 : 2));
    }
    if (bends) {
      assert.equal(data.blocked, false);
      assert.ok(data.bends);
    }
    if (ramal) {
      assert.equal(data.blocked, false);
      assert.ok(data.ramal);
      if (
        rain &&
        !wind &&
        ((edge === 84836 && (t === 0.47 || t === 0.75)) ||
          (edge === 208413 && t === 0.52))
      ) {
        assert.ok(data.slabs >= 2 && data.covered > 0);
      }
      if (rain && (edge === 62398 || edge === 62445 || edge === 84837))
        assert.equal(data.covered, 0);
    }
    if (gc23) {
      assert.equal(data.blocked, false);
      assert.ok(data.gc23);
    }
    if (forecourt) {
      assert.equal(data.blocked, false);
      assert.equal(data.blockedParking, 0);
    }
    if (farinos) {
      if (inspection >= 26) assert.ok(data.walking > 0);
      assert.equal(data.blocked, false);
      assert.ok(data.signals >= 7);
    }
    if (feria || alferez) {
      assert.equal(data.blocked, false);
      assert.equal(data.blockedParking, 0);
    }
    if (mall) {
      assert.equal(data.blockedParking, 0);
      assert.equal(data.blocked, false);
      assert.equal(data.mall, edge === 165293 ? 0 : 1);
      if (edge !== 165293) {
        assert.match(data.road, /Felo Monz/);
        assert.equal(data.deckGlass, !low);
        if (edge === 19417) assert.ok(data.activeParking > 6);
      }
    }
    if (avenue) assert.equal(data.blocked, false);
    if (signals) assert.ok(data.signals >= 2 && !data.blocked);
    if (lake || calming || fondos || signals || avenue)
      assert.equal(data.blockedParking, 0);
    if (fondos) {
      assert.ok(data.trunks > 40);
      if (!low) assert.ok(data.skylight);
      if (edge === 56546 && (t === 0.34 || t === 0.36))
        assert.equal(data.walking, 1);
      assert.ok(data.poles >= 22);
      assert.match(data.road, /Fondos del Segura/);
      assert.ok(data.count === 1 && !data.blocked);
    }
    if (lake) {
      assert.equal(data.ponds, edge === 165293 ? 0 : 1);
      assert.equal(data.blocked, false);
    }
    if (calming && edge !== 165293) {
      assert.ok(data.devices > 0);
      assert.equal(data.blocked, false);
    }
    if (surface)
      assert.equal(
        data.pavement,
        {
          76410: "paving",
          201042: "cobbles",
          184757: "track",
          125047: "concrete",
          173906: "gravel",
          191428: "dirt",
          90871: "mud",
          20021: "asphalt",
        }[edge],
      );
    if (venues || park || ring) {
      assert.equal(data.count, edge === 165293 ? 0 : 1);
      if (data.count) assert.ok(data.triangles > (park ? 6500 : 15000));
      assert.equal(data.blocked, false);
    }
    if (edge === 165293) assert.ok(Math.abs(data.deck - 1351) < 6);
    if (edge === 56746 && t === 0.5) assert.ok(data.terrain > data.deck);
  }
  await setup.evaluate(({ view }) => view.destroy());
  if (night && !dusk) {
    console.log("Road", readings);
    assert.ok(readings.dipped > readings.off + 3);
    assert.ok(readings.main > readings.dipped + 0.1);
    assert.ok(readings.fog > readings.dipped + 0.1);
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
