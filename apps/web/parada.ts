import * as T from "three";
import { doblePoint, stop76 as northStop } from "../../core/diego-norte.ts";
import { flights as northFlights } from "../../core/diego-giro.json";
import { diegoPoint, diegoFrame } from "../../core/diego.ts";
import { paradaLip, paradaRoof, paradaStop } from "../../core/parada.ts";
import type { Network } from "../../core/network.ts";
import type { Trunk } from "../../core/contact.ts";
import type { Batch, V } from "./world.ts";
import { member } from "./matias.ts";
import { platform } from "./albahaca.ts";
import { retail, flights } from "../../core/parada.json";

export function stop74(
  group: T.Group,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
) {
  shelter(
    group,
    props,
    net,
    inside,
    posts,
    paradaRoof,
    paradaStop.ref,
    diegoPoint,
  );
}
export function stop76(
  group: T.Group,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
) {
  shelter(
    group,
    props,
    net,
    inside,
    posts,
    northFlights[0].roof.map((v) => v!),
    northStop.ref,
    doblePoint,
  );
}
function shelter(
  group: T.Group,
  props: Batch,
  net: Network,
  inside: (x: number, z: number) => boolean,
  posts: Trunk[],
  roof: number[][],
  ref: number,
  point: typeof diegoPoint,
) {
  const [[u, length], [q, width]] = roof;
  const p = point(u, q);
  if (!inside(p.x, p.z)) return;
  if (ref === 74) forecourt(props, net, posts, group);
  // Fit the turquoise canopy to the MA footprint. OSM identifies the
  // platform, not the physical pole. Keep the pole outside the door zone.
  const pole = point(u - length / 2 - 0.49, q + 0.82);
  platform(
    group,
    props,
    net,
    { ...pole, yaw: p.yaw + Math.PI },
    ref,
    false,
    "24",
    true,
    posts,
  );
  const y = net.height(p.x, p.z) + 0.139;
  const f = (t: number, d: number, h: number): V => {
    const pos = point(u + t, q + d);
    return [pos.x, y + h, pos.z];
  };
  const metal = 0x41555b,
    bright = 0xb6b8ae;
  const half = length / 2,
    back = -width / 2 + 0.102;
  const rail = (
    a: number,
    b: number,
    d: number,
    h: number,
    w: number,
    r: number,
    c: number,
  ) => member(props, f(a, d, h), f(b, d, h), w, r, c);
  const pane = new T.MeshLambertMaterial({
    color: 0x98cad0,
    transparent: true,
    opacity: 0.38,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const screen = (
    w: number,
    h: number,
    t: number,
    d: number,
    z: number,
    mat: T.Material,
    turn = 0,
  ) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    mesh.position.set(...f(t, d, z));
    mesh.rotation.y = -p.yaw + turn;
    group.add(mesh);
  };
  const a = half - 0.17;
  screen(a * 2, 1.98, 0, back, 1.32, pane);
  screen(width - 0.24, 1.94, a, 0, 1.32, pane, Math.PI / 2);
  for (const t of [-a, 0, a]) {
    const [x, , z] = f(t, back, 0);
    posts.push({ x, z, radius: 0.064, fixture: "stop" });
    member(props, f(t, back, -0.42), f(t, back, 2.52), 0.106, 0.084, metal);
    member(props, f(t, back, 2.39), f(t, width / 2, 2.52), 0.086, 0.1, metal);
    member(
      props,
      f(t, back, 1.96),
      f(t, back + 0.51, 2.45),
      0.038,
      0.052,
      bright,
    );
  }
  for (const h of [0.31, 2.29]) rail(-a, a, back, h, 0.066, 0.056, metal);
  for (const h of [0.86, 1.48])
    for (let t = -a + 0.05; t < a - 0.09; t += 0.174)
      rail(t, t + 0.082, back + 0.012, h, 0.016, 0.045, 0xf4cb57);
  for (const t of [-1.52, -0.53, 0.53, 1.52]) {
    member(
      props,
      f(t, back + 0.42, -0.42),
      f(t, back + 0.42, 0.45),
      0.066,
      0.084,
      metal,
    );
    member(
      props,
      f(t, back + 0.11, 0.41),
      f(t, back + 0.64, 0.41),
      0.068,
      0.064,
      metal,
    );
  }
  for (let i = 0; i < 5; i++) {
    rail(-1.68, 1.68, back + 0.19 + 0.105 * i, 0.483, 0.088, 0.051, 0x966546);
    if (i < 3)
      rail(-1.68, 1.68, back + 0.14, 0.647 + 0.093 * i, 0.048, 0.077, 0xb47b51);
  }
  const top = (t: number, d: number) => f(t, d, 2.54 + 0.084 * d);
  for (let i = 0; i < 8; i++) {
    const l = -half + (i * length) / 8,
      r = l + length / 8;
    props.quad(
      top(l, -width / 2),
      top(r, -width / 2),
      top(r, width / 2),
      top(l, width / 2),
      i % 2 ? 0x73afb7 : 0x659fa6,
    );
    member(props, top(l, -width / 2), top(l, width / 2), 0.037, 0.046, bright);
  }
  rail(-half, half, width / 2, 2.596, 0.072, 0.097, 0xebb52a);
  rail(-half, half, -width / 2, 2.47, 0.078, 0.073, bright);
  // Static destination board. There is no live arrival feed.
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 120;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#141d1d";
  ctx.fillRect(0, 0, 768, 120);
  ctx.fillStyle = "#ffbf3e";
  ctx.font = "bold 80px monospace";
  ctx.fillText("24   PUERTO", 60, 89);
  const board = new T.CanvasTexture(canvas);
  board.colorSpace = T.SRGBColorSpace;
  rail(-1.77, -0.12, 0.4, 2.187, 0.083, 0.301, metal);
  screen(
    1.59,
    0.249,
    -0.945,
    0.445,
    2.187,
    new T.MeshBasicMaterial({ map: board }),
  );
  for (const t of [-1.64, -0.25])
    member(props, f(t, 0.4, 2.29), f(t, 0.4, 2.57), 0.048, 0.052, metal);
}

const coping = 0xf0dfbb,
  clay = 0xaf634c,
  iron = 0x304647;
function retailRoof(b: Batch, top: number, high: boolean, near: boolean) {
  // These two roofs have different base heights. The upper floor is
  // registered to the larger of the two, including its stepped west end.
  const v = (u: number, q: number, h: number): V => {
    const { x, z } = diegoPoint(u, q);
    return [x, top + h, z];
  };
  if (!high) {
    const angle = Math.atan2(30.4, 17.3),
      c = Math.cos(angle),
      s = Math.sin(angle);
    for (const light of flights[0].lights) {
      const [x, y, w, d] = light!;
      const pos = (u: number, q: number, h: number) =>
        v(x + c * u - s * q, y + s * u + c * q, h);
      const beam = (
        q: number,
        h: number,
        width: number,
        depth: number,
        color: number,
      ) => member(b, pos(-w / 2, q, h), pos(w / 2, q, h), width, depth, color);
      beam(0, 0.132, d, 0.256, 0xadada5);
      beam(0, 0.28, d - 0.22, 0.055, 0xadc4c9);
      beam(0, 0.304, 0.047, 0.058, coping);
      for (const t of [-1, 1])
        beam(t * (d / 2 - 0.06), 0.296, 0.115, 0.104, coping);
      for (let i = 0; i < 5; i++) {
        const u = (i / 4 - 0.5) * w;
        member(
          b,
          pos(u, -d / 2, 0.306),
          pos(u, d / 2, 0.306),
          0.071,
          0.077,
          coping,
        );
      }
    }
    return;
  }
  const pts = retail.upper.map(([u, q]) => new T.Vector2(u, q));
  const shape = T.ShapeUtils.triangulateShape(pts.slice(), []);
  const at = (i: number, h = 3.1) => v(pts[i].x, pts[i].y, h);
  for (const [a, d, c] of shape) b.tri(at(a), at(d), at(c), 0xebe6d8);
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    b.quad(at(i, -0.18), at(j, -0.18), at(j), at(i), 0xe2ccaa);
    member(b, at(i, 0.4), at(j, 0.4), 0.082, 0.67, clay);
    member(b, at(i, 2.44), at(j, 2.44), 0.17, 0.094, coping);
    member(b, at(i, 3.01), at(j, 3.01), 0.31, 0.27, 0xd7b987);
    member(b, at(i, 3.21), at(j, 3.21), 0.34, 0.19, coping);
    if (!near) continue;
    const n = Math.ceil(pts[i].distanceTo(pts[j]) / 3.17);
    for (let k = 0; k < n; k++) {
      const p = pts[i].clone().lerp(pts[j], k / n);
      member(b, v(p.x, p.y, 0.03), v(p.x, p.y, 2.97), 0.188, 0.192, coping);
    }
  }
  // The dark linear break on the white roof follows the long retail wing.
  const ridge = (d: number, h: number) =>
    v(65.48 + d * 14.14, -39.55 + d * 21.62, h);
  member(b, ridge(0, 3.21), ridge(1, 3.21), 0.62, 0.21, iron);
  if (near)
    for (let i = 0; i < 12; i++)
      member(
        b,
        ridge(0.04 + i * 0.08, 3.34),
        ridge(0.082 + i * 0.08, 3.34),
        0.47,
        0.12,
        0xc0bcb2,
      );
}

