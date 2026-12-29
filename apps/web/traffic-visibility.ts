import * as T from "three";

// Cars use rigid transforms. Keep the whole traffic snapshot independently
// of the draw list for each mirror, probe face and main camera. Three calls
// intersectsFrustum before uploading instance attributes for that view.
// Shadow casters share an upload across views of both lights and must keep
// their complete set instead.
export function trafficVisibility(mesh: T.InstancedMesh) {
  const transforms = mesh.instanceMatrix.array,
    paints = mesh.instanceColor!.array,
    source = new Float32Array(transforms.length),
    colors = new Float32Array(paints.length);
  const position = mesh.geometry.getAttribute("position");
  let radius = 0;
  for (let i = 0; i < position.count; i++)
    radius = Math.max(
      radius,
      position.getX(i) ** 2 + position.getY(i) ** 2 + position.getZ(i) ** 2,
    );
  const bound = new T.Sphere(new T.Vector3(), Math.sqrt(radius) + 0.01);
  let count = 0;
  mesh.frustumCulled = true;
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
  mesh.intersectsFrustum = function (frustum) {
    let n = 0;
    for (let i = 0; i < count; i++) {
      const m = i * 16;
      bound.center.fromArray(source, m + 12).applyMatrix4(mesh.matrixWorld);
      if (!frustum.intersectsSphere(bound)) continue;
      for (let j = 0; j < 16; j++) transforms[n * 16 + j] = source[m + j];
      for (let j = 0; j < 3; j++) paints[n * 3 + j] = colors[i * 3 + j];
      n++;
    }
    mesh.count = n;
    if (!n) return false;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    return true;
  };
  return () => {
    count = mesh.count;
    source.set(transforms);
    colors.set(paints);
  };
}
