// The close strip is all asphalt at the fixed Violeta camera. Evaluate
// an offset by half a pixel against the two neighbouring pixel centres.
// Restore the projection matrix even if the driver reports an error.
export function checkRoadGrain(view) {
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
  return [
    [0.79, 0.98],
    [0.68, 0.74],
  ].map(([start, end]) => {
    let n = 0,
      error = 0,
      large = 0,
      diff = 0,
      flat = 0,
      sum = 0,
      sq = 0;
    for (let y = Math.ceil(h * start); y < h * end; y++)
      for (let x = Math.ceil(w * 0.37); x < w * 0.63; x++) {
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
