import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { feedMaterial, glassMaterial, likeScreen } from "../apps/web/mirror.ts";
import { programsReady, requestPrograms } from "../apps/web/programs.ts";

import { prepareLightBlocks } from "../apps/web/light-blocks.ts";

test("Luces · cada programa conserva solo las estructuras de la misma cámara y el mismo origen", () => {
  const calls: string[] = [];
  function block(id: string) {
    return {
      seq: [],
      setValue(gl: unknown, value: unknown, units: unknown) {
        assert.equal(gl, "gl");
        assert.equal(units, 2);
        assert.ok(Array.isArray(value));
        calls.push(id);
      },
    };
  }
  const spotLights = block("faros"),
    directionalLightShadows = block("sombras"),
    second = block("otro programa"),
    sampler = block("textura"),
    material = block("pintura");
  const custom = {
    cacheKey: "ShaderMaterial,prueba",
    getUniforms: () => assert.fail("No tocar el sombreado propio"),
  };
  const renderer = {
    xr: { isPresenting: false },
    info: {
      render: { frame: 5 },
      programs: [
        {
          cacheKey: "physical,uno",
          getUniforms: () => ({
            map: {
              spotLights,
              directionalLightShadows,
              spotShadowMap: sampler,
              diffuse: material,
            },
          }),
        },
        {
          cacheKey: "lambert,dos",
          getUniforms: () => ({ map: { spotLights: second } }),
        },
        { cacheKey: "phong,tres", getUniforms: () => ({}) },
        custom,
      ],
    },
  };
  const draw = () => prepareLightBlocks(renderer as unknown as T.WebGLRenderer);
  const original = spotLights.setValue;
  draw();
  assert.notEqual(spotLights.setValue, original);
  const first = spotLights.setValue;
  draw();
  assert.equal(spotLights.setValue, first);
  const lights = [{ power: 1 }];
  const submit = (b: typeof spotLights, source = lights) =>
    b.setValue("gl", source, 2);
  for (let i = 0; i < 2; i++) {
    submit(spotLights);
    submit(directionalLightShadows);
    submit(second);
    submit(sampler);
    submit(material);
  }
  assert.deepEqual(calls, [
    "faros",
    "sombras",
    "otro programa",
    "textura",
    "pintura",
    "textura",
    "pintura",
  ]);
  // Same array, new view-space coordinates on the next mirror or cube face.
  renderer.info.render.frame++;
  lights[0].power = 0.7;
  submit(spotLights);
  submit(spotLights);
  assert.equal(calls.length, 8);
  submit(spotLights, [...lights]);
  submit(spotLights);
  assert.equal(calls.length, 10);
  renderer.xr.isPresenting = true;
  submit(spotLights);
  submit(spotLights);
  assert.equal(calls.length, 12);
});
test("Luces · la matriz del haz se envía una vez por vista y programa, incluso con una luz móvil", () => {
  const values: number[] = [];
  const block = (type = 0x8b5c, size: number | undefined = 2) => ({
    type,
    size,
    setValue(gl: unknown, source: T.Matrix4[], units: unknown) {
      assert.equal(gl, "gl");
      assert.equal(units, 1);
      values.push(source[0].elements[12]);
    },
  });
  const a = block(),
    b = block(),
    shadow = block(0x8b5c, 1);
  const unsupported = [
    block(0x8b5e),
    block(0x8b5c, 0),
    { ...block(), size: undefined },
    block(),
    block(),
  ];
  const state = { frame: 1 };
  const xr = { isPresenting: false };
  const programs = [
    {
      spotLightMatrix: a,
      directionalShadowMatrix: shadow,
      spotShadowMap: unsupported[3],
      modelViewMatrix: unsupported[4],
    },
    {
      spotLightMatrix: b,
      pointShadowMatrix: unsupported[0],
      sunShadowMatrix: unsupported[1],
      directionalShadowMatrix: unsupported[2],
    },
  ].map((map) => ({
    cacheKey: "standard,lights",
    getUniforms: () => ({ map, seq: Object.values(map) }),
  }));
  const renderer = {
    info: { programs, render: state },
    xr,
  } as unknown as T.WebGLRenderer;
  const old = unsupported.map((q) => q.setValue);
  prepareLightBlocks(renderer);
  const once = a.setValue;
  prepareLightBlocks(renderer);
  assert.equal(once, a.setValue);
  assert.deepEqual(
    unsupported.map((q) => q.setValue),
    old,
  );
  const matrices = [new T.Matrix4(), new T.Matrix4()];
  const submit = (q: typeof a, v = matrices) => q.setValue("gl", v, 1);
  submit(a);
  submit(b);
  submit(a);
  submit(shadow);
  submit(b);
  submit(shadow);
  assert.deepEqual(values, [0, 0, 0]);
  state.frame++;
  matrices[0].makeTranslation(3, 0, 0);
  submit(a);
  submit(a);
  submit(a, [new T.Matrix4().makeTranslation(4, 0, 0)]);
  submit(a);
  xr.isPresenting = true;
  submit(a);
  submit(a);
  xr.isPresenting = false;
  submit(a);
  assert.deepEqual(values, [0, 0, 0, 3, 4, 3, 3, 3, 3]);
});
test("Luces · se omiten valores iguales por programa, respetando RGB mutable, vectores, matrices de valores y texturas", () => {
  const calls: string[] = [];
  const field = (id: string, type: number) => ({
    id,
    type,
    cache: [],
    setValue(gl: unknown, v: unknown, t: unknown) {
      assert.equal(gl, "gl");
      assert.equal(t, 3);
      assert.equal(this.id, id);
      calls.push(id);
    },
  });
  const color = field("diffuse", 0x8b51),
    other = field("diffuse", 0x8b51),
    rough = field("roughness", 0x1406),
    vector = field("direction", 0x8b51),
    sampler = field("map", 0x8b5e),
    array = { ...field("values", 0x1406), size: 1 };
  const renderer = {
    info: {
      render: { frame: 0 },
      programs: [
        {
          cacheKey: "standard,uno",
          getUniforms: () => ({
            seq: [color, vector, sampler, { seq: [rough, array] }],
          }),
        },
        { cacheKey: "basic,dos", getUniforms: () => ({ seq: [other] }) },
      ],
    },
  } as unknown as T.WebGLRenderer;
  prepareLightBlocks(renderer);
  const c = new T.Color(0.2, 0.3, 0.4);
  const send = (f: typeof color, value: unknown) => f.setValue("gl", value, 3);
  send(rough, 0);
  send(rough, 0);
  send(rough, 0.1);
  send(rough, 0.1);
  send(color, c);
  send(color, c.clone());
  send(other, c);
  prepareLightBlocks(renderer);
  send(color, c);
  c.b += 0.01;
  send(color, c);
  assert.deepEqual(calls, [
    "roughness",
    "roughness",
    "diffuse",
    "diffuse",
    "diffuse",
  ]);
  calls.length = 0;
  // Switching representation must invalidate the previous RGB triple.
  send(color, new Float32Array([0, 1, 0]));
  send(color, c);
  send(color, new T.Vector3(1, 1, 1));
  send(color, c);
  for (let k = 0; k < 2; k++) {
    send(array, [0]);
    send(sampler, 3);
    send(vector, new T.Vector3());
  }
  assert.deepEqual(calls, [
    "diffuse",
    "diffuse",
    "diffuse",
    "diffuse",
    "values",
    "map",
    "direction",
    "values",
    "map",
    "direction",
  ]);
});

