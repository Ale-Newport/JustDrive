import { mimosaWalk, mimosaLevel } from "../../core/mimosa.ts";
import { ojedaWalk, ojedaLevel } from "../../core/ojeda.ts";
import { juanSignal, juanLevel } from "../../core/juan-carlos.ts";
import { gregorioLevel, gregorioWalk } from "../../core/gregorio.ts";
import { parkingLevel, parkingWalk } from "../../core/guillermo-parking.ts";
import { archWalk, archLevel } from "../../core/archivero.ts";
import { albahacaWalk, albahacaLevel } from "../../core/albahaca-norte.ts";
import { mallFoot } from "../../core/mall.ts";
import type { Walker } from "../../core/crossing.ts";
import { indexPaint } from "../../core/markings.ts";
import type { Network, Point } from "../../core/network.ts";
import { hoyaLanding } from "../../core/hoya-landing.ts";
import { pilarMarks, pilarWalks, rampLevel } from "../../core/pilar.ts";
import { at } from "../../core/light-frame.ts";
import { stepLength, walkCycle } from "../../core/walk-motion.ts";

// Local metres. A complete cycle has two advances of 64 cm. The
// overlapping support intervals leave 6.4 cm of double support.
export const cycleLength = walkCycle;
const half = cycleLength / 2;
const stripes = indexPaint(pilarMarks);
// The renderer raises the marking mesh by 16 mm to keep it clear of
// the underlying triangles. This offset never changes tyre physics.
export function crossingLevel(point: Point, crossing: { node: number }) {
  if (parkingWalk(crossing.node)) return parkingLevel(point);
  if (archWalk(crossing.node)) return archLevel(point);
  if (crossing.node === albahacaWalk.node) return albahacaLevel(point);
  return (
    juanLevel(point, crossing.node) ??
    mimosaLevel(point, crossing.node) ??
    ojedaLevel(point, crossing.node) ??
    gregorioLevel(point, crossing.node) ??
    rampLevel(crossing.node, point) ??
    (stripes(point.x - 46365.48, point.z - 10128.6) ? 0.018 : 0.002)
  );
}
export type Support = (forward: number, lateral: number) => number;
export function crossingGround(
  p: Walker,
  height: (x: number, z: number) => number,
  origin: number,
  net?: Network,
): Support | undefined {
  const landing =
    net && p.landing !== undefined ? hoyaLanding(net, p.landing) : undefined;
  if (landing)
    return (forward, lateral) => {
      const point = at(forward, lateral, p);
      const { u, q } = landing.local(point);
      // The paint is a pair of triangles spanning the whole stripe.
      // Interpolate across their common diagonal, including on the slope.
      if (Math.abs(u) <= 2 && Math.abs(q) < 5) {
        const strip = landing.bands[Math.floor(q + 5)];
        const left = strip.a[1] - strip.width / 2;
        if (q >= left && q <= left + strip.width) {
          const x = (u + 2) / 4,
            y = (q - left) / strip.width;
          const top = (a: number, b: number) => {
            const v = landing.world(a, left + b * strip.width);
            return height(v.x, v.z);
          };
          const h =
            top(-2, 0) * (1 - Math.max(x, y)) +
            top(2, 1) * Math.min(x, y) +
            (x > y ? top(2, 0) : top(-2, 1)) * Math.abs(x - y);
          return h + 0.049 - origin;
        }
      }
      return (
        height(point.x, point.z) + (landing.level(point) ?? 0) + 0.002 - origin
      );
    };
  const boulevard = p.leg?.boulevard;
  if (boulevard !== undefined)
    return (forward, lateral) => {
      const point = at(forward, lateral, p);
      return height(point.x, point.z) + mallFoot(point, boulevard) - origin;
    };
  const node = p.crossingNode ?? p.leg?.footway;
  const crossing =
    node === albahacaWalk.node
      ? albahacaWalk
      : (juanSignal(node) ??
        mimosaWalk(node) ??
        ojedaWalk(node) ??
        gregorioWalk(node) ??
        archWalk(node) ??
        parkingWalk(node) ??
        pilarWalks.find((w) => w.node === node));
  if (!crossing) return;
  return (forward, lateral) => {
    const point = at(forward, lateral, p);
    return height(point.x, point.z) + crossingLevel(point, crossing) - origin;
  };
}

