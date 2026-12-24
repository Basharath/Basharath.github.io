/** The page background: contour lines, like a map of quiet hills, that shift slowly and warm up near the pointer. */
import { calm } from './stage';

const CELL = 18;
const STEP = 0.42;
const FRAME = 50;

const canvas = document.querySelector<HTMLCanvasElement>('[data-contours]')!;
const context = canvas.getContext('2d')!;
let width = 0;
let height = 0;
let columns = 0;
let rows = 0;
let heights = new Float32Array(0);
let pointerX = -999;
let pointerY = -999;

const hill = (x: number, y: number, t: number) =>
  Math.sin(x * 0.0043 + Math.sin(y * 0.0031 + t * 0.05) * 1.6) * 1.25 +
  Math.sin(y * 0.0057 - t * 0.04 + Math.sin(x * 0.0036) * 1.9) +
  Math.sin((x + y) * 0.0024 + t * 0.03) * 0.8;

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  width = innerWidth;
  height = innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  columns = Math.ceil(width / CELL) + 1;
  rows = Math.ceil(height / CELL) + 1;
  heights = new Float32Array(columns * rows);
}

/** Marching squares: each cell adds the piece of every contour that crosses it. */
function trace(t: number) {
  const scroll = scrollY * 0.18;
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) heights[r * columns + c] = hill(c * CELL, r * CELL + scroll, t);

  const lines = new Path2D();
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < columns - 1; c++) {
      const i = r * columns + c;
      const corners = [heights[i], heights[i + 1], heights[i + columns + 1], heights[i + columns]];
      const low = Math.min(...corners);
      const high = Math.max(...corners);
      for (let level = Math.ceil(low / STEP) * STEP; level < high; level += STEP) {
        const points: number[] = [];
        for (let side = 0; side < 4; side++) {
          const a = corners[side];
          const b = corners[(side + 1) % 4];
          if (a < level === b < level) continue;
          const k = (level - a) / (b - a);
          const x = [k, 1, 1 - k, 0][side];
          const y = [0, k, 1, 1 - k][side];
          points.push((c + x) * CELL, (r + y) * CELL);
        }
        for (let p = 0; p + 3 < points.length; p += 4) {
          lines.moveTo(points[p], points[p + 1]);
          lines.lineTo(points[p + 2], points[p + 3]);
        }
      }
    }
  }
  return lines;
}

function draw(t: number) {
  const lines = trace(t);
  context.clearRect(0, 0, width, height);
  context.lineWidth = 1;
  context.strokeStyle = '#33322b';
  context.stroke(lines);
  const glow = context.createRadialGradient(pointerX, pointerY, 0, pointerX, pointerY, 230);
  glow.addColorStop(0, 'rgb(255 178 56 / 0.6)');
  glow.addColorStop(1, 'rgb(255 178 56 / 0)');
  context.strokeStyle = glow;
  context.stroke(lines);
}

resize();
addEventListener('resize', () => {
  resize();
  draw(performance.now() / 1000);
});
if (calm) {
  draw(0);
} else {
  addEventListener('pointermove', (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
  });
  let last = 0;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    if (now - last < FRAME) return;
    last = now;
    draw(now / 1000);
  };
  requestAnimationFrame(frame);
}
