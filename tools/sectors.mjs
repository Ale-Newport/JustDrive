import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const side = 1000;
const key = (x, z) => x + "," + z;

// Split even very long, oblique links at every kilometre boundary.
// Half-open cells assign a road exactly on a boundary to just one side.
export function splitLink(x, z, X, Z, add) {
  const dx = X - x,
    dz = Z - z,
    length = Math.hypot(dx, dz);
  if (!length) return;
  const cuts = [0, 1];
  for (const [a, b] of [
    [x, X],
    [z, Z],
  ]) {
    for (
      let p = side * (1 + Math.floor(Math.min(a, b) / side));
      p < Math.max(a, b);
      p += side
    )
      cuts.push((p - a) / (b - a));
  }
  cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const k = cuts[i] - cuts[i - 1];
    if (k < 1e-12) continue;
    const t = cuts[i - 1] + k / 2;
    add(
      Math.floor((x + dx * t) / side),
      Math.floor((z + dz * t) / side),
      length * k,
      x + dx * cuts[i - 1],
      z + dz * cuts[i - 1],
      x + dx * cuts[i],
      z + dz * cuts[i],
    );
  }
}

export function pairedRoutes(dry, rain, count) {
  assert.equal(dry.length, rain.length);
  const included = new Set();
  const destinations = new Set();
  for (const [i, d] of dry.entries()) {
    const w = rain[i];
    assert.ok(!destinations.has(d.goal));
    destinations.add(d.goal);
    assert.equal(d.goal, w.goal);
    assert.ok(!d.wet && w.wet);
    for (const row of [d, w]) {
      assert.ok(
        row.arrived &&
          !row.resets &&
          row.segments > 0 &&
          row.lastIndex === row.segments - 1,
      );
      assert.equal(row.route.length, row.segments);
    }
    assert.deepEqual(d.route, w.route);
    for (const edge of d.route) {
      assert.ok(
        Number.isInteger(edge) && edge !== 0 && Math.abs(edge) <= count,
      );
      included.add(Math.abs(edge));
    }
  }
  return included;
}

const palette = ["#c9d2d3", "#c67742", "#227975", "#073e45"];
const level = (d, total) =>
  !d ? 0 : Math.abs(d - total) < 1e-6 ? 3 : d < 0.5 * total ? 1 : 2;
const es = (n) => n.toFixed(1).replace(".", ",");
// A corridor drive is separate evidence. Never add its edges to the
// municipal coverage numerator. Omit the layer on a different geometry.
export function corridorEvidence(net, report) {
  const traces = {};
  for (const dir of ["south", "north"]) {
    const run = report.runs.final[dir];
    if (!run?.done || !run.edges.length || run.covered.length !== 2) return {};
    for (const [i, e] of run.edges.entries()) {
      if (!net.gc23.byEdge.has(e) || net.way(e)[2] !== "GC-23") return {};
      const a = net.node(net.from(e)),
        b = net.node(net.to(e));
      const ref = report.geometry[e];
      if (
        !ref ||
        [net.way(e)[0], a.x, a.z, b.x, b.z].some((v, j) => v !== ref[j])
      )
        return {};
      traces[e] = {
        dir,
        end: i === 0 || i === run.edges.length - 1,
        covered: run.covered.includes(e),
      };
    }
  }
  return traces;
}

