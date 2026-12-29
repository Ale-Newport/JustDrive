import grades from "../core/grades.json";
import test from "node:test";
import assert from "node:assert/strict";
import { binary, net, beforePalmas } from "./network-fixture.ts";
import { angle, width, lanes, restricted } from "../core/network.ts";
import { seen } from "../core/paint.ts";
import { advance, step, vehicle, shift, cars } from "../core/vehicle.ts";
import { grade, result } from "../core/exam.ts";
import { Traffic, phase } from "../core/traffic.ts";
const start = 20021,
  p = net.point(start, 0.23, true);
test("origen métrico, red y relieve", () => {
  assert.equal(net.towns.length, 21);
  assert.match(net.way(start)[1], /Hoya del Enamorado/);
  assert.equal(net.towns[net.way(start)[10]], "Las Palmas de Gran Canaria");
  assert.ok(Math.abs(net.node(net.from(20014)).x - 45902) < 0.1);
  assert.ok(net.height(p.x, p.z) > 30 && net.height(p.x, p.z) < 350);
  assert.equal(net.heights?.length, 2241 ** 2);
  // The streets of the map. The rest are divisions and recovered accesses.
  assert.equal(net.meta.stats.edges, seen.total);
  assert.ok(net.meta.stats.traffic_signals > 0);
});
test("topología, accesos, sentidos, altura y grafo insular", () => {
  let m = 0,
    one = 0,
    bridge = 0,
    tunnel = 0,
    circle = 0,
    closed = 0;
  for (let i = 1; i < net.lengths.length; i++) {
    const r = net.way(i);
    assert.ok(net.len(i) > 0 && net.len(i) < 3000);
    assert.ok(width(r) > 2 && lanes(r) >= 1 && r[7] >= 0);
    // Only the recovered accesses, where a street has no other way in.
    if (restricted(r)) closed += net.len(i);
    if (r[8] > 0) bridge++;
    if (r[8] < 0) tunnel++;
    if (r[9]) circle++;
    if (r[4]) one++;
    m += net.len(i);
    for (const j of net.choices(i)) {
      assert.equal(net.to(i), net.from(j));
      assert.ok(j > 0 || !net.way(j)[4]);
      assert.notEqual(j, -i);
    }
  }
  assert.ok(closed < 0.004 * m, String(closed));
  assert.ok(m > 5000000 && bridge * tunnel * circle * one > 0);
  console.log({ m, bridge, tunnel, circle, one });
});
test("ruta dirigida Siete Palmas a Maspalomas", () => {
  const [, x, z] = net.data.places.find((a) => a[0] === "Maspalomas")!;
  const dest = net.nearest({ x: x / 10, z: z / 10 }, 450, true);
  const path = net.route(start, dest.edge);
  const km = path.reduce((n, i) => n + net.len(i), 0) / 1000;
  console.log({ km, segments: path.length });
  assert.ok(km > 40 && km < 85);
  assert.equal(Math.abs(path.at(-1)!), dest.edge);
  assert.ok(path.slice(1).every((j, k) => net.choices(path[k]).includes(j)));
});
test("semillas, giros y continuidad", () => {
  const a = net.practice(start, 15, 6000);
  assert.deepEqual(a, net.practice(start, 15, 6000));
  assert.notDeepEqual(a, net.practice(start, 17, 6000));
  assert.ok(a.slice(1).every((j, k) => net.choices(a[k]).includes(j)));
});
const input = { gas: 0, brake: 0, steer: 0, clutch: 0, hand: false };
function run(
  seconds: number,
  gas: number,
  brake: number,
  wet = false,
  v = 0,
  slope = 0,
  steer = 0,
) {
  const c = vehicle(0, p);
  c.v = v;
  for (let i = 0; i < seconds / step; i++)
    advance(c, { ...input, gas, brake, steer }, slope, wet);
  return c;
}
test("frenada en seco y mojado desde 80 km/h", () => {
  const dry = run(6, 0, 1, false, 80 / 3.6),
    wet = run(6, 0, 1, true, 80 / 3.6);
  console.log({ dry: dry.dist, wet: wet.dist });
  assert.equal(dry.v, 0);
  assert.ok(dry.dist > 20 && dry.dist < 35 && wet.dist > dry.dist * 1.25);
});
test("pendiente, giro, ABS simplificado y aceleración", () => {
  assert.ok(run(3, 1, 0).v > 7);
  assert.ok(run(4, 1, 0, false, 0, 0.1).v < run(4, 1, 0).v);
  assert.ok(angle(run(2, 0.5, 0, false, 4, 0, 0.2).yaw - p.yaw) > 0.2);
  assert.ok(Math.abs(run(10, 0.6, 0, false, 10, 0, 0.5).side) < 8);
});
test("cambio manual, calado y marcha atrás", () => {
  const c = vehicle(1, p);
  assert.ok(!shift(c, 1, 0));
  assert.ok(shift(c, 1, 1));
  for (let i = 0; i < 120; i++) advance(c, input, 0);
  assert.equal(c.on, false);
  const a = vehicle(0, p);
  shift(a, -1, 0);
  for (let i = 0; i < 240; i++) advance(a, { ...input, gas: 0.6 }, 0);
  assert.ok(a.v < 0);
  assert.equal(shift(a, 1, 0), false);
});
test("independencia del ritmo de presentación", () => {
  function at(fps: number) {
    const c = vehicle(0, p);
    let t = 0;
    for (let j = 0; j < fps * 5; j++) {
      t += 1 / fps;
      while (t >= step - 1e-10) {
        advance(c, { ...input, gas: 1 }, 0);
        t -= step;
      }
    }
    return c;
  }
  assert.deepEqual(at(30), at(60));
  assert.deepEqual(at(144), at(60));
  assert.equal(cars.length, 12);
});
test("umbrales de vías abiertas", () => {
  for (const [text, fail] of [
    ["E", true],
    ["DD", true],
    ["DLLLLL", true],
    ["LLLLLLLLLL", true],
    ["DLLLL", false],
    ["LLLLLLLLL", false],
    ["", false],
  ] as const)
    assert.equal(
      result([...text].map((grade) => ({ grade: grade as "D" | "E" | "L" })))
        .fail,
      fail,
    );
});
test("evidencia y excepciones", () => {
  assert.equal(grade("red"), "–");
  assert.equal(grade("red", { verified: true }), "E");
  assert.equal(grade("help", { correct: false, danger: true }), "–");
  assert.equal(grade("help", { correct: true, danger: true }), "E");
  assert.equal(grade("stall", { assist: true }), "–");
  assert.equal(grade("stall"), "L");
  assert.equal(grade("rollback"), "D");
  assert.equal(grade("crash"), "–");
  assert.equal(grade("belt"), "L");
});
test("fases y movimiento de agentes", () => {
  assert.equal(phase(0, 0), "green");
  assert.equal(phase(25, 0), "amber");
  assert.equal(phase(27, 0), "red");
  for (let t = 0; t < 120; t++)
    assert.ok(phase(t, 0) === "red" || phase(t, Math.PI / 2) === "red");
  const tr = new Traffic(net, 2, 17);
  tr.populate(p);
  const old = tr.agents.map((a) => a.x);
  for (let i = 0; i < 300; i++) tr.tick(1 / 30, i / 30, p);
  assert.ok(tr.agents.some((a, i) => Math.abs(a.x - old[i]) > 1));
  assert.ok(tr.agents.every((a) => a.v >= 0 && Number.isFinite(a.z)));
});
test("recuperar una respuesta temporal sin reintentar un recurso inexistente", async () => {
  const { fetchWorld } = await import("../core/network.ts");
  let calls = 0;
  const bytes = await fetchWorld("edges.gz", async (path) => {
    assert.equal(path, "./world/edges.bin");
    return ++calls === 1
      ? new Response(null, { status: 503 })
      : new Response("ok");
  });
  assert.equal(new TextDecoder().decode(bytes), "ok");
  await assert.rejects(
    fetchWorld("unknown", async () => {
      calls++;
      return new Response(null, { status: 404 });
    }),
    /404/,
  );
  assert.equal(calls, 3);
});

