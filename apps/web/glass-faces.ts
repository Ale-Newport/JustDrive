import {
  BackSide,
  DoubleSide,
  FrontSide,
  Group,
  Mesh,
  type BufferGeometry,
  type Material,
} from "three";

// A transparent DoubleSide material normally flips side and increments
// its version twice per draw. Keep both passes and their blending order,
// but give each program a stable material. The two leaves share a vertex
// buffer and have equal depth, layer and render order. Consecutive object
// ids break the transparent-sort tie even in a clone of the template.
export function glassFaces(pane: Mesh<BufferGeometry, Material>) {
  const back = pane.clone(false);
  const front = pane.clone(false);
  front.material = pane.material.clone();
  back.material.side = BackSide;
  front.material.side = FrontSide;
  return [back, front] as const;
}

// Split before applying the street probe and the lamp shaders, so each
// side gets the same custom uniforms. Distant opaque silhouettes keep
// the original single set of triangles.
export function carGlass(body: Group) {
  const pane = body.children.find(
    (part) => part instanceof Mesh && part.material.name === "glazing",
  );
  if (pane instanceof Mesh && pane.material.side === DoubleSide) {
    body.remove(pane);
    body.add(...glassFaces(pane));
  }
}
