import { districtWalks } from "../../core/mimosa.ts";
import { ojedaWalks, ojedaWays } from "../../core/ojeda.ts";
import { juanRoads } from "../../core/juan-carlos.ts";
import { gregorioWalks } from "../../core/gregorio.ts";
import { archCrossings as archWalks } from "../../core/archivero.ts";
import { albahacaWalk } from "../../core/albahaca-norte.ts";
import busLine from "../../core/transit.json";
import { district } from "./district.ts";
import { pilarWalks } from "../../core/pilar.ts";
import { at } from "../../core/light-frame.ts";
import { venues, approach } from "../../core/venues.ts";
import { controlled } from "../../core/traffic.ts";
import {
  Network,
  fetchWorld,
  clamp,
  normalize,
  nameOf,
  type Point,
} from "../../core/network.ts";
const head = '"Barlow Condensed", "Arial Narrow", sans-serif';
// Colours of the number plates of Spanish roads: motorways, then the main,
// secondary and local ones.
const plates = [
  ["#1c5fa8", "#fff"],
  ["#1c5fa8", "#fff"],
  ["#d9641a", "#fff"],
  ["#1c7a4c", "#fff"],
  ["#f2c230", "#191c1e"],
];
export class Island {
  canvas: HTMLCanvasElement;
  net: Network;
  bg = new Image();
  private sites: ReturnType<typeof district>;
  center = { x: 30900, z: 27500 };
  scale = 0;
  base = 0;
  quality = false;
  aerial = false;
  photo = new Image();
  // The relief in the greys of the rest of the screen, and its sea.
  private ground?: HTMLCanvasElement;
  private sea = "#14181b";
  private tint() {
    const el = document.createElement("canvas"),
      side = (el.width = el.height = this.bg.naturalWidth);
    const c = el.getContext("2d", { willReadFrequently: false })!;
    c.drawImage(this.bg, 0, 0);
    c.globalCompositeOperation = "color";
    c.fillStyle = "#59626a";
    c.fillRect(0, 0, side, side);
    c.globalCompositeOperation = "source-over";
    const [r, g, b] = c.getImageData(2, 2, 1, 1).data;
    this.sea = `rgb(${r},${g},${b})`;
    this.ground = el;
  }
  toggleAerial(onError: () => void) {
    this.aerial = !this.aerial;
    if (this.aerial) {
      if (!this.photo.src) {
        this.photo.onload = () => this.draw();
        this.photo.onerror = () => {
          this.aerial = false;
          this.photo.removeAttribute("src");
          this.draw();
          onError();
        };
        this.photo.src = "./palmas/palmas.jpg";
      }
      const p = this.net.point(this.start.edge, this.start.t);
      this.focus(
        p.x >= 44000 && p.x <= 47200 && p.z >= 9600 && p.z <= 12800
          ? p
          : this.net.point(20021, 0.23),
        1.27,
      );
    } else this.draw();
  }
  start = { edge: 20021, t: 0.23 };
  dest = 0;
  route: number[] = [];
  track: Point[] = [];
  // Buttons that stay over a place of the island.
  marks: { el: HTMLElement; x: number; z: number }[] = [];
  onSelect = (edge: number, t: number) => {};
  labels: [string, number, number, string][];
  constructor(canvas: HTMLCanvasElement, net: Network) {
    this.canvas = canvas;
    this.net = net;
    this.sites = district(net);
    const priority = [
      "Las Palmas de Gran Canaria",
      "Maspalomas",
      "Telde",
      "Gáldar",
      "Agaete",
      "Teror",
      "Tejeda",
      "Arucas",
      "Mogán",
      "Vecindario",
      "La Aldea de San Nicolás",
      "San Bartolomé de Tirajana",
      "Ingenio",
      "Puerto Rico",
      "Santa Brígida",
      "Artenara",
      "Valleseco",
      "Vega de San Mateo",
    ];
    const order = ([name, , , kind]: Network["data"]["places"][number]) =>
      priority.indexOf(name) === -1
        ? kind === "town"
          ? 25
          : kind === "suburb"
            ? 30
            : 40
        : priority.indexOf(name);
    this.labels = net.data.places.filter(
      (place) => !venues.some((v) => v.name === place[0]),
    );
    for (const v of venues)
      this.labels.push([
        v.name,
        Math.round(v.x * 10),
        Math.round(v.z * 10),
        "venue",
      ]);
    this.labels.sort((a, b) => order(a) - order(b));
    this.fit();
    this.bg.onload = () => {
      this.tint();
      this.draw();
      URL.revokeObjectURL(this.bg.src);
    };
    fetchWorld("relief.png")
      .then((bytes) => {
        this.bg.src = URL.createObjectURL(
          new Blob([bytes], { type: "image/png" }),
        );
      })
      .catch(() => {
        this.bg.src = "./world/relief.png";
      });
    new ResizeObserver(() => {
      if (this.scale < 2 * this.base) this.fit();
      else this.draw();
    }).observe(canvas);
    let x = 0,
      y = 0,
      moved = 0;
    const pointers = new Map<number, PointerEvent>();
    const span = () => {
      const [a, b] = [...pointers.values()];
      return b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;
    };
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, e);
      x = e.clientX;
      y = e.clientY;
      moved = pointers.size > 1 ? 50 : 0;
    };
    canvas.onpointermove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      const before = span();
      pointers.set(e.pointerId, e);
      if (pointers.size > 1) {
        if (before > 0) this.zoom(span() / before);
        return;
      }
      this.center.x -= (e.clientX - x) / this.scale;
      this.center.z -= (e.clientY - y) / this.scale;
      moved += Math.hypot(x - e.clientX, y - e.clientY);
      x = e.clientX;
      y = e.clientY;
      this.draw();
    };
    canvas.onpointerup = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size) {
        const last = [...pointers.values()][0];
        x = last.clientX;
        y = last.clientY;
      }
      if (moved > 5) return;
      const p = this.world(e.offsetX, e.offsetY),
        r = net.nearest(p, Math.max(28, 20 / this.scale), true);
      if (r.edge) this.onSelect(r.edge, r.t);
    };
    canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
    canvas.onwheel = (e) => {
      e.preventDefault();
      this.zoom(Math.exp(-e.deltaY * 0.002), e.offsetX, e.offsetY);
    };
  }
  get w() {
    return this.canvas.clientWidth;
  }
  get h() {
    return this.canvas.clientHeight;
  }
  // Resolve the frame once per projection. A draw must use the same
  // dimensions for the canvas, labels and cursor, even at the breakpoint.
  private get frame() {
    const { w, h } = this;
    let left = 0,
      top = 145,
      bottom = 0.44 * h;
    if (w > 760) {
      const style = getComputedStyle(this.canvas);
      left = parseFloat(style.getPropertyValue("--rail")) || 0;
      top = 0;
      bottom = parseFloat(style.getPropertyValue("--dock")) || 0;
    }
    return {
      w,
      h,
      cx: (w + left) / 2,
      cy: (h + top - bottom) / 2,
      availableWidth: w - left,
      availableHeight: h - top - bottom,
    };
  }
  get cx() {
    return this.frame.cx;
  }
  get cy() {
    return this.frame.cy;
  }
  fit() {
    this.center = { x: 31100, z: 27000 };
    const { availableWidth, availableHeight } = this.frame;
    this.scale = this.base = Math.min(
      availableWidth / 56500,
      availableHeight / 53500,
    );
    this.draw();
  }
  world(x: number, y: number) {
    const { cx, cy } = this.frame;
    return {
      x: this.center.x + (x - cx) / this.scale,
      z: this.center.z + (y - cy) / this.scale,
    };
  }
  zoom(k: number, x?: number, y?: number) {
    const { cx, cy } = this.frame;
    const next = clamp(this.scale * k, this.base * 0.72, 12);
    if (!(this.scale > 0 && next > 0)) return;
    const difference = 1 / this.scale - 1 / next;
    this.center.x += ((x ?? cx) - cx) * difference;
    this.center.z += ((y ?? cy) - cy) * difference;
    this.scale = next;
    this.draw();
  }
  focus(p: Point, scale = 0.65) {
    this.center = { ...p };
    this.scale = scale;
    this.draw();
  }
  search(term: string) {
    const key = normalize(term),
      found = new Map<
        string,
        { name: string; edge: number; t: number; sub: string }
      >();
    if (!key) return [];
    for (const [name, x, z] of this.labels) {
      if (!normalize(name).includes(key) || found.has(name)) continue;
      const n =
        approach(this.net, name) ??
        this.net.nearest({ x: x / 10, z: z / 10 }, 1200, true);
      if (n.edge)
        found.set(name, { name, ...n, sub: nameOf(this.net.way(n.edge)) });
      if (found.size > 18) break;
    }
    for (const r of this.net.data.roads) {
      if (!normalize(r[1] + r[2]).includes(key)) continue;
      const name = nameOf(r),
        sub = this.net.towns[r[10]];
      if (found.has(name + sub) || r[9]) continue;
      let edge = r[11];
      while (
        edge > 0 &&
        this.net.way(edge)[0] === r[0] &&
        this.net.len(edge) < 10
      )
        edge--;
      if (!edge || this.net.way(edge)[0] !== r[0]) continue;
      found.set(name + sub, { name, edge, t: 0.5, sub });
      if (found.size > 55) break;
    }
    return [...found.values()]
      .sort(
        (a, b) =>
          normalize(a.name).indexOf(key) - normalize(b.name).indexOf(key),
      )
      .slice(0, 10);
  }
  draw() {
    const { canvas, net, scale: s } = this;
    const { w, h, cx, cy } = this.frame;
    if (!w || !h || !s) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (
      canvas.width !== Math.round(w * ratio) ||
      canvas.height !== Math.round(h * ratio)
    ) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    const c = canvas.getContext("2d")!;
    const X = (x: number) => cx + (x - this.center.x) * s,
      Y = (z: number) => cy + (z - this.center.z) * s;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = this.sea;
    c.fillRect(0, 0, w, h);
    if (this.ground)
      c.drawImage(this.ground, X(-12.5), Y(-12.5), s * 56025, s * 56025);
    // Close to the street the relief is only a blur. A flat plan reads better.
    if (s > 0.05) {
      c.globalAlpha = Math.min(0.82, (s - 0.05) * 3.4);
      c.fillStyle = "#2c3338";
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
    }
    const overlay =
      this.aerial &&
      this.photo.naturalWidth &&
      X(47200) > 0 &&
      Y(12800) > 0 &&
      X(44000) < w &&
      Y(9600) < h;
    if (overlay) {
      c.save();
      c.globalAlpha = 0.88;
      c.drawImage(this.photo, X(44000), Y(9600), 3200 * s, 3200 * s);
      c.restore();
    }
    const local =
      !overlay &&
      !this.quality &&
      s > 0.18 &&
      ((X(45900) > 0 && X(44950) < w && Y(11800) > 0 && Y(10800) < h) ||
        (s > 1.3 &&
          X(46400) > 0 &&
          X(45672) < w &&
          Y(10560) > 0 &&
          Y(9770) < h));
    if (local) this.sites(c, X(0), Y(0), s);
    const paths = Array.from({ length: 6 }, () => new Path2D()),
      tags = new Map<string, number[]>(),
      kinds = new Map<string, number>(),
      streets = new Map<string, number[]>();
    const visible =
      s > 0.15
        ? net.near(this.center.x, this.center.z, Math.max(w, h) / s)
        : null;
    const path = (i: number) => {
      const n = net.from(i),
        l = net.to(i),
        p = net.pos,
        x = X(p[n * 2] / 10),
        y = Y(p[n * 2 + 1] / 10),
        a = X(p[l * 2] / 10),
        b = Y(p[l * 2 + 1] / 10);
      if (
        (x < 0 && a < 0) ||
        (x > w && a > w) ||
        (y < 0 && b < 0) ||
        (y > h && b > h)
      )
        return;
      const r = net.way(i),
        k = r[3],
        type = this.quality
          ? r[5] && r[6]
            ? 5
            : r[5]
              ? 4
              : 2
          : k <= 1
            ? 4
            : k === 2
              ? 3
              : k < 5
                ? 2
                : k === 8
                  ? 0
                  : 1;
      // The measured annulus replaces the three offset OSM arcs only
      // on the detailed map. The route and data coverage retain the graph.
      if (
        local &&
        s > 1.3 &&
        r[9] &&
        (ojedaWays.has(r[0]) ||
          r[0] === 32879952 ||
          r[0] === 1327239087 ||
          r[0] === 1327239088)
      )
        return;
      paths[type].moveTo(x, y);
      paths[type].lineTo(a, b);
      if (
        r[2] &&
        k < 4 &&
        !r[2].includes(";") &&
        x > 60 &&
        x < w - 60 &&
        y > 65 &&
        y < h - 60
      ) {
        const list = tags.get(r[2]) || [];
        list.push(x, y);
        tags.set(r[2], list);
        kinds.set(r[2], Math.min(k, kinds.get(r[2]) ?? 4));
      }
      if (s > 0.67 && r[1] && net.len(i) * s > 90)
        streets.set(r[1], [(x + a) / 2, (y + b) / 2, Math.atan2(b - y, a - x)]);
    };
    if (visible) visible.forEach(path);
    else for (let i = 1; i < net.lengths.length; i++) path(i);
    c.lineJoin = c.lineCap = "round";
    if (overlay && !this.quality) c.globalAlpha = 0.78;
    for (let i = 0; i < 6; i++) {
      const width = Math.max(
        [0.3, 0.45, 1, 1.7, 2.9, 2.2][i] *
          clamp(Math.sqrt(s / 0.016), 0.8, 2.3),
        s * [3.2, 5.6, 6, 7, 9, 7][i],
      );
      if (i > 1 || s > 0.14) {
        c.lineWidth =
          (overlay ? Math.min(width, 3) : width) + (s > 0.14 ? 2 : 1.6);
        c.strokeStyle = "#15181acc";
        c.stroke(paths[i]);
      }
      c.lineWidth = overlay ? Math.min(width, 2.4) : width;
      c.strokeStyle = (
        this.quality
          ? ["", "", "#f69768", "", "#ffe065", "#53efb0"]
          : ["#c9ccc638", "#d3d5cf66", "#d9d8ceb0", "#f4f1e8", "#f5a81c", ""]
      )[i];
      c.stroke(paths[i]);
    }
    c.globalAlpha = 1;
    if (local) this.sites(c, X(0), Y(0), s, true);
    if (s > 0.4) {
      c.fillStyle = "#ffc23d";
      for (const [id, t] of net.controls) {
        const n = net.node(id);
        if (X(n.x) < -5 || X(n.x) > w + 5 || Y(n.z) < -5 || Y(n.z) > h + 5)
          continue;
        if (controlled(t) && s > 0.78) {
          c.fillStyle = "#101c29";
          c.beginPath();
          c.roundRect(X(n.x) - 4.5, Y(n.z) - 10, 9, 20, 3);
          c.fill();
          ["#fa6050", "#ffcd38", "#79c983"].forEach((col, k) => {
            c.fillStyle = col;
            c.beginPath();
            c.arc(X(n.x), Y(n.z) + (k - 1) * 5.5, 2.15, 0, Math.PI * 2);
            c.fill();
          });
          continue;
        }
        c.fillStyle = t[2] === "stop" ? "#ff8864" : "#ffc23d";
        c.beginPath();
        c.arc(X(n.x), Y(n.z), t[2] === "crossing" ? 1.8 : 3, 0, 7);
        c.fill();
      }
    }
    const drawLine = (pts: Point[], color: string) => {
      c.beginPath();
      for (const p of pts) c.lineTo(X(p.x), Y(p.z));
      c.strokeStyle = "#fff";
      c.lineWidth = 7;
      c.stroke();
      c.strokeStyle = color;
      c.lineWidth = 4;
      c.stroke();
    };
    if (this.route.length)
      drawLine(
        this.route.map((i) => net.node(net.to(i))),
        "#ff5a36",
      );
    if (this.track.length) drawLine(this.track, "#ff5a36");
    const pt = net.point(this.start.edge, this.start.t, true),
      px = X(pt.x),
      py = Y(pt.z);
    const reserved = [[px - 25, py - 55, px + 25, py + 20]];
    const crossings: number[][] = [];
    if (local && s > 1.3) {
      // Keep street and venue names off the stripes and stopping lines.
      for (const { axis, u, half } of [
        ...pilarWalks,
        albahacaWalk,
        ...archWalks,
        ...districtWalks,
        ...ojedaWalks,
        ...gregorioWalks,
        ...juanRoads.map((r) => ({ axis: r.axis, u: r.mid, half: 5.8 })),
      ]) {
        const p = at(u, 0, axis),
          x = X(p.x),
          y = Y(p.z);
        const a = Math.abs(Math.sin(axis.yaw)),
          b = Math.abs(Math.cos(axis.yaw));
        const margin = [
          ...archWalks,
          ...districtWalks,
          ...ojedaWalks,
          ...gregorioWalks,
          ...juanRoads,
        ].some((w) => w.axis === axis)
          ? 7.4
          : 3.6;
        const dx = (half * a + margin * b) * s,
          dy = (half * b + margin * a) * s;
        crossings.push([x - dx, y - dy, x + dx, y + dy]);
      }
      reserved.push(...crossings);
    }
    function space(x: number, y: number, len: number, high: number) {
      if (
        reserved.some(
          ([l, t, r, b]) =>
            x + len > l && x - len < r && y + high > t && y - high < b,
        )
      )
        return false;
      reserved.push([x - len, y - high, x + len, y + high]);
      return true;
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (s > 0.66 && !this.quality) {
      for (const [j, route] of busLine.routes.entries())
        for (const stop of route.stops) {
          const x = X(stop.x),
            y = Y(stop.z);
          if (x < 0 || x > w || y < 0 || y > h) continue;
          const u = x + (j === 0 ? 1 : -1) * 36,
            v = y + (j === 0 ? -14 : 14);
          if (!space(u, v, 31, 11)) continue;
          c.strokeStyle = "#fabe44";
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(u, v);
          c.stroke();
          c.beginPath();
          c.arc(x, y, 2.5, 0, Math.PI * 2);
          c.fillStyle = "#ffbf3e";
          c.fill();
          c.fillStyle = "#172831";
          c.beginPath();
          c.roundRect(u - 29, v - 9, 58, 18, 4);
          c.fill();
          c.font = "600 12px " + head;
          c.fillStyle = "#ffc148";
          c.fillText("35 · " + stop.ref, u, v);
        }
    }
    for (const [i, [name, xx, zz, kind]] of this.labels.entries()) {
      if (i >= (s < 0.026 ? 14 : s < 0.06 ? 36 : s < 0.15 ? 120 : 2000)) break;
      const x = X(xx / 10),
        y = Y(zz / 10);
      if (x < 0 || x > w || y < 0 || y > h) continue;
      const big = i < 3,
        sz = (big ? 21 : i < 14 ? 17 : 15) * (w <= 760 ? 0.76 : 1);
      c.font = "600 " + sz + "px " + head;
      const words =
        name === "Las Palmas de Gran Canaria"
          ? ["Las Palmas", "de Gran Canaria"]
          : name === "La Aldea de San Nicolás"
            ? ["La Aldea", "de San Nicolás"]
            : name === "San Bartolomé de Tirajana"
              ? ["San Bartolomé", "de Tirajana"]
              : [name];
      const l = Math.max(...words.map((v) => c.measureText(v).width)) / 2;
      const lx =
          name === "Las Palmas de Gran Canaria"
            ? w <= 760
              ? x - 20
              : x + l + 19
            : x,
        ly =
          name === "Las Palmas de Gran Canaria"
            ? w <= 760
              ? y - 44
              : y - 7
            : y - 13;
      const extent = sz * words.length * 0.57 + 4;
      let baseline = ly;
      if (!space(lx, ly, l + 5, extent) && i !== 0) {
        if (kind !== "venue" || !local || s <= 1.3) continue;
        const above = Math.min(
          ly,
          ...crossings
            .filter(
              ([left, top, right, bottom]) =>
                x >= left && x <= right && y >= top && y <= bottom,
            )
            .map(([, top]) => top - extent - 3),
        );
        if (above === ly || above < extent || !space(lx, above, l + 5, extent))
          continue;
        baseline = above;
      }
      c.fillStyle = kind === "venue" ? "#f8c566" : "#f4f1e8";
      c.shadowColor = "#101314";
      c.shadowBlur = 5;
      c.strokeStyle = "#15181ac0";
      c.lineWidth = 3;
      words.forEach((v, j) => {
        const a = baseline + (j - (words.length - 1) / 2) * (sz + 2);
        c.strokeText(v, lx, a);
        c.fillText(v, lx, a);
      });
      c.shadowBlur = 0;
      c.beginPath();
      c.arc(x, y, big ? 3.6 : 2.6, 0, 7);
      c.stroke();
      c.fill();
    }
    if (!this.quality)
      for (const [tag, list] of [...tags].sort(
        (a, b) => a[0].length - b[0].length,
      )) {
        if (s < 0.03 && tag.length > 4) continue;
        c.font = "600 13px " + head;
        const l = c.measureText(tag).width / 2 + 6,
          [back, front] = plates[kinds.get(tag)!];
        for (let j = 0; j < list.length; j += 2) {
          const k = (j + Math.floor(list.length / 4) * 2) % list.length,
            x = list[k],
            y = list[k + 1];
          if (!space(x, y, l + 12, 14)) continue;
          c.fillStyle = back;
          c.strokeStyle = front;
          c.lineWidth = 1;
          c.beginPath();
          c.roundRect(x - l, y - 9, l * 2, 18, 3);
          c.fill();
          c.beginPath();
          c.roundRect(x - l + 1.5, y - 7.5, l * 2 - 3, 15, 2);
          c.stroke();
          c.fillStyle = front;
          c.fillText(tag, x, y + 1);
          break;
        }
      }
    c.font = "500 14px " + head;
    for (const [street, [x, y, a]] of streets) {
      if (!space(x, y, c.measureText(street).width / 2, 24)) continue;
      c.save();
      c.translate(x, y);
      c.rotate(Math.abs(a) > Math.PI / 2 ? a + Math.PI : a);
      c.strokeStyle = "#15181a";
      c.lineWidth = 3;
      c.strokeText(street, 0, 0);
      c.fillStyle = "white";
      c.fillText(street, 0, 0);
      c.restore();
    }
    if (this.dest) {
      const dest = net.point(this.dest);
      c.fillStyle = "#ff5a36";
      c.strokeStyle = "#fff";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(X(dest.x), Y(dest.z), 8, 0, 7);
      c.fill();
      c.stroke();
    }
    const pin = document.getElementById("pin")!;
    pin.style.transform = "translate(" + px + "px," + py + "px)";
    pin.style.setProperty("--heading", pt.yaw + Math.PI / 2 + "rad");
    for (const m of this.marks)
      m.el.style.transform =
        "translate(" + X(m.x) + "px," + Y(m.z) + "px) translate(-50%,-50%)";
    const scale = document.getElementById("scale")!,
      unit =
        [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5].find(
          (d) => d * s <= 115,
        ) || 5;
    scale.style.width = unit * s + "px";
    scale.textContent = unit >= 1000 ? unit / 1000 + " km" : unit + " m";
  }
}
