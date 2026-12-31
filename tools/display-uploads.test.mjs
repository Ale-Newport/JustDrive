import assert from "node:assert/strict";
import test from "node:test";
import { displaySummary, plateSummary } from "./display-uploads.mjs";

test("Consola · separa llamadas repetidas de lienzos distintos y excluye los dos intervalos incompletos", () => {
  const times = [50, 58, 66, 100, 108];
  const records = [
    [0, 384, 49, 10],
    [1, 384, 51, 0.1],
    [1, 384, 54, 0.2],
    [2, 600, 59, 0.05],
    [3, 384, 67, 0.3],
    [3, 600, 72, 0.5],
    [5, 600, 110, 15],
  ];
  const r = displaySummary(times, records);
  assert.equal(r.maxPixels, 1024 * 984);
  assert.equal(r.panel, 3);
  assert.equal(r.navigation, 2);
  assert.equal(r.both, 1);
  assert.deepEqual(r.uploadMs, { median: 0.3, p95: 0.3, p99: 0.3, peak: 0.8 });
  assert.deepEqual(r.intervals.both, { frames: 1, overBudget: 1, peakMs: 34 });
  for (const k of ["none", "panel", "navigation"])
    assert.deepEqual(r.intervals[k], { frames: 1, overBudget: 0, peakMs: 8 });
  assert.throws(() => displaySummary(times, records.slice(0, 3)));
});

test("Consola · las otras texturas se envían sin contarse y se restauran las dos funciones WebGL", async () => {
  const { runInNewContext } = await import("node:vm");
  const { beginDisplayTrace } = await import("./display-uploads.mjs");
  let sent = 0,
    clock = 0;
  class WebGL2RenderingContext {
    texImage2D() {
      return ++sent;
    }
    texSubImage2D() {
      return ++sent;
    }
  }
  class HTMLCanvasElement {
    constructor(width, height) {
      this.width = width;
      this.height = height;
    }
  }
  const window = { routeFrame: () => 1 };
  const gl = new WebGL2RenderingContext();
  const original = [gl.texImage2D, gl.texSubImage2D];
  runInNewContext("(" + beginDisplayTrace.toString() + ")()", {
    window,
    HTMLCanvasElement,
    WebGL2RenderingContext,
    performance: { now: () => ++clock },
  });
  assert.equal(gl.texImage2D(0, new HTMLCanvasElement(1024, 384)), 1);
  assert.equal(gl.texSubImage2D(1, new HTMLCanvasElement(1024, 600)), 2);
  gl.texSubImage2D(2, new HTMLCanvasElement(512, 192));
  gl.texImage2D(3, new Uint8Array(8));
  assert.equal(sent, 4);
  assert.deepEqual(structuredClone(window.endDisplayTrace()), [
    [1, 384, 1, 1],
    [1, 600, 3, 1],
  ]);
  assert.deepEqual([gl.texImage2D, gl.texSubImage2D], original);
  runInNewContext("(" + beginDisplayTrace.toString() + ")(true)", {
    window,
    HTMLCanvasElement,
    WebGL2RenderingContext,
    performance: { now: () => ++clock },
  });
  gl.texImage2D(0, new HTMLCanvasElement(1024, 384));
  gl.texSubImage2D(0, new HTMLCanvasElement(448, 112));
  gl.texImage2D(0, new HTMLCanvasElement(448, 113));
  assert.deepEqual(structuredClone(window.endDisplayTrace()), [[1, 112, 5, 1]]);
  assert.deepEqual([gl.texImage2D, gl.texSubImage2D], original);
});

test("Las matrículas conservan el instante de envío y hasta tres intervalos completos", () => {
  const events = [
    [0, 112, 97, 1],
    [1, 112, 101, 0.11],
    [4, 112, 141, 0.02],
    [5, 112, 154, 10],
  ];
  const times = [100, 109, 117, 138, 150];
  assert.deepEqual(plateSummary(times, events), [
    { frame: 1, atMs: 1, submitMs: 0.11, intervals: [9, 8, 21] },
    { frame: 4, atMs: 41, submitMs: 0.02, intervals: [12] },
  ]);
  assert.deepEqual(plateSummary(times, []), []);
  assert.throws(() => plateSummary(times, [[1, 384, 101, 0.04]]));
});
