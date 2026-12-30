// Start the Vite server before running this check.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  const url = "http://127.0.0.1:5173/";
  await page.route(url, (r) =>
    r.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  await page.goto(url);
  const result = await page.evaluate(async () => {
    const { DistrictPhoto } = await import("/apps/web/ground-photo.ts");
    const input = new Image();
    input.src = "./palmas/palmas.jpg";
    await input.decode();
    const map = document.createElement("canvas");
    map.width = input.width;
    map.height = input.height;
    const ctx = map.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(input, 0, 0);
    const gl = document.createElement("canvas").getContext("webgl2");
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    const samples = [];
    for (const direct of [false, true]) {
      const photo = new DistrictPhoto(
        async () => input,
        direct
          ? async () => {
              throw Error("fallback");
            }
          : undefined,
      );
      await photo.ready;
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, photo.flipY);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.SRGB8_ALPHA8,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        photo.image,
      );
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        texture,
        0,
      );
      let count = 0,
        max = 0,
        distinct = 0;
      for (const x of [25, 550, 1118, 1602, 2346, 3924])
        for (const y of [81, 624, 1200, 1565, 2276, 3141, 4017]) {
          const rgba = new Uint8Array(4);
          gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
          const ref = ctx.getImageData(x, y, 1, 1).data;
          const flip = ctx.getImageData(x, input.height - 1 - y, 1, 1).data;
          for (let i = 0; i < 4; i++)
            max = Math.max(max, Math.abs(ref[i] - rgba[i]));
          if (ref.some((c, i) => Math.abs(flip[i] - c) > 10)) distinct++;
          count++;
        }
      samples.push({
        source: photo.image.constructor.name,
        count,
        max,
        distinct,
        error: gl.getError(),
      });
      photo.dispose();
    }
    return samples;
  });
  console.log(JSON.stringify(result));
  assert.deepEqual(
    result.map((r) => r.source),
    ["ImageBitmap", "HTMLImageElement"],
  );
  for (const s of result) assert.ok(!s.error && s.max <= 2 && s.distinct >= 16);
} finally {
  await browser.close();
}
