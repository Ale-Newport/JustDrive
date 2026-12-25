import { distance, type Network, type Point } from "./network.ts";

// Places of the island with their own difficulties. The notes describe what
// the map has there. The start and the goal are looked up on the road.
export type Zone = {
  id: string;
  name: string;
  level: "Primeros pasos" | "Ciudad" | "Carretera" | "Autovía" | "Montaña";
  intro: string;
  at: [number, number];
  radius: number;
  start: [number, number];
  goal: [number, number];
  // A road that the drive has to use, although there is a shorter way.
  via?: [x: number, z: number, ref: string];
  cases: string[];
};
export const zones: Zone[] = [
  {
    id: "sietepalmas",
    name: "Siete Palmas",
    level: "Primeros pasos",
    intro: "Avenidas anchas, glorietas seguidas y mucha gente cruzando.",
    at: [45500, 11200],
    radius: 1300,
    start: [46106, 11012],
    goal: [45522, 11577],
    cases: [
      "Varias glorietas seguidas: apaga el intermitente al salir de cada una antes de pensar en la siguiente",
      "Entradas y salidas de centros comerciales: coches que frenan de pronto para aparcar",
      "Avenidas de dos carriles por sentido: circula por el derecho si no vas a girar",
    ],
  },
  {
    id: "vegueta",
    name: "Vegueta y Triana",
    level: "Ciudad",
    intro: "Casco antiguo con calles estrechas de un solo sentido.",
    at: [49150, 11500],
    radius: 750,
    start: [48900, 10950],
    goal: [49285, 11721],
    cases: [
      "Calles de sentido único: comprueba la señal antes de girar",
      "Calzada y acera al mismo nivel: 20 km/h y prioridad para quien va a pie",
      "Esquinas sin visibilidad: asómate despacio",
    ],
  },
  {
    id: "puerto",
    name: "El Puerto y Las Canteras",
    level: "Ciudad",
    intro: "Mucho peatón, semáforos y coches buscando aparcamiento.",
    at: [47550, 7300],
    radius: 1300,
    start: [47524, 8240],
    goal: [47598, 7026],
    cases: [
      "Peatones que salen entre coches aparcados en dirección a la playa",
      "Doble fila: mira el espejo y señaliza antes de rodearla",
      "Semáforos seguidos: no entres en el cruce si la cola no avanza",
    ],
  },
  {
    id: "isleta",
    name: "La Isleta",
    level: "Ciudad",
    intro: "Cuadrícula de calles cortas con cruces cada pocos metros.",
    at: [48100, 5700],
    radius: 850,
    start: [48058, 5849],
    goal: [48250, 5300],
    cases: [
      "Un cruce cada cincuenta metros: trata cada esquina como un ceda",
      "Cuestas con STOP arriba: práctica de arranque en pendiente",
      "Coches aparcados en los dos lados: deja un metro para las puertas",
    ],
  },
  {
    id: "ciudadalta",
    name: "Escaleritas y Schamann",
    level: "Ciudad",
    intro: "Ciudad Alta: cuestas, guaguas y calles de barrio.",
    at: [47250, 10200],
    radius: 1100,
    start: [47092, 9725],
    goal: [47466, 10481],
    cases: [
      "Paradas de guagua: cede cuando señalice que sale",
      "Arranque en cuesta con coches muy cerca por detrás",
      "Colegios y mercados: a su hora, velocidad de paso",
    ],
  },
  {
    id: "tafira",
    name: "Tafira y Monte Lentiscal",
    level: "Carretera",
    intro: "Travesía larga con curvas, muros y entradas a fincas.",
    at: [43800, 17300],
    radius: 1500,
    start: [45779, 14900],
    goal: [43370, 17750],
    cases: [
      "Travesía: el límite baja a 50 aunque parezca carretera",
      "Portones y muros que tapan la salida de los coches",
      "Ciclistas en subida: metro y medio y sin prisas",
    ],
  },
  {
    id: "circunvalacion",
    name: "Circunvalación GC-3",
    level: "Autovía",
    intro: "Enlaces, túneles y cambios de carril entre barrios.",
    at: [45600, 14300],
    radius: 3300,
    start: [46419, 13486],
    goal: [43305, 11605],
    via: [46650, 14521, "GC-3"],
    cases: [
      "Túneles: cruce encendido y más distancia",
      "Carriles que se convierten en salida: lee los paneles con tiempo",
      "Incorporaciones cortas: ajusta la velocidad para dejar hueco",
    ],
  },
  {
    id: "gc1",
    name: "Autopista GC-1",
    level: "Autovía",
    intro: "Tres carriles hacia el sur y el aeropuerto, con viento de costado.",
    at: [50900, 27800],
    radius: 5200,
    start: [51183, 28663],
    goal: [47771, 36536],
    via: [50300, 33000, "GC-1"],
    cases: [
      "Viento racheado: sujeta el volante con las dos manos, sobre todo al pasar camiones",
      "Carril derecho por norma; los otros, para adelantar",
      "Salidas del aeropuerto y polígonos: tráfico que cambia de carril tarde",
    ],
  },
  {
    id: "gc2",
    name: "Costa norte GC-2",
    level: "Autovía",
    intro: "Autovía junto al mar entre Bañaderos y Guía.",
    at: [33500, 7000],
    radius: 5200,
    start: [37560, 6450],
    goal: [28500, 7100],
    cases: [
      "Rachas de viento al salir de cada barranco",
      "Incorporaciones con poca longitud: acelera con decisión",
      "Sol bajo de frente por la tarde: limpia el cristal y aumenta la distancia",
    ],
  },
  {
    id: "telde",
    name: "Telde",
    level: "Ciudad",
    intro: "Cruces con mucho tráfico y barrios con reparto continuo.",
    at: [49900, 23000],
    radius: 1900,
    start: [48900, 22700],
    goal: [50723, 23101],
    cases: [
      "Glorietas con mucho tráfico: entra solo cuando el hueco sea claro",
      "Vehículos de reparto parados: no invadas el otro sentido sin mirar",
      "Barrios sin señales: prioridad a la derecha",
    ],
  },
  {
    id: "arucas",
    name: "Arucas y Firgas",
    level: "Carretera",
    intro: "Carreteras de medianías con cruces y pueblos seguidos.",
    at: [38000, 9900],
    radius: 2700,
    start: [38611, 9566],
    goal: [34676, 10793],
    cases: [
      "Entradas a pueblo: baja a 50 antes de la señal",
      "Tractores y camiones lentos: adelanta solo en recta y con línea discontinua",
      "Curvas ciegas entre muros: pégate a tu derecha",
    ],
  },
  {
    id: "teror",
    name: "Teror",
    level: "Montaña",
    intro: "Subida con curvas enlazadas y firme a menudo húmedo.",
    at: [36300, 15600],
    radius: 2200,
    start: [36191, 16141],
    goal: [33540, 17108],
    cases: [
      "Firme húmedo por la bruma: dobla la distancia y frena antes",
      "Curvas de herradura: segunda velocidad y nada de invadir el otro carril",
      "Domingos de mercado: peatones por la calzada en el centro",
    ],
  },
  {
    id: "cumbre",
    name: "Tejeda y la Cumbre",
    level: "Montaña",
    intro: "Carretera de montaña con precipicio, niebla y bajadas largas.",
    at: [29800, 22600],
    radius: 4200,
    start: [29492, 23157],
    goal: [26441, 20413],
    cases: [
      "Bajadas largas: marcha corta para no quemar los frenos",
      "Niebla repentina: cruce, antiniebla y velocidad que te deje parar en lo que ves",
      "Guaguas de turistas que ocupan toda la curva: espera antes de entrar",
      "Piedras en la calzada después de llover",
    ],
  },
  {
    id: "mogan",
    name: "Mogán y La Aldea",
    level: "Montaña",
    intro: "Valles profundos, muchas curvas y poca anchura.",
    at: [17500, 31500],
    radius: 6000,
    start: [18836, 35457],
    goal: [13323, 24465],
    cases: [
      "Tramos estrechos: el que sube tiene preferencia",
      "Curvas sin visibilidad: toca el claxon solo si evita un choque",
      "Desprendimientos: mira la calzada, no el paisaje",
    ],
  },
  {
    id: "maspalomas",
    name: "Playa del Inglés y Maspalomas",
    level: "Ciudad",
    intro: "Zona turística: peatones despistados, taxis y coches de alquiler.",
    at: [32700, 48900],
    radius: 2300,
    start: [32831, 48404],
    goal: [33429, 49309],
    cases: [
      "Turistas que miran al lado contrario al cruzar",
      "Coches de alquiler que dudan en las glorietas: no te pegues",
      "Guaguas y taxis que paran sin avisar",
    ],
  },
  {
    id: "agaete",
    name: "Agaete y Gáldar",
    level: "Carretera",
    intro: "Final de la autovía, travesías y carretera de costa.",
    at: [23400, 9000],
    radius: 3400,
    start: [25757, 6646],
    goal: [21007, 11427],
    cases: [
      "Fin de la autovía: aparecen cruces y sentido contrario, adapta la velocidad",
      "Colas hacia el muelle: mantén libre el cruce",
      "Calles en cuesta con aparcamiento a los dos lados",
    ],
  },
];
// The zone where the car is. The smallest one wins where two overlap.
export const zoneAt = (p: Point) =>
  zones
    .filter((z) => distance(p, { x: z.at[0], z: z.at[1] }) < z.radius)
    .sort((a, b) => a.radius - b.radius)[0];