test("Siete Palmas conserva el grafo, las referencias de arbolado y las cotas MDT", () => {
  assert.ok(net.palmas);
  const h = net.height(p.x, p.z);
  console.log({ h, slope: net.grade(p, start), profiles: net.decks.size });
  assert.equal(net.height(29514, 30512), beforePalmas);
  assert.ok(h > 166 && h < 170);
  assert.ok(Math.abs(net.grade(p, start)) < 0.08);
  assert.ok(
    net.palmas.layers[Math.floor(p.x / 160) * 512 + Math.floor(p.z / 160)].some(
      (v) => v[1] === 11076055174,
    ),
  );
  // Bridges and tunnels of the map, without the streets over a trench.
  const spans = net.levels!.spans,
    structures = [...net.decks.keys()].filter(
      (i) => net.way(i)[8] && i <= seen.total,
    );
  assert.equal(
    structures.length -
      grades.viaducts.filter((i) => i <= seen.total).length -
      grades.roofs.length +
      grades.open.filter((i) => i <= seen.total).length,
    1553,
  );
  for (const i of grades.open) assert.equal(net.way(i)[8], 0);
  for (const i of grades.viaducts) assert.equal(net.way(i)[8], 1);
  for (const i of spans) assert.equal(net.way(i)[8], 0);
  assert.equal(net.way(start)[0], 32196776);
  for (const [i, [a, b]] of net.decks) {
    assert.ok(Number.isFinite(a + b));
    assert.ok(Math.abs(net.roadHeight(net.point(-i, 0), -i) - b) < 0.35);
  }
  assert.ok(Object.keys(net.palmas.city.heights).length > 17000);
  assert.ok(Object.values(net.palmas.city.additions).flat().length > 35000);
});

test("Cruces con semáforo peatonal comparten ciclo en ambos sentidos", async () => {
  const { controlled, signalPhase, walker, applies } =
    await import("../core/traffic.ts");
  const lights = net.data.controls.filter(
    (c) => c[2] === "crossing" && controlled(c),
  );
  assert.equal(lights.length, 371);
  const hoya = lights.find((c) => c[1] === 4278325383)!;
  const incoming = [...net.near(45837.8, 11273.2, 12)]
    .flatMap((i) => (net.way(i)[4] ? [i] : [i, -i]))
    .filter((i) => applies(net, i) === hoya);
  assert.equal(incoming.length, 2);
  for (const i of incoming) {
    let walking = 0;
    for (let j = 0; j < 580; j++) {
      const t = j / 10;
      assert.equal(signalPhase(net, i, t), signalPhase(net, incoming[0], t));
      if (walker(net, i, t)) {
        assert.equal(signalPhase(net, i, t), "red");
        walking++;
      }
    }
    assert.ok(walking >= 60);
  }
});
test("El firme de Hoya reduce el talud lateral y mantiene la rasante", () => {
  const i = 20018,
    center = net.point(i, 0.34);
  assert.equal(net.way(i)[0], 32196776);
  const x = center.x + 3 * Math.sin(center.yaw),
    z = center.z - 3 * Math.cos(center.yaw);
  const original =
    net.groundHeight(x, z) - net.groundHeight(center.x, center.z);
  const corrected = net.height(x, z) - net.height(center.x, center.z);
  assert.ok(original > 0.4 && Math.abs(corrected) < 0.061);
  assert.ok(
    Math.abs(
      net.height(center.x, center.z) - net.groundHeight(center.x, center.z),
    ) < 1e-4,
  );
  const a = net.contactPlane(center, i, cars[0]);
  console.log({ original, corrected, plane: a });
  assert.ok(Math.abs(a.bank) <= 0.021);
  const before = net.height(500, 500) - net.groundHeight(500, 500);
  assert.equal(before, 0);
});
test("El agente frena ante el paso de Hoya y reanuda la marcha al abrirse", () => {
  const edge = 20018,
    tr = new Traffic(net, 1, 69);
  const a = {
    ...net.point(edge, 0.15, true),
    edge,
    t: 0.15,
    v: 8,
    wait: 0,
    target: 1,
    done: false,
    next: 0,
    indicator: 0,
    braking: false,
  };
  tr.agents.push(a);
  const observer = net.point(20021, 0.67, true);
  let brake = false;
  for (let n = 0; n < 18 * 30; n++) {
    tr.tick(1 / 30, n / 30, observer);
    brake ||= a.braking;
    assert.equal(a.edge, edge);
  }
  assert.ok(brake && a.v < 0.05 && a.braking);
  assert.ok(net.len(edge) * (1 - a.t) > 4);
  for (let n = 18 * 30; n < 36 * 30; n++) tr.tick(1 / 30, n / 30, observer);
  assert.ok(a.edge !== edge && a.v > 1 && !a.braking);
});
test("Academia sitúa una subida sostenida y un paso semaforizado en Hoya", async () => {
  const { nearbySite, requiresSite } = await import("../core/academy.ts");
  const { applies, controlled } = await import("../core/traffic.ts");
  const origin = net.point(20021, 0.23);
  const ramp = nearbySite(net, origin, 17)!;
  assert.equal(ramp.edge, 20021);
  assert.ok(ramp.grade! > 0.045 && ramp.grade! < 0.105);
  const lights = nearbySite(net, origin, 11)!;
  assert.equal(net.way(lights.edge)[0], 32196776);
  assert.equal(controlled(applies(net, lights.edge)), true);
  assert.deepEqual(nearbySite(net, origin, 17), ramp);
  for (let i = 0; i < 25; i++) {
    if (!requiresSite(i) || i === 11 || i === 17) continue;
    const site = nearbySite(net, origin, i)!;
    assert.ok(site && site.t > 0 && site.t < 1);
    assert.ok(site.edge > 0 || !net.way(site.edge)[4]);
  }
});
test("Un coche en superficie y otro en la GC-23 bajo él no colisionan", async () => {
  const { overlapsLevel } = await import("../core/contact.ts");
  const i = 56746,
    p = net.point(i, 0.5, true);
  assert.equal(overlapsLevel(net, p, i, p, 0), false);
  assert.equal(overlapsLevel(net, p, i, p, -i), true);
});
test("Los dos recintos deportivos conducen a una calle y enlazan con Hoya", async () => {
  const { venues, approach } = await import("../core/venues.ts");
  for (const v of venues.slice(0, 2)) {
    const site = approach(net, v.name)!;
    assert.ok(site && site.t > 0 && site.t < 1);
    assert.equal(net.way(site.edge)[1], "Calle Matías Vega Guerra");
    const path = net.route(start, site.edge);
    assert.equal(Math.abs(path.at(-1)!), site.edge);
    const p = net.point(site.edge, site.t, true);
    assert.ok(
      Math.cos(p.yaw) * (v.x - p.x) + Math.sin(p.yaw) * (v.z - p.z) > 40,
    );
  }
  assert.equal(approach(net, "Zona sin verificar"), undefined);
});
test("Las 44 geometrías deportivas conservan las huellas en los dos niveles de detalle", async () => {
  const { venueId, buildVenues } = await import("../apps/web/venues.ts");
  const { Batch } = await import("../apps/web/world.ts");
  const rows: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_11")),
  );
  const parts = rows.filter(venueId);
  assert.equal(parts.length, 44);
  assert.equal(new Set(parts.map(venueId)).size, 44);
  const a = parts.find((r) => venueId(r) === 289163235)!;
  const moved = [...a];
  moved[moved.length - 1] += 1;
  assert.equal(venueId(moved), undefined);
  const cover = parts.find((r) => venueId(r) === 838660717)!;
  const counts = [];
  for (const detail of [false, true]) {
    const b = new Batch();
    buildVenues(rows, b, net, detail);
    assert.ok(b.xyz.every(Number.isFinite));
    assert.equal(b.xyz.length, b.rgb.length);
    counts.push(b.xyz.length / 9);
    const roof = new Batch();
    buildVenues([cover], roof, net, detail);
    const heights = roof.xyz.filter((_, i) => i % 3 === 1);
    assert.ok(Math.min(...heights) > 207 && Math.max(...heights) > 224);
    const arena = new Batch();
    buildVenues([a], arena, net, detail);
    const top = Math.max(...arena.xyz.filter((_, i) => i % 3 === 1));
    assert.ok(Math.abs(top - net.groundHeight(45034, 11302.45) - 21) < 0.5);
  }
  console.log({ triangles: counts });
  assert.ok(counts[0] < counts[1] * 0.6);
});
test("Horizonte de Siete Palmas conserva volumen y evita duplicar el estadio", async () => {
  const { skylineGeometry } = await import("../apps/web/skyline.ts");
  const { venueId } = await import("../apps/web/venues.ts");
  const rows: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_11")),
  );
  const geo = skylineGeometry(net, rows, 45, 11);
  const without = skylineGeometry(
    net,
    rows.filter((r) => !venueId(r)),
    45,
    11,
  );
  const count = geo.getAttribute("position").count;
  assert.ok(geo.userData.buildings > 100);
  assert.equal(geo.userData.buildings, without.userData.buildings);
  assert.equal(geo.getAttribute("building").count, count);
  assert.ok(geo.getAttribute("position").array.every(Number.isFinite));
  assert.ok(geo.index?.array.every((i) => i >= 0 && i < count));
  console.log({ blocks: geo.userData.buildings });
  geo.dispose();
  without.dispose();
});

