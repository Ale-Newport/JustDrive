import { loadRelief } from "./load-relief.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Network, normalize, angle } from "../core/network.ts";
const binary = (k) =>
  new Uint8Array(gunzipSync(readFileSync("public/world/" + k + ".bin"))).buffer;
const meta = JSON.parse(readFileSync("public/world/manifest.json"));
const net = new Network(
  meta,
  JSON.parse(new TextDecoder().decode(binary("network"))),
  new Int32Array(binary("positions")),
  new Uint32Array(binary("edges")),
);
net.heights = new Uint16Array(binary("height"));
const { Palmas } = await import("../core/palmas.ts");
const layer = (k) =>
  new Uint8Array(gunzipSync(readFileSync("public/palmas/" + k + ".bin")));
net.palmas = new Palmas(layer("mdt"), layer("detail"), layer("city"));
net.relief = loadRelief();
net.profileStructures();
const start = 20021;
const rows = [];
for (const [town, stats] of Object.entries(meta.municipalities)) {
  const area = net.data.places.find((a) => normalize(a[0]) === normalize(town));
  if (!area) throw Error(town);
  const target = net.nearest({ x: area[1] / 10, z: area[2] / 10 }, 2200, true);
  const path = target.edge ? net.route(start, target.edge) : [];
  let metres = 0,
    warnings = 0;
  for (const [k, i] of path.entries()) {
    if (k && !net.choices(path[k - 1]).includes(i))
      throw Error("Conexión no permitida");
    const { a, b, yaw } = net.segment(i);
    const grade =
      Math.abs(net.roadHeight(a, i) - net.roadHeight(b, i)) / net.len(i);
    if (
      grade > 0.2 ||
      (k && Math.abs(angle(yaw - net.segment(path[k - 1]).yaw)) > 2.36)
    )
      warnings++;
    metres += net.len(i);
  }
  const pct = (x) => (((x || 0) * 100) / stats.m).toFixed(1) + "%";
  rows.push(
    "| " +
      [
        town,
        (stats.m / 1000).toFixed(1),
        pct(stats.lanes),
        pct(stats.width),
        pct(stats.limit),
        metres ? (metres / 1000).toFixed(1) : "Sin ruta",
        path.length ? warnings : "—",
      ].join(" | ") +
      " |",
  );
}
const doc = [
  "# Informe insular · " + meta.stamp.slice(0, 10),
  "",
  "Los kilómetros miden ejes importados, con ambas calzadas si tienen geometrías separadas. A cada vía OSM se le asigna el municipio más cercano a su nodo intermedio. Los porcentajes indican longitud con etiquetas numéricas simples. No miden exactitud ni exhaustividad.",
  "",
  "El agente de prueba recorre el grafo desde Hoya del Enamorado hasta la vía seleccionable más próxima al topónimo OSM o a un punto representativo del municipio. Comprueba los sentidos y las restricciones modeladas. Señala para revisión tramos con más de un 20 % de pendiente aparente en la superficie de conducción gc-mdt-1 y lp-1 o un giro de más de 135°. No prueba el paso de un coche ni acredita itinerarios de examen.",
  "",
  "| Municipio | km | Carriles | Ancho | Límite | Ruta km | Revisar |",
  "|---|---:|---:|---:|---:|---:|---:|",
  ...rows,
  "",
  "© colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright). [Créditos del relieve y alcance](fuentes.md).",
  "",
].join("\n");
writeFileSync("docs/cobertura.md", doc);
console.log(rows.join("\n"));
