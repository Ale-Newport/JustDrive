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
  leftTurn: "Intermitente izquierdo",
  rightTurn: "Intermitente derecho",
  teacher: "Freno del instructor",
};
export type Binding = {
  device: string;
  axis: boolean;
  input: number;
  rest: number;
  end: number;
  left?: number;
  direct?: boolean;
  dead: number;
  curve: number;
};
export type Bindings = Partial<Record<keyof typeof controls, Binding>>;
type Pad = Pick<Gamepad, "id" | "buttons" | "axes"> & { index?: number };
export function readControl(b: Binding, devices: Pad[], signed = false) {
  const device = devices.find((d) => d.id === b.device);
  if (!device) return 0;
  const raw = b.axis ? device.axes[b.input] : device.buttons[b.input]?.value;
  if (
    !Number.isFinite(raw) ||
    ![b.rest, b.end, b.dead, b.curve].every(Number.isFinite) ||
    b.dead < 0 ||
    b.dead >= 1 ||
    b.curve <= 0 ||
    Math.abs(b.end - b.rest) < 0.02
  )
    return 0;
  const delta = raw - b.rest,
    right = b.end - b.rest;
  const scale =
    signed && delta * right < 0 && b.left !== undefined && validStops(b)
      ? b.rest - b.left
      : right;
  const v = clamp(delta / scale, signed ? -1 : 0, 1);
  return (
    Math.sign(v) *
    Math.pow(clamp((Math.abs(v) - b.dead) / (1 - b.dead), 0, 1), b.curve)
  );
}
export function validStops(b: Binding) {
  return (
    b.axis &&
    b.left !== undefined &&
    Math.abs(b.left - b.rest) >= 0.02 &&
    Math.abs(b.end - b.rest) >= 0.02 &&
    (b.end - b.rest) * (b.left - b.rest) < 0
  );
}

// A wheel is a position sensor. Require the physical axle to pass through
// centre once after connecting or returning control from another input.
export class WheelLink {
  mode: "assisted" | "disconnected" | "center" | "direct" = "assisted";
  private index?: number;
  read(binding: Binding | undefined, pads: Pad[], override: number) {
    if (override || !binding?.direct || !validStops(binding)) {
      this.mode = "assisted";
      return;
    }
    const pad = pads.find((p) => p.id === binding.device);
    if (!pad || !Number.isFinite(pad.axes[binding.input])) {
      this.mode = "disconnected";
      return;
    }
    const slot = pad.index;
    const value = readControl(binding, pads, true);
    if (this.mode !== "direct" || slot !== this.index) {
      const offset = pad.axes[binding.input] - binding.rest;
      const extent =
        offset * (binding.end - binding.rest) > 0 ? binding.end : binding.left!;
      if (Math.abs(offset / (extent - binding.rest)) > 0.045) {
        this.mode = "center";
        return;
      }
    }
    this.index = slot;
    this.mode = "direct";
    return value;
  }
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
