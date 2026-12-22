import {
  start,
  portal,
  end,
  outer,
  median,
  laneX,
  right,
  rampMarks,
} from "../../core/ramal.ts";
import { corners, type BendLesson } from "../../core/bend-lesson.ts";
import { axis, border, lane, north, south } from "../../core/tamaraceite.ts";
import type { Pose } from "../../core/network.ts";
import { cars } from "../../core/vehicle.ts";
import { trafficModel } from "../../core/contact.ts";

// Local driving aid. The driver sees the two roads become four parallel
// lanes. Keep the perpendicular street on the elevated level.
export function motorwayPlan(
  ctx: CanvasRenderingContext2D,
  c: Pose,
  actors: Pose[],
) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#182c2e";
  ctx.fillRect(0, 0, 360, 360);
  ctx.translate(180, 237);
  ctx.scale(4.5, 4.5);
  ctx.rotate(-Math.PI * 0.5 - c.yaw);
  ctx.translate(-c.x, -c.z);
  const a = Math.max(start, c.z - 57),
    b = Math.min(end, c.z + 81);
  const track = (
    f: (z: number) => number,
    width: number,
    col: string,
    from = a,
    to = b,
  ) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let z = from; z <= to; z += 0.75) ctx.lineTo(f(z), z);
    ctx.stroke();
  };
  // Continue the right lane of the adjoining covered section to its exit.
  const approach = (z: number) =>
    z < portal
      ? 46388.4 + (portal - z) * 0.06767
      : 0.5 * (right(z) + median(z));
  track(approach, 11.9, "#738486");
  track(approach, 11.1, "#394a53");
  track((z) => laneX(z), 5.6, "#657a81");
  track((z) => laneX(z), 4.9, "#394a53");
  ctx.strokeStyle = "#c7d2ca";
  ctx.lineWidth = 0.25;
  ctx.beginPath();
  for (const stroke of rampMarks) {
    const [x, z] = stroke.a;
    if (z < a || z > b) continue;
    ctx.moveTo(x, z);
    ctx.lineTo(...stroke.b);
  }
  ctx.stroke();
  track(outer, 0.29, "#dde5dc");
  if (b >= portal) track(median, 0.29, "#dde5dc", Math.max(portal, a));
  if (a < 12012 && b > 11951) {
    ctx.strokeStyle = "#a4b9ba55";
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    for (const d of [-5.35, 5.35]) {
      ctx.moveTo(46321, 11982.4 + d - 52 * 0.366);
      ctx.lineTo(46424, 11982.4 + d + 51 * 0.366);
    }
    ctx.stroke();
  }
  track((z) => laneX(z), 1.16, "#edbe40", c.z, b);
  vehicles(ctx, actors);
}

export function bendPlan(
  ctx: CanvasRenderingContext2D,
  c: Pose,
  b: BendLesson,
) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#233333";
  ctx.fillRect(0, 0, 360, 360);
  ctx.translate(180, 237);
  ctx.scale(2.42, 2.42);
  ctx.rotate(-Math.PI * 0.5 - c.yaw);
  ctx.translate(-c.x, -c.z);
  const a = Math.max(north, c.z - 135),
    end = Math.min(south, c.z + 135);
  function line(
    f: (z: number) => number,
    width: number,
    col: string,
    x = a,
    y = end,
  ) {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let z = x; z <= y; z++) ctx.lineTo(f(z), z);
    ctx.stroke();
  }
  line(axis, 11, "#566864");
  line(axis, 7.3, "#293840");
  for (const k of corners)
    line(axis, 7.3, "#805b26", Math.max(a, k.start), Math.min(end, k.end));
  for (const side of [1, -1]) line((z) => border(z, side), 0.51, "#c6d4cd");
  line(axis, 0.35, "#dbe6dd");
  line(
    (z) => lane(z, b.dir).x,
    0.91,
    "#ffcc57",
    b.dir > 0 ? c.z : a,
    b.dir > 0 ? end : c.z,
  );
  vehicles(ctx, b.actors);
}

function vehicles(ctx: CanvasRenderingContext2D, actors: Pose[]) {
  for (const [j, p] of actors.entries()) {
    const spec = cars[trafficModel(j)];
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(p.yaw);
    ctx.fillStyle = "#86d8ff";
    ctx.fillRect(
      -spec.length * 0.5,
      -spec.width * 0.5,
      spec.length,
      spec.width,
    );
    ctx.fillStyle = "#203649";
    ctx.fillRect(-0.67, -0.73, 1.9, 1.46);
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 180, 237);
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 14);
  ctx.lineTo(0, 9);
  ctx.lineTo(-11, 14);
  ctx.closePath();
  ctx.lineWidth = 3.5;
  ctx.fillStyle = "#ffcb39";
  ctx.strokeStyle = "#fff";
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

import { frame, station, east, west, lines } from "../../core/fondos.ts";
import type { OvertakeLesson } from "../../core/overtake.ts";
// Keep the other car in view as it passes through the side blind spot.
// Amber guides select a lane, not a prescribed steering trajectory.
export function passPlan(
  ctx: CanvasRenderingContext2D,
  c: Pose,
  lesson: OvertakeLesson,
) {
  const u = frame(c).u;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#233b37";
  ctx.fillRect(0, 0, 360, 360);
  ctx.translate(180, 237);
  ctx.scale(7, 7);
  ctx.rotate(-Math.PI * 0.5 - c.yaw);
  ctx.translate(-c.x, -c.z);
  const line = (
    a: number,
    l: number,
    b: number,
    r: number,
    width: number,
    color: string,
  ) => {
    const p = station(a, l),
      q = station(b, r);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(p.x, p.z);
    ctx.lineTo(q.x, q.z);
    ctx.stroke();
  };
  const a = Math.max(0, u - 39),
    b = Math.min(275, u + 48),
    mid = (east - west) * 0.5;
  line(a, mid, b, mid, east + west + 4.82, "#809599");
  line(a, mid, b, mid, east + west + 4.12, "#354953");
  for (const m of lines(true))
    if (m.b[0] >= a && m.a[0] <= b) line(...m.a, ...m.b, 0.22, "#c0d0ce");
  if (!lesson.attempt.error) {
    const lane =
      ["in", "settle"].includes(lesson.phase) ||
      (lesson.phase === "follow" && u < 25)
        ? east * 0.5
        : -west * 0.5;
    line(u + 4, lane, b, lane, 0.87, "#f7c95b");
  }
  vehicles(ctx, lesson.actors);
}
