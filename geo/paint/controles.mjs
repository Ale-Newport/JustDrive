// Controles con su calle: nodo, tipo, x, z, rumbo, ancho, carriles, sentido único, tipo de vía, zona medida.
import { net } from "../../tools/load-network.mjs";
import { writeFileSync } from "node:fs";
import { measured } from "../../core/pavements.ts";
import { width, lanes } from "../../core/network.ts";
const rows = [];
for (const [n, c] of net.controls) {
  if (!["crossing", "stop", "give_way", "traffic_signals"].includes(c[2]))
    continue;
  const p = net.node(n);
  const out = net.levels
    .around(n)
    .filter((j) => {
      const k = net.way(j)[3];
      return k < 14;
    })
    .sort((a, b) => net.way(a)[3] - net.way(b)[3] || net.len(b) - net.len(a));
  if (!out.length) continue;
  const e = out[0],
    w = net.way(e);
  rows.push({
    n,
    id: c[1],
    kind: c[2],
    sub: c[6],
    dir: c[4],
    date: c[5],
    x: p.x,
    z: p.z,
    yaw: net.segment(e).yaw,
    edge: e,
    w: width(w),
    lanes: lanes(w),
    one: w[4],
    type: w[3],
    st: w[8],
    deg: out.length,
    m: measured(p) ? 1 : 0,
    town: w[10],
  });
}
writeFileSync(".cache/orto/ctl.json", JSON.stringify(rows));
console.log(rows.length);
