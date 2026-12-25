// Record a drive through several places of the island with the packaged app.
// Usage: node tools/tour.mjs <executable> [output.mp4] [--only=name]
import { _electron as electron } from "playwright-core";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";

// Straight stretches: edge, position along it, speed to hold and seconds.
const stops = [
  { name: "GC-1 en Telde", edge: 225958, t: 0.1, speed: 95, time: 7 },
  { name: "Cumbre por la GC-150", edge: 170850, t: 0.1, speed: 45, time: 7 },
  { name: "Vecindario", edge: 121604, t: 0.1, speed: 40, time: 7 },
  { name: "Santa María de Guía", edge: 38842, t: 0.1, speed: 28, time: 6 },
  { name: "GC-60 en Tejeda", edge: 165849, t: 0.1, speed: 45, time: 7 },
  { name: "Mesa y López", edge: 73779, t: 0.1, speed: 40, time: 7 },
  { name: "Maspalomas", edge: 9858, t: 0.1, speed: 40, time: 7, hour: 19 },
  {
    name: "León y Castillo",
    edge: 66057,
    t: 0.1,
    speed: 35,
    time: 7,
    hour: 21,
  },
];
mkdirSync(".cache", { recursive: true });
const temp = mkdtempSync(resolve(".cache/tour-"));
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const app = await electron.launch({
  executablePath: resolve(process.argv[2]),
  args: [
    "--disable-background-networking",
    "--user-data-dir=" + join(temp, "profile"),
  ],
});
const frames = [],
  issues = [];
let recording = false,
  shot = 0;
try {
  const page = await app.firstWindow();
  page.setDefaultTimeout(90000);
  await page.setViewportSize({ width: 1600, height: 900 });
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const cdp = await page.context().newCDPSession(page);
  cdp.on("Page.screencastFrame", ({ sessionId, data, metadata }) => {
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    const last = frames.at(-1);
    if (!recording) return;
    if (last?.shot === shot && metadata.timestamp - last.time < 0.029) return;
    const file = "frame-" + frames.length + ".jpg";
    writeFileSync(join(temp, file), Buffer.from(data, "base64"));
    frames.push({ time: metadata.timestamp, shot, file });
  });
  const speedNow = async () => Number(await page.locator("#speed").innerText());
  for (const stop of stops.filter((s) => !only || s.name.includes(only))) {
    await page.waitForSelector("#go:enabled");
    await page.evaluate(
      ([edge, t, hour]) =>
        localStorage.setItem(
          "jd-options",
          JSON.stringify({
            last: { edge, t },
            density: 3,
            quality: 2,
            weather: 0,
            water: 0,
            hour,
          }),
        ),
      [stop.edge, stop.t, stop.hour ?? 12],
    );
    await page.reload();
    await page.waitForSelector("#go:enabled");
    await page.locator("#place").click();
    await page.locator('[data-go="last"]:visible').first().click();
    await page.locator("#go").click();
    await page.waitForSelector("#streetNow:not(:empty)");
    await page.waitForTimeout(2500);
    for (let k = 0; k < 4; k++) {
      if (!(await page.locator("body").innerText()).includes("Sin cinturón"))
        break;
      await page.keyboard.press("b");
      await page.waitForTimeout(500);
    }
    // The welcome panel goes away by itself.
    await page.waitForTimeout(3500);
    const initial = frames.length;
    recording = true;
    await cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 91,
      maxWidth: 1600,
      maxHeight: 900,
      everyNthFrame: 2,
    });
    const end = Date.now() + stop.time * 1000;
    let pressed = false,
      top = 0;
    while (Date.now() < end) {
      const speed = await speedNow();
      top = Math.max(top, speed);
      if (speed < stop.speed !== pressed) {
        pressed = !pressed;
        await page.keyboard[pressed ? "down" : "up"]("w");
      }
      await page.waitForTimeout(60);
    }
    if (pressed) await page.keyboard.up("w");
    recording = false;
    await cdp.send("Page.stopScreencast");
    const street = await page.locator("#streetNow").innerText();
    await page.keyboard.down("s");
    await page.waitForTimeout(3000);
    await page.keyboard.up("s");
    await page.keyboard.press("Escape");
    await page.locator("#finish").click();
    await page.waitForSelector("dialog[open]");
    const report = (await page.locator("dialog").innerText()).split("\n");
    console.log(
      stop.name.padEnd(22),
      street,
      top + " km/h",
      frames.length - initial + " fotogramas",
      report.find((l) => l.includes("leves")),
      report.filter((l) => /Contacto/.test(l)).join(" / "),
    );
    assert.ok(top > 8 && frames.length - initial > 40, stop.name);
    shot++;
  }
  assert.deepEqual(issues, []);
} finally {
  await app.close();
}
const concat = join(temp, "frames.txt");
writeFileSync(
  concat,
  frames
    .map(({ file, time, shot }, i) => {
      const next = frames[i + 1];
      const wait =
        next?.shot === shot ? Math.max(0.001, next.time - time) : 0.04;
      return `file '${file}'\nduration ${wait}`;
    })
    .join("\n"),
);
const target = resolve(
  process.argv.slice(3).find((a) => !a.startsWith("--")) ??
    join(temp, "tour.mp4"),
);
execFileSync("ffmpeg", [
  ...["-nostdin", "-n", "-loglevel", "error"],
  ...["-f", "concat", "-safe", "0", "-i", concat, "-vf", "fps=30"],
  ...["-pix_fmt", "yuv420p", "-c:v", "libx264", "-crf", "23"],
  ...["-movflags", "+faststart", target],
]);
console.log(target);
