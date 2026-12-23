import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { net } from "./network-fixture.ts";
import {
  upperArea,
  upperFrame,
  upperHeight,
  upperIndex,
  upperLength,
  upperLip,
  upperOrigin,
  upperPaint,
  upperPoint,
  upperRoad,
  upperStrokes,
  upperLines,
  upperCrossings,
  upperZebra,
  pavingLevel,
  upperEdges,
} from "../core/alferez-sur.ts";
import { upperParking, buildUpperRoad } from "../apps/web/alferez-sur.ts";
import { bodyCenter, hullDistance } from "../core/contact.ts";
import { homeSite } from "../core/home.ts";
import { frame } from "../core/light-frame.ts";
import { distance, angle } from "../core/network.ts";
import {
  offset,
  alferezCurb,
  wheelExtent,
  wheelLever,
} from "../core/parking.ts";
import { walker } from "../core/traffic.ts";
import { cars, vehicle, advance, step } from "../core/vehicle.ts";
import { venues, approach } from "../core/venues.ts";
import block from "../core/hoya-alta.json";
import { Batch } from "../apps/web/world.ts";
import { skylineGeometry } from "../apps/web/skyline.ts";
import {
  upperBlock,
  upperParts,
  upperResidence,
} from "../apps/web/hoya-alta.ts";
import {
  buildUpperPlot,
  upperLimits,
  lotSection,
} from "../apps/web/hoya-plot.ts";

