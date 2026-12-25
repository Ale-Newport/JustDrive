// Cada llegada a un cruce: posición, rumbo de los últimos metros, ancho y señal del mapa en los últimos 25 m.
import { net } from "../../tools/load-network.mjs";
import { writeFileSync } from "node:fs";
import { measured } from "../../core/pavements.ts";
import { width, lanes } from "../../core/network.ts";
import { armCount } from "../../core/crossroads.ts";
const main = (i) => {
    const k = net.way(i)[3];
    return k < 8 || (k > 8 && k < 14);
  },
  E = net.edges.length / 3,
  rows = [],
  arms = new Map();
for (let i = 1; i < E; i++)
  if (main(i))
    for (const n of [net.from(i), net.to(i)])
      arms.set(n, (arms.get(n) ?? 0) + 1);
for (let k = 1; k < E; k++)
  for (const e of net.way(k)[4] ? [k] : [k, -k]) {
    if (!main(e) || net.way(e)[8] < 0) continue;
    const n = net.to(e);
    if ((arms.get(n) ?? 0) < 3) continue;
    // recorre hacia atrás 25 m sin pasar otro cruce
    let j = e,
      back = 0,
      ctl = null,
      at = 0;
    const pts = [net.node(n)];
    for (let s = 0; s < 8 && back < 25; s++) {
      const c = net.controls.get(s ? net.to(j) : n);
      if (
        c &&
        !((c[4] === "forward" && j < 0) || (c[4] === "backward" && j > 0)) &&
        ["stop", "give_way", "traffic_signals"].includes(c[2]) &&
        !ctl
      ) {
        ctl = c;
        at = back;
      }
      back += net.len(j);
      pts.push(net.node(net.from(j)));
      if ((arms.get(net.from(j)) ?? 0) !== 2) break;
      let p = 0;
      for (const q of net.levels.around(net.from(j)))
        if (
          Math.abs(q) !== Math.abs(j) &&
          main(q) &&
          (!net.way(q)[4] || q < 0 || true)
        ) {
          p = -q;
        }
      if (!p) break;
      j = p;
    }
    const P = (d) => {
      let r = d;
      for (let s = 1; s < pts.length; s++) {
        const l = Math.hypot(pts[s].x - pts[s - 1].x, pts[s].z - pts[s - 1].z);
        if (r <= l || s === pts.length - 1) {
          const t = l ? r / l : 0;
          return {
            x: pts[s - 1].x + (pts[s].x - pts[s - 1].x) * t,
            z: pts[s - 1].z + (pts[s].z - pts[s - 1].z) * t,
          };
        }
        r -= l;
      }
    };
    const b = Math.min(back, 11),
      q = P(b),
      p = P(Math.min(2, b / 2)),
      w = net.way(e);
    if (back < 5) continue;
    rows.push(
      [
        e,
        n,
        p.x,
        p.z,
        Math.atan2(p.z - q.z, p.x - q.x),
        Math.min(2, b / 2),
        back,
        width(w),
        w[4],
        w[3],
        ctl ? { stop: 1, give_way: 2, traffic_signals: 3 }[ctl[2]] : 0,
        at,
        ctl ? ctl[0] : 0,
        measured(net.node(n)) ? 1 : 0,
        arms.get(n),
        w[9] ? 1 : 0,
      ]
        .map((v) => +(+v).toFixed(3))
        .join(","),
    );
  }
writeFileSync(".cache/orto/llegadas.csv", rows.join("\n"));
const c = {};
for (const r of rows) {
  const k = r.split(",")[10];
  c[k] = (c[k] || 0) + 1;
}
console.log(rows.length, c);
