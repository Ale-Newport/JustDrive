import assert from "node:assert/strict";

export const meetingName = process.argv.includes("--meeting-north")
  ? "Alférez Provisional · Encuentro hacia el norte"
  : process.argv.includes("--meeting-south")
    ? "Alférez Provisional · Encuentro hacia el sur"
    : undefined;

// Use the actual clock and odometer. In software WebGL several frames
// of simulation can take much longer than their wall-clock duration.
export async function passMeeting(page) {
  await page.keyboard.down("s");
  await page.waitForFunction(() =>
    /00:(?:0[89]|[1-5]\d)/.test(document.querySelector("#modeNow").textContent),
  );
  await page.keyboard.up("s");
  let gas = false;
  for (let i = 0; i < 700; i++) {
    const [speed, trip] = await page.evaluate(() => [
      Number(document.querySelector("#speed").textContent),
      document.querySelector("#modeNow").textContent,
    ]);
    if (/0[.,]0[5-9] km/.test(trip)) break;
    if (i === 699) throw Error("No completó el cruce en " + trip);
    if (!gas && speed < 13) {
      await page.keyboard.down("w");
      gas = true;
    } else if (gas && speed >= 17) {
      await page.keyboard.up("w");
      gas = false;
    }
    await page.waitForTimeout(100);
  }
  await page.keyboard.up("w");
  await page.keyboard.down("s");
  await page.waitForFunction(
    () => Number(document.querySelector("#speed").textContent) === 0,
  );
}
export function checkMeeting(report) {
  assert.match(report, /Calle Alférez Provisional/);
  assert.match(report, /· (?:4[5-9]|5[0-9]) m · Máx\./);
  assert.doesNotMatch(report, /Contacto con |Colisión con /);
  assert.match(report, /0 leves · 0 deficientes · 0 eliminatorias/);
}
