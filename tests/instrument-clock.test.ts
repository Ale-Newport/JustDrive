import test from "node:test";
import assert from "node:assert/strict";
import { InstrumentClock } from "../apps/web/instrument-clock.ts";

test("Cuadro y mapa · frecuencia, separación y saltos del reloj de física", () => {
  for (const hz of [30, 60, 90, 120, 144])
    for (const jumps of [false, true]) {
      const clock = new InstrumentClock();
      let last = -1,
        next = 120,
        panel = -1,
        map = -1,
        pairs = 0,
        panelCount = 0,
        mapCount = 0;
      for (let i = 0; i < 10 * hz; i++) {
        if (jumps && i % 61 === 3) next += 7;
        const t = Math.floor((i * 120) / hz + next) / 120;
        const both = clock.due(t, last, false);
        if (i && both.panel && both.map) pairs++;
        if (both.panel) {
          assert.ok(panel < t);
          panel = t;
          panelCount++;
        }
        if (both.map) {
          assert.ok(map < t);
          map = t;
          mapCount++;
        }
        assert.ok(t - panel < 0.080001 && t - map < 0.080001);
        last = t;
      }
      if (!jumps && [30, 60, 120].includes(hz)) {
        assert.equal(pairs, 0);
        assert.ok(panelCount >= 100 && mapCount >= 100);
      }
    }
});

test("Cuadro y mapa · marcha atrás, cámara exterior y repetición desde un instante anterior", () => {
  const clock = new InstrumentClock();
  let last = -1;
  function check(t: number, reverse: boolean, panel: boolean, map: boolean) {
    const both = clock.due(t, last, reverse);
    assert.equal(both.panel, panel);
    assert.equal(both.map, map);
    last = t;
  }
  check(0, false, true, true);
  check(0, false, true, true);
  check(0.01, false, false, false);
  check(0.042, false, false, true);
  check(0.081, true, true, false);
  check(0.128, true, false, false);
  check(0.13, false, false, true);
  check(0.165, false, true, false);
  check(0.14, false, true, true);
  check(0.14, false, false, false);
  last = -1;
  check(0.15, false, true, true);
  check(2, false, true, true);
  check(2.041, false, false, true);
});
