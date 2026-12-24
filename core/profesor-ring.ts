import survey from "./profesor-ring.json";

// Shared survey frame for the map and road surface. A road centreline in the imported
// graph may be displaced from the observed lane divider by over 2 m.
const [recent, previous] = survey.flights;
const [x, z] = recent.centre;
export const profesorRing = { x, z, radius: recent.radius };
export const profesorArcs = survey.matches.map(([now, before]) => {
  const [lo, hi, radius] =
    now === null ? previous.arcs[before!] : recent.arcs[now];
  return {
    lo: (lo * Math.PI) / 180,
    hi: (hi * Math.PI) / 180,
    radius,
    year: now === null ? 2021 : null,
  };
});