export function retailBuilding(
  b: Batch,
  raw: number[],
  top: number,
  ground: number,
  near: boolean,
) {
  const high = raw[1] === 461931 && raw[2] === 106009;
  if (!high && !(raw[1] === 462021 && raw[2] === 105827)) return false;
  const roof: V[] = [];
  const path: T.Vector2[] = [];
  for (let i = 1; i < raw.length; i += 2) {
    const x = raw[i] / 10,
      z = raw[i + 1] / 10;
    roof.push([x, top, z]);
    path.push(new T.Vector2(x, z));
  }
  const dir = T.ShapeUtils.isClockWise(path) ? -1 : 1;
  for (const [i, j, k] of T.ShapeUtils.triangulateShape(path.slice(), []))
    b.tri(roof[i], roof[j], roof[k], high ? 0xe7d9b8 : 0x565450);
  for (const [i, p] of path.entries()) {
    const r = path[(i + 1) % path.length],
      w = p.distanceTo(r);
    if (w < 0.01) continue;
    const c = (r.x - p.x) / w,
      s = (r.y - p.y) / w;
    const pt = (t: number, y: number, d = 0): V => [
      p.x + t * c + s * dir * d,
      y,
      p.y + t * s - c * dir * d,
    ];
    const panel = (
      l: number,
      r: number,
      y: number,
      h: number,
      z: number,
      col: number,
    ) => b.quad(pt(l, y, z), pt(r, y, z), pt(r, h, z), pt(l, h, z), col);
    const side = diegoFrame({ x: (p.x + r.x) / 2, z: (p.y + r.y) / 2 });
    const glass = side.q > -33 && w > 2;
    panel(0, w, ground, top, 0, glass ? 0xb38361 : 0xc9a478);
    member(b, pt(0, top), pt(w, top), 0.44, 0.34, coping);
    member(
      b,
      pt(0, top - 0.4, 0.073),
      pt(w, top - 0.4, 0.073),
      0.18,
      0.43,
      high ? clay : 0x487677,
    );
    if (!glass) continue;
    const bays = Math.max(1, Math.round(w / 2.95)),
      step = w / bays;
    for (let j = 0; j < bays; j++) {
      const l = step * j + 0.14,
        r = step * (j + 1) - 0.14,
        m = (l + r) / 2;
      const door = j === Math.floor(bays / 2) && side.q > -17;
      const bottom = door ? ground : top - 2.85;
      panel(l - 0.072, r + 0.072, ground, top - 0.63, 0.046, iron);
      const offset = b.xyz.length;
      panel(
        l,
        r,
        bottom,
        top - 0.75,
        0.071,
        [0x384c52, 0x344953, 0x475456][j % 3],
      );
      if (b.xyz.length - offset === 18) b.glazing.pane(offset, c, s);
      if (!near) continue;
      if (!door) panel(l, r, ground, bottom, 0.084, 0x917563);
      panel(m - 0.036, m + 0.036, ground, top - 0.67, 0.111, 0x37484b);
      panel(l, r, top - 1.11, top - 1.06, 0.116, 0x516467);
      for (const x of [l - 0.119, r + 0.119])
        member(
          b,
          pt(x, ground, 0.107),
          pt(x, top - 0.38, 0.107),
          0.154,
          0.159,
          coping,
        );
      const base = top - (high ? 4.1 : 3.34);
      if (door) {
        for (const x of [m - 0.115, m + 0.115])
          member(
            b,
            pt(x, base + 0.83, 0.155),
            pt(x, base + 1.6, 0.155),
            0.04,
            0.04,
            coping,
          );
      } else {
        panel(l, r, top - 2.19, top - 2.12, 0.126, 0xdaa44b);
        member(
          b,
          pt(l, top - 2.84, 0.14),
          pt(r, top - 2.84, 0.14),
          0.32,
          0.081,
          coping,
        );
      }
    }
    member(
      b,
      pt(0, top - 0.64, 0.51),
      pt(w, top - 0.64, 0.51),
      1.04,
      0.081,
      0x594e43,
    );
    member(
      b,
      pt(0, top - 0.64, 1.02),
      pt(w, top - 0.64, 1.02),
      0.064,
      0.153,
      coping,
    );
  }
  retailRoof(b, top, high, near);
  return true;
}

