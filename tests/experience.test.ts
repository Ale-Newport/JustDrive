import assert from "node:assert/strict";
import { test } from "node:test";
import { points, result, rules, type Grade } from "../core/exam.ts";
import { blindSpot, screenPane } from "../core/mirrors.ts";
import { cruise, manner } from "../core/manners.ts";
import { zoneRoute, zones } from "../core/zones.ts";
import { Examiner, examRoute } from "../core/examiner.ts";
import { distance } from "../core/network.ts";
import { rulebook, topics } from "../core/rulebook.ts";
import { net } from "./network-fixture.ts";
import type { Report } from "../apps/web/state.ts";
Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem: () => {} },
});
const { mastery, suggestion, weakness, examSheet } =
  await import("../apps/web/home.ts");
const { level, setFlow, presets } = await import("../apps/web/flow.ts");
const { settings } = await import("../apps/web/state.ts");
const { outfit } = await import("../apps/web/pedestrian.ts");

test("la cuenta de diez puntos da siempre el mismo veredicto que los umbrales de la DGT", () => {
  for (let L = 0; L < 12; L++)
    for (let D = 0; D < 4; D++)
      for (let E = 0; E < 3; E++) {
        const events = [
          ...Array(L).fill("L"),
          ...Array(D).fill("D"),
          ...Array(E).fill("E"),
          "–",
        ].map((grade) => ({ grade: grade as Grade }));
        assert.equal(
          points(events) >= rules.points.fail,
          result(events).fail,
          [L, D, E].join(),
        );
      }
});

const drive = (zone: string, grades: Grade[], distance = 1500) =>
  ({
    lesson: { zone, met: [] },
    distance,
    events: grades.map((grade) => ({ kind: "signal", grade, time: 61 })),
  }) as unknown as Report;
