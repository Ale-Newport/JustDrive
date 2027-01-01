import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync(".cache", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const issues = [];
try {
  const beamGPU = process.argv
    .find((s) => s.startsWith("--beam-gpu="))
    ?.split("=")[1];
  const lightGPU = process.argv.includes("--matrix-gpu")
    ? "matrices"
    : process.argv.includes("--light-gpu");
  const glassGPU = process.argv.includes("--glass-gpu");
  const shopGPU = process.argv
    .find((s) => s.startsWith("--shop-gpu="))
    ?.slice("--shop-gpu=".length);
  if (shopGPU !== undefined)
    assert.ok(
      (shopGPU === "identity" || /^\.cache\/[a-zA-Z0-9_-]+$/.test(shopGPU)) &&
        process.argv.includes("--mall") &&
        !process.argv.includes("--low") &&
        process.argv.slice(2).some((s) => !s.startsWith("--")),
      "Indica --mall --shop-gpu=.cache/directorio y una vista de la galería",
    );
  if (glassGPU || lightGPU || beamGPU !== undefined)
    assert.ok(
      !shopGPU &&
        [lightGPU, glassGPU, beamGPU !== undefined].filter(Boolean).length ===
          1 &&
        (beamGPU === undefined || ["identity", "off"].includes(beamGPU)) &&
        !process.argv.includes("--low") &&
        process.argv.slice(2).some((s) => !s.startsWith("--")),
      "Indica una vista en Alta y una sola prueba de GPU",
    );
  const page = await browser.newPage({
    viewport:
      shopGPU || glassGPU || lightGPU || beamGPU
        ? { width: 1920, height: 1080 }
        : { width: 1360, height: 808 },
  });
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const url = "http://127.0.0.1:5173/";
  await page.route(url, (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<link rel="icon" href="data:,"><style>body{margin:0}#view{display:block;width:100vw;height:100vh}</style><body><div id="sim"></div><div hidden><canvas id="mini"></canvas><div id="streetNow"></div><div id="nav"></div></div></body>',
    }),
  );
  await page.goto(url);
  const school = process.argv.includes("--saramago");
  const avenue = process.argv.includes("--avenue");
  const mall = process.argv.includes("--mall");
  const junction = process.argv.includes("--alferez");
  const feria = process.argv.includes("--feria");
  const central = process.argv.includes("--central");
  const low = process.argv.includes("--low"),
    rain = process.argv.includes("--rain"),
    dusk = process.argv.includes("--dusk"),
    night = process.argv.includes("--night");
  const draw = await page.evaluateHandle(
    async ({
      low,
      rain,
      dusk,
      night,
      central,
      feria,
      junction,
      mall,
      avenue,
      school,
      motion,
      shopGPU,
      glassGPU,
      lightGPU,
      beamGPU,
    }) => {
      const { load } = await import("/core/network.ts");
      const { vehicle, cars, advance, gearRPM } =
        await import("/core/vehicle.ts");
      const { View } = await import("/apps/web/view.ts");
      const { settings } = await import("/apps/web/state.ts");
      const { FreeCamera } = await import("/apps/web/free-camera.ts");
      const { paradaLane } = await import("/core/parada.ts");
      const { doblePoint } = await import("/core/diego-norte.ts");
      const { diegoPoint, diegoLane } = await import("/core/diego.ts");
      const { sackPoint, sackLane } = await import("/core/fondo-saco.ts");
      const { hillPoint, courtPoint } = await import("/core/graderio.ts");
      const {
        homeSite,
        northStrokes,
        southLane,
        homeStrokes,
        homeDrains,
        centralStrokes,
        centralBlue,
        centralDrains,
      } = await import("/core/home.ts");
      const {
        at,
        central: signal,
        signalMarks,
      } = await import("/core/lights.ts");
      const { paint } = await import("/core/surface.ts");
      const { approaches, radial, feriaMarks } = await import("/core/feria.ts");
      const {
        alferez,
        alferezMarks,
        alferezGrates,
        northAxis,
        southAxis,
        westAxis,
        eastAxis,
      } = await import("/core/alferez.ts");
      const { frame } = await import("/core/light-frame.ts");
      const net = await load();
      const {
        boulevards: roads,
        mallLocal,
        mallMarks,
        mallGrates,
      } = await import("/core/mall.ts");
      const {
        avenues,
        avenueStrokes,
        approachStrokes,
        lampReach,
        avenueDrains,
        avenueOrigin,
        crossSection,
      } = await import("/core/avenue.ts");
      const { paseoAxis, paseoPoint, paseoBenches } =
        await import("/core/paseo.ts");
      const { riseLane, riseAxis, riseRow, riseRims } =
        await import("/core/pirez-rise.ts");
      const { court, courtLane, courtCars, fenceLine } =
        await import("/core/pirez-court.ts");
      const { pirez, pirezRow } = await import("/core/pirez.ts");
      const {
        palmCars,
        palmRow,
        palmAxis,
        palmLane,
        palmPoint,
        palmHalfWidth,
        palmRims,
        palmStart,
        palmEnd,
      } = await import("/core/palm-crossing.ts");
      const { albahaca, schoolStrokes, schoolDrains, schoolRows } =
        await import("/core/saramago.ts");
      const {
        terracePoint,
        terraceAxis,
        terraceCars,
        terraceLane,
        terraceEnd,
        terraceRims,
      } = await import("/core/alferez-terrace.ts");
      const { forkPoint, forkSite, forkLane, spurLane, forkMarks, forkGrates } =
        await import("/core/pirez-fork.ts");
      const {
        northSite,
        northRow,
        northPoint,
        northEdge,
        northDivider,
        northStopGap,
      } = await import("/core/norte-frame.ts");
      const { northCars, northPin, northMarks, northGrates } =
        await import("/core/alferez-norte.ts");
      const { mouthMarks, mouthGrates, mouthCars, mouthEdge } =
        await import("/core/alferez-mouth.ts");
      const { radialArms } = await import("/core/radiales.ts");
      await net.loadSurface();
      const view = new View(net, {
        ...settings,
        quality: low ? 0 : 2,
        weather: rain ? 2 : 0,
        water: rain ? 3 : 0,
        solarDate: "2026-07-12",
        hour: dusk ? 20 : night ? 22 : 14,
        minute: dusk ? 52 : settings.minute,
      });
      return async ([name, u, mode, eye, target, arm]) => {
        const a =
          junction || mall || avenue || school ? undefined : approaches[arm];
        const road = mall ? roads[arm < 8 ? arm >> 1 : arm - 8] : undefined;
        const track = avenue
          ? avenues[arm < 8 ? arm >> 2 : arm < 10 ? arm - 8 : (arm - 10) >> 1]
          : undefined;
        const onBend = school && arm >= 7;
        const sideStreet = school && arm >= 4;
        const row = school
          ? arm === 24
            ? northRow
            : arm === 12
              ? palmRow
              : arm === 9
                ? riseRow
                : arm === 4
                  ? pirezRow
                  : schoolRows[arm]
          : arm < 8
            ? track?.rows[arm % 4]
            : avenue && arm >= 10
              ? track.ends[arm % 2]
              : undefined;
        const mid = row ? (row.lo + row.hi) / 2 : 0;
        const paseo = avenue && name.startsWith("paseo");
        const orbit = paseo && name.startsWith("paseoOrbit");
        const yieldView = school && name.startsWith("yield");
        const branch =
          avenue && name.startsWith("paseoArm")
            ? radialArms[Number(name.at(-1))]
            : undefined;
        const local = branch
          ? branch.site
          : yieldView
            ? terraceAxis
            : paseo
              ? paseoAxis
              : school
                ? arm >= 21
                  ? at(mid, 0, northSite)
                  : arm >= 17
                    ? forkSite
                    : arm >= 12
                      ? at(mid, 0, palmAxis)
                      : arm === 9
                        ? at(mid, 0, riseAxis)
                        : arm >= 10
                          ? { x: 46000, z: 10700, yaw: 0 }
                          : onBend
                            ? court
                            : at(mid, 0, sideStreet ? pirez : albahaca)
                : avenue
                  ? at(mid, 0, track.site)
                  : mall
                    ? arm < 8
                      ? road.crossings[arm % 2]
                      : road
                    : junction
                      ? [
                          ...alferez.stripes,
                          northAxis,
                          southAxis,
                          westAxis,
                          eastAxis,
                        ][arm]
                      : null;
        const diego = school && name.startsWith("diego");
        const giro = diego && name.startsWith("diegoGiro");
        const pilar = diego && name.startsWith("diegoPilar");
        const { pilarPoint } = await import("/core/pilar.ts");
        const pen = diego && name.startsWith("diegoPen");
        const doble = pen || giro || (diego && name.startsWith("diegoDoble"));
        const { valeriano } = await import("/core/valeriano.ts");
        const { profesorPoint } = await import("/core/profesor-road.ts");
        const { archAxis } = await import("/core/archivero.ts");
        const { ojedaPoint } = await import("/core/ojeda.ts");
        const { gregorioPoint } = await import("/core/gregorio.ts");
        const { mimosaAxis } = await import("/core/mimosa.ts");
        const { acaciaAxis } = await import("/core/acacia.ts");
        const { cocoteroCentre } = await import("/core/cocotero.ts");
        const mimosa = name.startsWith("diegoPilarMimosa");
        const juan = name.startsWith("diegoPilarJuan");
        const { juanRoads } = await import("/core/juan-carlos.ts");
        const surveyEdge = name.startsWith("salidaGuillermo")
          ? -19712
          : name === "unionHoya"
            ? 26560
            : name === "unionLomo"
              ? 20941
              : {
                  unionHoyaSur: 26554,
                  rebajeHoya: 26555,
                  rebajeHoyaNorte: 26556,
                  aparcamientoHoya: 26556,
                  solarHoya: 26556,
                }[name];
        const pointAt = (u, q) =>
          surveyEdge
            ? at(u, q, net.point(surveyEdge, surveyEdge > 0 ? 1 : 0, true))
            : pointDistrict(u, q);
        const pointDistrict = (u, q) =>
          juan
            ? at(
                u,
                q,
                juanRoads[Number(name.startsWith("diegoPilarJuan404"))].axis,
              )
            : mimosa
              ? at(u, q, mimosaAxis)
              : name.startsWith("diegoPilarAcacia")
                ? at(u, q, acaciaAxis)
                : name.startsWith("diegoPilarIsleta")
                  ? at(u, q, cocoteroCentre)
                  : name.startsWith("diegoPilarOjeda")
                    ? { ...ojedaPoint(u, q), yaw: 0 }
                    : name.startsWith("diegoPilarGregorio")
                      ? { ...gregorioPoint(u, q), yaw: 0 }
                      : name.startsWith("diegoPilarRingPaseo")
                        ? at(u, q, archAxis)
                        : /^diegoPilarRing[A-Z]/.test(name)
                          ? { ...profesorPoint(u, q), yaw: 0 }
                          : pilar
                            ? pilarPoint(u, q)
                            : name.startsWith("paseoFront")
                              ? {
                                  x: valeriano.x + u,
                                  z: valeriano.z + q,
                                  yaw: 0,
                                }
                              : doble
                                ? doblePoint(u, q)
                                : diego
                                  ? diegoPoint(u, q)
                                  : school && name.startsWith("sack")
                                    ? sackPoint(u, q)
                                    : school && name.startsWith("hill")
                                      ? hillPoint(u, q)
                                      : school && name.startsWith("pitch")
                                        ? courtPoint(u, q)
                                        : local
                                          ? at(u, q, local)
                                          : a
                                            ? radial(a, u, q)
                                            : at(
                                                u,
                                                q,
                                                central || feria
                                                  ? signal
                                                  : homeSite,
                                              );
        const site = branch
            ? at(u, -branch.legs[0].lane, branch.site)
            : pilar
              ? net.point(
                  u,
                  u === 56668
                    ? 0.84
                    : u === 56609
                      ? 0.27
                      : u === 224665
                        ? 0.57
                        : u === 56607
                          ? 0.42
                          : 0.28,
                  true,
                )
              : pen
                ? name === "diegoPenStop"
                  ? net.point(56637, 0.74, true)
                  : u > 485
                    ? net.point(-56606, 0.26, true)
                    : u < 433
                      ? net.point(56602, 0.21, true)
                      : net.point(56604, 0.4, true)
                : giro
                  ? u > 380
                    ? net.point(-56601, 0.4, true)
                    : u < 338
                      ? net.point(56600, 0.15, true)
                      : net.point(-56600, 0.5, true)
                  : doble
                    ? name === "diegoDobleWest"
                      ? net.point(56713, 0.46, true)
                      : u > 250
                        ? net.point(-56598, 0.19, true)
                        : net.point(56596, 0.77, true)
                    : diego
                      ? u > 148.5
                        ? net.point(
                            -56595,
                            1 - (u - 148.502) / net.len(56595),
                            true,
                          )
                        : (u > 42.5 ? paradaLane : diegoLane)(
                            u,
                            name.startsWith("diegoNorth") ? -1 : 1,
                          )
                      : school && name.startsWith("sack")
                        ? sackLane(u, name.startsWith("sackOut") ? -1 : 1)
                        : school && arm >= 21
                          ? arm === 23
                            ? terraceLane(u, -1)
                            : u >= 0
                              ? net.point(
                                  arm === 22 ? -56416 : 56416,
                                  arm === 22
                                    ? 1 - u / net.len(56416)
                                    : u / net.len(56416),
                                  true,
                                )
                              : net.point(56414, 0.78, true)
                          : school && arm >= 17
                            ? arm === 20
                              ? terraceLane(u, 1)
                              : arm === 19
                                ? spurLane(u, 1)
                                : forkLane(u, arm === 18 ? -1 : 1)
                            : school && arm >= 15
                              ? terraceLane(u, arm === 15 ? 1 : -1)
                              : school && arm >= 12
                                ? palmLane(u, arm === 14 ? -1 : 1)
                                : school && arm >= 9
                                  ? riseLane(u, arm === 11 ? -1 : 1)
                                  : onBend
                                    ? courtLane(u, arm === 7 ? 1 : -1)
                                    : school && name === "approach"
                                      ? net.point(222418, 0.1, true)
                                      : school
                                        ? sideStreet
                                          ? at(
                                              mid + u,
                                              arm === 5 ? -1.56 : 1.56,
                                              pirez,
                                            )
                                          : at(
                                              mid + u,
                                              arm === 3 ? -1.7 : 2.3,
                                              albahaca,
                                            )
                                        : avenue
                                          ? at(
                                              mid + u,
                                              crossSection(track, mid + u).main,
                                              track.site,
                                            )
                                          : mall
                                            ? at(
                                                arm < 8 && arm % 2
                                                  ? road.length - u
                                                  : u,
                                                1.56,
                                                road,
                                              )
                                            : local
                                              ? at(
                                                  u,
                                                  1.56,
                                                  [northAxis, southAxis][arm] ??
                                                    local,
                                                )
                                              : pointAt(
                                                  u,
                                                  a
                                                    ? a.axis - 1.56
                                                    : central || feria
                                                      ? 1.56
                                                      : southLane(u),
                                                ),
          edge = surveyEdge ?? net.nearest(site, 8).edge;
        const c = vehicle(0, {
          ...site,
          yaw:
            diego || (school && name.startsWith("sack"))
              ? site.yaw
              : branch
                ? branch.site.yaw + Math.PI
                : onBend
                  ? site.yaw
                  : school
                    ? sideStreet
                      ? pirez.yaw + (arm === 5 ? Math.PI : 0)
                      : albahaca.yaw + (arm === 3 ? Math.PI : 0)
                    : avenue
                      ? track.site.yaw + Math.atan(track.slope)
                      : mall
                        ? road.yaw
                        : a
                          ? a.yaw + Math.PI
                          : net.segment(edge).yaw,
        });
        view.mode = mode;
        view.edge = edge;
        view.look = 0;
        view.free = undefined;
        if (edge === 26556) {
          view.world.districtHour = night ? 22 : 18;
          view.world.crowdLevel = 3;
        }
        await view.world.update(c);
        advance(
          c,
          { gas: 0, steer: 0, brake: 1, hand: false, clutch: 1 },
          net.contactPlane(c, edge, cars[0]),
          rain,
        );
        if (eye) {
          const point = ([u, q, h]) => {
            const p = pointAt(u, q);
            return { ...p, y: net.height(p.x, p.z) + h };
          };
          const p = point(eye),
            t = point(target);
          view.free = Object.assign(new FreeCamera(homeSite.yaw), {
            x: p.x - c.x,
            z: p.z - c.z,
            height: eye[2],
            yaw: Math.atan2(t.z - p.z, t.x - p.x),
            pitch: Math.atan2(t.y - p.y, Math.hypot(t.x - p.x, t.z - p.z)),
          });
        }
        if (school) {
          view.world.avenueWalkers = [];
          if (name.startsWith("link")) {
            const { SchoolCrossings } =
              await import("/core/school-crossings.ts");
            const steps = new SchoolCrossings();
            const down = name.endsWith("Down");
            const observer = down ? palmLane(-34, 1) : riseLane(74, 1);
            // Follow one walker from the pavement to the middle of the flight.
            for (let j = 0; j <= 32 * 30; j++) {
              steps.tick(j / 30, observer, [], []);
              if (
                steps.walkers.some(
                  (p) => p.steps && Math.abs(p.steps.fraction - 0.51) < 0.004,
                )
              )
                break;
            }
            if (!steps.walkers.some((p) => p.steps && p.steps.up !== down))
              throw Error("Falta peatón en la escalera");
            view.world.avenueWalkers = steps.walkers;
          }
          if (name === "northWalker") {
            const { SchoolCrossings } =
              await import("/core/school-crossings.ts");
            const people = new SchoolCrossings();
            for (const t of [0, 4, 5, 8.34]) people.tick(t, c, [], []);
            if (!people.northOccupied) throw Error("Falta peatón al norte");
            view.world.avenueWalkers = people.walkers;
          }
          if (name === "walkUp") {
            const { SchoolCrossings } =
              await import("/core/school-crossings.ts");
            const people = new SchoolCrossings();
            for (const t of [0, 4, 5, 8.35]) people.tick(t, c, [], []);
            if (
              !people.walkers.some(
                (p) => p.walking && Math.abs(frame(p, riseAxis).u - 1) < 0.01,
              )
            )
              throw Error("Sin peatón en la subida");
            view.world.avenueWalkers = people.walkers;
          }
          if (name === "walk" || name === "walkG") {
            const { SchoolCrossings } =
              await import("/core/school-crossings.ts");
            const people = new SchoolCrossings();
            for (const t of name === "walkG" ? [0, 5, 6, 9.5] : [0, 3, 4, 9.76])
              people.tick(t, c, [], []);
            if (!people.walkers[name === "walkG" ? 1 : 0]?.walking)
              throw Error("Sin peatón en Albahaca");
            view.world.avenueWalkers = people.walkers;
          }
        }
        let actors = [],
          service;
        const crossingCar = {
          diegoPilarDonanteLeft: [56607, 0.35],
          diegoPilarDonanteAdvance: [56607, 0.35],
          diegoPilarDonanteMerge: [76363, 0.35],
          diegoPilarDonanteExit: [56608, 0.23],
        }[name];
        if (crossingCar) {
          const [edge, t] = crossingCar;
          actors = [
            {
              ...net.point(edge, t, true),
              edge,
              t,
              slot: 0,
              v: 4.3,
              indicator: 0,
              braking: false,
            },
          ];
        }

        if (/^diegoPilarPasillo(Interior|Exterior|Cruce)$/.test(name)) {
          const { SchoolCrossings } = await import("/core/school-crossings.ts");
          const { parkingWalks } = await import("/core/guillermo-parking.ts");
          const sim = new SchoolCrossings();
          const [outer, inner] = parkingWalks;
          const observer = at(12, 0, outer.axis);
          const link = name.endsWith("Cruce");
          const node = name.endsWith("Exterior") ? outer.node : inner.node;
          for (let n = 0; n < 22 * 30; n++) {
            sim.tick(n / 30, observer, [], []);
            const person = sim.walkers.find((p) =>
              link ? p.leg?.footway === node : p.crossingNode === node,
            );
            if (!person || person.progress < 0.46) continue;
            if (
              !person.walking ||
              sim.requested.has(node) === link ||
              sim.reinaOccupied.has(node) === link
            )
              throw Error("Fase incorrecta en los pasillos");
            view.world.avenueWalkers = [person];
            service = {
              node,
              link,
              style: person.style,
              time: n / 30,
              progress: person.progress,
            };
            break;
          }
          if (!service) throw Error("Falta el peatón de los pasillos");
        }
        if (name.startsWith("diegoPilarOjeda") && !name.endsWith("Plan")) {
          const { Traffic } = await import("/core/traffic.ts");
          const { ojedaEntries, ojedaExits, ojedaRoute } =
            await import("/core/ojeda-lanes.ts");
          const tr = new Traffic(net, 0, 85, rain);
          const observer = { ...ojedaPoint(0, 0), yaw: 0, index: 0, v: 0 };
          for (const [i, entry] of ojedaEntries.entries()) {
            const lane = ojedaRoute(net, entry, ojedaExits[i]);
            const t = 0;
            tr.agents.push({
              ...lane.edges[0].position(t),
              t,
              lane,
              slot: [2, 4, 0, 7, 5][i],
              edge: entry,
              v: 3.3,
              indicator: 0,
              braking: false,
              next: 0,
              target: 0.93,
              done: false,
              wait: 0,
            });
          }
          const duration =
            name.endsWith("Sur") || name.endsWith("Norte")
              ? 7
              : name.endsWith("Manzanilla")
                ? 10
                : 12;
          for (let n = 0; n < duration * 30; n++) {
            tr.school.tick(n / 30, observer, tr.agents, []);
            tr.tick(1 / 30, n / 30, observer);
          }
          actors = tr.participants;
          if (actors.length !== 4)
            throw Error("Faltan turismos en Domingo Rodríguez Ojeda");
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            speeds: actors.map((a) => a.v),
            walkers: tr.school.walkers.map((w) => w.crossingNode),
          };
        }
        if (name.startsWith("diegoPilarGregorio") && !name.endsWith("Plan")) {
          const { Traffic } = await import("/core/traffic.ts");
          const { gregorioEntries, gregorioExits, gregorioRoute } =
            await import("/core/gregorio-lanes.ts");
          const tr = new Traffic(net, 0, 85, rain);
          const observer = { ...gregorioPoint(0, 0), yaw: 0, index: 0, v: 0 };
          for (const [i, entry] of gregorioEntries.entries()) {
            const lane = gregorioRoute(net, entry, gregorioExits[i]);
            const t = i === 2 ? 92 / lane.edges[0].length : 0;
            tr.agents.push({
              ...lane.edges[0].position(t),
              t,
              lane,
              slot: [2, 4, 0, 7, 5][i],
              edge: entry,
              v: 3.3,
              indicator: 0,
              braking: false,
              next: 0,
              target: 0.93,
              done: false,
              wait: 0,
            });
          }
          const duration =
            name.endsWith("Sur") || name.endsWith("Norte")
              ? 7
              : name.endsWith("Manzanilla")
                ? 10
                : 12;
          for (let n = 0; n < duration * 30; n++) {
            tr.school.tick(n / 30, observer, tr.agents, []);
            tr.tick(1 / 30, n / 30, observer);
          }
          actors = tr.participants;
          if (actors.length !== 5)
            throw Error("Faltan turismos en Gregorio Toledo");
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            speeds: actors.map((a) => a.v),
            walkers: tr.school.walkers.map((w) => w.crossingNode),
          };
        }
        if (mall) {
          view.world.avenueWalkers = [];
          if (name.startsWith("spray")) {
            actors = [
              {
                ...at(-6, 1.56, local),
                edge,
                bus: -1,
                v: 8.9,
                travel: 0,
                indicator: 0,
                braking: false,
                doors: 0,
                kneel: 0,
                steer: 0,
                roll: 0,
                pitch: 0,
                dwell: 0,
              },
            ];
            service = { drops: [] };
          }
          if (name.startsWith("coach")) {
            const { AvenueCrossings } =
              await import("/core/avenue-crossings.ts");
            const { hullDistance, trafficModel } =
              await import("/core/contact.ts");
            const { busBody } = await import("/core/bus-body.ts");
            const { coachSight } = await import("/core/walk-motion.ts");
            const paired = name.startsWith("coachPair");
            const sim = new AvenueCrossings("mall", paired);
            const axis = roads[0],
              row = axis.crossings[1],
              station = frame(row, axis).u;
            const observer = at(24, 0, row);
            const bus = {
              ...at(station + (name === "coachTail" ? 8.6 : -8.6), 2.06, axis),
              edge,
              bus: -1,
              v: 0,
              indicator: 0,
              braking: true,
              doors: 0,
              kneel: 0,
              travel: 0,
              steer: 0,
              roll: 0,
              pitch: 0,
              dwell: 0,
            };
            let person,
              car,
              hidden = false,
              closest = Infinity;
            const end = name.endsWith("Clear")
              ? 267
              : name === "coachBlind"
                ? 124
                : 186;
            const passing = name !== "coachLook" && name !== "coachTail";
            for (let n = 0; n <= end; n++) {
              const t = n / 30;
              car = {
                ...at(station + 6.6 * (t - 6.92), -1.6, axis),
                slot: 4,
                v: 6.6,
                edge,
                t: 0,
                indicator: 0,
                braking: false,
              };
              sim.tick(t, observer, passing ? [car] : [], [bus], () => true);
              person = sim.walkers.find((p) => p.style === 3);
              if (!person) continue;
              hidden ||= !!coachSight(person, bus, name === "coachTail");
              const size = { length: 0.58, width: 0.58 };
              closest = Math.min(
                closest,
                hullDistance(person, size, bus, busBody),
                passing
                  ? hullDistance(
                      person,
                      size,
                      car,
                      cars[trafficModel(car.slot)],
                    )
                  : Infinity,
              );
            }
            if (
              !hidden ||
              !person?.leg ||
              !sim.requested.has(row.node) ||
              closest < 0.48 ||
              person.walking !==
                (name.endsWith("Clear") || name === "coachBlind")
            )
              throw Error(JSON.stringify({ name, hidden, person, closest }));
            if (paired) {
              const second = sim.walkers.find((p) => p.style === 7);
              if (
                !second ||
                second.walking !== person.walking ||
                Math.hypot(person.x - second.x, person.z - second.z) < 1
              )
                throw Error("Falta la segunda persona en Felo");
            }
            actors = passing ? [bus, car] : [bus];
            view.world.avenueWalkers = sim.walkers;
            service = {
              hidden,
              progress: person.progress,
              gaze: person.leg.gaze,
              pace: person.leg.pace,
              closest,
            };
          }
          if (name.startsWith("pause")) {
            const { AvenueCrossings } =
              await import("/core/avenue-crossings.ts");
            const { hullDistance, trafficModel } =
              await import("/core/contact.ts");
            const sim = new AvenueCrossings("mall");
            const axis = roads[0],
              row = axis.crossings[1],
              station = frame(row, axis).u;
            const observer = at(24, 0, row);
            const slot = 2;
            let start, person, driver;
            let closest = Infinity;
            for (let n = 0; n < 330; n++) {
              const t = n / 30;
              const elapsed = start === undefined ? 0 : t - start;
              if (start !== undefined)
                driver = {
                  ...at(station - 13 + 7 * elapsed, 1.52, axis),
                  slot,
                  v: 7,
                  edge,
                  t: 0,
                  indicator: 0,
                  braking: false,
                };
              sim.tick(t, observer, driver ? [driver] : [], [], () => true);
              person = sim.walkers.find((p) => p.style === 3);
              if (!person) continue;
              if (person.progress > 0.143 && start === undefined) start = t;
              if (!driver) continue;
              closest = Math.min(
                closest,
                hullDistance(
                  person,
                  { length: 0.58, width: 0.58 },
                  driver,
                  cars[trafficModel(slot)],
                ),
              );
              if (elapsed >= (name === "pauseClear" ? 3.44 : 1.41)) break;
            }
            if (
              !driver ||
              !person?.leg ||
              person.walking !== (name === "pauseClear") ||
              !sim.requested.has(row.node) ||
              closest < 0.48
            )
              throw Error(JSON.stringify({ driver, person, closest }));
            actors = [driver];
            view.world.avenueWalkers = sim.walkers;
            service = {
              progress: person.progress,
              pace: person.leg.pace,
              gaze: person.leg.gaze,
              closest,
            };
          }
        }

        if (yieldView) {
          const { Traffic } = await import("/core/traffic.ts");
          const { meetingDriver, serviceStraight } =
            await import("/core/terrace-meeting.ts");
          const { bodyCenter, hullDistance, trafficModel } =
            await import("/core/contact.ts");
          const tr = new Traffic(net, 1, 37, rain);
          const dir = arm === 15 ? 1 : -1;
          const road = -dir * serviceStraight;
          const retreat = name.includes("Back");
          const start = retreat
            ? dir === 1
              ? 85.5
              : 90.5
            : dir === 1
              ? 74
              : 102;
          const other = meetingDriver(net, {
            edge: road,
            t: (dir === 1 ? start : terraceEnd - start) / terraceEnd,
          });
          tr.agents.push(other);
          const size = cars[trafficModel(other.slot)];
          const seconds = retreat
            ? name.includes("Held")
              ? 22
              : rain
                ? 14
                : 12
            : name.includes("Approach")
              ? 3.5
              : 9;
          for (let n = 0; n < 30 * seconds; n++) {
            tr.tick(1 / 30, n / 30, terraceLane(start, dir), road);
            if (view.world.blocked(other, size.width, size.length))
              throw Error("Vehículo dentro del muro");
          }
          const gap = hullDistance(
            bodyCenter(c, cars[0]),
            cars[0],
            other,
            size,
          );
          if (!other.pullIn || gap < 0.24 || (seconds === 9 && other.v > 0.01))
            throw Error("Encuentro sin espacio");
          actors = tr.participants;
          if (
            retreat &&
            ((seconds === 22 && !other.pullIn.retreat.parked) ||
              (seconds < 22 && (!other.reversing || other.v >= 0)))
          )
            throw Error("Falta retirada");
          service = {
            gap,
            braking: other.braking,
            reversing: other.reversing,
            indicator: other.indicator,
            speed: other.v,
          };
        }
        if (
          name.startsWith("diegoMiniBus") ||
          name.startsWith("diegoMiniWait")
        ) {
          const { Traffic } = await import("/core/traffic.ts");
          const { line24 } = await import("/core/transit.ts");
          const tr = new Traffic(net, 1, 1, rain);
          const observer = diegoPoint(130, -27);
          tr.service.populate(observer, []);
          const wait = name.startsWith("diegoMiniWait");
          if (wait) tr.school.tick(-5, observer, [], []);
          for (let j = 0; j <= (wait ? 176 : 246); j++)
            tr.tick(1 / 30, j / 30, observer);
          const a = tr.service.actors.find((p) => p.bus === line24);
          if (
            !a ||
            (wait && (!tr.school.miniOccupied || a.v !== 0)) ||
            (!wait && a.v < 2)
          )
            throw Error("Falta la 24 en la miniglorieta");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = { line: 24, speed: a.v, braking: a.braking };
        }
        if (diego && name.startsWith("diegoBus")) {
          const { Traffic } = await import("/core/traffic.ts");
          const { line24 } = await import("/core/transit.ts");
          const tr = new Traffic(net, 1, 1, rain);
          const observer = diegoPoint(76, 15);
          tr.service.populate(observer, []);
          const leave = name === "diegoBusLeaving";
          for (
            let j = 0;
            j <= (leave ? 726 : name === "diegoBusWalk" ? 284 : 371);
            j++
          )
            tr.tick(1 / 30, j / 30, observer);
          const a = tr.service.actors.find((p) => p.bus === line24);
          if (
            !a ||
            (leave
              ? a.indicator !== -1
              : name === "diegoBusWalk"
                ? !tr.school.paradaOccupied
                : a.platform !== 74 || a.doors !== 1)
          )
            throw Error("Falta servicio de la 24");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            line: 24,
            indicator: a.indicator,
            speed: a.v,
            doors: a.doors,
            kneel: a.kneel,
            platform: a.platform,
          };
        }
        if (
          doble &&
          ["diegoDobleWait", "diegoDobleAisle", "diegoDobleRefuge"].includes(
            name,
          )
        ) {
          const { Traffic } = await import("/core/traffic.ts");
          const tr = new Traffic(net, 1, 1, rain);
          const observer = doblePoint(
            256,
            name === "diegoDobleAisle" ? -24 : 16,
          );
          tr.school.tick(-3, observer, [], []);
          for (const edge of [56597, -56598, 56713]) {
            if ((edge === 56713) !== (name === "diegoDobleAisle")) continue;
            const t = 1 - (edge === 56597 ? 17 : 31) / net.len(edge);
            tr.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              next: 0,
              slot: tr.agents.length,
              v: edge === 56597 ? 4 : 6.8,
              target: 0.91,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          }
          for (let j = 0; j <= (name === "diegoDobleRefuge" ? 406 : 241); j++)
            tr.tick(1 / 30, j / 30, observer);
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            velocity: actors.map((a) => a.v),
            progress: tr.school.walkers[0]?.progress,
          };
          if (!service.progress || actors.some((a) => a.v > 0.12))
            throw Error(
              "Falta la espera en el paso doble " + JSON.stringify(service),
            );
        }
        if (
          giro &&
          [
            "diegoGiroBus",
            "diegoGiroStop",
            "diegoGiroTurn",
            "diegoGiroDeck",
            "diegoGiroWait",
          ].includes(name)
        ) {
          const { Traffic } = await import("/core/traffic.ts");
          const { line24 } = await import("/core/transit.ts");
          const tr = new Traffic(net, 1, 1, rain);
          const observer = doblePoint(351, 17);
          tr.service.populate(observer, []);
          const edge = -56600,
            t = 0.18;
          tr.agents.push({
            ...net.point(edge, t, true),
            edge,
            t,
            next: 56712,
            slot: 1,
            v: 4,
            target: 0.89,
            done: false,
            braking: false,
            wait: 0,
            indicator: 0,
          });
          for (let j = 0; j <= 277; j++) tr.tick(1 / 30, j / 30, observer);
          const bus = tr.service.actors.find((a) => a.bus === line24);
          if (
            !tr.school.giroOccupied ||
            bus?.platform !== 76 ||
            bus.doors !== 1 ||
            tr.agents[0].edge !== 56712
          )
            throw Error(
              "Falta el servicio de la 76 o la entrada al aparcamiento",
            );
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            line: 24,
            stop: bus.platform,
            speed: bus.v,
            progress: tr.school.walkers[0].progress,
          };
        }
        if (name.startsWith("diegoDobleBus")) {
          const { Traffic } = await import("/core/traffic.ts");
          const { line24 } = await import("/core/transit.ts");
          const tr = new Traffic(net, 1, 1, rain);
          const observer = doblePoint(256, 16);
          tr.service.populate(observer, []);
          for (let j = 0; j <= 334; j++) tr.tick(1 / 30, j / 30, observer);
          const bus = tr.service.actors.find((a) => a.bus === line24);
          if (!tr.school.dobleOccupied || !bus || bus.v > 0.01)
            throw Error("La línea 24 no se detuvo");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            line: 24,
            speed: bus.v,
            progress: tr.school.walkers[0].progress,
          };
        }
        if (diego && name.startsWith("diegoWait")) {
          const { Traffic } = await import("/core/traffic.ts");
          const tr = new Traffic(net, 1, 1, rain);
          const observer = diegoPoint(0, -16);
          tr.school.tick(-4, observer, [], []);
          for (const dir of [-1, 1]) {
            const edge = dir > 0 ? 56588 : -56591,
              next = dir > 0 ? 56589 : -56590;
            for (const station of [32, 41]) {
              const t = 1 - (station - net.len(next)) / net.len(edge);
              tr.agents.push({
                ...net.point(edge, t, true),
                edge,
                t,
                next,
                slot: tr.agents.length,
                v: 7,
                target: 0.91,
                indicator: 0,
                braking: false,
                wait: 0,
                done: false,
              });
            }
          }
          for (let j = 0; j <= 286; j++) tr.tick(1 / 30, j / 30, observer);
          if (
            !tr.school.diegoOccupied ||
            tr.agents.length !== 4 ||
            tr.agents.some((a) => a.v > 0.12)
          )
            throw Error(
              "Falta la cola del colegio " + tr.agents.map((a) => a.v),
            );
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            velocity: tr.agents.map((a) => a.v),
            progress: tr.school.walkers[0].progress,
          };
        }
        if (school && /^diegoPilarWalk(West|Side|High)$/.test(name)) {
          const { Traffic } = await import("/core/traffic.ts");
          const { westWalk } = await import("/core/pilar-west.ts");
          const tr = new Traffic(net, 1, 527, rain),
            p = { ...pilarPoint(-85, 12), index: 10, v: 0 };
          tr.school.tick(-3, p, [], []);
          for (const [edge, t, next] of [
            [224660, 0.61, 224661],
            [-224663, 0.125, -224662],
          ]) {
            tr.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              next,
              v: 7,
              slot: tr.agents.length,
              target: 0.91,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          }
          for (let n = 0; n <= 213; n++) tr.tick(1 / 30, n / 30, p, 0);
          const person = tr.school.walkers.find(
            (p) => p.crossingNode === westWalk.node,
          );
          if (
            !person?.walking ||
            tr.agents.length !== 2 ||
            tr.agents.some((a) => a.v > 0.03)
          )
            throw Error("Falta la doble cesión en Virgen del Pilar");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            progress: person.progress,
            velocity: tr.agents.map((a) => a.v),
          };
        }

        if (school && /^diegoPilarBarry(Wait|Clear|Watch)$/.test(name)) {
          const { SchoolCrossings } = await import("/core/school-crossings.ts");
          const { barryWalks } = await import("/core/barry.ts");
          const { hullDistance, trafficModel } =
            await import("/core/contact.ts");
          const row = barryWalks[0],
            observer = pilarPoint(-274, -27);
          const school = new SchoolCrossings();
          const slot = 1;
          let start, person, driver;
          let closest = Infinity;
          // Introduce a non-yielding vehicle after the walker has left
          // the kerb. Reproduce the same moment from two viewpoints.
          for (let n = 0; n < 550; n++) {
            const t = n / 30;
            const elapsed = start === undefined ? 0 : t - start;
            if (start !== undefined)
              driver = {
                ...at(row.u - 13 + 7 * elapsed, 1.56, row.axis),
                slot,
                v: 7,
                edge: 89703,
                t: 0,
                indicator: 0,
                braking: false,
              };
            school.tick(t, observer, driver ? [driver] : [], []);
            person = school.walkers.find((p) => p.crossingNode === row.node);
            if (!person) continue;
            if (person.progress > 0.139 && start === undefined) start = t;
            if (!driver) continue;
            closest = Math.min(
              closest,
              hullDistance(
                person,
                { length: 0.58, width: 0.58 },
                driver,
                cars[trafficModel(slot)],
              ),
            );
            if (elapsed >= (name.endsWith("Clear") ? 3.5 : 1.39)) break;
          }
          if (
            !driver ||
            !person?.leg ||
            person.walking !== name.endsWith("Clear") ||
            !school.requested.has(row.node) ||
            closest < 0.48
          )
            throw Error(JSON.stringify({ driver, person, closest }));
          actors = [driver];
          view.world.avenueWalkers = school.walkers;
          service = {
            progress: person.progress,
            pace: person.leg.pace,
            gaze: person.leg.gaze,
            closest,
          };
        }

        if (school && /^diegoPilarBarry(West|East|Hill|Court)$/.test(name)) {
          const { Traffic } = await import("/core/traffic.ts");
          const { barryWalks } = await import("/core/barry.ts");
          const west = name.endsWith("West") || name.endsWith("Hill");
          const row = barryWalks[+west];
          const tr = new Traffic(net, 1, 527, rain);
          const p = { ...pilarPoint(-274, -27), index: 10, v: 0 };
          tr.school.tick(west ? -9 : -4, p, [], []);
          const edge = west ? -57015 : 89703;
          const t = 1 - (west ? 20 : 17) / net.len(edge);
          const driver = {
            ...net.point(edge, t, true),
            edge,
            t,
            next: west ? -57014 : 89704,
            slot: west ? 2 : 0,
            target: 0.91,
            v: 4.7,
            done: false,
            wait: 0,
            indicator: 0,
            braking: false,
          };
          tr.agents.push(driver);
          let person;
          for (let n = 0; n < 390; n++) {
            tr.tick(1 / 30, n / 30, p, 0);
            person = tr.school.walkers.find((w) => w.crossingNode === row.node);
            if (person?.walking && person.progress >= 0.47 && driver.v < 0.03)
              break;
          }
          if (!person?.walking || person.progress < 0.47 || driver.v >= 0.03)
            throw Error("Falta la cesión ante el paso " + row.node);
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            progress: person.progress,
            velocity: tr.agents.map((q) => q.v),
          };
        }
        if (
          school &&
          /^diegoPilarPlaza(Post|Play|PlayHigh|PostBox)$/.test(name)
        ) {
          const { SchoolCrossings } = await import("/core/school-crossings.ts");
          const { plazaPaths } = await import("/core/plaza-foot.ts");
          const sim = new SchoolCrossings();
          const watch = pilarPoint(-267, 15);
          const play = name.includes("Play");
          const path = plazaPaths[+play];
          let person;
          for (let n = 0; n < 18 * 30; n++) {
            sim.tick(n / 30, watch, [], []);
            person = sim.walkers.find((p) => p.leg?.footway === path.node);
            if (person?.progress > (play ? 0.49 : 0.27)) break;
          }
          if (
            !person?.walking ||
            sim.requested.has(path.node) ||
            sim.reinaOccupied.has(path.node)
          )
            throw Error("Falta el recorrido de acera");
          view.world.avenueWalkers = sim.walkers;
          service = {
            node: path.node,
            progress: person.progress,
            length: path.length,
          };
        }
        if (school && /^diegoPilarPlaza(First|Last)$/.test(name)) {
          const { Traffic } = await import("/core/traffic.ts");
          const { plazaRoute } = await import("/core/barranco-lanes.ts");
          const { plazaWalks } = await import("/core/barranco.ts");
          const tr = new Traffic(net, 1, 527, rain),
            p = { ...pilarPoint(-267, 15), index: 10, v: 0 };
          const last = name.endsWith("Last"),
            edge = last ? 188738 : 228912;
          const lane = plazaRoute(),
            e = last ? lane.edges.at(-1) : lane.edges[0];
          tr.school.tick(last ? -18 : -13, p, [], []);
          tr.agents.push({
            ...e.position(0),
            edge,
            t: 0,
            next: e.next,
            v: 3,
            slot: 2,
            target: 0.89,
            done: false,
            wait: 0,
            indicator: 0,
            braking: false,
          });
          let walker;
          for (let j = 0; j < 320; j++) {
            tr.tick(1 / 30, j / 30, p, 0);
            walker = tr.school.walkers.find(
              (w) => w.crossingNode === plazaWalks[+last].node,
            );
            if (
              walker?.walking &&
              walker.progress > 0.5 &&
              tr.agents[0].v < 0.04
            )
              break;
          }
          if (
            !walker?.walking ||
            walker.progress < 0.5 ||
            tr.agents[0].v >= 0.04
          )
            throw Error("Falta la cesión ante la parada 558");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            progress: walker.progress,
            velocity: tr.agents.map((q) => q.v),
          };
        }
        if (school && /^diegoPilarRing(Walk|Rise)$/.test(name)) {
          const { Traffic } = await import("/core/traffic.ts");
          const { albahacaWalk } = await import("/core/albahaca-norte.ts");
          const tr = new Traffic(net, 0, 85, rain);
          const observer = { ...profesorPoint(55, 40), yaw: 0, v: 0, index: 0 };
          tr.agents.push({
            ...net.point(30839, 0, true),
            edge: 30839,
            t: 0,
            next: 0,
            slot: 5,
            v: 5,
            indicator: 0,
            braking: false,
            target: 0.93,
            wait: 0,
            done: false,
          });
          tr.school.tick(-3, observer, tr.agents, []);
          let walker;
          for (let j = 0; j < 620; j++) {
            tr.school.tick(j / 30, observer, tr.agents, []);
            tr.tick(1 / 30, j / 30, observer);
            walker = tr.school.walkers.find(
              (w) => w.crossingNode === albahacaWalk.node,
            );
            if (
              walker?.walking &&
              walker.progress > 0.57 &&
              tr.agents[0].v < 0.05
            )
              break;
          }
          if (
            !walker?.walking ||
            walker.progress < 0.57 ||
            tr.agents[0].v >= 0.05
          )
            throw Error("Falta la cesión ante el paso de Albahaca");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            progress: walker.progress,
            velocity: tr.agents.map((q) => q.v),
          };
        }
        if (
          school &&
          (mimosa ||
            juan ||
            /^diegoPilarRingPaseo(Anden|Guagua|Paradas)$/.test(name))
        ) {
          const { Traffic } = await import("/core/traffic.ts");
          const { Bus, busPaths } = await import("/core/transit.ts");
          const tr = new Traffic(net, 0, 85, rain);
          for (const path of busPaths(net)) {
            const stop = path.stops.find((s) =>
              juan
                ? s.ref === 403 || s.ref === 404
                : mimosa
                  ? s.ref === 454 || s.ref === 506
                  : s.ref === 597 || s.ref === 606,
            );
            tr.service.runs.push(new Bus(path, stop.station - 26, 3.8));
          }
          for (let j = 0; j < 600; j++) {
            tr.tick(1 / 30, j / 30, at(-40, -10, archAxis));
            if (tr.service.actors.every((a) => a.doors > 0.95)) break;
          }
          if (
            tr.service.actors.length !== 2 ||
            tr.service.actors.some((a) => a.v !== 0 || a.doors < 0.95)
          )
            throw Error("Falta la doble parada");
          actors = tr.participants;
          service = tr.service.actors.map(({ platform, doors, kneel }) => ({
            platform,
            doors,
            kneel,
          }));
        }
        if (
          school &&
          /^diegoPilarRingPaseo(Bus|Paso|Refugio|Peaton)$/.test(name)
        ) {
          const { Traffic } = await import("/core/traffic.ts");
          const { busPaths, Bus } = await import("/core/transit.ts");
          const { archIn, archOut, highWalks } =
            await import("/core/archivero.ts");
          const high = name.endsWith("Peaton");
          const tr = new Traffic(net, 0, 85, rain);
          const entering = name.endsWith("Paso");
          const refuge = name.endsWith("Refugio");
          const w = high ? highWalks[1] : entering ? archIn : archOut;
          const observer = {
            ...at(high ? -132 : -42, w.mid, archAxis),
            v: 0,
            index: 0,
          };
          const path = busPaths(net)[Number(entering)];
          const crossing = path.crossings.find(
            (c) => c.edge === (high ? 20889 : entering ? 20884 : 20888),
          );
          const run = new Bus(path, crossing.station - 36, 4.4);
          tr.service.runs.push(run);
          let person;
          tr.school.tick(-3.4, observer, [], []);
          for (let j = 0; j < 20 * 30; j++) {
            tr.school.tick(j / 30, observer, tr.agents, tr.service.actors);
            tr.tick(1 / 30, j / 30, observer);
            person = tr.school.walkers.find((p) =>
              refuge
                ? p.leg?.footway === archIn.node
                : p.crossingNode === w.node,
            );
            if (
              person?.walking &&
              person.progress > (refuge ? 0.4 : 0.68) &&
              (refuge || run.actor.v < 0.02)
            )
              break;
          }
          if (!person?.walking || (!refuge && run.actor.v >= 0.02))
            throw Error("Falta el encuentro con la 35 en Archivero");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            progress: person.progress,
            velocity: run.actor.v,
            node: person.crossingNode,
          };
        }
        if (school && name === "diegoPilarRingBus") {
          const { Traffic } = await import("/core/traffic.ts");
          const { busPaths, Bus } = await import("/core/transit.ts");
          const { profesorRoute } = await import("/core/profesor-lanes.ts");
          const tr = new Traffic(net, 0, 85, rain);
          const observer = { ...profesorPoint(55, 40), yaw: 0, v: 0, index: 0 };
          const path = busPaths(net)[0];
          const run = new Bus(path, 701, 3.8);
          tr.service.runs.push(run);
          const lane = profesorRoute(net, -25530, 25530);
          for (let j = 0; j < 20 * 30; j++) {
            if (j === 120)
              tr.agents.push({
                ...lane.edges[0].position(0),
                edge: -25530,
                slot: 5,
                t: 0,
                v: 3.3,
                lane,
                indicator: 0,
                braking: false,
                next: 0,
                target: 0.93,
                done: false,
                wait: 0,
              });
            tr.tick(1 / 30, j / 30, observer);
            if (run.actor.travel > 766.2) break;
          }
          actors = tr.participants;
          if (actors.length !== 2 || run.actor.travel < 766)
            throw Error("Falta la 35 frente a Profesor Reina");
          service = {
            travel: run.actor.travel,
            velocity: actors.map((a) => a.v),
          };
        }
        if (school && /^diegoPilarRing(West|Arch|Reina|East)$/.test(name)) {
          const { Traffic } = await import("/core/traffic.ts");
          const { profesorRoute } = await import("/core/profesor-lanes.ts");
          const tr = new Traffic(net, 0, 527, rain);
          for (const [slot, entry, exit] of [
            [4, -25530, 25530],
            [7, 30841, -30841],
            [1, 20885, 20887],
          ]) {
            const lane = profesorRoute(net, entry, exit);
            tr.agents.push({
              ...lane.edges[0].position(0),
              edge: entry,
              slot,
              t: 0,
              v: 3.3,
              lane,
              indicator: 0,
              braking: false,
              next: 0,
              target: 0.93,
              done: false,
              wait: 0,
            });
          }
          const observer = { ...profesorPoint(55, 40), yaw: 0, v: 0, index: 0 };
          const duration = name.endsWith("Arch")
            ? 13
            : name.endsWith("West")
              ? 19
              : 8;
          for (let j = 0; j < duration * 30; j++)
            tr.tick(1 / 30, j / 30, observer);
          actors = tr.participants;
          if (actors.length !== 3)
            throw Error("Faltan vehículos en la glorieta");
          service = {
            velocity: actors.map((q) => q.v),
            edges: actors.map((q) => q.edge),
          };
        }
        if (
          school &&
          /^diegoPilar(Sur|Recta|Talud)(Walk|Near|High)$/.test(name)
        ) {
          const { Traffic } = await import("/core/traffic.ts");
          const hill = name.startsWith("diegoPilarTalud");
          const straight = name.startsWith("diegoPilarRecta");
          const southWalk = hill
            ? (await import("/core/reina-talud.ts")).hillWalk
            : straight
              ? (await import("/core/reina-recta.ts")).straightWalk
              : (await import("/core/reina-sur.ts")).southWalk;
          const tr = new Traffic(net, 0, 527, rain);
          const observer = {
            ...pilarPoint(
              ...(hill ? [-380, 286] : straight ? [-334, 238] : [-267, 157]),
            ),
            index: 10,
            v: 0,
          };
          tr.school.tick(-3, observer, [], []);
          for (const [edge, d] of [
            [hill ? 25530 : straight ? 25532 : 25535, hill ? 16 : 15],
            [hill ? -25531 : straight ? -25533 : -25536, hill ? 17.4 : 18],
          ]) {
            const t = 1 - d / net.len(edge);
            tr.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              next: edge + 1,
              v: 4.2,
              slot: tr.agents.length,
              target: 0.91,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          }
          for (let n = 0; n <= 232; n++) {
            tr.school.tick(n / 30, observer, tr.agents, []);
            tr.tick(1 / 30, n / 30, observer);
          }
          const who = tr.school.walkers.find(
            (p) => p.crossingNode === southWalk.node,
          );
          service = {
            progress: who?.progress,
            v: tr.agents.map((a) => a.v),
            edges: tr.agents.map((a) => a.edge),
          };
          if (
            !who?.walking ||
            tr.agents.length !== 2 ||
            tr.agents.some((a) => a.v > 0.03)
          )
            throw Error(JSON.stringify(service));
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
        }
        if (school && /^diegoPilarReina(Walk|Palm)$/.test(name)) {
          const { Traffic } = await import("/core/traffic.ts");
          const { gardenWalk, reinaWalk } = await import("/core/reina.ts");
          const south = name.endsWith("Palm");
          const tr = new Traffic(net, 1, 527, rain),
            p = { ...pilarPoint(-209, 27), index: 10, v: 0 };
          tr.school.tick(south ? -8 : -3, p, [], []);
          for (const [edge, d, next] of south
            ? [
                [25542, 21, 25543],
                [-25543, 20, -25542],
              ]
            : [
                [224671, 5, 224672],
                [-224673, 13, -224672],
              ]) {
            const t = 1 - d / net.len(edge);
            tr.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              next,
              v: south ? 5.4 : 2.55,
              slot: tr.agents.length,
              target: 0.91,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          }
          for (let n = 0; n <= 225; n++) tr.tick(1 / 30, n / 30, p, 0);
          const person = tr.school.walkers.find(
            (p) => p.crossingNode === (south ? reinaWalk : gardenWalk).node,
          );
          if (
            !person?.walking ||
            tr.agents.length !== 2 ||
            tr.agents.some((a) => a.v > 0.03)
          )
            throw Error("Falta la doble cesión junto al parque");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            progress: person.progress,
            velocity: tr.agents.map((a) => a.v),
          };
        }

        if (school && name.startsWith("meeting")) {
          const { Traffic } = await import("/core/traffic.ts");
          const tr = new Traffic(net, 1, 527, rain);
          const high = name.startsWith("meetingPalm");
          const w = high ? palmPoint(-53, -8) : at(-3, 19, riseAxis);
          tr.school.tick(-4, w, [], []);
          for (const [edge, t, v] of high
            ? [
                [56416, 1 - 26 / net.len(56416), 6.6],
                [-56417, 1 - 18 / net.len(56417), 6.6],
              ]
            : [
                [56661, 0.646, 6.6],
                [-56663, 0.338, 6.6],
              ]) {
            tr.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              v,
              slot: tr.agents.length,
              next: net.choices(edge)[0],
              target: 0.89,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          }
          for (let n = 0; n <= (high ? 247 : 150); n++)
            tr.tick(1 / 30, n / 30, w);
          const person = tr.school.walkers.find((p) =>
            high
              ? Math.abs(frame(p, palmAxis).u - palmRow.u) < 0.01
              : Math.abs(frame(p, riseAxis).u - 1) < 0.01,
          );
          if (
            !person?.walking ||
            tr.agents.length !== 2 ||
            tr.agents.some((a) => a.v > 1.2)
          )
            throw Error("Falta la cesión al peatón de la subida");
          actors = tr.participants;
          view.world.avenueWalkers = tr.school.walkers;
          service = {
            progress: person.progress,
            velocity: tr.agents.map((a) => a.v),
          };
        }
        if (school && name === "northWait") {
          const { Traffic } = await import("/core/traffic.ts");
          const { trafficModel } = await import("/core/contact.ts");
          const tr = new Traffic(net, 1, 37, rain);
          for (const [edge, t, next, slot, v] of [
            [188668, 0.05, 188669, 0, 4.85],
            [-56416, 1 - 34 / net.len(56416), -56415, 3, 3.75],
          ])
            tr.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              next,
              slot,
              v,
              target: 0.81,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          const watch = northPoint(10, 21);
          for (let n = 0; n < 210; n++) {
            tr.tick(1 / 30, n / 30, watch);
            if (tr.agents[0].wait >= 0.43) break;
          }
          const [side, main] = tr.agents,
            s = cars[trafficModel(side.slot)];
          service = {
            side: side.v,
            main: main.v,
            margin: northStopGap(side, s.length, s.width),
            wait: side.wait,
          };
          if (
            side.v > 0.07 ||
            main.v < 1 ||
            service.margin < 0.1 ||
            service.wait < 0.43
          )
            throw Error("Falta detención " + JSON.stringify(service));
          actors = tr.participants;
        }
        if (school && name === "mouthWait") {
          const { Traffic } = await import("/core/traffic.ts");
          const tr = new Traffic(net, 1, 37, rain);
          for (const [edge, t, next, slot, v] of [
            [-188666, 0.05, -188665, 0, 4.85],
            [56418, 1 - 24 / net.len(56418), 56419, 3, 3.75],
          ])
            tr.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              next,
              slot,
              v,
              target: 0.81,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          const watch = forkPoint(35, 21);
          for (let n = 0; n < 139; n++) tr.tick(1 / 30, n / 30, watch);
          const [side, main] = tr.agents;
          service = {
            side: side.v,
            main: main.v,
            station: frame(main, forkSite).u,
          };
          if (side.v > 0.07 || main.v < 1)
            throw Error("No cede el paso " + JSON.stringify(service));
          actors = tr.participants;
        }
        if (school && name === "forkWait") {
          const { Traffic } = await import("/core/traffic.ts");
          const tr = new Traffic(net, 1, 37, rain);
          for (const [edge, t, v, slot] of [
            [56663, 0.32, 5, 0],
            [56417, 1 - 21 / net.len(56417), 5.25, 3],
          ]) {
            tr.agents.push({
              ...net.point(edge, t, true),
              edge,
              t,
              next: 56418,
              slot,
              v,
              target: 0.81,
              indicator: 0,
              braking: false,
              wait: 0,
              done: false,
            });
          }
          const watch = forkPoint(2, 17);
          for (let n = 0; n < 118; n++) tr.tick(1 / 30, n / 30, watch);
          const [side, main] = tr.agents;
          if (side.v > 0.06 || side.done || main.v < 1)
            throw Error(
              "La parada en pendiente no ha coincidido con el paso por Alférez " +
                JSON.stringify([side.v, side.done, main.v]),
            );
          service = { wait: side.wait, main: frame(main, forkSite).u };
          actors = tr.participants;
        }
        if (school && name === "serviceA") {
          const { Traffic } = await import("/core/traffic.ts");
          // With the fixed observer off the road, wait for the front
          // of the same line to reach the corner in each weather condition.
          const traffic = new Traffic(net, 3, rain ? 15 : 27, rain),
            watch = at(188, 12, albahaca);
          for (let n = 0; n <= 50 * 30; n++) {
            if (n % 30 === 0) traffic.populate(watch);
            traffic.tick(1 / 30, n / 30, watch, 0);
            const bus = traffic.participants.find((a) => a.bus === 0);
            if (bus && frame(bus, albahaca).u >= 189.85) break;
          }
          actors = traffic.participants;
          view.world.avenueWalkers = traffic.school.walkers;
          const bus = actors.find((a) => a.bus === 0);
          const turning = traffic.agents.find(
            (a) =>
              a.lane?.pirezTurn === "NW" &&
              Math.abs(frame(a, albahaca).u - 198) < 3,
          );
          if (!bus || !turning || Math.abs(frame(bus, albahaca).u - 190) > 2)
            throw Error(
              "Falta el encuentro con la línea 35 al girar hacia Aulaga",
            );
          service = {
            bus: frame(bus, albahaca),
            turn: frame(turning, albahaca),
          };
        }
        let clock = 2;
        if (school && name.startsWith("hill")) {
          const { hillWalker } = await import("/core/hill-walker.ts");
          clock =
            {
              hillSteps: 13.9,
              hillApron: 6.25,
              hillTop: 17.2,
              hillRoad: 10.4,
              hillPath: 25.89,
            }[name] ?? 8;
          view.world.avenueWalkers = [hillWalker(net, clock)];
        }
        if (paseo) {
          const { Traffic } = await import("/core/traffic.ts");
          const traffic = new Traffic(net, 3, orbit ? 17 : 7, rain),
            watch = orbit
              ? { x: valeriano.x, z: valeriano.z, yaw: 0 }
              : branch
                ? at(0, 0, branch.site)
                : paseoPoint(
                    name === "paseoHatch" || name === "paseoSouth"
                      ? 174
                      : name === "paseoEntry"
                        ? -240
                        : -5,
                    23,
                  );
          clock =
            {
              paseoOrbit: 28.1,
              paseoOrbitDriver: 28.1,
              paseoOrbitWait: 32.1,
              paseoOrbitBack: 36.1,
              paseoArmDrive0: 4.7,
              paseoArmDrive1: 7.8,
              paseoArmDrive2: 12.3,
              paseoBand: 2,
              paseoHatch: 6,
              paseoSouth: 5,
              paseoEntry: 7,
              paseoBus: 19,
              paseoTurn: 21,
              paseoFoot: 18.5,
              paseoLine: 25,
              paseoNorth: 25,
              paseoHigh: 19,
              paseoCorner: 19,
              paseoRamp: 28,
              paseoShade: 12.5,
            }[name] ?? 12.5;
          for (let n = 0; n <= clock * 30; n++) {
            if (n % 30 === 0) traffic.populate(watch);
            traffic.tick(1 / 30, n / 30, watch, 0);
          }
          actors = traffic.participants;
          view.world.avenueWalkers = traffic.avenue.walkers;
          const walkers = traffic.avenue.walkers.filter(
            (w) => w.route === "paseo",
          );
          if (walkers.length !== 11) throw Error("Faltan peatones del paseo");
          service = {
            walkers: walkers.length,
            actors: actors.length,
            buses: traffic.service.actors.length,
          };
        } else if (avenue) view.world.avenueWalkers = [];
        const sweeps = [];
        const sprayShot = name.startsWith("spray");
        const following = sprayShot && mode === 1;
        const changing = name === "sprayChange" || name === "sprayGust";
        view.wiping = rain && name === "sprayBlade";
        if (following) {
          service.spacing = changing ? 13.8 : name === "sprayFar" ? 29 : 12.8;
          if (changing) {
            actors.push({ ...actors[0], bus: -2 });
            service.lateral = [];
          }
          service.mist = [];
          c.v = actors[0].v;
          for (const tyre of c.tyres) tyre.omega = c.v / cars[c.index].wheel;
          c.gear = 2;
          c.rpm = gearRPM(c, c.gear);
        }
        for (
          let i = 0;
          i <
          (changing
            ? name === "sprayChange"
              ? 55
              : 97
            : following
              ? 49
              : sprayShot
                ? 19
                : 6);
          i++
        ) {
          let wind = following ? { x: 0, z: 0 } : undefined;
          if (sprayShot) {
            const bus = actors[0];
            bus.travel = (i * bus.v) / (following ? 24 : 30);
            if (following) {
              const station = road.length - u + bus.travel;
              const f = changing
                ? Math.min(1, Math.max(0, (i / 24 - 1.5) / 3))
                : 0;
              Object.assign(
                c,
                at(station, 1.56 - 3.12 * f * f * (3 - 2 * f), road),
              );
              if (changing) {
                const gust = i <= 48 ? 3.5 : -6;
                wind = {
                  x: -Math.sin(road.yaw) * gust,
                  z: Math.cos(road.yaw) * gust,
                };
                c.yaw += Math.atan2(-6.24 * f * (1 - f), bus.v);
                Object.assign(actors[1], at(station + 18.3, -1.56, road), {
                  travel: bus.travel,
                });
                if (net.nearest(actors[1], 8).edge !== edge)
                  throw Error("La segunda guagua sale de Felo");
              }
              c.dist = bus.travel;
              Object.assign(bus, at(station + service.spacing, 1.56, road));
              if (
                net.nearest(bus, 8).edge !== edge ||
                net.nearest(c, 8).edge !== edge
              )
                throw Error("La trayectoria abandona el tramo de Felo");
            } else Object.assign(bus, at(-6 + bus.travel, 1.56, local));
          }
          // Long takes may cross a streaming boundary before the last shot.
          if (changing && i === (name === "sprayChange" ? 54 : 96))
            await view.world.update(c);
          view.render(
            c,
            actors,
            clock + i / (following ? 24 : 30),
            night || rain,
            wind,
          );
          if (changing) {
            const pane = view.glass?.material.uniforms.rimMist.value;
            service.lateral.push(pane ? pane.x - pane.y : 0);
          }
          if (following)
            service.mist.push(view.glass?.material.uniforms.mist.value ?? 0);
          if (sprayShot)
            service.drops.push(view.spray?.mesh.geometry.drawRange.count ?? 0);
          if (name.startsWith("coach")) {
            const screen = view.buses.get(-1)?.screen;
            if (!screen || screen.film.visible !== rain)
              throw Error("Falta la película del parabrisas");
            sweeps.push(screen.rubbers[0].position.x);
          }
          await new Promise((r) => requestAnimationFrame(r));
        }
        if (sprayShot) {
          if (following) {
            if (changing) {
              const d = service.lateral.at(-1);
              if (
                !view.buses.get(-2)?.model.visible ||
                !view.buses.get(-1)?.model.visible ||
                (rain && !low
                  ? name === "sprayChange"
                    ? d > -0.06
                    : d < 0.06
                  : d !== 0)
              )
                throw Error(
                  JSON.stringify({ name, d, buses: [...view.buses.keys()] }),
                );
            }
            const max = Math.max(...service.mist);
            if (rain && !low && name !== "sprayFar" ? max < 0.1 : max > 0.02)
              throw Error(JSON.stringify(service));
          }
          const n = service.drops.at(-1);
          if (rain && !low ? n < 30 : n !== 0)
            throw Error(JSON.stringify(service));
        }
        if (sweeps.length) {
          service.stroke = Math.max(...sweeps) - Math.min(...sweeps);
          if (service.stroke > 0.001 !== rain)
            throw Error("Movimiento de escobilla");
        }
        if (yieldView && name.includes("Back")) {
          const light = view.actors[0].children.find(
            (o) => o.material?.name === "reverse",
          );
          if (
            !light ||
            Boolean(light.material.emissiveIntensity) !== service.reversing
          )
            throw Error("Piloto de marcha atrás incorrecto");
        }
        let coverage;
        if (orbit) {
          const { checkOrbit, checkLamps } =
            await import("/tools/check-orbit.mjs");
          service.turn = checkLamps(view, actors, name, rain);
          if (name === "paseoOrbit") coverage = checkOrbit(view.world, net);
        }
        if (name === "paseoFrontSky") {
          const { checkRoofs } = await import("/tools/check-orbit.mjs");
          coverage = checkRoofs(view.world, net, low);
        }
        if (name === "diegoDoblePlan" || name === "diegoGiroPlan") {
          const { checkDoble } = await import("/tools/check-doble.mjs");
          coverage = checkDoble(view.world, net, giro);
        }
        if (name.endsWith("Mirador") || name.endsWith("Panorama")) {
          const { checkStreetLight } =
            await import("/tools/check-street-light.mjs");
          coverage = checkStreetLight(view.world, low);
        }
        if (name === "diegoPilarJuan403Plan") {
          const { checkJuan } = await import("/tools/check-juan.mjs");
          coverage = checkJuan(view.world, net);
        }
        if (
          name === "diegoPilarMimosaPlan" ||
          name === "diegoPilarMimosaPlanoV" ||
          name === "diegoPilarMimosaPlanoN"
        ) {
          const { checkMimosa } = await import("/tools/check-mimosa.mjs");
          coverage = checkMimosa(view.world, net);
        }
        if (/^diegoPilarAcaciaPlan[OE]$/.test(name)) {
          const { checkAcacia } = await import("/tools/check-mimosa.mjs");
          coverage = checkAcacia(view.world, net, name.endsWith("E"));
        }
        if (name === "diegoPilarIsletaPlan") {
          const { checkCocotero } = await import("/tools/check-mimosa.mjs");
          coverage = checkCocotero(view.world, net);
        }
        if (name === "diegoPilarOjedaPlan") {
          const { checkOjeda } = await import("/tools/check-ojeda.mjs");
          coverage = checkOjeda(view.world, net);
        }
        if (name === "diegoPilarGregorioPlan") {
          const { checkGregorio } = await import("/tools/check-gregorio.mjs");
          coverage = checkGregorio(view.world, net);
        }
        if (name === "diegoPilarRingPlan") {
          // The western seam extends across sector 285. In the nine-sector
          // renderer, centre the mesh inspection one sector further west.
          if (low)
            await view.world.update({ ...c, ...at(-51, 1.52, archAxis) });
          const { checkProfesor } = await import("/tools/check-profesor.mjs");
          coverage = checkProfesor(view.world, net);
          if (low) await view.world.update(c);
        }

        if (crossingCar) {
          const { checkCrossTraffic } =
            await import("/tools/check-cross-traffic.mjs");
          service = checkCrossTraffic(view, 0);
        }

        if (name === "diegoPilarPasillosPlan") {
          const { checkGuillermo } = await import("/tools/check-guillermo.mjs");
          coverage = checkGuillermo(view.world, net);
        }
        if (name === "diegoPilarDonantePlan") {
          const { checkDonante } = await import("/tools/check-donante.mjs");
          coverage = checkDonante(view.world, net);
        }

        if (name === "diegoPilarParkPlan") {
          const { checkPark } = await import("/tools/check-pilar.mjs");
          coverage = checkPark(view.world, net);
        }

        if (
          name === "diegoPilarMercedesPlan" ||
          name === "diegoPilarTaludPlan" ||
          name === "diegoPilarSurPlan" ||
          name === "diegoPilarPlan" ||
          name === "diegoPilarWestPlan" ||
          name === "diegoPilarRadaPlan" ||
          name === "diegoPilarReinaPlan" ||
          name === "diegoPilarBarryPlan" ||
          name === "diegoPilarPlazaPlan"
        ) {
          const { checkPilar, checkPlaza } =
            await import("/tools/check-pilar.mjs");
          coverage = checkPilar(
            view.world,
            net,
            !low ||
              Math.floor(c.x / 160) === 288 ||
              name === "diegoPilarTaludPlan",
            name === "diegoPilarTaludPlan" ? "hill" : low ? "north" : "all",
          );
          if (
            name === "diegoPilarPlazaPlan" ||
            name === "diegoPilarBarryPlan" ||
            name === "diegoPilarTaludPlan" ||
            name === "diegoPilarMercedesPlan"
          )
            coverage.clearance = checkPlaza(view.world, net);
        }

        if (name === "diegoPenPlan") {
          const { checkPenichet } = await import("/tools/check-doble.mjs");
          coverage = checkPenichet(view.world, net);
        }
        if (name === "paseoFrontIsland" || name === "diegoPenPlan") {
          const { checkPalms } = await import("/tools/check-orbit.mjs");
          const palms = checkPalms(
            view.world,
            name === "paseoFrontIsland",
            low,
          );
          coverage = { gaps: [], ...coverage, palms };
        }
        if (name === "diegoMiniPlan") {
          const { checkMini } = await import("/tools/check-hill.mjs");
          coverage = checkMini(view.world, net);
        }

        if (diego && (name === "diegoPlan" || name === "diegoParadaPlan")) {
          const { checkDiego } = await import("/tools/check-hill.mjs");
          coverage = checkDiego(view.world, net, name === "diegoParadaPlan");
        }
        if (school && name === "hillPlan") {
          const { checkHill } = await import("/tools/check-hill.mjs");
          coverage = checkHill(view.world, net);
        }
        const crossing =
          name === "crossing" || name === "dots" || name.startsWith("zebra");
        if (
          name === "zebra0" ||
          name === "forkPlan" ||
          name === "mouthPlan" ||
          name === "northPlan" ||
          name === "courtLot" ||
          name === "northLink" ||
          (!feria && !junction && crossing)
        ) {
          const panels = [];
          for (const sector of view.world.sectors.values()) {
            sector.traverse((o) => {
              const uv = o.geometry?.getAttribute("pavingType");
              if (!uv) return;
              const p = (i) => [uv.getY(i), uv.getZ(i)];
              for (let i = 0; i < uv.count; i += 3)
                if (
                  junction || mall || avenue || school
                    ? uv.getX(i) <= -10
                    : uv.getX(i) === (a ? -9 : -5)
                ) {
                  panels.push([p(i), p(i + 1), p(i + 2), uv.getX(i)]);
                }
            });
          }
          // Check actual streamed triangles, including lateral parking strips
          // and both sides of the 20021/20022 stop-line seam.
          const gaps = [];
          const contains = ([a, b, c], x, z) => {
            const cross = (p, q) =>
              (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
            const l = cross(a, b),
              m = cross(b, c),
              r = cross(c, a);
            if (Math.abs(l + m + r) < 1e-8) return false;
            return Math.min(l, m, r) >= -1e-5 || Math.max(l, m, r) <= 1e-5;
          };
          let samples = 0,
            index = -1;
          const belongs = (mark) => {
            const { a, b } = mark;
            if (school) {
              const markEnd = -forkMarks.length - mouthMarks.length,
                grateEnd = -forkGrates.length - mouthGrates.length;
              const north =
                schoolStrokes
                  .slice(markEnd - northMarks.length, markEnd)
                  .includes(mark) ||
                schoolDrains
                  .slice(grateEnd - northGrates.length, grateEnd)
                  .includes(mark);
              if (north || name === "northPlan" || name === "zebraNorth") {
                const stripe = schoolStrokes
                  .slice(
                    markEnd - northMarks.length,
                    markEnd - northMarks.length + 7,
                  )
                  .includes(mark);
                return (
                  north &&
                  (stripe ? name === "zebraNorth" : name === "northPlan")
                );
              }
              const mouth =
                schoolStrokes
                  .slice(
                    -forkMarks.length - mouthMarks.length,
                    -forkMarks.length,
                  )
                  .includes(mark) ||
                schoolDrains
                  .slice(
                    -forkGrates.length - mouthGrates.length,
                    -forkGrates.length,
                  )
                  .includes(mark);
              if (mouth || name === "mouthPlan")
                return mouth && name === "mouthPlan";
              const fork =
                schoolStrokes.slice(-forkMarks.length).includes(mark) ||
                schoolDrains.slice(-forkGrates.length).includes(mark);
              if (fork || name === "forkPlan")
                return fork && name === "forkPlan";
              const { u, q } = frame(
                {
                  x: (a[0] + b[0]) / 2 + albahaca.x,
                  z: (a[1] + b[1]) / 2 + albahaca.z,
                },
                albahaca,
              );
              if (
                (a[0] + b[0]) / 2 + albahaca.x > 46050 &&
                (a[1] + b[1]) / 2 + albahaca.z > 10671
              )
                return name === "zebraPalm";
              if (name === "zebraPalm") return false;
              if (
                (a[1] + b[1]) / 2 + albahaca.z > 10716 &&
                (a[0] + b[0]) / 2 + albahaca.x > 46028
              )
                return name === "zebraUp";
              if (name === "zebraUp") return false;
              if (q > 30) return name === "courtLot";
              if (name === "courtLot") return false;
              if (u >= 177.6) return name === "northLink";
              if (name === "northLink") return false;
              if (q > 6.36 && u > 151) return arm === 4;
              return arm !== 4 && u > 70 === (arm === 1);
            }
            if (avenue) {
              if (
                avenueStrokes.indexOf(mark) >=
                avenueStrokes.length - approachStrokes.length
              )
                return arm === 11;
              const { u, q } = frame(
                {
                  x: (a[0] + b[0]) / 2 + avenueOrigin.x,
                  z: (a[1] + b[1]) / 2 + avenueOrigin.z,
                },
                track.site,
              );
              return (
                Math.abs(q) < 10 &&
                track.allRows.every(
                  (r) => Math.abs(u - mid) <= Math.abs(u - (r.lo + r.hi) / 2),
                )
              );
            }
            const { u, q } = frame(
              { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 },
              road,
            );
            return (
              Math.abs(q) < 7 &&
              u >= -7 &&
              u <= road.length + 7 &&
              Number(u > road.length * 0.5) === arm % 2
            );
          };
          const ink = school
            ? schoolStrokes.filter(belongs)
            : avenue
              ? avenueStrokes.filter(belongs)
              : mall
                ? mallMarks.filter(belongs)
                : [];
          const grates = school
            ? schoolDrains.filter(belongs)
            : avenue
              ? avenueDrains.filter(belongs)
              : mall
                ? mallGrates.filter(belongs)
                : [];
          for (const {
            a: [u, q],
            b: [v, r],
            width,
          } of school || avenue
            ? [...ink, ...grates]
            : mall
              ? [...ink, ...grates].map(mallLocal)
              : junction
                ? [...alferezMarks, ...alferezGrates]
                : feria
                  ? a
                    ? feriaMarks
                    : northStrokes
                  : central
                    ? [...centralStrokes, ...centralBlue, ...centralDrains]
                    : [...homeStrokes, ...homeDrains]) {
            index++;
            const length = Math.hypot(v - u, r - q);
            for (const t of [0.01, 0.5, 0.99])
              for (const offset of [-0.47, 0, 0.47]) {
                const x = u + (v - u) * t - ((r - q) * offset * width) / length;
                const z = q + (r - q) * t + ((v - u) * offset * width) / length;
                samples++;
                if (
                  !panels.some(
                    (panel) =>
                      (!junction ||
                        index < alferezMarks.length ||
                        panel[3] === -11 - (index - alferezMarks.length)) &&
                      (!school ||
                        index < ink.length ||
                        panel[3] ===
                          -11 -
                            alferezGrates.length -
                            mallGrates.length -
                            avenueDrains.length -
                            schoolDrains.indexOf(grates[index - ink.length])) &&
                      (!avenue ||
                        index < ink.length ||
                        panel[3] ===
                          -11 -
                            alferezGrates.length -
                            mallGrates.length -
                            avenueDrains.indexOf(grates[index - ink.length])) &&
                      (!mall ||
                        index < ink.length ||
                        panel[3] ===
                          -11 -
                            alferezGrates.length -
                            mallGrates.indexOf(grates[index - ink.length])) &&
                      contains(panel, x, z),
                  )
                )
                  gaps.push([x, z]);
              }
          }
          coverage = { samples, gaps, triangles: panels.length };
          if (mall && [0, 1, 4, 5].includes(arm)) {
            const { checkRefuge } = await import("/tools/check-refuge.mjs");
            coverage.refuge = checkRefuge(view.world, net, arm);
          }
        }
        let contrast;
        if (crossing && !night) {
          view.renderer.render(view.scene, view.cam);
          const starts = [0, 21, 31, 38, 45];
          const stripes =
            school || avenue
              ? row.stripes.map(({ q, lo, hi, width }) => [
                  q,
                  (lo + hi) / 2 - mid,
                  q - width / 2,
                  q + width / 2,
                ])
              : mall
                ? local.stripes.map(({ q, start, end, width }) => [
                    q,
                    (start + end) / 2,
                    q - width / 2,
                    q + width / 2,
                  ])
                : local
                  ? alferezMarks
                      .slice(starts[arm], starts[arm + 1])
                      .map(({ a, b, width }) => {
                        const relative = ([x, z]) =>
                          frame({ x: x + alferez.x, z: z + alferez.z }, local);
                        const { u, q } = relative(a);
                        return [
                          q,
                          (u + relative(b).u) * 0.5,
                          q - width / 2,
                          q + width / 2,
                        ];
                      })
                  : a
                    ? a.stripes.map(({ q, start, end, width }) => [
                        q,
                        (start + end) / 2,
                        q - width / 2,
                        q + width / 2,
                      ])
                    : central
                      ? signalMarks(signal)
                          .slice(0, 20)
                          .map(({ left, right, lo, hi }) => [
                            (left + right) / 2,
                            (lo + hi) / 2,
                            left,
                            right,
                          ])
                      : paint
                          .slice(2)
                          .map(([a, b, l, r]) => [(l + r) / 2, 208.74, l, r]);
          const source = view.renderer.domElement;
          const { width, height } = source;
          const ctx = new OffscreenCanvas(width, height).getContext("2d");
          ctx.drawImage(source, 0, 0);
          const { data } = ctx.getImageData(0, 0, width, height);
          const sample = (q, u) => {
            const row = [];
            for (let i = -7; i <= 7; i++) {
              const { x, z } = pointAt(
                u + (junction ? 0.036 : central ? 0.014 : 0.1) * i,
                q,
              );
              const p = view.cam.position
                .clone()
                .set(
                  x - c.x,
                  net.height(x, z) - net.roadHeight(c, edge),
                  z - c.z,
                )
                .project(view.cam);
              const X = Math.floor(((p.x + 1) * width) / 2),
                Y = Math.floor(((1 - p.y) * height) / 2);
              if (X < 0 || X >= width || Y < 0 || Y >= height)
                throw new Error("Paso fuera del encuadre");
              const j = 4 * (X + width * Y);
              row.push((data[j] + data[j + 1] + data[j + 2]) / 3);
            }
            return row.sort((a, b) => a - b)[7];
          };
          contrast = stripes.map(([q, u, l, r], i) => {
            const gaps = [];
            if (a || junction || school || avenue ? i > 0 : i % 10)
              gaps.push(sample((l + stripes[i - 1][3]) * 0.5, u));
            if (
              a || junction || school || avenue
                ? i < stripes.length - 1
                : i % 10 < 9
            )
              gaps.push(sample((r + stripes[i + 1][2]) * 0.5, u));
            return Math.round(sample(q, u) - Math.max(...gaps));
          });
        }
        let optics;
        if (name === "lens") {
          optics = (avenue ? [211668, 56556] : [20018, -20019]).map((id) => {
            const head = view.world.signals.get(id);
            if (!head) throw Error("Falta semáforo " + id);
            const meshes = [];
            head.group.traverse((o) => {
              if (o.isMesh) meshes.push(o);
            });
            const body = meshes.filter((o) => o.name === "signal-housing");
            const halos = meshes.filter((o) => o.name === "halo");
            const states = [];
            for (const phase of [
              ["red", "green", 1],
              ["amber", "red", 2],
              ["green", "red", 3],
              ["red", "flash", 0.35],
              ["red", "flash", 0.78],
            ]) {
              head.show(...phase);
              states.push(halos.map((o) => Number(o.visible)).join(""));
            }
            head.show("red", "green", 2);
            return {
              id,
              staticMeshes: body.length,
              children: meshes.length,
              states,
            };
          });
        }
        let fixtures;
        if (
          (avenue && name === "zebra2") ||
          (school && (name === "centre" || name === "island"))
        ) {
          const { trunkContact } = await import("/core/contact.ts");
          const { offset } = await import("/core/parking.ts");
          const posts = [...view.world.trunks.values()]
            .flat()
            .filter(
              (p) =>
                p.fixture &&
                (school
                  ? Math.abs(frame(p, albahaca).q) < 14
                  : avenues.some((a) => Math.abs(frame(p, a.site).q) < 14)),
            );
          const lamps = [...view.world.lamps.values()].flat();
          let impacts = 0,
            lit = 0,
            occupied = 0;
          for (const p of posts) {
            const road = school
              ? { site: albahaca }
              : avenues.find((a) => Math.abs(frame(p, a.site).q) < 11);
            if (!road) throw Error("Poste fuera de la avenida");
            const pose = { ...p, yaw: road.site.yaw };
            if (p.fixture === "lamp") {
              const light = offset(
                pose,
                0,
                school ? -2.28 * Math.sign(frame(p, albahaca).q) : -lampReach,
              );
              if (
                lamps.some(
                  ([x, , z]) => Math.hypot(x - light.x, z - light.z) < 0.001,
                )
              )
                lit++;
            }
            for (const [index, s] of cars.entries()) {
              const nose = s.length / 2 + s.base * (0.5 - s.staticFront);
              const sample = (d) =>
                trunkContact(
                  vehicle(index, offset(pose, d - p.radius - nose, 0)),
                  p,
                );
              if (Math.abs(sample(0.01)?.depth - 0.01) < 1e-6 && !sample(-0.01))
                impacts++;
              const { u } = frame(p, road.site);
              const lane = school ? null : crossSection(road, u);
              for (const q of school
                ? [2.3, -1.7, 4.76, -4.16]
                : [lane.main, lane.main - road.gap, lane.bus]) {
                if (trunkContact(vehicle(index, at(u, q, road.site)), p))
                  occupied++;
              }
            }
          }
          fixtures = { posts: posts.length, lit, impacts, occupied };
        }
        let barriers;
        if (name === "paseoHigh") {
          const points = paseoBenches.flatMap((p) =>
            [-0.65, 0, 0.65].map((x) => paseoPoint(p.u + x, p.q)),
          );
          barriers = {
            hits: points.filter((p) => view.world.blocked(p, 0.32, 0.45))
              .length,
            count: points.length,
          };
          let clear = 0;
          for (let u = -171; u <= 132; u += 0.5) {
            for (const q of [-0.92, 0.92]) {
              if (view.world.blocked(paseoPoint(u, q), 0.5, 0.52))
                throw Error("Obstáculo en el paseo " + u + " " + q);
              clear++;
            }
          }
          for (const a of avenues) {
            for (let u = -130; u <= 118; u += 0.5) {
              const lane = crossSection(a, u);
              for (const q of [lane.main, lane.main - a.gap]) {
                const p = at(u, q, a.site);
                p.yaw += Math.atan(a.slope);
                if (view.world.blocked(p, 1.82, 4.35))
                  throw Error("Obstáculo en la avenida " + u + " " + q);
                clear++;
              }
            }
          }
          service.clear = clear;
        }
        if (school && name === "northPlan") {
          const lights = [...view.world.lamps.values()].flat(),
            posts = [...view.world.trunks.values()].flat();
          const { trunkContact } = await import("/core/contact.ts");
          for (const [u, k] of [
            [-25.73, 1],
            [-18.33, -1],
            [-2.65, 1],
            [9.13, -1],
            [24.25, 1],
            [42.35, 1],
            [0, 0],
          ]) {
            const site = k
              ? northPoint(u, northEdge(u, k) + 0.63 * k)
              : northPin;
            const post = posts.find(
              (p) =>
                p.fixture === (k ? "lamp" : "stop") &&
                Math.hypot(p.x - site.x, p.z - site.z) < 0.001,
            );
            const lamp = at(0, -k * 2.16, site);
            if (
              !post ||
              !cars.every((_, i) => trunkContact(vehicle(i, site), post)) ||
              (k &&
                !lights.some(
                  ([x, , z]) => Math.hypot(x - lamp.x, z - lamp.z) < 0.001,
                ))
            )
              throw Error("Señal o farola ausente " + u);
          }
          for (const p of northCars)
            if (
              view.world.blocked(p, cars[p.index].width, cars[p.index].length)
            )
              throw Error("Plaza ocupada " + JSON.stringify(p));
          for (let j = 0; j <= 400; j++) {
            const t = j / 400;
            for (const p of [
              net.point(56416, (50 * t) / net.len(56416), true),
              net.point(-56416, 1 - (50 * t) / net.len(56416), true),
              net.point(56414, 0.56 + 0.44 * t, true),
              net.point(-56414, 0.44 * t, true),
              net.point(56415, t, true),
              net.point(-56415, t, true),
              terraceLane(-22 + t * 34, 1),
              terraceLane(-22 + t * 34, -1),
            ]) {
              if (view.world.blocked(p, 2, 5))
                throw Error("Calzada cortada " + JSON.stringify(p));
              const hit = posts.find(
                (x) =>
                  Math.abs(p.x - x.x) < 4 &&
                  Math.abs(p.z - x.z) < 4 &&
                  trunkContact(vehicle(6, p), x),
              );
              if (hit)
                throw Error(
                  "Tronco o poste en calzada " + JSON.stringify({ p, hit }),
                );
            }
          }
          const rail = Array.from({ length: 35 }, (_, j) => {
            const u = 14 + j * 0.25;
            return northPoint(u, northDivider(u) + 0.39);
          });
          const { northWalk, northSurvey } =
            await import("/core/norte-frame.ts");
          for (let i = 1; i < northSurvey.wall.path.length; i++) {
            const [x, z] = northSurvey.wall.path[i - 1],
              [X, Z] = northSurvey.wall.path[i];
            rail.push({
              x: (x + X) / 20,
              z: (z + Z) / 20,
              yaw: Math.atan2(Z - z, X - x),
            });
          }
          // Check both the inset wall corner and the newly freed strip
          // 75 cm east of the mapped path at the former overlap.
          rail.push({ x: 46100.93, z: 10666.8, yaw: Math.PI / 2 });
          for (let i = 1; i < northWalk.length; i++) {
            const a = northWalk[i - 1],
              b = northWalk[i];
            const pt = (t, d) => {
              const x = at(0, a.stretch * d, a),
                z = at(0, b.stretch * d, b);
              return {
                x: x.x + (z.x - x.x) * t,
                z: x.z + (z.z - x.z) * t,
                yaw: Math.atan2(b.z - a.z, b.x - a.x),
              };
            };
            for (let j = 1; j <= 16; j++) {
              if (view.world.blocked(pt(j / 16, 0), 0.45, 0.42))
                throw Error("Senda bloqueada " + i + " " + j);
              if (i === 6 && view.world.blocked(pt(j / 16, -0.75), 0.1, 0.1))
                throw Error("El muro invade la senda " + j);
              if (i !== 1 || j > 4) rail.push(pt(j / 16, -0.945));
            }
          }
          barriers = {
            count: rail.length,
            hits: rail.filter((p) => view.world.blocked(p, 0.32, 0.45)).length,
          };
          if (barriers.count !== barriers.hits)
            throw Error(
              "Muro incompleto " +
                JSON.stringify(
                  rail
                    .flatMap((p, j) =>
                      view.world.blocked(p, 0.32, 0.45) ? [] : [[j, p]],
                    )
                    .slice(0, 6),
                ),
            );
        }
        if (school && name === "mouthPlan") {
          const { islandEast } = await import("/core/mouth-frame.ts");
          const { ease } = await import("/core/profile.ts");
          const { trunkContact } = await import("/core/contact.ts");
          const lights = [...view.world.lamps.values()].flat(),
            posts = [...view.world.trunks.values()].flat();
          const rail = Array.from({ length: 36 }, (_, i) => {
            const u = 17.65 + 0.21 * i;
            return forkPoint(
              u,
              islandEast(u) + 0.37 + 0.54 * ease(u, 17.58, 24.5),
            );
          });
          barriers = {
            count: rail.length,
            hits: rail.filter((p) => view.world.blocked(p, 0.32, 0.45)).length,
          };
          for (const [u, k] of [
            [29, -1],
            [34, 1],
            [44, -1],
            [46, 1],
          ]) {
            const site = forkPoint(u, mouthEdge(u, k) + 0.65 * k),
              lamp = at(0, -k * 2.36, site);
            const post = posts.find(
              (p) =>
                p.fixture === "lamp" &&
                Math.hypot(p.x - site.x, p.z - site.z) < 0.001,
            );
            if (
              !post ||
              !cars.every((_, i) => trunkContact(vehicle(i, site), post)) ||
              !lights.some(
                ([x, , z]) => Math.hypot(x - lamp.x, z - lamp.z) < 0.001,
              )
            )
              throw Error("Falta farola " + u);
          }
          for (const p of mouthCars)
            if (
              view.world.blocked(p, cars[p.index].width, cars[p.index].length)
            )
              throw Error("Plaza sobre edificio " + JSON.stringify(p));
          for (let j = 0; j <= 400; j++) {
            const t = j / 400;
            for (const p of [
              forkLane(10 + 45 * t, 1),
              forkLane(10 + 45 * t, -1),
              terraceLane(171 + t * 23.2, 1),
              terraceLane(171 + t * 23.2, -1),
            ])
              if (view.world.blocked(p, 2, 5))
                throw Error("Calzada cortada " + JSON.stringify(p));
          }
        }
        if (school && name === "forkPlan") {
          const {
            forkRims,
            forkStop,
            spurPoint,
            eastEdge,
            westEdge,
            forkCars,
          } = await import("/core/pirez-fork.ts");
          const lights = [...view.world.lamps.values()].flat(),
            posts = [...view.world.trunks.values()].flat();
          const { trunkContact } = await import("/core/contact.ts");
          for (const [s, k] of [
            [-13, -1],
            [9, 1],
            [18, -1],
            [0, 0],
          ]) {
            const site = k
              ? forkPoint(s, (k === 1 ? westEdge : eastEdge)(s) + k * 0.66)
              : spurPoint(forkStop - 0.43, 5.19);
            const fixture = k ? "lamp" : "stop";
            const post = posts.find(
              (p) =>
                p.fixture === fixture &&
                Math.hypot(p.x - site.x, p.z - site.z) < 0.001,
            );
            if (
              !post ||
              !cars.every((_, i) => trunkContact(vehicle(i, site), post))
            )
              throw Error("Falta poste con colisión " + JSON.stringify(site));
            const lamp = at(0, -k * 2.37, site);
            if (
              k &&
              !lights.some(
                ([x, , z]) => Math.hypot(x - lamp.x, z - lamp.z) < 0.001,
              )
            )
              throw Error("Falta luz en " + JSON.stringify(lamp));
          }
          const pts = forkRims[1]
            .slice(0, -1)
            .filter((r, i) => !i || r.station < 25.35)
            .map((r) => at(...r.back, albahaca));
          barriers = {
            count: pts.length,
            hits: pts.filter((p) => view.world.blocked(p, 1.82, 4.35)).length,
          };
          for (const p of forkCars)
            if (
              view.world.blocked(p, cars[p.index].width, cars[p.index].length)
            )
              throw Error("Aparcamiento sobre edificio " + JSON.stringify(p));
          for (let j = 0; j <= 400; j++)
            for (const dir of [-1, 1])
              for (const p of [
                forkLane(-22 + (j * 56) / 400, dir),
                spurLane(16 + (j * 22) / 400, dir),
              ])
                if (view.world.blocked(p, 2, 5))
                  throw Error("Carril cortado " + JSON.stringify(p));
        }
        if (school && name === "zebraPalm") {
          const lights = [...view.world.lamps.values()].flat();
          const posts = [...view.world.trunks.values()].flat();
          const { trunkContact } = await import("/core/contact.ts");
          for (const [site, lamp] of [
            ...[-88, -61, -34, -6.8].map((t) => [
              palmPoint(t, -palmHalfWidth(t) - 0.71),
              palmPoint(t, -palmHalfWidth(t) + 1.57),
            ]),
            ...Array.from({ length: 6 }, (_, i) => [
              terracePoint(10 + i * 30, 2.34),
              terracePoint(10 + i * 30, 0.92),
            ]),
          ]) {
            if (
              !lights.some(
                ([x, , z]) => Math.hypot(x - lamp.x, z - lamp.z) < 0.001,
              )
            )
              throw Error("Falta luz en " + JSON.stringify(lamp));
            const post = posts.find(
              (p) =>
                p.fixture === "lamp" &&
                Math.hypot(p.x - site.x, p.z - site.z) < 0.001,
            );
            if (
              !post ||
              !cars.every((_, i) => trunkContact(vehicle(i, site), post))
            )
              throw Error("Poste sin colisión en " + JSON.stringify(site));
          }
          const pts = terraceRims[1]
            .slice(0, -1)
            .map((r) => terracePoint(r.station, 2.32));
          const hits = pts.filter((p) => view.world.blocked(p, 1.82, 4.35));
          barriers = { count: pts.length, hits: hits.length };
          for (const p of [...palmCars, ...terraceCars])
            if (
              view.world.blocked(p, cars[p.index].width, cars[p.index].length)
            )
              throw Error("Aparcamiento sobre edificio " + JSON.stringify(p));
          for (let j = 0; j <= 400; j++)
            for (const dir of [-1, 1])
              for (const p of [
                palmLane(palmStart + ((palmEnd - palmStart) * j) / 400, dir),
                terraceLane((terraceEnd * j) / 400, dir),
              ])
                if (view.world.blocked(p, 2, 5))
                  throw Error("Carril cortado " + JSON.stringify(p));
        }
        if (name === "aparcamientoHoya") {
          const { landingParking } = await import("/core/hoya-landing.ts");
          const { hullDistance } = await import("/core/contact.ts");
          const { strollerAt } = await import("/core/strolls.ts");
          const posts = [...view.world.trunks.values()].flat();
          const routes = view.world.routes.get("solar");
          if (routes?.length !== 2) throw Error("Faltan paseos junto al solar");
          const middle = net.point(26556, 0.5, false);
          const walking = view.world
            .pedestrians(27, middle, 120)
            .filter((p) => routes.includes(p.path));
          if (walking.length !== (night ? 3 : 9))
            throw Error("Faltan vecinos en la recta " + walking.length);
          for (const path of routes) {
            for (let i = 0; i < path.x.length; i++) {
              const p = {
                x: path.x[i],
                z: path.z[i],
                yaw: net.segment(26556).yaw,
              };
              if (view.world.blocked(p, 1.16, 1.05))
                throw Error("Fachada en acera " + JSON.stringify(p));
              for (const post of posts) {
                if (Math.hypot(p.x - post.x, p.z - post.z) < post.radius + 0.57)
                  throw Error(
                    "Obstáculo en acera " + JSON.stringify([p, post]),
                  );
              }
            }
            const points = Array.from({ length: 48 }, (_, j) =>
              strollerAt(path, 0, (j * (path.length / path.pace)) / 24),
            );
            const slabs = view.world.surface(points);
            for (const [j, p] of points.entries()) {
              const dh = slabs[j] - view.world.pavementLevel(p) - p.elevation;
              if (Math.abs(dh) > 0.035)
                throw Error(
                  "Altura del paseo " + JSON.stringify([dh, p.x, p.z]),
                );
            }
          }
          for (const p of landingParking(net)) {
            const spec = cars[p.index];
            if (view.world.blocked(p, spec.width, spec.length))
              throw Error("Fachada en plaza " + JSON.stringify(p));
            for (const tree of posts)
              if (
                Math.hypot(tree.x - p.x, tree.z - p.z) < 5 &&
                hullDistance(
                  p,
                  spec,
                  { ...tree, yaw: p.yaw },
                  { length: 2 * tree.radius, width: 2 * tree.radius },
                ) < 0.12
              )
                throw Error("Poste en plaza " + JSON.stringify([p, tree]));
          }
        }
        if (school && name === "zebraUp") {
          const { trunkContact } = await import("/core/contact.ts");
          const lights = [...view.world.lamps.values()].flat();
          const posts = [...view.world.trunks.values()].flat();
          for (const t of [28, 56, 82, 104]) {
            const site = riseLane(t, 0),
              light = at(0, 1.59, site),
              stub = at(0, 3.87, site);
            if (
              !lights.some(
                ([x, , z]) => Math.hypot(x - light.x, z - light.z) < 0.001,
              )
            )
              throw Error("Falta luz en " + t);
            const p = posts.find(
              (p) =>
                p.fixture === "lamp" &&
                Math.hypot(p.x - stub.x, p.z - stub.z) < 0.001,
            );
            if (!p) throw Error("Falta poste en " + t);
            for (const i of cars.keys()) {
              if (!trunkContact(vehicle(i, stub), p))
                throw Error("Poste sin colisión en " + t);
              for (const dir of [-1, 1])
                if (trunkContact(vehicle(i, riseLane(t, dir)), p))
                  throw Error("Poste invade calzada en " + t);
            }
          }
          const points = riseRims[1]
            .filter((r) => r.station < -13)
            .map((r) => at(...r.back, albahaca));
          const hits = points.filter((p) => view.world.blocked(p, 1.82, 4.35));
          barriers = { count: points.length, hits: hits.length };
          for (let t = 16; t < 112; t += 0.25)
            for (const dir of [-1, 1]) {
              const p = riseLane(t, dir);
              if (view.world.blocked(p, 2, 5))
                throw Error("Obstáculo en la subida " + t + " / " + dir);
            }
        }
        if (school && name === "courtLot") {
          const points = fenceLine.map((r) => at(r.x, r.y, court));
          const hits = points.filter((p) => view.world.blocked(p, 1.82, 4.35));
          const obstructed = courtCars.filter((c) =>
            view.world.blocked(c, cars[c.index].width, cars[c.index].length),
          );
          if (obstructed.length)
            throw Error(
              "Plazas ocupadas por cerramientos " + JSON.stringify(obstructed),
            );
          barriers = { count: points.length, hits: hits.length };
        }
        if (school && name === "endA") {
          const { aulagaSurvey } = await import("/core/aulaga.ts");
          const q = aulagaSurvey.bank[0].q;
          const points = Array.from({ length: 38 }, (_, i) => 178 + 2 * i);
          const hits = points.filter((u) =>
            view.world.blocked(at(u, q, albahaca), 1.82, 4.35),
          );
          if (
            points.some((u) =>
              view.world.blocked(at(u, 5.1, albahaca), 1.82, 4.35),
            )
          )
            throw Error("El talud invade la calzada este");
          barriers = { hits: hits.length, count: points.length };
        }
        if (school && name === "yardG") {
          const { yardFence } = await import("/apps/web/albahaca.ts");
          const { pirezRims, pirezSurvey } = await import("/core/pirez.ts");
          const west = pirezSurvey.wall[0];
          const points = [
            [159, yardFence],
            [west.intercept - 18 * west.slope, -18],
            [172, -24],
            ...pirezRims[5].map(({ back: [u, q] }) => [u - 0.12, q]),
          ];
          const hits = points.filter(([u, q]) =>
            view.world.blocked(at(u, q, albahaca), 1.82, 4.35),
          );
          barriers = { hits: hits.length, count: points.length };
        }
        const path = view.world.park;
        const lamps = view.world.lamps;
        let shops;
        if (!low && !rain && !night && mall && name === "doors") {
          const { checkShops } = await import("/tools/check-thresholds.mjs");
          shops = checkShops(view.world);
        }
        let thresholds;
        if (
          !rain &&
          !night &&
          (name === "houses" || (!low && name === "diegoPilarAcaciaPaso"))
        ) {
          const { checkThresholds } =
            await import("/tools/check-thresholds.mjs");
          thresholds = checkThresholds(view.world, name === "houses");
        }
        let grainMotion;
        if (
          motion &&
          ["houses", "diegoPilarMimosaCebra", "diegoPilarAcaciaPaso"].includes(
            name,
          )
        ) {
          const { checkRoadMotion } =
            await import("/tools/check-road-grain.mjs");
          grainMotion = checkRoadMotion(view, name);
        }
        let aggregate;
        if (!rain && !night && name === "diegoPilarMimosaCebra") {
          const { checkRoadGrain } =
            await import("/tools/check-road-grain.mjs");
          aggregate = checkRoadGrain(view);
        }
        let plaster;
        if (!low && !rain && !night && name === "entradaHoya") {
          const { checkRoadGrain } =
            await import("/tools/check-road-grain.mjs");
          plaster = checkRoadGrain(view, [
            [0.25, 0.51, 0.26, 0.34],
            [0.32, 0.52, 0.634, 0.682],
          ]);
        }
        let walls;
        if (!low && rain && night && name === "diegoPilarMimosaVioleta") {
          const { checkWallLight } =
            await import("/tools/check-wall-light.mjs");
          walls = checkWallLight(view);
        }
        const gpu = beamGPU
          ? await (await import("/tools/beam-cost.mjs")).beamCost(view, beamGPU)
          : lightGPU
            ? await (
                await import("/tools/light-cost.mjs")
              ).lightCost(view, lightGPU)
            : glassGPU
              ? await (await import("/tools/glass-cost.mjs")).glassCost(view)
              : shopGPU
                ? await (
                    await import("/tools/shop-cost.mjs")
                  ).shopCost(view, shopGPU)
                : undefined;
        return {
          gpu,
          shops,
          aggregate,
          grainMotion,
          thresholds,
          plaster,
          walls,
          light: {
            altitude: view.solar.altitude,
            power: lamps.power.value,
            heads: [...lamps.values()].flat().length,
            maxBeams: lamps.peak,
            overBudget: lamps.overBudget,
            spots: view.night?.street.map((p) => p.intensity) ?? [],
          },
          fixtures,
          service,
          barriers,
          coverage,
          optics,
          contrast,
          name,
          edge,
          way: net.way(edge)[0],
          blocked: view.world.blocked(c, cars[0].width, cars[0].length),
          sectors: view.world.sectors.size,
          triangles: path
            ? path.geometry.getAttribute("position").count / 3
            : undefined,
        };
      };
    },
    {
      low,
      rain,
      dusk,
      night,
      central,
      feria,
      junction,
      mall,
      avenue,
      school,
      motion: process.argv.includes("--motion"),
      shopGPU,
      glassGPU,
      lightGPU,
      beamGPU,
    },
  );
  for (const shot of school
    ? [
        ["zebra0", 12, 2, [0.32, 0.1, 10.48], [0, 0.1, 0], 0],
        ["zebra1", -12, 2, [0.32, 0.35, 10.48], [0, 0.35, 0], 1],
        ["zebraG", 8.6, 2, [0.24, 0, 6.52], [0, 0.04, 0], 4],
        ["zebraUp", 80, 2, [0.24, 0, 6.35], [0, 0.04, 0], 9],
        ["yieldNorth", 78, 1, null, null, 16],
        ["yieldSouth", 98, 1, null, null, 15],
        ["yieldApproach", 100, 2, [69, -1.69, 1.66], [57, 0.12, 0.75], 16],
        [
          "yieldApproachSouth",
          77,
          2,
          [107, 1.41, 2.52],
          [119, -0.75, 0.88],
          15,
        ],
        ["yieldMirror", 68.95, 1, null, null, 16],
        ["yieldPass", 107.5, 0, [114, -2.36, 2.29], [105, -0.38, 0.77], 15],
        ["yieldSide", 68.5, 0, [61, 1.62, 1.74], [69, -0.35, 0.9], 16],
        ["yieldBack", 90.5, 1, null, null, 16],
        ["yieldBackRear", 90.5, 0, [65, -1.7, 1.66], [76, -0.8, 0.87], 16],
        ["yieldBackHeld", 85.5, 0, [96, -1.13, 2.1], [107, 0.25, 1.13], 15],
        ["hillApron", 9, 2, [-11.6, 2.6, 2.12], [-2, 1.4, 1.23], 23],
        ["hillRoad", 9, 2, [-10, 16, 2.4], [-3, 6, 2.16], 23],
        ["hillSteps", 9, 2, [-4.8, 14, 9.3], [-1.3, 3, 1.4], 23],
        ["hillPath", 9, 2, [12, 15, 2.1], [-1, 15, 1.4], 23],
        ["hillTop", 9, 2, [-1, 8.98, 1.81], [-1, 1.4, 1.3], 23],
        ["hillPlan", 9, 2, [0.1, 10, 26], [0, 10, 0], 23],
        ["pitchRed", 9, 2, [-2, -16, 13.8], [16, -31, 1.05], 23],
        ["pitchBasket", 9, 2, [12.4, -26.2, 2.4], [7.3, -39.15, 3.8], 23],
        ["pitchHall", 9, 2, [14, -32, 4.2], [32, -31, 1.45], 23],
        ["pitchGround", 9, 2, [20, -21, 47], [20, -21.03, 0], 23],

        ["diegoRetail", 65, 2, [77, -28, 61], [77, -28.01, 0], 23],
        ["diegoRetailLow", 85, 2, [96, 3.8, 3.6], [83, -14, 2], 23],
        ["diegoParque", 51, 2, [59, -0.84, 2], [70, -11.8, 1.37], 23],
        ["diegoSteps", 62, 2, [90, 3.16, 1.81], [98, 1.7, 0.73], 23],
        [
          "diegoPilarShade",
          -76363,
          2,
          [25.1, 9.1, 2.14],
          [50, 15.14, 2.36],
          23,
        ],
        [
          "diegoPilarPasilloFachada",
          -76366,
          2,
          [125, 89, 2.1],
          [107, 101, 6.2],
          23,
        ],
        [
          "diegoPilarPasilloHoja",
          -76366,
          2,
          [116.78, 109.18, 1.52],
          [114.72, 109.95, 1.43],
          23,
        ],
        [
          "diegoPilarPasilloZocalo",
          -76366,
          2,
          [114.15, 107.39, 0.87],
          [114.16, 108.86, 0.77],
          23,
        ],
        [
          "diegoPilarPasilloBanda",
          -76366,
          2,
          [109.19, 98.31, 1.33],
          [102.49, 94.08, 1.42],
          23,
        ],
        [
          "diegoPilarPasilloPortal",
          -76366,
          2,
          [121, 112, 1.66],
          [114.7, 109.5, 1.98],
          23,
        ],
        [
          "diegoPilarPasilloCubiertas",
          -76366,
          2,
          [121, 111, 48],
          [107, 109, 3],
          23,
        ],
        [
          "diegoPilarPasilloEsquina",
          56621,
          2,
          [134.72, 148.72, 0.64],
          [133.81, 146.83, 0.26],
          23,
        ],
        [
          "diegoPilarPasilloChaflan",
          56621,
          2,
          [146.32, 116.7, 0.55],
          [145.06, 118.92, 0.2],
          23,
        ],
        [
          "diegoPilarPasilloInteriorCurva",
          56621,
          2,
          [146.1, 108.8, 1.26],
          [142.5, 118.6, 0.78],
          23,
        ],
        [
          "diegoPilarPasilloRetorno",
          56621,
          2,
          [141.2, 102.2, 1.36],
          [132.4, 94.6, 0.79],
          23,
        ],
        [
          "diegoPilarPasilloPaseo",
          56621,
          2,
          [147.4, 116.5, 1.56],
          [141, 96, 1.4],
          23,
        ],
        [
          "diegoPilarPasilloTalud",
          56621,
          2,
          [135, 88.8, 1.55],
          [148, 105, 1.2],
          23,
        ],
        [
          "diegoPilarPasilloAro",
          56621,
          2,
          [151.2, 111.4, 52],
          [142, 111, 1.1],
          23,
        ],
        [
          "diegoPilarPasilloPalmas",
          56620,
          2,
          [124.6, 141, 1.58],
          [129, 114, 1.32],
          23,
        ],
        [
          "diegoPilarPasilloAcera",
          56621,
          2,
          [139.5, 109, 1.64],
          [125, 127, 1.28],
          23,
        ],
        [
          "diegoPilarPasilloPlazas",
          56621,
          2,
          [149, 126, 37],
          [128, 118, 0],
          23,
        ],
        [
          "diegoPilarPasillosPlan",
          -76366,
          2,
          [116, 95, 29],
          [116, 94.99, 0],
          23,
        ],
        [
          "diegoPilarPasilloInterior",
          -76366,
          2,
          [117.2, 107.5, 1.65],
          [110, 97, 0.3],
          23,
        ],
        [
          "diegoPilarPasilloExterior",
          -76366,
          2,
          [125.3, 100.9, 1.6],
          [118, 89.5, 0.7],
          23,
        ],
        [
          "diegoPilarPasilloCruce",
          -76366,
          2,
          [126.3, 105, 10.1],
          [116.5, 95.6, 0.25],
          23,
        ],
        ["diegoPilarAcceso", -76366, 2, [120, 81, 32], [120, 80.99, 0], 23],
        [
          "diegoPilarPalmeras",
          -76366,
          2,
          [130, 85.8, 1.7],
          [113, 74, 1.08],
          23,
        ],
        [
          "diegoPilarSalida",
          76365,
          2,
          [109, 75.5, 1.58],
          [126, 87.6, 1.18],
          23,
        ],
        ["diegoPilarGuillermo", -76363, 2, [96, 63, 1.65], [115, 74, 1], 23],
        ["diegoPilarPasoPlan", -76363, 2, [109, 71, 44], [109, 70.99, 0], 23],
        ["diegoPilarPaseo", -76363, 2, [117, 72.7, 1.65], [99, 58, 1.3], 23],
        ["diegoPilarPaso", -76363, 2, [119, 68, 6], [104, 71, 0.5], 23],
        ["diegoPilarEast", -76363, 2, [102, 61.2, 4.1], [82, 36, 1.35], 23],
        ["diegoPilarEastWalk", -76363, 2, [96, 46, 1.82], [70, 28.1, 1.45], 23],
        ["diegoPilarEastPlan", -76363, 2, [87, 2, 81], [87, 1.99, 0], 23],
        [
          "diegoPilarTrailEast",
          56609,
          2,
          [74, -33.7, 2.85],
          [95, -42, 1.1],
          23,
        ],

        ["diegoPilarRow", -76363, 2, [32, -4.2, 5.6], [64, 21.42, 1.49], 23],
        ["diegoPilarBank", 56609, 2, [28, -36, 3.3], [6, -22, 0.61], 23],

        ["diegoPilarPark", 56609, 2, [-3, -4.26, 3.8], [13, -24.12, 1], 23],
        ["diegoPilarTrail", 56609, 2, [19, -14.5, 2.04], [48, -25.1, 0.95], 23],
        ["diegoPilarParkPlan", 56609, 2, [25, -19, 54], [25, -19.01, 0], 23],

        [
          "diegoPilarZebra",
          224661,
          2,
          [-108, -6.69, 2.4],
          [-87.6, -11.8, 1.52],
          23,
        ],
        [
          "diegoPilarWalkWest",
          224661,
          2,
          [-103.55, -4.65, 1.76],
          [-96.5, -11.35, 1.19],
          23,
        ],
        [
          "diegoPilarWalkSide",
          -224662,
          2,
          [-93.1, -15.99, 2.1],
          [-99.25, -8.7, 1.2],
          23,
        ],
        [
          "diegoPilarWalkHigh",
          224662,
          2,
          [-91.9, -1.7, 6.1],
          [-98.1, -10, 1.16],
          23,
        ],
        [
          "diegoPilarNet",
          224663,
          2,
          [-75.88, -9.41, 2.82],
          [-60.1, -25.1, 2.54],
          23,
        ],

        [
          "diegoPilarReinaWalk",
          224672,
          2,
          [-239.8, -20.51, 12.8],
          [-227.88, -8.72, 0.1],
          23,
        ],
        [
          "diegoPilarReinaPalm",
          25542,
          2,
          [-213.5, 39.38, 14.63],
          [-223.18, 30.1, 0.2],
          23,
        ],
        // The probe covers the southern end of Profesor Reina too. Load
        // from the junction so row 64 is resident even with a 3×3 window.
        [
          "diegoPilarMercedesPlan",
          25541,
          2,
          [-322, 180, 69],
          [-322, 180.03, 0],
          23,
        ],
        [
          "diegoPilarMercedesPlanta",
          25534,
          2,
          [-318, 178, 58],
          [-320, 178.03, 0],
          23,
        ],
        [
          "diegoPilarMercedesNorte",
          -224676,
          2,
          [-322, 169, 1.49],
          [-297, 170, 1.15],
          23,
        ],
        [
          "diegoPilarMercedesSur",
          188757,
          2,
          [-335, 184, 1.43],
          [-323, 200, 1.1],
          23,
        ],
        [
          "diegoPilarMercedesArco",
          188755,
          2,
          [-345, 191, 1.6],
          [-333, 180, 1.18],
          23,
        ],
        [
          "diegoPilarMercedesBandas",
          25534,
          2,
          [-310, 194, 1.36],
          [-284, 159, 1.05],
          23,
        ],
        ["diegoPilarMercedesCab", 25534, 1, null, null, 23],
        [
          "diegoPilarMercedesBloque",
          -25534,
          2,
          [-295, 175, 2.4],
          [-352, 183, 12.4],
          23,
        ],
        [
          "diegoPilarMercedesEste",
          -25534,
          2,
          [-291, 168, 1.65],
          [-320, 183, 1.5],
          23,
        ],
        [
          "diegoPilarMercedesJardin",
          -25534,
          2,
          [-303, 178, 1.58],
          [-324, 181, 1.2],
          23,
        ],
        [
          "diegoPilarJuan403Plan",
          19390,
          2,
          [-14, -8, 134],
          [-14, -8.01, 0],
          23,
        ],
        [
          "diegoPilarJuan403Entrada",
          19387,
          2,
          [-55, 2.1, 1.56],
          [-23, 1.6, 1.22],
          23,
        ],
        [
          "diegoPilarJuan403Parada",
          19390,
          2,
          [11, -1, 3.55],
          [27, 4.7, 1.37],
          23,
        ],
        [
          "diegoPilarJuan403Puertas",
          19390,
          2,
          [37, 7.63, 1.73],
          [24, 4.67, 1.43],
          23,
        ],
        ["diegoPilarJuan403Cruce", 19390, 2, [-16, 9, 7], [-30, -1, 1], 23],
        ["diegoPilarJuan403Patios", 19390, 2, [-2, -16, 75], [-9, 31, 5], 23],
        ["diegoPilarJuan403Fachada", 19390, 2, [68, -4, 4], [32, 11, 6.8], 23],
        [
          "diegoPilarJuan403Mediana",
          19390,
          2,
          [3, -12, 16],
          [-26, -9.6, 1.5],
          23,
        ],
        [
          "diegoPilarJuan404Parada",
          100015,
          2,
          [19, 7.43, 2.1],
          [41, 4.8, 1.38],
          23,
        ],
        [
          "diegoPilarJuan404Puertas",
          100015,
          2,
          [53, 7.26, 1.68],
          [38, 4.64, 1.48],
          23,
        ],
        [
          "diegoPilarJuan404Cruce",
          100014,
          2,
          [-19, 3.4, 1.63],
          [8, 3.1, 1.08],
          23,
        ],
        [
          "diegoPilarJuan404Torres",
          100012,
          2,
          [-103, -5, 2],
          [-61, 15, 12],
          23,
        ],
        [
          "diegoPilarJuan404Locales",
          100014,
          2,
          [-26, -4, 2.1],
          [9, 15, 4.6],
          23,
        ],
        ["diegoPilarJuan404Portal", 100014, 2, [8, -10, 3], [0, 16, 4.3], 23],
        ["diegoPilarJuan404Plaza", 100015, 2, [56, 2, 2.1], [85, 26, 4.1], 23],
        ["diegoPilarJuan404Galeria", 100015, 2, [79, 19, 3], [38, 48, 6], 23],
        [
          "diegoPilarJuan404Garaje",
          100015,
          2,
          [131, 12, 4],
          [119, 37, 2.1],
          23,
        ],
        ["diegoPilarJuan404Centro", 100014, 2, [-9, 25, 132], [14, 45, 2], 23],
        ["diegoPilarJuan404Vista", 100014, 2, [-47, -4, 23], [6, -8, 1], 23],
        [
          "diegoPilarMimosaVioleta",
          30849,
          2,
          [116, -48.3, 1.56],
          [92, -48.54, 1.33],
          23,
        ],
        [
          "diegoPilarMimosaCebra",
          30850,
          2,
          [56, -48.9, 1.61],
          [42, -49, 1.4],
          23,
        ],
        [
          "diegoPilarMimosaPlanoV",
          30850,
          2,
          [72, -47, 76],
          [71.99, -47, 0],
          23,
        ],
        [
          "diegoPilarMimosaNardo",
          30851,
          2,
          [7, -49.59, 1.56],
          [-21, -50, 1.26],
          23,
        ],
        [
          "diegoPilarMimosaPasoH",
          30851,
          2,
          [-19, -50.34, 1.58],
          [-33, -52.92, 1.24],
          23,
        ],
        [
          "diegoPilarMimosaBus",
          229030,
          2,
          [-15.89, -32.8, 1.62],
          [-18, -57, 1.47],
          23,
        ],
        [
          "diegoPilarMimosaPlanoN",
          30851,
          2,
          [-15, -50, 56],
          [-15.01, -50, 0],
          23,
        ],
        [
          "diegoPilarAcaciaPortal",
          159652,
          2,
          [-31, -3.15, 1.53],
          [-36.4, -7.3, 1.16],
          23,
        ],
        [
          "diegoPilarAcaciaPortalB",
          159655,
          2,
          [43, -2.62, 1.5],
          [47.6, -7.34, 1.37],
          23,
        ],
        ["diegoPilarAcaciaPlanO", 159652, 2, [-40, 0, 84], [-40.01, 0, 0], 23],
        [
          "diegoPilarAcaciaPlanE",
          159655,
          2,
          [34, -12, 84],
          [33.99, -12, 0],
          23,
        ],
        [
          "diegoPilarAcaciaBajada",
          159652,
          2,
          [-34, -0.9, 1.56],
          [0, -1, 0.9],
          23,
        ],
        [
          "diegoPilarAcaciaStop",
          56949,
          2,
          [12.4, -21, 1.56],
          [11.6, -3, 0.9],
          23,
        ],
        [
          "diegoPilarAcaciaPaso",
          159655,
          2,
          [44, -1.2, 1.56],
          [66, -0.8, 0.9],
          23,
        ],
        [
          "diegoPilarAcaciaVado",
          159652,
          2,
          [-20, -3.6, 1.7],
          [-30, 3.3, 0.2],
          23,
        ],
        [
          "diegoPilarAcaciaGaraje",
          159655,
          2,
          [7.2, -2.4, 2.1],
          [5.4, 8, 0.2],
          23,
        ],
        ["diegoPilarAcaciaVista", 159655, 2, [32, 10, 15], [6, -8, 0], 23],
        ["diegoPilarIsletaPlan", 63210, 2, [1, -3, 66], [0.99, -3, 0], 23],
        ["diegoPilarIsletaVista", 63210, 2, [-7, 23, 15], [1, 0, 0], 23],
        [
          "diegoPilarIsletaOeste",
          159656,
          2,
          [-9, 9, 1.56],
          [-4.8, -1, 0.7],
          23,
        ],
        [
          "diegoPilarIsletaSur",
          159656,
          2,
          [-5.4, 7, 1.56],
          [3.2, 7.4, 0.7],
          23,
        ],
        [
          "diegoPilarIsletaBosch",
          63208,
          2,
          [12, -22.5, 1.56],
          [4, -5, 0.6],
          23,
        ],
        ["diegoPilarIsletaCoco", 33840, 2, [0.5, -4, 1.56], [-9, -8, 0.6], 23],
        ["diegoPilarIsletaPaso", 63210, 2, [8.6, 2, 1.56], [6.8, 17, 0.5], 23],
        ["diegoPilarMimosaPlan", 56860, 2, [63, 1, 112], [62.99, 1, 0], 23],
        ["diegoPilarMimosa454", 56860, 2, [80, 1.3, 1.65], [64, 5.1, 1.45], 23],
        [
          "diegoPilarMimosa506",
          56860,
          2,
          [99, -1.7, 1.68],
          [118, -4.7, 1.52],
          23,
        ],
        ["diegoPilarMimosaGiro", 56860, 2, [-15, -24, 8], [0, -1, 1.4], 23],
        ["diegoPilarOjedaPlan", 227822, 2, [0, 3, 118], [0, 2.99, 0], 23],
        ["diegoPilarOjedaVista", 227822, 2, [-45, 70, 37], [0, 2, 1.3], 23],
        ["diegoPilarOjedaSur", 227822, 2, [-24, 58, 1.57], [-7, 31, 1.03], 23],
        ["diegoPilarOjedaNardo", 227822, 2, [-48, -40, 1.6], [-20, -21, 1], 23],
        ["diegoPilarOjedaBarry", 227822, 2, [56, 27, 1.5], [30, 12, 1.35], 23],
        [
          "diegoPilarOjedaNorte",
          227822,
          2,
          [33, -54, 1.57],
          [16, -32, 1.12],
          23,
        ],
        ["diegoPilarOjedaIsla", 227822, 2, [4, 25, 2.9], [21, 8, 2], 23],
        ["diegoPilarOjedaGaraje", 227822, 2, [0, 69, 12], [-25, 48, 0.5], 23],
        ["diegoPilarGregorioPlan", 229004, 2, [0, 0, 124], [0, -0.01, 0], 23],
        ["diegoPilarGregorioVista", 229004, 2, [-28, 66, 34], [1, 1, 1], 23],
        [
          "diegoPilarGregorioNorte",
          229004,
          2,
          [16, -48, 1.56],
          [6, -26, 1.3],
          23,
        ],
        ["diegoPilarGregorioSur", 229004, 2, [2, 60, 1.57], [5, 30, 1.03], 23],
        [
          "diegoPilarGregorioOeste",
          229004,
          2,
          [-53, -20, 1.66],
          [-25, -6, 1.29],
          23,
        ],
        [
          "diegoPilarGregorioPaseo",
          229004,
          2,
          [47, 25, 1.69],
          [19, 6, 1.45],
          23,
        ],
        [
          "diegoPilarGregorioIsla",
          229004,
          2,
          [21, -26, 1.65],
          [-9, -16, 3.8],
          23,
        ],
        [
          "diegoPilarGregorioManzanilla",
          229004,
          2,
          [-43, 43, 1.63],
          [-21, 15, 1.12],
          23,
        ],
        ["diegoPilarGregorioJuan", 229004, 2, [30, -53, 12], [-4, -3, 1.5], 23],
        ["diegoPilarGregorioFelo", 229004, 2, [-8, 18, 8], [-15, 62, 1.25], 23],
        [
          "diegoPilarRingWalk",
          30840,
          2,
          [7, 40.5, 1.58],
          [15.81, 47.51, 1.16],
          23,
        ],
        [
          "diegoPilarRingRise",
          30840,
          2,
          [26.1, 83.8, 12.7],
          [12.89, 37.83, 0.38],
          23,
        ],
        ["diegoPilarRingBands", 30840, 2, [24.42, 83, 1.53], [18, 57, 0.8], 23],
        [
          "diegoPilarRingBus",
          25530,
          2,
          [19.84, -32.84, 2.1],
          [7.2, -19.98, 1.56],
          23,
        ],
        [
          "diegoPilarRingPaseoPlan",
          20884,
          2,
          [-2, -10, 49],
          [-2, -9.98, 0],
          23,
        ],
        [
          "diegoPilarRingPaseoIn",
          20884,
          2,
          [-23.6, 1.46, 1.44],
          [8, 1.32, 0.82],
          23,
        ],
        [
          "diegoPilarRingPaseoOut",
          20888,
          2,
          [12.02, -24.19, 1.56],
          [-12.75, -24.16, 0.85],
          23,
        ],
        [
          "diegoPilarRingPaseoAxis",
          20884,
          2,
          [-0.14, 7.39, 1.72],
          [-0.17, -15.86, 1.43],
          23,
        ],
        [
          "diegoPilarRingPaseoPlaza",
          20884,
          2,
          [-17, -10.07, 1.7],
          [10, -10.36, 1.28],
          23,
        ],
        [
          "diegoPilarRingPaseoWest",
          20884,
          2,
          [-28.52, -16.2, 14.7],
          [4.5, -8.6, 0.59],
          23,
        ],
        [
          "diegoPilarRingPaseoBus",
          20888,
          2,
          [-7.6, -17.21, 1.79],
          [4.8, -23.21, 1.15],
          23,
        ],
        [
          "diegoPilarRingPaseoPaso",
          20884,
          2,
          [7.8, 5.63, 1.68],
          [-6.84, 0.93, 1.12],
          23,
        ],
        [
          "diegoPilarRingPaseoRefugio",
          20884,
          2,
          [-8.37, -12.53, 1.74],
          [1.3, -10.65, 1.24],
          23,
        ],
        [
          "diegoPilarRingPaseoAlto",
          20883,
          2,
          [-175, -10.07, 46],
          [-175, -10.05, 0],
          23,
        ],
        [
          "diegoPilarRingPaseoLargo",
          20883,
          2,
          [-105, -10.21, 86],
          [-105, -10.18, 0],
          23,
        ],
        [
          "diegoPilarRingPaseoCima",
          20889,
          2,
          [-163.4, -24.12, 1.56],
          [-192, -23.9, 1.06],
          23,
        ],
        [
          "diegoPilarRingPaseoDesdeArriba",
          20883,
          2,
          [-182.5, 1.82, 1.63],
          [-136, 1.85, 1.33],
          23,
        ],
        [
          "diegoPilarRingPaseoRampa",
          20883,
          2,
          [-182.76, 6.52, 1.72],
          [-178.98, -1.47, 0.5],
          23,
        ],
        [
          "diegoPilarRingPaseoJuntas",
          20883,
          2,
          [-156, -9.6, 1.73],
          [-132, -10.32, 1.28],
          23,
        ],
        [
          "diegoPilarRingPaseoTrama",
          20883,
          2,
          [-139, -10.13, 15.8],
          [-125, -10.55, 0],
          23,
        ],
        [
          "diegoPilarRingPaseoCurva",
          20883,
          2,
          [-50, 5.05, 21],
          [-34, -3.96, 1],
          23,
        ],
        [
          "diegoPilarRingPaseoParadas",
          20883,
          2,
          [-68, -9.84, 16.3],
          [-42, -9.84, 0.6],
          23,
        ],
        [
          "diegoPilarRingPaseoAnden",
          20883,
          2,
          [-44, 5.7, 1.75],
          [-57.8, 4.59, 1.36],
          23,
        ],
        [
          "diegoPilarRingPaseoGuagua",
          20889,
          2,
          [-51.2, -26.44, 1.72],
          [-31, -24.28, 1.16],
          23,
        ],
        [
          "diegoPilarRingPaseoCuesta",
          20889,
          2,
          [-56, -24.18, 1.4],
          [-109, -24.4, 0.74],
          23,
        ],
        [
          "diegoPilarRingPaseoTechos",
          20883,
          2,
          [-108, 42, 118],
          [-108, 41.98, 0],
          23,
        ],
        [
          "diegoPilarRingPaseoFachada",
          20883,
          2,
          [-96, -8, 1.77],
          [-120, 15, 8.6],
          23,
        ],
        [
          "diegoPilarRingPaseoPeaton",
          20889,
          2,
          [-187.58, -17.18, 1.74],
          [-176.65, -22.3, 0.96],
          23,
        ],
        [
          "diegoPilarRingPaseoJardin",
          20889,
          2,
          [-124.76, -28.11, 1.84],
          [-107.33, -26.78, 1.06],
          23,
        ],
        ["diegoPilarRingPlan", 25530, 2, [0, 1, 73], [0, 1.02, 0], 23],
        [
          "diegoPilarRingEast",
          25530,
          2,
          [22.8, 7.86, 1.58],
          [11, -19, 1.08],
          23,
        ],
        [
          "diegoPilarRingSouth",
          25530,
          2,
          [13.18, 32.15, 1.56],
          [7.83, 6.21, 1],
          23,
        ],
        [
          "diegoPilarRingArch",
          25530,
          2,
          [-32.61, -12, 1.51],
          [-16, 2, 1.05],
          23,
        ],
        [
          "diegoPilarRingReina",
          25530,
          2,
          [19.54, -33.16, 1.51],
          [6, -19.5, 1.05],
          23,
        ],
        ["diegoPilarRingCab", -25530, 1, null, null, 23],
        [
          "diegoPilarRingTower",
          25530,
          2,
          [-16.3, -16.22, 1.67],
          [29, -2, 7],
          23,
        ],
        ["diegoPilarRingWest", 25530, 2, [-29, -28.3, 17.4], [2, 1.02, 0], 23],
        [
          "diegoPilarTaludPlan",
          -25531,
          2,
          [-388, 271, 58],
          [-388, 271.03, 0],
          23,
        ],
        [
          "diegoPilarTaludHigh",
          -25531,
          2,
          [-401, 288, 26],
          [-401, 288.03, 0],
          23,
        ],
        [
          "diegoPilarTaludWalk",
          -25531,
          2,
          [-402.4, 278.6, 1.58],
          [-403, 286, 1.1],
          23,
        ],
        [
          "diegoPilarTaludNear",
          25530,
          2,
          [-401.1, 293.7, 1.67],
          [-403, 284.5, 1.04],
          23,
        ],
        [
          "diegoPilarTaludBandas",
          25532,
          2,
          [-386.34, 270.1, 1.48],
          [-352, 236.34, 1.19],
          23,
        ],
        [
          "diegoPilarTaludVuelta",
          -25532,
          2,
          [-378, 257, 1.49],
          [-404, 287, 1.26],
          23,
        ],
        ["diegoPilarTaludCab", -25532, 1, null, null, 23],
        [
          "diegoPilarRectaHigh",
          -25533,
          2,
          [-343, 225, 52],
          [-343, 225.03, 0],
          23,
        ],
        [
          "diegoPilarRectaWalk",
          -25533,
          2,
          [-356.8, 231.4, 1.58],
          [-356.7, 240, 1.01],
          23,
        ],
        [
          "diegoPilarRectaNear",
          25532,
          2,
          [-355.2, 246.3, 1.59],
          [-357, 237, 1.11],
          23,
        ],
        [
          "diegoPilarRectaBandas",
          -25533,
          2,
          [-330.85, 210.77, 1.39],
          [-350.4, 230.45, 1.02],
          23,
        ],
        [
          "diegoPilarRectaVuelta",
          25533,
          2,
          [-354, 238.4, 1.49],
          [-324, 208, 1.41],
          23,
        ],
        ["diegoPilarRectaCab", -25533, 1, null, null, 23],
        ["diegoPilarSurPlan", 25541, 2, [-281, 145, 49], [-281, 145.04, 0], 23],
        ["diegoPilarSurHigh", 25535, 2, [-278, 157, 25], [-283, 151, 0], 23],
        [
          "diegoPilarSurNear",
          25535,
          2,
          [-278.1, 155.28, 1.57],
          [-284, 150.51, 1.04],
          23,
        ],
        [
          "diegoPilarSurWalk",
          25537,
          2,
          [-272.84, 142.35, 1.68],
          [-281.15, 152.5, 1.08],
          23,
        ],
        [
          "diegoPilarSurBands",
          -25538,
          2,
          [-268.08, 115.91, 1.56],
          [-272.17, 133.7, 0.53],
          23,
        ],
        ["diegoPilarSurCab", 25535, 1, null, null, 23],
        [
          "diegoPilarBarryPlan",
          89706,
          2,
          [-267, -52, 49],
          [-267, -51.95, 0],
          23,
        ],
        [
          "diegoPilarBarryWest",
          57014,
          2,
          [-271.56, -46.96, 2.38],
          [-281.92, -54.23, 1.24],
          23,
        ],
        [
          "diegoPilarBarryWait",
          89704,
          2,
          [-258.93, -55.47, 1.34],
          [-254.44, -57.81, 1.03],
          23,
        ],
        [
          "diegoPilarBarryWatch",
          89704,
          2,
          [-256.25, -52.38, 1.66],
          [-254.17, -57.45, 0.95],
          23,
        ],
        [
          "diegoPilarBarryClear",
          89704,
          2,
          [-258.93, -55.47, 1.34],
          [-254.44, -57.81, 1.03],
          23,
        ],

        [
          "diegoPilarBarryEast",
          89704,
          2,
          [-262.54, -49.22, 1.71],
          [-251.17, -58.72, 1.03],
          23,
        ],
        [
          "diegoPilarBarryPlaza",
          89706,
          2,
          [-237.4, -31.4, 33],
          [-238.2, -31.6, 0],
          23,
        ],
        [
          "diegoPilarBarrySolar",
          57014,
          2,
          [-267.77, -44.67, 1.67],
          [-277.55, -66.5, 1.2],
          23,
        ],
        [
          "diegoPilarBarryStop",
          57014,
          2,
          [-279.41, -51.25, 1.52],
          [-265.2, -43.27, 1.05],
          23,
        ],
        [
          "diegoPilarBarryHill",
          57014,
          2,
          [-295, -60.44, 2.38],
          [-272.1, -48.47, 1.23],
          23,
        ],
        [
          "diegoPilarBarryCourt",
          89703,
          2,
          [-242.2, -64.7, 2.09],
          [-259.2, -49.91, 1],
          23,
        ],
        [
          "diegoPilarPlazaPost",
          188731,
          2,
          [-267.35, -14.5, 1.74],
          [-271.56, -18.54, 1.04],
          23,
        ],
        [
          "diegoPilarPlazaPostBox",
          188731,
          2,
          [-269.57, -20.4, 1.51],
          [-272.21, -19.67, 1.12],
          23,
        ],
        [
          "diegoPilarPlazaPlay",
          188738,
          2,
          [-246.36, -4.21, 1.71],
          [-241.76, 1.36, 1.09],
          23,
        ],
        [
          "diegoPilarPlazaPlayHigh",
          188738,
          2,
          [-233.06, 2.95, 2.95],
          [-238.21, 10.22, 1.07],
          23,
        ],
        [
          "diegoPilarPlazaFirst",
          188731,
          2,
          [-276.09, -7.12, 2.13],
          [-266.74, -14.8, 1.18],
          23,
        ],
        [
          "diegoPilarPlazaLast",
          188738,
          2,
          [-245.14, -5.19, 2.05],
          [-251.77, 1.84, 1.01],
          23,
        ],
        [
          "diegoPilarPlazaSign",
          228913,
          2,
          [-262.61, -9.41, 1.62],
          [-254, -4.58, 1.94],
          23,
        ],
        [
          "diegoPilarPlazaPlan",
          188732,
          2,
          [-268, 34, 112],
          [-268, 33.96, 0],
          23,
        ],
        [
          "diegoPilarPlazaStop",
          188738,
          2,
          [-256.82, 8.35, 1.56],
          [-245, -4.13, 1.23],
          23,
        ],
        [
          "diegoPilarPlazaAisle",
          188732,
          2,
          [-278, 3.8, 1.5],
          [-291.9, 28.22, 1.29],
          23,
        ],
        [
          "diegoPilarPlazaBus",
          228913,
          2,
          [-266, -19.8, 1.65],
          [-252, -4.28, 1.21],
          23,
        ],
        [
          "diegoPilarPlazaBend",
          228911,
          2,
          [-267.86, -31.51, 1.55],
          [-264.6, -18.54, 1.31],
          23,
        ],
        [
          "diegoPilarPlazaSouth",
          25539,
          2,
          [-264.49, 92.27, 1.59],
          [-260.48, 62.93, 1.29],
          23,
        ],
        [
          "diegoPilarPlazaCourt",
          -228915,
          2,
          [-240.84, -10.88, 1.59],
          [-261.3, -17, 1.44],
          23,
        ],
        ["diegoPilarPlazaAerial", 188732, 2, [-224, 34, 38], [-268, 5, 4], 23],
        [
          "diegoPilarPlazaRoof",
          188734,
          2,
          [-240.85, 98.18, 65],
          [-297, 44, 21],
          23,
        ],
        [
          "diegoPilarPlazaLoop",
          188735,
          2,
          [-292.14, 56.15, 1.59],
          [-288, 69, 1.11],
          23,
        ],
        [
          "diegoPilarPlazaPlatform",
          188731,
          2,
          [-267, -10, 13],
          [-257, -7.42, 0.5],
          23,
        ],
        [
          "diegoPilarPlazaMerge",
          224671,
          2,
          [-231, -10.68, 1.48],
          [-250, -9.6, 1.39],
          23,
        ],
        [
          "diegoPilarReinaPlan",
          224658,
          2,
          [-207.94, 8, 66],
          [-207.94, 7.99, 0],
          23,
        ],
        ["diegoPilarReinaIsland", 224659, 2, [-192, 2.1, 28], [-192, 2, 0], 23],
        [
          "diegoPilarReinaWest",
          224673,
          2,
          [-236.55, -7.11, 1.58],
          [-204.2, -7.44, 1.48],
          23,
        ],
        [
          "diegoPilarReinaEast",
          -224660,
          2,
          [-153.8, -11.15, 1.61],
          [-188.63, -10.51, 1.5],
          23,
        ],
        [
          "diegoPilarReinaGive",
          224658,
          2,
          [-198.3, -7.52, 1.65],
          [-169.62, -7.89, 1.57],
          23,
        ],
        [
          "diegoPilarReinaSlip",
          224655,
          2,
          [-204.84, -2.62, 1.75],
          [-199.72, 10.22, 1.57],
          23,
        ],
        [
          "diegoPilarReinaStop",
          224656,
          2,
          [-200.49, 2.81, 1.56],
          [-201.42, 14.61, 1.29],
          23,
        ],
        [
          "diegoPilarReinaSouth",
          25542,
          2,
          [-237.46, 42.82, 1.63],
          [-210.73, 24.13, 1.58],
          23,
        ],
        [
          "diegoPilarReinaMerge",
          224669,
          2,
          [-189.33, 8, 1.77],
          [-164.82, -8.2, 1.51],
          23,
        ],
        [
          "diegoPilarReinaPark",
          -25543,
          2,
          [-203.81, 13.43, 2.43],
          [-236.23, 11.44, 1.73],
          23,
        ],
        [
          "diegoPilarReinaAerial",
          224659,
          2,
          [-167.8, 24.04, 23.61],
          [-205.7, 1.24, 2.5],
          23,
        ],
        [
          "diegoPilarReinaReturn",
          -224669,
          2,
          [-185.07, 1.94, 1.56],
          [-216.06, 22.94, 1.33],
          23,
        ],
        ["diegoPilarWestPlan", 224663, 2, [-66, -9.6, 50], [-66, -9.61, 0], 23],
        ["diegoPilarCross", 224662, 2, [-98, -9.6, 21], [-98, -9.61, 0], 23],
        [
          "diegoPilarArrival",
          -224664,
          2,
          [-46, -11.81, 1.55],
          [-89, -11.5, 1.3],
          23,
        ],
        [
          "diegoPilarCourts",
          224663,
          2,
          [-83, -6.75, 3.8],
          [-46, -19.8, 3.1],
          23,
        ],
        [
          "diegoPilarAlong",
          224664,
          2,
          [-62, -8.1, 2.22],
          [-13, -8.52, 1.32],
          23,
        ],
        [
          "diegoPilarWestCurve",
          224665,
          2,
          [-43, -7.41, 3.9],
          [-20, -7.4, 1.39],
          23,
        ],
        ["diegoPilarFromEast", -224664, 1, null, null, 23],
        ["diegoPilarFromWest", 224660, 1, null, null, 23],

        ["diegoPilarTriangle", 56609, 2, [-14, 4, 23], [-32, 22, 2.1], 23],
        ["diegoPilarCopings", 56609, 2, [-8, 2, 2.36], [-32, 15, 2.4], 23],
        ["diegoPilarRoofs", 56609, 2, [-11, 82, 72], [-62, 209, 29], 23],
        ["diegoPilarMirador", 56609, 2, [10, 18, 29], [-301, -94, 8], 23],
        ["diegoPilarPanorama", 56609, 2, [-15, -4, 36], [23, 312, 9], 23],
        ["diegoPilarStop", 56668, 1, null, null, 23],
        [
          "diegoPilarDonanteLeft",
          56608,
          2,
          [0.13, 42.51, 1.24],
          [-11.23, 53.41, 1.06],
          23,
        ],
        [
          "diegoPilarDonanteAdvance",
          56608,
          2,
          [-1.4, 41.54, 1.24],
          [-11.23, 53.41, 1.06],
          23,
        ],
        [
          "diegoPilarDonanteMerge",
          -76364,
          2,
          [32.92, 24.66, 1.24],
          [17.55, 7.8, 1.05],
          23,
        ],
        [
          "diegoPilarDonanteExit",
          56668,
          2,
          [5.14, 20.78, 1.24],
          [-4.92, 34.07, 1.04],
          23,
        ],

        ["diegoPilarDonantePlan", 56631, 2, [35, 44, 75], [35, 43.99, 0], 23],
        [
          "diegoPilarDonanteAisle",
          188711,
          2,
          [6, 20.7, 2.45],
          [29, 34, 1.1],
          23,
        ],
        [
          "diegoPilarDonanteView",
          56631,
          2,
          [32, 28, 1.56],
          [29.5, 15, 1.23],
          23,
        ],
        [
          "diegoPilarDonanteEast",
          -76364,
          2,
          [71, 43, 2.16],
          [25, 12, 0.96],
          23,
        ],

        [
          "diegoPilarDonanteElbows",
          188709,
          2,
          [74, 83, 31],
          [74, 82.99, 0],
          23,
        ],
        [
          "diegoPilarDonanteUpper",
          188709,
          2,
          [78.4, 87.36, 1.45],
          [66.74, 90.68, 0.74],
          23,
        ],
        [
          "diegoPilarDonanteLower",
          56629,
          2,
          [82.53, 76.17, 1.45],
          [69.08, 76.1, 0.68],
          23,
        ],

        ["diegoPilarTurn", 56668, 2, [7, 47, 3], [0.33, 41, 0.2], 23],
        [
          "diegoPilarRadaHill",
          160790,
          2,
          [-115.21, -33.16, 1.66],
          [-135, 3.8, 5.4],
          23,
        ],
        [
          "diegoPilarRadaLine",
          224660,
          2,
          [-90.33, -64.23, 47.73],
          [-124, -12.52, 6.52],
          23,
        ],
        [
          "diegoPilarRadaStop",
          160790,
          2,
          [-114.41, -27.13, 1.58],
          [-113.77, -9.6, 1.36],
          23,
        ],
        [
          "diegoPilarRadaNorth",
          -160790,
          2,
          [-111.6, -23.8, 1.48],
          [-112.8, -60.9, 1.49],
          23,
        ],
        [
          "diegoPilarRadaSouth",
          160790,
          2,
          [-117.5, -89, 1.66],
          [-114.56, -46, 1.51],
          23,
        ],
        [
          "diegoPilarRadaCourt",
          160790,
          2,
          [-118.11, -25.99, 2.38],
          [-135.8, -37.4, 1.57],
          23,
        ],
        [
          "diegoPilarRadaPark",
          160790,
          2,
          [-138.72, -21.7, 2.12],
          [-138.55, -49, 1.54],
          23,
        ],
        [
          "diegoPilarRadaEntry",
          224660,
          2,
          [-158, -7.64, 1.71],
          [-127.19, -9.39, 1.5],
          23,
        ],
        [
          "diegoPilarRadaTurn",
          -224661,
          2,
          [-99.58, -10.73, 1.58],
          [-116.83, -17.38, 1.46],
          23,
        ],
        [
          "diegoPilarRadaPlan",
          160790,
          2,
          [-128.2, -46.8, 81.1],
          [-128.2, -46.81, 0],
          23,
        ],
        [
          "diegoPilarRadaGate",
          160791,
          2,
          [-131.12, -6.59, 29],
          [-131.12, -6.6, 0],
          23,
        ],
        [
          "diegoPilarRadaAerial",
          160790,
          2,
          [-88.8, -10.71, 23],
          [-135.4, -42.55, 0],
          23,
        ],

        ["diegoPilarWalk", 56609, 2, [10, -2.5, 2.1], [-1, -19, 1.9], 23],
        ["diegoPilarPlan", 56608, 2, [0, 13, 70], [0, 12.99, 0], 23],
        ["diegoPilarRing", 56609, 2, [2, 14, 2.1], [-1, -3, 0.65], 23],
        ["diegoPilarTop", 56609, 2, [0, 0, 20], [0, -0.01, 0], 23],
        ["diegoPilarWest", 224665, 1, null, null, 23],
        ["diegoPilarEast", -76363, 1, null, null, 23],
        ["diegoPilarSouth", 56607, 1, null, null, 23],
        ["diegoPilarHat", 224667, 2, [-16, -5.7, 1.71], [6, 0.2, 1.1], 23],
        ["diegoPilarBend", 56609, 2, [-3.4, 28.6, 2.1], [0.5, 4, 0.83], 23],
        ["diegoPilarParking", 56608, 2, [-1.8, 22, 6.12], [10, 20, 1], 23],
        ["diegoPilarOut", 56608, 2, [-5, 9, 2.52], [-11, 43, 1.8], 23],
        ["diegoPilarPlant", -76363, 2, [20, 7.83, 2.1], [-4, -3.3, 1.21], 23],
        ["diegoPenNorth", 501, 1, null, null, 23],
        ["diegoPenSouth", 450, 1, null, null, 23],
        ["diegoPenStop", 420, 1, null, null, 23],
        ["diegoPenMain", 420, 1, null, null, 23],
        ["diegoPenBar", 420, 2, [430.5, 16, 2.4], [433, 10, 1.1], 23],
        ["diegoPenPlan", 460, 2, [460, 12, 93], [460, 11.99, 0], 23],
        ["diegoPenPaso", 478, 2, [472, 23, 3], [481, 17, 0.38], 23],
        ["diegoPenPalm", 496, 2, [497, 18.3, 1.83], [480, 13.2, 2.19], 23],
        ["diegoPenBlocks", 460, 2, [449, 4.1, 4.3], [462, 23, 7.9], 23],
        ["diegoPenTurn", 420, 2, [411.3, 5.9, 14.4], [434.4, 8.5, 0], 23],
        ["diegoGiroMark", 392, 2, [415.1, 4.24, 8.7], [402.4, 4.3, 0.5], 23],
        ["diegoGiroPlan", 351, 2, [355, 0, 96], [355, -0.01, 0], 23],
        ["diegoGiroStop", 392, 2, [375, -1.28, 1.76], [383, 1, 1.46], 23],
        ["diegoGiroBus", 392, 2, [370, 8.52, 2.77], [383, 1, 1.48], 23],
        ["diegoGiroWait", 351, 2, [349.4, 8.88, 2.34], [360, 5.5, 1.15], 23],
        ["diegoGiroTurn", 331, 2, [304, -15, 6.42], [322, -5, 1.05], 23],
        ["diegoGiroDeck", 331, 2, [299, -24, 36], [321, -3.3, 1.4], 23],
        ["diegoGiroBlocks", 392, 2, [389, 6.5, 6.3], [359, 11, 5.03], 23],
        ["diegoGiroShelter", 392, 2, [389, 5.91, 2.1], [382, -1.19, 1.1], 23],
        ["diegoGiroNorth", 392, 1, null, null, 23],
        ["diegoGiroSouth", 331, 1, null, null, 23],
        ["diegoGiroInlet", 343, 1, null, null, 23],
        ["diegoDoblePlan", 222, 2, [230, -3, 103], [230, -3.01, 0], 23],
        ["diegoDobleRefuge", 222, 2, [246, 12, 6.8], [257, -5.5, 0.9], 23],
        ["diegoDobleWait", 222, 2, [246.5, 9.12, 3.8], [257, 4.1, 0.81], 23],
        ["diegoDobleAisle", 222, 2, [269, -20.4, 4.6], [257, -13.1, 0.8], 23],
        ["diegoDobleBus", 222, 2, [246.71, 7.77, 2.25], [259, 2.6, 1.58], 23],
        ["diegoDobleBusHigh", 222, 2, [249.1, -13.1, 7.4], [258, 1.2, 0.3], 23],
        ["diegoDobleNorth", 289, 1, null, null, 23],
        ["diegoDobleSouth", 222, 1, null, null, 23],
        ["diegoDobleWest", 289, 1, null, null, 23],
        ["diegoDobleNose", 222, 2, [168, 4.23, 3.1], [194, -7, 1.3], 23],
        ["diegoDobleDeck", 222, 2, [278, -6, 26], [255, -5, 0.9], 23],
        ["diegoDobleEast", 222, 2, [232, 1.6, 2.4], [241, 14, 1.8], 23],
        ["diegoMiniPlan", 105, 2, [132, 0, 47], [132, -0.01, 0], 23],
        ["diegoMiniBus", 105, 2, [115, 10.1, 5.55], [129, 0.7, 0.8], 23],
        ["diegoMiniBusHigh", 105, 2, [138, 12, 12], [127, 0.5, 1], 23],
        ["diegoMiniWait", 105, 2, [141, 4.7, 2.76], [153, 0.88, 1.15], 23],
        ["diegoMiniWaitHigh", 105, 2, [151, 9.2, 9], [153, 0, 0.2], 23],
        [
          "diegoMiniWest",
          105,
          2,
          [127.44, -15.36, 1.95],
          [128.74, 1.1, 1.2],
          23,
        ],
        ["diegoMiniEast", 105, 2, [118.9, 18.3, 1.8], [129, 1.45, 1.1], 23],
        ["diegoMiniFront", 105, 2, [124, -7.2, 2.77], [141, 16, 8.35], 23],
        ["diegoMiniBays", 105, 2, [128.7, -2.36, 2.12], [143, -13, 4.35], 23],
        ["diegoMiniRise", 105, 2, [109, 3.54, 1.73], [128, 2, 1.05], 23],
        ["diegoMiniNorth", 160, 1, null, null, 23],
        ["diegoMiniSouth", 105, 1, null, null, 23],
        ["diegoParadaPlan", 65, 2, [78, 0, 45], [78, -0.01, 0], 23],
        ["diegoBus", 46, 2, [55, 1.8, 2.4], [69, -5.85, 1.55], 23],
        ["diegoBusHigh", 48, 2, [54, 6.42, 11.31], [71, -4.1, 0.64], 23],
        ["diegoBusRamp", 51, 2, [63, -7.2, 1.73], [71, -6.54, 1.67], 23],
        ["diegoBusWalk", 49, 2, [92, 4.35, 2.8], [99, 0.22, 1.12], 23],
        ["diegoBusLeaving", 46, 2, [47, 1.2, 3.8], [61, -4.2, 1.3], 23],
        ["diegoCanopy", 51, 2, [62.2, -2.16, 1.75], [66.1, -8.4, 1.51], 23],
        ["diegoCross", 68, 2, [98.9, 0, 18], [98.9, -0.01, 0], 23],
        ["diegoTransition", 72, 2, [47, 0, 21], [47, -0.01, 0], 23],
        ["diegoNewFront", 71, 2, [55, -3, 3.24], [70, 11.3, 7.63], 23],
        ["diegoRide", 51, 1, null, null, 23],
        ["diegoNorthRide", 112.8, 1, null, null, 23],
        ["diegoWait", -31, 2, [-5, 4.96, 2.38], [0.3, -1.9, 1.16], 23],
        ["diegoWaitHigh", -31, 2, [10, 7.99, 13.4], [0, -1.9, 0.2], 23],
        ["diegoPlan", -17, 2, [-4, 0, 49], [-4, -0.01, 0], 23],
        ["diegoSchool", -13, 2, [0, -32, 45], [0, -32.02, 0], 23],
        ["diegoFront", -23, 2, [-13, 4, 3.8], [0.8, -13.7, 1.53], 23],
        ["diegoWest", -14, 2, [6, -3.3, 1.65], [-1, -13.6, 1.53], 23],
        ["diegoRamp", -18, 2, [-5, 4.67, 1.4], [0.88, 5.7, 0.18], 23],
        ["diegoEast", 13, 2, [11, 1.2, 3.85], [-3, 11.4, 6], 23],
        ["diegoNorth", 16, 1, null, null, 23],
        ["diegoSouth", -15, 1, null, null, 23],
        ["diegoMouth", 7, 2, [-27.8, 1.55, 11.3], [-24, -6, 0], 23],
        ["diegoAisle", 14, 2, [23, -0.52, 12.85], [23, 6, 0], 23],
        ["diegoLong", -37, 2, [-41, 1.71, 2.4], [6, 2.8, 0.89], 23],
        ["sackPlan", 63, 2, [7, 3, 33], [7, 2.96, 0], 23],
        ["sackDrive", 63, 1, null, null, 23],
        ["sackOut", 7, 1, null, null, 23],
        ["sackMouth", 8, 2, [88, 1.1, 13], [60, 0.4, 0], 23],
        ["sackStairs", 57, 2, [43.28, 1.82, 3.02], [45.7, 12.9, 1], 23],
        ["sackGarden", 42, 2, [14, 23, 19], [27, 4, 0], 23],

        ["sackRows", 59, 2, [47, 1.1, 5.1], [12, 0.2, 0.3], 23],
        ["sackEnd", 6, 2, [9, 0.1, 2.46], [-6.3, 1.8, 0.76], 23],
        ["sackIron", 8, 2, [0.84, 1.65, 1.18], [-1.47, 1.74, 0], 23],
        ["sackPlaza", 27, 2, [-20, 4, 3.3], [-7, -1, 0.49], 23],
        ["pitchCourt", 9, 2, [2, 6, 14], [22, -10, 0], 23],
        ["pitchPlan", 9, 2, [20, -10, 33], [20, -10.01, 0], 23],
        ["yieldPlan", 68.5, 0, [68.35, -0.52, 10.56], [68.5, -0.52, 0], 16],
        ["yieldWall", 101, 2, [95, -0.3, 2.64], [80.5, 0.75, 0.72], 16],
        ["yieldGate", 99, 2, [84, 0.39, 1.63], [77.5, -4.78, 1.84], 16],
        ["yieldShift", 86, 2, [11, -0.9, 3.98], [29, -0.9, 0.78], 15],
        ["yieldBend", 96, 2, [166, 1.4, 2.95], [150, -0.93, 0.15], 16],
        ["northBeds", 20, 2, [7, -2.58, 4.87], [-16, -12.43, 2.4], 21],
        ["northBank", 12, 2, [-30, -1.87, 8.92], [-3, -15.96, 1.42], 21],
        ["northRamp", 15, 2, [10, -14.5, 6.32], [-16, -14.48, 2.1], 21],
        ["northSchool", 21, 2, [-3, -7.3, 9.42], [19, -13.6, 2.45], 21],
        ["northPlan", 22, 2, [7, -3.6, 32.4], [6, -3.6, 0.02], 21],
        ["zebraNorth", 14, 2, [0.24, -1, 8.02], [0, -1, 0.012], 24],
        ["northStop", 1, 1, null, null, 23],
        ["northWait", 30, 2, [18, -7, 4.52], [7, -4, 1.21], 21],
        ["northWalker", 13, 2, [-30, 0.71, 2.1], [-22, -1.23, 0.66], 21],
        ["northLip", 18, 2, [-23.2, 1.53, 1.22], [-21.08, 3.8, 0.14], 21],
        ["northLeft", 18, 2, [4, -7.2, 1.73], [13, -4.59, 1.88], 21],
        ["northRoad", 32, 1, null, null, 22],
        ["northZig", 3, 2, [26, -9.6, 2.8], [5.3, -4.2, 0.91], 23],
        ["northPin", 6, 2, [16, -8.6, 2.1], [12, -4.85, 2.24], 23],
        ["northWest", 35, 2, [28, 5.92, 1.71], [9, 1.8, 1.3], 21],
        ["northLine", 23, 2, [-10, -0.3, 1.48], [6, -3.78, 0.319], 21],
        ["northDrain", 18, 2, [-12.56, -4.5, 1.36], [-13.65, -5.7, 0.06], 21],
        ["northParking", 8, 1, null, null, 23],
        ["northPath", 25, 2, [14, -4.41, 1.7], [29, -3.92, 1.4], 21],
        ["northBack", 10, 2, [31, -3.98, 2.1], [10, -5.3, 1.5], 21],
        ["northCab", -28, 1, null, null, 21],
        ["mouthPlan", 31, 2, [34, -3, 31.12], [33.5, -3, 0.05], 17],
        ["mouthWait", 15, 2, [26, -6.75, 3.28], [38, -2.14, 0.91], 17],
        ["mouthToe", 31, 2, [31.95, -5.24, 1.35], [25.5, -4.76, 0.81], 17],
        ["mouthRail", 28, 2, [21, -5, 1.76], [27, -5.6, 1.29], 17],
        ["mouthStrip", 37, 2, [28, -7.95, 1.8], [36, -5.88, 0.97], 17],
        ["mouthGutter", 30, 2, [29.65, -9.6, 1.29], [28.5, -10.65, 0.133], 17],
        ["mouthWest", 32, 2, [26, 5.97, 1.93], [44, 2.1, 1.27], 17],
        ["mouthBacking", 36, 2, [53, -6.78, 1.9], [34, -3.84, 0.93], 17],
        ["mouthUpper", 174, 1, null, null, 20],
        ["mouthEntry", 51, 1, null, null, 18],
        ["mouthRamp", 26, 2, [14, -9.5, 2.1], [31, -6, 0.43], 17],
        ["mouthLong", 12, 1, null, null, 17],
        ["mouthKerb", 24, 2, [27.94, -4.4, 0.48], [26.5, -4.48, 0.19], 17],
        ["mouthRow", 41, 2, [36, 7.88, 2.12], [48, 4.2, 1.16], 17],
        ["mouthTop", 168, 2, [56, 2, 15], [34, -6, 0.73], 20],
        ["mouthDrive", 185, 1, null, null, 20],
        ["forkPlan", -7, 2, [-1, 4, 42], [-1, 4.1, 0], 17],
        ["forkUp", -32, 1, null, null, 17],
        ["forkDown", 24, 1, null, null, 18],
        ["forkWest", 7, 1, null, null, 19],
        ["forkWait", -17, 2, [-22, 6.42, 4.86], [-10, 5.85, 0.94], 17],
        ["forkStop", 13, 2, [-21, 12.21, 1.78], [-9, 7.89, 0.65], 19],
        ["forkBar", 13, 2, [-10.12, 8.67, 7], [-10.12, 8.75, 0.1], 19],
        ["forkGarden", -14, 2, [-10.5, 6, 1.63], [-24, 6.52, 1.23], 17],
        ["forkEdge", -8, 2, [-16.44, -1.68, 1.7], [5, -1.23, 1.27], 17],
        ["forkSouth", 13, 2, [17, -2.16, 1.51], [-17, 3.8, 1.24], 18],
        ["forkRow", 5, 2, [8, 2.67, 1.66], [24, 4.11, 1.38], 17],
        ["forkView", 20, 2, [26, 11.6, 12], [-14, 3, 0.7], 18],
        ["forkNorth", -9, 2, [-26, 6.5, 12], [11, 1.5, 1.45], 17],
        ["forkHatch", -17, 2, [-19, 1.97, 1.42], [-12, 0.28, 0.37], 17],
        ["forkDrain", 10, 2, [17, -2.88, 1.06], [16, -3.93, 0.02], 18],
        ["forkParking", -8, 2, [-12.6, 7.11, 1.48], [15.27, 5.91, 1.28], 17],
        ["zebraPalm", -28, 2, [0.24, 0, 9.96], [0, 0.04, 0], 12],
        ["deckDoor", 53, 2, [-72, -8.84, 1.6], [-76, -15, 1.75], 15],
        ["deckGate", 58, 2, [-55, -9.41, 1.65], [-50, -15, 1.74], 15],
        ["deckNight", 91, 2, [-33, -8.92, 1.66], [-39, -13.75, 2.38], 15],
        ["deckView", -27, 2, [-60, -10.65, 1.57], [-22, -10.6, 0.95], 13],
        ["deckLane", -20, 2, [-48, -10.57, 2.52], [-28, -11.27, 0.87], 13],
        ["deckEntry", -13, 2, [28, -10.36, 2.91], [-24, -10.78, 1.96], 13],
        ["deckWide", -51, 2, [-60, 7.76, 16], [-26, -9.6, 2.1], 13],
        ["deckTop", -51, 2, [-40, -6, 39], [-40.1, -6, 0], 13],
        ["deckCab", 25, 1, null, null, 15],
        ["deckReturn", 145, 1, null, null, 16],
        ["deckAccess", 60, 2, [-113, -10, 2.4], [-139, -5, 0.5], 16],
        ["deckMouth", 92, 2, [47, -10, 2.4], [67, -7, 0.6], 15],
        ["linkUp", 83, 2, [43.45, 99.48, 1.67], [50.42, 95.68, 1.4], 10],
        ["linkDown", -19, 2, [3.49, 4.82, 1.7], [-0.26, 9.01, 0.71], 13],
        ["linkFace", 74, 2, [45.06, 96.56, 1.52], [50.5, 95.74, 1.13], 10],
        ["meetingPalm", -34, 2, [-3, 7.36, 2.3], [0, -1, 0.88], 13],
        ["meetingPalmNorth", -33, 2, [-19, 1.92, 2.4], [-1, 1.15, 0.85], 13],
        ["meetingPalmSouth", 20, 2, [13, -1.7, 2.11], [-1, -1, 0.87], 14],
        ["palmCab", -65, 1, null, null, 13],
        ["palmReverse", 9, 1, null, null, 14],
        ["palmRow", -68, 2, [-60, 1.56, 1.67], [-28, 1.5, 0.87], 13],
        ["palmFront", -37, 2, [-25, 1.55, 1.7], [1, 1.4, 0.57], 13],
        ["palmHatch", -23, 2, [-14, 1.85, 1.58], [0, 0.4, 0.27], 13],
        ["palmSign", -48, 2, [-42, 1.56, 3.98], [-31, 1.5, 0.2], 13],
        ["palmStripe", -35, 2, [-34.9, 0.05, 12], [-34.99, 0.05, 0], 13],
        ["palmLot", -46, 2, [-48, 8.5, 26], [-46, 0.5, 0], 13],
        ["palmGrate", -35, 2, [-10, -2.36, 1.22], [-7, -4.7, 0], 13],
        ["palmMedian", -56, 2, [-64, 1.6, 2.4], [-44, 5, 1.4], 13],
        ["palmPair", 10, 2, [0, 8.2, 24], [-0.4, 8.7, 0], 14],
        ["palmDown", 11, 2, [8, -2, 1.6], [-8, -1.72, 0.47], 14],
        ["pass", 78, 2, [47, 98, 27], [47, 97.9, 0], 10],
        ["stair", 84, 2, [39.56, 99, 1.56], [51, 96, 1.4], 10],
        ["verge", 72, 2, [44, 79, 1.75], [49, 99, 1.94], 10],
        ["riseCab", 48, 1, null, null, 10],
        ["dropCab", 68, 1, null, null, 11],
        ["rise", 49, 2, [41.55, 49, 1.61], [41, 75, 0.94], 10],
        ["turnUp", 86, 2, [39.58, 85, 1.82], [43, 102, 0.63], 10],
        ["meeting", 78, 2, [36.9, 100.27, 2.52], [45, 96.4, 1.3], 10],
        ["meetingClimb", 78, 2, [39.92, 84, 2.2], [42.96, 100, 0.9], 10],
        ["meetingDown", 109, 2, [46.15, 112, 3.54], [41.45, 93, 0.7], 11],
        ["walkUp", 79, 2, [40.8, 88, 1.58], [42.46, 97.04, 0.84], 10],
        ["stopUp", 110, 2, [47.4, 109, 1.59], [42.18, 96, 0.58], 11],
        ["grateUp", 71, 2, [40.3, 69, 1.16], [39.34, 72, 0.034], 10],
        ["fromRise", 78, 2, [38, 79, 3.8], [9, 53, 1.34], 11],
        ["pitches", 55, 2, [-7.6, 45, 46], [-7.7, 45.1, 0], 10],
        ["sideUp", 77, 2, [12, 56, 1.71], [34, 67, 2.1], 10],
        ["pitchLow", 58, 2, [14, 68, 1.8], [19, 27, 1.54], 10],
        ["courtLot", 38, 2, [8.6, -2, 36], [8.6, -2.15, 0.1], 7],
        ["aisle", 35, 2, [8.6, 6.1, 1.68], [8.6, -13.1, 0.99], 7],
        ["blocks", 33, 2, [4.3, 1.7, 1.83], [26.8, -1.7, 5.55], 7],
        ["garden", 39, 2, [9, -17, 1.6], [8.6, 3, 0.54], 7],
        ["flats", 35, 2, [9, 8.6, 6.7], [24.6, -4, 4.15], 7],
        ["bend", 25, 2, [-11.8, 6.55, 1.68], [8.9, 17.1, 1.1], 7],
        ["bendCab", 16, 1, null, null, 7],
        ["reverseCab", 68, 1, null, null, 8],
        ["arrow", 66, 2, [26, 33, 1.65], [36.3, 38.85, 0.54], 7],
        ["schoolWall", 84, 2, [46.8, 41.9, 1.67], [29.5, 31.2, 0.8], 8],
        ["outlet", 91, 2, [43.4, 42, 2], [54.8, 60.1, 0.62], 7],
        ["lotDrain", 31, 2, [12.2, 1.4, 0.95], [15.9, 0.65, 0.085], 7],
        ["northLink", 196, 2, [190, 0.36, 20], [190.05, 0.36, 0.1], 2],
        ["serviceA", 205, 2, [208, -2.36, 1.68], [190.2, -2.26, 1.31], 3],
        ["island", 180, 2, [181, 3.54, 1.75], [192, 0.47, 0.23], 2],
        ["aulaga", 193, 2, [193, 2.4, 1.7], [198, -12, 1.02], 2],
        ["drainA", 219, 2, [221.8, -3.3, 1.05], [219, -5, 0.09], 3],
        ["return", 197, 2, [202.6, -2.61, 1.65], [186, -3.6, 0.57], 3],
        ["boulevard", 228, 2, [232.5, -1.34, 1.64], [208, -2.36, 0.98], 3],
        ["endA", 246, 2, [258.5, 1.4, 9], [233, 1, 0.05], 3],
        ["yardG", 28, 2, [34, -8, 9], [3, 0.7, 0.5], 5],
        ["depot", 128, 2, [150, 0.5, 2.1], [167, -19, 2], 2],
        ["walkG", 30, 2, [27, -1.7, 1.34], [17, -1, 1.16], 5],
        ["pirez", 29, 2, [26.15, -1.7, 1.58], [11, -1.85, 0.94], 5],
        ["pirez-cab", 31, 1, null, null, 5],
        ["yield", 26, 2, [15.8, -1.67, 1.57], [5, -2.61, 0.14], 5],
        ["mouth", 29, 2, [21, -6.5, 12], [11, -0.1, 0], 5],
        ["curve", 11, 2, [12, 1.74, 1.36], [22, 1.1, 0.58], 6],
        ["drainG", 8, 2, [13.06, 2.38, 0.93], [14.5, 3.8, 0.14], 6],
        ["entry", 174, 2, [155, 0.1, 17], [158, 4.4, 0], 3],
        ["main", 180, 2, [177, -1.42, 1.64], [157, -1, 0.86], 3],
        ["centre", 65, 2, [68, 2.4, 1.66], [92, 2.4, 0.74], 2],
        ["cab", 47, 1, null, null, 3],
        ["north", 104, 2, [106, 2.38, 1.72], [131, 1.5, 0.4], 2],
        ["bands", 40, 2, [37, -1.53, 2.2], [24, -1.89, 0.2], 3],
        ["stop663", 18, 2, [3, 3.8, 1.52], [13, 7.44, 1.83], 2],
        ["stop670", 23, 2, [18, -3.3, 1.64], [8, -6.83, 1.29], 3],
        ["yard", 71, 2, [127, -12, 16], [91, -6, 1], 3],
        ["approach", -13, 2, [-10, 1.7, 1.62], [8, 2.8, 0.78], 2],
        ["walk", 16, 2, [-7.6, 1.92, 1.38], [1.8, 0.85, 1.12], 2],
        ["fork", 17, 2, [-15, 1.3, 18], [-18, 1, 0], 2],
        ["slope", 16, 2, [-5.7, -1.62, 5.1], [-1.2, -4.2, 0], 2],
        ["ramp", 9, 2, [-2.2, 4.8, 1.13], [0.1, 7.4, 0.03], 2],
        ["grate", 40, 2, [31.37, 5.21, 0.83], [30.08, 6.38, 0.05], 2],
        ["gate", 91, 2, [116, 7.82, 1.62], [80, 7.68, 0.64], 3],
        ["junction", 121, 2, [153, 1, 16], [157, 2, 0], 2],
        ["exit", 127, 2, [149, -1.89, 1.53], [115, -1.88, 0.75], 3],
      ]
    : avenue
      ? [
          ...[1.29, 0.24, -1.15, -2.49, 0.79, 1.1, 1.26, 1.5].map((q, i) => [
            "zebra" + i,
            -12,
            2,
            [0.35, q, 9.3],
            [0, q, 0],
            i,
          ]),
          ...[3.98, -4.1, 0.5, 1.81].map((q, i) => [
            "zebra" + ["NW", "SW", "SE", "NE"][i],
            i === 2 ? -9 : -12,
            2,
            [0.35, q, 9.3],
            [0, q, 0],
            10 + i,
          ]),
          ["paseoArmBays0", 74, 2, [62, 1, 15.6], [48, 0, 0], 8],
          ["paseoArmBays1", 74, 2, [63, -16, 20], [51, -10, 0], 8],
          ["paseoArmBays2", 74, 2, [73, -9, 13.8], [53, -4, 0], 8],
          ["paseoArm0", 60, 2, [52, 1, 29], [38, 0, 0], 8],
          ["paseoArm1", 60, 2, [55, 3, 33], [37, -3, 0], 8],
          ["paseoArm2", 60, 2, [55, 3, 29], [38, 0, 0], 8],
          ["paseoArmDrive0", 66, 2, [53, -8, 1.56], [28, -7, 1], 8],
          ["paseoArmDrive1", 66, 2, [53, -12.1, 1.63], [33, -15.3, 1.26], 8],
          ["paseoArmDrive2", 66, 2, [55, -8, 1.56], [29, -8, 1.04], 8],
          ["paseoFrontMirador", 160, 2, [18, 26, 34], [231, -261, 7], 8],
          ["paseoFrontPanorama", 160, 2, [-11, -20, 31], [-238, 173, 10], 8],
          ["paseoFrontPalms", 160, 2, [18, 26, 2.1], [-1.8, 1, 6], 8],
          ["paseoFrontIsland", 160, 2, [0, 0, 66], [0, -0.01, 0], 8],
          ["paseoFrontStems", 160, 2, [15.51, 2, 2.92], [9, -1, 7.44], 8],
          ["paseoFrontBed", 160, 2, [-15, 18, 1.66], [0.4, 17.4, 0.84], 8],
          ["paseoFrontLeaf", 160, 2, [22, -10, 7.36], [5, 4, 8.4], 8],
          ["paseoFrontWest", 160, 2, [-25, 3, 7], [-52, 11, 8], 8],
          ["paseoFrontNorth", 160, 2, [-16, -19, 8], [-34, -53, 8], 8],
          ["paseoFrontEast", 160, 2, [22, 3, 6], [51, -11, 7], 8],
          ["paseoFrontSouth", 160, 2, [9, 20, 7], [20, 49, 10], 8],
          ["paseoFrontSky", 160, 2, [0, 0, 124], [0, -0.01, 0], 8],
          ["paseoFrontDrive", 160, 2, [19, 18, 1.58], [41, -10, 2.4], 8],
          ["paseoFrontCourt", 160, 2, [26, 28, 34], [-28, -35, 7], 8],
          ["paseoOrbit", 160, 2, [228, -42, 14], [217, -24, 0], 8],
          [
            "paseoOrbitDriver",
            160,
            2,
            [234.5, -24.4, 1.58],
            [216, -26.6, 1.2],
            8,
          ],
          ["paseoOrbitWait", 160, 2, [213, -32, 4.35], [203, -20.3, 1.1], 8],
          ["paseoOrbitBack", 160, 2, [202, -19, 2.45], [193, -5, 1.1], 8],
          ["paseoRing", 160, 2, [190, 4, 43], [216, -2, 0], 8],
          ["paseoGiveWay", 163, 2, [179, 12, 1.56], [198, 11, 0], 8],
          ["paseoHatch", 153, 2, [169, 1, 18], [184, 0, 0], 8],
          ["paseoSouth", 148, 2, [161, 11, 1.53], [175, 10, 1.04], 8],
          ["paseoEntry", -262, 2, [-252, 12, 1.55], [-236, 11, 1.05], 8],
          ["paseoBand", -111, 2, [-118, 0.45, 1.52], [-98, 0.2, 1.34], 8],
          ["paseoBench", -123, 2, [-124, 0.37, 1.41], [-121, -3.03, 0.86], 8],
          ["paseoHigh", -35, 2, [-52, -3.55, 13], [-24, 0, 0.2], 8],
          ["paseoFoot", -1, 2, [-6.34, 2, 1.67], [0, -1, 0.87], 8],
          ["paseoLine", -80, 2, [-79.2, -4.25, 1.52], [-81, 1.8, 1.1], 8],
          ["paseoTiles", -132, 2, [-132, 1.4, 1.33], [-129, -0.14, 0.11], 8],
          ["paseoNorth", 79, 2, [-74, 1.6, 1.83], [-87, 1.25, 1.22], 9],
          ["paseoBus", -140, 2, [-145.6, 2.7, 1.65], [-133.5, 15, 1.36], 8],
          ["paseoWest", -124, 1, null, null, 8],
          ["paseoEast", -124, 1, null, null, 9],
          ["paseoShade", 34, 2, [28, -0.85, 1.55], [40, 2.35, 0.96], 8],
          ["paseoCorner", -125, 2, [126.5, -1.23, 1.54], [132, 1, 1.0], 9],
          ["paseoTurn", -129, 2, [136, -0.6, 1.55], [123, 1.27, 1.1], 9],
          ["paseoRamp", -80, 2, [-81.32, 2.36, 0.8], [-80.25, 5.55, 0.14], 8],
          ["cab", -36, 1, null, null, 9],
          ["glass", -45, 2, [-46, 1.4, 1.65], [-17, 6, 2.1], 9],
          ["parade", -80, 2, [-96, -10, 1.6], [-58, -10, 0.4], 8],
          ["grate", -90, 2, [-90.84, 4.7, 0.83], [-89.7, 5.5, 0.04], 8],
          ["stop700", -48, 2, [-52, 3.8, 1.57], [-38, 6.7, 1.47], 9],
          ["speed", -56, 2, [-60, 1.67, 2.25], [-54, 1.67, 0.35], 9],
          ["ramp", -80, 2, [-82, 4, 0.9], [-79, 6.6, 0.01], 8],
          ["stop637", -141, 2, [-143, 3.8, 1.57], [-126, 7.6, 1.47], 8],
          ["median", 15, 2, [30, -12, 9], [-8, -11, 0], 8],
          ["lens", -28, 2, [-15, 1.7, 1.52], [2, 5.7, 2.84], 9],
        ]
      : mall
        ? [
            ...Array.from({ length: 8 }, (_, i) => [
              "zebra" + i,
              14,
              2,
              [0.38, 0, 8.85],
              [0, 0, 0],
              i,
            ]),
            ["cab", 20, 1, null, null, 8],
            ["sprayChange", 90, 1, null, null, 1],
            ["sprayGust", 90, 1, null, null, 1],
            ["sprayCab", 60, 1, null, null, 1],
            ["sprayBlade", 60, 1, null, null, 1],
            ["sprayFar", 60, 1, null, null, 1],
            ["sprayPass", 23, 2, [-9.7, -2.62, 1.19], [-2.7, 1.3, 1.03], 1],
            ["sprayWheel", 23, 2, [-6.19, -1.34, 0.61], [-3.35, 0.31, 0.43], 1],
            ["coachTail", 23, 2, [4.1, 3.04, 1.45], [-3.08, -1.08, 1.21], 1],
            ["coachBlind", 23, 2, [-4.8, -1.34, 1.58], [3.72, -1.29, 1.4], 1],
            ["coachLook", 23, 2, [-3.4, -3.18, 1.42], [1.93, 0.16, 1.21], 1],
            ["coachWait", 23, 2, [-2.25, 4.52, 1.52], [2.25, -1.42, 1.17], 1],
            [
              "coachPairWait",
              23,
              2,
              [-3.7, -5.7, 1.66],
              [0.12, -1.15, 1.17],
              1,
            ],
            [
              "coachPairClear",
              23,
              2,
              [-3.7, -3.6, 1.66],
              [0.05, 1.22, 1.17],
              1,
            ],
            ["coachClear", 23, 2, [-3.42, -3.6, 1.58], [2.53, 0.81, 1.21], 1],
            ["pause", 14, 2, [-4.5, -4.18, 1.63], [1.23, -2.87, 0.97], 1],
            ["pauseWalk", 14, 2, [-3.31, 0.86, 1.34], [0.48, -3.42, 1.02], 1],
            ["pauseClear", 14, 2, [-4.5, -4.18, 1.63], [1.23, -2.87, 0.97], 1],

            ["galeria", 70, 2, [62, -1.8, 2.28], [72.7, 12.86, 5.84], 8],
            ["galeriaSur", 60, 2, [49.3, 5.72, 1.72], [61.1, 17.8, 4.45], 10],
            ["doors", 70, 2, [66.1, 7.24, 1.65], [70.2, 12.18, 1.2], 8],
            ["sliding", 78, 2, [78.1, 6.28, 1.74], [78.17, 12.14, 1.85], 8],
            ["hidrante", 154, 2, [151.7, 5.9, 1.27], [154.34, 7.02, 0.39], 9],
            ["bocaSur", 133, 2, [150.4, 6.28, 1.23], [153.57, 8.43, 0.43], 11],
            ["stop636", 171, 2, [167.1, 4.65, 1.65], [172.48, 7.92, 1.46], 9],
            ["stop704", 54, 2, [48.3, 3.78, 1.65], [53.3, 7.38, 1.5], 10],
            ["stop624", 75, 2, [81.93, 4.1, 1.55], [75.12, 7, 1.4], 11],
            ["service", 78, 2, [79.7, 11.6, 1.72], [74.6, 17.8, 1.48], 10],
            ["southDoors", 60, 2, [63.6, 12.66, 1.7], [59.3, 17.8, 1.35], 10],
            ["facade", 38, 2, [23, 1.4, 1.65], [63, 6, 2.1], 8],
            ["parade", 45, 2, [28, -11, 1.6], [52, -11, 0.4], 8],
            ["mall", 75, 2, [57, -3.3, 4], [119, 12, 1], 8],
            ["island", 168, 2, [179, -10, 2], [218, -8, 2], 8],
            ["north", 109, 2, [115, 1, 1.55], [152, 1, 1.1], 9],
            ["grate", 59, 2, [58.64, 4.52, 0.83], [59.8, 5.55, 0.09], 8],
            ["approach", 117, 2, [118, 1.62, 1.79], [148, -0.1, 0.22], 10],
            ["ramp", 11, 2, [-1, 3.8, 0.89], [1.5, 6.51, 0.02], 11],
            ["south", 68, 2, [65, -28, 16], [12, 7, 3], 10],
            ["lane", 126, 2, [123, 1.22, 1.55], [152, 1.37, 1.1], 11],
          ]
        : junction
          ? [
              ...[-20, 13, -12, -12].map((u, i) => [
                "zebra" + i,
                u,
                2,
                [0.4, 0, i === 0 ? 14.4 : 7.3],
                [0, 0, 0],
                i,
              ]),
              ["stop", -24, 2, [-19, 2.1, 1.4], [-8, 2, 0.28], 4],
              ["cab", -20, 1, null, null, 4],
              ["overview", -15, 2, [-26, 6, 16], [2, 1, 0], 4],
              ["ramp", -20, 2, [-0.3, 9, 0.72], [1.5, 11, 0.05], 0],
              ["south", 26, 2, [21, 1.7, 1.6], [-4, 1.8, 0], 5],
              ["tile", 52, 2, [52, -9, 1.48], [30, -8, 0.14], 5],
              ["parking", 68, 2, [64, 1.5, 2.6], [43, 2, 0.16], 5],
              ["west", 34, 2, [27, -1.7, 1.38], [5, -1.54, 0.56], 6],
              ["east", 32, 2, [19, 1.54, 1.58], [41, 1.55, 0.56], 7],
              ["avenue", 35, 2, [15, -1.5, 1.5], [-5, -1.5, 0.75], 7],
              ["yield", 14, 2, [8, -1.36, 1.51], [-12, -1.4, 0.51], 5],
              ["grate", 32, 2, [22.85, 3.04, 0.82], [24.12, 3.72, 0.03], 7],
              ["corner", 21, 2, [13, 6, 2.3], [0, 0, 0.7], 6],
            ]
          : feria
            ? [
                ...[29.05, 31.55, 32.62, 25.75].map((u, i) => [
                  "zebra" + i,
                  u + 11,
                  2,
                  [u + 0.35, i === 1 ? -1 : 0, 7.24],
                  [u, i === 1 ? -1 : 0, 0],
                  i,
                ]),
                ["overview", 43, 2, [29, 9, 24], [4, 0, 0], 1],
                ["island", 40, 2, [14, -4, 3.8], [0, 0, 1.26], 0],
                ["inlay", 40, 2, [7, -2.3, 1.31], [0.6, 0, 0.42], 0],
                ["crown", 41, 2, [13, -2, 2.1], [0, 0, 4], 1],
                ["entry", 44, 2, [38, -2.81, 1.5], [21, -2.8, 0.47], 1],
                ["cab", 39, 1, null, null, 1],
                ["palm", 43, 2, [23, -3.3, 1.47], [4, 0, 1.38], 3],
                ["exit", 41, 2, [11, 5.9, 1.54], [28, 4.21, 0.2], 3],
                ["lip", 44, 2, [34.87, -5.7, 0.74], [30.7, -6.53, 0.1], 1],
                ["avenue", 41, 2, [36, -3, 1.4], [14, -3, 0.65], 0],
                ["borreras", 43, 2, [36, -1.47, 1.39], [14, -1.4, 0.53], 2],
                ["northLink", -246, 2, [-286, -1.3, 1.64], [-309, -1.6, 0.72]],
                ["school", -247, 2, [-256, 0.95, 1.6], [-219, 0.84, 0.35]],
                ["junction", -202, 2, [-208, 1.6, 2.1], [-189, 0.21, 0.56]],
                ["dashes", -181, 2, [-170, -1.7, 1.5], [-194, -1, 0.3]],
              ]
            : central
              ? [
                  ["exit", -202, 2, [-214, -3.18, 2.1], [-201, -9, 0.45]],
                  ["north", -146, 2, [-149, 1.3, 1.6], [-118, 1.5, 0.4]],
                  ["avenue", -95, 1],
                  ["inbound", -75, 2, [-75, 1.46, 1.35], [-39, 0.8, 0.86]],
                  ["private", -52, 2, [-53, -3.3, 2.4], [-46, -9, 0.45]],
                  ["hill", -47, 2, [-46, -1.1, 7.34], [-47, -28, 3.8]],
                  ["watch", -48, 2, [-53, 9.3, 1.47], [-23, 13.2, 1.26]],
                  ["entry", -44, 2, [-45, 11.3, 1.67], [-41.8, 20.8, 1.43]],
                  ["garden", -42, 2, [-35, 23.8, 6.42], [-43, 14, 0.32]],
                  ["diagonal", -39, 2, [-43, 14.6, 13], [-42.86, 14.6, 0]],
                  ["square", -37, 2, [-65, 16, 14], [-29, 11, 0.33]],
                  ["walk", -24, 2, [-31, 16, 1.53], [-54, 12, 1.37]],
                  ["corner", -22, 2, [-21, 1.73, 1.4], [2, 1.2, 1.4]],
                  ["blue", -16, 2, [-17, 2.8, 3.8], [-11, 4.2, 0]],
                  ["bay", -16, 2, [-15.3, 7.15, 1.52], [-5, 4.8, 0.4]],
                  ["cab", -12, 1],
                  ["approach", -12, 2, [-9, 1.7, 1.31], [5, 0.14, 0.53]],
                  ["dots", -11, 2, [0.81, 0, 10.2], [1, 0, 0]],
                  ["lamp", -8, 2, [-5, 4.55, 1.51], [-0.41, 5.83, 2.31]],
                  ["lens", -8, 2, [-2.15, 5.61, 2.95], [-0.65, 5.81, 2.87]],
                  ["lip", -7, 2, [-2.8, 4.72, 0.66], [1.3, 5.8, 0.09]],
                  ["pedestrian", 10, 2, [1.3, 8.35, 1.66], [0.68, -7.3, 1.1]],
                  ["reverse", 17, 2, [12, -1.62, 1.44], [-2, -1.03, 0.72]],
                  ["portal", 20, 2, [10, 3.4, 2.6], [-4, -13, 4]],
                  ["link", 29, 2, [34, -2.36, 1.36], [19, -2, 0.15]],
                ]
              : [
                  ["accesoHoya", 1, 2, [-1.4, -1.6, 1.57], [-5.4, -13.1, 1.25]],
                  ["pasilloHoya", 1, 2, [-5.4, -13.8, 1.56], [-5, -34.5, 1.62]],
                  [
                    "esquinaHoya",
                    1,
                    2,
                    [-12.2, 1.65, 2.22],
                    [-2.4, -11.2, 2.11],
                  ],
                  ["start", 42, 1],
                  ["bay", 44, 2, [34, 1, 1.48], [60, 1.44, 0.84]],
                  ["inlay", 66, 2, [62, -1.47, 2], [68, -1.1, 0.1]],
                  ["unionHoya", -3, 2, [-6, 0, 1.58], [4, 2.1, 1]],
                  ["unionHoyaSur", -3, 2, [-7, -2.5, 5], [2, 0, 0]],
                  ["rebajeHoya", -3, 2, [-3, -0.6, 1.56], [0, 2.9, 0.25]],
                  ["rebajeHoyaNorte", -4, 2, [-6, 0, 4], [1, 0, 0]],
                  ["aparcamientoHoya", -121, 2, [-129, 0, 1.58], [-102, 0, 1]],
                  ["solarHoya", -140, 2, [-146, 1, 3.8], [-127, 20, 1]],
                  ["unionLomo", -3, 2, [-8, -1, 2.1], [4, 2, 1.5]],
                  ["salidaGuillermoAlta", 2, 2, [-1, 0, 31], [4, 2, 0]],
                  ["salidaGuillermoGiro", 2, 2, [-1, 12, 1.56], [2, 1.8, 0.74]],
                  ["salidaGuillermoCalle", 2, 2, [2, 2, 1.35], [13, 0.1, 0.76]],
                  ["gutter", 70, 2, [58.7, -4.65, 0.83], [60.4, -5.43, 0]],
                  ["planters", 70, 2, [71.1, -6.68, 5.86], [76.3, -11.9, 4.92]],
                  ["balconies", 70, 2, [52, 4.65, 2.98], [69, -11.9, 5.2]],
                  ["frontage", 125, 2, [122, -3, 4.6], [118, -12, 6]],
                  [
                    "entradaHoya",
                    125,
                    2,
                    [122.85, -5.3, 1.56],
                    [125.1, -10.6, 1.28],
                  ],
                  [
                    "entradaNorte",
                    30,
                    2,
                    [29, -5.7, 1.33],
                    [30.45, -10.6, 1.22],
                  ],
                  [
                    "entradaTrasera",
                    77,
                    2,
                    [76.3, -40, 1.46],
                    [77.55, -34.9, 1.28],
                  ],
                  [
                    "troncoHoya",
                    93,
                    2,
                    [90.1, -5.13, 1.62],
                    [92.7, -6.84, 1.89],
                  ],
                  ["ramasHoya", 93, 2, [88, -7.65, 2.38], [93.7, -6.53, 3.64]],
                  ["houses", 100, 2, [87, 0.38, 1.67], [116, -6.8, 2.1]],
                  ["palm", 137, 2, [116, 31, 5], [150, 31, 1.6]],
                  ["stairs", 149, 2, [144, 30.6, 2.25], [164, 30.6, 0]],
                  ["steps", 148, 2, [151, 21.5, 6.1], [167, 31, 0.1]],
                  ["landing", 157, 2, [187, 32, 12], [162, 32, 0]],
                  ["treads", 156, 2, [158, 30.6, 1.36], [166, 30.6, 0.32]],
                  ["venue", 174, 1],
                  ["approach", 180, 2, [190, 1.3, 1.32], [212, 1.12, 0.55]],
                  ["signal", 190, 2, [200, 1.42, 1.32], [211, -0.36, 0]],
                  ["crossing", 192, 2, [208.5, 0, 10.22], [208.74, 0, 0]],
                  ["access", 202, 2, [218, -4.43, 2.4], [211, -6.5, 0]],
                  ["return", 201, 2, [217, -1.95, 1.38], [200, -0.55, 0.5]],
                  ["sport", 224, 2, [201, 30, 9.5], [226, 34, 0]],
                  ["south", 235, 2, [257, 29, 17], [223, 35, 0]],
                ]) {
    const select = process.argv.slice(2).filter((s) => !s.startsWith("--"));
    if (select.length && !select.includes(shot[0])) continue;
    const row = await draw.evaluate((fn, params) => fn(params), shot);
    console.log(JSON.stringify(row));
    assert.equal(row.light.overBudget, 0);
    if (dusk) assert.ok(row.light.power > 0.4 && row.light.power < 0.6);
    else assert.equal(row.light.power, night ? 1 : 0);
    assert.equal(row.light.spots.length, dusk || night ? (low ? 1 : 5) : 0);
    for (const power of row.light.spots)
      assert.ok(power >= 0 && power <= 33 * row.light.power);
    if (beamGPU) assert.ok(row.gpu?.linked);
    else if (lightGPU) assert.equal(row.gpu.scenes.length, 2);
    else if (glassGPU) assert.ok(row.gpu.versions[0] && !row.gpu.versions[1]);
    else if (shopGPU)
      assert.ok(
        (shopGPU === "identity"
          ? row.gpu?.changed === 0
          : row.gpu?.changed > 0) && row.gpu.unstable === 0,
      );
    else
      await page.screenshot({
        path:
          (school
            ? ".cache/school62-"
            : avenue
              ? ".cache/avenue59-"
              : mall
                ? ".cache/mall50-"
                : junction
                  ? ".cache/alferez49-"
                  : feria
                    ? ".cache/feria48-"
                    : central
                      ? ".cache/central47-"
                      : ".cache/park46-") +
          (low ? "low-" : "") +
          (rain ? "rain-" : "") +
          (dusk ? "dusk-" : night ? "night-" : "") +
          row.name +
          (process.argv.includes("--jpeg") ? ".jpg" : ".png"),
        ...(process.argv.includes("--jpeg") ? { quality: 92 } : {}),
      });
    if (row.optics)
      for (const test of row.optics) {
        assert.equal(test.staticMeshes, 5);
        assert.equal(test.children, avenue ? 19 : 15);
        assert.deepEqual(
          test.states,
          avenue
            ? ["1000101", "0101010", "0011010", "1000101", "1000000"]
            : ["10001", "01010", "00110", "10001", "10000"],
        );
      }
    if (row.barriers) {
      assert.ok(row.barriers.count > 30);
      assert.equal(row.barriers.hits, row.barriers.count);
    }
    if (row.fixtures)
      assert.deepEqual(
        row.fixtures,
        school
          ? low && row.name === "centre"
            ? { posts: 10, lit: 7, impacts: 120, occupied: 0 }
            : { posts: 11, lit: 8, impacts: 132, occupied: 0 }
          : // The nine low-quality sectors at zebra2 end before the
            // three northern heads and the four northern bollards.
            low
            ? { posts: 46, lit: 22, impacts: 552, occupied: 0 }
            : {
                posts: 53,
                lit: 25,
                impacts: 636,
                occupied: 0,
              },
      );
    if (row.shops) {
      assert.equal(row.shops.length, 13);
      for (const shop of row.shops) {
        assert.ok(shop.min > 0.12 && shop.max < 0.16, JSON.stringify(shop));
        assert.ok(
          shop.gaps.every((g) => g > 0.01 && g < 0.18),
          JSON.stringify(shop),
        );
      }
    }

    if (row.thresholds) {
      const blocks = row.name === "houses";
      const front = row.thresholds.filter((s) => !s.rear);
      const rear = row.thresholds.filter((s) => s.rear);
      assert.equal(new Set(front.map((s) => s.u)).size, blocks ? 3 : 9);
      assert.equal(new Set(rear.map((s) => s.u)).size, blocks ? 3 : 0);
      assert.equal(row.thresholds.length, blocks ? 6 : 9);
    }
    if (row.walls)
      for (const sample of row.walls) {
        assert.ok(sample.red > 70 && sample.variation < 8 && sample.error < 9);
        assert.equal(sample.clipped, 0);
      }
    if (row.coverage) assert.equal(row.coverage.gaps.length, 0);
    if (
      row.name.startsWith("diegoPilarDonante") &&
      row.service?.ratio !== undefined
    ) {
      const threshold = row.name.endsWith("Left")
        ? 0.15
        : row.name.endsWith("Advance")
          ? 0.4
          : 0.76;
      assert.ok(row.service.ratio > threshold, JSON.stringify(row.service));
    }
    if (row.contrast) {
      assert.equal(
        row.contrast.length,
        school
          ? shot[5] === 24
            ? 7
            : shot[5] === 12
              ? 9
              : shot[5] === 9
                ? 6
                : shot[5] === 4
                  ? 7
                  : 12
          : junction
            ? [21, 10, 7, 7][shot[5]]
            : feria
              ? [11, 10, 9, 10][shot[5]]
              : central
                ? 20
                : avenue && shot[5] === 10
                  ? 8
                  : 10,
      );
      assert.ok(Math.min(...row.contrast) > 15);
    }
    const streets = {
      unionHoya: 40890551,
      unionHoyaSur: 40890551,
      rebajeHoya: 40890551,
      rebajeHoyaNorte: 40890551,
      aparcamientoHoya: 40890551,
      solarHoya: 40890551,
      unionLomo: 32880557,
    };
    const archWay =
      {
        19387: 31538779,
        19390: 31538779,
        100012: 246155244,
        100014: 246155244,
        100015: 246155244,
        56860: 159437280,
        30849: 44886887,
        30850: 44886887,
        30851: 44886887,
        229030: 1327239091,
        56620: 158895458,
        56621: 158895458,
        56629: 158895458,
        56631: 158895458,
        188709: 429074824,
        188711: 429074824,
        76364: 190433498,
        [-76364]: 190433498,

        159652: 393394233,
        159655: 393394233,
        56949: 159546269,
        159656: 393394233,
        33840: 46245991,
        63208: 178662846,
        63210: 178662846,
        227822: 1325863158,
        229004: 1327239083,
        20883: 32879957,
        20884: 32879957,
        20888: 32879977,
        20889: 32879977,
      }[shot[1]] ??
      (row.name.startsWith("salidaGuillermo") ? 32005222 : streets[row.name]);
    assert.equal(
      row.way,
      Math.abs(shot[1]) === 30840 || archWay
        ? (archWay ?? 44886592)
        : row.name.startsWith("diegoPilarBarry")
          ? Math.abs(shot[1]) >= 89703
            ? 231532686
            : 159554250
          : row.name.startsWith("diegoPilar")
            ? Math.abs(shot[1]) === 160790 || Math.abs(shot[1]) === 160791
              ? 394228320
              : shot[1] === 56668
                ? 158895469
                : [-76363, 76365, -76366].includes(shot[1])
                  ? 190433498
                  : shot[1] >= 188731 && shot[1] <= 188738
                    ? 429074833
                    : Math.abs(shot[1]) >= 228909 && Math.abs(shot[1]) <= 228915
                      ? 1327124568
                      : Math.abs(shot[1]) >= 224674 &&
                          Math.abs(shot[1]) <= 224676
                        ? 1301563626
                        : shot[1] >= 188755 && shot[1] <= 188759
                          ? 429074835
                          : Math.abs(shot[1]) >= 25530 &&
                              Math.abs(shot[1]) <= 25543
                            ? 40014592
                            : [224669, 224670].includes(Math.abs(shot[1]))
                              ? 1300774485
                              : Math.abs(shot[1]) >= 224671 &&
                                  Math.abs(shot[1]) <= 224673
                                ? 1300774486
                                : Math.abs(shot[1]) >= 224653 &&
                                    Math.abs(shot[1]) <= 224657
                                  ? 1300774483
                                  : Math.abs(shot[1]) >= 224658 &&
                                      Math.abs(shot[1]) <= 224668
                                    ? 1300774484
                                    : 158895455
            : row.name === "diegoPenStop"
              ? 158895460
              : row.name === "diegoDobleWest"
                ? 158895487
                : school && row.name.startsWith("diego")
                  ? 158895455
                  : school && row.name.startsWith("sack")
                    ? 158895456
                    : school
                      ? shot[5] >= 17
                        ? shot[5] === 20 || shot[5] === 23
                          ? 429074817
                          : shot[5] === 19
                            ? 158895468
                            : 158805039
                        : shot[5] >= 15
                          ? 429074817
                          : shot[5] >= 12
                            ? 158805039
                            : shot[5] >= 4
                              ? 158895468
                              : row.name === "approach"
                                ? 1248256105
                                : 44886592
                      : avenue
                        ? row.name.startsWith("paseoArm")
                          ? [158806405, 31545102, 40890543][
                              Number(row.name.at(-1))
                            ]
                          : shot[5] === 0 ||
                              shot[5] === 10 ||
                              row.name === "paseoEntry"
                            ? 31545156
                            : shot[5] < 4 || shot[5] === 8 || shot[5] === 11
                              ? 820950676
                              : 158857616
                        : mall
                          ? [31545092, 31545102, 1332411819, 197021776][
                              shot[5] < 8 ? shot[5] >> 1 : shot[5] - 8
                            ]
                          : junction
                            ? [
                                158805039, 158805039, 158895473, 158895473,
                                158805039, 158805039, 32196767, 158895473,
                              ][shot[5]]
                            : ([32196767, 32196776, 44886892, 1248256105][
                                shot[5]
                              ] ?? 32196776),
    );
    assert.equal(row.sectors, low ? 9 : 25);
    assert.equal(row.blocked, false);
  }
  assert.deepEqual(issues, []);
} finally {
  console.log(issues);
  await browser.close();
}