const eq = (a: number, b: number, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
const edges = [56429, 56430, 56431, 56432, 56433];
test("Alférez Provisional · las cinco aristas comparten dos carriles continuos y conservan los anclajes", () => {
  assert.equal(upperRoad.axis.length, 53);
  assert.equal(upperRoad.paired.length, 47);
  eq(upperLength, 272.343, 0.001);
  let length = 0;
  for (const [j, i] of edges.entries()) {
    const { a, b } = net.segment(i);
    assert.equal(upperIndex(net.way(i)[0], a.z), j);
    assert.deepEqual([a.x, a.z], upperRoad.knots[j]);
    assert.deepEqual([b.x, b.z], upperRoad.knots[j + 1]);
    if (j > 0)
      for (const d of [1, -1]) {
        const left = net.point(d * (i - 1), d > 0 ? 1 : 0, true),
          right = net.point(d * i, d > 0 ? 0 : 1, true);
        eq(distance(left, right), 0);
        eq(angle(left.yaw - right.yaw), 0);
      }
    length += net.len(i);
  }
  eq(length, upperLength, 1e-4);
  for (const i of [56428, 56434])
    assert.equal(upperIndex(net.way(i)[0], net.segment(i).a.z), -1);
  eq(distance(upperPoint(0), net.segment(56429).a), 0);
  eq(distance(upperPoint(upperLength), net.segment(56433).b), 0);
  for (let u = 0; u < upperLength; u += 0.1) {
    assert.ok(Math.abs(upperPoint(u).yaw - upperPoint(u + 0.1).yaw) < 0.0022);
    for (const q of [-5.25, -1.575, 0, 1.65, 5.4]) {
      const f = upperFrame(upperPoint(u, q));
      eq(f.u, u, 0.0005);
      eq(f.q, q, 0.00001);
    }
  }
  const site = approach(
    net,
    venues.find((v) => v.name.includes("Ladera de Los Tarahales"))!.name,
  )!;
  assert.equal(site.edge, 56430);
  eq(upperFrame(net.point(site.edge, site.t, true)).q, 1.65);
});

test("Alférez · 415 trazos con agarre por huella y dos pasos distintos", () => {
  assert.deepEqual(
    upperRoad.zebra.map((a) => a.length),
    [8, 10, 11],
  );
  assert.deepEqual(
    upperRoad.marks.map((a) => a.length),
    [42, 24],
  );
  assert.equal(upperRoad.bands.length, 11);
  assert.equal(upperStrokes.length, 415);
  assert.equal(upperLines.length, 396);
  assert.deepEqual(
    upperCrossings.map((m) => m.stripes.length),
    [8, 11],
  );
  assert.equal(upperRoad.southPaint.length, 11);
  const mid = upperPoint(upperZebra);
  for (const [q, width] of upperRoad.southPaint) {
    assert.ok(width > 0.4 && width <= 0.53);
    assert.ok(Math.abs(q) + width / 2 < upperLip(upperZebra, q));
    const at = (d: number) => upperPoint(upperZebra, q + d);
    eq(upperArea(at(0), mid.yaw, 0.21), 1);
    eq(upperArea(at(width / 2), mid.yaw, 0.21), 0.5);
    eq(upperArea(at(0.5), mid.yaw, 0.21), 0);
    for (const dir of [-1, 1]) {
      const root = at(0);
      const end = {
        x: root.x + dir * 2 * Math.cos(mid.yaw),
        z: root.z + dir * 2 * Math.sin(mid.yaw),
      };
      eq(upperArea(end, mid.yaw, 0.21), 0.5);
    }
  }
  for (const { a, b } of upperStrokes) {
    const p = {
      x: upperOrigin.x + (a[0] + b[0]) / 2,
      z: upperOrigin.z + (a[1] + b[1]) / 2,
    };
    assert.ok(upperPaint(p));
    const share = upperArea(p, Math.atan2(b[1] - a[1], b[0] - a[0]), 0.21);
    assert.ok(share > 0.41 && share <= 1);
  }
  for (const i of [0, 10])
    for (const d of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const s = cars[i],
          anchor = upperPoint(133, 0.045);
        const p = { ...anchor, yaw: anchor.yaw + (d < 0 ? Math.PI : 0) };
        const c = vehicle(
          i,
          offset(
            p,
            (s.staticFront - (j < 2 ? 1 : 0)) * s.base,
            ((j % 2 ? -1 : 1) * s.track) / 2,
          ),
        );
        const nominal =
          (s.mass * 9.81 * (j < 2 ? s.staticFront : 1 - s.staticFront)) / 2;
        for (const steer of [-0.38, 0.21])
          for (const k of [0.76, 1.29]) {
            c.tyres[j].steer = steer;
            c.tyres[j].load = nominal * k * k;
            const patch = net.contactPlane(c, 56430 * d, s).patches![j];
            const share = upperArea(anchor, p.yaw + steer, s.tread, k);
            assert.ok(share > 0 && share < 1);
            eq(patch.paintShare!, share);
            eq(patch.height, 0.001 * share);
          }
      }
});

test("El nodo sur conserva un solo peatón en ambos sentidos durante todo su ciclo", () => {
  const id = net.to(56432);
  assert.equal(net.controls.get(id)?.[1], upperRoad.node);
  assert.equal(id, net.to(-56433));
  let count = 0;
  for (let j = 0; j < 410; j++) {
    const p = walker(net, 56432, j / 10);
    assert.deepEqual(walker(net, -56433, j / 10), p);
    if (p) {
      const f = upperFrame(p);
      eq(f.u, upperZebra, 0.001);
      eq(f.q, ((j / 10 + (id % 27)) % 41) * 1.35 - 6.4, 0.001);
      count++;
    }
  }
  assert.equal(count, 95);
});

test("El contacto lateral distingue las dos rampas, la cota del labio y la orientación de la rueda", () => {
  assert.ok(upperEdges.some((e) => e.height > 0.072 && e.height < 0.12));
  for (const s of cars)
    for (const h of [0.082, 0.144, 0.16])
      for (const a of [-0.42, 0.39]) {
        eq(wheelExtent(s, Math.PI / 2, h), Math.sqrt(h * (2 * s.wheel - h)));
        eq(
          wheelLever(s, a, 1e-7, h),
          -(wheelExtent(s, a + 1e-6, h) - wheelExtent(s, a - 1e-6, h)) / 2e-6,
        );
      }
  for (const [u, edge] of [
    [43.8, 56429],
    [upperZebra, 56433],
  ]) {
    eq(upperHeight(u), 0.02);
    eq(pavingLevel(u, 3), 0.124);
    for (const side of [-1, 1])
      for (const index of [0, 11]) {
        const s = cars[index];
        const at = (d: number) =>
          vehicle(
            index,
            upperPoint(
              d,
              side *
                (upperLip(d, side) - s.track / 2 - wheelExtent(s, 0) + 0.044),
            ),
          );
        const c = at(u);
        assert.equal(alferezCurb(c), undefined);
        const patches = net.contactPlane(c, edge, s).patches!;
        for (const j of [0, 1, 2, 3]) {
          const outer = (j % 2 === 1) === side > 0;
          const { rise = 0, pavingShare = 0 } = patches[j];
          if (outer)
            assert.ok(
              rise > 0.006 &&
                rise < 0.012 &&
                pavingShare > 0 &&
                pavingShare < 1,
            );
          else {
            eq(rise, 0);
            eq(pavingShare, 0);
          }
        }
        const hit = alferezCurb(at(u - 8));
        assert.ok(hit && hit.depth > 0.03 && hit.depth < 0.06);
        const yaw = upperPoint(u - 8).yaw;
        assert.ok(
          side * (hit.nx * Math.sin(yaw) - hit.nz * Math.cos(yaw)) > 0.99,
        );
      }
  }
});

test("Alférez · al frenar desde 40 km/h sobre el primer paso se distingue pintura, asfalto y humedad", () => {
  const stop = (index: number, wet: boolean, plain = false) => {
    const p = upperPoint(38, 1.65),
      c = vehicle(index, p),
      s = cars[index];
    c.v = 40 / 3.6;
    for (const w of c.tyres) w.omega = c.v / s.wheel;
    let hits = 0;
    for (let n = 0; n < 5 / step && c.v > 0.05; n++) {
      const plane = net.contactPlane(c, 56429, s);
      if (plane.patches!.some((v) => v.paintShare)) hits++;
      if (plain) delete plane.patches;
      advance(
        c,
        { brake: 1, gas: 0, steer: 0, clutch: 1, hand: false },
        plane,
        wet,
      );
      assert.equal(alferezCurb(c), undefined);
    }
    assert.ok(hits > 80 && Math.abs(c.v) <= 0.05);
    eq(upperFrame(c).q, 1.65, 0.18);
    return distance(c, p);
  };
  for (const i of [0, 5, 8, 11]) {
    const dry = stop(i, false),
      wet = stop(i, true),
      asphalt = stop(i, true, true);
    assert.ok(wet > asphalt + 0.6 && asphalt > dry + 2.3);
    if (!i) {
      eq(dry, 8.52, 0.04);
      // Proportional ABS release on the alternating paint and asphalt.
      eq(wet, 11.85, 0.04);
      eq(asphalt, 10.87, 0.04);
    }
  }
});

test("Alférez · 49 vehículos simulados dejan libres los carriles de las doce configuraciones", () => {
  const rows = upperParking(net);
  assert.equal(rows.length, 49);
  assert.deepEqual(upperParking(net), rows);
  for (const [j, p] of rows.entries()) {
    const { u, q } = upperFrame(p),
      s = cars[p.index];
    assert.ok(Math.abs(u - 43.8) > 9 && Math.abs(u - upperZebra) > 9);
    assert.ok(Math.abs(q) + s.width / 2 < upperLip(u, q));
    for (const other of rows.slice(j + 1))
      assert.ok(hullDistance(p, s, other, cars[other.index]) > 0.65);
  }
  let margin = Infinity,
    poses = 0;
  for (const i of edges)
    for (const sign of [-1, 1])
      for (let u = 0; u <= net.len(i); u += 0.5)
        for (const s of cars) {
          const p = bodyCenter(net.point(sign * i, u / net.len(i), true), s);
          poses++;
          for (const a of rows)
            if (distance(p, a) < 9)
              margin = Math.min(margin, hullDistance(p, s, a, cars[a.index]));
        }
  assert.equal(poses, 13128);
  eq(margin, 0.67453, 0.001);
});
test("Las franjas del pavimento y sus coordenadas se reparten una sola vez al cargar por sectores", () => {
  const generate = (inside: (x: number, z: number) => boolean) => {
    const b = new Batch(),
      props = new Batch();
    buildUpperRoad(b, props, net, false, inside);
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(b.xyz, 3));
    if (!b.xyz.length) return [0, props.xyz.length, props.lamps.length, 0];
    assert.ok(b.pavement.bind(geo));
    const uv = geo.getAttribute("pavingType");
    let checked = 0;
    for (let j = 0; j < uv.count; j++) {
      if (uv.getX(j) !== -1) continue;
      const p = upperPoint(uv.getY(j), uv.getZ(j));
      eq(b.xyz[j * 3], p.x, 0.0001);
      eq(b.xyz[j * 3 + 2], p.z, 0.0001);
      checked++;
    }
    geo.dispose();
    return [b.xyz.length, props.xyz.length, props.lamps.length, checked];
  };
  const all = generate(() => true),
    sum = [0, 0, 0, 0];
  assert.ok(all[3] > 6500 && all[2] > 5);
  for (let x = 286; x <= 287; x++)
    for (let z = 70; z <= 72; z++) {
      const count = generate(
        (a, b) => Math.floor(a / 160) === x && Math.floor(b / 160) === z,
      );
      count.forEach((v, j) => (sum[j] += v));
    }
  assert.deepEqual(sum, all);
});

