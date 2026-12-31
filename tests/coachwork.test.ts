import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Headlights } from "../apps/web/headlights.ts";
import { NightStreet, tailBeam } from "../apps/web/night.ts";
import { vehicleMesh, dispose, trafficWheels } from "../apps/web/car.ts";
import { upperParking } from "../apps/web/alferez-sur.ts";
import type { World } from "../apps/web/world.ts";
import {
  trafficModel,
  resolveContact,
  bodyCenter,
  hullDistance,
} from "../core/contact.ts";
import { cars, vehicle, yawInertiaPerMass } from "../core/vehicle.ts";
import {
  upperJoin,
  upperFrame,
  upperPoint,
  upperWalk,
  upperBarOffset,
} from "../core/alferez-sur.ts";
import { type RoadPlane } from "../core/network.ts";
import { hoyaBay, offset, bumperAt } from "../core/parking.ts";
import { scanBumper } from "../core/proximity.ts";
import { Traffic, walker } from "../core/traffic.ts";
import {
  wheelPath,
  tyrePath,
  trafficLimits,
  trafficRide,
  restingRide,
} from "../core/traffic-ride.ts";
import { net } from "./network-fixture.ts";

const near = (a: number, b: number, tolerance = 1e-8) =>
  assert.ok(Math.abs(a - b) < tolerance, `${a} vs ${b}`);
const origin = { x: 0, z: 0, yaw: 0 };
const flat = { grade: 0, bank: 0, twist: 0 };

test("Las doce carrocerías respetan las dos cotas de los parachoques y la altura del techo con y sin piloto", () => {
  for (const [index, s] of cars.entries()) {
    for (const [lite, rolling] of [
      [false, true],
      [true, true],
      [true, false],
    ]) {
      const g = vehicleMesh(index, lite, rolling);
      const bounds = new T.Box3().setFromObject(g);
      near(bounds.min.z, -s.length / 2, 0.003);
      near(bounds.max.z, s.length / 2, 0.003);
      near(bounds.max.y, s.height, 0.003);
      // Mirrors project past the envelope used by the body contact solver.
      assert.ok(bounds.max.x > s.width * 0.57 && bounds.max.x < s.width * 0.64);
      near(bounds.min.x, -bounds.max.x, 0.001);
      for (const part of g.children) {
        if (!(part instanceof T.Mesh)) continue;
        const n = part.geometry.getAttribute("normal");
        for (let j = 0; j < n.count; j++)
          if (!(n.getX(j) ** 2 + n.getY(j) ** 2 + n.getZ(j) ** 2 > 0.97))
            assert.fail(
              `normal degenerada en ${s.name} / ${part.material.name}`,
            );
      }
      dispose(g);
    }
  }
});

test("Ópticas por modelo y proyector de tráfico conservan el cabeceo, el peralte y la posición real de los faros", () => {
  const scene = new T.Scene(),
    pair = new Headlights(scene, 2);
  const street = new NightStreet(scene, 1, -10, pair.pattern("dipped"));
  const bay = hoyaBay(net)!;
  const world = { net, lamps: new Map() } as unknown as World;
  const p = { ...bay.center, edge: bay.edge, slot: 5 };
  const base = new T.Vector3(-p.x, -net.roadHeight(p, p.edge), -p.z);
  const heights = new Set<number>();
  for (const [index, s] of cars.entries()) {
    const model = vehicleMesh(index, true, true);
    const mount = model.userData.projector;
    assert.ok(
      mount.x > 0.3 * s.width &&
        mount.x < 0.42 * s.width &&
        mount.y > 0.32 * s.height &&
        mount.y < 0.59 * s.height,
    );
    heights.add(Math.round(1000 * mount.y));
    model.position.copy(base).negate().y += 0.046;
    model.rotation.set(0.08, -p.yaw - Math.PI / 2, 0.048, "YXZ");
    pair.place(model, base, s.width, s.height, s.length, "dipped");
    const [l, r] = pair.lamps;
    near(l.position.distanceTo(r.position), 2 * mount.x);
    const middle = l.position.clone().lerp(r.position, 0.5);
    const local = middle
      .clone()
      .sub(base)
      .sub(model.position)
      .applyQuaternion(model.quaternion.clone().invert());
    near(local.z, -s.length * 0.5 - 0.045);
    near(local.y, mount.y);
    if (index === trafficModel(p.slot)) {
      const models: T.Group[] = [];
      models[p.slot] = model;
      street.update(world, base, [p], models);
      const beam = scene.children.find(
        (o) =>
          o instanceof T.SpotLight && o.intensity && !pair.lamps.includes(o),
      ) as T.SpotLight;
      near(beam.position.distanceTo(middle), 0);
      near(
        beam.target.position
          .clone()
          .sub(beam.position)
          .dot(beam.shadow.camera.up),
        0,
      );
    }
    dispose(model);
  }
  assert.equal(heights.size, 12);
  street.dispose();
  pair.dispose();
});

