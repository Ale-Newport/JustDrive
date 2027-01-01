import { mimosaAxis } from "./mimosa.ts";
import {
  acaciaAxis,
  acaciaCentre,
  acaciaLane,
  acaciaWay,
  hortensiaWay,
} from "./acacia.ts";
import { boschLane, boschWay, cocoteroCentre } from "./cocotero.ts";
import { ojedaWalks } from "./ojeda.ts";
import { juanRoads } from "./juan-carlos.ts";
import { gregorioWalks } from "./gregorio.ts";
import { archIn, archOut, archAxis } from "./archivero.ts";
import { hillPoint, bendPoint } from "./reina-talud.ts";
import { straightPoint } from "./reina-recta.ts";
import { mercedesPoint } from "./mercedes.ts";
import { pilarPoint } from "./pilar.ts";

import { doblePoint } from "./diego-norte.ts";
import { diegoPoint, diegoWay } from "./diego.ts";
import { sackPoint, sackWay } from "./fondo-saco.ts";
import { at } from "./light-frame.ts";
import { radialArms } from "./radiales.ts";
import { approaches, feria, radial } from "./feria.ts";
import type { Network, Point } from "./network.ts";
import { meetings, retreats } from "./terrace-meeting.ts";
import { terracePoint, terraceWay } from "./alferez-terrace.ts";

function meetingSite({ start, edge, name }: (typeof meetings)[number]) {
  const { x, z } = terracePoint(start, 0);
  return {
    name: "Alférez Provisional · " + name,
    way: terraceWay,
    x,
    z,
    road: { x, z },
    reverse: edge < 0,
  };
}

