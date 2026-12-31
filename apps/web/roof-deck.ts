import * as T from "three";
import deck from "./deck.json";
import { glassFaces } from "./glass-faces.ts";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

export function roofDeck(
  b: Batch,
  group: T.Group,
  top: number,
  detail: boolean,
) {
  const c = Math.cos(deck.angle),
    s = Math.sin(deck.angle);
  const pos = (u: number, q: number, h: number): V => [
    deck.x + c * q - s * u,
    top + h,
    deck.z + s * q + c * u,
  ];
  const glass: number[] = [];
  const steel = 0x323d42,
    trim = 0xd4d8d1,
    white = 0xecebdd;
  for (const [index, court] of deck.courts.entries()) {
    const f = (u: number, q: number, h = 0.17): V =>
      court.transverse
        ? pos(court.u - q, court.q + u, h)
        : pos(court.u + u, court.q + q, h);
    const beam = (a: V, d: V, w = 0.07, h = 0.08, color = steel) =>
      member(b, a, d, w, h, color);
    // Two courts bridge the upper setback. Extend their floor to the storey
    // beneath so the frame is supported even when viewed from the avenue.
    const height = index >= 4 ? 5.12 : 0.14;
    beam(
      f(-10.07, 0, 0.135 - height / 2),
      f(10.07, 0, 0.135 - height / 2),
      10.14,
      height,
      0x93989b,
    );
    for (let i = 0; i < 10; i++) {
      const u = 2 * i - 10;
      b.quad(
        f(u, -5),
        f(u + 2, -5),
        f(u + 2, 5),
        f(u, 5),
        index === 3
          ? i % 2
            ? 0x4879a9
            : 0x507fae
          : i % 2
            ? 0x51775c
            : 0x577d62,
      );
    }
    for (const sign of [-1, 1]) {
      const end = sign * 10,
        side = sign * 5;
      beam(f(end, -5, 3.21), f(end, 5, 3.21));
      beam(f(end, -5, 4.2), f(end, 5, 4.2));
      beam(f(-10, side, 3.21), f(10, side, 3.21));
      beam(f(-10, side, 0.24), f(10, side, 0.24));
      beam(f(sign * 7, -5, 0.195), f(sign * 7, 5, 0.195), 0.064, 0.023, white);
      for (let i = -5; i <= 5; i += detail ? 2 : 5)
        beam(f(end, i), f(end, i, 4.24));
      for (let i = -8; i <= 8; i += detail ? 2 : 4)
        beam(f(i, side), f(i, side, Math.abs(i) === 8 ? 4.22 : 3.2));
      beam(f(end, side, 4.2), f(end * 0.8, side, 4.2));
      for (const light of [-7, 7]) {
        beam(f(light, side), f(light, side, 5.48), 0.112, 0.105);
        beam(
          f(light - 0.38, side, 5.45),
          f(light + 0.38, side, 5.45),
          0.51,
          0.22,
        );
        beam(
          f(light - 0.35, side, 5.33),
          f(light + 0.35, side, 5.33),
          0.47,
          0.05,
          white,
        );
      }
      if (detail) {
        const pane = (a: V, d: V, high: V, low: V) =>
          glass.push(...a, ...d, ...high, ...a, ...high, ...low);
        pane(f(end, -5), f(end, 5), f(end, 5, 3.2), f(end, -5, 3.2));
        pane(
          f(end, side),
          f(0.6 * end, side),
          f(0.6 * end, side, 3.2),
          f(end, side, 3.2),
        );
      }
    }
    beam(f(-7.2, 0, 0.195), f(7.2, 0, 0.195), 0.065, 0.024, white);
    for (const sign of [-1, 1]) {
      beam(f(0, 0, 1.05), f(0, 5 * sign, 1.09), 0.048, 0.059, white);
      if (detail)
        for (let y = 0.26; y < 1.01; y += 0.097)
          beam(f(0, 0, y), f(0, 5 * sign, y + 0.04), 0.023, 0.024);
    }
  }
  if (glass.length) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(glass, 3));
    g.computeVertexNormals();
    const mesh = new T.Mesh(
      g,
      new T.MeshPhongMaterial({
        color: 0x83a4b4,
        specular: 0xadbcc3,
        shininess: 54,
        transparent: true,
        opacity: 0.27,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    mesh.name = "Pistas · Siete Palmas";
    group.add(...glassFaces(mesh));
  }
  // Skylight bands, solar plant and service equipment inferred from the
  // visible roof pattern. Individual modules and vents are illustrative.
  for (const [start, finish] of [
    [-43, -34],
    [-33, -1],
    [4, 25],
  ]) {
    member(b, pos(start, -12, 0.32), pos(finish, -12, 0.32), 10.26, 0.62, trim);
    for (let k = 0; k < 6; k++) {
      const q = -16.95 + 1.66 * k;
      const h = (x: number) => 0.67 + 0.12 * Math.min(x, 6 - x);
      b.quad(
        pos(start, q, h(k)),
        pos(finish, q, h(k)),
        pos(finish, q + 1.58, h(k + 1)),
        pos(start, q + 1.58, h(k + 1)),
        0x4a697e,
      );
      if (detail)
        for (let u = start; u <= finish; u += 2.45)
          member(
            b,
            pos(u, q, h(k)),
            pos(u, q + 1.64, h(k + 1)),
            0.063,
            0.06,
            trim,
          );
    }
  }
  for (const [start, finish, lo, hi] of [
    [-28, 32, -49, -29],
    [34, 60, -50, -21],
    [34, 47, -20, -9],
  ]) {
    for (let u = start; u < finish - 2; u += 2.4)
      for (let q = lo; q < hi - 1.6; q += 1.75) {
        if (u > -5 && u < 5 && q > -41) continue;
        if (
          Math.floor((u - start) / 2.4) % 6 === 1 &&
          Math.floor((q - lo) / 1.75) % 5 === 1
        ) {
          member(
            b,
            pos(u, q + 0.8, 0.38),
            pos(u + 2, q + 0.8, 0.38),
            1.58,
            0.75,
            trim,
          );
          continue;
        }
        b.quad(
          pos(u, q, 0.69),
          pos(u + 2.18, q, 0.22),
          pos(u + 2.18, q + 1.68, 0.22),
          pos(u, q + 1.68, 0.69),
          0x293848,
        );
        if (detail)
          b.quad(
            pos(u, q, 0.7),
            pos(u + 0.06, q, 0.688),
            pos(u + 0.06, q + 1.68, 0.688),
            pos(u, q + 1.68, 0.7),
            0x98a1a1,
          );
      }
  }
  for (let q = -49; q <= -34; q += 5) {
    member(b, pos(-38, q, 1.06), pos(-31, q, 1.06), 4, 2.1, 0xa9a89f);
    for (const u of [-36, -33]) {
      member(
        b,
        pos(u - 1.2, q, 2.17),
        pos(u + 1.2, q, 2.17),
        2.52,
        0.13,
        steel,
      );
      if (detail)
        for (let j = -5; j <= 5; j++)
          member(
            b,
            pos(u - 1.19, q + 0.215 * j, 2.24),
            pos(u + 1.19, q + 0.215 * j, 2.24),
            0.076,
            0.054,
            0x8c9696,
          );
    }
  }
}
