import * as T from "three";
import { carGlass } from "./glass-faces.ts";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { vehicleMesh, trafficColor, registration } from "./car.ts";
import { ContactShade } from "./contact-shade.ts";

// Parked cars have no changing lamps, passengers or animated trim. Batch
// their finishes while keeping per-vertex metalness and roughness. Glass,
// body colour, plates and the independently positioned wheels stay separate.
function parkedBody(index: number, serial: number) {
  const g = vehicleMesh(index, true, true, serial, undefined, false);
  const parts: T.BufferGeometry[] = [];
  for (const o of [...g.children]) {
    if (!(o instanceof T.Mesh)) continue;
    const m = o.material as T.MeshStandardMaterial;
    if (m.map || m.name === "paint" || m.name === "glazing") continue;
    // The geometry is shared with the moving cars. Add the finish to a copy
    // that points at the same attributes.
    const part = new T.BufferGeometry();
    for (const [name, attr] of Object.entries(
      (o.geometry as T.BufferGeometry).attributes,
    ))
      part.setAttribute(name, attr);
    const count = part.attributes.position.count;
    if (!part.hasAttribute("color")) {
      const rgb = new Float32Array(count * 3);
      for (let j = 0; j < count; j++) m.color.toArray(rgb, 3 * j);
      part.setAttribute("color", new T.BufferAttribute(rgb, 3));
    }
    const finish = new Uint8Array(2 * count);
    const metal = Math.round(m.metalness * 255),
      rough = Math.round(m.roughness * 255);
    for (let j = 0; j < count; j++) {
      finish[2 * j] = metal;
      finish[2 * j + 1] = rough;
    }
    part.setAttribute("finish", new T.BufferAttribute(finish, 2, true));
    g.remove(o);
    parts.push(part);
  }
  const fixed = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  fixed.name = "parked";
  fixed.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec2 finish; varying vec2 carFinish;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncarFinish=finish;",
      );
    shader.fragmentShader =
      "varying vec2 carFinish;\n" +
      shader.fragmentShader
        .replace(
          "#include <metalnessmap_fragment>",
          "float metalnessFactor=carFinish.x;",
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor=carFinish.y;",
        );
  };
  carGlass(g);
  const trim = new T.Mesh(mergeGeometries(parts), fixed);
  trim.castShadow = trim.receiveShadow = true;
  g.add(trim);
  return g;
}

// One cache per View. The scene owns every geometry and texture. The
// templates have no separate GPU allocation or global lifetime.
export class ParkedFleet {
  private readonly bodies = new Map<number, T.Group>();
  create(index: number, serial: number, travel: readonly number[]) {
    let body = this.bodies.get(index);
    const first = !body;
    if (!body) {
      body = parkedBody(index, serial);
      this.bodies.set(index, body);
    }
    const car = body.clone();
    const variant = Math.abs(31 * serial + 73 * index);
    for (const node of car.children) {
      if (node.name.startsWith("tyre")) {
        node.position.y =
          node.userData.rest + travel[Number(node.name[4])] / car.scale.y;
      } else if (node instanceof T.Mesh) {
        if (node.material.name === "paint") {
          node.material = node.material.clone();
          node.material.color.set(trafficColor(index, variant));
        } else if (node.material.name === "registration" && !first) {
          node.material = node.material.clone();
          node.material.map = registration(index, true, variant);
        }
      }
    }
    return car;
  }
  // Free what belongs to one car only. The bodies stay for the next ones.
  discard(car: T.Group) {
    car.removeFromParent();
    car.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const m = o.material as T.MeshStandardMaterial;
      if (o instanceof ContactShade) {
        o.geometry.dispose();
        m.dispose();
      } else if (m.name === "paint" || m.name === "registration") {
        if (!this.owns(o)) {
          if (m.name === "registration") m.map?.dispose();
          m.dispose();
        }
      }
    });
  }
  private owns(mesh: T.Mesh) {
    for (const body of this.bodies.values())
      for (const o of body.children)
        if (o instanceof T.Mesh && o.material === mesh.material) return true;
    return false;
  }
}
