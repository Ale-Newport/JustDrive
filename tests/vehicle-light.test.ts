import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { vehicleLight, vehicleResponse } from "../apps/web/vehicle-light.ts";
import { StreetReflections } from "../apps/web/reflections.ts";

test("Iluminación de carrocerías · se limita la respuesta directa una sola vez por material, sin tocar las ópticas", () => {
  const group = new T.Group();
  const a = new T.MeshStandardMaterial({
    emissive: 0xff3300,
    emissiveIntensity: 3.4,
  });
  a.name = "paint";
  const led = new T.MeshBasicMaterial();
  const prev = led.onBeforeCompile;
  group.add(
    new T.Mesh(new T.BoxGeometry(), a),
    new T.Mesh(new T.BoxGeometry(), led),
  );
  const reflection = new StreetReflections(1, true);
  for (const shell of [group, group.clone()]) {
    reflection.apply(shell, false);
    vehicleLight(shell);
    const patch = a.onBeforeCompile;
    vehicleLight(shell);
    assert.equal(a.onBeforeCompile, patch);
    assert.equal(led.onBeforeCompile, prev);
    assert.equal(a.emissiveIntensity, 3.4);
    const shader = {
      ...T.ShaderLib.standard,
      uniforms: {},
    } as T.WebGLProgramParametersWithUniforms;
    a.onBeforeCompile(shader, {} as T.WebGLRenderer);
    const s = shader.fragmentShader;
    assert.equal(s.split(vehicleResponse).length, 2);
    assert.ok(
      s.includes("streetEnvironment") &&
        s.indexOf(vehicleResponse) < s.indexOf("vec3 totalDiffuse") &&
        s.includes("totalEmissiveRadiance"),
    );
    assert.match(a.customProgramCacheKey(), /local-paint.*vehicle-light/);
  }
  reflection.dispose();
});