test("Hoya conserva las tres huellas residenciales y el hueco entre vehículos", async () => {
  const { hoyaBlock, roofDetails } = await import("../apps/web/hoya.ts");
  const { Batch } = await import("../apps/web/world.ts");
  const { hoyaBay, local } = await import("../core/parking.ts");
  const { hullContact } = await import("../core/contact.ts");
  const rows: number[][] = JSON.parse(
    new TextDecoder().decode(binary("tiles/45_11")),
  );
  const blocks = rows.filter(hoyaBlock);
  assert.equal(blocks.length, 3);
  for (const b of blocks) {
    const geometry = new Batch();
    roofDetails(geometry, b, 185);
    assert.ok(geometry.xyz.every(Number.isFinite));
    assert.ok(geometry.xyz.length > 100);
  }
  const bay = hoyaBay(net)!;
  assert.equal(bay.edge, -20021);
  assert.deepEqual(hoyaBay(net), bay);
  assert.ok(bay.parked.length > 6);
  assert.ok(Math.abs(net.project(bay.center, start).d - 4.5875) < 0.001);
  assert.ok(
    Math.abs(
      local(bay.parked[0], bay.center).along -
        cars[bay.parked[0].index].length / 2 -
        bay.length / 2,
    ) < 1e-5,
  );
  assert.ok(
    Math.abs(
      local(bay.parked[1], bay.center).along +
        cars[bay.parked[1].index].length / 2 +
        bay.length / 2,
    ) < 1e-5,
  );
  for (const [i, p] of bay.parked.entries()) {
    assert.equal(
      hullContact(p, cars[p.index], bay.center, {
        length: bay.length - 0.001,
        width: bay.width,
      }),
      undefined,
    );
    for (const q of bay.parked.slice(i + 1))
      assert.equal(hullContact(p, cars[p.index], q, cars[q.index]), undefined);
  }
});

test("Estacionamiento con el compacto a 120 Hz, sin tocar el bordillo ni los coches de Hoya", async () => {
  const {
    hoyaBay,
    constrainCurb,
    parkingAttempt,
    ParkingDriver,
    practiceParking,
  } = await import("../core/parking.ts");
  const { vehicleContact } = await import("../core/contact.ts");
  const bay = hoyaBay(net)!;
  const c = vehicle(0, net.point(bay.edge, bay.t, true));
  const driver = new ParkingDriver(bay);
  const result = parkingAttempt(c, bay),
    u = { ...input };
  for (let i = 1; i <= 16 / step; i++) {
    driver.drive(c, u, i * step);
    advance(c, u, net.contactPlane(c, bay.edge, cars[c.index]));
    assert.equal(constrainCurb(c, bay), undefined);
    for (const o of bay.parked)
      assert.equal(vehicleContact(c, o, cars[o.index]), undefined);
    practiceParking(result, c, bay, u.hand, false);
    if (i < 11 / step) assert.ok(!result.done);
  }
  assert.ok(
    result.done && c.v === 0 && result.reverse > 6.8 && result.touches === 0,
  );
  assert.ok(result.curb > 0.18 && result.curb < 0.32 && result.lane > 0.07);
  assert.ok(Math.abs(result.yaw) < 0.02);
  console.log({ reverse: result.reverse, curb: result.curb, yaw: result.yaw });
});