test("La salida de un turismo de Alférez no cambia las dimensiones de los demás ni la lectura de la marcha atrás en Hoya", () => {
  const w = new Traffic(net, 3, 736, true);
  const p = upperPoint(104, 1.66);
  w.populate(p);
  assert.equal(w.agents.length, 15);
  const slots = new Map(w.agents.map((a) => [a, a.slot]));
  const removed = w.agents[1];
  removed.x += 350;
  for (let j = 0; j < 4; j++) w.populate(p);
  assert.ok(!w.agents.includes(removed));
  assert.equal(w.agents.length, 15);
  assert.equal(new Set(w.agents.map((a) => a.slot)).size, 15);
  assert.ok(
    w.agents.every((a) => a.slot !== undefined && a.slot >= 0 && a.slot < 15),
  );
  for (const [car, slot] of slots)
    if (car !== removed) {
      assert.ok(w.agents.includes(car));
      assert.equal(car.slot, slot);
    }
  const bay = hoyaBay(net)!,
    c = vehicle(0, bay.center),
    rear = bumperAt(c, 0);
  for (const slot of [1, 2, 4, 5, 7]) {
    const van = {
      ...offset(rear, -0.42 - cars[trafficModel(slot)].length * 0.5, 0),
      slot,
    };
    near(scanBumper(c, net, bay.edge, [], [van]).nearest, 0.42);
    near(
      scanBumper(c, net, bay.edge, [], [offset(c, 11, 0), van]).nearest,
      0.42,
    );
  }
});

test("En marcha atrás, las cuatro ruedas deshacen su arco con el mismo ángulo de dirección", () => {
  for (const [index, s] of cars.entries()) {
    const R = 8.7,
      turn = 0.15;
    const from = offset(origin, 0.5 * s.base, 0);
    const to = offset(
      { x: R * Math.sin(turn), z: R * (1 - Math.cos(turn)), yaw: turn },
      0.5 * s.base,
      0,
    );
    const f = wheelPath(s, from, to),
      b = wheelPath(s, to, from);
    near(f.length, R * turn);
    near(b.length, -f.length);
    near(b.curvature, 1 / R);
    const model = vehicleMesh(index, true, true);
    trafficWheels(model, index, from);
    trafficWheels(model, index, to);
    for (const j of [0, 1, 2, 3]) {
      const radius = Math.hypot(
        R + (j % 2 ? -0.5 : 0.5) * s.track,
        j < 2 ? s.base : 0,
      );
      const path = tyrePath(s, j, f.curvature);
      near(path.scale * R, radius);
      const knuckle = model.getObjectByName("tyre" + j)!.children[0];
      near(-knuckle.children[0].rotation.y * s.wheel, radius * turn);
    }
    trafficWheels(model, index, from);
    for (const j of [0, 1, 2, 3])
      near(
        model.getObjectByName("tyre" + j)!.children[0].children[0].rotation.y,
        0,
      );
    dispose(model);
  }
});

test("La frenada del tráfico distingue paso pintado, resguardo, bajada, peralte y apoyo lateral", () => {
  const s = cars[0],
    p = upperPoint(248.4, 1.61);
  const painted = net.contactPlane(p, 56433, { ...s, staticFront: 0.5 });
  const plain: RoadPlane = { ...painted, patches: undefined };
  const wet = trafficLimits(s, painted, true, 0);
  assert.ok(wet.plan < trafficLimits(s, plain, true, 0).plan);
  assert.ok(wet.plan < trafficLimits(s, painted, false, 0).plan);
  const roof = {
    ...painted,
    patches: painted.patches!.map((p) => ({ ...p, rain: 0 })),
  };
  near(
    trafficLimits(s, roof, true, 0).plan,
    trafficLimits(s, painted, false, 0).plan,
  );
  assert.ok(
    trafficLimits(s, { ...plain, grade: -0.09 }, true, 0).plan < wet.plan,
  );
  assert.ok(trafficLimits(s, painted, true, 4).brake < wet.brake);
  const ramp: RoadPlane = {
    ...flat,
    patches: [0.09, 0.09, 0, 0].map((rise) => ({
      height: rise,
      material: "asphalt",
      rise,
    })),
  };
  const a = { ...origin, v: 0 };
  const { chassis } = trafficRide(s, ramp, restingRide(), a, a, 1 / 30);
  near(chassis.rise, 0.045);
  near(chassis.pitch, Math.atan(0.09 / s.base));
  near(chassis.roll, 0);
});

