import {
  edgeX,
  firstZ,
  lastZ,
  southbound,
  type Section,
} from "../../core/gc23.ts";
type Point = { x: number; z: number };
const cell = (p: Point) => ({
  x: Math.floor(p.x / 160),
  z: Math.floor(p.z / 160),
});

// On a start just short of a boundary, prepare the window we are about to
// enter. Even the smallest window still includes the player's own cell.
// Drop the prediction after crossing or backing away, never on a timer.
export class DepartureWindow {
  private initial?: Point;
  private next?: Point;
  private forward?: Point & { sign: number };
  private path: Point[] = [];
  private corridor?: Set<string>;
  prepare(
    p: Point & { yaw: number },
    motorway = false,
    sections?: Iterable<Section>,
    deviceGiB = 8,
  ) {
    this.path = [];
    this.corridor = undefined;
    this.initial = { x: p.x, z: p.z };
    this.next = cell({
      x: p.x + 12 * Math.cos(p.yaw),
      z: p.z + 12 * Math.sin(p.yaw),
    });
    // The GC-23 viaduct and its tunnels run along the north/south
    // axis. Retain the full rear window for the mirrors and prepare
    // the next row before the first crossing in either direction.
    const dz = Math.sin(p.yaw);
    this.forward =
      motorway && Math.abs(dz) > 0.7
        ? { ...this.next, sign: Math.sign(dz) }
        : undefined;
    if (!this.forward || !sections || deviceGiB < 4) return;
    if (deviceGiB < 8) this.corridor = new Set<string>();
    // Cover both shoulders, including lane changes at a diagonal grid
    // crossing. Keep the two carriageways independent. No extra rows
    // are requested once the car has left this set of centres.
    const sign = this.forward.sign;
    const visited = new Map<string, Point>();
    for (const section of sections) {
      if (southbound(section) !== sign > 0) continue;
      const a = firstZ(section),
        b = lastZ(section);
      const n = Math.ceil((b - a) / 4);
      for (let i = 0; i <= n; i++) {
        const z = a + ((b - a) * i) / n;
        if ((z - p.z) * sign < 0) continue;
        for (const side of [-1, 1]) {
          const x = edgeX(section, z, side);
          const pos = cell({ x, z });
          visited.set(pos.x + "_" + pos.z, pos);
          // Keep the 280 m strip on each side of the road. Measure
          // to the nearest point of a sector, not its centre. Pad for
          // the spacing of samples and the motion of the shoulder.
          if (this.corridor)
            for (let a = pos.x - 2; a <= pos.x + 2; a++)
              for (let d = pos.z - 2; d <= pos.z + 2; d++) {
                const dx = Math.max(0, Math.abs(x - (a + 0.5) * 160) - 80);
                const dz = Math.max(0, Math.abs(z - (d + 0.5) * 160) - 80);
                if (dx * dx + dz * dz <= 284 ** 2)
                  this.corridor.add(a + "_" + d);
              }
        }
      }
    }
    this.path = [...visited.values()];
  }
  // The result only shrinks along the route, so travelling never starts
  // a second burst of construction. Release sectors left behind.
  window(x: number, z: number, radius: number) {
    const sign = this.forward?.sign;
    if (sign && this.path.some((p) => p.x === x && p.z === z)) {
      this.path = this.path.filter((p) => (p.z - z) * sign >= 0);
    } else {
      this.path = [];
      this.corridor = undefined;
    }
    const cells = new Map<string, Point>();
    const add = (cx: number, first: number, last: number) => {
      for (let a = cx - radius; a <= cx + radius; a++)
        for (let d = first; d <= last; d++)
          cells.set(a + "_" + d, { x: a, z: d });
    };
    if (this.path.length) {
      for (const p of this.path) add(p.x, p.z - radius, p.z + radius);
      if (this.corridor)
        for (const key of cells.keys())
          if (!this.corridor.has(key)) cells.delete(key);
    } else {
      const rows = this.rows(x, z, radius);
      add(x, rows.first, rows.last);
    }
    return cells;
  }
  // Skyline tiles are one kilometre wide. Include any tile that can
  // enter the visible radius from any point of a future 160 m sector.
  nearTile(x: number, z: number, limit: number) {
    return this.path.some(
      (p) =>
        Math.hypot(
          Math.max(0, Math.abs((p.x + 0.5) * 160 - (x + 0.5) * 1000) - 580),
          Math.max(0, Math.abs((p.z + 0.5) * 160 - (z + 0.5) * 1000) - 580),
        ) <= limit,
    );
  }

  get alongMotorway() {
    return this.path.length > 0;
  }
  rows(x: number, z: number, radius: number) {
    if (this.forward && (this.forward.x !== x || this.forward.z !== z))
      this.forward = undefined;
    const sign = this.forward?.sign ?? 0;
    return {
      first: z - radius + Math.min(0, sign),
      last: z + radius + Math.max(0, sign),
    };
  }
  focus(p: Point) {
    const current = cell(p);
    if (this.next && this.initial) {
      const close = Math.hypot(p.x - this.initial.x, p.z - this.initial.z) < 12;
      if (
        close &&
        (current.x !== this.next.x || current.z !== this.next.z) &&
        current.x === Math.floor(this.initial.x / 160) &&
        current.z === Math.floor(this.initial.z / 160)
      )
        return this.next;
      this.initial = this.next = undefined;
    }
    return current;
  }
}

// Networking can proceed in parallel. Once the source tiles arrive, let
// only one distant sector start its CPU mesh construction in each frame.
// The vehicle's own sector always bypasses this queue.
export class SectorQueue {
  private waits: { x: number; z: number; release: () => void }[] = [];
  private x = 0;
  private z = 0;
  private radius = 0;
  private frame?: number;
  constructor(
    private request: (run: () => void) => number = (run) =>
      requestAnimationFrame(run),
    private cancel: (frame: number) => void = (frame) =>
      cancelAnimationFrame(frame),
  ) {}
  private distant(x: number, z: number) {
    const d = Math.max(Math.abs(this.x - x), Math.abs(this.z - z));
    return d > 0 && d <= this.radius;
  }
  focus(x: number, z: number, radius: number) {
    this.x = x;
    this.z = z;
    this.radius = radius;
    // Release stale work for the caller to discard. Do the same for the
    // new centre, which can never wait behind the outer ring.
    this.waits = this.waits.filter((job) => {
      if (this.distant(job.x, job.z)) return true;
      job.release();
      return false;
    });
    if (!this.waits.length && this.frame !== undefined) {
      this.cancel(this.frame);
      this.frame = undefined;
    }
  }
  wait(x: number, z: number) {
    if (!this.distant(x, z)) return;
    return new Promise<void>((release) => {
      this.waits.push({ x, z, release });
      if (this.frame === undefined) this.frame = this.request(this.next);
    });
  }
  // Distant cells can include the motorway, houses and street furniture.
  // Return to the same queue between expensive phases without delaying
  // a teleport or construction of the driver's own cell.
  budget(x: number, z: number, now: () => number = () => performance.now()) {
    if (!this.distant(x, z)) return;
    let start = now();
    return () => {
      if (now() - start < 6) return;
      return this.wait(x, z)?.then(() => {
        start = now();
      });
    };
  }
  private next = () => {
    const rank = (job: { x: number; z: number }) =>
      (job.x - this.x) ** 2 + (job.z - this.z) ** 2;
    this.waits.sort((a, b) => rank(a) - rank(b));
    this.waits.shift()?.release();
    this.frame = this.waits.length ? this.request(this.next) : undefined;
  };
}
