import { bodyCenter, trafficModel } from "../../core/contact.ts";
import { type Pose } from "../../core/network.ts";
import {
  type Bay,
  type ParkingAttempt,
  local,
  offset,
} from "../../core/parking.ts";
import { type Vehicle, cars } from "../../core/vehicle.ts";

export function parkingPrompt(
  attempt: ParkingAttempt,
  c: Vehicle,
  hold: boolean,
) {
  if (attempt.done) return "Estacionamiento completado";
  if (attempt.touching) return "Contacto · Frena y comprueba el espacio";
  if (!c.on && !attempt.inside) return "Arranca el motor";
  if (!attempt.reverse && c.gear !== -1)
    return "Señaliza, observa y selecciona R";
  if (hold) return "Pulsa y suelta el freno de mano";
  if (attempt.inside) {
    if (attempt.reverse < 1) return "Practica al menos 1 m de marcha atrás";
    if (Math.abs(c.v) > 0.03) return "Frena suavemente";
    return attempt.held > 0 ? "Mantén el freno" : "Acciona el freno de mano";
  }
  if (Math.abs(c.v) > 1.6) return "Reduce la velocidad";
  if (attempt.along < -1.5 || attempt.behind < 0.26)
    return "Vigila el coche de atrás · Corrige hacia delante";
  if (attempt.curb < 0.06) return "Frena · Revisa el bordillo";
  if (c.gear !== -1) return "Ajusta la posición dentro del hueco";
  if (attempt.along > 7 || attempt.yaw > 0.18)
    return "Revisa la posición y los espejos";
  const spec = cars[c.index];
  const rear = attempt.right - (spec.base / 2) * Math.sin(attempt.yaw);
  const arc = (spec.base / Math.tan(spec.steer)) * (1 - Math.cos(attempt.yaw));
  if (
    attempt.yaw < -0.07 &&
    rear + arc + c.v * 0.67 * Math.sin(attempt.yaw) > -0.33
  )
    return "Gira a la izquierda · Vigila el bordillo";
  if (attempt.right < -0.5 && attempt.along > 1)
    return "Gira a la derecha · Vigila el frontal";
  return "Endereza y ajusta la distancia";
}

// Plan view in a frame fixed to the bay. The two tracks follow the outer
// rear corners at constant steering angle, not a pre-recorded target path.
export function parkingPlan(
  ctx: CanvasRenderingContext2D,
  bay: Bay,
  c: Vehicle,
  actors: Pose[],
  a: ParkingAttempt,
) {
  const scale = 19.5,
    green = "#60ebba",
    yellow = "#ffd45c";
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 208, 186);
  ctx.fillStyle = "#182435";
  ctx.fillRect(-11, -10, 20, 20);
  ctx.fillStyle = "#485463";
  ctx.fillRect(bay.width / 2, -10, 9, 20);
  ctx.fillStyle = "#a4b0ba";
  ctx.fillRect(bay.width / 2, -10, 0.12, 20);
  ctx.fillStyle = "#ffffff66";
  for (let i = -9; i < 11; i += 3)
    ctx.fillRect(-bay.width / 2 - 3.12, i, 0.09, 1.3);
  ctx.fillStyle = a.inside ? "#60ebba55" : "#60ebba20";
  ctx.fillRect(-bay.width / 2, -bay.length / 2, bay.width, bay.length);
  ctx.strokeStyle = green;
  ctx.lineWidth = 0.11;
  ctx.setLineDash([0.38, 0.24]);
  ctx.strokeRect(-bay.width / 2, -bay.length / 2, bay.width, bay.length);
  ctx.setLineDash([]);
  const paint = (pose: Pose, index: number, color: string) => {
    const { along, right } = local(pose, bay.center);
    if (Math.abs(along) > 12 || Math.abs(right) > 12) return;
    const { width: w, length: l } = cars[index];
    ctx.save();
    ctx.translate(right, -along);
    ctx.rotate(pose.yaw - bay.center.yaw);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -l / 2, w, l, 0.31);
    ctx.fill();
    ctx.fillStyle = "#102136bf";
    for (const j of [1, -1]) {
      ctx.beginPath();
      ctx.roundRect(
        -w * 0.42,
        l * (j === 1 ? 0.19 : -0.31),
        w * 0.84,
        l * 0.12,
        0.09,
      );
      ctx.fill();
    }
    ctx.fillStyle = "#fa6861";
    for (const j of [1, -1])
      ctx.fillRect(j * w * 0.31 - 0.16, l / 2 - 0.16, 0.32, 0.12);
    ctx.restore();
  };
  bay.parked.forEach((p) => paint(p, p.index, "#a9b5c3"));
  actors.forEach((p, i) => paint(p, trafficModel(i), "#fc9572"));
  const body = bodyCenter(c, cars[c.index]),
    spec = cars[c.index];
  if (c.gear === -1 && !a.done) {
    const axle = offset(body, -spec.base / 2, 0),
      k = Math.tan(c.wheel) / spec.base;
    ctx.lineWidth = 0.088;
    ctx.strokeStyle = yellow;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let j = 0; j <= 32; j++) {
        const d = -j * 0.14,
          theta = k * d;
        const center =
          Math.abs(k) < 1e-5
            ? offset(axle, d, 0)
            : offset(axle, Math.sin(theta) / k, (1 - Math.cos(theta)) / k);
        center.yaw += theta;
        const corner = offset(
          center,
          (spec.base - spec.length) / 2,
          (side * spec.width) / 2,
        );
        const { along, right } = local(corner, bay.center);
        ctx.lineTo(right, -along);
      }
      ctx.stroke();
    }
  }
  paint(body, c.index, a.touching ? "#ff8166" : a.inside ? green : yellow);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#efeff3";
  ctx.font = "600 22px system-ui";
  ctx.fillText(a.done ? "Completo" : "En línea", 14, 32);
  ctx.font = "500 20px system-ui";
  ctx.fillStyle = a.curb <= 0 ? "#ff8166" : "#ced9e4";
  ctx.fillText("Bordillo", 14, 298);
  ctx.fillText(Math.round(100 * a.curb) + " cm", 14, 326);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(((Math.abs(a.yaw) * 180) / Math.PI).toFixed(1) + "°", 14, 60);
  ctx.restore();
}
