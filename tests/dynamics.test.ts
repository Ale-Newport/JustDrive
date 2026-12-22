import { test } from "node:test";
import assert from "node:assert/strict";
import { cars, vehicle, advance, shift, type Input } from "../core/vehicle.ts";
import { readControl, hShift, type Binding } from "../core/hardware.ts";
const p = { x: 0, z: 0, yaw: 0 },
  idle: Input = { gas: 0, brake: 0, clutch: 0, steer: 0, hand: false };
test("Las doce configuraciones arrancan, giran y frenan con fuerzas físicamente limitadas", () => {
  const results = new Set<number>();
  for (const [i, s] of cars.entries()) {
    const c = vehicle(i, p);
    c.gear = 1;
    let abs = false;
    for (let n = 0; n < 1500; n++) {
      const gas = +(n < 600),
        steer = n >= 600 && n < 750 ? 0.29 : 0,
        brake = +(n >= 750);
      advance(c, { ...idle, gas, steer, brake }, 0, true, true);
      abs ||= c.abs;
      const weight = c.tyres.reduce((a, t) => a + t.load, 0);
      assert.ok(Math.abs(weight - s.mass * 9.81) < 1e-6);
      for (const wheel of c.tyres) {
        assert.ok(wheel.load > 0 && Number.isFinite(wheel.omega));
        assert.ok(
          Math.hypot(wheel.force, wheel.lateral) <= 0.61 * wheel.load + 1e-5,
        );
        assert.ok(Math.abs(wheel.compression) < 0.12);
      }
      if (n === 599) {
        assert.ok(c.v > 8);
        results.add(Math.round(c.v * 360));
      }
      if (n === 724) {
        const [fl, fr, rl, rr] = c.tyres;
        assert.ok(
          fl.load > fr.load && rl.load > rr.load && fr.steer > fl.steer,
        );
        assert.ok(fl.omega > fr.omega && c.roll > 0);
      }
    }
    assert.ok(abs);
    assert.equal(c.v, 0);
    assert.ok(c.energy <= s.tank && c.energy > 0);
  }
  assert.equal(results.size, 12);
});
test("Salida manual en rampa y sujeción por freno", () => {
  const c = vehicle(1, p);
  shift(c, 1, 1);
  for (let i = 0; i < 600; i++) {
    const clutch = Math.max(0, 1 - Math.max(0, i - 75) / 190);
    advance(
      c,
      { ...idle, clutch, gas: i > 60 ? 0.76 : 0, hand: i < 148 },
      0.075,
    );
    if (i < 148) assert.equal(c.dist, 0);
  }
  assert.ok(c.on && c.x > 8 && c.v > 3);
});
test("En llano, soltar el embrague poco a poco permite salir al ralentí", () => {
  for (const seconds of [0.5, 1.5, 2.5]) {
    const c = vehicle(1, p);
    shift(c, 1, 1);
    for (let i = 0; i < (seconds + 3) * 120; i++) {
      advance(c, { ...idle, clutch: Math.max(0, 1 - i / (seconds * 120)) }, 0);
    }
    if (seconds < 1) {
      assert.equal(c.on, false);
      assert.equal(c.rpm, 0);
    } else {
      assert.ok(c.on && c.rpm > 750 && c.rpm < 950);
      assert.ok(c.v > 1.5 && c.v < 2.1);
    }
  }
});
test("Regeneración limitada y freno de estacionamiento", () => {
  const c = vehicle(8, p);
  c.energy -= 5;
  c.v = 16;
  const e = c.energy;
  for (let i = 0; i < 90; i++) advance(c, idle, 0);
  assert.ok(c.energy > e && c.energy < e + 0.1 && c.v < 16);
  c.park = true;
  advance(c, { ...idle, gas: 1 }, 0.2);
  assert.equal(c.v, 0);
  assert.ok(c.tyres.every((w) => w.omega === 0));
});
test("Calibración invertida, desconexión y palanca independiente", () => {
  const b: Binding = {
    device: "pedal",
    axis: true,
    input: 0,
    rest: 1,
    end: -1,
    dead: 0.05,
    curve: 1,
  };
  const devices = [
    { id: "pedal", axes: [-1], buttons: [] },
    {
      id: "palanca",
      axes: [],
      buttons: [{ value: 1, pressed: true, touched: true }],
    },
  ];
  assert.equal(readControl(b, devices), 1);
  devices[0].axes[0] = 0.97;
  assert.equal(readControl(b, devices), 0);
  assert.equal(readControl(b, []), 0);
  const gear = { ...b, device: "palanca", axis: false, rest: 0, end: 1 };
  assert.equal(hShift({ gear3: gear }, devices), 3);
  assert.equal(hShift({ gear3: gear, gear2: gear }, devices), 0);
  assert.equal(hShift({ reverse: gear }, devices), -1);
  assert.equal(hShift({ gear3: gear }, []), undefined);
});
test("Peralte y desnivel diagonal redistribuyen carga sin crear fuerza vertical", () => {
  const c = vehicle(0, p),
    mass = cars[0].mass;
  c.park = true;
  const grade = 0.05,
    bank = 0.07;
  const normal = 9.81 / Math.sqrt(1 + grade ** 2 + bank ** 2);
  advance(c, idle, { grade, bank, twist: 0 });
  const base = c.tyres.map((t) => t.load);
  assert.ok(base[0] > base[1] && base[2] > base[3]);
  assert.ok(
    Math.abs(
      c.tyres.reduce((a, t) => a + t.lateral, 0) - mass * normal * bank,
    ) < 1e-6,
  );
  for (const twist of [0.01, 0.045, -0.045]) {
    advance(c, idle, { grade, bank, twist });
    const load = c.tyres.map((t) => t.load);
    assert.ok(load.every((x) => x > 0));
    assert.ok(Math.abs(load.reduce((a, b) => a + b, 0) - normal * mass) < 1e-6);
    assert.ok(Math.abs(load[0] + load[1] - base[0] - base[1]) < 1e-6);
    assert.ok(Math.abs(load[0] + load[2] - base[0] - base[2]) < 1e-6);
    assert.ok(twist * (load[0] - base[0]) > 0);
    assert.ok(twist * (load[3] - base[3]) > 0);
  }
  assert.equal(c.dist, 0);
});
test("La deriva en dos peraltes opuestos es simétrica", () => {
  const results = [-1, 1].map((sign) => {
    const c = vehicle(0, p);
    c.v = 12;
    c.gear = 0;
    for (let i = 0; i < 240; i++)
      advance(c, idle, { grade: 0, bank: sign * 0.06, twist: 0 });
    assert.ok(c.z * sign < 0);
    return c;
  });
  assert.ok(Math.abs(results[0].z + results[1].z) < 1e-5);
});
test("Contacto orientado y respuesta sin impulso al alejarse", async () => {
  const { hullContact, resolveContact } = await import("../core/contact.ts");
  const body = { length: 4, width: 1.8 };
  const c = vehicle(0, p);
  const crossing = { x: 2.86, z: 0, yaw: Math.PI / 2 };
  const impact = hullContact(c, body, crossing, body)!;
  assert.ok(Math.abs(impact.depth - 0.04) < 1e-8);
  assert.equal(hullContact(c, body, { ...crossing, x: 2.91 }, body), undefined);
  c.v = 10;
  assert.equal(resolveContact(c, impact, crossing), 10);
  assert.ok(c.v < 0 && Math.abs(c.v) < 1);
  assert.ok(Math.abs(c.spin) < 1e-5);
  assert.equal(hullContact(c, body, crossing, body), undefined);
  c.v = -2;
  assert.equal(resolveContact(c, impact, crossing), 0);
  assert.equal(c.v, -2);
});
test("Un roce lateral conserva la marcha y un impacto excéntrico induce guiñada", async () => {
  const { hullContact, resolveContact } = await import("../core/contact.ts");
  const c = vehicle(0, p);
  const size = cars[0],
    side = { x: 0, z: size.width - 0.05, yaw: 0 };
  c.v = 6;
  c.side = 1;
  resolveContact(c, hullContact(c, size, side, size)!, side);
  assert.ok(Math.abs(c.side) < 1e-6 && c.v === 6);
  const rates = [-0.55, 0.55].map((z) => {
    const b = { x: size.length - 0.06, z, yaw: 0 };
    const testCar = vehicle(0, p);
    testCar.v = 6;
    resolveContact(testCar, hullContact(testCar, size, b, size)!, b);
    // Positive yaw is clockwise. A backwards impulse on the right
    // front corner rotates the nose towards that side.
    assert.ok(testCar.v < 6 && testCar.spin * z > 0);
    return testCar.spin;
  });
  assert.ok(Math.abs(rates[0] + rates[1]) < 1e-8);
});
test("Centro de carrocería, batalla y momento de impacto comparten referencia física", async () => {
  const { bodyCenter, vehicleContact } = await import("../core/contact.ts");
  for (const [index, spec] of cars.entries()) {
    const car = vehicle(index, { x: 1, z: 0, yaw: Math.PI * 0.5 });
    const centre = bodyCenter(car, spec);
    assert.ok(Math.abs(centre.x - 1) < 1e-8);
    assert.ok(
      Math.abs(centre.z + spec.base / 2 - spec.base * (1 - spec.staticFront)) <
        1e-8,
    );
    assert.ok(
      Math.abs(centre.z - spec.base / 2 + spec.base * spec.staticFront) < 1e-8,
    );
    const obstacle = { ...centre, z: centre.z + spec.length - 0.015 };
    const impact = vehicleContact(car, obstacle, spec)!;
    assert.ok(Math.abs(impact.depth - 0.015) < 1e-8);
    assert.ok(Math.abs(impact.lever) < 1e-8);
    obstacle.z += 0.02;
    assert.equal(vehicleContact(car, obstacle, spec), undefined);
  }
});
test("R transmite par al ralentí en automáticos térmicos y el freno mantiene las ruedas quietas", () => {
  for (const [index, s] of cars.entries()) {
    if (!s.auto) continue;
    const c = vehicle(index, p);
    for (let i = 0; i < 240; i++) advance(c, idle, 0);
    assert.equal(c.dist, 0);
    assert.ok(shift(c, -1, 0));
    for (let i = 0; i < 240; i++) advance(c, { ...idle, brake: 0.5 }, 0);
    assert.equal(c.dist, 0);
    for (let i = 0; i < 600; i++) advance(c, idle, 0);
    if (s.ev) assert.equal(c.dist, 0);
    else assert.ok(c.v < -0.5 && c.v > -1.35);
    for (let i = 0; i < 180; i++) advance(c, { ...idle, brake: 0.65 }, 0);
    assert.equal(c.v, 0);
    assert.ok(c.tyres.every((w) => w.omega === 0));
  }
});

