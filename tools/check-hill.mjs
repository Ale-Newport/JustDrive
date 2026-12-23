import {
  sackPoint,
  sackLip,
  sackLane,
  sackKerbHeight,
  covers,
} from "../core/fondo-saco.ts";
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

// Intersect the actual sector geometry in world coordinates before
// the camera offset. Bin triangles to keep the sweep cheap on WebGL.
export function checkHill(world, net) {
  const grid = new Map();
  for (const sector of world.sectors.values()) {
    sector.traverse((o) => {
      const p = o.geometry?.getAttribute("position");
      if (!p || o.geometry.index || o.isInstancedMesh) return;
      for (let i = 0; i < p.count; i += 3) {
        const a = p.getX(i),
          b = p.getZ(i);
        if (a < 46052 || a > 46232 || b < 10617 || b > 10728) continue;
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
            if (j < 46080 || j > 46230 || k < 10626 || k > 10724) continue;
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
  function check({ x, z }, h, tag, limit = 0.026) {
    let top = -Infinity,
      hit;
    for (const t of grid.get(Math.floor(x) * 20000 + Math.floor(z)) ?? []) {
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
  }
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