type Leg = Walker["leg"];
const unit = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
function heading(leg: Leg, s: number) {
  return leg?.turn ? leg.turn * smooth(unit(1 - (leg.length - s) / 1.28)) : 0;
}
// Spread the last partial step over the whole leg. The trailing shoe
// then closes beside the leading one, even when the next light is red.
function advance(leg: Leg) {
  return leg ? stepLength(leg.length) : half;
}
// A stance is attached to a world station, even if the render pool was
// recycled or simulation time advanced by several ticks. The swing foot
// leaves and reaches the ground with zero world velocity.
export function shoe(
  distance: number,
  side: number,
  walking: boolean,
  width: number,
  height: number,
  ground?: Support,
  leg?: Leg,
) {
  const step = advance(leg),
    period = 2 * step,
    reach = step * 0.55;
  const offset = side > 0 ? step : 0;
  const limit = leg?.length ?? Infinity;
  const last =
    Math.floor((distance - offset + reach) / period) * period + offset;
  const release = Math.max(0, last + reach);
  const land = Math.min(limit, last + period - reach);
  let t =
    walking && land > release
      ? unit((distance - release) / (land - release))
      : 0;
  let from = walking ? Math.max(0, last) : distance;
  let to = walking ? Math.min(limit, last + period) : distance;
  // The rear shoe moves in a short arc to the resting position. From
  // there the same shoe takes the first step, keeping the other fixed.
  const stance = leg?.stance;
  if (stance && from < stance.station && stance.station - from <= reach) {
    const rest = stance.station - 0.034;
    if (stance.phase < 1) {
      t = stance.phase;
      to = rest;
    } else from = rest;
  }
  // When the lane closes again during the first swing, plant the
  // moving foot beneath the body. Blend from its actual position,
  // then take a shorter step to the original landing station.
  const check = leg?.check;
  let landing = 1;
  if (check && check.start > release && check.start < land) {
    if (check.phase < 1) {
      t = unit((check.start - release) / (land - release));
      landing = 1 - smooth(check.phase);
    } else {
      from = check.end;
      t = unit((distance - check.end) / (land - check.end));
    }
  }
  const ease = smooth(t);
  if (landing < 1 && check) {
    from = check.end + (from - check.end) * landing;
    to = check.end + (to - check.end) * landing;
  }
  const travel = from + (to - from) * ease - distance;
  const lateral = side * 0.092 * width;
  const h0 = heading(leg, from),
    h1 = heading(leg, to);
  const body = heading(leg, distance),
    foot = h0 + (h1 - h0) * ease;
  const relative = foot - body;
  // Resolve the fixed footprint in the rotating pelvis frame. The
  // renderer scales the local X axis by the person's shoulder width.
  const forward = travel * Math.cos(body) - lateral * Math.sin(relative);
  const ankleX =
    (-travel * Math.sin(body) + lateral * Math.cos(relative)) / width;
  const wave = landing * Math.sin(Math.PI * t) ** 2;
  const lift = stance && stance.phase < 1 ? 0.56 : 1;
  const pitch = lift * wave * (-0.13 - 0.34 * Math.cos(Math.PI * t));
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch);
  // Rotate both components of the ankle-to-sole offset about local X.
  const soleOffset = 0.046 * cos + 0.072 * sin;
  const soleZ = -forward - soleOffset * Math.cos(relative);
  const soleX = ankleX + (soleOffset * Math.sin(relative)) / width;
  // Sample both fixed supports in the original street frame. The
  // elevation must not follow the swinging foot across a kerb.
  let surface = 0;
  if (ground) {
    const support = (s: number, angle: number) =>
      ground(
        s - distance + 0.046 * Math.cos(angle) - lateral * Math.sin(angle),
        lateral * Math.cos(angle) + 0.046 * Math.sin(angle),
      );
    const start = support(from, h0);
    surface =
      (t === 0 ? start : start + (support(to, h1) - start) * ease) / height;
  }
  const clearance = lift * wave * (0.069 + 0.026 * Math.cos(Math.PI * t));
  // Distance from the centre of an inclined ellipsoid to the road.
  const soleY = surface + clearance + Math.hypot(0.023 * cos, 0.15 * sin);
  return {
    pitch,
    soleZ,
    soleY,
    surface,
    ankleY: soleY + 0.072 * cos - 0.046 * sin,
    ankleX,
    ankleZ: -forward,
    soleX,
    turn: -Math.atan2(Math.sin(relative) / width, Math.cos(relative)),
    upperX: soleX - (0.052 * sin * Math.sin(relative)) / width,
    upperY: soleY + 0.052 * cos,
    upperZ: soleZ + 0.052 * sin * Math.cos(relative),
  };
}

export const legLength = 0.85;
export function streetGait(
  distance: number,
  walking: boolean,
  width: number,
  height: number,
  ground?: Support,
  leg?: Leg,
) {
  distance = leg?.distance ?? distance;
  // A pause in the street preserves the staggered stance, including
  // the exact elevations of both supports, even on a sloping crossing.
  const planted = walking || leg?.pace === 0;
  const left = shoe(distance, -1, planted, width, height, ground, leg);
  const right = shoe(distance, 1, planted, width, height, ground, leg);
  const cycles = distance / (2 * advance(leg));
  const wave = planted ? Math.sin(2 * Math.PI * cycles) : 0;
  const settle = leg?.stance
    ? smooth(leg.stance.phase) *
      (1 - smooth(unit((distance - leg.stance.station) / (advance(leg) * 0.5))))
    : 0;
  const free =
    0.94 +
    (left.surface + right.surface) / 2 -
    (0.059 - 0.032 * settle) * wave * wave;
  // Limit pelvis travel before solving either knee. Leave a small bend
  // with both feet in contact to avoid hyperextension at heel strike.
  const limit = (s: typeof left) =>
    s.ankleY + Math.sqrt((legLength - 0.002) ** 2 - s.ankleZ ** 2);
  const swing = leg
    ? (leg.pace ?? 1) *
      smooth(unit(Math.min(distance, leg.length - distance) / 0.48))
    : 1;
  return {
    left,
    right,
    cycles,
    swing,
    turn: heading(leg, distance),
    hip: Math.min(free, limit(left), limit(right)),
  };
}
