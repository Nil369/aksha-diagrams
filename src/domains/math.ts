import { scaleLinear, type ScaleLinear } from 'd3-scale';
import { compile, derivative } from 'mathjs';
import { AkshaDiagram, normalizePoint } from '../core/canvas.js';
import type { PointInput } from '../types.js';

export interface MathContext {
  xScale: ScaleLinear<number, number>;
  yScale: ScaleLinear<number, number>;
  xDomain: [number, number];
  yDomain: [number, number];
  plotBox: { left: number; top: number; right: number; bottom: number };
}

function getMathContext(d: AkshaDiagram): MathContext {
  const existing = d.state.mathContext as MathContext | undefined;
  if (existing) return existing;
  return initMathContext(d, [-5, 5], [-5, 5]);
}

function initMathContext(
  d: AkshaDiagram,
  xDomain: [number, number],
  yDomain: [number, number]
): MathContext {
  const left = 54;
  const right = d.width - 28;
  const top = 28;
  const bottom = d.height - 42;

  const ctx: MathContext = {
    xScale: scaleLinear().domain(xDomain).range([left, right]),
    yScale: scaleLinear().domain(yDomain).range([bottom, top]),
    xDomain,
    yDomain,
    plotBox: { left, top, right, bottom },
  };
  d.state.mathContext = ctx;
  return ctx;
}

function toCanvasPoint(d: AkshaDiagram, pt: PointInput, coords: 'math' | 'canvas' = 'math') {
  const p = normalizePoint(pt);
  if (coords === 'canvas') return p;
  const ctx = getMathContext(d);
  return {
    x: ctx.xScale(p.x),
    y: ctx.yScale(p.y),
  };
}

function safeEval(compiled: { evaluate: (scope: Record<string, number>) => unknown }, x: number): number | null {
  try {
    const val = compiled.evaluate({ x });
    const num = typeof val === 'number' ? val : Number(val);
    if (Number.isFinite(num) && Math.abs(num) < 1e7) {
      return num;
    }
    return null;
  } catch {
    return null;
  }
}

export interface AxesOptions {
  x?: [number, number];
  y?: [number, number];
  grid?: boolean;
  ticks?: number;
  xLabel?: string;
  yLabel?: string;
}

export function drawAxes(d: AkshaDiagram, opts: AxesOptions = {}): MathContext {
  const xDomain: [number, number] = opts.x ?? [-5, 5];
  const yDomain: [number, number] = opts.y ?? [-4, 4];
  const ctx = initMathContext(d, xDomain, yDomain);
  const { left, right, top, bottom } = ctx.plotBox;
  const tickCount = opts.ticks ?? 6;

  d.group({ className: 'ad-math-axes' }, () => {
    const xTicks = ctx.xScale.ticks(tickCount);
    const yTicks = ctx.yScale.ticks(tickCount);

    // Grid lines
    if (opts.grid !== false) {
      for (const tx of xTicks) {
        const px = ctx.xScale(tx);
        d.line(px, top, px, bottom, { stroke: d.theme.grid, strokeWidth: 1 });
      }
      for (const ty of yTicks) {
        const py = ctx.yScale(ty);
        d.line(left, py, right, py, { stroke: d.theme.grid, strokeWidth: 1 });
      }
    }

    // Clamp axis lines inside plot box
    const originY = Math.max(top, Math.min(bottom, ctx.yScale(0)));
    const originX = Math.max(left, Math.min(right, ctx.xScale(0)));

    // X-axis and Y-axis with arrows
    d.arrow([left, originY], [right + 8, originY], {
      stroke: d.theme.fg,
      strokeWidth: 1.6,
      headSize: 6,
    });
    d.arrow([originX, bottom], [originX, top - 8], {
      stroke: d.theme.fg,
      strokeWidth: 1.6,
      headSize: 6,
    });

    // Ticks & tick numbers
    for (const tx of xTicks) {
      if (Math.abs(tx) < 1e-9) continue;
      const px = ctx.xScale(tx);
      d.line(px, originY - 3.5, px, originY + 3.5, { stroke: d.theme.fg, strokeWidth: 1.2 });
      d.text(px, originY + 14, formatTick(tx), {
        fontSize: 10.5,
        fill: d.theme.muted,
      });
    }
    for (const ty of yTicks) {
      if (Math.abs(ty) < 1e-9) continue;
      const py = ctx.yScale(ty);
      d.line(originX - 3.5, py, originX + 3.5, py, { stroke: d.theme.fg, strokeWidth: 1.2 });
      d.text(originX - 10, py, formatTick(ty), {
        fontSize: 10.5,
        anchor: 'end',
        fill: d.theme.muted,
      });
    }

    if (opts.xLabel) {
      d.smartText(right + 12, originY + 16, opts.xLabel, { fontSize: 12.5, italic: true });
    }
    if (opts.yLabel) {
      d.smartText(originX + 14, top - 6, opts.yLabel, { fontSize: 12.5, italic: true });
    }
  });

  return ctx;
}

