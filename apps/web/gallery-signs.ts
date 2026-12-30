import * as T from "three";
import { member } from "./matias.ts";
import type { Batch, V } from "./world.ts";

type Wall = {
  w: number;
  i: number;
  f: (u: number, y: number, q?: number) => V;
  dx: number;
  dz: number;
  nx: number;
  nz: number;
};
type Door = { u: number; floor: number };

// Original window graphics. One atlas and one draw for all the shop
// fronts on a plot. Leave gutters for the mip chain at street distance.
function prints(south: boolean) {
  const page = document.createElement("canvas");
  page.width = 1024;
  page.height = 768;
  const c = page.getContext("2d")!;
  const ink = south ? "#17483f" : "#184858",
    cream = "#f8efda";
  const fill = (colour: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = colour;
    c.fillRect(x, y, w, h);
  };
  const circle = (colour: string, x: number, y: number, r: number) => {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const title = (font: string, colour: string, y: number, label: string) => {
    c.fillStyle = colour;
    c.font = font;
    c.textAlign = "center";
    c.fillText(label, 128, y, 232);
  };
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(i * 256, 0);
    c.beginPath();
    c.rect(0, 0, 256, 424);
    c.clip();
    if (i === 0) {
      fill("#e8cca2", 0, 0, 256, 424);
      circle("#dc653d", 152, 181, 62);
      for (const [j, color] of [
        "#c59167",
        "#ba6946",
        "#357175",
        "#123f49",
      ].entries()) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(0, 420);
        for (let x = 0; x <= 256; x++)
          c.lineTo(
            x,
            215 +
              j * 36 +
              Math.sin(0.022 * x - 1.42 * j) * 33 +
              Math.cos(0.041 * x + j) * 9,
          );
        c.lineTo(256, 420);
        c.fill();
      }
      title("italic 57px Georgia", "#173f44", 92, "Isla");
      title("bold 12px Arial", cream, 375, "G R A N    C A N A R I A");
    } else if (i === 1) {
      fill("#812f37", 0, 0, 256, 424);
      circle("#d65b42", 121, 219, 106);
      c.save();
      c.translate(132, 234);
      c.rotate(-0.27);
      fill("#382f33", -61, -76, 126, 167);
      fill("#f3ddae", -58, -81, 122, 162);
      fill("#133841", -64, -87, 120, 164);
      fill("#357073", -56, -87, 3, 164);
      circle("#f3c877", 0, -6, 32);
      fill("#e66844", -34, -6, 68, 31);
      c.restore();
      title("bold 44px Georgia", cream, 79, "Lecturas");
      title("bold 13px Arial", cream, 373, "N O V E D A D E S");
    } else if (i === 2) {
      const bg = c.createLinearGradient(0, 0, 256, 276);
      bg.addColorStop(0, "#dad9c8");
      bg.addColorStop(1, "#a39981");
      c.fillStyle = bg;
      c.fillRect(0, 0, 256, 424);
      fill("#e3d2b2", 0, 303, 256, 121);
      c.fillStyle = "#aa9375";
      c.beginPath();
      c.ellipse(158, 309, 94, 15, 0, 0, Math.PI * 2);
      c.fill();
      for (const [x, y, w, h, col] of [
        [92, 222, 58, 87, "#ac593c"],
        [162, 253, 47, 63, "#e9dfc7"],
      ] as const) {
        fill(col, x - w * 0.42, y - h * 1.12, w * 0.84, h * 0.54);
        const glaze = c.createLinearGradient(x - w, 0, x + w, 0);
        glaze.addColorStop(0, col);
        glaze.addColorStop(0.24, "#ffffff65");
        glaze.addColorStop(1, "#41251295");
        c.beginPath();
        c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = glaze;
        c.fill();
      }
      title("bold 38px Georgia", "#353b32", 77, "Formas");
      title("bold 12px Arial", "#55382a", 372, "C E R Á M I C A");
    } else {
      fill("#213a37", 0, 0, 256, 424);
      for (let j = 0; j < 21; j++) {
        c.fillStyle = j % 3 ? "#30645c" : "#699076";
        c.beginPath();
        c.ellipse(
          j % 2 ? 250 : 8,
          j * 19,
          110,
          12,
          j % 2 ? -0.74 : 0.74,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      const glass = c.createLinearGradient(72, 0, 184, 0);
      glass.addColorStop(0, "#793915");
      glass.addColorStop(0.28, "#f1ae42");
      glass.addColorStop(0.91, "#613012");
      glass.addColorStop(1, "#c98936");
      fill("#171b19", 102, 129, 52, 41);
      fill("#c3a86a", 111, 170, 34, 13);
      c.fillStyle = glass;
      c.beginPath();
      c.roundRect(72, 183, 112, 139, 17);
      c.fill();
      fill(cream, 84, 219, 88, 60);
      title("italic 28px Georgia", "#342721", 258, "Flor");
      title("italic 55px Georgia", cream, 89, "Aromas");
      title("bold 12px Arial", cream, 375, "P E R F U M E R Í A");
    }
    c.restore();
  }
  fill(ink, 0, 424, 1024, 344);
  fill("#cba769", 51, 506, 8, 184);
  c.textAlign = "left";
  c.fillStyle = cream;
  c.font = "bold 80px Arial";
  c.fillText("ENTRADA", 117, 596);
  c.font = "bold 34px Arial";
  c.fillText(
    south ? "G A L E R Í A   S U R" : "S I E T E   P A L M A S",
    120,
    658,
  );
  c.lineWidth = 19;
  c.strokeStyle = cream;
  c.lineJoin = c.lineCap = "round";
  c.beginPath();
  c.moveTo(841, 650);
  c.lineTo(841, 535);
  c.moveTo(782, 594);
  c.lineTo(841, 535);
  c.lineTo(900, 594);
  c.stroke();
  const map = new T.CanvasTexture(page);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export class GallerySigns {
  private print = 0;
  private xyz: number[] = [];
  private uv: number[] = [];
  constructor(private south: boolean) {}
  add(b: Batch, wall: Wall, doors: readonly Door[]) {
    const { w, f, dx, dz, nx, nz } = wall;
    const sign = Math.sign(dx * nz - dz * nx);
    const n = Math.max(1, Math.round(w / 2.16)),
      pitch = w / n;
    const pane = (
      u: number,
      y: number,
      depth: number,
      width: number,
      h: number,
      slot: number,
    ) => {
      const x = slot < 0 ? 16 : slot * 256 + 8,
        Y = slot < 0 ? 740 : 404;
      const X = slot < 0 ? 1008 : x + 240,
        t = slot < 0 ? 456 : 16;
      for (const k of [0, 1, 2, 2, 3, 0]) {
        const right = k === 1 || k === 2,
          up = k >= 2;
        this.xyz.push(
          ...f(
            u + ((right ? 1 : -1) * sign * width) / 2,
            y + ((up ? 1 : -1) * h) / 2,
            depth,
          ),
        );
        this.uv.push((right ? X : x) / 1024, 1 - (up ? t : Y) / 768);
      }
    };
    for (const { u, floor } of doors) {
      // Stay above the sliding mechanism and beside the projecting blade.
      const centre = u + 0.246;
      const h = floor + 2.704;
      member(
        b,
        f(centre - 0.768, h, 0.158),
        f(centre + 0.768, h, 0.158),
        0.143,
        0.456,
        0x26373a,
      );
      pane(centre, h, 0.236, 1.492, 0.417, -1);
      const slot = Math.floor(u / pitch);
      // Adjacent doors lie about four panes apart. Index by display,
      // not by pane, to avoid repeating the same print along the street.
      const id = (this.print + (this.south ? 2 : 0)) % 4;
      for (const j of id % 2
        ? [slot - 1, slot + 1, slot - 2, slot + 2]
        : [slot + 1, slot - 1, slot + 2, slot - 2]) {
        if (j < 0 || j >= n || (this.south && j % 10 > 6)) continue;
        const x = (j + 0.5) * pitch;
        if (
          Math.abs(x - u) > 3.92 ||
          doors.some((d) => Math.abs(x - d.u) < 1.72)
        )
          continue;
        const y = floor + 1.414;
        member(
          b,
          f(x - 0.441, y, 0.109),
          f(x + 0.441, y, 0.109),
          0.064,
          1.406,
          0x334444,
        );
        pane(x, y, 0.149, 0.834, 1.344, id);
        this.print++;
        for (const v of [-0.314, 0.314])
          member(
            b,
            f(x + v, y + 0.7, 0.106),
            f(x + v, y + 1.37, 0.106),
            0.013,
            0.018,
            0x8c9793,
          );
        break;
      }
    }
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.xyz, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
  mount(group: T.Group) {
    if (!this.xyz.length) return;
    const map = prints(this.south);
    const material = new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.31,
      roughness: 0.43,
    });
    const mesh = new T.Mesh(this.geometry(), material);
    mesh.name = "Galería · accesos y vitrinas";
    group.add(mesh);
  }
}
