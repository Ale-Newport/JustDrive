import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { Bumps, buried, type Bump } from "../core/bumps.ts";
import data from "../core/bumps.json";

const rows = data as unknown as Bump[];

test("el terreno baja donde asomaba por la calzada y vuelve a su sitio", () => {
  const bumps = new Bumps([[1000, 2000, 80]]);
  assert.equal(bumps.at(1000, 2000), 0.8);
  assert.equal(bumps.at(1002, 2000), 0.8);
  assert.ok(bumps.at(1004, 2000) > 0 && bumps.at(1004, 2000) < 0.8);
  assert.equal(bumps.at(1006, 2000), 0);
  // The place of another square is found from the next one.
  assert.equal(new Bumps([[1000.1, 2000, 50]]).at(999, 2000), 0.5);
});

test("cada resto de tierra guardado está bajo una calle", () => {
  assert.ok(rows.length > 1000 && rows.length < 6000, String(rows.length));
  for (const [x, z, cm] of rows) {
    // The deepest is hidden earth beside a cutting of nine metres.
    assert.ok(cm > 0 && cm < 900, String(cm));
    const i = [...net.near(x, z, 14)].find(
      (j) => !net.way(j)[8] && net.project({ x, z }, j).d < 12,
    );
    assert.ok(i, x + "," + z);
    assert.ok(buried(net, x, z) >= 0.48 + cm / 100 - 1e-6);
  }
});
