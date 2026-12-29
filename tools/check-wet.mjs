import { load } from "../core/network.ts";
import { View } from "../apps/web/view.ts";
import { settings } from "../apps/web/state.ts";
import { Batch } from "../apps/web/world.ts";

// The test page owns this scene. Flag visible pavement after fog and
// output conversion, with the same depth and occluders as the colour pass.
function markRoad() {
  const mesh = Batch.prototype.mesh,
    mask = { value: false };
  Batch.prototype.mesh = function (...args) {
    const object = mesh.apply(this, args);
    if (!args[1]) return object;
    const m = object.material,
      compile = m.onBeforeCompile;
    m.onBeforeCompile = function (shader, gl) {
      compile.call(this, shader, gl);
      shader.uniforms.testMask = mask;
      const src = shader.fragmentShader;
      const end = src.lastIndexOf("}");
      shader.fragmentShader =
        "uniform bool testMask;\n" +
        src.slice(0, end) +
        `
        if(testMask && length(vViewPosition)<24. &&
          (gcPaving.x>19.5 || gcPaving.x<.5) &&
          distance(vColor.rgb,vec3(.034,.044,.051))<.009){
          gl_FragColor=vec4(1.,gcPaving.x>19.5?1.:0.,53./255.,1.);
        }
      ` +
        src.slice(end);
    };
    return object;
  };
  return mask;
}
export async function checkWet({ quality, night, frames }) {
  const mask = markRoad();
  const net = await load();
  await net.loadSurface();
  const view = new View(
    net,
    {
      ...settings,
      quality,
      car: 0,
      weather: 2,
      water: 3,
      solarDate: "2026-07-12",
      hour: night ? 22 : 14,
      minute: 12,
      mirrorHud: 0,
    },
    frames[0].car,
  );
  const { world, cam, scene, renderer } = view;
  view.mode = 1;
  view.wiping = true;
  const wet = world.reflection;
  await world.update(frames[0].car);
  const canvas = renderer.domElement,
    w = canvas.width,
    h = canvas.height;
  const x0 = Math.floor(w * 0.32),
    y0 = Math.floor(h * 0.38),
    width = Math.floor(w * 0.34),
    height = Math.floor(h * 0.2);
  const ctx = new OffscreenCanvas(width, height).getContext("2d", {
    willReadFrequently: true,
  });
  if (
    cam.view?.enabled ||
    renderer.getPixelRatio() !== 1 ||
    renderer.getScissorTest()
  )
    throw Error("Proyección incompatible");
  const read = (x = 0, y = 0) => {
    cam.setViewOffset(w, h, x, y, w, h);
    renderer.render(scene, cam);
    ctx.drawImage(canvas, x0, y0, width, height, 0, 0, width, height);
    return ctx.getImageData(0, 0, width, height).data;
  };
  const last = new Float32Array(width * height).fill(NaN);
  const sums = Array.from({ length: 2 }, () => ({
    n: 0,
    large: 0,
    error: 0,
    contrast: 0,
    change: 0,
    pairs: 0,
    signal: 0,
    lit: 0,
  }));
  let jpeg;
  for (const [i, { car, edge, t, pedals }] of frames.entries()) {
    view.edge = edge;
    view.pedals = pedals;
    view.braking = pedals.brake > 0;
    view.render(car, [], t, true, { x: 0, z: 0 });
    if (i === 6) jpeg = canvas.toDataURL("image/jpeg", 0.94);
    if (i >= 6) {
      const matrix = wet.matrix.clone();
      // Keep the seat, blades, head movement, suspension and lights. Exclude
      // airborne drops and the windscreen film from the asphalt readings.
      view.glass.visible = view.rain.visible = view.spray.mesh.visible = false;
      renderer.setScissor(x0 - 4, h - y0 - height - 4, width + 8, height + 8);
      renderer.setScissorTest(true);
      const update = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      mask.value = true;
      const label = read();
      mask.value = false;
      wet.matrix.elements.fill(0);
      const off = read();
      wet.matrix.copy(matrix);
      const centre = read();
      const samples = [
        read(-0.25, -0.25),
        read(-0.25, 0.25),
        read(0.25, -0.25),
        read(0.25, 0.25),
      ];
      renderer.setScissorTest(false);
      renderer.shadowMap.autoUpdate = update;
      cam.clearViewOffset();
      view.glass.visible = view.rain.visible = view.spray.mesh.visible = true;
      const type = (k) =>
        label[k] === 255 &&
        label[k + 2] === 53 &&
        (label[k + 1] === 0 || label[k + 1] === 255)
          ? label[k + 1] / 255
          : -1;
      for (let y = 1; y < height - 1; y++)
        for (let x = 1; x < width - 1; x++) {
          const j = y * width + x,
            k = 4 * j,
            id = type(k);
          if (
            id === -1 ||
            type(k + 4) !== id ||
            type(k - 4) !== id ||
            type(k - 4 * width) !== id ||
            type(k + 4 * width) !== id
          ) {
            last[j] = NaN;
            continue;
          }
          const g = k + 1,
            s = sums[id];
          const ref =
            (samples[0][g] + samples[1][g] + samples[2][g] + samples[3][g]) *
            0.25;
          const residual = centre[g] - ref;
          s.n++;
          s.large += +(Math.abs(residual) >= 5);
          s.error += Math.abs(residual);
          s.contrast += Math.abs(centre[g] - centre[g + 4]);
          s.signal += Math.abs(centre[g] - off[g]);
          s.lit += +(Math.abs(centre[g] - off[g]) >= 2);
          if (Number.isFinite(last[j])) {
            s.pairs++;
            s.change += Math.abs(last[j] - residual);
          }
          last[j] = residual;
        }
    }
    await new Promise((r) => requestAnimationFrame(r));
  }
  return {
    jpeg,
    w,
    h,
    rows: sums.map(
      ({ n, large, error, contrast, change, pairs, signal, lit }) => {
        if (!n) return null;
        const avg = (v) => +(v / n).toFixed(4);
        return {
          n,
          pairs,
          large,
          mae: avg(error),
          contrast: avg(contrast),
          temporal: +(change / pairs).toFixed(4),
          reflection: avg(signal),
          lit: avg(lit),
        };
      },
    ),
  };
}
