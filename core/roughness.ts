import type { Network, Point } from "./network.ts";

// Steps and bumps of a carriageway. A point is compared with the plane that
// fits the road best from 1.5 to 4.5 m before and after it, so slopes and
// turns do not count. Speed humps are not part of the road here.

// Edges that follow each other without a turn, some metres ahead.
function ahead(net: Network, i: number) {
  const res: number[] = [];
  for (let left = 5.5, at = i; left > 0 && res.length < 12;) {
    const { yaw } = net.segment(at);
    let next = 0,
      best = 0.5;
    for (const j of net.levels!.around(net.to(at))) {
      const way = net.way(j);
      if (j === -at || (way[4] && j < 0) || way[3] > 13) continue;
      const c = Math.cos(net.segment(j).yaw - yaw);
      if (c > best) {
        best = c;
        next = j;
      }
    }
    if (!next) break;
    res.push(next);
    left -= net.len(next);
    at = next;
  }
  return res;
}
// Metres that one lane climbs per metre out of its plane, the most that it
// leaves that plane, and where.
export function roughness(net: Network, i: number) {
  const points: (Point & { h: number; own: boolean })[] = [],
    s: number[] = [];
  const back = ahead(net, -i)
    .map((j) => -j)
    .reverse();
  for (const e of [...back, i, ...ahead(net, i)]) {
    const n = Math.max(1, Math.round(net.len(e) / 0.5));
    for (let k = 0; k <= n; k++) {
      const { x, z } = net.point(e, k / n, true),
        last = points.at(-1),
        d = last ? Math.hypot(x - last.x, z - last.z) : 0;
      if (last && d < 0.12) continue;
      const h = net.roadHeight({ x, z }, Math.abs(e));
      points.push({ x, z, h, own: e === i });
      s.push(last ? s.at(-1)! + d : 0);
    }
  }
  const res = { step: 0, bump: 0, x: 0, z: 0 };
  for (let k = 1; k < points.length - 1; k++) {
    const o = points[k];
    if (!o.own) continue;
    const list: typeof points = [];
    let before = 0,
      after = 0;
    for (let j = k - 1; j >= 0 && s[k] - s[j] <= 4.5; j--)
      if (s[k] - s[j] >= 1.5) {
        list.push(points[j]);
        before = s[k] - s[j];
      }
    for (let j = k + 1; j < points.length && s[j] - s[k] <= 4.5; j++)
      if (s[j] - s[k] >= 1.5) {
        list.push(points[j]);
        after = s[j] - s[k];
      }
    if (before < 3 || after < 3) continue;
    const mean = (f: (p: (typeof points)[0]) => number) =>
        list.reduce((v, p) => v + f(p), 0) / list.length,
      mx = mean((p) => p.x - o.x),
      mz = mean((p) => p.z - o.z),
      mh = mean((p) => p.h - o.h);
    let a = 0,
      b = 0,
      c = 0,
      u = 0,
      v = 0;
    for (const p of list) {
      const x = p.x - o.x - mx,
        z = p.z - o.z - mz,
        h = p.h - o.h - mh;
      a += x * x;
      b += x * z;
      c += z * z;
      u += x * h;
      v += z * h;
    }
    const e = 0.02 * (a + c),
      det = (a + e) * (c + e) - b * b,
      gx = (u * (c + e) - v * b) / det,
      gz = (v * (a + e) - u * b) / det,
      p = points[k - 1],
      q = points[k + 1],
      bump = Math.abs(mh - gx * mx - gz * mz),
      step =
        Math.abs(q.h - p.h - gx * (q.x - p.x) - gz * (q.z - p.z)) /
        Math.max(0.6, s[k + 1] - s[k - 1]);
    if (Math.max(2 * step, bump) > Math.max(2 * res.step, res.bump)) {
      res.x = o.x;
      res.z = o.z;
    }
    res.step = Math.max(res.step, step);
    res.bump = Math.max(res.bump, bump);
  }
  return res;
}

// Limits that the whole island has to respect, in metres.
export const limits = { step: 0.1, bump: 0.2 };
