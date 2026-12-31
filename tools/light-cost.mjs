import { prepareLightBlocks } from "../apps/web/light-blocks.ts";
import { pairedDraws, pairedStats } from "./paired-gpu.mjs";

// The depth and colour targets share programs across views. For every
// shortcut check the exact cache that Three would have consulted. Also
// compare raw target pixels with all numeric shortcuts disabled.
function checkNumeric(renderer, draw, diff) {
  const fields = [];
  let calls = 0,
    passed = 0,
    skipped = 0;
  function collect(seq) {
    for (const field of seq) {
      if (field.seq) collect(field.seq);
      else if (field.originalUpload)
        fields.push({
          field,
          fast: field.setValue,
          original: field.originalUpload,
        });
    }
  }
  for (const p of renderer.info.programs) collect(p.getUniforms().seq);
  if (!fields.length) throw Error("Faltan campos de color y brillo");
  function reset() {
    for (const { field, fast, original } of fields) {
      field.setValue = fast;
      field.originalUpload = original;
      field.previousX = NaN;
    }
  }
  try {
    // Start with empty fast caches. A completely static shot can reuse
    // every value on a subsequent draw, so include both passes.
    reset();
    for (const { field, fast, original } of fields) {
      field.originalUpload = function (gl, value, textures) {
        passed++;
        original.call(this, gl, value, textures);
      };
      field.setValue = function (gl, value, textures) {
        calls++;
        const n = passed;
        fast.call(this, gl, value, textures);
        if (n === passed) {
          skipped++;
          const match =
            this.type === 0x1406
              ? this.cache[0] === value
              : this.cache[0] === value.r &&
                this.cache[1] === value.g &&
                this.cache[2] === value.b;
          if (!match) throw Error("Uniforme desactualizado " + this.id);
        }
      };
    }
    const cold = draw(true);
    const a = draw(true);
    for (const { field, original } of fields) field.setValue = original;
    const b = draw(true),
      c = draw(true);
    const changed = diff(a.pixels, b.pixels),
      unstable = diff(b.pixels, c.pixels) + diff(cold.pixels, a.pixels);
    if (
      !skipped ||
      !passed ||
      calls !== skipped + passed ||
      a.calls !== b.calls ||
      (changed && !unstable)
    )
      throw Error(
        "Comparación de campos " +
          JSON.stringify({ calls, skipped, passed, changed, unstable }),
      );
    return { calls, passed, skipped, changed, unstable };
  } finally {
    reset();
  }
}

// Count actual WebGL calls, and check all 16 components each time an
// array upload is elided. Keep the existing vector and colour paths on
// when comparing images, so the sole difference is the light matrices.
function checkMatrices(renderer, draw, diff, fields) {
  const gl = renderer.getContext();
  const prior = Object.getOwnPropertyDescriptor(gl, "uniformMatrix4fv");
  const upload = gl.uniformMatrix4fv;
  let calls = 0,
    verified = 0;
  const byName = {};
  const restore = () => {
    if (prior) Object.defineProperty(gl, "uniformMatrix4fv", prior);
    else delete gl.uniformMatrix4fv;
  };
  try {
    gl.uniformMatrix4fv = function (...args) {
      calls++;
      return upload.apply(this, args);
    };
    for (const { field, fast } of fields) {
      const row = (byName[field.id] ??= { visits: 0, sent: 0 });
      let last, source, snapshot;
      field.setValue = function (context, value, textures) {
        const frame = renderer.info.render.frame;
        const signature = JSON.stringify(value);
        const start = calls;
        fast.call(this, context, value, textures);
        row.visits++;
        if (start === calls) {
          if (last !== frame || source !== value || signature !== snapshot)
            throw Error("Transformación de luz atrasada " + field.id);
          verified++;
        } else {
          row.sent++;
          source = value;
          last = frame;
          snapshot = signature;
        }
      };
    }
    const a = draw(true);
    const sent = calls;
    for (const { field, old } of fields) field.setValue = old;
    calls = 0;
    const b = draw(true);
    const previous = calls;
    const c = draw(true);
    for (const { field, fast } of fields) field.setValue = fast;
    const d = draw(true);
    const changed = diff(a.pixels, b.pixels);
    const unstable = diff(b.pixels, c.pixels) + diff(a.pixels, d.pixels);
    if (
      a.calls !== b.calls ||
      (changed && !unstable) ||
      (!unstable && previous - sent !== verified)
    )
      throw Error(
        "Comparación de matrices " +
          JSON.stringify({ verified, sent, previous, changed, unstable }),
      );
    return { verified, sent, previous, byName, changed, unstable };
  } finally {
    restore();
    for (const { field, fast } of fields) field.setValue = fast;
  }
}

