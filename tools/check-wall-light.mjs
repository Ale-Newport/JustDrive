// Sample the lit plaster and plinth on both sides from the same
// stationary camera. A very large depth offset is a diagnostic reference
// for these clear patches only. Restore the original maps before capture.
export function checkWallLight(view) {
  const lamps = view.headlights.lamps;
  const saved = lamps.map((l) => [l.shadow.bias, l.shadow.normalBias]);
  const canvas = view.renderer.domElement;
  const ctx = new OffscreenCanvas(1360, 808).getContext("2d", {
    willReadFrequently: true,
  });
  const read = () => {
    view.renderer.render(view.scene, view.cam);
    ctx.drawImage(canvas, 0, 0, 1360, 808);
    return ctx.getImageData(0, 0, 1360, 808).data;
  };
  let reference;
  try {
    for (const lamp of lamps) {
      lamp.shadow.bias = -0.01;
      lamp.shadow.normalBias = 0;
    }
    reference = read();
  } finally {
    for (const [i, lamp] of lamps.entries()) {
      [lamp.shadow.bias, lamp.shadow.normalBias] = saved[i];
    }
  }
  const image = read();
  const rows = [
    [50, 539, 200, 547],
    [1115, 501, 1250, 520],
    [970, 471, 1075, 488],
    [316, 483, 385, 490],
  ];
  return rows.map(([x, y, u, z]) => {
    let count = 0,
      sum = 0,
      error = 0,
      clipped = 0,
      noise = 0;
    for (let j = y; j < z; j++)
      for (let i = x; i < u; i++) {
        const k = 4 * (j * 1360 + i);
        sum += image[k];
        noise += Math.abs(image[k] - image[k + 4]);
        error += Math.abs(reference[k] - image[k]);
        if (image[k] >= 250) clipped++;
        count++;
      }
    const mean = (x) => +(x / count).toFixed(3);
    return {
      count,
      red: mean(sum),
      variation: mean(noise),
      error: mean(error),
      clipped,
    };
  });
}
