import { atlas } from "../apps/web/skylight.ts";
// Inspect the streamed scene, not a second copy of the input data.
export function checkStreetLight(world, low) {
  const img = world.sky?.map?.image;
  let panels = 0,
    blocks = 0,
    clusters = 0,
    tiles = 0,
    bytes = 0;
  const gaps = [];
  world.root.traverse((o) => {
    const g = o.geometry;
    if (!g) return;
    const twigs = g.getAttribute("gcCrown");
    if (twigs) {
      if (!o.isInstancedMesh || o.count !== twigs.count) gaps.push("ramas");
      for (let i = 0; i < twigs.count; i++) {
        const w = twigs.getW(i);
        if (w > 0) clusters++;
        if (
          !Number.isFinite(twigs.getX(i) + twigs.getY(i) + twigs.getZ(i) + w) ||
          w < 0
        )
          gaps.push("radio");
      }
    }
    if (!o.name.startsWith("Horizonte ")) return;
    const wall = g.getAttribute("building"),
      pos = g.getAttribute("position");
    tiles++;
    blocks += g.userData.buildings;
    if (
      !wall ||
      wall.count !== pos.count ||
      wall.itemSize !== 4 ||
      wall.count % 4
    ) {
      gaps.push("longitud");
      return;
    }
    bytes +=
      pos.array.byteLength + wall.array.byteLength + g.index.array.byteLength;
    for (let i = 0; i < wall.count; i += 4) {
      const length = Math.hypot(
        pos.getX(i) - pos.getX(i + 2),
        pos.getZ(i) - pos.getZ(i + 2),
      );
      const span = wall.getW(i);
      if (
        !Number.isFinite(span) ||
        Math.abs(span - length) > 0.006 ||
        wall.getZ(i) !== 0 ||
        wall.getZ(i + 2) !== span ||
        wall.getY(i) !== 0 ||
        wall.getY(i + 1) <= 0
      )
        gaps.push("esquina");
      panels++;
    }
  });
  if (low) {
    if (img || tiles || clusters) gaps.push("detalle bajo");
  } else {
    if (
      img?.width !== atlas.width / atlas.pitch ||
      img?.height !== atlas.depth / atlas.pitch
    )
      gaps.push("malla");
    if (!blocks || !panels || !clusters) gaps.push("carga");
  }
  if (gaps.length)
    throw Error(
      JSON.stringify({
        gaps: gaps.slice(0, 6),
        blocks,
        clusters,
        panels,
        tiles,
      }),
    );
  return {
    gaps,
    blocks,
    panels,
    clusters,
    tiles,
    bytes,
    width: img?.width,
    height: img?.height,
  };
}