test("Alférez en ambos sentidos · seguimiento en mojado y paso junto a las dos hileras estacionadas", () => {
  const parked = upperParking(net);
  assert.equal(parked.length, 49);
  for (const dir of [1, -1])
    for (const slot of [1, 4, 5]) {
      const edge = dir * 56429,
        shape = cars[trafficModel(slot)];
      const run = (wet: boolean, stop: boolean) => {
        const traffic = new Traffic(net, 0, 736, wet);
        const p = net.point(edge, 0.19, true),
          q = net.point(edge, 0.56, true);
        const player = vehicle(10, stop ? q : offset(q, 0, 10));
        traffic.agents = [
          {
            ...p,
            slot,
            edge,
            t: 0.19,
            v: 7,
            target: 0.95,
            next: 0,
            indicator: 0,
            braking: false,
            wait: 0,
            done: false,
          },
        ];
        const car = traffic.agents[0];
        let first = Infinity,
          low = Infinity,
          minPitch = 0;
        for (let j = 0; j < 270; j++) {
          traffic.tick(1 / 30, j / 30, player, edge);
          if (car.edge !== edge) break;
          assert.ok(
            car.bus === undefined &&
              car.chassis?.rotation.every(Number.isFinite),
          );
          assert.ok(upperFrame(car).q * dir > 1.5);
          if (car.braking) first = Math.min(first, j);
          minPitch = Math.min(minPitch, car.ride!.pitch);
          if (stop)
            low = Math.min(
              low,
              hullDistance(car, shape, bodyCenter(player, cars[10]), cars[10]),
            );
          else
            for (const b of parked)
              low = Math.min(low, hullDistance(car, shape, b, cars[b.index]));
        }
        if (stop) {
          assert.ok(first < 50 && minPitch < -0.015);
          near(car.v, 0);
          assert.ok(low > 1.9 && low < 2.1);
        } else {
          assert.notEqual(car.edge, edge);
          assert.ok(low > 0.7);
        }
        return first;
      };
      run(false, false);
      run(true, false);
      const dry = run(false, true),
        wet = run(true, true);
      if (dir < 0) assert.ok(wet < dry);
    }
});

test("Un choque excéntrico disipa energía, respeta la inercia de guiñada y conserva la rueda bloqueada", () => {
  for (const [index, s] of cars.entries())
    for (const sign of [-1, 1]) {
      const c = vehicle(index, origin);
      c.v = 4;
      c.side = 0.18;
      c.tyres.forEach((t, j) => {
        t.steer = j < 2 ? sign * 0.22 : 0;
        t.omega = j === 3 ? 0 : 4 / s.wheel;
      });
      const lever = 0.42 * sign,
        hit = { nx: -1, nz: 0, lever, depth: 0.014 };
      near(resolveContact(c, hit, origin), 4);
      near(c.spin * yawInertiaPerMass(s), (4 - c.v) * lever);
      near(-c.v + c.spin * lever, 0.24);
      for (const [j, t] of c.tyres.entries()) {
        const u = ((j < 2 ? 1 : 0) - s.staticFront) * s.base,
          v = (j % 2 ? 0.5 : -0.5) * s.track;
        const local =
          (c.v - c.spin * v) * Math.cos(t.steer) +
          (c.side + c.spin * u) * Math.sin(t.steer);
        near(t.omega * s.wheel, j === 3 ? 0 : Math.min(4, Math.max(0, local)));
      }
      assert.notEqual(c.tyres[0].omega, c.tyres[1].omega);
      const fast = vehicle(index, origin);
      fast.v = 19;
      resolveContact(fast, { ...hit, lever: sign * 0.84 }, origin);
      near(Math.abs(fast.spin), 2.6);
      near(resolveContact(fast, { ...hit, lever: sign * 0.84 }, origin), 0);
      assert.ok(fast.v ** 2 + fast.spin ** 2 * yawInertiaPerMass(s) < 19 ** 2);
    }
});