test("Al frenar en giro lento el coche no vuelve a salir en sentido contrario", () => {
  for (const wet of [true, false])
    for (const direction of [1, -1]) {
      const c = vehicle(0, p);
      shift(c, direction, 0);
      c.v = direction * 0.96;
      c.side = direction * 0.36;
      c.spin = direction * 0.24;
      c.wheel = 0.52;
      for (let i = 0; i < 360; i++) {
        advance(c, { ...idle, brake: 1 }, 0, wet);
        assert.ok(direction * c.v >= -0.01);
      }
      assert.equal(c.v, 0);
      assert.equal(c.side, 0);
      assert.ok(c.dist < 0.21);
    }
});

test("La demostración manual sube y frena en rampas del 4 al 10,5 %", async () => {
  const { demonstrateHill } = await import("../core/academy.ts");
  for (const grade of [0.04, 0.045, 0.054, 0.06, 0.085, 0.105]) {
    const c = vehicle(1, p),
      u = { ...idle };
    for (let i = 1; i <= 11 * 120; i++) {
      demonstrateHill(c, u, i / 120, c.x);
      advance(c, u, grade);
      assert.ok(c.on && c.v >= 0);
      if (i < 2.75 * 120) assert.equal(c.dist, 0);
    }
    assert.ok(c.x >= 10 && c.x < 12 && u.hand && c.v === 0);
  }
});

