import type { Network } from "./network.ts";

// Point of interest and driving approach are distinct. OSM place coordinates
// in the base extract fall on the first corner of each building.
export const venues = [
  {
    name: "Estadio de Gran Canaria",
    x: 45136.1,
    z: 11595.6,
    road: { x: 44969.2, z: 11707.2 },
  },
  {
    name: "Gran Canaria Arena",
    x: 45115.2,
    z: 11302.5,
    road: { x: 45019.4, z: 11385.0 },
  },
];
export function approach(net: Network, name: string) {
  const venue = venues.find((v) => v.name === name);
  if (!venue) return;
  const n = net.nearest(venue.road, 18, true);
  if (n.edge && net.way(n.edge)[0] === 822224350 && n.d < 3) return n;
}
