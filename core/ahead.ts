import { armCount, rank } from "./crossroads.ts";
import { angle, clamp, lanes, width, type Network } from "./network.ts";
import { applies, controlled } from "./traffic.ts";

export type CueKind =
  | "stop"
  | "yield"
  | "lights"
  | "zebra"
  | "ring"
  | "right"
  | "bend"
  | "limit"
  | "merge"
  | "exit"
  | "tunnel"
  | "narrow"
  | "steep"
  | "turn";
// Something that the driver has to prepare for, `d` metres ahead.
export type Cue = {
  kind: CueKind;
  d: number;
  edge: number;
  node: number;
  // New limit, advised speed, per cent of the slope or exit of the roundabout.
  value?: number;
  side?: -1 | 1;
};

const incoming = new WeakMap<Network, Map<number, number[]>>();
// Links that legally arrive at a node.
export function arrivals(net: Network, node: number) {
  let all = incoming.get(net);
  if (!all) {
    incoming.set(net, (all = new Map()));
    const add = (i: number) => {
      const n = net.to(i),
        list = all!.get(n);
      if (list) list.push(i);
      else all!.set(n, [i]);
    };
    for (let i = 1; i <= net.edges.length / 3; i++) {
      add(i);
      if (!net.way(i)[4]) add(-i);
    }
  }
  return all.get(node) ?? [];
}
// The most natural way on, when nobody has said where to go.
export function onward(net: Network, i: number) {
  const yaw = net.segment(i).yaw,
    way = net.way(i);
  let best = 0,
    cost = Infinity;
  for (const j of net.choices(i)) {
    const w = net.way(j),
      c =
        Math.abs(angle(net.segment(j).yaw - yaw)) +
        (w[0] === way[0] ? 0 : 0.35) +
        (w[3] === 8 || w[3] === 15 ? 0.6 : 0);
    if (c < cost) {
      cost = c;
      best = j;
    }
  }
  return best;
}
export function pathAhead(
  net: Network,
  edge: number,
  route: readonly number[] = [],
  index = 0,
  reach = 400,
) {
  const at = route.indexOf(edge, index);
  const path = [edge];
  let s = 0,
    k = at;
  while (s < reach && path.length < 80) {
    const next =
      k >= 0 && route[k + 1]
        ? route[++k]
        : ((k = -1), onward(net, path.at(-1)!));
    if (!next) break;
    path.push(next);
    s += net.len(next);
  }
  return { path, guided: at >= 0 };
}
// General limit of a road without a sign, in km/h. Undefined where the map
// does not say enough to know it.
export function limitOf(net: Network, i: number) {
  const r = net.way(i);
  if (r[7]) return { value: r[7], signed: true };
  if (r[3] === 7) return { value: 20, signed: false };
  if (r[3] === 6)
    return { value: r[4] && lanes(r) > 1 ? 50 : 30, signed: false };
  if (r[3] === 0) return { value: 120, signed: false };
}
// Someone arrives from the right with the same rights.
export function rightHand(net: Network, i: number) {
  const node = net.to(i);
  if (armCount(net, node) < 3 || applies(net, i)) return false;
  const mine = rank(net, i),
    yaw = net.segment(i).yaw;
  if (mine < 5 || mine > 7 || net.way(i)[9]) return false;
  return arrivals(net, node).some((j) => {
    if (j === i || j === -i) return false;
    const between = angle(net.segment(j).yaw - yaw);
    return between < -0.6 && between > -2.4 && rank(net, j) === mine;
  });
}
// Side of a change of street that has to be signalled, or 0. A bend of the
// same street with a side street that nobody may take is only a bend.
export function turning(net: Network, i: number, j: number): -1 | 0 | 1 {
  const a = net.way(i),
    b = net.way(j);
  if (a[9] || b[9] || armCount(net, net.to(i)) < 3) return 0;
  const turn = angle(net.segment(j).yaw - net.segment(i).yaw);
  if (Math.abs(turn) < 0.55) return 0;
  if ((a[0] === b[0] || (a[1] && a[1] === b[1])) && net.choices(i).length < 2)
    return 0;
  return turn > 0 ? 1 : -1;
}
const link = (kind: number) => kind >= 9 && kind <= 13;