test("Frenada a 60 km/h, rodadura y adherencia desigual por neumático", async () => {
  const { surfaces } = await import("../core/surface.ts");
  type Material = keyof typeof surfaces;
  const run = (left: Material, right: Material, wet: boolean, brake = 1) => {
    const c = vehicle(0, p);
    c.gear = 0;
    c.v = 60 / 3.6;
    const patches = [left, right, left, right].map((material) => ({
      material,
      height: 0,
    }));
    let spin = 0;
    for (let i = 0; i < 1200; i++) {
      advance(
        c,
        { ...idle, brake },
        { grade: 0, bank: 0, twist: 0, patches },
        wet,
      );
      if (i === 18) spin = c.spin;
      for (const [j, t] of c.tyres.entries()) {
        const surface = surfaces[patches[j].material];
        assert.equal(t.grip, wet ? surface.wet : surface.dry);
        assert.ok(Math.hypot(t.force, t.lateral) <= t.grip * t.load + 1e-5);
      }
      if (c.v === 0) break;
    }
    if (brake) assert.equal(c.v, 0);
    return { metres: c.dist, v: c.v, spin };
  };
  const rows = (Object.keys(surfaces) as Material[]).map((k) => {
    const dry = run(k, k, false),
      wet = run(k, k, true);
    assert.ok(dry.metres < wet.metres && dry.metres > 12 && wet.metres < 55);
    assert.ok(Math.abs(wet.spin) < 1e-7);
    return [k, +dry.metres.toFixed(2), +wet.metres.toFixed(2)];
  });
  console.log("60 km/h", rows);
  assert.ok(
    run("gravel", "gravel", false, 0).v < run("asphalt", "asphalt", false, 0).v,
  );
  const a = run("asphalt", "paint", true),
    b = run("paint", "asphalt", true);
  assert.ok(
    a.spin < -0.01 && b.spin > 0.01 && Math.abs(a.spin + b.spin) < 1e-6,
  );
  assert.ok(Math.abs(a.metres - b.metres) < 1e-6);
});

