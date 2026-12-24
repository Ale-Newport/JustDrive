import * as T from "three";
import {
  archPart,
  residences,
  avenueResidence,
} from "../../core/archivero-blocks.ts";
import type { Network } from "../../core/network.ts";
import type { Batch, V } from "./world.ts";
import { wells } from "./segura.ts";

// Ground slopes by several metres across a building. Use the same high
// corner as the distant mesh, and carry the plinth down to the downhill end.
function roofLevel(net: Network, row: number[]) {
  let high = -Infinity;
  for (let j = 1; j < row.length; j += 2)
    high = Math.max(high, net.height(row[j] / 10, row[j + 1] / 10));
  return high + row[0] / 10;
}
function party(net: Network, h: number, a: T.Vector2, d: T.Vector2) {
  if (!h) return;
  for (const { raw } of residences) {
    if (raw[0] !== h) continue;
    for (let j = 1; j < raw.length; j += 2) {
      const next = j + 2 < raw.length ? j + 2 : 1;
      if (
        raw[j] / 10 === d.x &&
        raw[j + 1] / 10 === d.y &&
        raw[next] / 10 === a.x &&
        raw[next + 1] / 10 === a.y
      )
        return roofLevel(net, raw);
    }
  }
}

export function archResidence(
  b: Batch,
  row: number[],
  net: Network,
  near: boolean,
) {
  const part = archPart(row);
  if (!part) return false;
  const exterior: T.Vector2[] = [];
  for (let i = 1; i < row.length; i += 2)
    exterior.push(new T.Vector2(row[i] / 10, row[i + 1] / 10));
  const cuts = wells(row);
  const contours = [exterior, ...cuts];
  const roof = roofLevel(net, row);
  const faces = T.ShapeUtils.triangulateShape(exterior, cuts);
  const vertices = contours.flat().map((p) => [p.x, roof, p.y] as V);
  // Flight brightness controls only the relative contrast. Façade finishes,
  // fenestration and parapet dimensions are generated, not survey attributes.
  const light = part.light[0]?.[1] ?? 78;
  const level = Math.round(Math.max(38, Math.min(96, light)));
  const finish = (level - 4) * 0x10000 + (level - 2) * 0x100 + level + 1;
  if (near)
    for (const [x, z] of part.spots) {
      // Compact screened shafts in the positions of bright isolated marks.
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      const p = (j: number, w: number, h: number): V => [
        x + corners[j % 4][0] * w,
        roof + h,
        z + corners[j % 4][1] * w,
      ];
      for (let i = 0; i < 4; i++) {
        b.quad(
          p(i, 0.201, 0),
          p(i, 0.201, 0.69),
          p(i + 1, 0.201, 0.69),
          p(i + 1, 0.201, 0),
          0xb9afa1,
        );
        b.quad(
          p(i, 0.164, 0.69),
          p(i, 0.164, 0.84),
          p(i + 1, 0.164, 0.84),
          p(i + 1, 0.164, 0.69),
          0x363637,
        );
        b.quad(
          p(i, 0.25, 0.84),
          p(i, 0.25, 0.92),
          p(i + 1, 0.25, 0.92),
          p(i + 1, 0.25, 0.84),
          0xcac1b1,
        );
      }
      b.quad(
        p(3, 0.25, 0.92),
        p(2, 0.25, 0.92),
        p(1, 0.25, 0.92),
        p(0, 0.25, 0.92),
        0xf4eddf,
      );
    }
  for (const [a, d, c] of faces)
    b.tri(vertices[a], vertices[c], vertices[d], finish);
  const n = row[0] / 31,
    base = roof - n * 3.1,
    seed = row[1] + row[2];
  const avenue = avenueResidence(part);
  const render = (
    avenue ? [0xf4edda, 0xe9ddc9, 0xeee7d7] : [0xe9dfca, 0xe6d4bb, 0xddd6cc]
  )[seed % 3];
  const trim = (
    avenue ? [0x879594, 0x7d9696, 0x889997] : [0xa76b52, 0xa98162, 0x987062]
  )[seed % 3];
  for (const ring of contours) {
    const inner = ring !== exterior;
    for (const [i, a] of ring.entries()) {
      const d = ring[(i + 1) % ring.length],
        span = a.distanceTo(d);
      if (span < 0.001) continue;
      const neighbour = inner ? undefined : party(net, part.shared[i], a, d);
      if (neighbour !== undefined && neighbour >= roof - 0.005) continue;
      const dx = (d.x - a.x) / span,
        dz = (d.y - a.y) / span;
      const at = (u: number, y: number, r: number): V => [
        a.x + dx * u + dz * r,
        y,
        a.y + dz * u - dx * r,
      ];
      const panel = (
        l: number,
        r: number,
        y: number,
        Y: number,
        o: number,
        col: number,
      ) => b.quad(at(l, y, o), at(l, Y, o), at(r, Y, o), at(r, y, o), col);
      const ledge = (
        l: number,
        r: number,
        y: number,
        t: number,
        w: number,
        col: number,
      ) => {
        panel(l, r, y - t, y, w, col);
        b.quad(
          at(l, y, w),
          at(r, y, w),
          at(r, y, -0.015),
          at(l, y, -0.015),
          col,
        );
        for (const u of [l, r])
          b.quad(
            at(u, y - t, 0),
            at(u, y - t, w),
            at(u, y, w),
            at(u, y, 0),
            col,
          );
      };
      const floor =
        neighbour ??
        Math.min(net.height(a.x, a.y), net.height(d.x, d.y), base) - 2;
      panel(0, span, floor, roof, 0, inner ? 0xb7afa4 : render);
      if (near) {
        panel(
          0,
          span,
          roof - 0.15,
          roof + 0.31,
          0.036,
          inner ? 0xc0b4a1 : 0xeee7d9,
        );
        panel(0, span, roof, roof + 0.31, -0.128, 0x8c7c70);
        b.quad(
          at(0, roof + 0.31, 0.036),
          at(span, roof + 0.31, 0.036),
          at(span, roof + 0.31, -0.128),
          at(0, roof + 0.31, -0.128),
          0xf3ebdb,
        );
      }
      if (neighbour !== undefined || (part.shared[i] && !inner)) continue;
      panel(0, span, floor, base + 0.47, 0.018, inner ? 0x80776d : 0x877b70);
      if (n <= 2 || span < 2) continue;
      const bays = Math.max(1, Math.floor(span / (inner ? 3.9 : 2.86))),
        pitch = span / bays;
      const balcony = near && !inner && span > 12;
      const door = !inner && span > 8 ? Math.floor(bays * 0.48) : -1;
      if (!inner && near) {
        // Break up the exposed downhill retaining wall into staggered
        // masonry courses. The door sill follows the street grade.
        const stones = Math.ceil(span / 1.76);
        for (let l = 0; l < 12; l++) {
          const top = base + 0.46 - l * 0.57;
          if (top < floor) break;
          for (let m = 0; m < stones + (l % 2); m++) {
            const start = ((m - 0.5 * (l % 2)) * span) / stones;
            const left = Math.max(0, start),
              right = Math.min(span, start + span / stones);
            const mid = (left + right) * 0.5;
            if (top < net.height(a.x + dx * mid, a.y + dz * mid) - 0.4)
              continue;
            panel(
              left + 0.012,
              right - 0.012,
              top - 0.548,
              top,
              0.04,
              [0x9c9284, 0xa79d90, 0xa59c90, 0xa0988a, 0xaaa090][
                (m * 3 + l + l * m + seed) % 5
              ],
            );
          }
        }
        panel(0, span, base + 0.46, base + 0.59, 0.05, 0xb7a58d);
        for (let j = 0; j < bays; j += 3) {
          const u = pitch * j;
          panel(
            u,
            Math.min(span, u + pitch),
            base + 0.59,
            roof - 0.17,
            0.022,
            trim,
          );
        }
      }
      for (let j = 0; j < bays; j++) {
        const u = (j + 0.5) * pitch;
        const street = net.height(a.x + dx * u, a.y + dz * u) + 0.14;
        if (near && !inner && j !== door && street < base - 0.67) {
          const y = base - 0.38;
          panel(u - 0.62, u + 0.62, y, y + 0.54, 0.062, 0x3e3936);
          for (let h = 0; h < 5; h++)
            panel(
              u - 0.59,
              u + 0.59,
              y + 0.09 + h * 0.09,
              y + 0.124 + h * 0.09,
              0.089,
              0x9a9289,
            );
        }
        if (j === door) {
          panel(
            u - 1.19,
            u + 1.19,
            street - 0.48,
            street + 2.67,
            0.086,
            0x48433e,
          );
          for (const side of [-0.47, 0.47]) {
            panel(
              u + side - 0.425,
              u + side + 0.425,
              street + 0.14,
              street + 2.34,
              0.115,
              0x26373a,
            );
            if (near)
              panel(
                u + side - 0.024,
                u + side + 0.024,
                street + 0.77,
                street + 1.32,
                0.16,
                0xddcdb3,
              );
          }
          if (near)
            ledge(u - 1.47, u + 1.47, street + 2.78, 0.16, 0.71, 0xe3d9c8);
        }
        for (let level = 0; level < n; level++) {
          const patio = balcony && level > 0 && j % 3 === 1;
          const y = base + level * 3.1 + (patio ? 0.14 : 0.81),
            Y = base + level * 3.1 + 2.43;
          if (j === door && y < street + 2.8) continue;
          const k = (i * 167 + j * 227 + level * 59 + seed) % 101;
          const w = Math.min(pitch * 0.36, patio ? 1.12 : 0.811);
          const color = [0x30414a, 0x4c6069, 0x3c5156, 0x56676a, 0x384950][
            k % 5
          ];
          panel(u - w, u + w, y - 0.08, Y + 0.09, 0.046, 0x463d38);
          const idx = b.xyz.length;
          panel(u - w + 0.085, u + w - 0.085, y, Y, 0.068, color);
          if (!inner && b.xyz.length - idx === 18) b.glazing.pane(idx, dx, dz);
          if (!near || inner) continue;
          panel(u - 0.033, u + 0.033, y, Y, 0.09, 0xcac9be);
          const drop = k < 20 ? 1.21 : k < 43 ? 0.52 : 0.136;
          panel(u - w + 0.07, u + w - 0.07, Y - drop, Y, 0.104, 0xd4cab8);
          panel(
            u - w + 0.07,
            u + w - 0.07,
            Y - drop,
            Y - drop + 0.047,
            0.116,
            0x736b60,
          );
          if (patio) {
            const l = u - w - 0.23,
              r = u + w + 0.23;
            ledge(l, r, y, 0.158, 0.68, 0xe2d6c3);
            panel(l, r, y + 0.04, y + 0.52, 0.651, 0xb7aba0);
            for (const h of [0.59, 0.81, 1.04])
              panel(l, r, y + h, y + h + 0.038, 0.65, 0x474647);
            for (const z of [l, u, r])
              panel(z - 0.022, z + 0.022, y, y + 1.078, 0.664, 0x494848);
            for (const z of [l, r])
              b.quad(
                at(z, y, 0),
                at(z, y, 0.65),
                at(z, y + 1.06, 0.65),
                at(z, y + 1.06, 0),
                0xc4baa6,
              );
          } else
            ledge(u - w - 0.08, u + w + 0.08, y - 0.04, 0.087, 0.17, 0xe8dfce);
        }
      }
    }
  }
  return true;
}