test("Hoya alta · las nueve partes conservan su área y su coronación en calle y horizonte", () => {
  assert.ok(upperBlock(block.source));
  assert.ok(!upperBlock(block.source.slice(0, -2)));
  const parts = upperParts(net);
  assert.deepEqual(
    parts.map((p) => p.floors).sort(),
    [1, 1, 1, 2, 2, 3, 4, 4, 5],
  );
  eq(
    parts.reduce((v, p) => v + T.ShapeUtils.area(p.outline), 0),
    642.53575,
    0.0001,
  );
  const far = skylineGeometry(net, [block.source], 45, 11);
  const empty = skylineGeometry(net, [], 45, 11);
  assert.equal(far.userData.buildings - empty.userData.buildings, parts.length);
  let idx = 0;
  for (const { outline, top } of parts)
    for (const [j, v] of outline.entries()) {
      const positions = far.getAttribute("position");
      eq(positions.getX(idx), v.x, 0.003);
      eq(positions.getY(idx), top - 0.13, 0.00003);
      eq(positions.getZ(idx), v.y, 0.001);
      const next = outline[(j + 1) % outline.length];
      eq(positions.getX(idx + 2), next.x, 0.003);
      eq(positions.getY(idx + 2), top - 0.13, 0.00003);
      eq(positions.getZ(idx + 2), next.y, 0.001);
      const wall = far.getAttribute("building");
      eq(wall.getZ(idx), 0, 0.00001);
      eq(wall.getZ(idx + 2), Math.hypot(next.x - v.x, next.y - v.y), 0.00001);
      eq(wall.getW(idx), wall.getZ(idx + 2), 0.00001);
      idx += 4;
    }
  far.dispose();
  empty.dispose();
  for (const detailed of [false, true]) {
    const b = new Batch();
    assert.ok(upperResidence(b, block.source, net, detailed));
    assert.ok(b.xyz.every(Number.isFinite));
    assert.ok(b.xyz.length / 9 < (detailed ? 16000 : 3000));
    const shape = new T.BufferGeometry();
    shape.setAttribute("position", new T.Float32BufferAttribute(b.xyz, 3));
    assert.ok(b.glazing.bind(shape));
    shape.computeBoundingBox();
    eq(
      shape.boundingBox!.max.y,
      Math.max(...parts.map((p) => p.top)) + 0.357,
      0.0001,
    );
    shape.dispose();
  }
});

