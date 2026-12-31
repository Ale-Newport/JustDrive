// Nominal quarter-car constants. Loading changes sprung mass and
// equilibrium travel but does not fit stiffer tyres, springs or dampers.
export const radialRate = 580;
export const wheelMass = (curbCorner: number) =>
  Math.min(62, Math.max(28, 17 + 0.065 * curbCorner));
export const rideRate = (front: boolean) => (front ? 9.5 : 10.1);
export const barRatio = (front: boolean) => (front ? 0.26 : 0.17);
const limit = 0.084;
const secondary = 1050;
export const stopForce = (travel: number) =>
  Math.sign(travel) * Math.max(0, Math.abs(travel) - limit) * secondary;

export function staticTravel(curb: number, loaded: number, front: boolean) {
  const extra = (loaded - curb) * 9.81;
  const rate = rideRate(front) ** 2;
  const demand = extra / (curb - wheelMass(curb));
  const primary = Math.min(limit, Math.abs(demand) / rate);
  const beyond =
    Math.max(0, Math.abs(demand) - limit * rate) / (rate + secondary);
  const spring = Math.sign(demand) * (primary + beyond);
  return { spring, drop: spring + extra / (curb * radialRate) };
}
