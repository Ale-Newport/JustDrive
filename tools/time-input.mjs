import assert from "node:assert/strict";

export async function setTime(page, hour, rate) {
  await page.locator('[data-go="time"]:visible').first().click();
  const field = (k) => page.locator('[data-key="' + k + '"]');
  await field("hour").fill(hour);
  await field("minute").fill("38");
  if (rate) await field("solarRate").selectOption(rate);
  await page
    .locator("dialog[open]")
    .getByRole("button", { name: "Cerrar", exact: true })
    .click();
  await page.waitForSelector("dialog[open]", { state: "detached" });
  const time = await page.innerText("#hour");
  assert.ok(time.includes(hour + ":38"), time);
  console.log("Hora de salida", time);
}
