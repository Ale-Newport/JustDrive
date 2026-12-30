import test from "node:test";
import assert from "node:assert/strict";
import { net } from "./network-fixture.ts";
import { Batch } from "../apps/web/world.ts";
import { at, frame } from "../core/light-frame.ts";
import { boulevards, kerbWidth } from "../core/mall.ts";
import {
  feloShelter,
  feloHydrants,
  stopDetails,
  stopLabel,
  litterBin,
} from "../apps/web/felo-stops.ts";
import type { Trunk } from "../core/contact.ts";

test("Felo · equipamiento según las siete fichas y marquesinas sin solape", () => {
  assert.equal(stopDetails.size, 7);
  assert.deepEqual(
    [...stopDetails.values()]
      .filter((s) => s.bin === "yes")
      .map((s) => s.ref)
      .sort((a, b) => a - b),
    [624, 636, 704, 101011, 101032],
  );
  assert.equal(stopDetails.get(624)?.tactile, "yes");
  assert.equal(stopDetails.get(704)?.tactile, "no");
  assert.equal(stopLabel(704), "HOYA DE LA GALLINA");
  assert.equal(stopLabel(636), "FELO MONZÓN, 37");
  let count = 0;
  for (const r of boulevards) {
    let end = -Infinity;
    for (const s of r.stops) {
      assert.ok(stopLabel(s.ref));
      if (!s.shelter) {
        assert.equal(s.ref, 725);
        continue;
      }
      const b = new Batch(),
        p = at(s.u, Math.max(s.q, kerbWidth(r, s.u, 1) + 0.69), r);
      const f = (u: number, q: number, h: number): [number, number, number] => {
        const pt = at(u, q, p);
        return [pt.x, h, pt.z];
      };
      feloShelter(b, f, s.bench, s.lit !== "no");
      assert.equal(
        b.rgb.some((x) => x > 1),
        s.ref !== 704,
      );
      let l = Infinity,
        d = -Infinity;
      for (let i = 0; i < b.xyz.length; i += 3) {
        const { u, q } = frame({ x: b.xyz[i], z: b.xyz[i + 2] }, r);
        assert.ok(q - kerbWidth(r, u, 1) > 0.46);
        l = Math.min(l, u);
        d = Math.max(d, u);
      }
      assert.ok(l > end + 0.08);
      assert.ok(d - l > 3.41 && d - l < 3.51);
      end = d;
      count++;
      if (s.bin === "yes") litterBin(b, f);
      assert.ok(b.xyz.every(Number.isFinite));
    }
  }
  assert.equal(count, 6);
});

test("Felo · dos hidrantes anclados al MDT, una sola vez al dividir en sectores", () => {
  const posts: Trunk[] = [];
  for (const sign of [-1, 1]) {
    const b = new Batch();
    feloHydrants(b, net, (_, z) => sign * (z - 12000) > 0, posts);
    const p = posts.at(-1)!;
    assert.equal(p.fixture, "hydrant");
    assert.ok(b.xyz.every(Number.isFinite));
    const y = net.height(p.x, p.z) + 0.135;
    const heights = b.xyz.filter((_, k) => k % 3 === 1);
    assert.ok(
      Math.min(...heights) < y &&
        Math.abs(Math.max(...heights) - y - 0.919) < 1e-5,
    );
    const r = boulevards[sign === -1 ? 1 : 3];
    const { u, q } = frame(p, r);
    assert.ok(q - kerbWidth(r, u, 1) > 0.5);
  }
  assert.deepEqual(
    posts.map((p) => [p.x, p.z]),
    [
      [45338.64, 11866.09],
      [45256.76, 12076.23],
    ],
  );
});
