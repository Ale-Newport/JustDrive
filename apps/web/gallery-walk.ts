import type { Walker } from "../../core/crossing.ts";
import { activity } from "../../core/district-demand.ts";
import { clamp, type Point } from "../../core/network.ts";
import { boulevards, kerbWidth } from "../../core/mall.ts";
import { frame } from "../../core/light-frame.ts";
import { onShopWalk, shoes, shopClearance, walkBack } from "./shop-walk.ts";

export type GalleryWalk = Point & {
  dx: number;
  dz: number;
  yaw: number;
  inward: number;
  length: number;
  id: number;
  south: boolean;
  pace: number;
  pause: number;
};

type Front = {
  w: number;
  i: number;
  nx: number;
  nz: number;
  dx: number;
  dz: number;
  f: (u: number, y: number, d?: number) => [number, number, number];
};

// Only complete runs of display glass. Split at the actual openings, the
// long entrance sign and the louvred bays, then leave both ends clear.
// Do not use the game camera to decide the number or identity of visitors.
export function galleryWalks(
  w: Front,
  doors: readonly { u: number }[],
  south: boolean,
) {
  if (!onShopWalk(south, w.i)) return [];
  const count = Math.max(1, Math.round(w.w / 2.16));
  const index = south ? 2 : 0;
  const gaps = doors.map(({ u }) => [u - 1.07, u + 1.07]);
  if (!south && w.w > 38 && w.nx > 0.84) gaps.push([9.89, 12.61]);
  if (south)
    for (let k = 7; k < count; k += 10)
      gaps.push([(w.w * k) / count, (w.w * Math.min(count, k + 3)) / count]);
  gaps.sort((a, b) => a[0] - b[0]);
  const result: GalleryWalk[] = [];
  let from = 1.65;
  for (const [a, b] of [...gaps, [w.w - 0.78, w.w]]) {
    const min = from;
    const end = a - 0.87;
    from = Math.max(from, b + 0.87);
    if (end - min < 5.8) continue;
    const road = boulevards[index];
    let begin = min,
      first = min,
      length = 0;
    for (let d = min; d < end; d += 0.25) {
      const [x, , z] = w.f(d, 0, 1.04);
      const { u, q } = frame({ x, z }, road);
      if (
        u < 1 ||
        u > road.length - 1 ||
        q < kerbWidth(road, u, 1) + 3.6 ||
        q > walkBack(index, u) - 0.65 ||
        shopClearance(index, u, q) < 0.9 ||
        shoes[Number(south)].some(
          (p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 0.91 ** 2,
        )
      ) {
        begin = d + 0.25;
        continue;
      }
      if (d - begin > length) {
        length = d - begin;
        first = begin;
        if (length >= 15) {
          length = 15;
          break;
        }
      }
    }
    if (length < 5.8) continue;
    const [x, , z] = w.f(first, 0, 1.04);
    const id = (south ? 300 : 0) + 10 * w.i + result.length;
    const yaw = Math.atan2(w.dz, w.dx);
    const inward = Math.sign(w.dz * w.nx - w.dx * w.nz);
    result.push({
      x,
      z,
      dx: w.dx,
      dz: w.dz,
      yaw,
      inward,
      id,
      south,
      length,
      pace: 0.85 + 0.074 * ((id * 37 + 1) % 5),
      pause: 4.7 + ((id * 23 + 7) % 13) * 0.61,
    });
  }
  return result;
}

const ease = (t: number) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
const separation = 1.12;
const ramp = 0.55;

// Companions walk in file under the canopy. Turn to the display after
// stopping, glance at each other, then turn back along the frontage.
export function shopper(
  w: GalleryWalk,
  time: number,
  paired: boolean,
  friend = false,
): Walker {
  const length = w.length - (paired ? separation : 0);
  const duration = length / w.pace + ramp;
  const period = duration + w.pause;
  const at = time + ((w.id * 1.873) % 47) - (friend ? 0.2 : 0);
  const turn = Math.floor(at / period),
    t = at - turn * period;
  const back = turn % 2 !== 0;
  const travel = Math.min(t, duration),
    end = Math.min(travel, duration - travel);
  const left =
    (end < ramp ? (end * end) / (2 * ramp) : end - ramp * 0.5) * w.pace;
  const moved = travel < duration / 2 ? left : length - left;
  const u = (back ? length - moved : moved) + (friend ? separation : 0);
  const pace = Math.min(1, end / ramp);
  const into = ease((t - duration) / 0.94),
    out = ease((t - period + 1.06) / 1.06);
  const look = into - out;
  const chat = paired
    ? look * ease((t - duration - 1.0) / 0.68) * ease((period - t - 1.14) / 0.8)
    : 0;
  const yaw =
    w.yaw +
    w.inward *
      (back
        ? Math.PI - (into + out) * Math.PI * 0.5
        : (into + out) * Math.PI * 0.5) +
    w.inward * (friend ? 1 : -1) * 0.52 * chat;
  const walking = t < duration;
  return {
    x: w.x + w.dx * u,
    z: w.z + w.dz * u,
    yaw,
    walking,
    progress: moved / length,
    style: 9200 + w.id * 2 + Number(friend),
    shopping: !friend && w.id % 3 !== 2,
    pace,
    elevation: 0.14,
    action: walking
      ? undefined
      : paired
        ? "chat"
        : (turn + w.id) % 3 === 0
          ? "phone"
          : undefined,
    gaze: 0.26 * Math.sin(0.82 * time + w.id) * look,
    distanceWalked: moved,
    leg: { length, distance: moved, turn: 0, boulevard: w.south ? 2 : 0, pace },
  };
}

export function visitors(w: GalleryWalk, hour: number, crowd: number) {
  if (crowd <= 0 || hour < 9 || hour >= 22) return 0;
  const level = activity("mall", hour);
  const pick = (w.id * 137 + 59) % 97;
  if (pick >= 100 * (crowd / 3) * (level === 3 ? 1 : level === 2 ? 0.62 : 0.2))
    return 0;
  return level === 3 && crowd >= 2.4 && w.length > 8 && w.id % 3 === 0 ? 2 : 1;
}
