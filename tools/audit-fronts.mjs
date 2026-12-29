// node --import tsx tools/audit-fronts.mjs
// Footprint matching only. The count is of directed sides, not houses
// visited or openings confirmed on site. Keep both sides of each join.
import assert from "node:assert/strict";
import { net, binary } from "../tests/network-fixture.ts";
import { cityBlocks } from "../core/ramblas.ts";
import { partyWalls, divideWall } from "../apps/web/party-walls.ts";

const city = net.palmas.city.additions;
const tiles = new Map();
const tile = (x, z) => {
  const k = x + "_" + z;
  if (!net.meta.files["tiles/" + k + ".gz"]) return [];
  if (!tiles.has(k)) {
    const rows = JSON.parse(new TextDecoder().decode(binary("tiles/" + k)));
    tiles.set(k, k === "45_10" ? cityBlocks(rows) : rows);
  }
  return tiles.get(k);
};
for (const [site, l, r, t, b] of [
  ["Hoya", 285, 288, 68, 72],
  ["Felo", 281, 284, 73, 76],
]) {
  let blocks = 0,
    partial = 0,
    metres = 0,
    runs = 0,
    split = 0,
    full = 0,
    maximumError = 0;
  for (let i = l; i <= r; i++)
    for (let j = t; j <= b; j++) {
      const k = i * 512 + j;
      const sources = [];
      for (let x = Math.floor((i - 1) * 0.16); x < (i + 2) * 0.16; x++)
        for (let z = Math.floor((j - 1) * 0.16); z < (j + 2) * 0.16; z++)
          sources.push(tile(x, z));
      const shared = partyWalls(city, k, sources);
      for (const [raw, s] of shared) {
        blocks++;
        full += s.size;
        if (!s.partial.size) continue;
        partial += s.partial.size;
        split++;
        for (const [side, spans] of s.partial) {
          const from = 1 + 2 * side,
            to = from + 2 < raw.length ? from + 2 : 1;
          const length =
            Math.hypot(raw[to] - raw[from], raw[to + 1] - raw[from + 1]) * 0.1;
          const parts = divideWall(
            { side, from: 0, to: length, house: 1 },
            spans,
          );
          let width = 0;
          for (const piece of parts) {
            assert.ok(piece.to > piece.from);
            maximumError = Math.max(maximumError, Math.abs(piece.from - width));
            width = piece.to;
            if (piece.solid) {
              metres += piece.to - piece.from;
              runs++;
            }
          }
          maximumError = Math.max(maximumError, Math.abs(width - length));
        }
      }
    }
  assert.ok(full && split && runs && maximumError < 0.0001);
  console.log(
    JSON.stringify({
      site,
      blocks,
      partial,
      split,
      runs,
      full,
      metres: +metres.toFixed(2),
      maximumError,
    }),
  );
}
