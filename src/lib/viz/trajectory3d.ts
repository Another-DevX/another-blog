import type { NumericArray } from './types.ts';
import type { VizTheme } from './theme.ts';

export interface Camera3D {
  yaw: number;
  pitch: number;
  distance: number;
  fov: number;
  target: [number, number, number];
}

export interface Trajectory3DOptions {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr?: number;
  x: NumericArray;
  y: NumericArray;
  z: NumericArray;
  currentIndex: number;
  camera: Camera3D;
  theme: VizTheme;
  color?: string;
  trailLength?: number;
  axisLabels?: [string, string, string];
}

export function projectPoint3D(
  px: number,
  py: number,
  pz: number,
  camera: Camera3D,
  width: number,
  height: number
): { x: number; y: number; depth: number; visible: boolean } {
  const { yaw, pitch, distance, fov, target } = camera;

  // Translate relative to target
  const dx = px - target[0];
  const dy = py - target[1];
  const dz = pz - target[2];

  // Rotate around Y axis (yaw)
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const x1 = dx * cosYaw - dz * sinYaw;
  const z1 = dx * sinYaw + dz * cosYaw;
  const y1 = dy;

  // Rotate around X axis (pitch)
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const y2 = y1 * cosPitch - z1 * sinPitch;
  const z2 = y1 * sinPitch + z1 * cosPitch;

  // Translate camera distance along Z
  const zCam = z2 + distance;
  if (zCam <= 0.1) {
    return { x: width / 2, y: height / 2, depth: zCam, visible: false };
  }

  const f = (height / 2) / Math.tan((fov * Math.PI) / 360);
  const screenX = width / 2 + (x1 * f) / zCam;
  const screenY = height / 2 - (y2 * f) / zCam;

  return {
    x: screenX,
    y: screenY,
    depth: zCam,
    visible: true,
  };
}

export function renderTrajectory3D(opts: Trajectory3DOptions): void {
  const {
    canvas,
    width,
    height,
    dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    x,
    y,
    z,
    currentIndex,
    camera,
    theme,
    color = theme.accent,
    trailLength = 500,
    axisLabels = ['X', 'Y', 'Z'],
  } = opts;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = theme.surface;
  ctx.fillRect(0, 0, width, height);

  const len = Math.min(x.length, y.length, z.length);
  if (len === 0) {
    ctx.restore();
    return;
  }

  // Draw 3D coordinate axes box / triad
  const boxMin = -2;
  const boxMax = 2;
  const corners = [
    [boxMin, boxMin, boxMin],
    [boxMax, boxMin, boxMin],
    [boxMin, boxMax, boxMin],
    [boxMin, boxMin, boxMax],
  ];

  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 2]);

  // Origin axis lines
  const o = projectPoint3D(0, 0, 0, camera, width, height);
  const xAxisEnd = projectPoint3D(boxMax, 0, 0, camera, width, height);
  const yAxisEnd = projectPoint3D(0, boxMax, 0, camera, width, height);
  const zAxisEnd = projectPoint3D(0, 0, boxMax, camera, width, height);

  if (o.visible && xAxisEnd.visible) {
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(xAxisEnd.x, xAxisEnd.y);
    ctx.stroke();
    ctx.fillStyle = theme.text;
    ctx.font = `11px ${theme.fontSans}`;
    ctx.fillText(axisLabels[0], xAxisEnd.x + 4, xAxisEnd.y);
  }
  if (o.visible && yAxisEnd.visible) {
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(yAxisEnd.x, yAxisEnd.y);
    ctx.stroke();
    ctx.fillText(axisLabels[1], yAxisEnd.x, yAxisEnd.y - 8);
  }
  if (o.visible && zAxisEnd.visible) {
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(zAxisEnd.x, zAxisEnd.y);
    ctx.stroke();
    ctx.fillText(axisLabels[2], zAxisEnd.x + 4, zAxisEnd.y);
  }

  ctx.setLineDash([]);

  // Draw trajectory trail
  const startIdx = Math.max(0, currentIndex - trailLength);
  const validIdx = Math.min(len - 1, Math.max(0, currentIndex));

  ctx.lineWidth = 2;
  for (let i = startIdx; i < validIdx; i++) {
    const p1 = projectPoint3D(Number(x[i]), Number(y[i]), Number(z[i]), camera, width, height);
    const p2 = projectPoint3D(Number(x[i + 1]), Number(y[i + 1]), Number(z[i + 1]), camera, width, height);

    if (!p1.visible || !p2.visible) continue;

    const progress = (i - startIdx) / (validIdx - startIdx || 1);
    ctx.strokeStyle = color;
    ctx.globalAlpha = Math.max(0.1, progress);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  ctx.globalAlpha = 1.0;

  // Highlight current point marker
  if (validIdx >= 0 && validIdx < len) {
    const cur = projectPoint3D(Number(x[validIdx]), Number(y[validIdx]), Number(z[validIdx]), camera, width, height);
    if (cur.visible) {
      ctx.fillStyle = color;
      ctx.strokeStyle = theme.surface;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cur.x, cur.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}