test("El objetivo exige carrocería dentro, orientación, retroceso y un segundo inmóvil sin contacto", async () => {
  const { hoyaBay, offset, parkingAttempt, parkingPosition, practiceParking } =
    await import("../core/parking.ts");
  const bay = hoyaBay(net)!;
  for (const [index, spec] of cars.entries()) {
    const car = vehicle(index, bay.center);
    assert.ok(parkingPosition(car, bay).inside);
    car.yaw += Math.PI;
    assert.ok(!parkingPosition(car, bay).inside);
    car.yaw = bay.center.yaw + 0.11;
    assert.ok(!parkingPosition(car, bay).inside);
    Object.assign(
      car,
      offset(bay.center, 0, (bay.width - spec.width) * 0.5 + 0.01),
    );
    assert.ok(!parkingPosition(car, bay).inside);
    Object.assign(car, bay.center);
    const attempt = parkingAttempt(car, bay);
    const run = (n: number, hand: boolean, hit = false) => {
      for (let i = 0; i < n; i++) practiceParking(attempt, car, bay, hand, hit);
    };
    run(180, true);
    assert.ok(!attempt.done);
    attempt.reverse = 2;
    run(200, false);
    run(116, true);
    run(1, true, true);
    run(5, true);
    run(1, true, true);
    run(119, true);
    assert.equal(attempt.touches, 1);
    assert.ok(!attempt.done);
    run(1, true);
    assert.equal(attempt.done, true);
  }
});

test("El bordillo reacciona al neumático, conserva la componente paralela y respeta los accesos", async () => {
  const { hoyaBay, offset, curbContact, constrainCurb } =
    await import("../core/parking.ts");
  const bay = hoyaBay(net)!;
  const c = vehicle(0, offset(bay.center, 0, 0.24));
  c.v = -0.6;
  c.side = 0.3;
  assert.ok(curbContact(c, bay));
  assert.ok(constrainCurb(c, bay)! > 0.29);
  assert.equal(curbContact(c, bay), undefined);
  assert.ok(Math.abs(c.v + 0.6) < 1e-6 && c.side < 0.3);
  for (const u of [bay.curbStart - 4, bay.curbEnd + 4]) {
    Object.assign(c, offset(bay.center, u, 0.35));
    assert.equal(curbContact(c, bay), undefined);
  }
});

test("Huellas de Juan Pablo II, plaza, dos canchas y franjas en el eje de Hoya", async () => {
  const { buildPark } = await import("../apps/web/parque.ts");
  const { Batch } = await import("../apps/web/world.ts");
  const { approach } = await import("../core/venues.ts");
  const { crossingSite } = await import("../core/crossing.ts");
  const { hoyaAxis, offset, local } = await import("../core/parking.ts");
  const { paint } = await import("../core/surface.ts");
  const axis = hoyaAxis(net)!,
    site = crossingSite(net)!;
  const byName = approach(net, "Parque Juan Pablo II")!;
  assert.equal(axis.edge, start);
  assert.equal(site.edge, byName.edge);
  assert.ok(Math.abs(site.t - byName.t) < 0.001);
  assert.equal(net.controls.get(net.to(axis.edge)), undefined);
  const triangles = [];
  for (const detail of [false, true]) {
    const b = new Batch();
    buildPark(b, net, axis.origin, detail);
    assert.ok(b.xyz.every(Number.isFinite));
    assert.equal(b.xyz.length, b.rgb.length);
    triangles.push(b.xyz.length / 9);
    for (let j = 0; j < b.xyz.length; j += 3) {
      const { along, right } = local(
        { x: b.xyz[j], z: b.xyz[j + 2] },
        axis.origin,
      );
      assert.ok(right > 7 && along < 275 && along > -198 && b.xyz[j + 1] > 140);
    }
  }
  assert.ok(triangles[1] > triangles[0] && triangles[0] > 2500);
  const { crossingLines } = await import("../core/home.ts");
  const area = crossingLines.reduce(
    (sum, { a, b, width }) =>
      sum + Math.hypot(b[0] - a[0], b[1] - a[1]) * width,
    0,
  );
  assert.ok(Math.abs(area - 24.5024) < 1e-6);
  assert.equal(paint.length, 12);
  for (const direction of [0, Math.PI]) {
    const car = offset(axis.origin, 208.7, 1.56);
    car.yaw += direction;
    const plane = net.contactPlane(
      car,
      direction === 0 ? start : -start,
      cars[0],
    );
    assert.ok(plane.patches?.some((p) => p.material === "paint"));
    assert.ok(plane.patches?.some((p) => p.material === "asphalt"));
  }
});

test("El rebaje admite el paso y el bordillo del parque desvía la rueda en ambos sentidos", async () => {
  const { hoyaBay, offset, curbContact, constrainCurb } =
    await import("../core/parking.ts");
  const bay = hoyaBay(net)!;
  const { westLip } = await import("../core/home.ts");
  for (const direction of [1, -1]) {
    const c = vehicle(0, offset(bay.origin, 146, westLip(146) - 0.74));
    c.yaw += direction === 1 ? 0 : Math.PI;
    c.side = direction * 0.52;
    c.v = 2;
    assert.ok(curbContact(c, bay));
    assert.ok(constrainCurb(c, bay)! > 0.49);
    assert.equal(curbContact(c, bay), undefined);
    assert.ok(Math.abs(c.v - 2) < 1e-6);
    Object.assign(c, offset(bay.origin, 208.7, 4.59));
    assert.equal(curbContact(c, bay), undefined);
  }
});

test("Los dos sentidos esperan antes del paso y reanudan la marcha cuando queda libre", async () => {
  const { local } = await import("../core/parking.ts");
  const tr = new Traffic(net, 1, 69);
  const cross = tr.crossing!;
  for (const edge of [20021, -20022]) {
    const t = edge > 0 ? 0.79 : 0.33;
    tr.agents.push({
      ...net.point(edge, t, true),
      edge,
      t,
      next: edge > 0 ? 20022 : -20021,
      indicator: 0,
      braking: false,
      v: 7,
      target: 0.91,
      wait: 0,
      done: false,
    });
  }
  let waiting = 0;
  for (let i = 0; i < 20 * 30; i++) {
    tr.tick(1 / 30, i / 30, p, start);
    if (!cross.requested) continue;
    for (const a of tr.agents)
      assert.ok(Math.abs(local(a, cross.at).along) > 7.4);
    if (tr.agents.every((a) => a.v < 0.1 && a.braking)) waiting++;
  }
  assert.ok(waiting > 120);
  for (const a of tr.agents)
    assert.ok(local(a, cross.at).along * Math.sign(a.edge) > 15 && a.v > 1);
});

test("El peatón no se lanza ante un coche próximo y un paso anticipado no completa la práctica", async () => {
  const { offset, hoyaAxis } = await import("../core/parking.ts");
  const { ParkCrossing, crossingAttempt, practiceCrossing } =
    await import("../core/crossing.ts");
  const cross = new ParkCrossing(hoyaAxis(net)!.origin);
  const c = vehicle(0, offset(cross.at, -8, 1.56));
  c.v = 11;
  for (let i = 0; i < 5 * 30; i++) cross.tick(i / 30, c, []);
  assert.equal(cross.person!.progress, 0);
  const a = crossingAttempt();
  practiceCrossing(a, c, cross.at);
  assert.ok(!a.missed);
  Object.assign(c, offset(cross.at, -3, 1.56));
  practiceCrossing(a, c, cross.at);
  assert.ok(a.missed && a.stop === undefined);
  Object.assign(c, offset(cross.at, 12, 1.56));
  a.clear = true;
  practiceCrossing(a, c, cross.at);
  assert.equal(a.done, false);
});