function forecourt(b: Batch, net: Network, posts: Trunk[], group: T.Group) {
  const pos = (u: number, q: number, h: number): V => {
    const { x, z } = diegoPoint(u, q);
    return [x, net.height(x, z) + h, z];
  };
  // Low curved retaining wall on the mapped retail boundary. Leave the
  // opening by the shelter clear. Joints follow the grade of the pavement.
  for (let i = 1; i <= 12; i++) {
    const [u, q] = retail.edge[i - 1],
      [U, Q] = retail.edge[i];
    const n = Math.ceil(Math.hypot(U - u, Q - q) / 1.63);
    const point = (k: number, h: number) =>
      pos(u + ((U - u) * k) / n, q + ((Q - q) * k) / n, h);
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < 4; j++) {
        const [x, , z] = point(k + (j + 0.5) / 4, 0);
        posts.push({ x, z, radius: 0.234, fixture: "bollard" });
      }
      const h = i > 9 ? 0.37 : 0.66;
      b.quad(
        point(k, -0.4),
        point(k + 1, -0.4),
        point(k + 1, h),
        point(k, h),
        0xb9916d,
      );
      member(b, point(k, h), point(k + 1, h), 0.37, 0.095, coping);
      if (i > 9) continue;
      member(b, point(k, h), point(k, h + 0.65), 0.058, 0.061, iron);
      for (const t of [0.22, 0.61])
        member(b, point(k, h + t), point(k + 1, h + t), 0.038, 0.047, iron);
    }
  }
  // This original directory identifies the mapped commercial site.
  const p = diegoPoint(69.95, -11.59);
  const y = net.height(p.x, p.z) + 1.4;
  const sign = document.createElement("canvas");
  sign.width = 1024;
  sign.height = 192;
  const ctx = sign.getContext("2d")!;
  ctx.fillStyle = "#20454b";
  ctx.fillRect(0, 0, sign.width, sign.height);
  ctx.fillStyle = "#e9b46b";
  ctx.fillRect(0, 0, 16, 192);
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("CENTRO COMERCIAL", 58, 64);
  ctx.fillStyle = "#fff6e2";
  ctx.font = "bold 86px sans-serif";
  ctx.fillText("PARQUE ATLÁNTICO", 53, 159, 925);
  const tex = new T.CanvasTexture(sign);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const name = new T.Mesh(
    new T.PlaneGeometry(5.2, 0.975),
    new T.MeshLambertMaterial({ map: tex }),
  );
  name.position.set(p.x, y, p.z);
  name.rotation.y = -p.yaw;
  group.add(name);
  const loc = (d: number, q: number, h: number): V => {
    const a = diegoPoint(69.95 + d, -11.59 + q);
    return [a.x, y + h, a.z];
  };
  member(b, loc(-2.66, -0.139, 0), loc(2.66, -0.139, 0), 0.242, 1.08, iron);
  for (const d of [-2.26, 2.26])
    member(b, loc(d, -0.14, -1.7), loc(d, -0.14, 0), 0.134, 0.136, iron);
  // Limit paving to the forecourt behind the physical kerb.
  for (let x = 45; x < 103; x++)
    for (let q = -23; q < -7; q++) {
      const inside = (t: number, d: number) =>
        d < paradaLip(t, -1) - 0.47 && t > 45 + Math.max(0, -d - 11) * 0.4;
      if (!inside(x, q + 1) || !inside(x + 1, q + 1)) continue;
      const draw = (u: number, v: number, h: number) => pos(x + u, q + v, h);
      const top = 0.113;
      b.quad(
        draw(0, 0, top),
        draw(1, 0, top),
        draw(1, 1, top),
        draw(0, 1, top),
        x % 7 === 0 || q === -12 ? 0xc3957b : 0xdebea0,
      );
      b.pavement.panel(b.xyz.length, -2, x, x + 1, q, q, q + 1, q + 1);
    }
}
