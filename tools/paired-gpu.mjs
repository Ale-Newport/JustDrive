// Match WebGLRenderList's opaque sort. A cloned control gets a fresh id,
// which otherwise moves its draw behind the rest of the city. That changes
// both early depth rejection and the order at coplanar surfaces.
export function pairedOpaqueSort(material, control) {
  const key = (item) =>
    item.material === control ? material.id : item.material.id;
  return (a, b) =>
    a.groupOrder - b.groupOrder ||
    a.renderOrder - b.renderOrder ||
    key(a) - key(b) ||
    a.materialVariant - b.materialVariant ||
    a.z - b.z ||
    a.id - b.id;
}

// Run in the browser. Alternate the order within each pair so warmup
// and short bursts of load affect both materials. Never block on a query.
export async function pairedDraws(gl, timer, draw) {
  const next = () => new Promise(requestAnimationFrame);
  const queue = [],
    samples = [];
  const collect = () => {
    if (gl.getParameter(timer.GPU_DISJOINT_EXT))
      throw Error("Medición de GPU interrumpida");
    while (
      queue.length &&
      gl.getQueryParameter(queue[0].query, gl.QUERY_RESULT_AVAILABLE)
    ) {
      const { query, current } = queue.shift();
      const ns = gl.getQueryParameter(query, gl.QUERY_RESULT);
      gl.deleteQuery(query);
      if (!Number.isFinite(ns) || !(ns > 0))
        throw Error("Tiempo de GPU inválido");
      samples.push({ current, ns });
    }
  };

  try {
    for (let i = -24; i < 192; i++) {
      await next();
      collect();
      const current = [true, false, false, true, false, true, true, false][
        i & 7
      ];
      if (i < 0) {
        draw(current);
        continue;
      }
      if (queue.length > 48) throw Error("Cola de GPU sin respuesta");
      const query = gl.createQuery();
      if (!query) throw Error("No se pudo crear la consulta de GPU");
      gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      try {
        draw(current);
      } finally {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        queue.push({ query, current });
      }
    }
    for (let i = 0; queue.length && i < 120; i++) {
      await next();
      collect();
    }
    if (queue.length) throw Error("Faltan resultados del temporizador");

    return samples;
  } finally {
    for (const { query } of queue) gl.deleteQuery(query);
  }
}

// The median of differences is independent of the two separate medians.
export function pairedStats(samples) {
  if (samples.length !== 192) throw Error("Faltan muestras de GPU");
  const stats = (values) => {
    const sorted = values.toSorted((a, b) => a - b);
    const ms = (v) => +(v / 1e6).toFixed(4);
    const mid = sorted.length / 2;
    return {
      count: sorted.length,
      median: ms((sorted[mid - 1] + sorted[mid]) / 2),
      p95: ms(sorted[Math.ceil(sorted.length * 0.95) - 1]),
    };
  };
  const mode = (current) =>
    stats(samples.filter((s) => s.current === current).map((s) => s.ns));
  const pairs = [];
  for (let i = 0; i < samples.length; i += 2) {
    const { current, ns } = samples[i],
      other = samples[i + 1];
    if (typeof current !== "boolean" || other.current !== !current)
      throw Error("Par de GPU inválido");
    pairs.push(current ? ns - other.ns : other.ns - ns);
  }

  return { current: mode(true), control: mode(false), pairedMs: stats(pairs) };
}
