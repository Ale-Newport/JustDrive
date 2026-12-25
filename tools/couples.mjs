// Widths of the two carriageways of a divided street. The map draws them side
// by side with an estimated width, and on some streets they overlapped. Each
// one keeps the share that fits between the two axes.
// Run it before tools/alignment.mjs. Usage: node --import tsx tools/couples.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
process.env.JD_PLAIN = "1";
const { net } = await import("../tests/network-fixture.ts");
const { lanes, width } = await import("../core/network.ts");
const { measured } = await import("../core/pavements.ts");
// Start again from the widths of the map.
for (const [k, w] of net.wide) net.data.roads[k][6] = w;
const file = "core/couples.json",
  total = net.edges.length / 3,
  found = new Map(),
  row = (i) => net.edges[(Math.abs(i) - 1) * 3 + 2],
  divided = (i) => {
    const r = net.way(i);
    return r[4] && !r[9] && r[3] < 14 && net.len(i) > 0.5;
  };
for (let i = 1; i <= total; i++) {
  if (!divided(i)) continue;
  const l = net.len(i),
    half = width(net.way(i)) / 2,
    n = Math.max(1, Math.round(l / 6));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n,
      m = net.point(i, t);
    if (measured(m) || net.halves(i, t * l) !== undefined) continue;
    const [c, s] = [Math.cos(m.yaw), Math.sin(m.yaw)];
    for (const j of net.near(m.x, m.z, 18)) {
      if (j === i || !divided(j)) continue;
      const { yaw, a } = net.segment(j);
      if (Math.cos(yaw - m.yaw) > -0.96 || net.way(i)[8] !== net.way(j)[8])
        continue;
      const u = (m.x - a.x) * Math.cos(yaw) + (m.z - a.z) * Math.sin(yaw);
      if (u < 0 || u > net.len(j)) continue;
      const p = net.point(j, u / net.len(j)),
        apart = Math.abs((p.z - m.z) * c - (p.x - m.x) * s),
        other = width(net.way(j)) / 2;
      if (apart < 2.7 || half + other - apart < 0.4) continue;
      const key = row(i);
      if (!found.has(key)) found.set(key, []);
      found.get(key).push([(apart - 0.15) / (half + other), l / n]);
    }
  }
}
const widths = [];
for (const [key, list] of [...found].sort(([a], [b]) => a - b)) {
  const r = net.data.roads[key],
    metres = list.reduce((s, [, l]) => s + l, 0);
  if (metres < 8) continue;
  // The narrowest places are the ends of the island between both.
  list.sort(([a], [b]) => a - b);
  let sum = 0;
  const share = list.find(([, l]) => (sum += l) >= metres * 0.3)[0],
    fit = Math.max(width(r) * share, lanes(r) * 2.7, 3);
  if (width(r) - fit > 0.2) widths.push(key, Math.round(fit * 10));
}
const text = JSON.stringify({ widths }) + "\n";
console.log(`${widths.length / 2} calzadas`);
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8") !== text) {
    console.error("core/couples.json no está al día");
    process.exitCode = 1;
  }
} else writeFileSync(file, text);
