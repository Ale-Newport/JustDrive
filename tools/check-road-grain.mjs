import { Vector4 } from "three";
// The close strip is all asphalt at the fixed Violeta camera. Evaluate
// an offset by half a pixel against the two neighbouring pixel centres.
// Restore the projection matrix even if the driver reports an error.
export function checkRoadGrain(
  view,
  regions = [
    [0.79, 0.98, 0.37, 0.63],
    [0.68, 0.74, 0.37, 0.63],
  ],
) {
  const { cam, renderer, scene } = view,
    canvas = renderer.domElement;
  const w = canvas.width,
    h = canvas.height;
  const ctx = new OffscreenCanvas(w, h).getContext("2d", {
    willReadFrequently: true,
  });
  const read = () => {
    renderer.render(scene, cam);
    ctx.drawImage(canvas, 0, 0);
    return ctx.getImageData(0, 0, w, h).data;
  };
  if (cam.view?.enabled) throw Error("La cámara ya tiene un desplazamiento");
  const normal = read();
  let shifted;
  try {
    cam.setViewOffset(w, h, 0.5, 0, w, h);
    shifted = read();
  } finally {
    cam.clearViewOffset();
    read();
  }
  return regions.map(([start, end, left, right]) => {
    let n = 0,
      error = 0,
      large = 0,
      diff = 0,
      flat = 0,
      sum = 0,
      sq = 0;
    for (let y = Math.ceil(h * start); y < h * end; y++)
      for (let x = Math.ceil(w * left); x < w * right; x++) {
        const i = 4 * (y * w + x) + 1,
          a = normal[i],
          b = normal[i + 4],
          d = Math.abs(a - b);
        const residual = Math.abs(shifted[i] - 0.5 * (a + b));
        if (residual >= 5) large++;
        if (d === 0) flat++;
        diff += d;
        error += residual;
        sum += a;
        sq += a * a;
        n++;
      }
    const mean = (v) => +(v / n).toFixed(4);
    return {
      w,
      h,
      n,
      green: mean(sum),
      deviation: +Math.sqrt(sq / n - (sum / n) ** 2).toFixed(3),
      variation: mean(diff),
      flat,
      halfPixel: mean(error),
      large,
    };
  });
}

// Compare a single pixel-centre read with four subpixel reads of the
// very same footprint. Keep LOD, lighting and output transfer fixed. This
// isolates sampling instability from the texture moving with the road.
export function checkRoadMotion(view, name) {
  const { cam, renderer, scene } = view;
  const canvas = renderer.domElement;
  const w = canvas.width,
    h = canvas.height;
  if (cam.view?.enabled || renderer.getScissorTest())
    throw Error("Proyección incompatible");
  const ctx = new OffscreenCanvas(w, h).getContext("2d", {
    willReadFrequently: true,
  });
  const origin = cam.position.clone(),
    direction = cam.getWorldDirection(origin.clone());
  const prev = renderer.getScissor(new Vector4());
  const left = name === "houses" ? 0.395 : 0.46;
  const x0 = Math.floor(w * left),
    width = Math.floor(w * 0.066),
    y0 = Math.floor(0.69 * h),
    height = Math.floor(h * 0.27);
  const read = (x, y) => {
    cam.setViewOffset(w, h, x, y, w, h);
    renderer.render(scene, cam);
    ctx.drawImage(canvas, 0, 0);
    return ctx.getImageData(x0, y0, width, height).data;
  };
  const measure = (kmh) => {
    const rows = [0, 1].map(() => ({
      n: 0,
      abs: 0,
      large: 0,
      contrast: 0,
      temporal: 0,
      pairs: 0,
    }));
    const prior = new Float32Array(width * height);
    for (let i = 0; i < 6; i++) {
      cam.position
        .copy(origin)
        .addScaledVector(direction, (i * kmh) / (3.6 * 60));
      const centre = read(0, 0);
      const samples = [
        read(-0.25, -0.25),
        read(-0.25, 0.25),
        read(0.25, -0.25),
        read(0.25, 0.25),
      ];
      for (let y = 0; y < height; y++) {
        const f = y / height;
        if (f > 0.24 && f < 0.62) continue;
        const row = rows[+(f < 0.5)];
        for (let x = 0; x < width - 1; x++) {
          const index = y * width + x,
            k = 4 * index + 1;
          const ref =
            (samples[0][k] + samples[1][k] + samples[2][k] + samples[3][k]) *
            0.25;
          const res = centre[k] - ref;
          row.abs += Math.abs(res);
          row.large += +(Math.abs(res) >= 5);
          row.contrast += Math.abs(centre[k + 4] - centre[k]);
          row.n++;
          if (i) {
            row.temporal += Math.abs(res - prior[index]);
            row.pairs++;
          }
          prior[index] = res;
        }
      }
    }
    return {
      kmh,
      rows: rows.map(({ n, large, abs, contrast, pairs, temporal }) => ({
        n,
        large,
        mae: +(abs / n).toFixed(4),
        variation: +(contrast / n).toFixed(4),
        pairs,
        temporal: +(temporal / pairs).toFixed(4),
      })),
    };
  };
  try {
    const ratio = renderer.getPixelRatio();
    renderer.setScissor(
      (x0 - 4) / ratio,
      (h - y0 - height - 4) / ratio,
      (width + 8) / ratio,
      (height + 8) / ratio,
    );
    renderer.setScissorTest(true);
    return [measure(15), measure(40)];
  } finally {
    renderer.setScissorTest(false);
    renderer.setScissor(prev);
    cam.position.copy(origin);
    cam.clearViewOffset();
    renderer.render(scene, cam);
  }
}
