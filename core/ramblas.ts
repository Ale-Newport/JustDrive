import survey from "./ramblas.json";
import { streetBlocks, replaceBlocks } from "./archivero-blocks.ts";

export const ramblas = survey.parts;
export type RamblasPart = (typeof ramblas)[number];
const direct = new Map(ramblas.map((p) => [p.raw, p]));
const starts = new Set(ramblas.map((p) => p.raw[1]));

export function ramblasPart(row: number[]) {
  if (!starts.has(row[1])) return;
  return (
    direct.get(row) ??
    ramblas.find(
      ({ raw }) =>
        raw.length === row.length && raw.every((v, i) => v === row[i]),
    )
  );
}

// Only a full match, including all three overhead arcades, enables the site.
// A roof without enclosed storeys has neither a building collider nor a wake.
export const cityBlocks = (rows: number[][]) =>
  replaceBlocks(streetBlocks(rows), survey);
export const ribPitch =
  survey.ribs.reduce((sum, [period]) => sum + period, 0) / survey.ribs.length;
export const plazaModule = (survey.paving[0][0] + survey.paving[1][0]) / 4;
