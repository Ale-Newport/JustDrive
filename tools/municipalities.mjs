import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
const run = (wet) => {
  if (!process.argv.includes("--from-audits"))
    execFileSync(
      process.execPath,
      [
        "--import",
        "tsx",
        "tools/autodrive.mjs",
        "--island",
        ...(wet ? ["--wet"] : []),
      ],
      { stdio: "inherit" },
    );
  const data = JSON.parse(
    readFileSync(".cache/island-audit" + (wet ? "-wet" : "") + ".json"),
  );
  assert.equal(new Set(data.map((r) => r.goal)).size, 21);
  assert.ok(
    data.every(
      (r) =>
        r.arrived &&
        r.wet === wet &&
        !r.resets &&
        r.drivenKm > 0 &&
        r.lastIndex === r.segments - 1,
    ),
  );
  return data;
};
const [dry, rain] = [run(false), run(true)];
const progress = execFileSync(
  process.execPath,
  ["--import", "tsx", "tools/sectors.mjs"],
  { encoding: "utf8" },
).trim();
const num = (n) => n.toFixed(2).replace(".", ",");
const sum = (rows) => num(rows.reduce((value, r) => value + r.drivenKm, 0));
const doc = [
  "# Prueba de conducción a 21 destinos municipales",
  "",
  "Desde Hoya del Enamorado, el compacto automático sigue rutas calculadas en la red map-261220 con relieve gc-mdt-1 y lp-1. Se muestrean los cuatro puntos de contacto del coche en cada paso físico. La adherencia y la rodadura dependen del tipo de firme importado cuando se conoce. En los tramos sin ese dato se mantiene el modelo de asfalto. Prueba independiente de gráficos y tráfico a 120 Hz, con mandos actualizados a 20 Hz. Una llegada exige alcanzar el último segmento y proyectar el vehículo a menos de 2 m de su extremo longitudinal. El ensayo falla si el coche necesita recolocación, se atasca, se desvía demasiado o agota el tiempo.",
  "",
  "Las 42 sesiones terminaron sin recolocaciones. Suma de distancias redondeadas en seco de " +
    sum(dry) +
    " km y en mojado de " +
    sum(rain) +
    " km. Muchos itinerarios comparten tramos. Estas cifras no representan kilómetros únicos ni acreditan la circulación legal. No se simulan en este ensayo otros agentes, prioridad, señales, obstáculos urbanos ni cruces a distinto nivel en la imagen.",
  "",
  "El indicador de seguimiento combina distancia al centro de carril estimado en metros y 0,6 veces la diferencia angular absoluta en radianes. La tabla muestra el valor máximo de ambas sesiones. El umbral de recolocación es el mayor entre 5 y media anchura más 1,6. Puede haber invasión de otro carril por debajo del umbral.",
  "",
  "## Alcance por sectores",
  "",
  "![Mapa de sectores de un kilómetro con la longitud incluida en las rutas](media/sectores.svg)",
  "",
  progress,
  "",
  "El color indica qué parte de los ejes de conducción de cada celda pertenece a itinerarios que terminaron en ambas condiciones. Incluye los segmentos iniciales y finales completos aunque el coche empiece o termine dentro de ellos. Una celda al 100 % sigue pendiente de verificación presencial, de sentidos y de señalización. El espacio sin color carece de ejes en el grafo de conducción. La red de prueba incorpora los ajustes locales y las subdivisiones que usa el vehículo.",
  "",
  "El mismo comando crea `.cache/sectores.html`. Elige una celda, Hoya, Siete Palmas o la GC-23 y pulsa «Ver las calles de este sector». La cuadrícula local mide 100 m. Con el foco en el mapa, las flechas cambian de sector, Intro muestra las calles y Esc vuelve a la isla. Selecciona un eje en el plano o en la lista de tramos para consultar su presencia en las 21 rutas y las etiquetas numéricas simples de carriles, anchura y límite. Las líneas están recortadas en los bordes de cada celda. La cuadrícula se alinea con los ejes este y norte de REGCAN95, UTM 28 N.",
  "",
  "En la vista de rutas se muestran también en violeta los once ejes de las [dos travesías de la GC-23](pruebas.md#prueba-de-la-gc-23-con-4-gib-declarados). Los extremos iniciales y finales solo se recorrieron en parte. Estos ensayos no incrementan los porcentajes de las rutas municipales. Si los identificadores o las coordenadas de los ejes registrados dejan de coincidir con la red al regenerar el informe, la capa de las travesías se omite.",
  "",
  "## Recorridos",
  "",
  "| Destino | Tramos | km en seco | km en mojado | Máximo de seguimiento |",
  "|---|---:|---:|---:|---:|",
  ...dry.map((r, j) => {
    const w = rain[j];
    assert.equal(r.goal, w.goal);
    assert.equal(r.segments, w.segments);
    return (
      "| " +
      [
        r.goal,
        r.segments,
        num(r.drivenKm),
        num(w.drivenKm),
        num(Math.max(r.peak, w.peak)),
      ].join(" | ") +
      " |"
    );
  }),
  "",
  "Para reproducir ambos recorridos por destino y regenerar esta tabla, ejecuta `node tools/municipalities.mjs` después de preparar las capas. Los detalles quedan en la carpeta local .cache. [Cobertura por atributo](cobertura.md) · [Procedencia](fuentes.md).",
  "",
];
writeFileSync("docs/recorridos.md", doc.join("\n"));
