import { limitOf, rightHand, turning, type Cue } from "./ahead.ts";
import { armCount } from "./crossroads.ts";
import type { EventKind } from "./exam.ts";
import {
  angle,
  clamp,
  distance,
  lanes,
  width,
  type Network,
  type Pose,
} from "./network.ts";
import { lineAt, longLines } from "./paint.ts";
import { applies, controlled } from "./traffic.ts";

export type Other = Pose & {
  v?: number;
  edge?: number;
  slot?: number;
  braking?: boolean;
};
// What an examiner in the passenger seat can see, ten times a second.
export type Sample = {
  t: number;
  car: Pose;
  // Metres a second, negative in reverse.
  v: number;
  // Link in the direction of travel and place in it, from 0 to 1.
  edge: number;
  at: number;
  // -1 left, 1 right and 2 hazard lights.
  turn: number;
  lights: boolean;
  high: boolean;
  wiper: boolean;
  hand: boolean;
  brake: number;
  gear: number;
  rpm: number;
  redline: number;
  // The driver does not choose the gear.
  auto: boolean;
  // Outside the carriageway, and with a kerb on that side.
  outside: boolean;
  kerb: boolean;
  dark: boolean;
  // Heavy rain, fog or dust.
  murk: boolean;
  rain: boolean;
  // The place has its own check of the stop line.
  measured?: boolean;
  others: readonly Other[];
  people: readonly Pose[];
  signal?: "red" | "amber" | "green";
  cues: readonly Cue[];
};
export type Fault = { kind: EventKind; note: string };

const kmh = (v: number) => Math.round(Math.abs(v) * 3.6);
const local = (p: Pose, a: Pose) => {
  const x = p.x - a.x,
    z = p.z - a.z,
    c = Math.cos(a.yaw),
    s = Math.sin(a.yaw);
  return { along: x * c + z * s, right: z * c - x * s };
};
// Smallest distance between two cars that keep their course, and when.
export function closest(a: Pose & { v: number }, b: Pose & { v?: number }) {
  const v = b.v ?? 0,
    x = b.x - a.x,
    z = b.z - a.z,
    ux = v * Math.cos(b.yaw) - a.v * Math.cos(a.yaw),
    uz = v * Math.sin(b.yaw) - a.v * Math.sin(a.yaw),
    w = ux * ux + uz * uz,
    t = w < 0.01 ? 0 : clamp(-(x * ux + z * uz) / w, 0, 4);
  return { t, d: Math.hypot(x + ux * t, z + uz * t) };
}