function formatTick(v: number): string {
  const rounded = Math.abs(v) < 1e-10 ? 0 : Number(v.toPrecision(4));
  return String(rounded);
}

export interface PlotOptions {
  label?: string;
  color?: string;
  from?: number;
  to?: number;
  samples?: number;
  strokeWidth?: number;
  dash?: string;
}

export function drawPlot(
  d: AkshaDiagram,
  fnExpr: string,
  opts: PlotOptions = {}
): void {
  const ctx = getMathContext(d);
  let compiled: { evaluate: (scope: Record<string, number>) => unknown };
  try {
    compiled = compile(fnExpr);
  } catch {
    d.smartText(d.width / 2, d.height - 16, `Invalid expression: ${fnExpr}`, {
      fontSize: 10.5,
      fill: d.theme.danger,
    });
    return;
  }
  const xMin = opts.from ?? ctx.xDomain[0];
  const xMax = opts.to ?? ctx.xDomain[1];
  const samples = Math.max(40, opts.samples ?? 220);
  const color = opts.color ?? d.theme.accent;
  const { top, bottom } = ctx.plotBox;

  const segments: string[] = [];
  let drawing = false;

  for (let i = 0; i <= samples; i++) {
    const x = xMin + ((xMax - xMin) * i) / samples;
    const y = safeEval(compiled, x);
    if (y === null || y < ctx.yDomain[0] - (ctx.yDomain[1] - ctx.yDomain[0]) || y > ctx.yDomain[1] + (ctx.yDomain[1] - ctx.yDomain[0])) {
      drawing = false;
      continue;
    }
    const px = ctx.xScale(x);
    const py = Math.max(top - 12, Math.min(bottom + 12, ctx.yScale(y)));
    if (!drawing) {
      segments.push(`M ${px.toFixed(2)} ${py.toFixed(2)}`);
      drawing = true;
    } else {
      segments.push(`L ${px.toFixed(2)} ${py.toFixed(2)}`);
    }
  }

  if (segments.length > 0) {
    d.path(segments.join(' '), {
      stroke: color,
      strokeWidth: opts.strokeWidth ?? 2.4,
      dash: opts.dash,
      className: 'ad-math-plot',
    });
  }

  if (opts.label) {
    const lx = xMax - (xMax - xMin) * 0.14;
    const lyVal = safeEval(compiled, lx) ?? safeEval(compiled, (xMin + xMax) / 2) ?? 0;
    const px = Math.min(ctx.plotBox.right - 28, ctx.xScale(lx));
    const py = Math.max(top + 14, Math.min(bottom - 14, ctx.yScale(lyVal) - 14));
    d.smartText(px, py, opts.label, {
      fontSize: 12.5,
      fill: color,
      weight: 600,
    });
  }
}

export interface AreaOptions {
  color?: string;
  opacity?: number;
  fn2?: string;
  samples?: number;
  label?: string;
}

