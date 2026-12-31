import {
  sackPoint,
  sackLip,
  sackLane,
  sackKerbHeight,
  covers,
} from "../core/fondo-saco.ts";
import {
  diegoPoint,
  diegoFrame,
  diegoLane,
  diegoLip,
  diegoMarks,
  diegoSlab,
  diegoCars,
} from "../core/diego.ts";
import { cars } from "../core/vehicle.ts";
import { stairFit, bands } from "../core/patio-alto.json";
import { hillWalker } from "../core/hill-walker.ts";
import {
  courtPoint,
  hillPoint,
  flights,
  hillProfile,
} from "../core/graderio.ts";
import { northWalk } from "../core/norte-frame.ts";
import { at } from "../core/light-frame.ts";

// The corner numbers of Batch refer to the triangle stream. Recover
// its order without expanding a copy of every packed facade in the view.
export function corners(g, name) {
  const values = g?.getAttribute(name);
  if (!values || !g.index) return values;
  const ids = g.index.array;
  return {
    count: ids.length,
    getX: (i) => values.getX(ids[i]),
    getY: (i) => values.getY(ids[i]),
    getZ: (i) => values.getZ(ids[i]),
  };
}

// Intersect the actual sector geometry in world coordinates before
// the camera offset. Bin triangles to keep the sweep cheap on WebGL.
export function meshProbe(world, west, east, north, south, groundOnly = false) {
  const grid = new Map();
  for (const sector of world.sectors.values()) {
    sector.traverse((o) => {
      if (groundOnly && o.name !== "street-ground" && o.name !== "mall-ground")
        return;
      if (o.isInstancedMesh || !o.geometry) return;
      if (
        o.geometry.index &&
        !o.material.customProgramCacheKey?.().startsWith("facade-")
      )
        return;
      const p = corners(o.geometry, "position");
      if (!p) return;
      for (let i = 0; i < p.count; i += 3) {
        const a = p.getX(i),
          b = p.getZ(i);
        if (a < west - 28 || a > east + 12 || b < north - 12 || b > south + 12)
          continue;
        const u = p.getX(i + 1) - a,
          v = p.getZ(i + 1) - b,
          x = p.getX(i + 2) - a,
          z = p.getZ(i + 2) - b;
        const det = u * z - v * x;
        if (Math.abs(det) < 0.000001) continue;
        const h = p.getY(i);
        const tri = {
          a,
          b,
          u,
          v,
          x,
          z,
          h,
          du: p.getY(i + 1) - h,
          dx: p.getY(i + 2) - h,
          det,
        };
        for (
          let j = Math.floor(a + Math.min(0, x, u));
          j <= a + Math.max(0, x, u);
          j++
        )
          for (
            let k = Math.floor(b + Math.min(0, z, v));
            k <= b + Math.max(0, z, v);
            k++
          ) {
            if (j < west || j > east || k < north || k > south) continue;
            const key = j * 20000 + k;
            if (!grid.has(key)) grid.set(key, []);
            grid.get(key).push(tri);
          }
      }
    });
  }
  const samples = {},
    gaps = [],
    errors = {};
  function check({ x, z }, h, tag, limit = 0.026, maxRise = Infinity) {
    let top = -Infinity,
      hit;
    for (const t of grid.get(Math.floor(x) * 20000 + Math.floor(z)) ?? []) {
      if (
        Math.max(Math.abs(t.du), Math.abs(t.dx), Math.abs(t.du - t.dx)) >
        maxRise
      )
        continue;
      const l = ((x - t.a) * t.z - (z - t.b) * t.x) / t.det;
      const m = ((z - t.b) * t.u - (x - t.a) * t.v) / t.det;
      if (l >= -1e-5 && m >= -1e-5 && l + m <= 1.00001) {
        const y = t.h + l * t.du + m * t.dx;
        if (y < h + 1.92 && y > top) {
          top = y;
          hit = t;
        }
      }
    }
    samples[tag] = (samples[tag] ?? 0) + 1;
    const error = top - h;
    if (Math.abs(error) > limit && gaps.length < 15)
      gaps.push([tag, samples[tag], x, z, h, top, hit]);
    errors[tag] = Math.max(errors[tag] ?? 0, Math.abs(error));
    return top;
  }
  return { check, samples, gaps, errors };
}
import {
  paradaRow,
  paradaLane,
  paradaLip,
  paradaMarks,
  paradaCars,
} from "../core/parada.ts";
export function checkDiego(world, net, parada = false) {
  const station = parada ? paradaRow.u : 0;
  const lane = parada ? paradaLane : diegoLane;
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46208,
    46268,
    parada ? 10560 : 10636,
    10740,
  );
  const ground = (p) => net.height(p.x, p.z);
  for (let i = 0; i < (parada ? 279 : 369); i++) {
    const u = (parada ? 43.4 : -51.36) + i * 0.25;
    for (let side of [-1, 1]) {
      const p = lane(u, side);
      if (parada && side < 0) {
        const bus = paradaLane(u, side, true);
        for (const d of [-1.02, 0, 1.02]) {
          const x = at(0, d, bus);
          check(x, ground(x), "bus", 0.021);
        }
      }
      if (world.blocked(p, 2, 5))
        throw Error("Fachada en carril de Diego " + u);
      for (let d of [-1, -0.38, 0.21, 0.97]) {
        const x = at(0, d, p);
        check(x, ground(x), "lane", 0.021);
      }
    }
  }
  for (const {
    a: [x, z],
    b: [X, Z],
  } of parada ? paradaMarks : diegoMarks)
    for (let j = 1; j < 10; j++) {
      const c = j / 10;
      const p = diegoPoint(x + c * (X - x), z + c * (Z - z));
      check(p, ground(p) + 0.016, "ink", 0.0035);
    }
  for (let side of [-1, 1])
    for (let i = 0; i <= 42; i++)
      for (let j = 0; j < 14; j++) {
        const u = -2.1 + 0.1 * i,
          d = 0.047 + j * 0.108;
        const p = diegoPoint(
          station + u,
          (parada ? paradaLip : diegoLip)(station + u, side) + side * d,
        );
        check(p, ground(p) + diegoSlab(u, d), "drop", 0.018);
      }
  for (let p of parada ? paradaCars : diegoCars) {
    const spec = cars[p.index];
    if (world.blocked(p, spec.width, spec.length))
      throw Error("Coche dentro del edificio en Diego " + diegoFrame(p).u);
  }
  return { samples, errors, gaps };
}
export function checkHill(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46080,
    46230,
    10626,
    10724,
  );
  const { low, rise, pitch } = hillProfile(net);
  for (const f of flights)
    for (let i = 0; i < f.count; i++) {
      for (const d of [-0.65, 0, 0.65])
        for (const k of [0.1, 0.5, 0.9]) {
          const u = ((i + k) * f.run) / f.count;
          check(
            hillPoint(f.x + f.dx * u - d * f.dv, f.v + f.dv * u + d * f.dx),
            low + 0.148 + rise * (f.before + i + 1),
            "tread",
            0.006,
          );
        }
    }
  for (let i = 1; i < northWalk.length; i++) {
    const a = northWalk[i - 1],
      b = northWalk[i];
    for (const q of [-0.84, 0, 0.84]) {
      const start = at(0, q * a.stretch, a),
        end = at(0, q * b.stretch, b);
      const low = net.height(a.x, a.z),
        high = net.height(b.x, b.z);
      for (let j = 0; j < 90; j++) {
        const t = (j + 0.5) / 90;
        check(
          {
            x: start.x + (end.x - start.x) * t,
            z: start.z + (end.z - start.z) * t,
          },
          low + (high - low) * t + 0.148,
          "walk",
          0.039,
        );
      }
    }
  }
  let last = -1;
  for (let j = 0; j < 390; j++) {
    const p = hillWalker(net, (j + 0.5) * 0.49);
    if (p.progress < last) break;
    const foot = j % 2 ? p.stride.right : p.stride.left;
    check(
      at(foot.u, foot.q, p),
      net.height(p.x, p.z) + p.elevation + foot.h,
      "sole",
      0.005,
    );
    last = p.progress;
  }
  for (let u = 1.5; u < 39; u += 0.5)
    for (let q = -19; q < -1.6; q += 0.5)
      check(courtPoint(u, q), pitch, "pitch", 0.026);
  for (let u = 1.1; u < 28; u += 0.5)
    for (let q = -39.32; q < -21.76; q += 0.5)
      check(courtPoint(u, q), pitch, "basket", 0.023);
  const elevation = (p) => net.height(p.x, p.z);
  for (let u = 0.11; u < 72; u += 0.25)
    for (const d of [-0.87, 0, 0.87]) {
      const p = at(0, d, sackLane(u, -1));
      check(p, elevation(p), "aisle", 0.01);
    }
  for (const [x, z, r] of covers)
    for (let i = 0; i < 16; i++) {
      const p = sackPoint(
        x + 0.79 * r * Math.cos((i * Math.PI) / 8),
        z + 0.79 * r * Math.sin((i * Math.PI) / 8),
      );
      check(p, elevation(p) - 0.008, "cover", 0.006);
    }
  const curb = (u) => elevation(sackPoint(u, sackLip(u, 1))) + sackKerbHeight;
  for (let u = -11.89; u < 62; u += 0.25) {
    for (const d of [0.35, 1.14, 1.59])
      check(
        sackPoint(u, sackLip(u, 1) + d),
        curb(u) + 0.016 * d,
        "sidewalk",
        0.017,
      );
  }
  const base = curb(45) + 0.016 * (7.13 - sackLip(45, 1));
  const top = elevation(sackPoint(44.7, 15.1)) + 0.095;
  for (let j = 0; j < bands.length; j++)
    for (const d of [-1, 0, 1])
      for (const fraction of [0.19, 0.5, 0.81]) {
        const p = sackPoint(
          44.87 + d,
          stairFit[0] + (j - 1 + fraction) * stairFit[1],
        );
        check(
          p,
          base + ((top - base) * (j + 1)) / bands.length,
          "gardenSteps",
          0.006,
        );
      }

  return { samples, errors, gaps };
}
import { miniMarks, miniEast, miniWest, crossU } from "../core/mini.ts";
import { miniLane } from "../core/mini-lanes.ts";
import { paradaPaths } from "../core/transit.ts";
export function checkMini(world, net) {
  const { check, samples, gaps, errors } = meshProbe(
    world,
    46211,
    46293,
    10510,
    10595,
  );
  const ground = (p) => net.height(p.x, p.z);
  const road = (p, w, tag) => {
    if (world.blocked(p, 2 * w, 4.6))
      throw Error("Fachada en calzada " + JSON.stringify(diegoFrame(p)));
    for (const q of [-w, 0, w]) {
      const x = at(0, q, p);
      check(x, ground(x), tag, 0.021);
    }
  };
  for (const i of [56593, -56594, 56700, -188671])
    for (const next of net.choices(i)) {
      const lane = miniLane(i, next);
      for (const e of lane.edges)
        for (let s = 0.07; s < e.length; s += 0.225)
          road(e.position(s / e.length), 1, "lane");
    }
  for (const [i, l] of [
    [56595, 15],
    [-56595, 15],
    [56699, 15],
    [188672, 17],
    [-188672, 17],
  ]) {
    for (let d = 0.05; d < l; d += 0.215)
      road(
        net.point(
          i,
          i === 56595 || i === 188672 ? d / net.len(i) : 1 - d / net.len(i),
          true,
        ),
        0.97,
        "arm",
      );
  }
  const bus = paradaPaths(net)[0];
  const junction = bus.crossings.findIndex((c) => c.edge === -56595);
  if (junction < 0) throw Error("La línea 24 no pasa por la miniglorieta");
  for (
    let s = bus.crossings[junction].station - 13;
    s < bus.crossings[junction + 1].station;
    s += 0.2
  )
    road(bus.at(s), 1.02, "bus");
  for (const {
    a: [u, q],
    b: [U, Q],
  } of miniMarks)
    for (let k = 1; k < 10; k++) {
      const p = diegoPoint(u + ((U - u) * k) / 10, q + ((Q - q) * k) / 10);
      check(p, ground(p) + 0.016, "ink", 0.004);
    }
  for (const s of [-1, 1])
    for (let u = -2.95; u <= 2.96; u += 0.05)
      for (const d of [0.08, 0.32, 0.6, 0.81, 1.52, 1.92]) {
        const p = diegoPoint(
          crossU + u,
          s * ((s < 0 ? miniWest : miniEast) + d),
        );
        check(p, ground(p) + diegoSlab(u, d), "drop", 0.018);
      }
  return { samples, gaps, errors };
}
