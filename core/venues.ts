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
];
export function approach(net: Network, name: string) {
  const venue = venues.find((v) => v.name === name);
  if (!venue) return;
  const n = net.nearest(venue.road, 18, true);
  if (n.edge && net.way(n.edge)[0] === venue.way && n.d < 3) return n;
}