export function drawArea(
  d: AkshaDiagram,
  fnExpr: string,
  from?: number,
  to?: number,
  opts: AreaOptions = {}
): void {
  const ctx = getMathContext(d);
  const compiled = compile(fnExpr);
  const compiled2 = opts.fn2 ? compile(opts.fn2) : null;
  const xStart = from ?? ctx.xDomain[0];
  const xEnd = to ?? ctx.xDomain[1];
  const samples = Math.max(20, opts.samples ?? 120);
  const color = opts.color ?? d.theme.accent;

  const upper: Array<{ x: number; y: number }> = [];
  const lower: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= samples; i++) {
    const x = xStart + ((xEnd - xStart) * i) / samples;
    const y1 = safeEval(compiled, x) ?? 0;
    const y2 = compiled2 ? safeEval(compiled2, x) ?? 0 : 0;
    upper.push({ x: ctx.xScale(x), y: ctx.yScale(y1) });
    lower.push({ x: ctx.xScale(x), y: ctx.yScale(y2) });
  }

  if (upper.length < 2) return;
  const parts = [`M ${upper[0].x.toFixed(2)} ${upper[0].y.toFixed(2)}`];
  for (let i = 1; i < upper.length; i++) {
    parts.push(`L ${upper[i].x.toFixed(2)} ${upper[i].y.toFixed(2)}`);
  }
  for (let i = lower.length - 1; i >= 0; i--) {
    parts.push(`L ${lower[i].x.toFixed(2)} ${lower[i].y.toFixed(2)}`);
  }
  parts.push('Z');

  d.path(parts.join(' '), {
    fill: color,
    stroke: 'none',
    opacity: opts.opacity ?? 0.22,
    className: 'ad-math-area',
  });

  if (opts.label) {
    const mid = Math.floor(upper.length / 2);
    d.smartText(upper[mid].x, (upper[mid].y + lower[mid].y) / 2, opts.label, {
      fontSize: 12,
      fill: color,
      weight: 600,
    });
  }
}

export interface TangentOptions {
  length?: number;
  color?: string;
  label?: string;
  showPoint?: boolean;
  dash?: string;
}

export function drawTangent(
  d: AkshaDiagram,
  fnExpr: string,
  at: number,
  opts: TangentOptions = {}
): void {
  const ctx = getMathContext(d);
  const compiled = compile(fnExpr);
  const y0 = safeEval(compiled, at);
  if (y0 === null) return;

  let slope = 0;
  try {
    const deriv = derivative(fnExpr, 'x');
    const val = deriv.evaluate({ x: at });
    slope = Number(val);
    if (!Number.isFinite(slope)) throw new Error('non-finite');
  } catch {
    const h = 1e-4;
    const yPlus = safeEval(compiled, at + h) ?? y0;
    const yMinus = safeEval(compiled, at - h) ?? y0;
    slope = (yPlus - yMinus) / (2 * h);
  }

  const span = opts.length ?? (ctx.xDomain[1] - ctx.xDomain[0]) * 0.28;
  const half = span / 2;
  const x1 = at - half;
  const y1 = y0 - slope * half;
  const x2 = at + half;
  const y2 = y0 + slope * half;

  const color = opts.color ?? d.theme.danger;
  const px0 = ctx.xScale(at);
  const py0 = ctx.yScale(y0);

  d.group({ className: 'ad-math-tangent' }, () => {
    d.line(ctx.xScale(x1), ctx.yScale(y1), ctx.xScale(x2), ctx.yScale(y2), {
      stroke: color,
      strokeWidth: 2,
      dash: opts.dash ?? '6 3',
    });

    if (opts.showPoint !== false) {
      d.circle(px0, py0, 4.2, { fill: color, stroke: d.theme.bg === 'transparent' ? '#fff' : d.theme.bg, strokeWidth: 1.5 });
    }

    if (opts.label) {
      d.smartText(px0 + 12, py0 - 16, opts.label, {
        fontSize: 12,
        fill: color,
        anchor: 'start',
      });
    }
  });
}

export interface AngleArcOptions {
  radius?: number;
  label?: string;
  rightAngle?: boolean;
  color?: string;
  coords?: 'math' | 'canvas';
}

