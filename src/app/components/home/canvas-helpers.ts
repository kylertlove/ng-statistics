export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 220;

export const COLORS = {
  axis: '#495057',
  subtle: '#6c757d',
  text: '#212529',
  dot: '#0d6efd',
  good: '#198754',
  bad: '#dc3545',
  marker: '#fd7e14',
  muted: '#adb5bd',
  band: 'rgba(13, 110, 253, 0.15)',
};

export type Scale = (value: number) => number;

export function linearScale(domainMin: number, domainMax: number, rangeMin: number, rangeMax: number): Scale {
  return (value) => rangeMin + ((value - domainMin) / (domainMax - domainMin)) * (rangeMax - rangeMin);
}

export interface LabelOptions {
  align?: CanvasTextAlign;
  color?: string;
  bold?: boolean;
}

export function clearCanvas(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

export function drawLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = COLORS.axis,
  width = 1,
  dash: number[] = []
): void {
  ctx.save();
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function drawDot(ctx: CanvasRenderingContext2D, x: number, y: number, color = COLORS.dot, radius = 5): void {
  ctx.save();
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawLabel(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  options: LabelOptions = {}
): void {
  ctx.save();
  ctx.fillStyle = options.color ?? COLORS.text;
  ctx.font = `${options.bold ? 'bold ' : ''}12px sans-serif`;
  ctx.textAlign = options.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
  ctx.restore();
}

/** Horizontal bracket between two x positions with a label above it. */
export function drawBracket(ctx: CanvasRenderingContext2D, x1: number, x2: number, y: number, label: string): void {
  drawLine(ctx, x1, y, x2, y);
  drawLine(ctx, x1, y - 5, x1, y + 5);
  drawLine(ctx, x2, y - 5, x2, y + 5);
  drawLabel(ctx, label, (x1 + x2) / 2, y - 10, { bold: true });
}

/* Number line: domain 0 to 10 across the canvas. */

export const LINE_Y = 150;
export const xFor = linearScale(0, 10, 40, 440);

export function drawNumberLine(ctx: CanvasRenderingContext2D): void {
  drawLine(ctx, xFor(0), LINE_Y, xFor(10), LINE_Y);
  for (let v = 0; v <= 10; v++) {
    drawLine(ctx, xFor(v), LINE_Y, xFor(v), LINE_Y + 5);
    drawLabel(ctx, String(v), xFor(v), LINE_Y + 16, { color: COLORS.subtle });
  }
}

/** Draws one dot per value, stacking repeated values upward. */
export function stackDots(
  ctx: CanvasRenderingContext2D,
  values: number[],
  colorOf: (value: number) => string = () => COLORS.dot
): void {
  const seen = new Map<number, number>();
  for (const value of values) {
    const row = seen.get(value) ?? 0;
    seen.set(value, row + 1);
    drawDot(ctx, xFor(value), LINE_Y - 12 - row * 18, colorOf(value));
  }
}

/** Dashed vertical marker on the number line with a label above it. */
export function drawMarker(ctx: CanvasRenderingContext2D, value: number, label: string, color = COLORS.marker): void {
  const x = xFor(value);
  drawLine(ctx, x, 44, x, LINE_Y, color, 2, [5, 4]);
  drawLabel(ctx, label, x, 36, { color, bold: true });
}

/* Standard normal curve: z from -4 to 4 across the canvas. */

const BELL_BASE = 190;
const bellX = linearScale(-4, 4, 40, 440);

function standardNormalPdf(z: number): number {
  return Math.exp(-(z * z) / 2) / Math.sqrt(2 * Math.PI);
}

function bellY(z: number): number {
  return BELL_BASE - standardNormalPdf(z) * 300;
}

export interface BellCurveOptions {
  /** Shade the area under the curve from -4 up to this z. */
  shadeTo?: number;
  /** Mark a z position with a dashed line. */
  markZ?: number;
  markLabel?: string;
}

export function drawBellCurve(ctx: CanvasRenderingContext2D, options: BellCurveOptions = {}): void {
  const { shadeTo, markZ, markLabel } = options;

  if (shadeTo !== undefined) {
    ctx.save();
    ctx.fillStyle = 'rgba(13, 110, 253, 0.35)';
    ctx.beginPath();
    ctx.moveTo(bellX(-4), BELL_BASE);
    for (let i = 0; i <= 160; i++) {
      const z = -4 + i * 0.05;
      if (z > shadeTo) {
        break;
      }
      ctx.lineTo(bellX(z), bellY(z));
    }
    ctx.lineTo(bellX(shadeTo), bellY(shadeTo));
    ctx.lineTo(bellX(shadeTo), BELL_BASE);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = COLORS.dot;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 160; i++) {
    const z = -4 + i * 0.05;
    if (i === 0) {
      ctx.moveTo(bellX(z), bellY(z));
    } else {
      ctx.lineTo(bellX(z), bellY(z));
    }
  }
  ctx.stroke();
  ctx.restore();

  drawLine(ctx, bellX(-4), BELL_BASE, bellX(4), BELL_BASE);
  for (let z = -4; z <= 4; z++) {
    drawLine(ctx, bellX(z), BELL_BASE, bellX(z), BELL_BASE + 5);
    drawLabel(ctx, String(z), bellX(z), BELL_BASE + 16, { color: COLORS.subtle });
  }

  if (markZ !== undefined) {
    const x = bellX(markZ);
    drawLine(ctx, x, bellY(markZ), x, BELL_BASE, COLORS.marker, 2, [5, 4]);
    drawLabel(ctx, markLabel ?? `z = ${markZ}`, x, bellY(markZ) - 12, { color: COLORS.marker, bold: true });
  }
}

/* Scatter plot: x domain 0 to 8, y domain 0 to 9. */

export const plotX = linearScale(0, 8, 50, 440);
export const plotY = linearScale(0, 9, 190, 30);

export function drawScatterAxes(ctx: CanvasRenderingContext2D): void {
  drawLine(ctx, 50, 190, 440, 190);
  drawLine(ctx, 50, 190, 50, 30);
  drawLabel(ctx, 'x', 446, 190, { align: 'left', color: COLORS.subtle });
  drawLabel(ctx, 'y', 42, 24, { align: 'right', color: COLORS.subtle });
}
