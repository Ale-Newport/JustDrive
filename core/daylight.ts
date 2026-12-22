import grid from "./sun-grid.json";
import type { Point } from "./network.ts";
// Resolve the departure in the Canarian time zone even
// when the simulator is running on a machine outside Atlantic/Canary.
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Atlantic/Canary",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
});
function local(t: number) {
  const values = Object.fromEntries(
    clock.formatToParts(t).map((p) => [p.type, p.value]),
  );
  return {
    date: values.year + "-" + values.month + "-" + values.day,
    hour: Number(values.hour),
  };
}
export function localDate(t = Date.now()) {
  return local(t).date;
}
export function validDate(day: string) {
  return (
    /^20\d\d-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  );
}
// Third-order fit to EPSG:4083 over the island. Only used for solar angles.
export function coordinates(p: Point) {
  const a = (p.x - 30000) / 30000,
    b = (p.z - 30000) / 30000;
  const terms = [
    1,
    b,
    b * b,
    b * b * b,
    a,
    a * b,
    a * b * b,
    a * a,
    a * a * b,
    a * a * a,
  ];
  const [latitude, longitude, east] = grid.map((row) =>
    row.reduce((sum, c, i) => sum + c * terms[i], 0),
  );
  return { latitude, longitude, east };
}
export function sunlight(
  date: string,
  hour: number,
  minute = 0,
  point: Point = { x: 45837.8, z: 11273.2 },
) {
  if (!validDate(date)) date = localDate();
  const midnight = Date.parse(date);
  const localHour = Math.max(0, Math.min(23, Math.trunc(hour) || 0));
  minute = Math.max(0, Math.min(59, Math.trunc(minute) || 0));
  const utc = midnight + localHour * 3600000 + minute * 60000;
  // First occurrence in autumn. Roll the missing spring hour forward.
  const summer = local(utc - 3600000);
  const timestamp =
    summer.date === date && summer.hour === localHour ? utc - 3600000 : utc;
  return solarAt(timestamp, point);
}

// Advance on the UTC timeline. Re-resolving a local hour at every step
// would jump backwards in autumn and lose an hour on the spring boundary.
export const solarRates = [0, 1, 10, 60] as const;
export function solarTimestamp(start: number, elapsed: number, mode: number) {
  return start + Math.round(1000 * elapsed * (solarRates[mode] ?? 0));
}
export function solarAt(
  timestamp: number,
  point: Point = { x: 45837.8, z: 11273.2 },
) {
  const resolved = local(timestamp),
    utcHour = (timestamp % 86400000) / 3600000,
    utc = new Date(timestamp),
    minute = utc.getUTCMinutes();
  const year = utc.getUTCFullYear(),
    begin = Date.UTC(year, 0, 1);
  // NOAA General Solar Position Calculations. Unit vector in the scene's
  // east, up, south basis, rotated to the local projected grid.
  const { latitude, longitude: lon, east } = coordinates(point);
  const rad = Math.PI / 180,
    lat = latitude * rad;
  const g =
    (2 * Math.PI * (timestamp - begin - 43200000)) /
    (Date.UTC(year + 1, 0, 1) - begin);
  const { sin, cos } = Math;
  const eq =
    229.18 *
    (0.000075 +
      0.001868 * cos(g) -
      0.032077 * sin(g) -
      0.014615 * cos(2 * g) -
      0.040849 * sin(2 * g));
  const dec =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g);
  const h = (15 * (utcHour - 12) + eq / 4 + lon) * rad;
  const e = -sin(h) * cos(dec);
  const y = sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h);
  const south = sin(lat) * cos(dec) * cos(h) - cos(lat) * sin(dec);
  const x = e * cos(east) - south * sin(east),
    z = e * sin(east) + south * cos(east);
  const altitude = Math.asin(y) / rad;
  return {
    ...resolved,
    minute,
    timestamp,
    x,
    y,
    z,
    altitude,
    dipped: altitude < 2,
  };
}
export function timeLabel(t: { hour: number; minute: number }) {
  return [t.hour, t.minute].map((n) => String(n).padStart(2, "0")).join(":");
}
// Select the low sun just above the mathematical horizon. This is a
// lighting preset, not a local almanac or a terrain visibility test.
export function lowSun(date: string, dusk: boolean, point: Point) {
  let a = dusk ? 15 * 60 : 4 * 60,
    b = dusk ? 23 * 60 : 11 * 60;
  while (b - a > 1) {
    const t = Math.floor((a + b) / 2);
    const sun = sunlight(date, Math.floor(t / 60), t % 60, point);
    if (sun.altitude > 1.5 === dusk) a = t;
    else b = t;
  }
  return { hour: Math.floor(b / 60), minute: b % 60 };
}
