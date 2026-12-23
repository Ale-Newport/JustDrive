import { trunkContact } from "../core/contact.ts";
import { cars, vehicle } from "../core/vehicle.ts";
import { meshProbe } from "./check-hill.mjs";
import { outerWalks } from "../core/avenue.ts";
import { valeriano, ringPoint, marginArcs } from "../core/valeriano.ts";

import { vilelaPart } from "../apps/web/vilela.ts";
import { palmSurvey } from "../apps/web/palms.ts";
// Check the objects attached to live sectors, including the low setting.
export function checkPalms(world, island, low) {
  const expected = new Map(
    [...palmSurvey].filter(([, p]) => p.island === island),
  );
  const found = [];
  for (const sector of world.sectors.values())
    sector.traverse((mesh) => {
      if (mesh.name !== "survey-palms") return;
      if (
        mesh.count !== mesh.userData.nodes.length ||
        mesh.castShadow === low ||
        !mesh.receiveShadow ||
        !!mesh.customDepthMaterial === low
      )
        throw Error("Instancias o sombras incompletas");
      for (const [j, id] of mesh.userData.nodes.entries()) {
        const spec = palmSurvey.get(id);
        if (!spec) throw Error("Copa sin ficha " + id);
        if (spec.island !== island) continue;
        const m = mesh.instanceMatrix.array,
          i = 16 * j;
        const r = Math.hypot(m[i], m[i + 1], m[i + 2]);
        if (!expected.delete(id) || Math.abs(r - spec.radius) > 0.001)
          throw Error("Copa duplicada o de radio incorrecto " + id);
        found.push(id);
      }
    });
  if (expected.size || found.length !== 8)
    throw Error("Faltan copas " + JSON.stringify([...expected.keys()]));
  return found;
}

export function checkRoofs(world, net, low) {
  const { x, z } = valeriano;
  const { check, samples, gaps, errors } = meshProbe(
    world,
    x - 135,
    x + 135,
    z - 135,
    z + 135,
  );
  for (const rows of Object.values(net.palmas.city.additions))
    for (const raw of rows) {
      const part = vilelaPart(raw);
      if (!part?.spots.length) continue;
      let top = -Infinity;
      for (let j = 1; j < raw.length; j += 2)
        top = Math.max(
          top,
          net.height(raw[j] / 10, raw[j + 1] / 10) + raw[0] / 10,
        );
      for (const [u, v] of part.spots) {
        const p = { x: x + u, z: z + v };
        check(p, top + (low ? 0 : 1.2375), low ? "azoteas" : "remates");
        check({ ...p, x: p.x + 0.83 }, top, "cubiertas");
      }
    }
  if (gaps.length || samples.cubiertas !== 45)
    throw Error(JSON.stringify({ gaps: gaps.slice(0, 3), samples }));
  return { samples, gaps, errors };
}

export function checkOrbit(world, net) {
  const x = Math.floor(valeriano.x),
    z = Math.floor(valeriano.z);
  const { check, samples, gaps, errors } = meshProbe(
    world,
    x - 36,
    x + 36,
    z - 36,
    z + 36,
  );
  // A tree stem can be the highest triangle above a paving sample.
  // Check flat footway faces there and verify the trunks separately.
  const test = (p, tag, h = 0) =>
    check(
      p,
      net.height(p.x, p.z) + h,
      tag,
      0.026,
      tag === "tiles" ? 0.09 : Infinity,
    );
  const reach = (p) => Math.hypot(p.x - valeriano.x, p.z - valeriano.z);
  const trees = [...world.trunks.values()]
    .flat()
    .filter((p) => !p.fixture && reach(p) < 34.3);
  if (trees.length !== 19)
    throw Error("Troncos de Valeriano " + JSON.stringify(trees));
  for (const p of trees) {
    if (reach(p) - p.radius < 30.47 && reach(p) + p.radius > 19.83)
      throw Error("Árbol en la vía");
    if (!cars.every((_, i) => trunkContact(vehicle(i, { ...p, yaw: 0 }), p)))
      throw Error("Árbol sin contacto");
  }
  for (let i = 0; i < 720; i++) {
    for (let j = 0; j <= 20; j++)
      test(ringPoint((i * Math.PI) / 360, 20.13 + 0.5 * j), "ring");
  }
  for (const w of outerWalks) {
    for (let i = 0; i < w.count * 3; i++) {
      const t = (i + 0.5) / (3 * w.count);
      test(w.section(t, 0.097), "kerb", 0.145);
      for (let j = 0; j < 7; j++) {
        const s = (j + 0.5) / 7;
        test(
          w.section(t, 0.27 + s * (w.width - 0.27)),
          "tiles",
          0.136 + 0.009 * s,
        );
      }
    }
  }
  for (const arc of marginArcs)
    for (let i = 0; i <= 30; i++)
      test(
        ringPoint(
          ((arc.start + ((arc.end - arc.start) * i) / 30) * Math.PI) / 180,
          arc.radius,
        ),
        "margin",
      );
  if (gaps.length)
    throw Error(JSON.stringify({ samples, errors, gaps: gaps.slice(0, 2) }));
  return { samples, errors, gaps, trees: trees.length };
}
export function checkLamps(view, actors, name, rain) {
  const a = actors.find((a) => a.slot === 1);
  const model = view.actors[1];
  const signals = {};
  for (const node of model.children) {
    const m = node.material;
    if (m?.name === "left" || m?.name === "right")
      signals[m.name] = m.emissiveIntensity;
  }
  const [phase, indicator, missed] =
    name === "paseoOrbitWait"
      ? ["inside", 1, 0]
      : name === "paseoOrbitBack"
        ? rain
          ? ["out", 1, 0]
          : ["inside", 0, 1]
        : ["in", -1, 0];
  const live = {
    phase: a?.orbit?.phase,
    indicator: a?.indicator,
    missed: a?.orbit?.missed,
    signals,
  };
  if (
    !model.visible ||
    !a?.orbit ||
    live.phase !== phase ||
    live.indicator !== indicator ||
    live.missed !== missed ||
    signals.left !== (indicator === -1 ? 4 : 0) ||
    signals.right !== (indicator === 1 ? 4 : 0)
  )
    throw Error("Intermitentes de la glorieta " + JSON.stringify(live));
  return live;
}