test("Paso de peatones desde el parque con el compacto a 120 Hz en seco y lluvia", async () => {
  const {
    crossingSite,
    crossingAttempt,
    practiceCrossing,
    demonstrateCrossing,
  } = await import("../core/crossing.ts");
  const { vehicleContact } = await import("../core/contact.ts");
  const { edge, t } = crossingSite(net)!;
  for (const wet of [false, true]) {
    const c = vehicle(0, net.point(edge, t, true)),
      tr = new Traffic(net, 0, 1);
    const cross = tr.crossing!,
      a = (cross.attempt = crossingAttempt()),
      u = { ...input };
    let v = 0,
      painted = 0;
    practiceCrossing(a, c, cross.at);
    for (let i = 1; i <= 27 * 120; i++) {
      demonstrateCrossing(c, u, i * step, a, cross.at);
      if (i % 4 === 0) tr.tick(4 * step, i * step, c, edge);
      advance(c, u, net.contactPlane(c, edge, cars[0]), wet);
      practiceCrossing(a, c, cross.at);
      if (cross.person)
        assert.equal(
          vehicleContact(c, cross.person, { width: 0.46, length: 0.39 }),
          undefined,
        );
      if (c.tyres.some((w) => w.grip === (wet ? 0.44 : 0.86))) painted++;
      v = Math.max(v, c.v);
    }
    assert.ok(a.done && a.clear && !a.missed && a.waiting >= 9.5 && c.v === 0);
    assert.ok(
      a.stop !== undefined &&
        a.stop > 0.5 &&
        a.stop < 1.2 &&
        v < 8.5 &&
        painted > 75,
    );
    console.log("Paso", {
      wet,
      margin: a.stop,
      waiting: a.waiting,
      vmax: v * 3.6,
      painted,
    });
  }
});

test("El modelo de neumáticos distingue los firmes importados y se omiten los troncos dentro de la vía", async () => {
  const { intrudes } = await import("../apps/web/streets.ts");
  const { roadMaterial } = await import("../core/surface.ts");
  assert.ok(!intrudes(net, 48352.4, 9575));
  const shared = net.point(125047, 0.54, true);
  assert.ok(intrudes(net, shared.x, shared.z));
  assert.equal(roadMaterial(undefined), "asphalt");
  const { offset } = await import("../core/parking.ts");
  const sidewalk = offset(net.point(start, 0), 55, 6.53);
  assert.ok(!intrudes(net, sidewalk.x, sidewalk.z));
  const types = new Set();
  for (const edge of [
    76410, 201042, 184757, 125047, 173906, 191428, 90871, 20021,
  ]) {
    const p = net.point(edge, 0.5, true);
    const plane = net.contactPlane(p, edge, cars[0]);
    const type = roadMaterial(net.way(edge)[12].surface);
    types.add(type);
    if (type === "asphalt") continue;
    assert.equal(plane.patches?.length, 4);
    assert.ok(
      plane.patches?.every(
        (s) => s.material === type && Math.abs(s.height) < 0.022,
      ),
    );
    const reverse = net.contactPlane({ ...p, yaw: p.yaw + Math.PI }, -edge, {
      ...cars[0],
      staticFront: 1 - cars[0].staticFront,
    });
    for (const [j, p] of plane.patches!.entries()) {
      const q = reverse.patches![3 - j];
      assert.equal(p.material, q.material);
      assert.ok(Math.abs(p.height - q.height) < 1e-8);
    }
  }
  assert.equal(types.size, 8);
});

test("Hoya y Lomo San Lázaro conservan el orden de salidas del grafo", async () => {
  const { ringSite, itineraryExit } = await import("../core/roundabout.ts");
  const { approach, venues } = await import("../core/venues.ts");
  const site = ringSite(net)!;
  assert.equal(site.edge, 209340);
  assert.equal(approach(net, venues[3].name)?.edge, site.edge);
  for (const [goal, count] of [
    [26532, 1],
    [-26569, 2],
    [42555, 3],
  ]) {
    const route = net.route(site.edge, goal);
    const start = route.findIndex((i) => net.way(i)[9]);
    assert.ok(start > 0);
    const exit = itineraryExit(net, route, start)!;
    assert.equal(exit.number, count);
    assert.equal(exit.road[0], net.way(goal)[0]);
    assert.equal(
      itineraryExit(net, route.slice(0, start + 1), start),
      undefined,
    );
  }
});

