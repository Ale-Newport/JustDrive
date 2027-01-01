import type { Network } from "./network.ts";
import { onTurn } from "./crossroads.ts";
import {
  approachLink,
  guillermoEntry,
  guillermoExit,
  guillermoLink,
} from "./guillermo-exit.ts";

// Ordinary turns near the GC-23 and Carretera de los Tarahales.
// Keep the signed pair. A through car on the same road has its own lane.
const turns = new Map([
  [-18796, 62461], // Alfredo Martín Reyes to Enrique Sánchez
  [76465, 18797], // Diego Vega Sarmiento to Alfredo Martín Reyes
  [132410, -24470], // Ceros to Carretera de los Tarahales
  [76392, -24462], // Isaac Newton to Carretera de los Tarahales
  [215912, 229180], // two lanes to one on the slip road
]);
const ends = new Set(turns.values());
export function transferBend(i: number) {
  return guillermoLink(i) || turns.has(i) || ends.has(i);
}
export function approachFrom(i: number, prev: number) {
  return (i === 228927 && prev === 19713) || turns.get(prev) === i
    ? prev
    : undefined;
}

export function scheduledBend(
  net: Network,
  edges: number[],
  leg: number,
  t: number,
) {
  const i = edges[leg],
    n = edges.length,
    prev = edges[(leg + n - 1) % n];
  if (approachLink(i)) return guillermoEntry(net, i, t, prev);
  if (guillermoLink(i)) {
    if (i > 0 && edges[(leg + 21759 - i) % n] !== -19713) return;
    return guillermoExit(net, i, t);
  }
  const next = edges[(leg + 1) % n];
  return onTurn(
    net,
    approachFrom(i, prev) ?? 0,
    i,
    turns.get(i) === next ? next : 0,
    t,
  );
}
