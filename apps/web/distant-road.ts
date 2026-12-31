import type { Network, Point, Pose } from "../../core/network.ts";
import type { Ghost } from "../../core/fleet.ts";
import { transferBend } from "../../core/transfer-bends.ts";

type Station = Pose & { height: number; grade: number };
type Span = {
  edge: number;
  cell: number;
  start: Station;
  end: Station;
  safe: boolean;
};

function station(): Station {
  return { x: 0, z: 0, yaw: 0, height: 0, grade: 0 };
}
function sample(net: Network, edge: number, t: number, out: Station) {
  const p = net.point(edge, t, true);
  out.x = p.x;
  out.z = p.z;
  out.yaw = p.yaw;
  out.height = net.roadHeight(p, edge);
  out.grade = net.grade(p, edge);
}

// Timetable cars follow the exact fitted lane, even on bends. Only their
// distant visual support can share samples. Borrowed poses keep their
// identity until the next edge and are released with their fleet track.
export class DistantRoad {
  private spans = new WeakMap<Ghost, Span>();
  private net?: Network;
  private revision = -1;
  private levels?: Network["levels"];
  private alignment?: Network["alignment"];
  height = 0;
  grade = 0;

  begin(net: Network) {
    const revision = net.relief?.revision ?? 0;
    if (
      this.net !== net ||
      this.revision !== revision ||
      this.levels !== net.levels ||
      this.alignment !== net.alignment
    ) {
      this.net = net;
      this.revision = revision;
      this.levels = net.levels;
      this.alignment = net.alignment;
      this.spans = new WeakMap();
    }
  }

  place(p: Ghost, eye: Point, timetable: boolean) {
    const net = this.net!,
      edge = p.edge;
    if (
      timetable &&
      (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 > 190 ** 2 &&
      !transferBend(edge)
    ) {
      const n = Math.max(1, Math.ceil(net.len(edge) / 0.48));
      const s = p.t * n,
        cell = Math.min(n - 1, Math.floor(s));
      let span = this.spans.get(p);
      if (!span || span.edge !== edge || span.cell !== cell) {
        if (!span) {
          span = {
            edge,
            cell: -2,
            start: station(),
            end: station(),
            safe: false,
          };
          this.spans.set(p, span);
        }
        const a = span.end,
          b = span.start;
        if (span.edge !== edge || span.cell + 1 !== cell)
          sample(net, edge, cell / n, a);
        sample(net, edge, (cell + 1) / n, b);
        const dx = b.x - a.x,
          dz = b.z - a.z;
        // Refuse to blend across a jump, lane change, sharp turn or
        // change of deck. A junction can be flatter than its approach.
        const safe =
          dx * dx + dz * dz < 0.56 ** 2 &&
          Math.abs(a.yaw - b.yaw) < 0.035 &&
          Math.abs(a.grade - b.grade) < 0.025 &&
          Math.abs(
            b.height -
              a.height -
              0.5 * (a.grade + b.grade) * Math.hypot(dx, dz),
          ) < 0.012;
        span.edge = edge;
        span.cell = cell;
        span.start = a;
        span.end = b;
        span.safe = safe;
      }
      if (span.safe) {
        const { start: a, end: b } = span,
          u = s - cell;
        this.height = a.height + (b.height - a.height) * u;
        this.grade = a.grade + (b.grade - a.grade) * u;
        return;
      }
    }
    this.height = net.roadHeight(p, edge);
    this.grade = net.grade(p, edge);
  }
}
