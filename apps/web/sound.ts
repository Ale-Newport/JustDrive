export class Engine {
  ctx?: AudioContext;
  source?: OscillatorNode;
  volume?: GainNode;
  wind?: GainNode;
  constructor(enabled: boolean) {
    if (!enabled || !window.AudioContext) return;
    const ctx = (this.ctx = new AudioContext()),
      osc = (this.source = ctx.createOscillator()),
      gain = (this.volume = ctx.createGain()),
      filter = ctx.createBiquadFilter();
    filter.frequency.value = 290;
    gain.gain.value = 0;
    osc.type = "sawtooth";
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(),
      wind = (this.wind = ctx.createGain());
    noise.buffer = buffer;
    noise.loop = true;
    wind.gain.value = 0;
    noise.connect(wind).connect(ctx.destination);
    noise.start();
  }
  tick(rpm: number, v: number, gas: number, rain: boolean) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.source!.frequency.setTargetAtTime(rpm / 30, now, 0.04);
    this.volume!.gain.setTargetAtTime(rpm ? 0.035 + 0.064 * gas : 0, now, 0.08);
    this.wind!.gain.setTargetAtTime(
      0.0006 * Math.abs(v) + (rain ? 0.023 : 0),
      now,
      0.1,
    );
  }
  beep(freq: number, d = 0.06) {
    if (!this.ctx) return;
    const ctx = this.ctx,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.095;
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + d);
  }
  close() {
    this.ctx?.close().catch(() => {});
    window.speechSynthesis?.cancel();
  }
}
