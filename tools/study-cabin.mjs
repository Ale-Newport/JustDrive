// Runs in a disposable --study build. Reading back the HDR targets stalls
// the GPU, so these checks must stay out of any timed route.
import assert from "node:assert/strict";

export async function studyCabin(page, night) {
  await page.keyboard.down("w");
  try {
    const cabin = await page.evaluate(async () => {
      const { renderer, cabin, cam } = window.studyView;
      const draw = renderer.renderBufferDirect;
      const rows = [];
      let frame;
      renderer.renderBufferDirect = function (camera, scene, g, m, o, group) {
        if (camera === cam) {
          let ancestor = o;
          while (ancestor && ancestor !== cabin) ancestor = ancestor.parent;
          if (ancestor) {
            frame.calls++;
            if (o.isMesh) {
              const count = g.index?.count ?? g.attributes.position.count;
              const start = Math.max(g.drawRange.start, group?.start ?? 0);
              const end = Math.min(
                count,
                g.drawRange.start + g.drawRange.count,
                group ? group.start + group.count : Infinity,
              );
              frame.triangles +=
                (Math.max(0, end - start) * (o.isInstancedMesh ? o.count : 1)) /
                3;
            }
          }
        }
        return draw.call(this, camera, scene, g, m, o, group);
      };
      try {
        for (let i = 0; i < 75; i++) {
          frame = { calls: 0, triangles: 0 };
          await new Promise(requestAnimationFrame);
          if (frame.calls) rows.push(frame);
        }
      } finally {
        renderer.renderBufferDirect = draw;
      }
      const range = (k) => {
        const values = rows.map((row) => row[k]);
        return {
          min: Math.min(...values),
          max: Math.max(...values),
          mean: values.reduce((a, b) => a + b, 0) / rows.length,
        };
      };
      return {
        frames: rows.length,
        calls: range("calls"),
        triangles: range("triangles"),
      };
    });
    console.log(JSON.stringify({ cabin }));
    assert.ok(cabin.frames > 60 && cabin.triangles.min > 0);
  } finally {
    await page.keyboard.up("w");
  }
  if (!night) return;
  const glow = await page.evaluate(async () => {
    const view = window.studyView;
    const { renderer: r, lighting: l } = view;
    if (!l?.bloom) throw Error("Faltan los halos en la escena nocturna");
    const { a, b, extract, blur } = l.halo;
    const paired = blur.fragmentShader;
    const reference = `
  uniform sampler2D source;
  uniform vec2 axis;
  varying vec2 uv0;
  void main(){
    vec3 rgb=texture2D(source,uv0).rgb*.158;
    for(int i=1;i<=6;i++){
      vec2 off=float(i)*axis;
      float w=.158*exp(-.077*float(i*i));
      rgb+=w*(texture2D(source,uv0+off).rgb+texture2D(source,uv0-off).rgb);
    }
    gl_FragColor=vec4(rgb,1.);
  }`;
    // Freeze HDR before extraction. No second draw of the city, rain
    // or mirrors between samples. Compare before the final tone mapping.
    const draw = (mat, out) => {
      r.setRenderTarget(out);
      l.quad.material = mat;
      r.render(l.quad, l.camera);
    };
    function sample(shader) {
      blur.fragmentShader = shader;
      blur.needsUpdate = true;
      draw(extract, a);
      blur.uniforms.source.value = a.texture;
      blur.uniforms.axis.value.set(1 / a.width, 0);
      draw(blur, b);
      blur.uniforms.source.value = b.texture;
      blur.uniforms.axis.value.set(0, 1 / b.height);
      draw(blur, a);
      const raw = new Uint16Array(a.width * a.height * 4);
      r.readRenderTargetPixels(a, 0, 0, a.width, a.height, raw);
      return new Float16Array(raw.buffer);
    }
    const results = [];
    for (const yaw of [0, 0.45, -0.58]) {
      await new Promise(requestAnimationFrame);
      const orientation = view.cam.quaternion.clone();
      try {
        view.cam.rotateY(yaw);
        view.cam.updateMatrixWorld();
        l.render(r, view.scene, view.cam);
        const first = sample(reference),
          second = sample(paired),
          control = sample(reference);
        let max = 0,
          energy = 0,
          sum = 0;
        for (let i = 0; i < first.length; i++) {
          if (i % 4 === 3) continue;
          if (first[i] !== control[i])
            throw Error("Cambió la referencia de luz");
          energy += first[i];
          const delta = Math.abs(first[i] - second[i]);
          sum += delta * delta;
          max = Math.max(max, delta);
        }
        results.push({
          yaw,
          width: a.width,
          height: a.height,
          energy,
          max,
          rms: Math.sqrt(sum / (3 * a.width * a.height)),
        });
      } finally {
        view.cam.quaternion.copy(orientation);
        view.cam.updateMatrixWorld();
        blur.fragmentShader = paired;
        blur.needsUpdate = true;
        l.quad.material = l.finish;
        r.setRenderTarget(null);
      }
    }
    return results;
  });
  console.log(JSON.stringify({ glow }));
  assert.ok(
    glow.every((row) => row.energy > 0 && row.max < 0.01 && row.rms < 0.0002),
  );
}
