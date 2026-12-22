import { _electron as electron } from "playwright-core";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";

mkdirSync(".cache", { recursive: true });
mkdirSync("release", { recursive: true });
const temp = mkdtempSync(resolve(".cache/film-"));
const feria = process.argv.includes("--feria");
const night = process.argv.includes("--night");
const wind = process.argv.includes("--wind");
const tunnel = process.argv.includes("--tunnel");
const bay = process.argv.includes("--bay");
const controls = process.argv.includes("--controls");
const prep = process.argv.includes("--prep");
const startup = process.argv.includes("--start");
const gears = process.argv.includes("--gears");
const clutch = process.argv.includes("--clutch");
const signals = night || process.argv.includes("--signals");
const change = process.argv.includes("--change");
const water = process.argv.includes("--water");
const rain = process.argv.includes("--rain");
const reverse = process.argv.includes("--reverse");
const transit = process.argv.includes("--bus");
const braking = process.argv.includes("--braking");
const ring = process.argv.includes("--ring");
const academy = process.argv.includes("--academy");
const crossing = process.argv.includes("--crossing");
const app = await electron.launch({
  executablePath: resolve(process.argv[2]),
  args: [
    ...(process.argv.includes("--local") ? [resolve(".")] : []),
    "--disable-background-networking",
    "--user-data-dir=" + join(temp, "profile"),
  ],
});
const frames = [],
  issues = [];
