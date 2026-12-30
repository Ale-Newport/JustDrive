import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net } from "./network-fixture.ts";
import plan from "../apps/web/mall.json";
import survey from "../core/hoya-service.json";
import { frame, at } from "../core/light-frame.ts";
import { GallerySigns } from "../apps/web/gallery-signs.ts";
import { shell, shopDoors } from "../apps/web/mall.ts";
import {
  serviceApron,
  serviceEdge,
  serviceSite,
  serviceLength,
} from "../apps/web/hoya-service.ts";
import { Batch } from "../apps/web/world.ts";

test("Hoya · la acera lateral se ajusta a las dos ortofotos y el asfalto empalma con la entrada", () => {
  const end = net.point(56752, 1);
  assert.equal(net.way(56752)[0], 158895500);
  assert.ok(Math.abs(net.len(56752) - serviceLength) < 0.001);
  assert.ok(Math.hypot(end.x - serviceSite.x, end.z - serviceSite.z) < 0.001);
  const next = net.point(221937, 0);
  assert.equal(end.x, next.x);
  assert.equal(end.z, next.z);
  assert.equal(survey.edges.length, 10);
  assert.equal(survey.bands.length, 2);
  for (const [u, a, b] of survey.edges)
    for (const observed of [a, b])
      assert.ok(Math.abs(serviceEdge(u) - observed) < 0.11);
  const ray = new T.Raycaster();
  let original: number[] | undefined;
  for (const quality of [true, false]) {
    const b = new Batch(),
      props = new Batch();
    serviceApron(b, props, net, 0x47494c, quality);
    assert.ok(b.xyz.every(Number.isFinite) && props.xyz.every(Number.isFinite));
    if (original) assert.deepEqual(b.xyz, original);
    original = b.xyz;
    const mesh = b.mesh();
    function top(u: number, q: number) {
      const p = at(u, q, serviceSite);
      ray.set(new T.Vector3(p.x, 220, p.z), new T.Vector3(0, -1, 0));
      const hit = ray.intersectObject(mesh)[0];
      assert.ok(hit, JSON.stringify({ u, q }));
      return hit.point.y - net.height(p.x, p.z);
    }
    for (let i = 0; i < 184; i++) {
      const u = i * 0.25 + 0.07;
      for (const q of [-1.15, 0.42, 1.56])
        assert.ok(Math.abs(top(u, q)) < 0.037);
      if (u > 2) {
        const height = top(u, serviceEdge(u) + 0.34);
        assert.ok(height > 0.093 && height < 0.191, String(height));
      }
    }
    for (let i = 0; i < 60; i++) {
      const q = 2.3 + i * 0.1;
      const h = top(-0.25, q);
      assert.ok(h > 0.015 && h < 0.215, JSON.stringify({ q, h }));
    }
    for (let i = 0; i < props.xyz.length; i += 3) {
      const p = frame({ x: props.xyz[i], z: props.xyz[i + 2] }, serviceSite);
      assert.ok(p.q > 1.86);
    }
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test("Siete Palmas · las vitrinas se orientan al paseo y ningún anuncio bloquea los 13 accesos", () => {
  for (const [index, plot] of plan.plots.entries()) {
    const south = index === 1;
    const ground = south
      ? net.height(45195.9, 12144.8)
      : net.height(45255.1, 11999);
    const low = ground - (south ? 6 : 3.1),
      high = ground + (south ? plot.height - 11.7 : 4.86);
    const gallery = new GallerySigns(south);
    const props = new Batch();
    let headers = 0,
      prints = 0;
    const textures = new Set<number>();
    for (const wall of shell(new Batch(), plot.outline, low, high, 0, 0)) {
      if (
        south
          ? wall.w < 1.6 || wall.nx <= 0.62
          : wall.w <= 2.7 || wall.nx <= 0.25
      )
        continue;
      const doors = shopDoors(wall, net, low, high, south);
      const old = gallery.geometry();
      const count = old.getAttribute("position").count;
      old.dispose();
      gallery.add(props, wall, doors);
      const g = gallery.geometry(),
        p = g.getAttribute("position"),
        uv = g.getAttribute("uv"),
        normal = g.getAttribute("normal");
      const [x, , z] = wall.f(0, 0);
      for (let j = count; j < p.count; j += 6) {
        const header = uv.getY(j) < 0.4;
        const u = (p.getX(j) - x) * wall.dx + (p.getZ(j) - z) * wall.dz;
        const U = (p.getX(j + 2) - x) * wall.dx + (p.getZ(j + 2) - z) * wall.dz;
        assert.ok(normal.getX(j) * wall.nx + normal.getZ(j) * wall.nz > 0.999);
        assert.ok(Math.min(u, U) > 0 && Math.max(u, U) < wall.w);
        if (header) {
          headers++;
          assert.ok(
            doors.some(
              (d) =>
                Math.abs((u + U) / 2 - d.u - 0.246) < 0.005 &&
                p.getY(j) > d.floor + 2.46,
            ),
          );
        } else {
          prints++;
          textures.add(Math.floor(uv.getX(j) * 4));
          for (const d of doors) assert.ok(Math.abs((u + U) / 2 - d.u) > 1.71);
        }
      }
      g.dispose();
    }
    assert.equal(headers, south ? 5 : 8);
    assert.equal(prints, headers);
    assert.equal(textures.size, 4);
  }
});
