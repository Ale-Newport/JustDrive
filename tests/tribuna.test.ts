import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { net } from "./network-fixture.ts";
import { Batch } from "../apps/web/world.ts";
import { eastStand, terracePosition } from "../apps/web/tribuna.ts";
import { atlas, unpack } from "../apps/web/skylight.ts";
import survey from "../core/tribuna.json";
import {
  kerbLevel,
  bays,
  bar,
  changeSite,
  entrance,
  fondosArea,
  frame,
  length,
  marked,
  station,
} from "../core/fondos.ts";
import { homeSite, eastLip } from "../core/home.ts";
import crossing from "../core/hoya-crossing.json";
import { fondosCurb, offset } from "../core/parking.ts";
import { Traffic } from "../core/traffic.ts";
import { hullContact, trafficModel } from "../core/contact.ts";
import { pedals } from "../core/road-driver.ts";
import { filmDepth } from "../core/water.ts";
import { cars, vehicle, advance } from "../core/vehicle.ts";
import type { Pose } from "../core/network.ts";
const { edge } = changeSite(net)!;
const close = (a: number, b: number, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) < tol, a + " / " + b);

test("Diez bandas, flecha y línea de detención intervienen solo en la calle de Fondos del Segura", () => {
  assert.equal(survey.centres.length, 10);
  for (const q of survey.centres) {
    const p = station(entrance, q);
    assert.ok(marked(p) && !marked(p, true));
    close(fondosArea(p, p.yaw, 0.21), 1);
    close(fondosArea(p, p.yaw, 0.21, true), 0);
    close(fondosArea(station(entrance, q + 0.3), p.yaw, 0.21), 0.5, 1e-5);
    close(fondosArea(station(entrance, q + 0.48), p.yaw, 0.21), 0);
  }
  for (const u of [bar, 101.9, 104.1]) {
    const p = station(u, 1.7);
    assert.ok(marked(p) && !marked(p, true));
    close(fondosArea(p, p.yaw, 0.22), 1);
  }
  const w = new Traffic(net.withPassingCourse(), 2, 1);
  assert.equal(w.stadium, undefined);
});

test("El rebaje afecta por igual a las cuatro ruedas, el sentido de subida se invierte y el circuito conserva el bordillo alto", () => {
  for (const [index, s] of cars.entries())
    for (const side of [-1, 1]) {
      const curb = side === 1 ? bays.hi : bays.lo;
      const c = vehicle(
        index,
        station(entrance, curb - side * (s.track / 2 + 0.065)),
      );
      assert.equal(fondosCurb(c), undefined);
      assert.ok(fondosCurb(c, true));
      for (let j = 0; j < 4; j++) {
        const patch = (d: number, sign: number) => {
          const p = station(entrance, curb + side * d);
          p.yaw += (sign * side * Math.PI) / 2;
          const car = wheelAt(index, p, j);
          assert.equal(
            net.withPassingCourse().contactPlane(car, edge, s).patches![j].rise,
            undefined,
          );
          return net.contactPlane(car, edge, s).patches![j];
        };
        const f = patch(0.021, 1),
          b = patch(0.021, -1);
        assert.ok(f.grade! > 0.05 && f.grade! < 0.2);
        close(f.grade!, -b.grade!);
        close(f.bank!, -b.bank!);
        close(f.rise!, b.rise!);
        close(patch(0.17, 1).rise!, 0.029);
        close(patch(1.82, 1).rise!, 0.137);
        assert.equal(patch(-0.32, 1).rise, undefined);
        assert.equal(patch(0.26, 1).material, "paving");
      }
    }
  close(kerbLevel(entrance), 0.029);
  close(kerbLevel(entrance + 4), 0.14);
});

function wheelAt(index: number, p: Pose, j: number) {
  const s = cars[index];
  return vehicle(
    index,
    offset(
      p,
      -((j < 2 ? 1 : 0) - s.staticFront) * s.base,
      (j % 2 ? -0.5 : 0.5) * s.track,
    ),
  );
}

test("Mezcla continua de agarre, agua y rodadura entre asfalto y acera en Hoya y Siete Palmas", () => {
  const home = (crossing.fromU + crossing.toU) / 2;
  for (const site of [edge, 20021])
    for (const side of [-1, 1])
      for (const [index, s] of cars.entries())
        for (const wet of [false, true])
          for (let j = 0; j < 4; j++) {
            const p =
              site === edge
                ? station(entrance, side > 0 ? bays.hi : bays.lo)
                : offset(homeSite, home, side > 0 ? 5.33 : -eastLip(home));
            const c = wheelAt(index, p, j);
            const road = net.contactPlane(c, site, s);
            const share = road.patches![j].pavingShare!;
            close(share, 0.5);
            advance(c, pedals(), road, wet);
            close(c.tyres[j].grip, wet ? 0.55 : 0.895);
            close(c.tyres[j].rumble, (0.5 * 0.005) / 0.021);
            const mm = (fraction: number) =>
              filmDepth(3, 1, "paving", 0, 0, p.x, p.z, undefined, fraction);
            close(mm(0.5), 0.5 * (mm(0) + mm(1)));
            assert.ok(mm(1) < mm(0));
          }
});

