import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {
  clipProjectors,
  skipUnlitSpotlights,
  skipDarkSun,
} from "../apps/web/spotlight.ts";
import { skipDarkSpots } from "../tools/beam-source.ts";
import {
  prepareVehicleUniforms,
  trafficFinishes,
  vehicleLight,
  vehicleResponse,
} from "../apps/web/vehicle-light.ts";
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

test("Ensayo de faros · un foco apagado conserva la ranura sin leer el mapa ni la sombra", () => {
  const stock = skipUnlitSpotlights(
    skipDarkSun(T.ShaderChunk.lights_fragment_begin),
  );
  const result = skipDarkSpots(stock);
  const guard = "if (any(notEqual(spotLight.color, vec3(0.0)))) {";
  const start = result.indexOf(guard);
  assert.ok(start > result.indexOf("spotLight = spotLights[ i ]"));
  const body = result.slice(
    start,
    result.indexOf("#pragma unroll_loop_end", start),
  );
  const invoke = "if (directLight.visible) {RE_Direct(";
  for (const key of [
    "getSpotLightInfo(",
    "texture2D( spotLightMap",
    "getShadow( spotShadowMap",
    invoke,
  ])
    assert.ok(body.includes(key));
  assert.equal(
    result
      .replace(guard + "\n\t\t", "")
      .replace(
        /(if \(directLight.visible\) \{RE_Direct\( directLight,[^;\n]+\);\})\n\t\t\}/,
        "$1",
      ),
    stock,
  );
  assert.equal(skipDarkSpots(result), result);
  for (const bad of [
    T.ShaderChunk.lights_fragment_begin,
    stock.replace("getSpotLightInfo", "other"),
    stock.replace("texture2D( spotLightMap", "other"),
    stock.replace("getShadow( spotShadowMap", "other"),
    stock.replaceAll("#pragma unroll_loop_end", ""),
    stock + stock,
  ])
    assert.equal(skipDarkSpots(bad), bad);
});

test("Faros · sólo se omite la contribución nula, después de mapas y sombras", () => {
  const stock = T.ShaderChunk.lights_fragment_begin;
  const shader = skipUnlitSpotlights(stock);
  const marker = "if (directLight.visible) {RE_Direct(";
  const j = shader.indexOf(marker);
  assert.ok(
    j > shader.indexOf("getSpotLightInfo(") &&
      j <
        shader.indexOf(
          "#pragma unroll_loop_end",
          shader.indexOf("getSpotLightInfo("),
        ),
  );
  assert.ok(
    j > shader.indexOf("getShadow( spotShadowMap") &&
      j > shader.indexOf("texture2D( spotLightMap"),
  );
  assert.equal(
    shader.replace(/if \(directLight.visible\) \{(RE_Direct\([^;]+;)\}/g, "$1"),
    stock,
  );
  assert.equal(skipUnlitSpotlights(shader), shader);
  const unknown = stock.replace("getSpotLightInfo", "getNewInfo");
  assert.equal(skipUnlitSpotlights(unknown), unknown);
});

test("Tráfico · los acabados de carrocería conservan posición y normales sin enviar vértices a la GPU", () => {
  const shell = trafficFinishes();
  assert.equal(shell.visible, false);
  const sides = [];
  for (const part of shell.children) {
    assert.ok(part instanceof T.Mesh);
    sides.push(part.material.side);
    assert.ok(part.material instanceof T.MeshStandardMaterial);
    assert.ok(part.receiveShadow);
    assert.match(part.material.customProgramCacheKey(), /-vehicle-light$/);
    for (const attr of ["position", "normal"])
      assert.equal(part.geometry.getAttribute(attr).count, 0);
  }
  assert.deepEqual(sides, [T.FrontSide, T.DoubleSide, T.DoubleSide]);
  const combined = shell.children[2] as T.Mesh;
  assert.equal(combined.geometry.getAttribute("trimLamp").itemSize, 4);
  assert.equal(combined.geometry.getAttribute("trimFinish").itemSize, 2);
});

test("Tráfico · la sombra de las dos caras se prepara sin cambiar la compartida y se libera con el acabado", () => {
  const finishes = trafficFinishes();
  const casters = finishes.children.filter((m) => m.castShadow);
  assert.equal(casters.length, 1);
  const panel = casters[0];
  assert.ok(panel instanceof T.Mesh && !panel.frustumCulled);
  const depth = panel.customDepthMaterial;
  assert.ok(depth instanceof T.MeshDepthMaterial);
  assert.equal(depth.side, T.DoubleSide);
  assert.equal(depth.map, null);
  let releases = 0;
  depth.addEventListener("dispose", () => releases++);
  panel.material.dispose();
  assert.equal(releases, 1);
});

test("Tráfico · se consultan los tres acabados ocultos antes de su primer reflejo", () => {
  const shell = trafficFinishes();
  const seen: number[] = [];
  const programs = shell.children.map((mesh, i) => {
    assert.ok(mesh instanceof T.Mesh);
    return {
      cacheKey: [i, mesh.material.customProgramCacheKey()].join(","),
      getUniforms: () => seen.push(i),
    };
  });
  prepareVehicleUniforms([
    ...programs,
    { cacheKey: "street", getUniforms: () => assert.fail() },
    { cacheKey: "a-vehicle-light-other", getUniforms: () => assert.fail() },
  ]);
  assert.deepEqual(seen, [0, 1, 2]);
});

test("Al anochecer se evita la sombra del sol apagado sin tocar las demás luces ni la variante del programa", () => {
  const stock = T.ShaderChunk.lights_fragment_begin;
  const shader = skipDarkSun(stock);
  const gate = "if (any(notEqual(directionalLight.color, vec3(0.0)))) {";
  const at = shader.indexOf(gate);
  assert.ok(at > shader.indexOf("directionalLight = directionalLights[ i ]"));
  const end = shader.indexOf("#pragma unroll_loop_end", at);
  const body = shader.slice(at, end);
  assert.ok(
    body.includes("getShadow( directionalShadowMap") &&
      body.includes("RE_Direct( directLight"),
  );
  assert.equal(
    shader
      .replace(gate + "\n", "")
      .replace(/(RE_Direct\( directLight,[^;\n]+\);)\n\t\t}/, "$1"),
    stock,
  );
  assert.equal(skipDarkSun(shader), shader);
  assert.equal(
    skipDarkSun(skipUnlitSpotlights(stock)),
    skipUnlitSpotlights(shader),
  );
  for (const bad of [
    stock + stock,
    stock.replace("getDirectionalLightInfo", "other"),
    stock.slice(0, stock.indexOf("getShadow( directionalShadowMap")),
  ])
    assert.equal(skipDarkSun(bad), bad);
});

test("Faros · el borde de un proyector con mapa no deja pasar la intensidad completa", () => {
  const base = skipUnlitSpotlights(
    skipDarkSun(T.ShaderChunk.lights_fragment_begin),
  );
  const result = clipProjectors(base);
  assert.notEqual(result, base);
  assert.ok(
    result.includes(
      "inSpotLightMap ? directLight.color * spotColor.rgb : vec3( 0.0 );",
    ),
  );
  assert.equal(
    result.replace(
      "spotColor.rgb : vec3( 0.0 );",
      "spotColor.rgb : directLight.color;",
    ),
    base,
  );
  assert.equal(clipProjectors(result), result);
  assert.equal(clipProjectors(base + base), base + base);
  assert.equal(clipProjectors("sin mapa"), "sin mapa");
});