export function ahead(
  net: Network,
  path: readonly number[],
  t: number,
  reach = 260,
  guided = true,
): Cue[] {
  const res: Cue[] = [];
  let s = net.len(path[0]) * (1 - t);
  // Of the bends, the tightest one in each group.
  let bend: (Cue & { last: number }) | undefined;
  for (let k = 0; k < path.length && s < reach; k++) {
    const i = path[k],
      j = path[k + 1],
      r = net.way(i),
      node = net.to(i),
      at = { d: s, edge: i, node };
    const c = applies(net, i);
    if (c?.[2] === "stop") res.push({ kind: "stop", ...at });
    else if (c?.[2] === "give_way") res.push({ kind: "yield", ...at });
    else if (controlled(c)) res.push({ kind: "lights", ...at });
    else if (c?.[2] === "crossing") res.push({ kind: "zebra", ...at });
    if (!j) break;
    const w = net.way(j),
      turn = angle(net.segment(j).yaw - net.segment(i).yaw),
      options = net.choices(i);
    if (!r[9] && w[9]) {
      let n = 0;
      if (guided)
        for (let u = k + 1; u < path.length - 1 && net.way(path[u])[9]; u++)
          if (net.choices(path[u]).some((e) => !net.way(e)[9])) n++;
      res.push({ kind: "ring", ...at, value: n || undefined });
    } else if (!r[9] && !w[9]) {
      if (link(r[3]) && w[3] <= 1) res.push({ kind: "merge", ...at });
      else if (r[3] <= 1 && link(w[3])) res.push({ kind: "exit", ...at });
      else if (guided) {
        const side = turning(net, i, j);
        if (side) res.push({ kind: "turn", ...at, side });
      }
      if (!c && s > 4 && rightHand(net, i)) res.push({ kind: "right", ...at });
    }
    if (r[8] >= 0 && w[8] < 0) res.push({ kind: "tunnel", ...at });
    const old = limitOf(net, i)?.value,
      now = limitOf(net, j)?.value;
    if (old && now && old !== now)
      res.push({ kind: "limit", ...at, value: now });
    const tight = (e: typeof r) =>
      !e[4] && e[3] < 15 && (lanes(e) < 2 || width(e) < 4.6);
    if (!tight(r) && tight(w)) res.push({ kind: "narrow", ...at });
    if (options.length === 1 && !r[9] && !w[9] && Math.abs(turn) > 0.04) {
      // Heading gained in the thirty metres around this point. The vertices
      // of the map are too close to measure a radius with only two links.
      let gained = turn;
      for (const dir of [-1, 1])
        for (
          let u = dir < 0 ? k : k + 1, m = net.len(path[u]);
          m < 15 && path[u + dir];
          m += net.len(path[(u += dir)])
        )
          gained +=
            dir *
            angle(net.segment(path[u + dir]).yaw - net.segment(path[u]).yaw);
      const v = clamp(3.6 * Math.sqrt((2.6 * 30) / Math.abs(gained)), 15, 130),
        side = gained > 0 ? 1 : -1;
      if (v < 62) {
        if (bend && s - bend.last < 45 && bend.side === side) {
          bend.last = s;
          bend.value = Math.min(bend.value!, v);
        } else {
          bend = { kind: "bend", ...at, value: v, side, last: s };
          res.push(bend);
        }
      }
    }
    s += net.len(j);
  }
  for (const c of res)
    if (c.kind === "bend") c.value = Math.max(15, Math.floor(c.value! / 5) * 5);
  return res.sort((a, b) => a.d - b.d);
}
