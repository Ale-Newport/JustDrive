// Diagnostic for drivers which cache native pipelines across fresh profiles.
// Vary both vertex and colour arithmetic by less than a screen pixel or a
// display code. This deliberately changes shader source in the temporary
// benchmark process. Never treat it as a cold machine or a stock build.
export function varyPrograms() {
  const proto = WebGL2RenderingContext.prototype;
  const source = proto.shaderSource;
  const epsilon = (Math.random() * 1e-14 + 1e-15).toPrecision(6);
  const main = /void\s+main\s*\(\s*(?:void)?\s*\)/;
  const changes = { epsilon, vertex: 0, fragment: 0 };
  window.variedPrograms = changes;
  proto.shaderSource = function (shader, src) {
    const vertex = /\bgl_Position\b/.test(src);
    const fragment =
      /\bout\s+(?:(?:lowp|mediump|highp)\s+)?vec4\s+pc_fragColor\b/.test(src);
    if ((vertex || fragment) && main.test(src)) {
      const field = vertex ? "gl_Position.xy" : "pc_fragColor.rg";
      src =
        src.replace(main, "void jdOriginalMain()") +
        "\nvoid main(){jdOriginalMain(); " +
        field +
        ".x+=" +
        field +
        ".y*" +
        epsilon +
        ";}";
      changes[vertex ? "vertex" : "fragment"]++;
    }
    return source.call(this, shader, src);
  };
}