// Instrument the structured uniforms before installing the optimisation.
// The production camera prewarmer does not run in park-front.
const before = new WeakMap();
export async function lightCost(
  { renderer, lighting, scene, cam },
  mode = true,
) {
  const target = lighting?.image,
    gl = renderer.getContext();
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  if (!timer || target?.width !== 1920 || target.height !== 1080)
    throw Error("Falta HDR a 1080p o el temporizador");
  const original = [],
    hooks = [];
  let visits = 0;
  const matrices = [];
  for (const program of renderer.info.programs) {
    for (const block of program.getUniforms().seq) {
      if (block.type === 0x8b5c && block.size > 0) {
        if (!before.has(block)) before.set(block, block.setValue);
        matrices.push(block);
      }
      if (!block.seq?.length) continue;
      if (!before.has(block)) before.set(block, block.setValue);
      original.push(block);
    }
  }
  prepareLightBlocks(renderer);
  const fields = matrices
    .filter((field) => field.setValue !== before.get(field))
    .map((field) => ({ field, fast: field.setValue, old: before.get(field) }));
  for (const block of original) {
    if (block.setValue !== before.get(block)) {
      const leaf = block.seq[0],
        fn = leaf.setValue;
      hooks.push({
        block,
        old: before.get(block),
        current: block.setValue,
        leaf,
        fn,
      });
      leaf.setValue = function (...args) {
        visits++;
        return fn.apply(this, args);
      };
    }
  }
  const stopCounting = () => {
    for (const { leaf, fn } of hooks) leaf.setValue = fn;
  };
  if (!hooks.length) throw Error("Faltan bloques de iluminación");
  const last = renderer.getRenderTarget(),
    auto = renderer.shadowMap.autoUpdate;
  const choose = (active) => {
    for (const h of hooks) h.block.setValue = active ? h.current : h.old;
  };
  const draw = (active) => {
    choose(active);
    renderer.render(scene, cam);
  };
  const diff = (a, b) => {
    let pixels = 0;
    for (let i = 0; i < a.length; i += 4)
      if (
        a[i] !== b[i] ||
        a[i + 1] !== b[i + 1] ||
        a[i + 2] !== b[i + 2] ||
        a[i + 3] !== b[i + 3]
      )
        pixels++;
    return pixels;
  };
  const shot = (active) => {
    visits = 0;
    draw(active);
    const pixels = new Uint16Array(target.width * target.height * 4);
    renderer.readRenderTargetPixels(
      target,
      0,
      0,
      target.width,
      target.height,
      pixels,
    );
    return { visits, calls: renderer.info.render.calls, pixels };
  };
  const position = cam.position.clone(),
    orientation = cam.quaternion.clone();
  const lights = [];
  scene.traverseVisible((o) => {
    if (o.isSpotLight) lights.push([o, o.intensity]);
  });
  const reset = () => {
    cam.position.copy(position);
    cam.quaternion.copy(orientation);
    for (const [light, power] of lights) light.intensity = power;
  };
  try {
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    for (let i = 0; i < 4; i++) draw(i % 2 === 0);
    const scenes = [];
    for (let i = 0; i < 2; i++) {
      if (i) {
        // A stale vector would leave the lamps in the first camera frame.
        cam.translateX(0.35);
        cam.rotateY(0.095);
        for (const [light, power] of lights) light.intensity = power * 0.36;
      }
      const a = shot(true),
        b = shot(false),
        c = shot(false),
        d = shot(true);
      const changed = diff(a.pixels, b.pixels);
      const unstable = diff(a.pixels, d.pixels) + diff(b.pixels, c.pixels);
      const detail = {
        numeric: checkNumeric(renderer, shot, diff),
        matrices: checkMatrices(renderer, shot, diff, fields),
        changed,
        unstable,
        calls: [b.calls, a.calls],
        visits: [b.visits, a.visits],
      };
      if (
        a.calls !== b.calls ||
        a.visits >= b.visits ||
        !a.visits ||
        (changed > 0 && !unstable)
      )
        throw Error("Cambio de luz o de geometría " + JSON.stringify(detail));
      scenes.push(detail);
    }
    reset();
    stopCounting();
    // Compare every program-visible lamp field. Unrelated MSAA edges
    // can vary even between two identical HDR submissions.
    let verified = 0;
    for (const { block, current } of hooks) {
      let lastFrame, snapshot;
      block.setValue = function (gl, value, textures) {
        const frame = renderer.info.render.frame;
        const signature = JSON.stringify(
          block.seq.map((item) =>
            item.seq.map((field) => value[item.id][field.id]),
          ),
        );
        if (frame === lastFrame) {
          if (signature !== snapshot)
            throw Error("La luz cambia dentro de una pasada");
          verified++;
        }
        lastFrame = frame;
        snapshot = signature;
        return current.call(this, gl, value, textures);
      };
    }
    renderer.render(scene, cam);
    if (!verified)
      throw Error("No hubo cambios de programa con luces compartidas");
    choose(true);
    const cpu = [];
    const samples = await pairedDraws(gl, timer, (current) => {
      if (mode === "matrices") {
        for (const { field, fast, old } of fields)
          field.setValue = current ? fast : old;
      } else choose(current);
      const start = performance.now();
      renderer.render(scene, cam);
      cpu.push({ current, ns: (performance.now() - start) * 1e6 });
    });
    return {
      programBlocks: hooks.length,
      matrixFields: fields.length,
      paired: mode === "matrices" ? "matrices" : "lights",
      verified,
      scenes,
      cpu: pairedStats(cpu.slice(-192)),
      gpu: pairedStats(samples),
    };
  } finally {
    reset();
    renderer.setRenderTarget(last);
    renderer.shadowMap.autoUpdate = auto;
    // The scene remains alive between the selected shots.
    choose(true);
    for (const { field, fast } of fields) field.setValue = fast;
    stopCounting();
  }
}