export function writeSectorMaps(dry, rain, net) {
  // The driving graph includes all local survey splits and adjustments.
  // Never interpret a recorded route on the shorter, pre-survey graph.
  const meta = net.meta;
  assert.deepEqual(
    dry.map((r) => r.goal),
    Object.keys(meta.municipalities),
  );
  const n = net.edges.length / 3;
  assert.equal(n, net.lengths.length - 1);
  const included = pairedRoutes(dry, rain, n);
  const grid = new Map();
  // Draw only the selected kilometre. Store the clipped endpoints
  // in local decimetres and use the sign to mark tested geometry.
  // Never infer a direction of travel from the coverage bit.
  const streets = new Map();
  let metres = 0,
    unique = 0;
  for (let j = 0; j < n; j++) {
    const { x, z } = net.node(net.from(j + 1));
    const { x: X, z: Z } = net.node(net.to(j + 1));
    const w = net.way(j + 1);
    const seen = included.has(j + 1),
      len = Math.hypot(X - x, Z - z);
    metres += len;
    if (seen) unique += len;
    splitLink(x, z, X, Z, (u, q, m, x0, z0, x1, z1) => {
      const id = key(u, q);
      let lines = streets.get(id);
      if (!lines) streets.set(id, (lines = []));
      lines.push(
        Math.round((x0 - side * u) * 10),
        Math.round((z0 - side * q) * 10),
        Math.round((x1 - side * u) * 10),
        Math.round((z1 - side * q) * 10),
        seen ? j + 1 : -j - 1,
        net.edges[j * 3 + 2],
      );
      let r = grid.get(id);
      if (!r) grid.set(id, (r = [u, q, 0, 0, 0, 0, 0]));
      r[2] += m;
      if (seen) r[3] += m;
      if (w[5] > 0) r[4] += m;
      if (w[6] > 0) r[5] += m;
      if (w[7] > 0) r[6] += m;
    });
  }
  const rows = [...grid.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [k, ref] of [
    [2, metres],
    [3, unique],
  ])
    assert.ok(Math.abs(rows.reduce((sum, r) => sum + r[k], 0) - ref) < 1e-4);
  const minX = Math.min(...rows.map((r) => r[0])),
    minZ = Math.min(...rows.map((r) => r[1]));
  const width = Math.max(...rows.map((r) => r[0])) - minX + 1;
  const height = Math.max(...rows.map((r) => r[1])) - minZ + 1;
  const size = Math.max(width, height);
  const counts = palette.map(() => 0),
    paths = palette.map(() => "");
  for (const [x, z, total, d] of rows) {
    const b = level(d, total);
    counts[b]++;
    paths[b] += "M" + (x - minX) * 10 + " " + (z - minZ) * 10 + "h9v9h-9z";
  }
  const labels = [
    "Sin ruta de prueba",
    "Menos del 50 %",
    "Del 50 % a menos del 100 %",
    "100 % de los ejes",
  ];
  const description =
    "En " +
    rows.length +
    " sectores con vías se identifican " +
    included.size +
    " segmentos distintos incluidos en las rutas de prueba. Suman " +
    es(unique / 1000) +
    " km de los " +
    es(metres / 1000) +
    " km de ejes de la red de conducción. " +
    counts[3] +
    " sectores tienen todos sus ejes incluidos, " +
    (counts[1] + counts[2]) +
    " tienen cobertura parcial y " +
    counts[0] +
    " quedan fuera de estos recorridos.";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="655" viewBox="0 0 1000 655">
<title>Gran Canaria · Rutas de prueba desde Hoya del Enamorado</title>
<desc>${description}</desc>
<rect width="1000" height="655" fill="#f7f5ee"/>
<g font-family="system-ui,sans-serif" fill="#17353e">
<text x="40" y="46" font-size="26" font-weight="700">Gran Canaria · Rutas de prueba</text>
<text x="40" y="72" font-size="16">21 destinos en seco y en mojado · Sectores de 1 km²</text>
<g transform="translate(40 90) scale(${510 / (size * 10)})">
${paths.map((d, i) => '<path fill="' + palette[i] + '" d="' + d + '"/>').join("\n")}
<rect x="${(45 - minX) * 10 - 3}" y="${(11 - minZ) * 10 - 3}" width="15" height="25" fill="none" stroke="#bd303d" stroke-width="2.5"/>
<path d="M0 ${size * 10 - 6}h100" stroke="#15363c" stroke-width="3"/><text x="0" y="${size * 10 - 14}" font-size="16">10 km</text></g>
<text x="602" y="139" font-size="47" font-weight="700">${es((100 * unique) / metres)} %</text>
<text x="602" y="168" font-size="18">de la longitud de los ejes</text>
<text x="602" y="194" font-size="17">${es(unique / 1000)} km sin repetir segmentos</text>
<text x="602" y="259" font-size="16" font-weight="700">Porcentaje de cada sector</text>
${labels.map((l, i) => `<rect x="602" y="${285 + 40 * i}" width="20" height="20" fill="${palette[i]}"/><text x="636" y="${301 + 40 * i}" font-size="16">${l}</text><text x="956" y="${301 + 40 * i}" font-size="17" text-anchor="end" font-weight="700">${counts[i]}</text>`).join("\n")}
<rect x="603" y="477" width="17" height="20" fill="none" stroke="#bd303d" stroke-width="2.5"/>
<text x="636" y="493" font-size="16">Hoya y Siete Palmas</text>
<text x="602" y="544" font-size="15">Se cuentan los ejes de las rutas simuladas.</text>
<text x="602" y="568" font-size="15">Queda pendiente la verificación en calle.</text>
<text x="40" y="631" font-size="14">© colaboradores de OpenStreetMap · ${meta.stamp.slice(0, 10)} · JustDrive</text>
</g></svg>\n`;
  writeFileSync("docs/media/sectores.svg", svg);
  const template = readFileSync(
    new URL("./sector-view.html", import.meta.url),
    "utf8",
  );
  // The displayed percentage must be in the same class as the SVG.
  const basisPoints = (d, m) => {
    const p = Math.round((10000 * d) / m);
    switch (level(d, m)) {
      case 0:
        return 0;
      case 1:
        return Math.max(1, Math.min(4999, p));
      case 2:
        return Math.min(9999, p);
      default:
        return 10000;
    }
  };
  const cells = rows.map(([x, z, m, ...rest]) => [
    x,
    z,
    Math.round(m * 1000),
    ...rest.map((d) => basisPoints(d, m)),
  ]);
  const report = JSON.parse(
    readFileSync(
      new URL("../docs/gc23-corredor-45.json", import.meta.url),
      "utf8",
    ),
  );
  const marker = /\/\*DATA\*\/\s*null/;
  assert.ok(marker.test(template));
  writeFileSync(
    ".cache/sectores.html",
    template.replace(
      marker,
      // Map names are external text. Escape inline script terminators,
      // and use a replacer function so dollar signs stay literal.
      () =>
        JSON.stringify({
          cells,
          streets: Object.fromEntries(streets),
          corridor: corridorEvidence(net, report),
          roads: net.data.roads.map((w) => [w[1], w[2], w[5], w[6], w[7]]),
          minX,
          minZ,
          size,
          palette,
          labels,
          date: meta.stamp.slice(0, 10),
        }).replaceAll("<", "\\u003c"),
    ),
  );
  return description;
}

if (import.meta.main) {
  const { net } = await import("./load-network.mjs");
  const { normalize } = await import("../core/network.ts");
  const audit = (suffix) =>
    JSON.parse(readFileSync(".cache/island-audit" + suffix + ".json", "utf8"));
  const dry = audit(""),
    wet = audit("-wet");
  // Check the graph as well as equality of the two runs if regenerating
  // the report from an existing pair of audits.
  for (const row of dry) {
    const [, x, z] = net.data.places.find(
      (a) => normalize(a[0]) === normalize(row.goal),
    );
    const target = net.nearest({ x: x / 10, z: z / 10 }, 2200, true).edge;
    assert.deepEqual(row.route, net.route(20021, target));
  }
  console.log(writeSectorMaps(dry, wet, net));
}
