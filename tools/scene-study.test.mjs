import test from "node:test";
import assert from "node:assert/strict";
import { instrumentPasses } from "./scene-study.mjs";

test("El diagnóstico registra el coche que entra en detalle y retira la sonda al terminar", () => {
  const mesh = {};
  const view = {
    renderer: {
      getContext: () => ({}),
      info: { programs: [] },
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
    instrumentPasses(false);
    view.render({ dist: 64 });
    view.render({ dist: 82.1451 });
    const result = window.finishPasses();
    assert.equal(result.traffic.length, 1);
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
    assert.equal(sample.cell, "283_74");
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
