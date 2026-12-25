import { relativeAir } from "../../core/wind.ts";
import type { Scan } from "../../core/proximity.ts";
import type { Participant } from "../../core/traffic.ts";
import { cars, type Vehicle, type Input } from "../../core/vehicle.ts";
import { clamp, rng } from "../../core/network.ts";

// All samples are synthesized locally. Filters and levels model a closed cabin.
export class Engine {
  ctx?: AudioContext;
  master!: GainNode;
  output!: BiquadFilterNode;
  motor!: OscillatorNode;
  bass!: OscillatorNode;
  motorLevel!: GainNode;
  starter!: OscillatorNode;
  crankLevel!: GainNode;
  load!: BiquadFilterNode;
  rumble!: GainNode;
  suspension!: GainNode;
  wind!: GainNode;
  windPan!: StereoPannerNode;
  spray!: GainNode;
  scrub!: GainNode;
  passing!: GainNode;
  pan!: StereoPannerNode;
  busPan!: StereoPannerNode;
  busMotor!: GainNode;
  valve!: GainNode;
  diesel!: OscillatorNode;
  buffer!: AudioBuffer;
  ev = false;
  cylinders = 4;
  lastGear?: number;
  private ping!: GainNode;
  private pingPan!: StereoPannerNode;
  private pingStart = 0;
  constructor(enabled: boolean, index: number) {
    if (!enabled || !window.AudioContext) return;
    const ctx = (this.ctx = new AudioContext()),
      rand = rng(3911);
    this.ev = cars[index].ev;
    this.cylinders = [2, 3].includes(index)
      ? 3
      : [6, 7, 11].includes(index)
        ? 6
        : 4;
    this.master = ctx.createGain();
    this.master.gain.value = 0.65;
    this.output = ctx.createBiquadFilter();
    this.output.type = "lowpass";
    this.output.Q.value = 0.3;
    const guard = ctx.createDynamicsCompressor();
    guard.threshold.value = -12;
    guard.ratio.value = 5;
    this.master.connect(this.output).connect(guard).connect(ctx.destination);
    this.buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = this.buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
    const noise = (hz: number, q: number, dest: AudioNode = this.master) => {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      source.buffer = this.buffer;
      source.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = hz;
      filter.Q.value = q;
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(dest);
      source.start(0, rand() * 2.9);
      return gain;
    };
    this.suspension = noise(65, 1.45);
    this.rumble = noise(108, 0.92);
    this.windPan = ctx.createStereoPanner();
    this.windPan.connect(this.master);
    this.wind = noise(730, 0.74, this.windPan);
    this.spray = noise(3700, 0.58);
    this.scrub = noise(1260, 6.6);
    this.pan = ctx.createStereoPanner();
    this.pan.connect(this.master);
    this.passing = noise(396, 0.82, this.pan);
    this.busPan = ctx.createStereoPanner();
    this.busPan.connect(this.master);
    this.valve = noise(1750, 0.62, this.busPan);
    this.busMotor = ctx.createGain();
    this.busMotor.gain.value = 0;
    this.diesel = ctx.createOscillator();
    this.diesel.setPeriodicWave(
      ctx.createPeriodicWave(
        new Float32Array(10),
        new Float32Array([
          0, 0.6, 0.87, 0.44, 0.28, 0.09, 0.19, 0.04, 0.06, 0.02,
        ]),
      ),
    );
    this.diesel.connect(this.busMotor).connect(this.busPan);
    this.diesel.start();
    this.motor = ctx.createOscillator();
    this.bass = ctx.createOscillator();
    const sine = this.ev
      ? [0, 1, 0.09, 0.04]
      : [0, 0.62, 1, 0.54, 0.24, 0.31, 0.14, 0.08, 0.063, 0.042, 0.03];
    this.motor.setPeriodicWave(
      ctx.createPeriodicWave(
        new Float32Array(sine.length),
        new Float32Array(sine),
      ),
    );
    this.bass.type = "sine";
    this.load = ctx.createBiquadFilter();
    this.load.type = "lowpass";
    this.load.Q.value = 1.1;
    this.motorLevel = ctx.createGain();
    this.motorLevel.gain.value = 0;
    this.motor.connect(this.load);
    const low = ctx.createGain();
    low.gain.value = 0.32;
    this.bass.connect(low).connect(this.load);
    this.load.connect(this.motorLevel).connect(this.master);
    const radar = ctx.createOscillator();
    radar.frequency.value = 1040;
    this.ping = ctx.createGain();
    this.ping.gain.value = 0;
    this.pingPan = ctx.createStereoPanner();
    radar.connect(this.ping).connect(this.pingPan).connect(this.master);
    radar.start();
    this.starter = ctx.createOscillator();
    this.starter.type = "triangle";
    this.crankLevel = ctx.createGain();
    this.crankLevel.gain.value = 0;
    this.starter.connect(this.crankLevel).connect(this.master);
    this.starter.start();
    this.motor.start();
    this.bass.start();
  }
  tick(
    c: Vehicle,
    u: Input,
    rain: boolean,
    cabin: boolean,
    actors: Participant[],
    scan?: Scan,
    wind?: { x: number; z: number },
  ) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime,
      speed = Math.abs(c.v),
      bite = clamp((c.clutch?.watts ?? 0) / 4500, 0, 1),
      load = Math.max(u.gas * (1 - u.clutch), bite * 0.39);
    const smooth = (p: AudioParam, target: number, t = 0.063) =>
      p.setTargetAtTime(target, now, t);
    smooth(this.master.gain, cabin ? 0.415 : 0.65, 0.14);
    smooth(this.output.frequency, cabin ? 1740 : 7800, 0.18);
    const range = scan?.nearest ?? Infinity;
    if (!Number.isFinite(range)) this.pingStart = now - 1;
    else if (now - this.pingStart >= 0.14 + 0.27 * range) this.pingStart = now;
    smooth(this.pingPan.pan, (scan?.pan ?? 0) * 0.77, 0.035);
    smooth(
      this.ping.gain,
      Number.isFinite(range) && (range <= 0.35 || now - this.pingStart < 0.1)
        ? 0.13
        : 0,
      0.009,
    );
    const draw = c.starter.amps;
    smooth(this.starter.frequency, 83 + c.rpm * 0.91, 0.017);
    smooth(
      this.crankLevel.gain,
      draw > 0 ? 0.089 + Math.min(0.095, draw * 0.00042) : 0,
      0.013,
    );
    const base = this.ev
      ? 235 + c.rpm * 0.113
      : Math.max(18, (c.rpm * this.cylinders) / 120);
    const pulse = 1 + 0.003 * Math.sin(now * 24) + 0.002 * Math.sin(now * 13);
    smooth(this.motor.frequency, base * pulse, 0.033);
    smooth(
      this.bass.frequency,
      this.ev ? base * 0.36 : Math.max(26, base * 0.5),
      0.05,
    );
    smooth(this.load.frequency, this.ev ? 1900 : 171 + base * 2.7 + load * 481);
    smooth(
      this.motorLevel.gain,
      c.starter.firing
        ? 0.12
        : !c.on
          ? 0
          : this.ev
            ? Math.min(0.039, speed * 0.002 + load * 0.019)
            : (0.084 + 0.123 * load) * (c.changeTime > 0.12 ? 0.58 : 1),
    );
    const roughness =
      c.tyres?.reduce((sum, w) => sum + (w.rumble ?? 0), 0) / 4 || 0;
    smooth(
      this.rumble.gain,
      0.086 * bite +
        clamp(speed * (0.014 + roughness * 0.019), 0, 0.33 + 0.13 * roughness),
    );
    const hit = c.tyres?.reduce((sum, w) => sum + (w.thump ?? 0), 0) ?? 0;
    smooth(this.suspension.gain, Math.min(0.65, hit * 0.32), 0.015);
    const airflow =
      wind && (wind.x || wind.z) ? relativeAir(c, wind) : undefined;
    smooth(
      this.windPan.pan,
      airflow ? -0.72 * Math.tanh(airflow.across / 12) : 0,
      0.18,
    );
    smooth(
      this.wind.gain,
      clamp(
        (airflow
          ? airflow.along ** 2 + 1.6 * airflow.across ** 2
          : speed * speed) * 0.000087,
        0,
        0.17,
      ),
      0.22,
    );
    const splash = c.tyres.reduce((sum, w) => sum + (w.waterDrag ?? 0), 0);
    smooth(
      this.spray.gain,
      rain
        ? 0.015 +
            Math.min(0.069, speed * 0.0027) +
            Math.min(0.117, splash * 0.0019)
        : 0,
      0.093,
    );
    const slip = Math.max(0, ...(c.tyres || []).map((t) => Math.abs(t.slip)));
    smooth(
      this.scrub.gain,
      clamp((slip - 0.062) * 0.19 + Math.abs(c.side) * 0.034, 0, 0.14) *
        Math.min(speed / 5, 1),
    );
    let nearestBus = 68,
      thrum = 0,
      air = 0,
      busBalance = 0;
    let nearest = 45,
      balance = 0;
    for (const a of actors) {
      const x = a.x - c.x,
        z = a.z - c.z,
        range = Math.hypot(x, z);
      if (a.bus !== undefined && range < nearestBus) {
        nearestBus = range;
        busBalance =
          (z * Math.cos(c.yaw) - x * Math.sin(c.yaw)) / Math.max(0.5, range);
        const weight = (1 - nearestBus / 68) ** 3;
        const radial =
          ((a.v * Math.cos(a.yaw) - c.v * Math.cos(c.yaw)) * x +
            (a.v * Math.sin(a.yaw) - c.v * Math.sin(c.yaw)) * z) /
          Math.max(range, 0.1);
        const hz =
          (35 + Math.min(a.v * 6, 39)) / (1 + clamp(radial / 343, -0.18, 0.18));
        smooth(this.diesel.frequency, hz, 0.09);
        thrum = (0.11 + 0.15 * Math.min(a.v / 6, 1)) * weight;
        air = 0.61 * weight * 4 * a.doors * (1 - a.doors);
      }
      if (range < nearest && (a.bus === undefined || a.v > 0.25)) {
        nearest = range;
        balance =
          (z * Math.cos(c.yaw) - x * Math.sin(c.yaw)) / Math.max(0.5, range);
      }
    }
    smooth(this.busPan.pan, clamp(busBalance, -1, 1));
    smooth(this.busMotor.gain, thrum, 0.14);
    smooth(this.valve.gain, air, 0.042);
    smooth(this.passing.gain, 0.23 * (1 - nearest / 45) ** 4, 0.11);
    smooth(this.pan.pan, clamp(balance, -1, 1));
    if (this.lastGear !== undefined && c.gear !== this.lastGear)
      this.click(148, 0.093);
    this.lastGear = c.gear;
  }
  click(freq: number, d = 0.043) {
    const c = this.ctx;
    if (!c) return;
    const s = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.buffer;
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 1.7;
    g.gain.setValueAtTime(0.32, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d);
    s.connect(filter).connect(g).connect(this.master);
    s.start();
    s.stop(c.currentTime + d);
  }
  // The horn of another car, higher or lower according to its model.
  horn(car: number, metres: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const base = 330 + ((car * 37) % 11) * 14,
      loud = 0.16 / (1 + metres / 9);
    for (const [from, length] of car % 3
      ? [[0, 0.42]]
      : [
          [0, 0.16],
          [0.26, 0.3],
        ])
      for (const tone of [base, base * 1.26]) {
        const o = ctx.createOscillator(),
          g = ctx.createGain(),
          at = ctx.currentTime + from;
        o.type = "sawtooth";
        o.frequency.value = tone;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(loud, at + 0.02);
        g.gain.setValueAtTime(loud, at + length - 0.05);
        g.gain.linearRampToValueAtTime(0, at + length);
        o.connect(g).connect(this.master);
        o.start(at);
        o.stop(at + length);
      }
  }
  beep(freq: number, d = 0.06) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (freq === 860) {
      this.click(1060);
      return;
    }
    for (const tone of [freq, freq * 1.21]) {
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = tone;
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.145, ctx.currentTime + 0.012);
      g.gain.setValueAtTime(0.145, ctx.currentTime + Math.max(0.02, d - 0.07));
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
      o.connect(g).connect(this.master);
      o.start();
      o.stop(ctx.currentTime + d);
    }
  }
  close() {
    this.ctx?.close().catch(() => {});
    window.speechSynthesis?.cancel();
  }
}
