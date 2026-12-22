import type { Vehicle } from "../../core/vehicle.ts";

// Retain the first 2.5 seconds at the physical tick rate even on a slow GPU.
export class StartPlot {
  private samples: [number, number][] = [];
  private ctx: CanvasRenderingContext2D;
  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
  }
  tick(c: Vehicle) {
    if ((c.starter.active || c.on) && this.samples.length < 300)
      this.samples.push([c.rpm, c.starter.volts]);
  }
  draw() {
    const g = this.ctx;
    g.clearRect(0, 0, 600, 94);
    g.fillStyle = "#a5bbd424";
    for (let x = 0; x <= 600; x += 120) g.fillRect(x, 0, 2, 94);
    for (let y = 5; y < 94; y += 21) g.fillRect(0, y, 600, 2);
    for (const k of [1, 0]) {
      g.strokeStyle = k ? "#ffcb39" : "#6ff1c7";
      g.lineWidth = 3.5;
      g.beginPath();
      this.samples.forEach(([rpm, volts], i) => {
        const y = k ? 6 + (15 - volts) * 11 : 89 - rpm * 0.057;
        g.lineTo(i * 2, Math.max(2, Math.min(91, y)));
      });
      g.stroke();
    }
  }
}
