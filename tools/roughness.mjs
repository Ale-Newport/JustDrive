// Steps and bumps of every carriageway on the island, along each lane and
// every half metre. A point is compared with the plane that fits the road best
// from 1.5 to 4.5 m before and after it, so slopes and turns do not count.
// Speed humps are drawn apart from the road and are not here either.
// Usage: node --import tsx tools/roughness.mjs [--plain] [--check]
import { fork } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { limits, roughness } from "../core/roughness.ts";

const steps = [0.03, 0.05, 0.08, 0.12, 0.2, 0.4],
  bumps = [0.05, 0.08, 0.12, 0.2, 0.35, 0.6];
async function part(index, count) {
  const { net } = await import("../tests/network-fixture.ts");
  const { Relief } = await import("../core/relief.ts");
  net.relief = new Relief(
    JSON.parse(readFileSync("public/relief/manifest.json", "utf8")),
  );
  for (const f of readdirSync("public/relief"))
    if (f.endsWith(".bin"))
      net.relief.install(
        f,
        new Uint8Array(gunzipSync(readFileSync("public/relief/" + f))),
      );
  net.profileStructures();
  const res = {
    km: 0,
    streets: 0,
    step: steps.map(() => 0),
    bump: bumps.map(() => 0),
    worst: [],
  };
  for (let i = index + 1; i <= net.edges.length / 3; i += count) {
    const way = net.way(i),
      l = net.len(i);
    if (way[3] > 13 || l < 0.2) continue;
    res.km += l / 1000;
    res.streets++;
    let step = 0,
      bump = 0;
    for (const j of way[4] ? [i] : [i, -i]) {
      const r = roughness(net, j);
      step = Math.max(step, r.step);
      bump = Math.max(bump, r.bump);
      if (r.step > 0.05 || r.bump > 0.08)
        res.worst.push({
          edge: j,
          kind: way[3],
          name: way[1] || way[2] || "",
          step: +r.step.toFixed(3),
          bump: +r.bump.toFixed(3),
          x: Math.round(r.x),
          z: Math.round(r.z),
        });
    }
    steps.forEach((v, k) => (res.step[k] += Number(step > v)));
    bumps.forEach((v, k) => (res.bump[k] += Number(bump > v)));
  }
  process.send(res);
}
if (process.argv[2] === "--part")
  await part(Number(process.argv[3]), Number(process.argv[4]));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const count = Math.min(6, availableParallelism()),
    env = { ...process.env };
  if (process.argv.includes("--plain")) env.JD_PLAIN = "1";
  const all = await Promise.all(
    Array.from(
      { length: count },
      (_, k) =>
        new Promise((resolve, reject) => {
          const child = fork(
            fileURLToPath(import.meta.url),
            ["--part", String(k), String(count)],
            { env, execArgv: process.execArgv },
          );
          child.on("message", resolve);
          child.on("error", reject);
          child.on("exit", (code) => code && reject(Error("Salida " + code)));
        }),
    ),
  );
  const sum = (f) => all.reduce((v, r) => v + f(r), 0),
    table = (key, marks) =>
      Object.fromEntries(
        marks.map((m, k) => ["> " + 100 * m + " cm", sum((r) => r[key][k])]),
      ),
    worst = all
      .flatMap((r) => r.worst)
      .sort(
        (a, b) => Math.max(2 * b.step, b.bump) - Math.max(2 * a.step, a.bump),
      );
  console.log({
    km: Math.round(sum((r) => r.km)),
    tramos: sum((r) => r.streets),
    "tramos con un escalón por metro": table("step", steps),
    "tramos con un bache": table("bump", bumps),
  });
  console.table(worst.slice(0, Number(process.env.N) || 15));
  if (process.env.OUT)
    (await import("node:fs")).writeFileSync(
      process.env.OUT,
      JSON.stringify(worst),
    );
  if (
    process.argv.includes("--check") &&
    worst.some((r) => r.step > limits.step || r.bump > limits.bump)
  )
    process.exit(1);
}