// Point of interest and driving approach are distinct. OSM place coordinates
// in the base extract fall on the first corner of each building.
export const venues: (Point & {
  name: string;
  way: number;
  road: Point;
  area?: string;
  reverse?: boolean;
  shortLink?: number;
})[] = [
  {
    name: "Estadio de Gran Canaria",
    way: 822224350,
    x: 45136.1,
    z: 11595.6,
    road: { x: 44969.2, z: 11707.2 },
  },
  {
    name: "Gran Canaria Arena",
    way: 822224350,
    x: 45115.2,
    z: 11302.5,
    road: { x: 45019.4, z: 11385.0 },
  },
  {
    name: "Parque Juan Pablo II",
    way: 32196776,
    x: 45744.7,
    z: 11252.4,
    road: { x: 45802.9, z: 11451.2 },
  },
  {
    name: "Glorieta de Hoya del Enamorado y Lomo San Lázaro",
    way: 756782663,
    x: 45736.58,
    z: 11663.48,
    road: { x: 45763.08, z: 11617.58 },
  },
  {
    name: "Paso elevado de Manuel de Falla",
    way: 179223606,
    x: 45953.6,
    z: 12174.1,
    road: { x: 45964.14, z: 12149.49 },
  },
  {
    name: "Estanque de Juan Pablo II",
    way: 32196776,
    x: 45835,
    z: 11039,
    road: { x: 45892.38, z: 10991.57 },
  },
  {
    name: "Guagua 35 · Hoya del Enamorado (IES José Saramago)",
    way: 1248256105,
    x: 45937.7,
    z: 10794.7,
    road: { x: 45913.1, z: 10856.4 },
  },
  {
    name: "Guagua 35 · Albahaca hacia La Ballena",
    way: 44886592,
    x: 45924.6,
    z: 10790.4,
    road: { x: 45939.4, z: 10719.4 },
    reverse: true,
  },
  {
    name: "Carril bici · Gran Canaria Arena",
    way: 822224350,
    x: 45024,
    z: 11394.4,
    road: { x: 45006.94, z: 11464.64 },
  },
  {
    name: "Fondos del Segura · Lado este del estadio",
    way: 158857613,
    x: 45242.6,
    z: 11642.7,
    road: { x: 45231.43, z: 11731.62 },
  },
  {
    name: "Semáforo · Hoya del Enamorado",
    way: 32196776,
    x: 45837.8,
    z: 11273.2,
    road: { x: 45843.6, z: 11243.8 },
  },
  {
    name: "Semáforo · Avenida Pintor Felo Monzón",
    way: 158857616,
    x: 45523.5,
    z: 11272.6,
    road: { x: 45513.8, z: 11317.5 },
  },
  {
    name: "Semáforo · Avenida de Escaleritas",
    way: 175999094,
    x: 46758.1,
    z: 10874.1,
    road: { x: 46753.9, z: 10904.5 },
  },
  {
    name: "Glorieta de Hoya del Enamorado y La Feria",
    way: approaches[1].way,
    x: feria.x,
    z: feria.z,
    road: radial(approaches[1], 53, approaches[1].axis),
    reverse: true,
  },
  {
    name: "Alférez Provisional · Avenida de La Feria",
    way: 158805039,
    x: 46046.6,
    z: 10906.1,
    road: { x: 46051.6, z: 10861.4 },
  },
  {
    name: "Centro Comercial Siete Palmas",
    way: 31545092,
    x: 45222,
    z: 11906,
    road: { x: 45319.8, z: 11835.6 },
  },
  {
    name: "El Corte Inglés · Siete Palmas",
    way: 1332411819,
    x: 45161.6,
    z: 12105.6,
    road: { x: 45214.12, z: 12099.94 },
  },
  {
    name: "Siete Palmas · Pintor Felo Monzón hacia el parque",
    way: 31545102,
    x: 45269,
    z: 11906,
    road: { x: 45284.09, z: 11985.31 },
  },
  {
    name: "Rotonda Doctor Manuel Paradas Fariñós · Siete Palmas",
    way: 1415458139,
    x: 45249.1,
    z: 12044.55,
    road: { x: 45173.1, z: 12014.33 },
  },
  {
    name: "Hoya de la Gallina · Hacia los centros comerciales",
    way: 824199620,
    x: 45288.34,
    z: 12070.35,
    road: { x: 45318.1, z: 12090.56 },
    reverse: true,
  },
  {
    name: "Estación de servicio · Hoya de la Gallina",
    way: 824199613,
    x: 45139.5,
    z: 12035.2,
    road: { x: 45168.94, z: 12043.38 },
  },
  {
    name: "Aparcamiento exterior · Siete Palmas",
    way: 824199614,
    x: 45191.5,
    z: 12046.9,
    road: { x: 45193.75, z: 12041.56 },
  },
  {
    name: "GC-23 · Paso inferior de Escaleritas hacia el sur",
    area: "Ciudad Alta",
    way: 158895466,
    x: 46417.5,
    z: 11257.3,
    road: { x: 46416.81, z: 11128 },
  },
  {
    name: "GC-23 · Paso inferior de Doctor Juan Díaz Rodríguez hacia el norte",
    area: "La Ballena",
    way: 700495182,
    x: 46408.4,
    z: 11727.1,
    road: { x: 46405.71, z: 11765 },
  },
  {
    name: "Escaleritas · Rotonda Fernando Giménez Navarro",
    area: "Ciudad Alta",
    way: 176322942,
    x: 46414.78,
    z: 11318.54,
    road: { x: 46364.9, z: 11357.1 },
  },
  {
    name: "Hoya del Enamorado · Frente al IES Los Tarahales",
    way: 32196776,
    x: 45824.8,
    z: 11531.6,
    road: { x: 45802.47, z: 11453.36 },
  },
  {
    name: "Alférez Provisional · Ladera de Los Tarahales",
    way: 158805039,
    x: 45893.25,
    z: 11510.48,
    road: { x: 45934.62, z: 11463.48 },
  },
  {
    name: "Harald Flick · Cruce con Alférez Provisional",
    way: 158811042,
    x: 45905.1,
    z: 11600.7,
    road: { x: 45936.24, z: 11627.59 },
  },
  {
    name: "Rotonda Doctor Juan Díaz Rodríguez · Carretera del Norte",
    area: "La Ballena",
    way: 179223597,
    x: 46405,
    z: 11667,
    road: { x: 46350, z: 11704.6 },
  },
  {
    name: "Germán Pirez · Ceda el paso en Albahaca",
    way: 158895468,
    x: 45968.7,
    z: 10647.9,
    road: { x: 45978.812, z: 10649.308 },
    reverse: true,
  },
  {
    name: "Albahaca · Hacia Hoya del Enamorado",
    way: 44886592,
    x: 45948.2,
    z: 10645.6,
    road: { x: 45950.51, z: 10623.358 },
    reverse: true,
  },
  {
    name: "Aulaga · Entrada en Albahaca",
    way: 159554256,
    x: 45936.8,
    z: 10603.7,
    road: { x: 45929.662, z: 10599.744 },
  },
  {
    name: "Albahaca · Isleta de Aulaga",
    way: 44886592,
    x: 45951.7,
    z: 10611.9,
    road: { x: 45956.07, z: 10579.194 },
    reverse: true,
  },
  {
    name: "Germán Pirez · Aparcamiento en batería",
    way: 158895468,
    x: 46008.5,
    z: 10651.1,
    road: { x: 46010.83, z: 10677.852 },
    reverse: true,
  },
  {
    name: "Germán Pirez · Curva del instituto",
    way: 158895468,
    x: 46019.256,
    z: 10686.168,
    road: { x: 46019.256, z: 10686.168 },
  },
  {
    name: "Germán Pirez · Subida a Alférez",
    way: 158895468,
    x: 46042.5,
    z: 10797.04,
    road: { x: 46042.84, z: 10746.3 },
  },
  {
    name: "Germán Pirez · Bajada junto a las pistas",
    way: 158895468,
    x: 46002,
    z: 10749,
    road: { x: 46041.77, z: 10776.4 },
    reverse: true,
  },
  {
    name: "Alférez Provisional · Paso de las palmeras",
    way: 158805039,
    x: 46059,
    z: 10797.8,
    road: { x: 46070.35, z: 10717.6 },
  },
  {
    name: "Alférez Provisional · Desde Germán Pirez",
    way: 158805039,
    x: 46055.1,
    z: 10831.6,
    road: { x: 46056.2, z: 10822.1 },
    reverse: true,
  },
  {
    name: "Alférez Provisional · Lateral junto a las viviendas",
    way: 429074817,
    x: 46074.6,
    z: 10763,
    road: { x: 46065.2, z: 10831.33 },
  },
  {
    name: "Alférez Provisional · Subida por la lateral",
    way: 429074817,
    x: 46086.6,
    z: 10675.8,
    road: { x: 46084.15, z: 10693.63 },
    reverse: true,
  },
  {
    name: "Germán Pirez · STOP en la confluencia",
    way: 158895468,
    x: 46048.2,
    z: 10821.1,
    road: { x: 46041.45, z: 10788.05 },
  },
  {
    name: "Alférez Provisional · Paso junto a la isleta",
    way: 158805039,
    x: 46055.1,
    z: 10831.6,
    road: { x: 46063.58, z: 10765.23 },
  },
  {
    name: "Alférez Provisional · Descenso junto al cebreado",
    way: 158805039,
    x: 46055.1,
    z: 10831.6,
    road: { x: 46051.33, z: 10864.15 },
    reverse: true,
  },
  {
    name: "Siete Palmas · Paseo de Pintor Felo Monzón",
    way: 820950676,
    x: 45513.28,
    z: 11270.1,
    road: { x: 45528.71, z: 11146.31 },
  },
  {
    name: "Siete Palmas · Bajada junto al paseo",
    way: 158857616,
    x: 45513.28,
    z: 11270.1,
    road: { x: 45498.72, z: 11394.11 },
  },
  {
    name: "Alférez Provisional · Salida sur de la lateral",
    way: 429074817,
    x: 46050.3,
    z: 10873.1,
    road: { x: 46063.58, z: 10843.1 },
    reverse: true,
  },
  {
    name: "Alférez Provisional · Bajada hacia la lateral",
    way: 158805039,
    x: 46050.3,
    z: 10873.1,
    road: { x: 46048.45, z: 10891.674 },
    reverse: true,
  },
  {
    name: "Alférez Provisional · Subida hacia La Feria",
    way: 158805039,
    x: 46050.3,
    z: 10873.1,
    road: { x: 46054.236, z: 10839.07 },
  },
  {
    name: "Alférez Provisional · STOP norte de la lateral",
    way: 429074817,
    x: 46083,
    z: 10658.1,
    road: { x: 46082.76, z: 10703.704 },
  },
  {
    name: "Alférez Provisional · Paso del extremo norte",
    way: 158805039,
    x: 46082.9,
    z: 10629,
    road: { x: 46085.924, z: 10613.16 },
  },
  {
    name: "Alférez Provisional · Bajada hacia el paso norte",
    way: 158805039,
    x: 46082.9,
    z: 10629,
    road: { x: 46073.49, z: 10695.53 },
    reverse: true,
  },
  ...meetings.map(meetingSite),
  {
    name: "Pintor Felo Monzón · Hacia la rotonda Valeriano García Vilela",
    way: 820950676,
    x: 45463.7,
    z: 11438.19,
    road: { x: 45470.96, z: 11406 },
  },
  {
    name: "Pintor Felo Monzón · Entrada norte al paseo",
    way: 31545156,
    x: 45553.85,
    z: 11033.06,
    road: { x: 45559.78, z: 11005.69 },
  },
  {
    name: "Pintor Felo Monzón · Salida norte del paseo",
    way: 158857616,
    x: 45574.71,
    z: 11038.13,
    road: { x: 45568.68, z: 11066.49 },
  },
  ...retreats.map(meetingSite),
  ...radialArms.map(({ site, index, legs }) => {
    const leg = legs[0];
    const { x, z } = at(leg.u, -leg.lane, site);
    const name = [
      "Lomo San Lázaro · Entrada oeste",
      "Pintor Felo Monzón · Entrada sur",
      "Lomo San Lázaro · Entrada este",
    ][index];
    return {
      name: name + " a Valeriano García Vilela",
      way: leg.way,
      x,
      z,
      road: at(69, -leg.axis, site),
    };
  }),
  ...[false, true].map((reverse) => ({
    name:
      "Hoya del Enamorado · " +
      (reverse
        ? "Salida hacia Diego Betancor Suárez"
        : "Vía de servicio del colegio"),
    way: sackWay,
    ...sackPoint(reverse ? 65 : 0, 0),
    road: sackPoint(reverse ? 6.7 : 63, 0),
    reverse,
  })),
  ...[false, true].map((reverse) => ({
    name:
      "Diego Betancor Suárez · " +
      (reverse ? "Desde el norte" : "Desde el sur"),
    way: diegoWay,
    ...diegoPoint(reverse ? -6 : 6, 0),
    road: diegoPoint(reverse ? 34 : -35, 0),
    reverse,
  })),
  ...[false, true].map((reverse) => ({
    name:
      "Diego Betancor Suárez · " +
      (reverse ? "Desde Sargento Provisional" : "Parada 74"),
    way: diegoWay,
    ...diegoPoint(reverse ? 99 : 67, 0),
    road: diegoPoint(reverse ? 112.8 : 51, 0.5),
    reverse,
  })),
  ...[false, true].map((reverse) => ({
    name:
      "Diego Betancor Suárez · Miniglorieta desde el " +
      (reverse ? "norte" : "sur"),
    way: diegoWay,
    ...diegoPoint(128, 1.7),
    road: diegoPoint(reverse ? 160 : 105, 1),
    reverse,
  })),
  ...["norte", "sur", "aparcamiento"].map((arm, i) => ({
    name: "Diego Betancor Suárez · Doble paso desde el " + arm,
    way: i === 2 ? 158895487 : diegoWay,
    ...doblePoint(256.5, i === 2 ? -13.55 : 2.55),
    road: doblePoint(i === 1 ? 222 : 289, i === 2 ? -14.13 : 4.47),
    reverse: i === 0,
  })),
  ...[392, 331, 343].map((u, i) => ({
    name:
      "Diego Betancor Suárez · " +
      (i === 2
        ? "Giro al aparcamiento norte"
        : "Parada 76 desde el " + (i ? "sur" : "norte")),
    way: diegoWay,
    ...doblePoint(383.24, -2.26),
    road: doblePoint(u, 5.08),
    reverse: i !== 1,
  })),
  ...[
    {
      name: "Profesor Reina · Paso junto al parque",
      way: 40014592,
      road: pilarPoint(-241.26, 43.35),
      reverse: false,
    },
    {
      name: "Virgen del Pilar · Hacia Profesor Reina",
      way: 1300774484,
      road: pilarPoint(-137.2, -9.36),
      reverse: true,
    },
    {
      name: "Virgen del Pilar · Ceda de la isleta",
      way: 1300774484,
      road: pilarPoint(-208.4, -8.8),
      reverse: false,
    },
  ].map((v) => ({ ...v, ...pilarPoint(-200.56, 9.2) })),
  ...[-67.1, -48.3].map((q, i) => ({
    name: i
      ? "Pablo Rada · Hacia el norte"
      : "Pablo Rada · STOP de Virgen del Pilar",
    way: 394228320,
    ...pilarPoint(-114, -13.2),
    road: pilarPoint(-112.48 + 0.04667 * (q + 14.2), q),
    reverse: i === 1,
  })),
  ...[
    {
      name: "Virgen del Pilar · Paso desde el oeste",
      way: 1300774484,
      road: pilarPoint(-132.4, -9.41),
      reverse: false,
    },
    {
      name: "Virgen del Pilar · Paso desde la miniglorieta",
      way: 1300774484,
      road: pilarPoint(-60.5, -9.95),
      reverse: true,
    },
  ].map((v) => ({ ...v, ...pilarPoint(-98.08, -9.29) })),
  ...[
    {
      name: "Diego Betancor Suárez · Hacia Virgen del Pilar",
      way: 158895455,
      road: pilarPoint(-12.15, 51.3),
      reverse: false,
    },
    {
      name: "Virgen del Pilar · Hacia Guillermo Santana Rivero",
      way: 1300774484,
      road: pilarPoint(-33.7, -10),
      reverse: false,
    },
    {
      name: "Guillermo Santana Rivero · Hacia Diego Betancor Suárez",
      way: 190433498,
      road: pilarPoint(24.8, 11.06),
      reverse: true,
    },
  ].map((v) => ({ ...v, ...pilarPoint(0, 0) })),
  {
    name: "Donante Altruista · STOP hacia Diego Betancor Suárez",
    way: 158895469,
    ...pilarPoint(-3.17, 40.85),
    road: pilarPoint(13.23, 57.16),
  },
  ...[501, 450, 420].map((u, i) => ({
    name:
      "Diego Betancor Suárez · " +
      [
        "Paso de las palmeras desde el norte",
        "Paso de las palmeras desde el sur",
        "Cruce con Pacuco Penichet",
      ][i],
    way: diegoWay,
    ...doblePoint(i === 2 ? 434.47 : 480.02, i === 2 ? 6.38 : 19.03),
    road: doblePoint(u, [25.23, 10.26, 5.25][i]),
    reverse: i === 0,
  })),
  {
    name: "Pacuco Penichet · STOP hacia Diego Betancor Suárez",
    way: 158895460,
    ...doblePoint(432.064, 12.349),
    road: doblePoint(418.61, 29.41),
  },
  ...[
    {
      name: "Doctor Julio Barry Rodríguez · Paso y STOP",
      way: 159554250,
      road: pilarPoint(-298.34, -64.32),
      reverse: true,
    },
    {
      name: "Virgen del Pilar · Paso de los portales",
      way: 231532686,
      road: pilarPoint(-241.9, -65.38),
      reverse: false,
    },
  ].map((v) => ({
    ...v,
    area: "Hoya del Enamorado",
    ...pilarPoint(-263.84, -43.34),
  })),
  ...[
    {
      name: "Profesor Reina · Curva de la plaza",
      way: 40014592,
      road: pilarPoint(-265.9, 110.7),
      reverse: false,
    },
    {
      name: "Plaza Barranco La Ballena · Aparcamiento",
      way: 429074833,
      road: pilarPoint(-293.99, 46),
      reverse: false,
    },
    {
      name: "Plaza Barranco La Ballena · Salida",
      way: 429074833,
      road: pilarPoint(-261, 17),
      reverse: false,
    },
  ].map((v) => ({ ...v, area: "Hoya del Enamorado", ...pilarPoint(-254, -5) })),
  ...[
    {
      name: "Profesor Reina · Paso sur hacia la plaza",
      road: pilarPoint(-286.99, 159.95),
      reverse: false,
    },
    {
      name: "Profesor Reina · Bandas antes del paso sur",
      road: pilarPoint(-268.83, 128.81),
      reverse: true,
    },
  ].map((v) => ({
    ...v,
    area: "Hoya del Enamorado",
    way: 40014592,
    ...pilarPoint(-281.18, 152.5),
  })),
  ...[
    {
      name: "Profesor Reina · Paso desde la glorieta",
      road: pilarPoint(...hillPoint(-14.8, 0.29)),
      reverse: false,
    },
    {
      name: "Profesor Reina · Ocho bandas junto al talud",
      road: pilarPoint(...bendPoint(35.4, 0)),
      reverse: true,
    },
  ].map((v) => ({
    ...v,
    area: "Hoya del Enamorado",
    way: 40014592,
    ...pilarPoint(...hillPoint(0, 0)),
  })),
  ...[
    {
      name: "Profesor Reina · Recta bajo los árboles",
      road: pilarPoint(...straightPoint(-15.3, 0)),
      reverse: false,
    },
    {
      name: "Profesor Reina · Recta desde la urbanización",
      // Start on the tangent after the approach from Reina Mercedes.
      // At 43.8 m the blend still points 2° towards the parking row.
      road: pilarPoint(...straightPoint(41.6, 0)),
      reverse: true,
    },
  ].map((v) => ({
    ...v,
    area: "Hoya del Enamorado",
    way: 40014592,
    ...pilarPoint(...straightPoint(0, 0)),
  })),
  ...[
    {
      name: "Reina Mercedes · STOP del acceso norte",
      way: 1301563626,
      shortLink: 224676,
      road: pilarPoint(...mercedesPoint(594, 957)),
      reverse: true,
    },
    {
      name: "Reina Mercedes · STOP del acceso sur",
      way: 429074835,
      shortLink: 188756,
      road: pilarPoint(...mercedesPoint(417, 1138)),
      reverse: false,
    },
    {
      name: "Profesor Reina · Bandas de Reina Mercedes",
      way: 40014592,
      road: pilarPoint(...mercedesPoint(571, 1285)),
      reverse: false,
    },
  ].map((v) => ({ ...v, area: "Hoya del Enamorado", ...v.road })),
  ...[
    { name: "Albahaca · Glorieta de Profesor Reina", reverse: false, d: 25.85 },
    { name: "Albahaca · Cuatro bandas hacia Aulaga", reverse: true, d: 7.3 },
  ].map(({ name, reverse, d }) => ({
    name,
    reverse,
    way: 44886592,
    area: "Hoya del Enamorado",
    x: 45951,
    z: 10499.6,
    road: {
      x: 45951 + (9.4 * d) / Math.hypot(9.4, 28.8),
      z: 10499.6 + (28.8 * d) / Math.hypot(9.4, 28.8),
    },
  })),
  {
    name: "Gregorio Toledo · Entrada desde Juan Carlos I",
    way: 31538779,
    area: "Siete Palmas",
    ...at(-32, 0, gregorioWalks[0].axis),
    road: at(-32, 0, gregorioWalks[0].axis),
  },
  {
    name: "Gregorio Toledo · Entrada desde Pintor Felo Monzón",
    way: 158857619,
    area: "Siete Palmas",
    ...at(-32, 0, gregorioWalks[4].axis),
    road: at(-32, 0, gregorioWalks[4].axis),
  },
  {
    name: "Archivero · Bajada hacia la glorieta",
    way: 32879957,
    area: "Hoya del Enamorado",
    x: archIn.axis.x,
    z: archIn.axis.z,
    road: at(-27.7, -0.11, archAxis),
  },
  {
    name: "Archivero · Subida junto al paseo",
    way: 32879977,
    area: "Hoya del Enamorado",
    x: archOut.axis.x,
    z: archOut.axis.z,
    road: at(-6.48, -21.41, archAxis),
  },
  {
    name: "Archivero · Bajada desde Gregorio Toledo",
    way: 32879957,
    area: "Hoya del Enamorado",
    ...at(-165.7, 0.26, archAxis),
    road: at(-165.7, 0.26, archAxis),
  },
  {
    name: "Archivero · Subida hacia Gregorio Toledo",
    way: 32879977,
    area: "Hoya del Enamorado",
    ...at(-141.8, -21.15, archAxis),
    road: at(-141.8, -21.15, archAxis),
  },
  ...[0, 2, 3].map((k, i) => ({
    name:
      "Domingo Rodríguez Ojeda · " +
      ["Desde Las Ramblas", "Desde Nardo", "Desde Juan Carlos I norte"][i],
    way: [246155244, 393394232, 31538759][i],
    area: "Siete Palmas",
    ...at(-32, 0, ojedaWalks[k].axis),
    road: at(-32, 0, ojedaWalks[k].axis),
  })),
  {
    name: "Mimosa · Hacia la parada 454",
    way: 159437280,
    area: "Siete Palmas",
    ...at(36, 2.8, mimosaAxis),
    road: at(36, -0.14, mimosaAxis),
  },
  {
    name: "Mimosa · Hacia la parada 506",
    way: 159437280,
    area: "Siete Palmas",
    ...at(146.5, -0.97, mimosaAxis),
    road: at(146.5, 0.32, mimosaAxis),
    reverse: true,
  },
  {
    name: "Violeta · Cruce con Nardo",
    way: 44886887,
    area: "Siete Palmas",
    ...at(10, -49.56, mimosaAxis),
    yaw: mimosaAxis.yaw - Math.PI + 0.0126,
    road: at(10, -49.56, mimosaAxis),
  },
  {
    name: "Violeta · Cruce con Gardenia",
    way: 44886887,
    area: "Siete Palmas",
    ...at(120, -48.34, mimosaAxis),
    yaw: mimosaAxis.yaw - Math.PI,
    road: at(120, -48.34, mimosaAxis),
  },
  {
    name: "Gardenia · Cruce con Mimosa",
    way: 159554238,
    area: "Siete Palmas",
    ...at(91.28, -38, mimosaAxis),
    road: at(92.83, -38, mimosaAxis),
  },
  {
    name: "Hortensia · Cruce con Acacia",
    way: hortensiaWay,
    area: "Siete Palmas",
    ...at(-42, acaciaCentre(-42), acaciaAxis),
    road: at(-42, 0, acaciaAxis),
  },
  {
    name: "Acacia · STOP hacia Hortensia",
    way: acaciaWay,
    area: "Siete Palmas",
    ...at(-30, -0.07, acaciaLane),
    road: at(-30, 0, acaciaLane),
  },
  {
    name: "Hortensia · Isleta y sus dos STOP",
    way: hortensiaWay,
    area: "Siete Palmas",
    ...at(16, acaciaCentre(16), acaciaAxis),
    road: at(16, acaciaCentre(16), acaciaAxis),
  },
  {
    name: "Gómez Bosch · Desvío hacia Cocotero",
    way: boschWay,
    area: "Siete Palmas",
    ...at(-45, -boschLane(-45), { ...cocoteroCentre, yaw: Math.PI / 2 }),
    road: at(-45, -22.25, { ...cocoteroCentre, yaw: Math.PI / 2 }),
  },
  ...juanRoads.map((r, i) => ({
    name: i
      ? "Juan Carlos I · Las Ramblas y parada 404"
      : "Juan Carlos I · Camelia y parada 403",
    area: "Siete Palmas",
    way: r.way,
    x: r.pole.x,
    z: r.pole.z,
    road: at(r.mid - 38, 0, r.axis),
  })),
  {
    name: "Las Ramblas · Torres de Juan Carlos I",
    area: "Siete Palmas",
    way: juanRoads[1].way,
    ...at(-61, 18, juanRoads[1].axis),
    road: at(-102, 0, juanRoads[1].axis),
  },
  ...[false, true].map((reverse) => {
    const road = reverse
      ? { x: 45515.44, z: 11928.94 }
      : { x: 45454.46, z: 12116.86 };
    return {
      name:
        "Hoya del Enamorado · Recta del solar hacia el " +
        (reverse ? "sur" : "norte"),
      way: 40890551,
      area: "Hoya del Enamorado",
      ...road,
      road,
      reverse,
    };
  }),
];
export function approach(net: Network, name: string) {
  const venue = venues.find((v) => v.name === name);
  if (!venue) return;
  // Two reviewed, short approaches. The normal spawn heuristic prefers
  // a longer street beyond the kerb. Guard the link against reimports.
  const link = venue.shortLink;
  const n = link
    ? { edge: link, ...net.project(venue.road, link) }
    : net.nearest(venue.road, 18, true);
  if (link && (n.d > 0.2 || Math.min(n.t, 1 - n.t) * net.len(link) < 3.35))
    return;
  if (n.edge && net.way(n.edge)[0] === venue.way && n.d < 3)
    return venue.reverse && !net.way(n.edge)[4]
      ? { ...n, edge: -n.edge, t: 1 - n.t }
      : n;
}