test("Reintentar una sesión anterior completa los resortes sin alterar las ruedas guardadas", async () => {
  const { vehicle, restoreVehicle, advance } =
    await import("../core/vehicle.ts");
  const original = vehicle(0, { x: 10, z: 12, yaw: 0.7 });
  original.v = 5;
  for (const t of original.tyres) {
    for (const key of [
      "roadRise",
      "sprung",
      "springSpeed",
      "vertical",
      "thump",
    ])
      Reflect.deleteProperty(t, key);
  }
  const before = JSON.stringify(original);
  const copy = restoreVehicle(original);
  advance(
    copy,
    { gas: 0.1, brake: 0, hand: false, clutch: 0, steer: 0.1 },
    0.02,
  );
  assert.equal(JSON.stringify(original), before);
  assert.ok(copy.v > 0 && Number.isFinite(copy.bodyRise));
  assert.ok(
    copy.tyres.every(
      (w) => Number.isFinite(w.load) && Number.isFinite(w.sprung),
    ),
  );
});
test("Respuesta lateral por distancia rodada y carga, también al cambiar el paso de integración", async () => {
  const { lateralLength, relaxLateral } = await import("../core/vehicle.ts");
  const speed = 60 / 3.6,
    load = 4000;
  const length = lateralLength(load, speed);
  assert.ok(Math.abs(length - 0.714) < 1e-10);
  for (const steps of [1, 6, 36]) {
    let f = 0;
    for (let i = 0; i < steps; i++)
      f = relaxLateral(f, 1000, load, speed, length / speed / steps);
    assert.ok(Math.abs(f - 1000 * (1 - Math.exp(-1))) < 1e-9);
  }
  assert.ok(
    relaxLateral(0, 1000, 2500, speed) > relaxLateral(0, 1000, 5000, speed),
  );
  assert.equal(
    relaxLateral(0, 1000, load, speed),
    relaxLateral(0, 1000, load, -speed),
  );
  assert.equal(relaxLateral(781, 0, load, 0), 0);
  assert.equal(relaxLateral(0, 710, load, 2), 710);
});
test("La pérdida súbita de adherencia o de apoyo limita la fuerza de deriva previa", () => {
  const c = vehicle(0, p);
  c.v = 17;
  c.side = 2;
  for (let i = 0; i < 10; i++) advance(c, idle, 0);
  const previous = c.tyres.map((t) => t.lateral);
  assert.ok(previous.some((f) => Math.abs(f) > 1100));
  const patches = Array.from({ length: 4 }, () => ({
    material: "paint" as const,
    height: 0.001,
  }));
  advance(c, idle, { grade: 0, bank: 0, twist: 0.043, patches }, true);
  for (const t of c.tyres)
    assert.ok(Math.hypot(t.lateral, t.force) <= t.load * t.grip + 1e-8);
});