// Interpret the planted courtyards and connecting paths of the latest
// flight in the same 10 cm grid as the independent roof survey.
export function archCourts(
  b: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
) {
  const sheet = (
    a: number[],
    d: number[],
    c: number[],
    e: number[],
    cols: number,
    rows: number,
    h: number,
    tones: number[],
  ) => {
    const mix = (t: number, s: number) =>
      [0, 1].map(
        (k) =>
          (1 - s) * ((1 - t) * a[k] + t * d[k]) +
          s * ((1 - t) * e[k] + t * c[k]),
      );
    const point = (i: number, j: number): V => {
      const [u, q] = mix(i / cols, j / rows);
      const x = 45720 + u / 10,
        z = 10260 + q / 10;
      return [x, net.height(x, z) + h, z];
    };
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const [u, q] = mix((i + 0.5) / cols, (j + 0.5) / rows);
        if (!inside(45720 + u / 10, 10260 + q / 10)) continue;
        b.quad(
          point(i, j),
          point(i, j + 1),
          point(i + 1, j + 1),
          point(i + 1, j),
          tones[(i * 3 + j * 11 + ((i * j) % 7)) % tones.length],
        );
      }
  };
  const paving = [0xbba99c, 0xc0ad9f, 0xbca99b, 0xb8a799, 0xbfad9e];
  const turf = [0x69723f, 0x646e40, 0x636e3d, 0x646f3f, 0x687340];
  sheet(
    [134, 1544],
    [1339, 1670],
    [1306, 1932],
    [91, 1797],
    81,
    17,
    0.115,
    paving,
  );
  sheet(
    [227, 1206],
    [675, 1275],
    [639, 1589],
    [198, 1559],
    28,
    21,
    0.089,
    paving,
  );
  sheet(
    [530, 806],
    [735, 975],
    [660, 1527],
    [421, 1224],
    14,
    34,
    0.097,
    paving,
  );
  sheet([519, 819], [669, 959], [583, 1322], [453, 1243], 10, 26, 0.136, turf);
  sheet(
    [879, 1107],
    [1246, 1418],
    [925, 1587],
    [837, 1500],
    17,
    16,
    0.102,
    paving,
  );
  sheet(
    [958, 1173],
    [1171, 1361],
    [990, 1447],
    [938, 1298],
    12,
    14,
    0.143,
    turf,
  );
  sheet(
    [352, 648],
    [1335, 1500],
    [1304, 1539],
    [329, 687],
    108,
    4,
    0.157,
    paving,
  );
}
