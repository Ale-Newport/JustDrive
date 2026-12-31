import test from "node:test";
import assert from "node:assert/strict";
import { instrumentPasses } from "./scene-study.mjs";

test("Las consultas de GPU conservan el segundo de emisión aunque terminen en otro sector", (t) => {
  let now = 100;
  t.mock.method(performance, "now", () => now);
  const gl = {
    getExtension: () => ({ TIME_ELAPSED_EXT: 1 }),
    getParameter: () => false,
    createQuery: () => ({ issued: now }),
    beginQuery() {},
    endQuery() {},
    deleteQuery() {},
    QUERY_RESULT_AVAILABLE: 2,
    QUERY_RESULT: 3,
    getQueryParameter: ({ issued }, field) =>
      field === 2 ? now > 2000 : issued * 1e4,
  };
  const view = {
    renderer: {
      getContext: () => gl,
      getRenderTarget: () => null,
      info: { programs: [] },
      render() {},
    },
    world: { net: { gc23: { byEdge: new Map() } } },
    traffic: { create() {} },
    cam: {},
    render() {
      this.renderer.render({}, this.cam);
    },
  };
  const prior = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { studyView: view, routeStart: () => 100 },
  });
  try {
    instrumentPasses({ gpu: true });
    for (const second of [0, 1]) {
      now = 100 + 1000 * second;
      view.lastCell = "290_" + (71 - second);
      for (let i = 0; i < 4; i++) view.render({ dist: 0 });
    }
    now = 2500;
    const { gpu, peakWindows } = window.finishPasses([
      { startMs: 480, ms: 40 },
      { startMs: 995, ms: 19 },
      { startMs: 3300, ms: 18 },
    ]);
    // The pair of draws starting at t=0 spans the first peak even
    // though its starts are well outside the adjacent time margin.
    assert.deepEqual(
      peakWindows.map((p) => p.draws.map((d) => d.frame)),
      [[3], [3, 4, 5, 6], []],
    );
    assert.equal(peakWindows[0].draws[0].startMs, 0);
    assert.equal(peakWindows[0].draws[0].outsideRenderMs, 1000);
    assert.equal(gpu.passes.main.samples, 2);
    assert.equal(gpu.bySecond[0].slowestDraw.cell, "290_71");
    assert.equal(gpu.bySecond[0].slowestDraw.spanMs, 1000);
    assert.equal(gpu.bySecond[1].slowestDraw.cell, "290_70");
    assert.deepEqual(
      gpu.bySecond.map((r) => [r.second, r.passes.main.peak]),
      [
        [0, 1],
        [1, 11],
      ],
    );
  } finally {
    if (prior) Object.defineProperty(globalThis, "window", prior);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("El diagnóstico registra el coche que entra en detalle y retira la sonda al terminar", () => {
  const mesh = {};
  const shaders = [
    { program: {}, cacheKey: "trim-vehicle-light" },
    { program: {}, cacheKey: "other" },
  ];
  const proto = {
    getProgramInfoLog(program) {
      assert.equal(this, gl);
      return program === shaders[0].program ? "" : null;
    },
  };
  const gl = Object.create(proto);
  const view = {
    renderer: {
      getContext: () => gl,
      info: { programs: [shaders[0]] },
      render() {},
    },
    world: { net: { gc23: { byEdge: new Map() } } },
    edge: 56630,
    lastCell: "283_74",
    traffic: {
      create(slot) {
        assert.equal(this, view.traffic);
        assert.equal(slot, 22);
        return mesh;
      },
    },
    render(car) {
      if (car.dist > 80) assert.equal(this.traffic.create(22), mesh);
    },
  };
  const create = view.traffic.create;
  const render = view.render,
    draw = view.renderer.render;
  const prior = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { studyView: view },
  });
  try {
    window.document = { timeline: { currentTime: 1250 } };
    instrumentPasses({ clock: true });
    view.render({ dist: 64, v: 0 }, [], 2);
    assert.equal(gl.getProgramInfoLog(shaders[0].program), "");
    view.renderer.info.programs.push(shaders[1]);
    assert.equal(gl.getProgramInfoLog(shaders[1].program), null);
    view.lastCell = "283_75";
    window.document.timeline.currentTime = 1258.3;
    view.render({ dist: 82.1451, v: -0.3 }, [], 2 + 1 / 120);
    const result = window.finishPasses([{ startMs: 0, ms: 18 }]);
    assert.equal(result.gpu, "off");
    assert.deepEqual(result.timing, [
      [1250, 240, 0, 0],
      [1258.3, 241, 1, 0],
    ]);
    assert.deepEqual(result.peakWindows[0].draws, result.slowestDraws);
    assert.equal(Object.hasOwn(gl, "getProgramInfoLog"), false);
    assert.deepEqual(
      result.firstReads.map((r) => [r.frame, r.linkedAtStart, r.vehicle]),
      [
        [1, true, true],
        [1, false, false],
      ],
    );
    assert.ok(result.firstReads.every((r) => r.durationMs >= 0));
    assert.equal(result.traffic.length, 1);
    assert.deepEqual(
      result.byCell.map((r) => [r.cell, r.frames, r.cpu.total.samples]),
      [
        ["283_74", 1, 1],
        ["283_75", 1, 1],
      ],
    );
    assert.equal(result.slowestDraws.length, 1);
    assert.equal(result.firstSeconds.length, 10);
    const drawPair = result.slowestDraws[0];
    assert.equal(drawPair.frame, 0);
    assert.equal(drawPair.cell, "283_74");
    assert.equal(drawPair.distanceM, 64);
    assert.ok(drawPair.inRenderMs >= 0 && drawPair.outsideRenderMs >= 0);
    assert.ok(
      Math.abs(
        drawPair.spanMs - drawPair.inRenderMs - drawPair.outsideRenderMs,
      ) < 0.011,
    );
    assert.deepEqual(drawPair.passesMs, {});
    const [sample] = result.traffic;
    assert.equal(sample.slot, 22);
    assert.equal(sample.cell, "283_75");
    assert.equal(sample.frame, 1);
    assert.equal(sample.distanceM, 82.15);
    assert.ok(sample.startMs >= 0 && sample.durationMs >= 0);
    assert.equal(view.traffic.create, create);
    assert.equal(view.render, render);
    assert.equal(view.renderer.render, draw);
  } finally {
    if (prior) Object.defineProperty(globalThis, "window", prior);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
