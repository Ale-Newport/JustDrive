// Draw the icon of the desktop application from its vector picture.
// Usage: node tools/icon.mjs (on a Mac, which has iconutil)
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const svg = readFileSync("apps/desktop/icon.svg", "utf8"),
  set = ".cache/JustDrive.iconset";
mkdirSync(set, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();
const draw = async (size, crop) => {
  // Windows icons use the whole square, without the margin of macOS.
  const box = crop ? "100 100 824 824" : "0 0 1024 1024";
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>` +
      svg.replace('viewBox="0 0 1024 1024"', `viewBox="${box}"`),
  );
  return page.screenshot({ omitBackground: true, type: "png" });
};
for (const size of [16, 32, 128, 256, 512])
  for (const scale of [1, 2])
    writeFileSync(
      `${set}/icon_${size}x${size}${scale > 1 ? "@2x" : ""}.png`,
      await draw(size * scale),
    );
execFileSync("iconutil", ["-c", "icns", "-o", "apps/desktop/icon.icns", set]);
const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256],
  pictures = [];
for (const size of sizes) pictures.push(await draw(size, true));
await browser.close();
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((size, k) => {
  const row = 6 + 16 * k;
  head[row] = head[row + 1] = size & 255;
  head.writeUInt16LE(1, row + 4);
  head.writeUInt16LE(32, row + 6);
  head.writeUInt32LE(pictures[k].length, row + 8);
  head.writeUInt32LE(at, row + 12);
  at += pictures[k].length;
});
writeFileSync("apps/desktop/icon.ico", Buffer.concat([head, ...pictures]));
