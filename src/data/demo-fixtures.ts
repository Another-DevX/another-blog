// Synthetic numerical fixtures for scientific-infrastructure-demo.mdx (draft: true).
// Used solely to verify interactive visualization components.

export const demoTime = Array.from({ length: 160 }, (_, i) => i * 0.05);
export const demoUnderdamped = demoTime.map((t) => Math.exp(-0.25 * t) * Math.cos(2.0 * t));
export const demoEnergy = demoTime.map((t) => Math.max(1e-4, 0.5 * Math.exp(-0.5 * t)));
export const demoVel = demoTime.map(
  (t) => Math.exp(-0.25 * t) * (-0.25 * Math.cos(2.0 * t) - 2.0 * Math.sin(2.0 * t))
);

export const lorenz = (() => {
  const n = 900;
  const dt = 0.01;
  const x = new Array<number>(n);
  const y = new Array<number>(n);
  const z = new Array<number>(n);
  const t = new Array<number>(n);
  let cx = 1;
  let cy = 1;
  let cz = 1;
  for (let i = 0; i < n; i++) {
    t[i] = i * dt;
    x[i] = cx;
    y[i] = cy;
    z[i] = cz;
    const dx = 10 * (cy - cx);
    const dy = cx * (28 - cz) - cy;
    const dz = cx * cy - (8 / 3) * cz;
    cx += dx * dt;
    cy += dy * dt;
    cz += dz * dt;
  }
  return { t, x, y, z };
})();

export const scatterData = (() => {
  const n = 3000;
  const x = new Array<number>(n);
  const y = new Array<number>(n);
  const values = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const theta = i * 0.1375;
    const r = Math.sqrt(i / n) * 4;
    x[i] = r * Math.cos(theta) + 0.15 * Math.sin(i * 0.7);
    y[i] = r * Math.sin(theta) + 0.15 * Math.cos(i * 0.5);
    values[i] = Math.exp(-0.25 * (x[i] * x[i] + y[i] * y[i]));
  }
  return { x, y, values };
})();

export const heatmapData = (() => {
  const width = 48;
  const height = 48;
  const values = new Array<number>(width * height);
  for (let j = 0; j < height; j++) {
    const py = -2 + (4 * j) / (height - 1);
    for (let i = 0; i < width; i++) {
      const px = -2 + (4 * i) / (width - 1);
      values[j * width + i] =
        Math.cos(px * 1.6) * Math.cos(py * 1.6) * Math.exp(-0.2 * (px * px + py * py));
    }
  }
  return { width, height, xMin: -2, xMax: 2, yMin: -2, yMax: 2, values };
})();