try {
  const page = await app.firstWindow();
  page.setDefaultTimeout(75000);
  await page.setViewportSize({ width: 1600, height: 900 });
  page.on("pageerror", (err) => issues.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 200));
  });
  const click = (k) =>
    page
      .locator('[data-go="' + k + '"]:visible')
      .first()
      .click();
  const cdp = await page.context().newCDPSession(page);
  let recording = false,
    shot = 0;
  cdp.on("Page.screencastFrame", ({ sessionId, data, metadata }) => {
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    if (
      !recording ||
      (frames.at(-1)?.shot === shot &&
        metadata.timestamp - frames.at(-1).time < 0.029)
    )
      return;
    const file = "frame-" + frames.length + ".jpg";
    writeFileSync(join(temp, file), Buffer.from(data, "base64"));
    frames.push({ time: metadata.timestamp, shot, file });
  });
  const wait = (ms) => page.waitForTimeout(ms);
  await page.waitForSelector("#go:enabled");
  await click("settings");
  await page.locator('[data-key="quality"]').selectOption("2");
  await page.keyboard.press("Escape");
  if (
    tunnel ||
    bay ||
    controls ||
    prep ||
    startup ||
    gears ||
    clutch ||
    wind ||
    feria ||
    signals ||
    change ||
    rain ||
    reverse ||
    transit ||
    braking ||
    academy ||
    crossing ||
    ring
  ) {
    await click("academy");
    for (const [lesson, action, goal] of controls
      ? [[0, "controlsDemo", "Mandos comprobados"]]
      : prep
        ? [[2, "prepDemo", "Preparación y salida completadas"]]
        : tunnel
          ? [[20, "tunnelDemo", "Paso inferior completado"]]
          : bay
            ? [[16, "bayDemo", "Marcha atrás completada"]]
            : startup
              ? [[3, "startDemo", "Arranque y salida completados"]]
              : gears
                ? [[6, "gearDemo", "Subida y reducción completadas"]]
                : clutch
                  ? [[4, "clutchDemo", "Salida al ralentí completada"]]
                  : wind
                    ? [[5, "windDemo", "Dirección con viento completada"]]
                    : feria
                      ? [[12, "yieldDemo", "Cesión completada"]]
                      : signals
                        ? night
                          ? [
                              [
                                22,
                                "nightDemo",
                                "Conducción nocturna completada",
                              ],
                            ]
                          : [[11, "signalDemo", "Semáforo completado"]]
                        : change
                          ? [[14, "changeDemo", "Cambio de carril completado"]]
                          : rain
                            ? [[23, "rainDemo", "Paso del Arena completado"]]
                            : reverse
                              ? [[15, "parkDemo", "Estacionamiento completado"]]
                              : transit
                                ? [[9, "busDemo", "Incorporación facilitada"]]
                                : braking
                                  ? [[7, "brakingDemo", "Frenada completada"]]
                                  : ring
                                    ? [
                                        [
                                          13,
                                          "ringDemo",
                                          "Segunda salida completada",
                                        ],
                                      ]
                                    : crossing
                                      ? [[9, "crossDemo", "Paso completado"]]
                                      : [
                                          [
                                            15,
                                            "parkDemo",
                                            "Estacionamiento completado",
                                          ],
                                          [17, "hillDemo", "10 m completados"],
                                        ]) {
      await click("lesson:" + lesson);
      if (transit) await click("busInfo");
      await click(action);
      await page.waitForSelector("#streetNow:not(:empty)");
      assert.match(
        await page.locator("#streetNow").innerText(),
        tunnel
          ? /GC-23/
          : bay || prep
            ? /Siete Palmas/
            : change
              ? /Fondos del Segura/
              : rain
                ? /Matías Vega Guerra/
                : transit
                  ? /Albahaca/
                  : braking
                    ? /Manuel de Falla/
                    : /Hoya del Enamorado/,
      );
      const initial = frames.length;
      recording = true;
      await cdp.send("Page.startScreencast", {
        format: "jpeg",
        quality: 91,
        maxWidth: 1600,
        maxHeight: 900,
        everyNthFrame: 2,
      });
      if (feria) {
        await page
          .locator("#nav")
          .filter({ hasText: "Cede el paso" })
          .waitFor();
        await wait(2100);
        await page.keyboard.press("c");
      }
      if (tunnel) {
        await wait(4800);
        await page.keyboard.press("c");
        await page
          .locator("#nav")
          .filter({ hasText: "Mantén las luces" })
          .waitFor();
        await wait(7900);
        await page.keyboard.press("c");
      }
      if (bay) {
        await page
          .locator("#nav")
          .filter({ hasText: "Retrocede sin acelerar" })
          .waitFor();
        await page.keyboard.press("c");
        await wait(4100);
        await page.keyboard.press("c");
      }
      if (startup) {
        await page.keyboard.press("c");
        await page
          .locator("#nav")
          .filter({ hasText: "Pulsa y suelta" })
          .waitFor();
        await wait(920);
        await page.keyboard.press("c");
      }
      if (gears) {
        await page.keyboard.press("c");
        await page
          .locator("#nav")
          .filter({ hasText: "Acelera en primera" })
          .waitFor();
        await page.keyboard.down("Digit2");
        await page
          .locator("#nav")
          .filter({ hasText: "Suelta el embrague en segunda" })
          .waitFor();
        await wait(340);
        await page.keyboard.up("Digit2");
        await page
          .locator("#nav")
          .filter({ hasText: "Avanza 3 m en primera" })
          .waitFor();
        await page.keyboard.press("c");
      }
      if (clutch) {
        await page.keyboard.press("c");
        await page.keyboard.down("Digit2");
        await page
          .locator("#nav")
          .filter({ hasText: "Suelta el embrague" })
          .waitFor();
        await wait(550);
        await page.keyboard.up("Digit2");
        await page
          .locator("#nav")
          .filter({ hasText: "Sin acelerar ·" })
          .waitFor();
        await wait(1200);
        await page.keyboard.press("c");
      }
      if (wind) {
        await wait(2650);
        await page.keyboard.press("c");
        await wait(10400);
        await page.keyboard.press("c");
      }
      if (signals) {
        await wait(3850);
        await page.keyboard.press("c");
        await page
          .locator("#nav")
          .filter({ hasText: "Mantén el freno" })
          .waitFor();
        await wait(1250);
        await page.keyboard.press("c");
      }
      if (change) {
        await wait(3400);
        await page.keyboard.press("c");
        await page
          .locator("#nav")
          .filter({ hasText: "Espera a que haya espacio" })
          .waitFor();
        await wait(1350);
        await page.keyboard.press("c");
      }
      if (rain) {
        await page
          .locator("#nav")
          .filter({ hasText: "Mantén el freno" })
          .waitFor();
        await wait(1300);
        await page.keyboard.press("c");
      }
      if (reverse) {
        await wait(2350);
        await page.keyboard.press("c");
      }
      if (transit) {
        await page
          .locator("#nav")
          .filter({ hasText: "Frena con suavidad" })
          .waitFor();
        await wait(750);
        await page.keyboard.press("c");
      }
      if (ring) {
        await page
          .locator("#nav")
          .filter({ hasText: "Mantén el exterior" })
          .waitFor();
        await wait(1200);
        await page.keyboard.press("c");
      }
      if (braking) {
        await page
          .locator("#nav")
          .filter({ hasText: "Mantén el freno" })
          .waitFor();
        await page.keyboard.press("c");
      }
      if (crossing) {
        await page
          .locator("#nav")
          .filter({ hasText: "Mantén el freno" })
          .waitFor();
        await wait(2200);
        await page.keyboard.press("c");
      }
      await page
        .locator("#nav")
        .filter({ hasText: goal })
        .waitFor({ timeout: 35000 });
      await wait(1750);
      recording = false;
      await cdp.send("Page.stopScreencast");
      assert.ok(frames.length - initial > 40);
      console.log(
        action,
        goal,
        frames.length - initial,
        frames.at(-1).time - frames[initial].time,
      );
      shot++;
      await page.waitForSelector("dialog[open]");
      if (lesson === 15 && !reverse) {
        await page.keyboard.press("Escape");
        await click("academy");
      }
    }
  } else
    for (shot = 0; shot < (water ? 1 : 3); shot++) {
      if (shot > 0) {
        await page.click("#place");
        await click("venue:" + (shot - 1));
      }
      await click("weather");
      if (water) {
        await click("water");
        await click("waterSet:3");
        await click("traffic");
        await click("trafficSet:0");
      } else await click("weatherSet:" + (shot === 0 ? 2 : 0));
      await page.click("#go");
      await page.waitForSelector("#streetNow:not(:empty)");
      if (shot > 0) {
        await page.keyboard.press("c");
        await page.keyboard.press("c");
        await page.mouse.move(770, 485);
        await page.mouse.down();
        await page.mouse.move(812, 456, { steps: 10 });
      }
      if (water) {
        await page.locator("#entry").waitFor({ state: "detached" });
        await page.keyboard.press("l");
        await wait(2700);
      } else await wait(850);
      const street = await page.locator("#streetNow").innerText();
      assert.match(
        street,
        shot === 0 ? /Hoya del Enamorado/ : /Matías Vega Guerra/,
      );
      const initial = frames.length;
      recording = true;
      await cdp.send("Page.startScreencast", {
        format: "jpeg",
        quality: 91,
        maxWidth: 1600,
        maxHeight: 900,
        everyNthFrame: 2,
      });
      await page.keyboard.down("w");
      if (water)
        await page.waitForFunction(
          () => Number(document.querySelector("#speed").innerText) >= 36,
        );
      else await wait(shot === 0 ? 2850 : 2140);
      await page.keyboard.up("w");
      const speed = Number(await page.locator("#speed").innerText());
      assert.ok(speed > 8);
      if (shot === 0) {
        await page.keyboard.press("c");
        if (water) await wait(1430);
        await page.keyboard.press("v");
        await wait(water ? 4010 : 2440);
      } else {
        for (let j = 1; j <= 38; j++) {
          const s = (1 - Math.cos((Math.PI * j) / 38)) * 0.5;
          await page.mouse.move(
            812 + (shot === 2 ? 140 : 115) * s,
            456 - 31 * s,
          );
          await wait(32);
        }
      }
      await page.keyboard.down("s");
      await page.waitForFunction(
        () => Number(document.querySelector("#speed").innerText) === 0,
      );
      await page.keyboard.up("s");
      if (water) {
        await page.keyboard.press("v");
        await wait(2250);
      } else await wait(330);
      recording = false;
      await cdp.send("Page.stopScreencast");
      if (shot > 0) await page.mouse.up();
      assert.ok(frames.length - initial > 40);
      console.log(
        shot,
        street,
        speed,
        frames.length - initial,
        "fotogramas",
        frames.at(-1).time - frames[initial].time,
      );
      await page.keyboard.press("Escape");
      await page.click("#finish");
      await page.waitForSelector("dialog[open]");
      await click("close");
    }
  assert.deepEqual(issues, []);
} finally {
  await app.close();
}
const list = frames.map(({ file, time, shot }, i) => {
  const next = frames[i + 1];
  return (
    "file '" +
    file +
    "'\nduration " +
    (next?.shot === shot ? Math.max(0.001, next.time - time) : 0.04)
  );
});
const concat = join(temp, "frames.txt");
writeFileSync(concat, list.join("\n"));
const target = resolve(
  process.argv.slice(3).find((a) => !a.startsWith("--")) ||
    (tunnel && "release/GC-23-Escaleritas.mp4") ||
    (bay && "release/Marcha-atras-Siete-Palmas.mp4") ||
    (controls && "release/Mandos-Hoya.mp4") ||
    (prep && "release/Preparacion-Siete-Palmas.mp4") ||
    (startup && "release/Arranque-Hoya.mp4") ||
    (gears && "release/Marchas-Hoya.mp4") ||
    (clutch && "release/Embrague-Hoya.mp4") ||
    (wind && "release/Viento-Hoya.mp4") ||
    (feria && "release/La-Feria.mp4") ||
    (night && "release/Noche-Hoya.mp4") ||
    (signals && "release/Semaforo-Hoya.mp4") ||
    (change && "release/Fondos-del-Segura.mp4") ||
    (water && "release/Agua-Hoya.mp4") ||
    (rain && "release/Lluvia-Arena.mp4") ||
    (reverse && "release/Cabina-Hoya.mp4") ||
    (transit && "release/Guagua-35.mp4") ||
    (braking && "release/Manuel-de-Falla.mp4") ||
    (ring && "release/Glorieta-Siete-Palmas.mp4") ||
    (crossing && "release/Paso-Juan-Pablo-II.mp4") ||
    (academy ? "release/Academia-Hoya.mp4" : "release/Siete-Palmas.mp4"),
);
execFileSync("ffmpeg", [
  "-nostdin",
  "-n",
  "-loglevel",
  "error",
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  concat,
  "-vf",
  "fps=30",
  "-pix_fmt",
  "yuv420p",
  "-c:v",
  "libx264",
  "-crf",
  "20",
  "-movflags",
  "+faststart",
  target,
]);
console.log(target);