test("los materiales se piden para cada destino y se restaura el anterior aunque falle", () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    previous = new T.WebGLCubeRenderTarget(128),
    mirror = new T.WebGLRenderTarget(64, 32);
  const state = {
    target: previous as T.WebGLRenderTarget | null,
    face: 2,
    mip: 1,
  };
  const asked: (T.WebGLRenderTarget | null)[] = [];
  let failure = false;
  const renderer = {
    getRenderTarget: () => state.target,
    getActiveCubeFace: () => state.face,
    getActiveMipmapLevel: () => state.mip,
    setRenderTarget: (target: T.WebGLRenderTarget | null, face = 0, mip = 0) =>
      Object.assign(state, { target, face, mip }),
    compile: (world: T.Object3D, eye: T.Camera) => {
      assert.equal(world, scene);
      assert.equal(eye, camera);
      if (failure) throw Error("Ensayo de enlace");
      asked.push(state.target);
    },
  } as unknown as T.WebGLRenderer;
  const ask = () => requestPrograms(renderer, scene, camera, [mirror, null]);
  ask();
  assert.deepEqual(asked, [mirror, null]);
  assert.deepEqual(state, { target: previous, face: 2, mip: 1 });
  failure = true;
  assert.throws(ask, /Ensayo de enlace/);
  assert.deepEqual(state, { target: previous, face: 2, mip: 1 });
  previous.dispose();
  mirror.dispose();
});

test("la espera avanza con los programas terminados y no dura para siempre", async () => {
  let clock = 0;
  const pause = async () => void clock++;
  const list = [3, 1, 2].map((n) => ({ isReady: () => clock >= n }));
  const seen: number[] = [];
  assert.ok(
    await programsReady(
      () => list,
      (x) => seen.push(x),
      pause,
    ),
  );
  assert.deepEqual(
    seen.map((x) => Math.round(3 * x)),
    [0, 1, 2, 3],
  );
  // Without the extension there is nothing to ask.
  assert.ok(
    await programsReady(
      () => [{}],
      () => {},
      pause,
    ),
  );
  const stuck = [{ isReady: () => false }];
  assert.equal(
    await programsReady(
      () => stuck,
      () => {},
      pause,
      5,
    ),
    false,
  );
});

test("un retrovisor con los colores de la pantalla vuelve a luz lineal en su cristal", () => {
  const compiled = (material: T.Material) => {
    const shader = {
      uniforms: {},
      vertexShader: "",
      fragmentShader: "#include <map_fragment>",
    };
    material.onBeforeCompile(
      shader as unknown as T.WebGLProgramParametersWithUniforms,
      undefined as unknown as T.WebGLRenderer,
    );
    return shader.fragmentShader;
  };
  const linear = new T.WebGLRenderTarget(64, 32),
    screen = new T.WebGLRenderTarget(64, 32);
  likeScreen(screen);
  for (const make of [
    (map: T.Texture) => glassMaterial(map, true),
    feedMaterial,
  ]) {
    const plain = make(linear.texture),
      encoded = make(screen.texture);
    assert.doesNotMatch(compiled(plain), /sRGBTransferEOTF/);
    assert.match(compiled(encoded), /sRGBTransferEOTF/);
    // Both cannot share a program: only one of them decodes the picture.
    assert.notEqual(
      plain.customProgramCacheKey(),
      encoded.customProgramCacheKey(),
    );
    plain.dispose();
    encoded.dispose();
  }
  linear.dispose();
  screen.dispose();
});