test("Los rebajes de Hoya y Siete Palmas transmiten a cada rueda la resistencia de la parte pavimentada", () => {
  const centre = (crossing.fromU + crossing.toU) / 2;
  for (const [site, p] of [
    [edge, station(entrance, bays.hi)],
    [20021, offset(homeSite, centre, 5.33)],
  ] as const) {
    for (const [index, s] of cars.entries()) {
      const probe = wheelAt(index, p, 1);
      const patch = net.contactPlane(probe, site, s).patches![1];
      close(patch.pavingShare!, 0.5);
      // Isolate texture from the ramp angle and suspension transient.
      const drive = (fraction: number) => {
        const c = wheelAt(index, p, 1);
        c.v = 8;
        c.gear = 0;
        for (const t of c.tyres) t.omega = c.v / s.wheel;
        const patches = c.tyres.map((_, j) => ({
          material: "asphalt" as const,
          height: 0,
          pavingShare: j === 1 ? fraction : 0,
        }));
        advance(c, pedals(), { grade: 0, bank: 0, twist: 0, patches });
        return c;
      };
      const a = drive(0),
        b = drive(patch.pavingShare!),
        d = drive(1);
      close(b.spin, (a.spin + d.spin) * 0.5);
      close(b.ax, (a.ax + d.ax) * 0.5);
      assert.ok(b.spin > 0 && d.v < b.v && b.v < a.v);
    }
  }
});

test("Una cola de seis coches deja pasar al peatón sin bloquear la salida y se mueve al abrirse espacio", () => {
  for (const hz of [24, 30, 60])
    for (const reverse of [false, true]) {
      const w = new Traffic(net, 1, 123);
      for (const u of [4, 20, 36, 52, 68, 84])
        w.agents.push({
          ...station(u, 1.71),
          edge,
          next: 0,
          t: u / length,
          indicator: 0,
          braking: false,
          v: 6,
          wait: 0,
          target: 0.78,
          done: false,
        });
      if (reverse) w.agents.reverse();
      let walked = 0,
        passed = 0;
      for (let j = 0; j <= 30 * hz; j++) {
        const t = j / hz;
        const player = {
          ...station(125 + Math.max(0, t - 24) * 5, 1.71),
          v: t > 24 ? 5 : 0,
        };
        w.tick(1 / hz, t, player, edge);
        const walker = w.stadium!.person;
        if (walker?.walking && walker.progress > 0 && walker.progress < 1)
          walked++;
        passed = 0;
        for (const [k, a] of w.agents.entries()) {
          const spec = cars[trafficModel(k)],
            u = frame(a).u;
          if (u > entrance + 3) passed++;
          if (t >= 10 && t <= 24) assert.ok(u + spec.length * 0.5 < bar - 0.31);
          if (walker)
            assert.equal(
              hullContact(a, spec, walker, { length: 0.63, width: 0.63 }),
              undefined,
            );
          for (const [l, b] of w.agents.entries())
            if (l > k)
              assert.ok(!hullContact(a, spec, b, cars[trafficModel(l)]));
        }
      }
      assert.ok(walked > 9 * hz && passed > 1);
    }
});
test("El peatón espera a que pase el turismo que no puede frenar a tiempo", () => {
  const w = new Traffic(net, 1, 3);
  for (let j = 0; j <= 120; j++) {
    const t = j / 30;
    w.tick(
      1 / 30,
      t,
      { ...station(entrance - 42 + 10 * t, 1.71), ...{ v: 10 } },
      edge,
    );
    if (t > 1) assert.equal(w.stadium?.person?.progress, 0);
  }
  for (let j = 121; j <= 204; j++)
    w.tick(1 / 30, j / 30, station(entrance + 22, 1.71), edge);
  assert.ok(w.stadium!.person!.progress > 0.2);
});
test("Las dos esquinas de la escalinata se apoyan en el frente deportivo y la malla de luz conserva las cotas", () => {
  const b = new Batch(),
    low = new Batch();
  eastStand(b, net, true);
  eastStand(low, net, false);
  assert.ok(b.xyz.every(Number.isFinite) && b.xyz.length > low.xyz.length);
  for (const [i, t] of [0, Math.hypot(50.199, 11.26)].entries()) {
    const { u, q } = frame(terracePosition(t, 0));
    close(u, survey.front[i][0]);
    close(q, survey.front[i][1]);
  }
  const map = unpack(readFileSync("apps/web/street-sky.bin"));
  const { width: w, data } = map.image;
  assert.ok(data && w === 1408 && map.image.height === 1792);
  assert.equal(atlas.stamp, net.meta.stamp);
  const sample = ({ x, z }: { x: number; z: number }) => {
    const i = Math.floor((x - atlas.x) / atlas.pitch),
      j = Math.floor((z - atlas.z) / atlas.pitch),
      k = 2 * (j * w + i);
    close(
      data[k + 1],
      net.residentHeight(
        atlas.x + (i + 0.5) * atlas.pitch,
        atlas.z + (j + 0.5) * atlas.pitch,
      ),
      0.51,
    );
    return data[k];
  };
  const open = sample({ x: 45136, z: 11596 });
  assert.ok(open < 10);
  for (const u of [47, 101, 115, 130, 165, 207])
    assert.ok(sample(station(u, 9)) > sample(station(u, 1.71)) + 32);
  assert.ok(sample(net.point(20021, 0.32, true)) > open + 16);
  map.dispose();
});
