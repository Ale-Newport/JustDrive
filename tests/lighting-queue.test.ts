import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Lighting } from "../apps/web/lighting.ts";

test("Preparación HDR · una variante por firme y restauración del destino al fallar el enlace", () => {
  const light = new Lighting(2, true);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  const cabin = new T.Group(),
    ground = new T.Group();
  scene.add(cabin, ground);
  const mesh = (name: string, key: string, panels = false) => {
    const m = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial());
    m.name = name;
    m.material.customProgramCacheKey = () => key;
    if (panels)
      m.geometry.setAttribute(
        "pavingType",
        new T.Float32BufferAttribute([1, 1, 1], 3),
      );
    ground.add(m);
    return m;
  };
  const primary = mesh("street-ground", "local");
  mesh("street-ground", "local");
  const secondary = mesh("mall-ground", "centro", true);
  mesh("street-ground", "off").visible = false;
  mesh("fachada", "fachada");
  const previous = new T.WebGLCubeRenderTarget(128);
  const state = { target: previous as T.WebGLRenderTarget, face: 2, mip: 1 };
  const order: T.Object3D[] = [];
  let failure = false,
    width = 1920;
  const renderer = {
    getRenderTarget: () => state.target,
    getActiveCubeFace: () => state.face,
    getActiveMipmapLevel: () => state.mip,
    setRenderTarget: (target: T.WebGLRenderTarget, face = 0, mip = 0) =>
      Object.assign(state, { target, face, mip }),
    getDrawingBufferSize: (size: T.Vector2) => size.set(width, 1080),
    compile: (obj: T.Object3D, eye: T.Camera, world: T.Scene) => {
      assert.equal(world, scene);
      assert.equal(eye, camera);
      assert.notEqual(state.target, previous);
      assert.equal(state.target.width, width);
      assert.equal(state.target.height, 1080);
      assert.equal(state.target.texture.type, T.HalfFloatType);
      if (failure) throw Error("Ensayo de enlace");
      order.push(obj);
    },
  } as unknown as T.WebGLRenderer;
  const prepare = () =>
    light.queueMaterials(renderer, scene, camera, cabin, ground);
  prepare();
  assert.deepEqual(order, [cabin, primary, secondary]);
  assert.equal(state.target, previous);
  failure = true;
  assert.throws(prepare, /Ensayo de enlace/);
  assert.equal(state.target, previous);
  assert.equal(state.face, 2);
  assert.equal(state.mip, 1);
  width = 0;
  prepare();
  assert.equal(state.target, previous);
  light.dispose();
  previous.dispose();
});
