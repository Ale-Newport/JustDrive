import rules from "./criteria.json";
export { rules };
export type EventKind = keyof typeof rules.events;
export type Grade = "L" | "D" | "E" | "–";
export function grade(
  kind: EventKind,
  ctx: {
    assist?: boolean;
    verified?: boolean;
    correct?: boolean;
    danger?: boolean;
  } = {},
): Grade {
  if (
    (kind === "stall" || kind === "brakeStall" || kind === "rollback") &&
    ctx.assist
  )
    return "–";
  if ((kind === "red" || kind === "crash") && !ctx.verified) return "–";
  if (kind === "help" && (!ctx.correct || !ctx.danger)) return "–";
  return rules.events[kind][1] as Grade;
}
export function result(events: { grade: Grade }[]) {
  const counts = { L: 0, D: 0, E: 0 };
  for (const e of events) if (e.grade !== "–") counts[e.grade]++;
  return {
    ...counts,
    fail: rules.fail.some(
      (f) =>
        counts.E >= (f.E || 0) &&
        counts.L >= (f.L || 0) &&
        counts.D >= (f.D || 0),
    ),
  };
}
// The same verdict as a sum: one serious fault, two deficient ones, one and
// five slight ones, or ten slight ones all reach ten points.
export function points(events: { grade: Grade }[]) {
  const n = result(events);
  return n.L * rules.points.L + n.D * rules.points.D + n.E * rules.points.E;
}
