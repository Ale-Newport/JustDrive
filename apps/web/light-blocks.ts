import type { WebGLRenderer } from "three";
import { REVISION } from "three";

// Three r188 walks the entire light array every time a linked program
// is reselected, even between two objects in the same camera pass.
// Keep its per-field cache, but visit that cache once per light block,
// program and render. Unlike the sampler units, the vectors and scalars
// belong to the program and survive a switch to another material.
type Block = {
  seq?: unknown[];
  size?: number;
  type?: number;
  setValue: (gl: unknown, value: unknown, textures: unknown) => void;
};
const blocks = [
  "spotLights",
  "spotLightShadows",
  "directionalLights",
  "directionalLightShadows",
  "hemisphereLights",
  "pointLights",
];
// Three's PureArrayUniform flattens and submits the whole matrix array
// on every material switch, without even the scalar component cache.
// Restrict reuse to the transforms owned by this camera's lights. Do not
// include the shadow samplers, object transforms or camera matrices.
const lightMatrices = new Set([
  "directionalShadowMatrix",
  "pointShadowMatrix",
  "spotLightMatrix",
  "sunShadowMatrix",
]);
const lightFields = [...blocks, ...lightMatrices];
const prepared = new WeakSet<Block | Field>();

// Many cars share a program but differ in one material parameter.
// Three's general setters also accept arrays and vectors. Skip repeated
// scalar and RGB inputs before entering those polymorphic setters. Keep
// the previous numeric components on each uniform (a Color can mutate).
// Any other representation goes through Three and invalidates the shortcut.
type Field = {
  id: string;
  type: number;
  size?: number;
  seq?: Field[];
  cache?: unknown[];
  setValue: Block["setValue"];
};
type NumericField = Field & {
  previousX: number;
  previousY: number;
  previousZ: number;
  originalUpload: Block["setValue"];
};
function scalar(
  this: NumericField,
  gl: unknown,
  value: unknown,
  textures: unknown,
) {
  if (this.previousX === value) return;
  this.originalUpload(gl, value, textures);
  this.previousX = typeof value === "number" ? value : NaN;
}
function rgb(
  this: NumericField,
  gl: unknown,
  value: unknown,
  textures: unknown,
) {
  const { r, g, b, x } = value as {
    r?: number;
    g?: number;
    b?: number;
    x?: number;
  };
  if (
    x === undefined &&
    r !== undefined &&
    g !== undefined &&
    b !== undefined
  ) {
    if (r === this.previousX && g === this.previousY && b === this.previousZ)
      return;
    this.originalUpload(gl, value, textures);
    this.previousX = r;
    this.previousY = g;
    this.previousZ = b;
  } else {
    this.originalUpload(gl, value, textures);
    this.previousX = NaN;
  }
}
const colours = new Set(["color", "diffuse", "emissive", "fogColor"]);
function prepareFields(seq: Field[]) {
  for (const field of seq) {
    if (Array.isArray(field.seq)) {
      prepareFields(field.seq);
      continue;
    }
    // FLOAT or FLOAT_VEC3. Sampler units, uniform arrays and non-colour
    // vectors use their original calls even if only one element.
    if (
      field.size !== undefined ||
      !Array.isArray(field.cache) ||
      typeof field.setValue !== "function" ||
      (field.type !== 0x1406 &&
        !(field.type === 0x8b51 && colours.has(field.id))) ||
      prepared.has(field)
    )
      continue;
    prepared.add(field);
    const f = field as NumericField;
    f.previousX = NaN;
    f.previousY = NaN;
    f.previousZ = NaN;
    f.originalUpload = f.setValue;
    f.setValue = f.type === 0x1406 ? scalar : rgb;
  }
}

export function prepareLightBlocks(renderer: WebGLRenderer) {
  // The program uniform layout is internal. If the driver or Three
  // changes it, leave the original upload path alone.
  if (REVISION !== "188") return;
  const { render, programs } = renderer.info;
  for (const program of programs ?? []) {
    if (!/^(standard|physical|lambert|phong|basic),/.test(program.cacheKey))
      continue;
    const uniforms = program.getUniforms() as {
      seq?: Field[];
      map?: Record<string, Block>;
    };
    if (Array.isArray(uniforms.seq)) prepareFields(uniforms.seq);
    for (const id of lightFields) {
      const block = uniforms.map?.[id];
      if (
        !block ||
        (lightMatrices.has(id)
          ? block.type !== 0x8b5c ||
            !Number.isInteger(block.size) ||
            (block.size ?? 0) < 1
          : !Array.isArray(block.seq)) ||
        typeof block.setValue !== "function" ||
        prepared.has(block)
      )
        continue;
      prepared.add(block);
      const upload = block.setValue;
      let frame = -1,
        source: unknown;
      block.setValue = function (gl, value, textures) {
        // Each mirror, wet reflection, cube face and main camera uses
        // a separate renderer.render() in View. XR can draw several
        // cameras in one render, so keep its per-switch uploads.
        if (
          render.frame === frame &&
          value === source &&
          !renderer.xr.isPresenting
        )
          return;
        upload.call(this, gl, value, textures);
        frame = renderer.xr.isPresenting ? -1 : render.frame;
        source = value;
      };
    }
  }
}
