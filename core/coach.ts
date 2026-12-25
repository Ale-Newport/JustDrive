import { type Cue, type CueKind } from "./ahead.ts";
import { rules, type EventKind } from "./exam.ts";
import { clamp } from "./network.ts";
import { rulebook } from "./rulebook.ts";
import type { Fault, Sample } from "./watch.ts";
import { zoneAt, type Zone } from "./zones.ts";

export type Card = {
  tone: "ahead" | "wrong" | "zone";
  title: string;
  now: string;
  why?: string;
  steps?: string[];
  norm?: string;
  // Metres to the place, while there is one.
  d?: number;
};
// How soon each case has to be prepared, in seconds, and which one goes first
// when two are close.
const urgency: Record<CueKind, [number, number]> = {
  stop: [9, 1],
  yield: [9, 1],
  ring: [10, 1],
  lights: [8, 2],
  zebra: [6, 3],
  right: [7, 3],
  merge: [10, 2],
  exit: [14, 2],
  turn: [9, 2],
  tunnel: [11, 3],
  limit: [7, 4],
  bend: [7, 3],
  narrow: [7, 4],
  steep: [6, 5],
};
export class Coach {
  card?: Card;
  zone?: Zone;
  // Times that each kind of place has been driven through and done badly.
  readonly met = new Map<CueKind, number>();
  readonly wrong = new Map<EventKind, number>();
  private until = 0;
  private current?: { cue: Cue; key: string };
  private done = new Map<string, number>();
  private last = -99;
  private queue: Card[] = [];
  private visited = new Set<string>();
  // How much it explains: 2 always, 1 the first times, 0 only the mistakes.
  constructor(public detail = 1) {}
  private useful(c: Cue, s: Sample) {
    const v = Math.max(3, s.v),
      speed = 3.6 * s.v;
    if (c.d > Math.max(32, v * urgency[c.kind][0])) return false;
    if (c.kind === "bend") return speed > c.value! + 4 && c.d > 4;
    if (c.kind === "limit") return speed > c.value! + 2 || c.value! > 70;
    if (c.kind === "lights") return s.signal !== "green" || c.d < 60;
    if (c.kind === "tunnel") return true;
    if (c.kind === "right" || c.kind === "zebra") return speed > 9;
    return true;
  }
  private build(c: Cue, s: Sample): Card {
    const l = rulebook[c.kind],
      times = this.met.get(c.kind) ?? 0,
      full = this.detail > 1 || times < 3;
    let { title, now } = l;
    if (c.kind === "bend")
      now =
        "Curva a la " +
        (c.side === 1 ? "derecha" : "izquierda") +
        ". Entra a " +
        c.value +
        " o menos.";
    else if (c.kind === "limit") {
      title = "Límite " + c.value;
      now =
        3.6 * s.v > c.value!
          ? "Límite de " + c.value + ". Reduce ya."
          : "Desde ahí puedes ir a " + c.value + ".";
    } else if (c.kind === "turn") {
      const side = c.side === 1 ? "derecha" : "izquierda";
      title = "Giro a la " + side;
      now =
        s.turn === c.side
          ? "Colócate y reduce para girar a la " + side + "."
          : "Vas a girar a la " + side + ". Pon el intermitente.";
    } else if (c.kind === "ring" && c.value)
      now =
        "Glorieta. Cede a quien ya está dentro y sal por la " + c.value + ".ª.";
    else if (c.kind === "lights" && s.signal)
      now =
        s.signal === "red"
          ? "Semáforo en rojo. Para antes de la línea."
          : s.signal === "amber"
            ? "Ámbar. Para si puedes hacerlo con seguridad."
            : "Semáforo en verde. Sigue atento por si cambia.";
    else if (c.kind === "tunnel" && s.lights)
      now = "Túnel. Bien, ya llevas luces. Aumenta la distancia.";
    return {
      tone: "ahead",
      title,
      now,
      why: full ? l.why : undefined,
      steps: full ? l.steps : undefined,
      norm: l.norm,
      d: c.d,
    };
  }
  // Returns the words to say, if any.
  tick(s: Sample, faults: readonly Fault[]): string | undefined {
    for (const f of faults) {
      const [code, , title, advice] = rules.events[f.kind];
      this.wrong.set(f.kind, (this.wrong.get(f.kind) ?? 0) + 1);
      this.queue.push({
        tone: "wrong",
        title,
        now: advice,
        why: f.note || undefined,
        norm: code ? "Criterio DGT " + code : undefined,
      });
    }
    const zone = zoneAt(s.car);
    if (zone && zone !== this.zone && !this.visited.has(zone.id)) {
      this.visited.add(zone.id);
      this.queue.push({
        tone: "zone",
        title: zone.name,
        now: zone.intro,
        steps: zone.cases,
      });
    }
    this.zone = zone;
    // A mistake is explained at once. The zones wait for a quiet moment.
    const wrong = this.queue.findIndex((c) => c.tone === "wrong");
    if (wrong >= 0 && !(this.card?.tone === "wrong" && s.t < this.until - 3)) {
      this.show(this.queue.splice(wrong, 1)[0], s.t + 8);
      return this.card!.title + ". " + this.card!.now;
    }
    const busy = this.card?.tone === "wrong" && s.t < this.until;
    if (!busy) {
      const next = s.cues
        .filter((c) => {
          const at = this.done.get(c.kind + c.node);
          return (at === undefined || s.t - at > 90) && this.useful(c, s);
        })
        .sort(
          (a, b) =>
            a.d / 40 + urgency[a.kind][1] - (b.d / 40 + urgency[b.kind][1]),
        )[0];
      const key = next && next.kind + next.node;
      if (next && key !== this.current?.key && s.t - this.last > 1.6) {
        if (this.current) this.leave(s.t);
        this.current = { cue: next, key: key! };
        const quiet = this.detail === 0;
        const card = this.build(next, s);
        this.last = s.t;
        this.met.set(next.kind, (this.met.get(next.kind) ?? 0) + 1);
        if (!quiet) {
          this.show(card, Infinity);
          return card.now;
        }
      }
    }
    if (this.current) {
      const c = s.cues.find((q) => q.kind + q.node === this.current!.key);
      if (!c) {
        this.leave(s.t);
        if (this.card?.tone === "ahead") this.until = s.t + 1.2;
      } else if (this.card?.tone === "ahead") {
        const { now, title } = this.build(c, s);
        Object.assign(this.card, { d: c.d, now, title });
      }
    }
    if (this.card && s.t >= this.until) this.card = undefined;
    if (!this.card && this.queue.length) {
      const card = this.queue.shift()!;
      this.show(card, s.t + clamp(4 + (card.steps?.length ?? 0) * 2.4, 6, 15));
      return card.title + ". " + card.now;
    }
  }
  private leave(t: number) {
    this.done.set(this.current!.key, t);
    this.current = undefined;
  }
  private show(card: Card, until: number) {
    this.card = card;
    this.until = until;
  }
  // What went well and what to repeat, for the end of the drive.
  summary() {
    return {
      met: [...this.met].sort((a, b) => b[1] - a[1]),
      wrong: [...this.wrong].sort((a, b) => b[1] - a[1]),
    };
  }
}