test("los seis pasos de la glorieta comparten pintura, trayectoria y contacto", async () => {
  const { uv, localPaint, markings } = await import("../core/lazaro.ts");
  const { onStripes } = await import("../core/roundabout.ts");
  const { default: plan } = await import("../core/lazaro.json");
  assert.equal(plan.crossings.length, 6);
  assert.equal(plan.radius, 5.5);
  assert.equal(
    plan.crossings.reduce((n, x) => n + x.visible.length, 0),
    52,
  );
  const edges = [209340, 26569, 26533, 26577, 42553, 42555];
  for (const [i, band] of plan.crossings.entries()) {
    const edge = edges[i],
      way = net.way(edge);
    const p = net.point(edge, 1);
    const walker = onStripes(p, way[0], 0.5)!;
    const lateral = band.side === "W" || band.side === "E";
    const f = (w: number) =>
      lateral ? uv(band.station, w) : uv(w, band.station);
    const mid = f((band.first + band.last) / 2);
    assert.ok(Math.hypot(walker.x - mid.x, walker.z - mid.z) < 0.01);
    assert.equal(localPaint(f(band.first)), true);
    assert.equal(localPaint(f(band.first + 0.5)), false);
    const plane = net.contactPlane(f(band.first + 2), edge, {
      base: 0.1,
      staticFront: 0.5,
      track: 0.1,
    });
    assert.equal(
      plane.patches?.filter((p) => p.material === "paint").length,
      4,
    );
  }
  for (const { a, b } of markings)
    assert.ok(localPaint(uv((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)));
});

test("la isleta retiene las ruedas y admite el voladizo delantero de los doce coches", async () => {
  const { uv, island } = await import("../core/lazaro.ts");
  const { constrainIsland } = await import("../core/roundabout.ts");
  for (const [i, s] of cars.entries()) {
    const reach = (1 - s.staticFront) * s.base;
    const c = vehicle(i, uv(0, -island - reach - 0.41));
    c.v = 3;
    assert.equal(constrainIsland(c), undefined);
    Object.assign(c, uv(0, -island - reach - 0.12));
    assert.ok((constrainIsland(c) ?? 0) > 2.9);
    assert.ok(c.v < 3);
    const outside = vehicle(i, uv(0, -island - reach - 0.12));
    outside.v = -2;
    assert.equal(constrainIsland(outside), 0);
    assert.equal(outside.v, -2);
  }
});

test("dieciséis maniobras autónomas siguen el carril sin saltar en las uniones", async () => {
  const { uv, centre, verge } = await import("../core/lazaro.ts");
  const { local } = await import("../core/parking.ts");
  const { ringLane } = await import("../core/ring-lanes.ts");
  const { distance } = await import("../core/network.ts");
  for (const e of [209341, 26570, 26579, 42554]) {
    const exits = new Set<number>();
    for (let goal = 1; goal <= 4; goal++) {
      let count = 0;
      const lane = ringLane(net, e, net.choices(e)[0], () =>
        ++count === goal ? 0 : 1,
      )!;
      const last = lane.edges.at(-1)!.edge;
      exits.add(last);
      const traffic = new Traffic(net, 0, 42);
      const car = {
        ...net.point(e, 0, true),
        edge: e,
        lane,
        t: 0,
        next: 0,
        v: 4,
        wait: 0,
        target: 1,
        braking: false,
        indicator: 0,
        done: false,
      };
      traffic.agents = [car];
      for (let j = 0; j < 1200; j++) {
        const prev = { ...car };
        traffic.tick(1 / 30, j / 30, uv(0, 200));
        assert.ok(distance(prev, car) * 30 < 4.6);
        assert.ok(Math.abs(angle(car.yaw - prev.yaw)) * 30 < 1);
        assert.ok(distance(car, centre) > 11.5);
        const { right, along } = local(car, centre);
        assert.ok(verge(right, along) < -1.6);
        if (car.edge === last && car.t > 0.92) break;
      }
      assert.equal(car.edge, last);
      assert.ok(car.t > 0.92);
    }
    assert.equal(exits.size, 4);
  }
});

test("el turismo que entra cede al que ya circula y vuelve a arrancar", async () => {
  const { approachLane } = await import("../core/roundabout.ts");
  const { hullContact } = await import("../core/contact.ts");
  const { uv } = await import("../core/lazaro.ts");
  for (let seed = 0; seed < 10; seed++) {
    const traffic = new Traffic(net, 0, seed);
    const agent = (edge: number, t: number) => ({
      ...approachLane(net, edge, t),
      edge,
      t,
      next: 0,
      indicator: 0,
      braking: false,
      v: 4,
      wait: 0,
      target: 1,
      done: false,
    });
    const entering = agent(209341, 0.28),
      other = agent(56453, 0.95);
    traffic.agents = [entering, other];
    let slow = false;
    for (let n = 0; n < 215; n++) {
      traffic.tick(1 / 30, n / 30, uv(0, 200));
      if (entering.edge === 209341 && entering.braking && entering.v < 2.6)
        slow = true;
      assert.equal(hullContact(entering, cars[1], other, cars[4]), undefined);
    }
    assert.ok(slow);
    assert.notEqual(entering.edge, 209341);
    assert.ok(entering.v > 2);
  }
});

test("segunda salida en seco y mojado por los mandos del vehículo", async () => {
  const { RingLesson, ringSite, constrainIsland } =
    await import("../core/roundabout.ts");
  const { vehicleContact } = await import("../core/contact.ts");
  const { distance } = await import("../core/network.ts");
  const { centre, localPavement } = await import("../core/lazaro.ts");
  const site = ringSite(net)!;
  for (const wet of [false, true]) {
    const lesson = new RingLesson(),
      car = vehicle(0, net.point(site.edge, site.t, true));
    const u = { gas: 0, brake: 0, steer: 0, hand: false, clutch: 0 };
    let edge = site.edge,
      closest = Infinity,
      inside = Infinity,
      peak = 0;
    for (let i = 1; i <= 31 * 120; i++) {
      const turn = lesson.drive(car, u, i * step);
      if (i % 12 === 1) edge = net.nearest(car, 35, false, edge).edge;
      lesson.move(car);
      advance(car, u, net.contactPlane(car, edge, cars[0]), wet, false, false);
      assert.equal(vehicleContact(car, lesson.actor, cars[1]), undefined);
      assert.equal(constrainIsland(car), undefined);
      lesson.check(car, turn, false);
      closest = Math.min(closest, distance(lesson.actor, car));
      inside = Math.min(inside, distance(car, centre));
      if (distance(car, centre) < 35)
        assert.ok(localPavement(net.way(edge)[0], car));
      peak = Math.max(peak, Math.abs(car.v * car.spin));
    }
    assert.ok(
      lesson.attempt.done &&
        lesson.attempt.signalled &&
        lesson.attempt.exterior,
    );
    assert.ok(closest > 6 && inside > 11.5 && peak < 1.7);
    assert.ok(lesson.attempt.waiting > 7 && lesson.attempt.waiting < 7.5);
    assert.ok(Math.abs(car.v) < 0.1);
  }
});

test("el ejercicio de glorieta distingue cesión, salida errónea y aviso de giro", async () => {
  const { RingLesson } = await import("../core/roundabout.ts");
  const { uv } = await import("../core/lazaro.ts");
  const a = new RingLesson();
  a.check(vehicle(0, uv(5, -14)), 0, false);
  assert.match(a.attempt.error, /antes/);
  const b = new RingLesson();
  b.attempt.entered = true;
  b.check(vehicle(0, uv(17, -9)), 0, false);
  assert.match(b.attempt.error, /Desvío/);
  for (const turn of [0, 1, 2]) {
    const c = new RingLesson();
    c.attempt.entered = true;
    c.check(vehicle(0, uv(9, -9)), turn, false);
    c.check(vehicle(0, uv(12, 1)), turn, false);
    c.check(vehicle(0, uv(3, 22)), turn, false);
    assert.match(c.attempt.error, /indicar/);
    assert.equal(c.attempt.done, false);
  }
});

test("el turismo de tráfico orienta las ruedas delanteras y recorre arcos distintos", async () => {
  const { vehicleMesh, trafficWheels, dispose } =
    await import("../apps/web/car.ts");
  for (const [index, s] of cars.entries()) {
    const model = vehicleMesh(index, true, true);
    const p = { x: 0, z: 0, yaw: Math.PI - 0.02 };
    trafficWheels(model, index, p);
    trafficWheels(model, index, { x: -1, z: 0, yaw: -Math.PI + 0.08 });
    const nodes = [0, 1, 2, 3].map(
      (i) => model.getObjectByName("tyre" + i)!.children[0],
    );
    assert.ok(nodes[1].rotation.y < nodes[0].rotation.y);
    assert.ok(nodes[0].rotation.y < 0);
    assert.equal(Math.abs(nodes[2].rotation.y), 0);
    const distances = nodes.map((k) => -k.children[0].rotation.y * s.wheel);
    assert.ok(Math.abs(distances[2] - distances[3] - s.track * 0.1) < 1e-8);
    assert.ok(distances[0] > distances[2]);
    trafficWheels(model, index, p);
    trafficWheels(model, index, { x: 100, z: 0, yaw: 0 });
    assert.equal(nodes[0].children[0].rotation.y, 0);
    dispose(model);
  }
});

test("cuatro accesos simultáneos a Lomo San Lázaro no bloquean la incorporación", async () => {
  const { centre, uv } = await import("../core/lazaro.ts");
  const { approachLane } = await import("../core/roundabout.ts");
  const { distance } = await import("../core/network.ts");
  const { hullContact, trafficModel } = await import("../core/contact.ts");
  const remote = uv(0, 200);
  for (let seed = 1; seed <= 64; seed++) {
    const traffic = new Traffic(net, 0, seed);
    traffic.agents = [209341, 26570, 26579, 42554].map((edge) => ({
      ...approachLane(net, edge, 0),
      edge,
      t: 0,
      v: 3,
      braking: false,
      next: 0,
      target: 0.85,
      done: false,
      wait: 0,
      indicator: 0,
    }));
    for (let n = 0; n < 900; n++) {
      traffic.tick(1 / 30, n / 30, remote);
      for (const [i, a] of traffic.agents.entries()) {
        if (distance(a, centre) > 24) continue;
        for (let j = 0; j < i; j++) {
          assert.equal(
            hullContact(
              a,
              cars[trafficModel(i)],
              traffic.agents[j],
              cars[trafficModel(j)],
            ),
            undefined,
            "Solapamiento con semilla " + seed,
          );
        }
      }
    }
    for (const a of traffic.agents)
      assert.ok(
        distance(a, centre) > 20 || a.v > 0.1,
        "Bloqueo con semilla " + seed,
      );
  }
});

test("Reductores sobre un par de brazos de OSM, sin extrapolar a cruces o estructuras", async () => {
  const { default: raw } = await import("../core/calming.json", {
    with: { type: "json" },
  });
  const { lift, devicePatch } = await import("../core/calming.ts");
  const { offset } = await import("../core/parking.ts");
  assert.equal(raw.length, 158);
  const counts: Record<string, number> = {};
  for (const d of net.devices.nodes.values()) {
    const source = raw.find((p) => p.id === d.id)!;
    assert.ok(source);
    counts[d.kind] = (counts[d.kind] ?? 0) + 1;
    const arms = [...net.near(d.x, d.z, 4)].filter(
      (i) =>
        net.devices.edges.get(i)?.includes(d) &&
        (net.from(i) === d.node || net.to(i) === d.node),
    );
    assert.equal(arms.length, 2);
    assert.ok(arms.includes(d.owner));
    for (const i of arms) {
      const w = net.way(i);
      assert.ok(source.ways.includes(w[0]));
      assert.ok(net.from(i) === d.node || net.to(i) === d.node);
      assert.equal(w[8], 0);
      assert.equal(net.liftAt(d, i), lift(d, 0));
      assert.equal(net.liftAt(offset(d, 0, d.halfWidth + 0.01), -i), 0);
    }
    for (let j = 0; j <= 32; j++) {
      const x = (d.half * j) / 32,
        h = lift(d, x);
      assert.equal(lift(d, -x), h);
      assert.ok(h >= 0 && h <= 0.1);
    }
    assert.equal(lift(d, d.half), 0);
    for (const v of d.stripes) {
      const point = offset(d, 0, v);
      assert.equal(
        devicePatch([d], point, d.yaw, { material: "asphalt", height: 0 })
          .material,
        "paint",
      );
    }
  }
  assert.deepEqual(counts, { hump: 26, bump: 37, table: 72, rumble_strip: 10 });
  assert.equal(net.devices.edges.get(20933)![0].id, 370353877);
  assert.equal(net.devices.edges.get(20933)![0].stripes.length, 11);
  assert.equal(net.devices.edges.get(20934)![0].stripes.length, 9);
  assert.equal(net.devices.edges.get(80015)![0].id, 761330734);
});

test("Manuel de Falla, paso en ambos sentidos y suspensión a 120 Hz en toda la flota", async () => {
  const { offset, local } = await import("../core/parking.ts");
  const d = net.devices.edges.get(20933)![0];
  const traverse = (index: number, v: number, wet: boolean, skew = 0) => {
    const car = vehicle(index, offset(d, -7 * Math.sign(v), 1.56)),
      spec = cars[index];
    car.v = v;
    car.on = false;
    car.gear = 0;
    car.yaw += skew;
    const first = [-1, -1, -1, -1];
    let load = 0,
      peak = 0,
      roll = 0,
      impact = 0,
      painted = 0;
    for (let k = 0; k < 720; k++) {
      const along = local(car, d).along;
      const plane = net.contactPlane(car, along < 0 ? 64211 : 20933, spec);
      // Isolate the device on level ground from the street's 3D grade.
      advance(car, input, { ...plane, grade: 0, bank: 0, twist: 0 }, wet);
      peak = Math.max(peak, car.bodyRise);
      roll = Math.max(roll, Math.abs(car.bodyRoll));
      load = Math.max(
        load,
        car.tyres.reduce((a, t) => a + t.load, 0) / spec.mass / 9.81,
      );
      for (const [j, w] of car.tyres.entries()) {
        assert.ok(w.load >= 0 && Number.isFinite(w.load));
        assert.ok(Math.hypot(w.force, w.lateral) <= w.grip * w.load + 1e-5);
        if (first[j] < 0 && w.roadRise > 0) first[j] = k;
        const fraction = plane.patches?.[j].paintShare ?? 0;
        if (fraction > 0) {
          // A wide tyre can straddle a stripe throughout the traversal.
          const asphalt = wet ? 0.61 : 0.97,
            stripe = wet ? 0.44 : 0.86;
          assert.ok(
            Math.abs(w.grip - (asphalt + (stripe - asphalt) * fraction)) < 1e-8,
          );
          painted = Math.max(painted, fraction);
        }
        impact = Math.max(impact, Math.abs(w.vertical));
      }
    }
    assert.ok(first.every((k) => k >= 0));
    assert.equal(first[0] < first[2], v > 0);
    assert.ok(Math.abs((first[2] - first[0]) * step * v - spec.base) < 0.24);
    assert.ok(peak > 0.095 && peak < 0.15 && load > 1.08 && load < 2.1);
    assert.ok(
      Math.abs(car.bodyRise) < 0.0008 && Math.abs(car.bodyPitch) < 0.0008,
    );
    assert.ok(
      Math.abs(car.v) < Math.abs(v) && Math.sign(car.v) === Math.sign(v),
    );
    assert.ok(painted > 0.7);
    return { roll, load, impact, peak, first };
  };
  for (let i = 0; i < cars.length; i++)
    for (const wet of [false, true])
      for (const v of [7, -7]) traverse(i, v, wet);
  const slow = traverse(0, 5, false),
    fast = traverse(0, 14, false);
  const diagonal = traverse(0, 7, true, 0.145);
  assert.notEqual(diagonal.first[0], diagonal.first[1]);
  assert.ok(diagonal.roll > 0.003);
  assert.ok(fast.impact > slow.impact * 1.6 && fast.load > slow.load);
  assert.deepEqual(fast, traverse(0, 14, false));
  console.log({ slow, fast, diagonal });
});

test("Una salida detenida sobre el tablero carece de impulso artificial y la IA modera la marcha", async () => {
  const { passageSpeed } = await import("../core/calming.ts");
  const d = net.devices.edges.get(20933)![0];
  const c = vehicle(0, d),
    s = cars[0];
  for (let i = 0; i < 240; i++)
    advance(c, { ...input, brake: 1 }, net.contactPlane(c, 20933, s));
  assert.ok(c.v === 0 && c.bodyRise === 0.1 && Math.abs(c.bodyPitch) < 1e-8);
  assert.ok(c.tyres.every((w) => w.thump === 0 && w.vertical === 0));
  const away = net.point(20021);
  const sim = new Traffic(net, 0, 1032);
  const actor = {
    ...net.point(64211, 0.03, true),
    edge: 64211,
    next: 20933,
    indicator: 0,
    braking: false,
    t: 0.03,
    v: 8.2,
    wait: 0,
    target: 1,
    done: false,
  };
  sim.agents.push(actor);
  let speed = 0,
    braked = false;
  for (let j = 0; j < 390; j++) {
    sim.tick(1 / 30, j / 30, away);
    if (actor.braking) braked = true;
    if (actor.edge === 20933) {
      speed = actor.v;
      break;
    }
  }
  assert.ok(braked && speed > 3 && speed <= 4.41);
  assert.equal(passageSpeed(net, -20933, -64211, 3), 4.4);
  assert.equal(passageSpeed(net, 20933, 20934, net.len(20933) - 2), 4.4);
});

test("Los aparcamientos simulados de Falla quedan fuera de carriles y pasos", async () => {
  const { kerbParking, raisedRoad } = await import("../apps/web/calming.ts");
  const { Batch } = await import("../apps/web/world.ts");
  const { approach } = await import("../core/venues.ts");
  const { local } = await import("../core/parking.ts");
  const { vehicleContact } = await import("../core/contact.ts");
  const carsAtSide = kerbParking(net);
  assert.equal(approach(net, "Paso elevado de Manuel de Falla")?.edge, 64211);
  assert.ok(carsAtSide.length > 24);
  for (const [j, p] of carsAtSide.entries()) {
    const n = net.nearest(p, 8);
    assert.ok(n.d - cars[p.index].width / 2 > width(net.way(n.edge)) * 0.5);
    for (const d of net.devices.edges.get(Math.abs(n.edge)) ?? [])
      assert.ok(
        Math.abs(local(p, d).along) - cars[p.index].length / 2 > d.half,
      );
    const c = vehicle(p.index, p);
    for (const q of carsAtSide.slice(j + 1))
      assert.ok(!vehicleContact(c, q, cars[q.index]));
  }
  for (const d of net.devices.nodes.values()) {
    const b = new Batch();
    raisedRoad(b, net, d, 0x47494c);
    assert.ok(b.xyz.every(Number.isFinite) && b.xyz.length > 180);
  }
});

test("Los estanques siguen ambos contornos, con una sola representación de cada edificio", async () => {
  const { Batch } = await import("../apps/web/world.ts");
  const { Ponds, gardenBuilding } = await import("../apps/web/ponds.ts");
  const { dispose } = await import("../apps/web/car.ts");
  const { hoyaAxis } = await import("../core/parking.ts");
  const { approach } = await import("../core/venues.ts");
  const { default: plan } = await import("../core/parque.json", {
    with: { type: "json" },
  });
  assert.equal(approach(net, "Estanque de Juan Pablo II")?.edge, 20015);
  const ids = new Set<number>();
  for (const key of ["45_10", "45_11"]) {
    const rows: number[][] = JSON.parse(
      new TextDecoder().decode(binary("tiles/" + key)),
    );
    for (const row of rows) {
      const id = gardenBuilding(row);
      if (id) ids.add(id);
    }
  }
  assert.deepEqual(
    ids,
    new Set([
      plan.hutA.id,
      plan.hutB.id,
      plan.cafe.id,
      plan.east.id,
      plan.west.id,
    ]),
  );
  for (const quality of [0, 2]) {
    const b = new Batch(),
      p = new Ponds(b, net, hoyaAxis(net)!.origin, quality);
    assert.ok(b.xyz.every(Number.isFinite));
    assert.ok(p.level > 162.9 && p.level < 163.6);
    assert.equal(!!p.reflection, !!quality);
    for (const [j, key] of [plan.lake, plan.pond].entries()) {
      const mesh = p.root.children[j] as typeof p.water;
      const xyz = mesh.geometry.getAttribute("position");
      assert.equal(xyz.count, key.points.length);
      assert.equal(mesh.geometry.index?.count, 3 * (xyz.count - 2));
      for (let i = 0; i < xyz.count; i++) {
        assert.equal(xyz.getY(i), xyz.getY(0));
        assert.ok(mesh.geometry.getAttribute("normal").getY(i) > 0.99);
      }
    }
    p.reflection?.target.dispose();
    dispose(p.root);
  }
});

test("Academia mide la frenada inicial, la parada y el paso completo en Manuel de Falla", async () => {
  const { BrakingLesson, brakingSite } = await import("../core/braking.ts");
  const site = brakingSite(net)!;
  for (const wet of [false, true])
    for (const mode of ["demo", "gas", "contacto", "fuerte"]) {
      const c = vehicle(0, net.point(site.edge, site.t, true)),
        u = { ...input };
      const lesson = new BrakingLesson(site, c);
      let i = site.edge;
      for (let j = 1; j <= 18 * 120; j++) {
        if (mode === "demo") lesson.drive(c, u, j * step);
        else if (mode === "fuerte") {
          if (lesson.attempt.margin < 7) u.brake = 1;
          u.gas = Number(!u.brake);
        } else u.gas = 1;
        if (j % 12 === 1) i = net.nearest(c, 35, false, i).edge;
        advance(c, u, net.contactPlane(c, i, cars[0]), wet);
        lesson.check(c, u, mode === "contacto");
      }
      const a = lesson.attempt;
      if (mode === "demo") {
        assert.ok(
          a.done && !a.error && a.duration >= 1 && a.stop! > 1 && a.stop! < 3,
        );
        assert.ok(
          a.decel < 2.5 &&
            a.crossing <= 17 &&
            a.compression > 0.03 &&
            a.compression < 0.04,
        );
        assert.equal(c.v, 0);
      } else {
        assert.ok(a.error && !a.done);
        if (mode === "contacto") assert.match(a.error, /Contacto/);
        if (mode === "gas") assert.match(a.error, /Sin parada/);
        if (mode === "fuerte") assert.ok(a.decel > 4.5);
      }
    }
});

test("El reflejo del lago excluye el subsuelo y conserva la proyección en pantalla", async () => {
  const T = await import("three");
  const { clipBasin } = await import("../apps/web/weather.ts");
  const eye = new T.PerspectiveCamera(66, 16 / 9, 0.15, 7500);
  eye.position.set(1, -6, 9);
  eye.lookAt(0, 2, -2);
  eye.updateMatrixWorld();
  const surface = new T.Vector3(0, 1, -1),
    above = surface.clone().add(new T.Vector3(0, 2, 0));
  const screen = above.clone().project(eye);
  clipBasin(eye, 1);
  const result = above.project(eye);
  assert.ok(
    Math.abs(result.x - screen.x) < 1e-8 &&
      Math.abs(result.y - screen.y) < 1e-8,
  );
  assert.ok(result.z > -1 && result.z < 1);
  assert.ok(surface.clone().project(eye).z >= -1);
  assert.ok(
    surface
      .clone()
      .add(new T.Vector3(0, -0.5, 0))
      .project(eye).z < -1,
  );
});