test("Al perder apoyo, la rueda conserva su giro y vuelve a rodar con una reacción limitada", () => {
  for (const [i, s] of cars.entries()) {
    for (const sign of [-1, 1]) {
      const c = vehicle(i, p);
      c.gear = 0;
      c.v = sign * 11;
      c.dist = 5;
      for (const t of c.tyres) t.omega = c.v / s.wheel;
      const t = c.tyres[1];
      t.hub = t.sprung = 0.052;
      t.omega *= 0.96;
      const initial = t.omega;
      advance(c, idle, 0);
      assert.equal(t.load, 0);
      assert.equal(Math.abs(t.lateral), 0);
      assert.equal(Math.abs(t.force), 0);
      assert.ok(Math.abs(t.omega - initial) < 1e-9);
      advance(c, { ...idle, brake: 0.17 }, 0);
      assert.ok(
        !t.load && Math.abs(t.omega) < Math.abs(initial) && t.brakePower > 0,
      );
      let touch = false;
      for (let n = 0; n < 150; n++) {
        advance(c, idle, 0);
        if (!touch && t.load > 0) {
          touch = true;
          assert.ok(sign * t.force < 0);
        }
        assert.ok(Math.hypot(t.force, t.lateral) <= t.load * t.grip + 1e-7);
      }
      assert.ok(touch && Math.abs(t.slip) < 0.01);
    }
  }
});
test("El par mueve una rueda motriz suspendida sin empujar el coche por el aire", () => {
  const c = vehicle(
    cars.findIndex((s) => s.ev),
    p,
  );
  const s = cars[c.index];
  c.v = 10;
  c.dist = 10;
  c.gear = 1;
  for (const t of c.tyres) {
    t.omega = c.v / s.wheel;
    t.hub = t.sprung = 0.07;
  }
  const start = c.v;
  advance(c, { ...idle, gas: 1 }, 0);
  assert.ok(c.tyres.every((t) => !t.load && !t.force && !t.lateral));
  assert.ok(
    c.tyres.some((t) => t.driveTorque > 0 && t.omega * s.wheel > start),
  );
  assert.ok(c.v <= start);
});

test("Barra estabilizadora, relieve unilateral en cada eje y simetría en las doce carrocerías", () => {
  for (const [i, s] of cars.entries()) {
    for (const axle of [0, 2]) {
      const weight =
        s.mass * 9.81 * (axle === 0 ? s.staticFront : 1 - s.staticFront);
      const run = (side: number) => {
        const c = vehicle(i, p);
        c.dist = 5;
        c.on = false;
        c.gear = 0;
        let opposite = 0,
          roll = 0,
          impulse = 0;
        for (let n = 0; n < 800; n++) {
          const pulse = n < 20 ? 0.034 * Math.sin((n * Math.PI) / 20) ** 2 : 0;
          const patches = [0, 1, 2, 3].map((j) => {
            const rise = j === axle + side ? pulse : 0;
            return { rise, height: rise, material: "asphalt" as const };
          });
          advance(
            c,
            { ...idle, brake: 1, clutch: 1 },
            { grade: 0, bank: 0, twist: 0, patches },
          );
          opposite = Math.max(
            opposite,
            Math.abs(c.tyres[axle + 1 - side].sprung),
          );
          impulse +=
            (c.tyres[axle].load + c.tyres[axle + 1].load - weight) / 120;
          if (Math.abs(c.bodyRoll) > Math.abs(roll)) roll = c.bodyRoll;
          assert.ok(
            c.tyres.every((t) => t.load >= 0 && Number.isFinite(t.vertical)),
          );
          assert.equal(c.tyres[(axle + 2) % 4].sprung, 0);
        }
        assert.ok(Math.abs(impulse) < 0.00001 && Math.abs(c.bodyRise) < 1e-8);
        assert.ok(opposite > 0.002 && opposite < 0.003);
        return roll;
      };
      const a = run(0),
        b = run(1);
      assert.ok(Math.abs(a + b) < 1e-10 && Math.abs(a) > 0.006);
    }
  }
});
test("Una excitación idéntica en las dos ruedas carece de respuesta de balanceo", () => {
  for (const [i] of cars.entries()) {
    const c = vehicle(i, p);
    c.dist = 5;
    c.gear = 0;
    for (let n = 0; n < 400; n++) {
      const rise = n < 30 ? 0.051 * Math.sin((Math.PI * n) / 30) ** 2 : 0;
      const patches = [0, 1, 2, 3].map((j) => ({
        material: "asphalt" as const,
        height: j < 2 ? rise : 0,
        rise: j < 2 ? rise : 0,
      }));
      advance(
        c,
        { ...idle, brake: 1 },
        { grade: 0, bank: 0, twist: 0, patches },
      );
      assert.ok(Math.abs(c.bodyRoll) < 1e-12);
      assert.equal(c.tyres[0].load, c.tyres[1].load);
    }
  }
});
