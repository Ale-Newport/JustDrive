import { clamp } from "./network.ts";
export const controls = {
  steer: "Dirección",
  gas: "Acelerador",
  brake: "Freno",
  clutch: "Embrague",
  hand: "Freno de mano",
  gear1: "1ª",
  gear2: "2ª",
  gear3: "3ª",
  gear4: "4ª",
  gear5: "5ª",
  gear6: "6ª",
  reverse: "Marcha atrás",
  up: "Subir marcha",
  down: "Bajar marcha",
  camera: "Cambiar cámara",
  teacher: "Freno del instructor",
};
export type Binding = {
  device: string;
  axis: boolean;
  input: number;
  rest: number;
  end: number;
  dead: number;
  curve: number;
};
export type Bindings = Partial<Record<keyof typeof controls, Binding>>;
type Pad = Pick<Gamepad, "id" | "buttons" | "axes">;
export function readControl(b: Binding, devices: Pad[], signed = false) {
  const device = devices.find((d) => d.id === b.device);
  if (!device) return 0;
  const raw = b.axis ? device.axes[b.input] : device.buttons[b.input]?.value;
  if (!Number.isFinite(raw) || Math.abs(b.end - b.rest) < 0.02) return 0;
  const v = clamp((raw - b.rest) / (b.end - b.rest), signed ? -1 : 0, 1);
  return (
    Math.sign(v) *
    Math.pow(clamp((Math.abs(v) - b.dead) / (1 - b.dead), 0, 1), b.curve)
  );
}
export function hShift(bindings: Bindings, pads: Pad[]) {
  let engaged: number | undefined;
  for (const [index, name] of (
    ["reverse", "gear1", "gear2", "gear3", "gear4", "gear5", "gear6"] as const
  ).entries()) {
    const b = bindings[name];
    if (!b || !pads.some((p) => p.id === b.device)) continue;
    if (engaged === undefined) engaged = 0;
    if (readControl(b, pads) > 0.6) {
      if (engaged !== 0) return 0;
      engaged = index || -1;
    }
  }
  return engaged;
}