export function drawAngleArc(
  d: AkshaDiagram,
  vertex: PointInput,
  p1: PointInput,
  p2: PointInput,
  opts: AngleArcOptions = {}
): void {
  const coords = opts.coords ?? (d.state.mathContext ? 'math' : 'canvas');
  const v = toCanvasPoint(d, vertex, coords);
  const a = toCanvasPoint(d, p1, coords);
  const b = toCanvasPoint(d, p2, coords);

  const ang1 = Math.atan2(a.y - v.y, a.x - v.x);
  const ang2 = Math.atan2(b.y - v.y, b.x - v.x);

  // Shortest signed angular span from ang1 to ang2
  let diff = ang2 - ang1;
  while (diff <= -Math.PI) diff += 2 * Math.PI;
  while (diff > Math.PI) diff -= 2 * Math.PI;

  const r = opts.radius ?? 24;
  const color = opts.color ?? d.theme.accent;
  const deg = Math.round((Math.abs(diff) * 180) / Math.PI);

  if (opts.rightAngle || Math.abs(deg - 90) <= 1) {
    const u1x = Math.cos(ang1);
    const u1y = Math.sin(ang1);
    const u2x = Math.cos(ang2);
    const u2y = Math.sin(ang2);
    const s = Math.min(r, 16);
    const q1 = { x: v.x + u1x * s, y: v.y + u1y * s };
    const q2 = { x: v.x + (u1x + u2x) * s, y: v.y + (u1y + u2y) * s };
    const q3 = { x: v.x + u2x * s, y: v.y + u2y * s };
    d.path(`M ${q1.x.toFixed(2)} ${q1.y.toFixed(2)} L ${q2.x.toFixed(2)} ${q2.y.toFixed(2)} L ${q3.x.toFixed(2)} ${q3.y.toFixed(2)}`, {
      stroke: color,
      strokeWidth: 1.5,
    });
  } else {
    const sx = v.x + r * Math.cos(ang1);
    const sy = v.y + r * Math.sin(ang1);
    const ex = v.x + r * Math.cos(ang2);
    const ey = v.y + r * Math.sin(ang2);
    const sweep = diff >= 0 ? 1 : 0;
    d.path(`M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 0 ${sweep} ${ex.toFixed(2)} ${ey.toFixed(2)}`, {
      stroke: color,
      strokeWidth: 1.6,
    });
  }

  const label = opts.label ?? `${deg}°`;
  if (label) {
    const midAng = ang1 + diff / 2;
    const lr = r + 15;
    d.smartText(v.x + lr * Math.cos(midAng), v.y + lr * Math.sin(midAng), label, {
      fontSize: 11.5,
      fill: color,
    });
  }
}

export interface TriangleOptions {
  angles?: boolean;
  labels?: string[];
  fill?: string;
  stroke?: string;
  coords?: 'math' | 'canvas';
}

export function drawTriangle(
  d: AkshaDiagram,
  A: PointInput,
  B: PointInput,
  C: PointInput,
  opts: TriangleOptions = {}
): void {
  const coords = opts.coords ?? (d.state.mathContext ? 'math' : 'canvas');
  const pA = toCanvasPoint(d, A, coords);
  const pB = toCanvasPoint(d, B, coords);
  const pC = toCanvasPoint(d, C, coords);

  const centroid = {
    x: (pA.x + pB.x + pC.x) / 3,
    y: (pA.y + pB.y + pC.y) / 3,
  };

  d.group({ className: 'ad-math-triangle' }, () => {
    d.polygon([pA, pB, pC], {
      fill: opts.fill ?? d.theme.surface,
      stroke: opts.stroke ?? d.theme.fg,
      strokeWidth: 2,
    });

    if (opts.angles !== false) {
      drawAngleArc(d, pA, pB, pC, { coords: 'canvas', radius: 22 });
      drawAngleArc(d, pB, pC, pA, { coords: 'canvas', radius: 22 });
      drawAngleArc(d, pC, pA, pB, { coords: 'canvas', radius: 22 });
    }

    const vLabels = opts.labels ?? ['A', 'B', 'C'];
    const verts = [pA, pB, pC];
    verts.forEach((v, idx) => {
      const lbl = vLabels[idx];
      if (!lbl) return;
      const dx = v.x - centroid.x;
      const dy = v.y - centroid.y;
      const len = Math.hypot(dx, dy) || 1;
      d.smartText(v.x + (dx / len) * 16, v.y + (dy / len) * 16, lbl, {
        fontSize: 13.5,
        weight: 600,
      });
    });
  });
}

export * from './mathVisuals.js';
export * from './mathPhd.js';
export * from './mathExtra.js';