test("Alférez · el peatón espera en la acera y la furgoneta deja el paso libre en 164 aproximaciones", () => {
  const node = net.to(56432),
    spec = cars[10];
  const waiting = upperWalk(node, 32)!;
  assert.equal(waiting.walking, false);
  assert.ok(waiting.elevation > 0);
  near(upperFrame(waiting).q, -6.4, 0.001);
  near(upperBarOffset(1), 3.82, 0.02);
  near(upperBarOffset(-1), 4.68, 0.02);
  const player = net.point(20021, 0.15);
  for (const wet of [false, true])
    for (const edge of [56429, -56433]) {
      let closest = Infinity;
      for (let start = 0; start < 41; start++) {
        const w = new Traffic(net, 0, 736, wet);
        const c = {
          ...net.point(edge, 0.02, true),
          edge,
          t: 0.02,
          next: 0,
          indicator: 0,
          braking: false,
          wait: 0,
          done: false,
          slot: 5,
          v: 4,
          target: 0.95,
        };
        w.agents = [c];
        for (let j = 0; j < 1750; j++) {
          const now = j / 30 + start;
          w.tick(1 / 30, now, player, 20021);
          if (Math.abs(c.edge) < 56429 || Math.abs(c.edge) > 56433) break;
          const p = walker(net, 56432, now);
          if (!p || Math.abs(c.z - p.z) > 12) continue;
          // Distance between the pedestrian disc and the oriented body.
          const dx = p.x - c.x,
            dz = p.z - c.z,
            co = Math.cos(c.yaw),
            si = Math.sin(c.yaw);
          const gap =
            Math.hypot(
              Math.max(0, Math.abs(dx * co + dz * si) - spec.length / 2),
              Math.max(0, Math.abs(dz * co - dx * si) - spec.width / 2),
            ) - 0.32;
          closest = Math.min(closest, gap);
        }
        assert.ok(
          Math.abs(c.edge) < 56429 || Math.abs(c.edge) > 56433,
          `bloqueo a los ${start} s`,
        );
      }
      assert.ok(closest > 4.5 && closest < 5, String(closest));
    }
});

test("Alférez · dos furgonetas atraviesan las cinco aristas en sentidos opuestos y mantienen distancia de las 49 plazas ocupadas", () => {
  const row = upperParking(net),
    player = net.point(20021, 0.15),
    s = cars[10];
  let closest = Infinity,
    kerb = Infinity;
  for (const wet of [false, true])
    for (const start of [0, 5, 11, 19, 24, 30, 36]) {
      const w = new Traffic(net, 0, 736, wet);
      for (const [slot, edge] of [
        [5, 56429],
        [13, -56433],
      ])
        w.agents.push({
          ...net.point(edge, 0.02, true),
          edge,
          t: 0.02,
          next: 0,
          indicator: 0,
          braking: false,
          wait: 0,
          done: false,
          slot,
          v: 4,
          target: 0.95,
        });
      const [a, b] = w.agents;
      const onRoad = (e: number) =>
        Math.abs(e) >= 56429 && Math.abs(e) <= 56433;
      let j = 0;
      for (; j < 1500; j++) {
        w.tick(1 / 30, j / 30 + start, player, 20021);
        if (!onRoad(a.edge) && !onRoad(b.edge)) break;
        if (onRoad(a.edge) && onRoad(b.edge))
          closest = Math.min(closest, hullDistance(a, s, b, s));
        for (const c of [a, b]) {
          if (!onRoad(c.edge)) continue;
          // After the shared cut, a turning car follows the junction arc.
          // Its clearance is checked against the polygon in harald.test.ts.
          const f = upperFrame(c);
          if (f.u > upperJoin && c.lane) continue;
          const q = f.q * Math.sign(c.edge);
          assert.ok(q > 1.55 && q < 1.67);
          for (const p of row)
            if (Math.abs(c.z - p.z) < 6)
              kerb = Math.min(kerb, hullDistance(c, s, p, cars[p.index]));
        }
      }
      assert.ok(j < 1500);
    }
  near(closest, 1.304, 0.002);
  near(kerb, 0.71, 0.002);
});
test("Pilotos · posición real de las doce parejas traseras y relevo del foco entre frenada, retirada y día", () => {
  const scene = new T.Scene(),
    pair = new Headlights(scene, 2),
    street = new NightStreet(scene, 2, -10, pair.pattern("dipped"));
  const origin = new T.Vector3(-46091, -163, -10749);
  const modelList: T.Group[] = [];
  const spot = street.tail!;
  const local = (model: T.Group) =>
    spot.position
      .clone()
      .sub(origin)
      .sub(model.position)
      .applyQuaternion(model.quaternion.clone().invert());
  for (const [index, s] of cars.entries()) {
    const m = vehicleMesh(index, true, true);
    m.position
      .copy(origin)
      .negate()
      .add(new T.Vector3(index, 0.04, 2));
    m.rotation.set(-0.073, -1.7, 0.064, "YXZ");
    const height = m.userData.tail.y;
    assert.ok(height > 0.38 * s.height && height < 0.68 * s.height);
    tailBeam(spot, m, origin, s.length, true, true, true, 0.8);
    const pos = local(m);
    near(pos.z, s.length / 2 + 0.045);
    near(pos.x, 0);
    near(pos.y, height);
    near(spot.intensity, 4.7 * 0.8);
    const aim = spot.target.position
      .clone()
      .sub(spot.position)
      .applyQuaternion(m.quaternion.clone().invert());
    near(aim.z, 3);
    near(aim.y, -height - 0.18);
    const slot = Array.from({ length: 8 }, (_, i) => trafficModel(i)).indexOf(
      index,
    );
    if (slot >= 0) modelList[slot] = m;
    else dispose(m);
  }
  const world = { net, lamps: new Map() } as unknown as World;
  const parked = { x: 46092, z: 10749, yaw: 0, braking: true, slot: 0 };
  const moving = { x: 46100, z: 10749, yaw: 0, reversing: true, slot: 3 };
  street.update(world, origin, [parked, moving], modelList);
  near(spot.intensity, 4.7);
  near(spot.color.getHex(), 0xf3f7ff);
  near(local(modelList[3]).y, modelList[3].userData.tail.y);
  street.update(world, origin, [parked], modelList);
  near(spot.intensity, 1.7);
  near(spot.color.getHex(), 0xff2212);
  near(local(modelList[0]).z, cars[trafficModel(0)].length / 2 + 0.045);
  street.update(world, origin, [{ ...moving, x: 46122 }], modelList);
  near(spot.intensity, 0);
  street.update(world, origin, [moving], modelList);
  street.setAltitude(6);
  near(spot.intensity, 0);
  street.dispose();
  assert.ok(!spot.parent && !spot.target.parent);
  pair.dispose();
  modelList.forEach(dispose);
});

