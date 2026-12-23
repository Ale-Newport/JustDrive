import { penichetLine } from "./penichet.ts";
import { path, type Lane } from "./ring-lanes.ts";
import { dobleFrame, doblePoint, giroLane } from "./diego-norte.ts";
import type { Pose } from "./network.ts";

type Body = Pose & { v?: number; edge?: number; bus?: number };
const turns = new Map<number, Lane>();
// The narrow access to the east cannot accommodate two cars abreast.
// Route ambient vehicles out to the north, leaving the full graph for the driver.
export function parkingChoice(i: number, j: number) {
  // Use the narrow eastern aisle toward Guillermo. Keep through traffic
  // on the avenue rather than entering against exiting vehicles.
  if (i === -76364 || i === 76363) return j !== -56632;
  if (i === 56632) return j === 76364;
  if (i === 56670) return j === 56608;
  if (i === 188712) return j === 56609;
  if (i === -56609) return j === -56608;
  if (i === 56639) return j === 56603;
  if ((i === 56603 && j === 188647) || j === -56745) return false;
  if (i === -224699) return j === 56597;
  if (i === 56718) return j === -56595;
  if (i === 56714) return j === 56715;
  // Keep the guided access on the same side as the parking aisle.
  if (i === 56599) return j !== 56712;
  return j !== 224699;
}
// Enter from the southbound lane after the crossing. The graph has a
// sharp bend in the middle of the diagonal. Join the aisle on a tangent.
export function giroGuide() {
  const lane = (u: number): [number, number] => [
    u,
    dobleFrame(giroLane(u, -1)).q,
  ];
  return path(
    [
      [lane(359.27), lane(349), lane(341), lane(333)],
      [lane(333), [327, 3.98], [324.04, 3.33], [320.99, -2.16]],
      [
        [320.99, -2.16],
        [319.8, -4.301],
        [318.35, -6.8],
        [316.88, -9.41],
      ],
      [
        [316.88, -9.41],
        [314.9, -12.93],
        [312.9, -13.787],
        [309, -13.84],
      ],
      [
        [309, -13.84],
        [292, -14.068],
        [273, -14.343],
        [257.61, -14.55],
      ],
    ],
    doblePoint,
  );
}
function inlet(): Lane {
  const p = giroGuide();
  const cut = [0, 34.9, 55.25, p.lengthMetres];
  const edges = [-56600, 56712, 56713];
  return {
    index: 0,
    edges: edges.map((edge, j) => ({
      edge,
      next: edges[j + 1] ?? 0,
      length: cut[j + 1] - cut[j],
      position: (t: number) => p(cut[j] + t * (cut[j + 1] - cut[j])),
    })),
  };
}
// Guide background cars into the aligned lane at the offset junction.
// Preserve each graph edge, including the stop node and its waiting timer.
function penichetTurn(incoming: boolean): Lane {
  const p = path(
    incoming
      ? [
          [
            [430.447, 16.338],
            [432.25, 11.9],
            [433.35, 9.24],
            [437.45, 9.93],
          ],
          [
            [437.45, 9.93],
            [439.45, 10.26],
            [442, 10.638],
            [443.885, 11.045],
          ],
        ]
      : [
          [
            [464.076, 12.99],
            [458.2, 11.25],
            [450.4, 9.44],
            [446, 7.76],
          ],
          [
            [446, 7.76],
            [440.5, 5.66],
            [439.5, 3.98],
            [436.35, 1.18],
          ],
          [
            [436.35, 1.18],
            [432.8, -1.98],
            [428, -7.2],
            [424.94, -10.374],
          ],
        ],
    doblePoint,
  );
  const cut = incoming
    ? [0, 4.32, 7.8, p.lengthMetres]
    : [0, 20.5, p.lengthMetres];
  const edges = incoming ? [56638, 56639, 56603] : [-56604, 188647];
  return {
    index: 0,
    edges: edges.map((edge, j) => ({
      edge,
      next: edges[j + 1] ?? 0,
      length: cut[j + 1] - cut[j],
      position: (t: number) => p(cut[j] + t * (cut[j + 1] - cut[j])),
    })),
  };
}
export function penichetConflict(a: Body, vehicles: Body[]) {
  for (const b of vehicles) {
    if (b === a) continue;
    const { u, q } = dobleFrame(b);
    if (u > 446 || u < 435 - Math.max(10, 4.3 * (b.v ?? 0) + 7)) continue;
    const across = q - penichetLine(u);
    if (across > 0.14 && across < 3.6) return true;
  }
  return false;
}
export function parkingLane(i: number, next: number): Lane | undefined {
  if ((i === 56638 && next === 56639) || (i === -56604 && next === 188647)) {
    const plan = turns.get(i) ?? penichetTurn(i === 56638);
    turns.set(i, plan);
    return { ...plan };
  }
  if (i === -56600 && next === 56712) {
    const plan = turns.get(i) ?? inlet();
    turns.set(i, plan);
    return { ...plan };
  }
  if (!(
    (i === -224699 && next === 56597) ||
    (i === 56715 && next === 56716) ||
    (i === 56717 && next === 56718)
  ))
    return;
  let plan = turns.get(i);
  if (plan) return { ...plan };
  const east = i === -224699,
    upper = i === 56715;
  const parts: [number, number][][] = east
    ? [
        [
          [242.75, 40.18],
          [241.88, 32.24],
          [240.66, 21.2],
          [239.84, 13.7],
        ],
        [
          [239.84, 13.7],
          [239.32, 8.96],
          [241.85, 6.014],
          [246.28, 6.014],
        ],
        [
          [246.28, 6.014],
          [250, 6.014],
          [254, 6.018],
          [257.47, 6.018],
        ],
      ]
    : upper
      ? [
          [
            [245.47, -14.54],
            [228, -14.54],
            [213, -14.54],
            [201, -14.54],
          ],
          [
            [201, -14.54],
            [196, -14.54],
            [194.5, -13.51],
            [190, -11.01],
          ],
          [
            [190, -11.01],
            [184.6, -8.01],
            [177.4, -4.8],
            [174.26, -2.4],
          ],
        ]
      : [
          [
            [174.26, -2.4],
            [172.9, -1.36],
            [172.81, -1.08],
            [172.19, -0.55],
          ],
          [
            [172.19, -0.55],
            [169.81, 1.49],
            [168.96, 2.9],
            [166.47, 2.92],
          ],
        ];
  const p = path(parts, doblePoint),
    split = east ? 31.4 : upper ? 49.3 : 2.78;
  plan = {
    index: 0,
    edges: [
      { edge: i, next, length: split, position: (t) => p(t * split) },
      {
        edge: next,
        next: 0,
        length: p.lengthMetres - split,
        position: (t) => p(split + t * (p.lengthMetres - split)),
      },
    ],
  };
  turns.set(i, plan);
  return { ...plan };
}
// Keep the right-turning car behind the kerb line while a through vehicle
// could enter the merge before the turning car has cleared it.
export function parkingGap(i: number, a: Body, vehicles: Body[]) {
  if (i !== -224699 && i !== 56716) return;
  const east = i === -224699;
  const { q } = dobleFrame(a);
  if (east && q < 12.5) return Infinity;
  for (const b of vehicles) {
    if (b === a) continue;
    const p = dobleFrame(b);
    if (east ? p.q < 4.2 || p.q > 8.5 : p.q < 1.38 || p.q > 4.5) continue;
    const dist = east ? 242 - p.u : p.u - 168;
    if (
      dist > -(b.bus !== undefined ? 12 : 9) &&
      dist < Math.max(b.bus !== undefined ? 14 : 10, (b.v ?? 0) * 4.3 + 6)
    ) {
      return east ? q - 14.4 + 3.1 : (dobleFrame(a).u - 174.9) / 0.84 + 3.1;
    }
  }
  return Infinity;
}
