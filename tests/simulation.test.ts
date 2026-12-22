import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Network, angle, width, lanes } from "../core/network.ts";
import { advance, step, vehicle, shift, cars } from "../core/vehicle.ts";
import { grade, result } from "../core/exam.ts";
import { Palmas } from "../core/palmas.ts";
import { Traffic, phase } from "../core/traffic.ts";
const binary = (key: string) =>
  new Uint8Array(gunzipSync(readFileSync("public/world/" + key + ".bin")))
    .buffer;
const net = new Network(
  JSON.parse(readFileSync("public/world/manifest.json", "utf-8")),
  JSON.parse(new TextDecoder().decode(binary("network"))),
  new Int32Array(binary("positions")),
  new Uint32Array(binary("edges")),
);
net.heights = new Uint16Array(binary("height"));
const start = 20021,
  p = net.point(start, 0.23, true);
test("origen métrico, red y relieve", () => {
  assert.equal(net.towns.length, 21);
  assert.match(net.way(start)[1], /Hoya del Enamorado/);
  assert.equal(net.towns[net.way(start)[10]], "Las Palmas de Gran Canaria");
  assert.ok(Math.abs(net.node(net.from(20014)).x - 45902) < 0.1);
  assert.ok(net.height(p.x, p.z) > 30 && net.height(p.x, p.z) < 350);
  assert.equal(net.heights?.length, 2241 ** 2);
  assert.equal(net.meta.stats.edges, net.lengths.length - 1);
  assert.ok(net.meta.stats.traffic_signals > 0);
});
test("topología, accesos, sentidos, altura y grafo insular", () => {
  let m = 0,
    one = 0,
    bridge = 0,
    tunnel = 0,
    circle = 0;
  for (let i = 1; i < net.lengths.length; i++) {
    const r = net.way(i);
    assert.ok(net.len(i) > 0 && net.len(i) < 3000);
    assert.ok(width(r) > 2 && lanes(r) >= 1 && r[7] >= 0);
    assert.ok(r[13] !== "private" && r[13] !== "no");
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

const layer = (file: string) =>
  new Uint8Array(gunzipSync(readFileSync("public/palmas/" + file + ".bin")));
const beforePalmas = net.height(29514, 30512);
net.palmas = new Palmas(layer("mdt"), layer("detail"), layer("city"));
net.profileStructures();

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
  assert.equal(net.decks.size, 1553);
  assert.equal(net.way(start)[0], 32196776);
  for (const [i, [a, b]] of net.decks) {
    assert.ok(Number.isFinite(a + b));
    assert.equal(net.roadHeight(net.point(-i, 0), -i), b);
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
  assert.ok(Math.abs(net.project(bay.center, start).d - 4.225) < 0.001);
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
    demonstrateParking,
    practiceParking,
  } = await import("../core/parking.ts");
  const { vehicleContact } = await import("../core/contact.ts");
  const bay = hoyaBay(net)!;
  const c = vehicle(0, net.point(bay.edge, bay.t, true));
  const result = parkingAttempt(c, bay),
    u = { ...input };
  for (let i = 1; i <= 16 / step; i++) {
    demonstrateParking(c, u, i * step);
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
  const { buildPark, crossingPaint } = await import("../apps/web/parque.ts");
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
  const mark = new Batch();
  for (let d = 0; d < axis.len; d += 3)
    crossingPaint(
      mark,
      (u, v, h = 0) => [u, h, v],
      d,
      Math.min(axis.len, d + 3),
    );
  let area = 0;
  for (let i = 0; i < mark.xyz.length; i += 18) {
    const a = mark.xyz.slice(i, i + 9);
    area += Math.abs((a[6] - a[0]) * (a[8] - a[2]));
  }
  assert.ok(area > 21 && area < 24);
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
  for (const direction of [1, -1]) {
    const c = vehicle(0, offset(bay.origin, 146, 4.59));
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
  assert.ok(intrudes(net, 48352.4, 9575));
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