test("La luz de calle y los faros mantienen el orden de los empates, la transición y la prioridad de marcha atrás", () => {
  const origin = new T.Vector3(-45820, -40, -11408);
  const scene = new T.Scene(),
    texture = new T.DataTexture();
  const street = new NightStreet(scene, 2, -8, texture);
  const beams = scene.children.filter(
    (o): o is T.SpotLight => o instanceof T.SpotLight && o.map === texture,
  );
  assert.equal(beams.length, 2);
  const pole = (x: number) =>
    [45820 + x, 47, 11408] as [number, number, number];
  const lamps = new Map([
    ["a", [60, -13, 13, 35, -22, 11, 45, 19, 15, 12, 10].map(pole)],
  ]);
  const world = { net, lamps } as unknown as World;
  const models = Array.from({ length: 8 }, (_, slot) => {
    const m = new T.Group();
    m.userData.projector = m.userData.tail = { y: 0.6 };
    m.position.set(45820 + slot, 40, 11408);
    return m;
  });
  const actors = [24, 10, -10, -15, 8, 7, 23, 60].map((x, slot) => ({
    x: 45820 + x,
    z: 11408,
    yaw: 0,
    braking: slot === 5,
    reversing: slot === 0 || slot === 6,
  }));
  street.update(world, origin, actors, models);
  assert.deepEqual(
    street.street.map((s) => s.position.x),
    [10, 11, 12, -13, 13],
  );
  for (const lamp of street.street)
    near(lamp.intensity, (33 * (15 - Math.abs(lamp.position.x))) / 9);
  near(beams[0].position.x, 5);
  near(beams[1].position.x, 4);
  near(beams[0].intensity, (6200 * 3) / 7);
  near(beams[1].intensity, (6200 * 2) / 7);
  near(street.tail!.position.x, 6);
  near(street.tail!.intensity, (4.7 * 6) / 9);
  lamps.clear();
  street.update(world, origin, actors.slice(0, 4), models);
  near(beams[0].position.x, 1);
  near(beams[1].position.x, 2);
  assert.ok(street.street.every((s) => s.intensity === 0));
  street.update(world, origin, [], models);
  assert.ok(beams.every((s) => s.intensity === 0));
  near(street.tail!.intensity, 0);
  street.dispose();
  texture.dispose();
});