test("la propuesta sigue al nivel y a lo ya conducido", () => {
  assert.equal(mastery([], "isleta"), 0);
  assert.equal(mastery([drive("isleta", [], 100)], "isleta"), 0);
  assert.equal(mastery([drive("isleta", ["E"])], "isleta"), 1);
  assert.equal(mastery([drive("isleta", ["D"])], "isleta"), 2);
  assert.equal(
    mastery([drive("isleta", ["E"]), drive("isleta", ["L"])], "isleta"),
    3,
  );
  const first = suggestion(0, []);
  assert.equal(
    first.title,
    zones.find((z) => z.level === "Primeros pasos")!.name,
  );
  assert.notEqual(suggestion(2, []).title, first.title);
  const known = zones.slice(0, 4).map((z) => drive(z.id, []));
  assert.equal(suggestion(1, known).go, "exam");
  assert.deepEqual(weakness([drive("isleta", ["L", "L", "–"])]), {
    kind: "signal",
    n: 2,
  });
  assert.equal(weakness([drive("isleta", ["L"])]), undefined);
});
test("la hoja del examen distingue apto, no apto y prueba sin terminar", () => {
  const sheet = (grades: Grade[], over: boolean) =>
    examSheet({
      ...drive("", grades),
      exam: { over, missed: 0, check: "" },
    });
  assert.match(sheet(["L", "L"], true), />APTO<.*8 de 10 puntos/s);
  assert.match(sheet(["E"], true), />NO APTO<.*0 de 10 puntos/s);
  assert.match(sheet([], false), />SIN TERMINAR</);
});
test("el aviso del ángulo muerto solo ve a quien circula al lado", () => {
  const car = { x: 0, z: 0, yaw: 0 };
  const other = (x: number, z: number, v = 12, yaw = 0) => [{ x, z, v, yaw }];
  assert.ok(blindSpot(car, other(-3, 3), 1));
  assert.ok(!blindSpot(car, other(-3, 3), -1));
  assert.ok(blindSpot(car, other(-3, -3), -1));
  assert.ok(!blindSpot(car, other(6, 3), 1));
  assert.ok(!blindSpot(car, other(-20, 3), 1));
  assert.ok(!blindSpot(car, other(-3, 3, 0), 1), "aparcado");
  assert.ok(!blindSpot(car, other(-3, -3, 12, Math.PI), -1), "de frente");
});
test("el retrovisor en pantalla no queda debajo del examinador", () => {
  // Upright phone of 390 × 844, with the panel as short and as long as it gets.
  const ratio = 390 / 844,
    panel = (px: number) => ({
      left: 8 / 844,
      right: 358 / 844,
      bottom: px / 844,
    });
  for (const px of [240, 330, 409])
    for (const side of [-1, 1] as const) {
      const p = screenPane(side, ratio, panel(px));
      assert.ok(p.y - p.h / 2 > px / 844, `${px} ${side}`);
      // Nor over the buttons, nor out of the screen.
      assert.ok(p.y + p.h / 2 <= 0.77, `${px} ${side}`);
      assert.ok(p.w <= ratio / 2 && p.x + p.w / 2 < ratio && p.x > p.w / 2);
    }
  // With both on, a low phone keeps them apart.
  const low = 390 / 664,
    [l, r] = ([-1, 1] as const).map((side) =>
      screenPane(side, low, undefined, true),
    );
  assert.ok(l.x + (1.035 * l.w) / 2 < r.x - (1.035 * r.w) / 2);
  // On a wide screen the right one stays, and only the left one gives way.
  const wide = { left: 0.02, right: 0.42, bottom: 0.47 },
    still = screenPane(1, 1440 / 860);
  assert.equal(still.h, 0.205);
  assert.deepEqual(screenPane(1, 1440 / 860, wide), still);
  const left = screenPane(-1, 1440 / 860, wide);
  assert.ok(left.y - left.h / 2 > wide.bottom);
});
test("cada conductor tiene su carácter y lo conserva", () => {
  const all = Array.from({ length: 400 }, (_, i) => manner(i));
  assert.deepEqual(manner(7), all[7]);
  for (const key of ["headway", "reaction", "power"] as const) {
    const v = all.map((m) => m[key]);
    assert.ok(Math.max(...v) > Math.min(...v) * 1.2, key);
    assert.ok(Math.min(...v) > 0, key);
  }
  // Nobody drives a street faster than its limit by much.
  for (let i = 1; i < net.edges.length / 3; i += 97) {
    const limit = net.way(i)[7] || 90;
    assert.ok(cruise(net, i) * 3.6 < limit * 1.15 + 1, String(i));
  }
});
test("los mandos del tráfico conservan el paso más próximo para lo demás", () => {
  const s = structuredClone(settings);
  for (const [i, percent] of presets.entries()) {
    assert.equal(level(percent), i);
    setFlow(s, "vehicles", percent);
    assert.equal(s.vehicles, percent);
  }
  setFlow(s, "walkers", 45);
  assert.equal(s.walkers, 45);
});
test("cada norma explicada cita su artículo y cada zona sus casos", () => {
  for (const r of Object.values(rulebook)) {
    assert.match(r.norm, /RGC|DGT|LTSV/);
    assert.ok(r.steps.length > 1 && r.why.length > 40, r.title);
  }
  for (const t of topics) assert.ok(t.text && t.norm, t.title);
  for (const z of zones) assert.ok(z.cases.length > 2, z.id);
});
test("los finales sueltos quedan unidos y las dos calzadas de una avenida caben entre sus ejes", () => {
  const used = new Set<number>();
  for (let i = 1; i <= net.edges.length / 3; i++) {
    used.add(net.from(i));
    used.add(net.to(i));
  }
  for (const [a, b] of [
    [33207, 33208],
    [176900, 77586],
    [196250, 84374],
  ]) {
    assert.ok(!used.has(a), String(a));
    assert.ok(used.has(b), String(b));
  }
  assert.ok(net.wide.size > 100);
  for (const [row, width] of net.wide)
    // Zero is a street whose width nobody has written on the map.
    assert.ok(!width || net.data.roads[row][6] < width, String(row));
});
test("la clase de una autopista llega pronto a la autopista", () => {
  for (const id of ["gc1", "gc2", "circunvalacion"]) {
    const { route } = zoneRoute(
      net,
      zones.find((z) => z.id === id)!,
    )!;
    let before = 0,
      on = 0;
    for (const i of route) {
      const swift = net.way(i)[3] <= 1;
      if (swift) on += net.len(i);
      else if (!on) before += net.len(i);
    }
    assert.ok(before < 1200, id + " " + before);
    assert.ok(on > 4000, id + " " + on);
  }
});
test("el destino de la conducción autónoma no está a la vuelta de la esquina", () => {
  let far = 0,
    n = 0;
  for (const z of zones) {
    const { edge } = net.nearest({ x: z.start[0], z: z.start[1] }, 300, true);
    const route = examRoute(net, edge, 3, 9000, 1),
      { goal } = new Examiner(net, 900, 3, route);
    if (!goal) continue;
    n++;
    const d = distance(net.node(net.from(route[0])), goal);
    assert.ok(goal.name && d > 300, z.id + " " + d);
    if (d >= 700) far++;
  }
  assert.ok(n >= 14 && far >= n - 3, far + " de " + n);
});
test("ningún niño lleva canas y el resto conserva su ropa", () => {
  const grey = [0x9c968a, 0x706860, 0x9b948b, 0xc4bdb2];
  let old = 0;
  for (let style = 0; style < 600; style++) {
    const adult = outfit(style),
      child = outfit(style, true);
    assert.ok(!grey.includes(child[1]), String(style));
    if (grey.includes(adult[1])) old++;
    assert.deepEqual(
      [child[0], ...child.slice(2)],
      [adult[0], ...adult.slice(2)],
    );
  }
  assert.ok(old > 60 && old < 240, String(old));
});
