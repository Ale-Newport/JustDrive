import type { Network } from "./network.ts";
import { hoyaBay, hoyaStation, offset, type Bay } from "./parking.ts";
import { cars, step, vehicle, type Vehicle } from "./vehicle.ts";
import { ignition } from "./starter.ts";

export function controlsSite(net: Network) {
  const bay = hoyaBay(net);
  if (bay) return { edge: bay.edge, t: 1 - hoyaStation / net.len(bay.edge) };
}

export const controlLabels = {
  lights: "Cruce",
  high: "Largas",
  fog: "Antiniebla",
  leftTurn: "Izquierda",
  rightTurn: "Derecha",
  hazard: "Emergencia",
  wiper: "Limpia",
  brake: "Freno",
};
export type Control = keyof typeof controlLabels;
export type Panel = {
  lights: boolean;
  high: boolean;
  fog: boolean;
  turn: number;
  wiper: boolean;
  brake: boolean;
};
const off: Panel = {
  lights: false,
  high: false,
  fog: false,
  turn: 0,
  wiper: false,
  brake: false,
};
const dipped = { ...off, lights: true };
export const actions: [Control, string, Panel][] = [
  ["lights", "Enciende las luces de cruce", dipped],
  ["high", "Compara las largas en parado", { ...dipped, high: true }],
  ["high", "Vuelve al cruce y observa el reflejo", dipped],
  ["fog", "Enciende el antiniebla delantero", { ...dipped, fog: true }],
  ["fog", "Apaga el antiniebla", dipped],
  ["leftTurn", "Señala a la izquierda", { ...dipped, turn: -1 }],
  ["rightTurn", "Cambia al intermitente derecho", { ...dipped, turn: 1 }],
  ["hazard", "Activa las luces de emergencia", { ...dipped, turn: 2 }],
  ["hazard", "Desactiva la emergencia", dipped],
  ["wiper", "Activa el limpiaparabrisas", { ...dipped, wiper: true }],
  ["wiper", "Para el limpiaparabrisas", dipped],
  ["brake", "Mantén pisado el freno de servicio", { ...dipped, brake: true }],
  ["brake", "Suelta el freno de servicio", dipped],
  ["lights", "Apaga las luces de cruce", off],
];
export const success = "Mandos comprobados · Coche en P";
export const duration = 1.55;
export const tourEnd = actions.length * duration + 2;
export type ControlsAttempt = {
  count: number;
  seconds: number[];
  done: boolean;
};
export const active = (state: Panel, key: Control) =>
  key === "leftTurn"
    ? state.turn === -1
    : key === "rightTurn"
      ? state.turn === 1
      : key === "hazard"
        ? state.turn === 2
        : state[key];

export class ControlsLesson {
  car: Vehicle;
  attempt: ControlsAttempt = {
    count: 0,
    seconds: actions.map(() => 0),
    done: false,
  };
  constructor(bay: Bay) {
    const s = cars[0];
    const c = (this.car = vehicle(
      0,
      offset(bay.center, (s.staticFront - 0.5) * s.base, 0),
    ));
    c.gear = 0;
    c.park = true;
    ignition(c, s, 0);
  }
  demo(t: number) {
    const n = Math.floor((t - 0.8) / duration);
    return actions[n]?.[2] ?? off;
  }
  // Recover from a wrong switch in place, even when a secondary light
  // has also switched on dipped beams or the user cancelled all lights.
  next(state: Panel): Control | undefined {
    const goal = actions[this.attempt.count]?.[2];
    if (!goal) return;
    for (const key of ["lights", "high", "fog", "wiper", "brake"] as const)
      if (state[key] !== goal[key]) return key;
    if (state.turn !== goal.turn) {
      const turn = goal.turn || state.turn;
      return turn === -1 ? "leftTurn" : turn === 1 ? "rightTurn" : "hazard";
    }
  }
  check(state: Panel) {
    const a = this.attempt,
      n = a.count,
      c = this.car;
    if (a.done) return;
    if (
      this.next(state) ||
      !c.park ||
      c.on ||
      !c.electrical.available ||
      Math.abs(c.v) > 0.01
    ) {
      a.seconds[n] = 0;
      return;
    }
    a.seconds[n] += step;
    if (a.seconds[n] >= (actions[n][2].turn ? 1 : 0.65)) {
      a.count++;
      a.done = a.count === actions.length;
    }
  }
  prompt(state: Panel, keys: Record<Control, string>, tourTime?: number) {
    if (this.attempt.done) return success;
    if (!this.car.electrical.available)
      return "Sin batería auxiliar · Reinicia el ejercicio";
    const n =
      tourTime === undefined
        ? this.attempt.count
        : Math.max(
            0,
            Math.min(
              actions.length - 1,
              Math.floor((tourTime - 0.8) / duration),
            ),
          );
    const [key, title] = actions[n];
    const next = tourTime === undefined ? this.next(state) : key;
    const label =
      next && next !== key
        ? (active(state, next) ? "Desactiva " : "Activa ") + controlLabels[next]
        : title;
    return (
      n +
      1 +
      "/" +
      actions.length +
      " · " +
      label +
      " · " +
      (next ? keys[next].replace("Key", "") : "Mantén")
    );
  }
}
