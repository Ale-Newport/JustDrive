import { nardoOutline, nardoPaint } from "../../core/nardo.ts";
import {
  acaciaOutline,
  acaciaPaint,
  type AcaciaMark,
} from "../../core/acacia.ts";
import { cocoteroOutline, cocoteroPaint } from "../../core/cocotero.ts";
import { violetaOutline, violetaPaint } from "../../core/violeta.ts";
import { mimosaOutline, mimosaPoint, mimosaPaint } from "../../core/mimosa.ts";
import {
  ojeda,
  ojedaPaint,
  ojedaRims,
  ojedaOutline,
  ojedaBeds,
} from "../../core/ojeda.ts";
import { ramblas } from "../../core/ramblas.ts";
import { juanBand, juanPoint, juanRoads } from "../../core/juan-carlos.ts";
import {
  gregorio,
  gregorioOutline,
  gregorioPaint,
  gregorioRims,
} from "../../core/gregorio.ts";
import gregorioSurvey from "../../core/gregorio.json";
import { residences } from "../../core/archivero-blocks.ts";
import { archTrees } from "../../core/archivero.ts";
import {
  profesorOutline,
  profesorRims,
  profesorPaint,
  profesorRoadMarks,
} from "../../core/profesor-road.ts";
import { profesorRing, profesorArcs } from "../../core/profesor-ring.ts";
import { mercedesGarden } from "../../core/mercedes.ts";
import {
  diaz,
  diazIsland,
  diazOutline,
  diazBeds,
  diazMarks,
} from "../../core/diaz.ts";
import { harald, haraldOutline, haraldMarks } from "../../core/harald.ts";
import flickSites from "../../core/harald-blocks.json";
import block from "../../core/hoya-alta.json";
import { lines, station, changeSite } from "../../core/fondos.ts";
import homes from "../../core/homes.json";
import {
  homeStrokes,
  centralStrokes,
  centralBlue,
  northStrokes,
} from "../../core/home.ts";
import { padMarks, apron, pad } from "../../core/forecourt.ts";
import { albahaca, schoolStrokes } from "../../core/saramago.ts";
import { avenueStrokes, avenueOrigin } from "../../core/avenue.ts";
import { farinos, shoppingMarks } from "../../core/farinos.ts";
import {
  upperOrigin,
  upperStrokes,
  upperPanels,
  upperPoint,
  upperLip,
} from "../../core/alferez-sur.ts";
import { alferez, alferezMarks } from "../../core/alferez.ts";
import { feria, feriaMarks } from "../../core/feria.ts";
import { pilarBoundary, pilarMarks, pilarPoint } from "../../core/pilar.ts";
import { centre, divider, island, markings } from "../../core/lazaro.ts";
import plan from "../../core/parque.json";
import { hoyaAxis, offset } from "../../core/parking.ts";
import type { Network } from "../../core/network.ts";
import buildings from "./venues.json";
import {
  matias,
  arenaStrokes,
  arenaStart,
  arenaEnd,
  curb as arenaRight,
  westCurb,
  cycleAxis,
  pathWidth,
  arenaCrossings,
  crossOffset,
} from "../../core/matias.ts";

