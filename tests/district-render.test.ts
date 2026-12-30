import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { DistrictPhoto } from "../apps/web/ground-photo.ts";
import { FrameRoot } from "../apps/web/frame-root.ts";

test("Ortofoto · una imagen para mapa y terreno, sin invertir el norte ni cerrar dos veces", async () => {
  const jpg = { width: 4096 } as HTMLImageElement;
  let closed = 0,
    loads = 0,
    decodes = 0;
  const bitmap = {
    width: 4096,
    close() {
      closed++;
    },
  } as ImageBitmap;
  const photo = new DistrictPhoto(
    async () => {
      loads++;
      return jpg;
    },
    async (im) => {
      assert.equal(im, jpg);
      decodes++;
      return bitmap;
    },
  );
  await Promise.all([photo.ready, photo.ready]);
  assert.equal(photo.image, bitmap);
  assert.equal(photo.flipY, false);
  assert.equal(photo.version, 1);
  assert.equal(photo.colorSpace, T.SRGBColorSpace);
  assert.equal(photo.anisotropy, 4);
  photo.dispose();
  photo.dispose();
  assert.deepEqual([closed, loads, decodes, photo.image], [1, 1, 1, null]);
});

test("Ortofoto · una descarga lenta, ausente o sin soporte de bitmap no bloquea la isla", async () => {
  const jpg = { width: 4096 } as HTMLImageElement;
  const fallback = new DistrictPhoto(
    async () => jpg,
    async () => {
      throw Error("bitmap");
    },
  );
  const missing = new DistrictPhoto(async () => {
    throw Error("missing");
  });
  let finish!: (b: ImageBitmap) => void;
  let closed = 0;
  const late = new DistrictPhoto(
    async () => jpg,
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
    1,
  );
  await Promise.all([fallback.ready, missing.ready, late.ready]);
  assert.equal(missing.image, null);
  assert.equal(late.image, null);
  assert.equal(fallback.image, jpg);
  for (const p of [fallback, missing, late]) p.dispose();
  finish({
    close() {
      closed++;
    },
  } as ImageBitmap);
  await Promise.resolve();
  assert.equal(late.image, null);
  assert.equal(late.version, 0);
  assert.equal(closed, 1);
});

test("Sol · sombras con el origen móvil de espejos, agua y cámara en una pendiente", () => {
  const root = new FrameRoot(),
    light = new T.DirectionalLight();
  const shadow = light.shadow;
  const post = new T.Vector3(45820.73, 173.47, 11313.061);
  const project = () =>
    post.clone().add(root.position).applyMatrix4(shadow.matrix);
  let before: T.Vector3 | undefined;
  for (let i = 0; i < 240; i++) {
    root.position.set(
      -45820 - 0.11 * i,
      -173 - 0.016 * i,
      -11312 + Math.sin(0.05 * i),
    );
    root.reuseSun(shadow.matrix);
    if (before) assert.ok(before.distanceTo(project()) < 1e-10);
    root.reuseSun(shadow.matrix);
    if (before) assert.ok(before.distanceTo(project()) < 1e-10);
    // Main pass rewrites the shadow transform for this frame.
    light.position.set(6 + Math.sin(i * 0.07), 17, -3);
    light.updateMatrixWorld();
    light.target.updateMatrixWorld();
    shadow.updateMatrices(light);
    before = project();
  }
});
