// Axes of the streets at ground level as the simulator draws them, for
// geo/towns.py: x and z of both ends and half the width, in decimetres.
// Usage: node --import tsx tools/axes.mjs > axes.bin
process.env.JD_PLAIN = "1";
const { net } = await import("../tests/network-fixture.ts");
const { width } = await import("../core/network.ts");
const rows = [];
for (let i = 1; i <= net.edges.length / 3; i++) {
  const r = net.way(i),
    { a, b } = net.segment(i);
  // Not the tracks nor what goes over a bridge or through a tunnel.
  if (r[8] || r[3] === 15) continue;
  rows.push(a.x * 10, a.z * 10, b.x * 10, b.z * 10, width(r) * 5);
}
process.stdout.write(Buffer.from(Float32Array.from(rows).buffer));