// Start and guided route of a zone, of at most the given metres.
export function zoneRoute(net: Network, z: Zone, metres = 9000) {
  const both = (i: number) => (net.way(i)[4] ? [i] : [i, -i]);
  const place = (p: [number, number]) => {
    const { edge, t } = net.nearest({ x: p[0], z: p[1] }, 300, true);
    return edge ? { edge, t } : undefined;
  };
  const from = place(z.start),
    to = place(z.goal);
  if (!from || !to) return;
  const size = (path: number[]) => path.reduce((s, i) => s + net.len(i), 0),
    shortest = (paths: number[][]) =>
      paths.filter((p) => p.length).sort((a, b) => size(a) - size(b))[0];
  let path: number[] | undefined;
  if (z.via) {
    const [x, y, ref] = z.via,
      middle = [...net.near(x, y, 900)]
        .filter((i) => net.way(i)[2] === ref && net.way(i)[3] <= 1)
        .map((i) => ({ i, d: net.project({ x, z: y }, i).d }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 6);
    path = shortest(
      both(from.edge).flatMap((a) =>
        middle.map(({ i }) => {
          const first = net.route(a, i),
            second = first.length ? net.route(i, to.edge) : [];
          return second.length ? [...first, ...second.slice(1)] : [];
        }),
      ),
    );
  }
  path ??= shortest(both(from.edge).map((a) => net.route(a, to.edge)));
  if (!path) return;
  let s = 0;
  const end = path.findIndex((i) => (s += net.len(i)) > metres);
  return {
    edge: path[0],
    t: 0.3,
    route: end > 0 && !z.via ? path.slice(0, end + 1) : path,
  };
}
