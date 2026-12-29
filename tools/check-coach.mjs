import * as T from "three";
import { load } from "../core/network.ts";
import { cars, vehicle, advance } from "../core/vehicle.ts";
import { bodyCenter, hullDistance } from "../core/contact.ts";
import { busBody } from "../core/bus-body.ts";
import { at } from "../core/light-frame.ts";
import { View } from "../apps/web/view.ts";
import { settings } from "../apps/web/state.ts";
import { FreeCamera } from "../apps/web/free-camera.ts";

// Label the actual triangles, even when both lamp clusters are drawn
// in one batch. Local coordinates here precede body pitch and kneeling.
function label(id) {
  return new T.ShaderMaterial({
    uniforms: { group: { value: id } },
    vertexShader: `
      varying vec3 local;
      void main(){
        local=position;
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
      }`,
    fragmentShader: `
      varying vec3 local;
      uniform float group;
      void main(){
        float key=group;
        float side=step(0.,local.x);
        if(group==10.){
          key+=side*5.+step(.55,local.y)+step(.8,local.y)
             +step(1.015,local.y)+step(2.,local.y);
          if(abs(local.x)<.45)key=20.;
        }
        if(group==21.)key+=side*2.+step(.55,local.y);
        if(group==25.)key+=side*4.+step(-2.5,local.z)
             +step(0.,local.z)+step(2.5,local.z);
        if(group==33.)key+=side*5.+(local.z<0.?0.:2.)
           +(abs(local.x)>1.21?1.:0.)+(local.z>0.&&abs(local.x)<1.07?2.:0.);
        gl_FragColor=vec4(key/255.,1.,.0,1.);
      }`,
  });
}

function depthTest(view) {
  const { renderer, cam, scene } = view;
  const { width: w, height: h } = renderer.domElement;
  const target = new T.WebGLRenderTarget(w, h);
  const layer = new T.Scene(),
    ids = new Map();
  const data = new Uint8Array(w * h * 4);
  function add(mesh, id) {
    if (!ids.has(id)) ids.set(id, label(id));
    const o = new T.Mesh(mesh.geometry, ids.get(id));
    o.matrixAutoUpdate = false;
    o.matrix.copy(mesh.matrixWorld);
    layer.add(o);
  }
  return (coach) => {
    layer.clear();
    coach.model.updateWorldMatrix(true, true);
    coach.wheels.forEach((g, i) =>
      g.traverseVisible((o) => {
        if (
          o.isMesh &&
          (o.name === "casing" || o.material.color?.getHex() === 0x17191b)
        )
          add(o, i + 1);
      }),
    );
    coach.body.traverseVisible((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      if (m === coach.brake || m === coach.tail) add(o, 10);
      if (m === coach.front) add(o, 21);
      if (m === coach.marker) add(o, 25);
      if (coach.blink.includes(m)) add(o, 33);
    });
    const old = renderer.getRenderTarget(),
      auto = renderer.autoClear,
      color = renderer.getClearColor(new T.Color()),
      alpha = renderer.getClearAlpha(),
      shadows = renderer.shadowMap.autoUpdate;
    try {
      renderer.shadowMap.autoUpdate = false;
      renderer.autoClear = true;
      renderer.setRenderTarget(target);
      renderer.render(scene, cam);
      renderer.autoClear = false;
      renderer.setClearColor(0, 1);
      renderer.clear(true, false, false);
      renderer.render(layer, cam);
      renderer.readRenderTargetPixels(target, 0, 0, w, h, data);
      return data;
    } finally {
      renderer.setRenderTarget(old);
      renderer.setClearColor(color, alpha);
      renderer.autoClear = auto;
      renderer.shadowMap.autoUpdate = shadows;
    }
  };
}

export async function inspect({ quality, night, frames }) {
  const net = await load();
  await net.loadSurface();
  const view = new View(
    net,
    {
      ...settings,
      quality,
      weather: night ? 2 : 0,
      water: night ? 3 : 0,
      solarDate: "2026-07-12",
      hour: night ? 22 : 14,
      minute: 12,
      mirrorHud: 0,
    },
    frames[0].start,
  );
  const canvas = view.renderer.domElement;
  const { width: w, height: h } = canvas;
  const ctx = new OffscreenCanvas(w, h).getContext("2d", {
    willReadFrequently: true,
  });
  const mask = depthTest(view);
  const pixels = () => {
    ctx.drawImage(canvas, 0, 0);
    return ctx.getImageData(0, 0, w, h).data;
  };
  return async ([k, eye]) => {
    const { actor: a, start, t } = frames[k];
    const c = vehicle(0, start);
    view.edge = start.edge;
    await view.world.update(c);
    advance(
      c,
      { gas: 0, brake: 1, clutch: 1, steer: 0, hand: false },
      net.contactPlane(c, start.edge, cars[0]),
      night,
    );
    view.mode = eye === "cab" ? 1 : 2;
    view.free = undefined;
    view.wiping = night;
    if (eye !== "cab") {
      const [u, q, z, y, h0] = {
        back: [-10.4, 0, -5, 1.5, 1.54],
        front: [10, 0.4, 5, 1.56, 1.54],
        left: [-1, -8.5, 0, 1.28, 1.3],
        right: [1, 8.5, 0, 1.28, 1.3],
      }[eye];
      const p = at(u, q, a),
        r = at(z, 0, a);
      view.free = Object.assign(new FreeCamera(a.yaw), {
        x: p.x - c.x,
        z: p.z - c.z,
        height: h0,
        yaw: Math.atan2(r.z - p.z, r.x - p.x),
        pitch: Math.atan2(
          net.roadHeight(r, a.edge) + y - net.height(p.x, p.z) - h0,
          Math.hypot(p.x - r.x, p.z - r.z),
        ),
      });
    }
    for (let i = 5; i >= 1; i--) {
      view.render(c, [a], t - i / 60, night);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    view.render(c, [{ ...a, braking: false }], t, night);
    const released = pixels();
    view.render(c, [a], t, night);
    const normal = pixels();
    const coach = view.buses.get(a.bus);
    const ids = mask(coach),
      group = {};
    for (let j = 0; j < w * h; j++) {
      const id = ids[4 * j];
      if (!id) continue;
      const l = 4 * ((h - 1 - Math.floor(j / w)) * w + (j % w));
      const row = (group[id] ??= {
        n: 0,
        red: 0,
        before: 0,
        green: 0,
        over: 0,
        level: 0,
      });
      const lum =
        0.213 * normal[l] + 0.715 * normal[l + 1] + 0.072 * normal[l + 2];
      row.n++;
      row.level += lum;
      row.red += normal[l];
      row.before += released[l];
      row.green += normal[l + 1];
      row.over += Number(lum >= 242);
    }
    for (const row of Object.values(group)) {
      for (const field of ["level", "red", "before", "green", "over"])
        row[field] = +(row[field] / row.n).toFixed(2);
    }
    return {
      eye,
      k,
      w,
      h,
      quality,
      night,
      edge: a.edge,
      speed: a.v,
      steer: a.steer,
      roll: a.roll,
      gap: hullDistance(bodyCenter(c, cars[0]), cars[0], a, busBody),
      group,
    };
  };
}
