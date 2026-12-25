import { net } from "../../tools/load-network.mjs";
import { writeFileSync } from "node:fs";
import { measured } from "../../core/pavements.ts";
import { width, lanes } from "../../core/network.ts";
const o = [];
const E = net.edges.length / 3;
for (let i = 1; i < E; i++) {
  const w = net.way(i);
  if (w[3] === 8 || w[3] > 13 || w[8] < 0) continue;
  const { a, b, yaw } = net.segment(i);
  o.push(
    [
      i,
      a.x,
      a.z,
      yaw,
      +net.len(i).toFixed(2),
      +width(w).toFixed(2),
      lanes(w),
      w[4],
      w[3],
      w[8],
      measured(net.point(i, 0.5)) ? 1 : 0,
      net.from(i),
      net.to(i),
      w[0],
      w[7],
      w[10],
    ].join(","),
  );
}
writeFileSync(".cache/orto/edges.csv", o.join("\n"));
console.log(o.length);
