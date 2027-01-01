import { hullDistance } from "../core/contact.ts";
import { distance } from "../core/network.ts";
import { at } from "../core/light-frame.ts";
import { crossingGround, streetGait } from "../apps/web/street-gait.ts";
import { outfit } from "../apps/web/pedestrian.ts";
import { FreeCamera } from "../apps/web/free-camera.ts";
import { meshProbe } from "./check-hill.mjs";
import { mallOrigin } from "../core/mall.ts";
import { shopper } from "../apps/web/gallery-walk.ts";

export function checkGallery(view, car, actors, night, rain) {
  const world = view.world;
  const { check } = meshProbe(world, 45140, 45320, 11820, 12200, true);
  const styles = new Map();
  const rows = world.gallery.map((w) => {
    const row = {
      id: w.id,
      south: w.south,
      length: w.length,
      blocked: 0,
      walk: 0,
      stand: 0,
      posts: Infinity,
      people: Infinity,
      feet: 0,
      error: 0,
    };
    for (const friend of [false, true])
      styles.set(shopper(w, 0, true, friend).style, row);
    return row;
  });
  const columns = world.barriers.get("comercio") ?? [];
  const posts = [
    ...columns,
    ...(world.trunks.get("comercio") ?? []).map((p) => ({
      ...p,
      yaw: 0,
      width: 2 * p.radius,
      length: 2 * p.radius,
    })),
  ];
  const counts = [];
  for (const hour of [4, 9, 11, 18, 22]) {
    world.districtHour = hour;
    const people = world.pedestrians(0, mallOrigin, 241);
    counts.push(people.filter((p) => styles.has(p.style)).length);
  }
  world.districtHour = 18;
  for (let k = 0; k < 120 * 10; k++) {
    const time = k / 10;
    const people = world.pedestrians(time, mallOrigin, 241);
    for (const p of people) {
      const row = styles.get(p.style);
      if (!row) continue;
      if (p.walking) row.walk++;
      else row.stand++;
      if (world.blocked(p, 0.63, 0.61)) row.blocked++;
      for (const post of posts) {
        if (
          Math.abs(post.x - p.x) > row.posts + 1 ||
          Math.abs(post.z - p.z) > row.posts + 1
        )
          continue;
        row.posts = Math.min(
          row.posts,
          hullDistance(p, { length: 0.44, width: 0.68 }, post, post),
        );
      }
      for (const q of people)
        if (p !== q) row.people = Math.min(row.people, distance(p, q));
      const origin = world.height(p.x, p.z) + p.elevation + 0.018;
      const ground = crossingGround(p, world.height, origin, world.net);
      const [, , , , width, height] = outfit(p.style);
      const g = streetGait(
        p.distanceWalked,
        p.walking,
        width,
        height,
        ground,
        p.leg,
      );
      for (const shoe of [g.left, g.right]) {
        if (Math.abs(shoe.soleY - shoe.surface - 0.023) > 1e-8) continue;
        const point = at(-shoe.soleZ, shoe.soleX * width, p);
        const h = origin + shoe.surface * height;
        const actual = check(point, h, "gallery");
        row.feet++;
        row.error = Math.max(row.error, Math.abs(actual - h));
      }
    }
  }
  const walk = world.gallery.find((w) => w.id === (rain ? 300 : 90));
  const time = rain ? 5 : 11.23;
  if (walk) {
    const p = shopper(walk, time, true);
    const x = p.x - walk.dx * 4.8 + walk.dz * walk.inward * 5.2;
    const z = p.z - walk.dz * 4.8 - walk.dx * walk.inward * 5.2;
    car.x = x + walk.dz * walk.inward * 6;
    car.z = z - walk.dx * walk.inward * 6;
    view.mode = 2;
    view.free = Object.assign(new FreeCamera(0), {
      x: x - car.x,
      z: z - car.z,
      height: 1.75,
      yaw: Math.atan2(p.z - z, p.x - x),
      pitch: -0.073,
    });
    view.render(car, actors, time, night || rain);
  }
  return {
    rows,
    counts,
    posts: columns.length,
    supports: posts.length - columns.length,
  };
}
