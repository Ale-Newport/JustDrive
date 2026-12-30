// The two canvas textures are independent. In High a single update of
// both transfers about 4 MB before mipmaps. Keep each deadline, but
// start the navigation refresh halfway through the instrument period.
const period = 0.08;

export class InstrumentClock {
  private nextPanel = 0;
  private nextMap = 0;
  panel = false;
  map = false;

  due(t: number, previous: number, reverse: boolean) {
    // At t=0 camera preparation and the first visible frame can show
    // different data. Also refresh immediately on a seek or cabin entry.
    const reset = previous < 0 || t < previous || t === 0;
    this.panel = reset || t >= this.nextPanel;
    this.map = !reverse && (reset || t >= this.nextMap);
    if (this.panel) this.nextPanel = t + period;
    if (reverse) this.nextMap = -Infinity;
    else if (this.map) {
      // A missed frame can make both due. Send both, then separate
      // their next uploads without leaving either texture stale.
      this.nextMap = t + (this.panel ? period / 2 : period);
    }
    return this;
  }
}