export class Watch {
  private faults: Fault[] = [];
  private last = new Map<string, number>();
  private timers = new Map<string, number>();
  private prior?: Sample;
  private halted = false;
  private signalSince = { side: 0, t: 0 };
  private signalled = { side: 0, t: -99, held: 0 };
  // Since when the light ahead is amber, and whether there was room to stop.
  private amber?: { node: number; room: boolean };
  private excess = { level: 0, sent: 0, since: 0, changed: 0, signed: true };
  private limit = { value: 0, since: 0 };
  private lane?: { edge: number; row: number };
  private turned = { t: -99, metres: 0 };
  // Between the entry of a junction and a few seconds later.
  private entering?: { until: number; signed: boolean; edge: number };
  private net: Network;
  constructor(net: Network) {
    this.net = net;
  }
  private say(kind: EventKind, note = "", pause = 8) {
    const t = this.prior?.t ?? 0;
    if (t - (this.last.get(kind) ?? -99) < pause) return;
    this.last.set(kind, t);
    this.faults.push({ kind, note });
  }
  // Seconds that something has lasted. True only once each time.
  private lasts(key: string, on: boolean, dt: number, seconds: number) {
    const old = this.timers.get(key) ?? 0;
    if (!on) {
      this.timers.set(key, 0);
      return false;
    }
    this.timers.set(key, old + dt);
    return old < seconds && old + dt >= seconds;
  }
  tick(s: Sample): Fault[] {
    const old = this.prior;
    this.prior = s;
    this.faults = [];
    if (!old) return [];
    const dt = clamp(s.t - old.t, 0, 0.5);
    if (!dt) return [];
    const near = s.others
      .filter((o) => distance(o, s.car) < 90)
      .map((o) => ({ ...local(o, s.car), o }));
    const front = near
      .filter(
        ({ along, right, o }) =>
          along > 1 &&
          Math.abs(right) < 1.7 &&
          Math.cos(o.yaw - s.car.yaw) > 0.6,
      )
      .sort((a, b) => a.along - b.along)[0];
    const behind = near.some(
      ({ along, right, o }) =>
        along < -3 &&
        along > -26 &&
        Math.abs(right) < 2.2 &&
        Math.cos(o.yaw - s.car.yaw) > 0.7,
    );
    const witness =
      near.length > 0 || s.people.some((p) => distance(p, s.car) < 40);
    this.speed(s, dt);
    this.indicators(s, old, dt, witness);
    this.lights(s, dt);
    this.junctions(s, old, near);
    this.crossings(s, old, dt, near);
    this.lanes(s, old, dt, near, behind);
    this.rhythm(s, old, dt, front, behind);
    this.controls(s, old, dt);
    return this.faults;
  }
  private speed(s: Sample, dt: number) {
    const rule = limitOf(this.net, s.edge);
    if ((rule?.value ?? 0) !== this.limit.value) {
      // A few seconds to react to a lower limit.
      this.limit = {
        value: rule?.value ?? 0,
        since:
          rule && this.limit.value > rule.value ? s.t + 3 : this.limit.since,
      };
    }
    const e = this.excess,
      over = rule && s.t > this.limit.since ? kmh(s.v) - rule.value : -99,
      level = over > 30 ? 3 : over > 20 ? 2 : over > 10 ? 1 : 0;
    if (over < 6) {
      // Slowed down before the last level was written.
      if (e.level > e.sent && e.since > 2) this.excessive(e);
      Object.assign(e, { level: 0, sent: 0, since: 0, changed: 0 });
      return;
    }
    if (level) e.since += dt;
    if (level > e.level)
      Object.assign(e, { level, changed: 0, signed: rule!.signed });
    else e.changed += dt;
    if (e.level > e.sent && e.changed > 3) this.excessive(e);
  }
  private excessive(e: { level: number; sent: number; signed: boolean }) {
    e.sent = e.level;
    this.say(
      ((e.signed ? "speed" : "generic") + e.level + "0") as EventKind,
      "Límite de " + this.limit.value + " km/h",
      4,
    );
  }
  private indicators(s: Sample, old: Sample, dt: number, witness: boolean) {
    const side = Math.abs(s.turn) === 1 ? s.turn : 0;
    if (side !== this.signalSince.side) this.signalSince = { side, t: s.t };
    if (side) this.signalled = { side, t: s.t, held: s.t - this.signalSince.t };
    this.turned.metres += Math.abs(s.v) * dt;
    if (s.edge === old.edge || s.edge === -old.edge) {
      // Forgotten after the turn, with no other one near.
      const due = s.cues.some(
        (c) => c.d < 140 && ["turn", "ring", "exit", "merge"].includes(c.kind),
      );
      if (
        this.lasts("blink", !!side && !due && s.v > 3, dt, 14) &&
        s.t - this.turned.t > 6
      )
        this.say("signalStuck");
      return;
    }
    const net = this.net,
      a = net.way(old.edge),
      b = net.way(s.edge);
    if (net.to(old.edge) !== net.from(s.edge)) return;
    if (armCount(net, net.to(old.edge)) < 3) return;
    const leaving = a[9] && !b[9],
      wanted = leaving ? 1 : turning(net, old.edge, s.edge);
    if (!wanted) return;
    this.turned = { t: s.t, metres: 0 };
    const recent = s.t - this.signalled.t < 4 ? this.signalled : undefined;
    const note = leaving ? "Salida de la glorieta" : "";
    if (!recent) {
      if (witness) this.say("signal", note, 5);
    } else if (recent.side !== wanted) this.say("signalWrong", note, 5);
    else if (recent.held < 1.2 && !leaving) this.say("signalLate", note, 5);
  }
  private lights(s: Sample, dt: number) {
    const tunnel = this.net.way(s.edge)[8] < 0 && this.net.len(s.edge) > 25;
    const needed = s.dark || s.murk || tunnel,
      moving = s.v > 1;
    if (this.lasts("dipped", needed && !s.lights && moving, dt, 7)) {
      this.say("dipped", tunnel ? "Dentro de un túnel" : "", 60);
    }
    if (this.lasts("dark", needed && !s.lights && moving, dt, 35))
      this.say("dark", "", 60);
    const r = this.net.way(s.edge),
      town = (limitOf(this.net, s.edge)?.value ?? 90) <= 50 && !!r[12].lit;
    if (this.lasts("beam", s.high && s.lights && town && moving, dt, 7))
      this.say("beam", "", 60);
    if (this.lasts("wiper", s.rain && !s.wiper && moving, dt, 9))
      this.say("wiper", "", 60);
  }
  private junctions(
    s: Sample,
    old: Sample,
    near: { along: number; right: number; o: Other }[],
  ) {
    const net = this.net,
      left = net.len(s.edge) * (1 - s.at),
      control = applies(net, s.edge);
    if (left > 30) this.halted = false;
    // The line may be painted some metres before the junction.
    const bar = 9 + (lineAt(s.edge)?.before ?? 0);
    if (left < bar && Math.abs(s.v) < 0.12) this.halted = true;
    if (controlled(control)) {
      const node = net.to(s.edge);
      if (s.signal === "amber" && old.signal === "green" && s.edge === old.edge)
        this.amber = {
          node,
          // One second to react and a normal braking.
          room: left > s.v + (s.v * s.v) / 5,
        };
      else if (s.signal === "green") this.amber = undefined;
      if (
        this.lasts(
          "green",
          s.signal === "green" &&
            Math.abs(s.v) < 0.3 &&
            left < 22 &&
            !near.some(
              (n) => n.along > 0 && n.along < 16 && Math.abs(n.right) < 2,
            ),
          s.t - old.t,
          6,
        )
      )
        this.say("green", "", 20);
    }
    if (s.edge === old.edge) {
      this.conflicts(s, near);
      return;
    }
    const node = net.to(old.edge);
    if (net.from(s.edge) !== node) return;
    const passed = applies(net, old.edge);
    if (controlled(passed)) {
      if (old.signal === "red" && s.v > 1) this.say("red");
      else if (
        old.signal === "amber" &&
        this.amber?.node === node &&
        this.amber.room &&
        s.v > 1
      )
        this.say("amber");
      this.amber = undefined;
      return;
    }
    if (passed?.[2] === "stop" && !old.measured && !this.halted && s.v > 0.8)
      this.say("halt");
    this.halted = false;
    const ring = !net.way(old.edge)[9] && !!net.way(s.edge)[9],
      signed = passed?.[2] === "stop" || passed?.[2] === "give_way" || ring;
    if (signed || rightHand(net, old.edge))
      this.entering = { until: s.t + 2.2, signed, edge: old.edge };
    this.conflicts(s, near);
  }
  // Whoever had priority has to brake or swerve because of us.
  private conflicts(s: Sample, near: { o: Other }[]) {
    const e = this.entering;
    if (!e) return;
    if (s.t > e.until || s.v < 0.5) {
      if (s.t > e.until) this.entering = undefined;
      return;
    }
    for (const { o } of near) {
      if ((o.v ?? 0) < 2.5 || !o.edge) continue;
      const between = angle(o.yaw - s.car.yaw);
      if (Math.abs(between) < 0.5 || Math.abs(between) > 2.7) continue;
      if (o.edge === e.edge || o.edge === -e.edge) continue;
      const c = applies(this.net, o.edge);
      if (c?.[2] === "stop" || c?.[2] === "give_way") continue;
      // Without signs only those from the right go first.
      if (!e.signed && between > 0) continue;
      const { t, d } = closest({ ...s.car, v: s.v }, o);
      if (t <= 0.05 || t > 2.2 || d > 3.2) continue;
      this.entering = undefined;
      this.say(e.signed && t < 1.7 && d < 2.4 ? "yield" : "obstruct");
      return;
    }
  }
  private crossings(
    s: Sample,
    old: Sample,
    dt: number,
    near: { along: number; right: number; o: Other }[],
  ) {
    const net = this.net;
    // The crossing in front of the bonnet, or the one just passed.
    const zebra = (i: number) => {
      const c = net.controls.get(net.to(i));
      return c?.[2] === "crossing" ? net.to(i) : 0;
    };
    const onto = zebra(s.edge),
      left = net.len(s.edge) * (1 - s.at);
    const over =
      onto && left < 2.2
        ? onto
        : zebra(-s.edge) && net.len(s.edge) * s.at < 1.8
          ? net.from(s.edge)
          : 0;
    const busy = near.some(
      (n) => n.along > 0 && n.along < 9 && Math.abs(n.right) < 2,
    );
    if (
      this.lasts(
        "zebra",
        !!over &&
          Math.abs(s.v) < 0.2 &&
          !s.people.some((p) => distance(p, s.car) < 14) &&
          !(s.signal === "red" && onto === over && left > 1),
        dt,
        busy ? 2.5 : 4,
      )
    )
      this.say("zebraStop", "", 20);
    const front = 2.1;
    if (!onto || left > front + 0.6 || s.v < 1.4) return;
    if (s.edge === old.edge && net.len(old.edge) * (1 - old.at) <= front + 0.6)
      return;
    const c = net.controls.get(onto);
    if (controlled(c) && s.signal !== "red") return;
    const at = net.node(onto),
      yaw = net.segment(s.edge).yaw,
      r = net.way(s.edge),
      half = width(r) / 2,
      mine = local(s.car, { ...at, yaw }).right;
    for (const p of s.people) {
      const { along, right } = local(p, { ...at, yaw });
      if (Math.abs(along) > 3.4 || Math.abs(right) > half + 0.2) continue;
      const across = Math.abs(right - mine);
      this.say(
        across < width(r) / lanes(r) + 1.4 ? "walker" : "walkerWait",
        "",
        4,
      );
      return;
    }
  }
  private lanes(
    s: Sample,
    old: Sample,
    dt: number,
    near: { along: number; right: number; o: Other }[],
    behind: boolean,
  ) {
    const net = this.net,
      r = net.way(s.edge),
      q = local(s.car, net.point(s.edge, s.at)).right;
    if (this.lasts("outside", s.outside && Math.abs(s.v) > 0.6, dt, 0.4))
      this.say(s.kerb ? "kerb" : "edge");
    const oneway = !!r[4],
      reverse = oneway && s.edge < 0;
    if (
      this.lasts(
        "wrong",
        reverse &&
          s.v > 2 &&
          Math.cos(s.car.yaw - net.segment(s.edge).yaw) > 0.5,
        dt,
        1.6,
      )
    )
      this.say(r[9] ? "wrongRing" : "wrongWay", "", 25);
    const open =
      net.len(s.edge) * s.at > 9 || armCount(net, net.from(s.edge)) < 3;
    const clear =
      open &&
      (net.len(s.edge) * (1 - s.at) > 9 || armCount(net, net.to(s.edge)) < 3);
    if (!oneway && !r[9]) {
      const past = q < -0.45 && s.v > 2.5 && clear && width(r) > 4.8;
      // An obstacle in the lane is a good reason to go round it.
      const reason = near.some(
        (n) =>
          Math.abs(n.along) < 16 &&
          n.right > 0.8 &&
          n.right < 4.5 &&
          (n.o.v ?? 0) < 4,
      );
      const solid = longLines(r, !!r[12].lit)[0] === 3;
      if (this.lasts("axis", past && !reason, dt, solid ? 1.3 : 4))
        this.say(solid ? "solid" : "axis", "", 15);
    }
    const n = lanes(r),
      sides = oneway ? n : Math.floor(n / 2);
    if (sides < 2 || r[9]) {
      this.lane = undefined;
      return;
    }
    const w = width(r) / n,
      // Zero for the lane on the right.
      row = clamp(Math.floor((width(r) / 2 - q) / w), 0, sides - 1),
      middle = Math.abs(((width(r) / 2 - q) / w) % 1) - 0.5;
    if (this.lane?.edge !== s.edge) {
      this.lane = { edge: s.edge, row };
    } else if (row !== this.lane.row && Math.abs(middle) < 0.38) {
      const side = row > this.lane.row ? -1 : 1;
      this.lane.row = row;
      if (s.v > 3 && clear) {
        const recent =
          s.t - this.signalled.t < 3.5 && this.signalled.side === side;
        if (!recent && near.length) this.say("laneSignal", "", 5);
        if (
          near.some(
            ({ along, right, o }) =>
              Math.abs(right) < 1.7 &&
              along < 0 &&
              along > -6 - Math.max(0, (o.v ?? 0) - s.v) * 1.5 &&
              Math.cos(o.yaw - s.car.yaw) > 0.8,
          )
        )
          this.say("laneCut");
        this.turned = { t: s.t, metres: 0 };
      }
    }
    // Out of town one keeps to the right.
    const fast = r[3] <= 1,
      beside = near.some(
        ({ along, right, o }) =>
          right > 1.8 &&
          right < 6 &&
          along > -25 &&
          along < 70 &&
          Math.cos(o.yaw - s.car.yaw) > 0.8,
      ),
      leaving = s.cues.some((c) => c.kind === "exit" || c.kind === "turn");
    if (
      this.lasts(
        "left",
        fast && row > 0 && !beside && !leaving && s.v > 12,
        dt,
        18,
      )
    )
      this.say(behind ? "leftLaneBlock" : "leftLane", "", 40);
  }
  private rhythm(
    s: Sample,
    old: Sample,
    dt: number,
    front: { along: number; o: Other } | undefined,
    behind: boolean,
  ) {
    const gap = front ? front.along - 4.5 : Infinity;
    // Half of the two seconds that are recommended.
    if (
      this.lasts(
        "close",
        s.v > 7 && gap < s.v * 0.95 && s.v >= old.v - 0.12,
        dt,
        3,
      )
    )
      this.say("close", "A " + Math.max(1, Math.round(gap)) + " m", 25);
    const limit = limitOf(this.net, s.edge)?.value ?? 0,
      reason =
        gap < 45 ||
        s.dark ||
        s.murk ||
        s.rain ||
        s.people.some((p) => distance(p, s.car) < 25) ||
        s.cues.some(
          (c) => c.d < 90 && c.kind !== "limit" && c.kind !== "steep",
        );
    if (
      this.lasts(
        "slow",
        limit >= 40 && !reason && s.v > 1 && kmh(s.v) < limit * 0.5,
        dt,
        12,
      )
    )
      this.say(behind ? "slowBlock" : "slow", "Vía de " + limit + " km/h", 45);
    const held =
      Math.abs(s.v) < 0.15 &&
      gap > 14 &&
      s.signal !== "red" &&
      s.signal !== "amber" &&
      !s.hand &&
      !s.people.some((p) => distance(p, s.car) < 16) &&
      !s.others.some((o) => distance(o, s.car) < 24 && (o.v ?? 0) > 1);
    if (this.lasts("halted", held, dt, 12))
      this.say(behind ? "haltedBlock" : "halted", "", 30);
    const cause =
      gap < 26 ||
      s.people.some((p) => distance(p, s.car) < 26) ||
      s.others.some((o) => distance(o, s.car) < 14);
    if (
      this.lasts(
        "harsh",
        s.v > 2 && (old.v - s.v) / dt > 6.4 && !cause,
        dt,
        0.35,
      )
    )
      this.say("harsh", "", 12);
  }
  private controls(s: Sample, old: Sample, dt: number) {
    if (this.lasts("hand", s.hand && s.v > 1.5 && s.v >= old.v - 0.05, dt, 2.5))
      this.say("handbrake", "", 25);
    if (s.auto) return;
    const high = s.rpm > s.redline * 0.82 && s.gear < 5 && s.v > 3,
      low = s.gear > 2 && s.rpm < 1050 && s.v > 3;
    if (this.lasts("gear", high || low, dt, 4))
      this.say("gear", high ? "Motor muy revolucionado" : "Motor ahogado", 45);
  }
}