// Use the same projected outlines for city navigation and the driving view.
const hoyaStrokes = [
  ...homeStrokes,
  ...centralStrokes,
  ...northStrokes,
  ...centralBlue,
];
export function district(net: Network) {
  const paths: { path: Path2D; color: string; line: boolean }[] = [];
  const shape = (points: number[][], color: string, line = false) => {
    const path = new Path2D();
    for (const [x, z] of points) path.lineTo(x, z);
    if (!line) path.closePath();
    paths.push({ path, color, line });
  };
  const segura = changeSite(net)
    ? lines(net.twoLaneCourse).map(({ a, b, width }) => ({
        a: station(...a),
        b: station(...b),
        width,
      }))
    : [];
  const origin = hoyaAxis(net)?.origin;
  // Share the footprint, islands and individual stripe widths with the
  // tyre contact model. The doubled bridges belong to an even-odd ring.
  const pilar = new Path2D(),
    estate = new Path2D(),
    paint = new Map<number, Path2D>(),
    gold = new Map<number, Path2D>();
  const juanDeck = new Path2D(),
    juanPaint = new Map<number, Path2D>();
  for (const road of juanRoads) {
    const n = Math.ceil((road.to - road.from) / 2);
    for (const side of [-1, 1])
      for (let i = 0; i <= n; i++) {
        const u =
          road.from + (road.to - road.from) * (side < 0 ? i / n : 1 - i / n);
        const { mid, half } = juanBand(road, u);
        const { x, z } = juanPoint(road, u, mid + side * half);
        if (side < 0 && i === 0) juanDeck.moveTo(x, z);
        else juanDeck.lineTo(x, z);
      }
    juanDeck.closePath();
    for (const { a, b, width } of road.marks) {
      const shape = juanPaint.get(width) ?? new Path2D();
      const p = juanPoint(road, ...a),
        q = juanPoint(road, ...b);
      shape.moveTo(p.x, p.z);
      shape.lineTo(q.x, q.z);
      juanPaint.set(width, shape);
    }
  }
  for (const outline of [
    mimosaOutline,
    violetaOutline,
    nardoOutline,
    acaciaOutline,
    cocoteroOutline,
  ]) {
    for (const [i, v] of outline.entries()) {
      const { x, z } = mimosaPoint(...v);
      if (!i) juanDeck.moveTo(x, z);
      else juanDeck.lineTo(x, z);
    }
    juanDeck.closePath();
  }
  const acaciaInk = new Map<number, Path2D>();
  for (const { a, b, width, yellow } of [
    ...mimosaPaint,
    ...violetaPaint,
    ...nardoPaint,
    ...acaciaPaint,
    ...cocoteroPaint,
  ] as AcaciaMark[]) {
    const ink = yellow ? acaciaInk : juanPaint,
      shape = ink.get(width) ?? new Path2D(),
      p = mimosaPoint(...a),
      q = mimosaPoint(...b);
    shape.moveTo(p.x, p.z);
    shape.lineTo(q.x, q.z);
    ink.set(width, shape);
  }
  const ojedaDeck = new Path2D(),
    ojedaMedians = new Path2D(),
    ojedaInk = new Map<number, Path2D>();
  for (const p of ojedaOutline) ojedaDeck.lineTo(...p);
  ojedaDeck.closePath();
  for (const i of [0, 3]) {
    const row = ojedaRims[i];
    ojedaMedians.moveTo(...row[0]);
    for (const p of row.slice(1)) ojedaMedians.lineTo(...p);
    ojedaMedians.closePath();
  }
  for (const { a, b, width } of ojedaPaint) {
    const row = ojedaInk.get(width) ?? new Path2D();
    row.moveTo(...a);
    row.lineTo(...b);
    ojedaInk.set(width, row);
  }
  const anchor = pilarPoint(0, 0);
  const roundabout = new Path2D(),
    medians = new Path2D(),
    roadInk = new Map<number, Path2D>();
  for (const p of gregorioOutline) roundabout.lineTo(...p);
  roundabout.closePath();
  for (const k of [0, 4, 7]) {
    const row = gregorioRims[k];
    medians.moveTo(...row[0]);
    for (const p of row.slice(1)) medians.lineTo(...p);
    medians.closePath();
  }
  for (const { a, b, width } of gregorioPaint) {
    const row = roadInk.get(width) ?? new Path2D();
    row.moveTo(...a);
    row.lineTo(...b);
    roadInk.set(width, row);
  }
  const profesorDeck = new Path2D(),
    profesorDivider = new Path2D();
  for (const p of profesorOutline) profesorDeck.lineTo(...p);
  profesorDeck.closePath();
  const archRefuge = new Path2D();
  for (const p of profesorRims[2]) archRefuge.lineTo(...p);
  archRefuge.closePath();
  const streetInk = new Map<number, Path2D>();
  for (const { a, b, width } of profesorPaint.slice(profesorRoadMarks)) {
    const row = streetInk.get(width) ?? new Path2D();
    row.moveTo(...a);
    row.lineTo(...b);
    streetInk.set(width, row);
  }
  for (const { lo, hi, radius } of profesorArcs) {
    profesorDivider.moveTo(radius * Math.cos(lo), radius * Math.sin(lo));
    profesorDivider.arc(0, 0, radius, lo, hi);
  }
  for (const p of pilarBoundary) pilar.lineTo(...p);
  pilar.closePath();
  for (const p of mercedesGarden) estate.lineTo(...p);
  estate.closePath();
  for (const { a, b, width, yellow } of pilarMarks) {
    const color = yellow ? gold : paint;
    const stripe = color.get(width) ?? new Path2D();
    stripe.moveTo(...a);
    stripe.lineTo(...b);
    color.set(width, stripe);
  }
  // Paths are cached by width. The high-zoom map shares the world stencil.
  const court = new Path2D(),
    track = new Path2D(),
    enamel = new Map<number, Path2D>();
  if (origin) {
    const stations = [
      arenaStart,
      ...Array.from({ length: 582 }, (_, i) => i - 9),
      arenaEnd,
    ];
    for (const u of stations) {
      court.lineTo(u, westCurb(u));
      if (u >= 38) track.lineTo(u, cycleAxis(u) - pathWidth / 2);
    }
    for (const u of stations.reverse()) {
      court.lineTo(u, arenaRight(u));
      if (u >= 38) track.lineTo(u, cycleAxis(u) + pathWidth / 2);
    }
    court.closePath();
    track.closePath();
    const draw = (a: [number, number], b: [number, number], width: number) => {
      const path = enamel.get(width) ?? new Path2D();
      path.moveTo(...a);
      path.lineTo(...b);
      enamel.set(width, path);
    };
    for (const { a, b, width } of arenaStrokes) draw(a, b, width);
    for (const s of arenaCrossings)
      for (const [q, width] of s.bike ?? [])
        draw(crossOffset(s, s.lo, q), crossOffset(s, s.hi, q), width);
  }
  if (origin) {
    for (const {
      origin: [x, z],
      parts,
    } of flickSites)
      for (const { ring, floors } of parts)
        shape(
          ring.map(([u, v]) => [x + u, z + v]),
          floors >= 6 ? "#ae6a56" : floors >= 3 ? "#b79676" : "#927664",
        );
    // Keep the opposite winding of the internal courtyards so that
    // the map exposes the same gaps as the roof and the collision mesh.
    for (const { raw, wells } of residences) {
      const path = new Path2D();
      for (const ring of [raw.slice(1), ...wells]) {
        path.moveTo(ring[0] / 10, ring[1] / 10);
        for (let i = 2; i < ring.length; i += 2)
          path.lineTo(ring[i] / 10, ring[i + 1] / 10);
        path.closePath();
      }
      paths.push({
        path,
        color: raw[0] >= 186 ? "#ae6a56" : raw[0] >= 93 ? "#b79676" : "#927664",
        line: false,
      });
    }
    for (const { raw, floors } of ramblas) {
      const points: number[][] = [];
      for (let j = 1; j < raw.length; j += 2)
        points.push([raw[j] / 10, raw[j + 1] / 10]);
      shape(
        points,
        floors === 0 ? "#789a9f" : floors >= 7 ? "#a86049" : "#b4977c",
      );
    }
    for (const { ring, floors } of block.parts)
      shape(
        ring.map(([x, z]) => [x + block.origin[0], z + block.origin[1]]),
        floors < 3 ? "#967963" : floors === 5 ? "#c27254" : "#bd9270",
      );
    const area = (
      outline: { points: number[][] },
      color: string,
      line = false,
    ) => {
      shape(
        outline.points.map(([d, q]) => {
          const { x, z } = offset(origin, d, q);
          return [x, z];
        }),
        color,
        line,
      );
    };
    for (const home of homes.homes) {
      for (const [ring, color] of [
        [home.roof, "#ad6a56"],
        [home.terrace, "#d29975"],
        [home.well, "#574841"],
      ] as const) {
        area({ points: ring.map(([u, e]) => [u, -e]) }, color);
      }
    }
    area(plan.park, "#286049");
    for (const pond of [plan.lake, plan.pond]) area(pond, "#307c8d");
    for (const court of [plan.green, plan.turf, plan.gym, plan.fitness])
      area(court, "#47906c");
    for (const court of [plan.playground, plan.sport, plan.multi, plan.red])
      area(court, "#b47055");
    for (const plaza of [plan.palms, plan.square, plan.landing])
      area(plaza, "#96896a");
    for (const building of [
      plan.cafe,
      plan.east,
      plan.west,
      plan.hutA,
      plan.hutB,
    ])
      area(building, "#ccad87");
    area(plan.terrace, "#957155");
    for (const track of [plan.track, plan.running, plan.avenue])
      area(track, "#dad9ac97", true);
  }
  for (const [row, id] of Object.entries(buildings)) {
    if (id !== 289163235 && id !== 838329801) continue;
    const coords = row.split(",").map((n) => Number(n) / 10);
    const points = [];
    for (let i = 0; i < coords.length; i += 2)
      points.push([coords[i], coords[i + 1]]);
    shape(points, "#526678");
  }
  return (
    ctx: CanvasRenderingContext2D,
    x: number,
    z: number,
    scale: number,
    marks = false,
  ) => {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(scale, scale);
    if (!marks)
      for (const { path, color, line } of paths) {
        ctx.fillStyle = color;
        ctx.strokeStyle = line ? color : "#eef8df4d";
        ctx.lineWidth = line ? 2.4 : Math.max(0.66, 1 / scale);
        if (!line) ctx.fill(path);
        ctx.stroke(path);
      }
    else if (origin && scale > 1.3) {
      ctx.save();
      ctx.translate(profesorRing.x, profesorRing.z);
      ctx.fillStyle = "#717276";
      ctx.fill(profesorDeck);
      ctx.fillStyle = "#b9b19d";
      ctx.fill(archRefuge);
      for (const { x, z } of archTrees) {
        ctx.beginPath();
        ctx.arc(x - profesorRing.x, z - profesorRing.z, 1.04, 0, Math.PI * 2);
        ctx.fillStyle = "#60784d";
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, profesorRing.radius, 0, Math.PI * 2);
      ctx.fillStyle = "#5d784e";
      ctx.fill();
      ctx.strokeStyle = "#ddd9c5";
      ctx.lineWidth = Math.max(0.24, 1 / scale);
      ctx.stroke();
      ctx.lineCap = "butt";
      ctx.strokeStyle = "#fcf5dd";
      ctx.lineWidth = Math.max(0.17, 1.35 / scale);
      ctx.stroke(profesorDivider);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = "#717276";
      ctx.fill(juanDeck);
      ctx.strokeStyle = "#fcf5dd";
      ctx.lineCap = "butt";
      for (const [w, row] of juanPaint) {
        ctx.lineWidth = w;
        ctx.stroke(row);
      }
      ctx.strokeStyle = "#f1bc49";
      for (const [w, row] of acaciaInk) {
        ctx.lineWidth = w;
        ctx.stroke(row);
      }
      ctx.save();
      ctx.translate(ojeda.x, ojeda.z);
      ctx.fillStyle = "#717276";
      ctx.fill(ojedaDeck);
      ctx.fillStyle = "#c6b89f";
      ctx.fill(ojedaMedians);
      ctx.beginPath();
      ctx.arc(0, 0, ojeda.radius, 0, 2 * Math.PI);
      ctx.fillStyle = "#527449";
      ctx.fill();
      ctx.lineWidth = 0.29;
      ctx.strokeStyle = "#ddd9c5";
      ctx.stroke();
      ctx.lineWidth = 3.1;
      for (let k = 1; k < ojedaBeds.length; k++) {
        ctx.strokeStyle =
          k === 4 || k === 10
            ? "#b5aa94"
            : k === 2 || k === 7
              ? "#653540"
              : "#41462e";
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          19.77,
          (ojedaBeds[k - 1] * Math.PI) / 180,
          (ojedaBeds[k] * Math.PI) / 180,
        );
        ctx.stroke();
      }
      ctx.strokeStyle = "#fcf5dd";
      for (const [w, row] of ojedaInk) {
        ctx.lineWidth = w;
        ctx.stroke(row);
      }
      ctx.restore();
      ctx.translate(gregorio.x, gregorio.z);
      ctx.fillStyle = "#717276";
      ctx.fill(roundabout);
      ctx.fillStyle = "#b9b19d";
      ctx.fill(medians);
      ctx.beginPath();
      ctx.arc(0, 0, gregorio.radius, 0, 2 * Math.PI);
      ctx.fillStyle = "#55764b";
      ctx.fill();
      ctx.strokeStyle = "#ddd9c5";
      ctx.lineWidth = 0.28;
      ctx.stroke();
      ctx.lineCap = "butt";
      ctx.lineWidth = 2.77;
      ctx.strokeStyle = "#653540";
      for (const [a, b] of gregorioSurvey.beds) {
        ctx.beginPath();
        ctx.arc(0, 0, 21.87, (a * Math.PI) / 180, (b * Math.PI) / 180);
        ctx.stroke();
      }
      ctx.strokeStyle = "#fcf5dd";
      for (const [w, row] of roadInk) {
        ctx.lineWidth = w;
        ctx.stroke(row);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(anchor.x, anchor.z);
      ctx.fillStyle = "#717276";
      ctx.fill(pilar, "evenodd");
      ctx.fillStyle = "#728451";
      ctx.fill(estate);
      ctx.lineCap = "butt";
      for (const [width, stripe] of gold) {
        ctx.strokeStyle = "#f1bc49";
        ctx.lineWidth = width;
        ctx.stroke(stripe);
      }
      ctx.strokeStyle = "#fcf5dd";
      for (const [width, stripe] of paint) {
        ctx.lineWidth = width;
        ctx.stroke(stripe);
      }
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.save();
      ctx.translate(profesorRing.x, profesorRing.z);
      ctx.strokeStyle = "#fcf5dd";
      ctx.lineCap = "butt";
      for (const [w, row] of streetInk) {
        ctx.lineWidth = w;
        ctx.stroke(row);
      }
      ctx.restore();
      ctx.arc(farinos.x, farinos.z, farinos.kerb, 0, Math.PI * 2);
      ctx.fillStyle = "#647d46";
      ctx.fill();
      ctx.strokeStyle = "#fcf5dd";
      ctx.beginPath();
      for (const [i, [u, v]] of apron.entries()) {
        const p = pad(u, v);
        if (!i) ctx.moveTo(p.x, p.z);
        else ctx.lineTo(p.x, p.z);
      }
      ctx.fillStyle = "#717276";
      ctx.fill();
      for (const { a, b, width } of [...shoppingMarks, ...padMarks]) {
        ctx.beginPath();
        ctx.lineWidth = width;
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      for (const [origin, strokes] of [
        [albahaca, schoolStrokes],
        [avenueOrigin, avenueStrokes],
      ] as const) {
        ctx.save();
        ctx.translate(origin.x, origin.z);
        for (const { a, b, width } of strokes) {
          ctx.beginPath();
          ctx.lineWidth = width;
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.beginPath();
      for (const sign of [-1, 1])
        for (let i = 0; i < upperPanels.length; i++) {
          const u = upperPanels[sign < 0 ? i : upperPanels.length - 1 - i];
          const p = upperPoint(u, sign * upperLip(u, sign));
          ctx.lineTo(p.x, p.z);
        }
      ctx.closePath();
      ctx.fillStyle = "#717276";
      ctx.fill();
      ctx.beginPath();
      for (const p of haraldOutline) ctx.lineTo(p.x, p.z);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.translate(harald.x, harald.z);
      for (const { a, b, width } of haraldMarks) {
        ctx.beginPath();
        ctx.lineWidth = width;
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.restore();
      if (net.diaz.size) {
        ctx.save();
        ctx.beginPath();
        for (const p of diazOutline) ctx.lineTo(p.x, p.z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#999181";
        ctx.beginPath();
        for (const p of diazIsland) ctx.lineTo(p.x, p.z);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#53664d";
        for (const bed of diazBeds) {
          ctx.beginPath();
          ctx.arc(bed.x, bed.z, bed.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.translate(diaz.x, diaz.z);
        ctx.strokeStyle = "#fcf5dd";
        for (const { a, b, width } of diazMarks) {
          ctx.beginPath();
          ctx.lineWidth = width;
          ctx.moveTo(...a);
          ctx.lineTo(...b);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.translate(matias.x, matias.z);
      ctx.rotate(matias.yaw);
      ctx.fillStyle = "#717276";
      ctx.fill(court);
      ctx.fillStyle = "#a65c4e";
      ctx.fill(track);
      ctx.strokeStyle = "#fcf5dd";
      ctx.lineCap = "butt";
      for (const [width, path] of enamel) {
        ctx.lineWidth = width;
        ctx.stroke(path);
      }
      ctx.restore();
      ctx.translate(upperOrigin.x, upperOrigin.z);
      ctx.strokeStyle = "#fcf5dd";
      for (const { a, b, width } of upperStrokes) {
        ctx.beginPath();
        ctx.lineWidth = width;
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.restore();
      ctx.translate(alferez.x, alferez.z);
      ctx.strokeStyle = "#fcf5dd";
      for (const { a, b, width } of alferezMarks) {
        ctx.beginPath();
        ctx.lineWidth = width;
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.translate(feria.x, feria.z);
      ctx.beginPath();
      ctx.arc(0, 0, feria.kerb, 0, 2 * Math.PI);
      ctx.fillStyle = "#dfd5bc";
      ctx.fill();
      ctx.strokeStyle = "#fcf5dd";
      for (const { a, b, width } of feriaMarks) {
        ctx.beginPath();
        ctx.lineWidth = width;
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.translate(centre.x, centre.z);
      ctx.rotate(centre.yaw);
      ctx.fillStyle = "#577053";
      ctx.strokeStyle = "#fcf5dd";
      ctx.lineWidth = 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, island, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const { a, b, width } of markings) {
        ctx.beginPath();
        ctx.lineWidth = width;
        ctx.moveTo(a[1], a[0]);
        ctx.lineTo(b[1], b[0]);
        ctx.stroke();
      }
      ctx.lineWidth = 0.18;
      ctx.setLineDash([2.5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, divider, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = "#fff6d8";
      ctx.lineCap = "butt";
      for (const { a, b, width } of segura) {
        ctx.lineWidth = Math.max(0.56 / scale, width);
        ctx.beginPath();
        ctx.moveTo(a.x, a.z);
        ctx.lineTo(b.x, b.z);
        ctx.stroke();
      }
      ctx.translate(origin.x, origin.z);
      ctx.rotate(origin.yaw);
      ctx.strokeStyle = "#fff6d8";
      ctx.lineCap = "butt";
      for (const line of hoyaStrokes) {
        const { a, b, width } = line;
        ctx.strokeStyle = "blue" in line && line.blue ? "#2d7ac6" : "#fff6d8";
        ctx.lineWidth = Math.max(0.56 / scale, width);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
    }
    ctx.restore();
  };
}
