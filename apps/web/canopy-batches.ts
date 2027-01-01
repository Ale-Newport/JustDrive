import type { Matrix4 } from "three";

// Partition dense tiles around the middle of the actual planting. A mirror
// or headlight seeing one end of the street need not submit every tree.
// Keep the original order inside each cell and the same index for a card's
// matrix, colour and position in the crown. Never split a tree at the seam.
export type Crown = {
  start: number;
  end: number;
  x: number;
  y: number;
  z: number;
  radius: number;
};
export function canopyBatches(
  cards: readonly Matrix4[],
  trees: readonly Crown[],
) {
  if (cards.length < 1024) return;
  let minX = Infinity,
    minZ = Infinity,
    maxX = -Infinity,
    maxZ = -Infinity;
  for (const { elements: e } of cards) {
    minX = Math.min(minX, e[12]);
    maxX = Math.max(maxX, e[12]);
    minZ = Math.min(minZ, e[14]);
    maxZ = Math.max(maxZ, e[14]);
  }
  const midX = maxX - minX >= 55 ? (minX + maxX) / 2 : Infinity;
  const midZ = maxZ - minZ >= 55 ? (minZ + maxZ) / 2 : Infinity;
  if (!Number.isFinite(midX) && !Number.isFinite(midZ)) return;
  const groups: number[][] = [[], [], [], []];
  let tree = 0;
  for (let i = 0; i < cards.length; i++) {
    while (tree < trees.length && i >= trees[tree].end) tree++;
    const stem = trees[tree];
    const inside = stem && i >= stem.start;
    const x = inside ? stem.x : cards[i].elements[12],
      z = inside ? stem.z : cards[i].elements[14];
    groups[Number(x >= midX) + 2 * Number(z >= midZ)].push(i);
  }
  // Fold a sparse corner into its closest populated neighbour. Do not
  // create a whole extra draw for a few shoots on one side of the line.
  for (let k = 0; k < 4; k++) {
    const ids = groups[k];
    if (!ids.length || ids.length >= 192) continue;
    const target = [k ^ 1, k ^ 2, k ^ 3].find((j) => groups[j].length >= 192)!;
    groups[target].push(...ids);
    groups[k] = [];
  }
  const batches = groups.filter((ids) => ids.length);
  if (batches.length > 1) return batches;
}