test("Solar de Los Tarahales · cinco fragmentos, extremos de los muros y separación de la calzada", () => {
  const traces = block.traces as [number, number[], number][];
  assert.equal(traces.length, 5);
  assert.equal(
    traces.reduce((s, [, , n]) => s + n, 0),
    72,
  );
  assert.equal(
    traces.reduce((s, [, row]) => s + row.length, 0),
    73,
  );
  for (const [e, row] of traces)
    row.forEach((u, i) => {
      const { north, south } = upperLimits(e + i);
      assert.ok(u > north + 0.8 && u < south - 0.8);
    });
  for (const side of ["north", "south"] as const)
    eq(upperLimits(54)[side], lotSection(54)[side]);
  for (const detailed of [false, true]) {
    const b = new Batch();
    buildUpperPlot(b, net, detailed);
    assert.ok(b.xyz.every(Number.isFinite));
    assert.ok(b.xyz.length / 9 < (detailed ? 33000 : 10500));
    let closest = Infinity;
    for (let i = 0; i < b.xyz.length; i += 3) {
      const p = { x: b.xyz[i], z: b.xyz[i + 2] };
      const { u, q } = frame(p, homeSite);
      assert.ok(u > 124 && u < 181 && q < -53.7 && q > -125);
      if (q > -117) continue;
      const road = upperFrame(p);
      closest = Math.min(closest, road.q - upperLip(road.u, road.q));
    }
    assert.ok(closest > 3.5 && closest < 4);
  }
});
