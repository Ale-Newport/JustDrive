import type { Card, Coach } from "../../core/coach.ts";
import { phases, type Examiner } from "../../core/examiner.ts";
import type { Sample } from "../../core/watch.ts";
import { clock, esc } from "./state.ts";

const arrow = (turn: number) =>
  "↑↗→↘↓↙←↖"[(Math.round((turn * 4) / Math.PI) + 8) % 8];
const metres = (d: number) =>
  d >= 1000
    ? (d / 1000).toFixed(1).replace(".", ",") + " km"
    : d >= 100
      ? Math.round(d / 10) * 10 + " m"
      : Math.max(0, Math.round(d / 5) * 5) + " m";

// The panel at the left of the drive, for the examiner and for the teacher.
export class Tutor {
  private root = document.createElement("aside");
  private shown = "";
  constructor(
    parent: HTMLElement,
    private onAnswer: (n: number) => void,
  ) {
    this.root.id = "tutor";
    this.root.setAttribute("aria-live", "polite");
    this.root.hidden = true;
    this.root.onclick = (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-answer]");
      if (b) this.onAnswer(Number(b.dataset.answer));
    };
    parent.append(this.root);
  }
  // Rebuild only what changes: a click must not lose its button.
  private draw(key: string, tone: string, html: string) {
    if (key === this.shown) return;
    this.shown = key;
    this.root.className = tone;
    this.root.innerHTML = html;
    this.root.hidden = !html;
  }
  private put(name: string, text: string) {
    const el = this.root.querySelector('[data-live="' + name + '"]');
    if (el && el.textContent !== text) el.textContent = text;
  }
  exam(e: Examiner, s: Sample, seconds: number, live: string) {
    const answers =
      e.phase === "checks" && e.answers.length
        ? '<div class="answers">' +
          e.answers
            .map(
              (a, i) =>
                '<button data-answer="' +
                i +
                '"><kbd>' +
                (i + 1) +
                "</kbd>" +
                esc(a) +
                "</button>",
            )
            .join("") +
          "</div>"
        : "";
    const order = ["checks", "alone", "guided", "stop"],
      now = order.indexOf(e.phase);
    this.draw(
      e.phase + "|" + e.text,
      "exam",
      '<header><span class="who">Examinador</span><b>' +
        phases[e.phase] +
        '</b><time data-live="time"></time></header><div class="steps">' +
        order
          .map(
            (_, i) =>
              "<i" + (i <= now || now < 0 ? ' class="on"' : "") + "></i>",
          )
          .join("") +
        "</div>" +
        (e.text ? "<p>" + esc(e.text) + "</p>" : "") +
        answers +
        (e.phase === "alone"
          ? '<div class="heading"><b data-live="arrow"></b><span>' +
            esc(e.goal?.name ?? "") +
            '<small data-live="metres"></small></span></div>'
          : "") +
        '<small class="marks" data-live="marks"></small>',
    );
    this.put("time", clock(Math.max(0, seconds - s.t)));
    this.put("marks", live);
    const b = e.phase === "alone" && e.bearing(s);
    if (b) {
      this.put("arrow", arrow(b.turn));
      this.put("metres", metres(b.metres) + " en línea recta");
    }
  }
  lesson(c: Coach) {
    const card: Card | undefined = c.card;
    if (!card) {
      this.draw("", "", "");
      return;
    }
    const tones = { ahead: "Prepárate", wrong: "Corrige", zone: "Zona" };
    this.draw(
      card.tone + "|" + card.title,
      "learn " + card.tone,
      '<header><span class="who">' +
        tones[card.tone] +
        "</span><b>" +
        esc(card.title) +
        '</b><time data-live="d"></time></header><p data-live="now"></p>' +
        (card.steps
          ? "<ul>" +
            card.steps.map((x) => "<li>" + esc(x) + "</li>").join("") +
            "</ul>"
          : "") +
        (card.why ? '<p class="why">' + esc(card.why) + "</p>" : "") +
        (card.norm ? '<small class="norm">' + esc(card.norm) + "</small>" : ""),
    );
    this.put("now", card.now);
    this.put("d", card.d === undefined ? "" : metres(card.d));
  }
}
