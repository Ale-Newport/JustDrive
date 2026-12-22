import { approaches, feria, radial } from "./feria.ts";
import type { Network } from "./network.ts";

// Point of interest and driving approach are distinct. OSM place coordinates
// in the base extract fall on the first corner of each building.
export const venues = [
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
];
export function approach(net: Network, name: string) {
  const venue = venues.find((v) => v.name === name);
  if (!venue) return;
  const n = net.nearest(venue.road, 18, true);
  if (n.edge && net.way(n.edge)[0] === venue.way && n.d < 3)
    return venue.reverse && !net.way(n.edge)[4]
      ? { ...n, edge: -n.edge, t: 1 - n.t }
      : n;
}
