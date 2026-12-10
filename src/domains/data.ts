import { scaleLinear } from 'd3-scale';
import { AkshaDiagram } from '../core/canvas.js';
import { addLinearGradient, drawFigureHeader } from '../core/svgDefs.js';

export const DEFAULT_PALETTE = ['#0072b2', '#d55e00', '#009e73', '#cc79a7', '#e69f00', '#56b4e9'];

export function smoothSplinePath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)} L ${pts[1].x.toFixed(2)} ${pts[1].y.toFixed(2)}`;
  }
  const cmds = [`M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    cmds.push(`C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`);
  }
  return cmds.join(' ');
}

export interface DataSeries {
  name: string;
  values: number[];
  color?: string;
  errors?: number[];
}

export interface BarChartOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  title?: string;
  subtitle?: string;
  yLabel?: string;
  stacked?: boolean;
  showValues?: boolean;
  colors?: string[];
  showLegend?: boolean;
}

/**
 * Renders a publication-quality single-series, grouped, or stacked vertical bar chart.
 */
export function drawBarChart(
  d: AkshaDiagram,
  categories: string[],
  series: DataSeries[],
  opts: BarChartOptions = {}
): void {
  if (categories.length === 0 || series.length === 0) return;

  const boxX = opts.x ?? 62;
  const boxY = opts.y ?? (opts.subtitle ? 54 : 42);
  const boxW = opts.width ?? d.width - 90;
  const boxH = opts.height ?? (d.height - boxY - 62);
  const palette = opts.colors ?? DEFAULT_PALETTE;

  let maxVal = 0;
  if (opts.stacked) {
    for (let ci = 0; ci < categories.length; ci++) {
      let sum = 0;
      for (const s of series) sum += Math.max(0, s.values[ci] ?? 0);
      if (sum > maxVal) maxVal = sum;
    }
  } else {
    for (const s of series) {
      for (const v of s.values) {
        if (v > maxVal) maxVal = v;
      }
    }
  }
  maxVal = maxVal <= 0 ? 10 : maxVal * 1.12;

  const yScale = scaleLinear().domain([0, maxVal]).range([boxY + boxH, boxY]);
  const ticks = yScale.ticks(5);
  const slotW = boxW / categories.length;

  d.group({ className: 'ad-data-barchart' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);

    // Subtle dashed horizontal grid & Y ticks (despined Tufte style)
    for (const t of ticks) {
      const py = yScale(t);
      d.line(boxX, py, boxX + boxW, py, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(boxX - 8, py, String(t), { fontSize: 10, anchor: 'end', fill: d.theme.muted });
    }

    // Crisp left & baseline axes
    d.line(boxX, boxY, boxX, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });
    d.line(boxX, boxY + boxH, boxX + boxW, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });

    if (opts.yLabel) {
      d.text(18, boxY + boxH / 2, opts.yLabel, {
        fontSize: 11.5,
        fill: d.theme.muted,
        rotate: -90,
      });
    }

    // Bars
    categories.forEach((cat, ci) => {
      const catX = boxX + ci * slotW;
      if (opts.stacked) {
        const barW = Math.min(48, slotW * 0.56);
        const bx = catX + (slotW - barW) / 2;
        let cum = 0;
        series.forEach((s, si) => {
          const val = Math.max(0, s.values[ci] ?? 0);
          const yBot = yScale(cum);
          const yTop = yScale(cum + val);
          const col = s.color ?? palette[si % palette.length];
          d.rect(bx, yTop, barW, Math.max(0, yBot - yTop), {
            rx: 2,
            fill: col,
            stroke: 'none',
          });
          cum += val;
        });
      } else {
        const innerPad = slotW * 0.16;
        const groupW = slotW - innerPad * 2;
        const gap = Math.min(4, groupW * 0.08);
        const barW = Math.max(4, (groupW - gap * (series.length - 1)) / series.length);
        series.forEach((s, si) => {
          const val = Math.max(0, s.values[ci] ?? 0);
          const bx = catX + innerPad + si * (barW + gap);
          const by = yScale(val);
          const bh = Math.max(0, boxY + boxH - by);
          const col = s.color ?? palette[si % palette.length];
          const bGrad = addLinearGradient(d, `bar-${si}-${col.replace(/[^a-zA-Z0-9]/g, '')}`, [
            { offset: '0%', color: col, opacity: 0.96 },
            { offset: '100%', color: col, opacity: 0.78 },
          ]);
          d.rect(bx, by, barW, bh, { rx: 3, fill: bGrad, stroke: col, strokeWidth: 0.6 });
          const err = s.errors?.[ci];
          if (err && err > 0) {
            const eyTop = yScale(val + err);
            const eyBot = yScale(Math.max(0, val - err));
            const ex = bx + barW / 2;
            d.line(ex, eyTop, ex, eyBot, { stroke: d.theme.fg, strokeWidth: 1.3 });
            d.line(ex - 3.5, eyTop, ex + 3.5, eyTop, { stroke: d.theme.fg, strokeWidth: 1.3 });
            d.line(ex - 3.5, eyBot, ex + 3.5, eyBot, { stroke: d.theme.fg, strokeWidth: 1.3 });
          }
          if (opts.showValues) {
            d.text(bx + barW / 2, by - 7, String(val), { fontSize: 9.2, weight: 600, fill: d.theme.fg });
          }
        });
      }

      d.text(catX + slotW / 2, boxY + boxH + 16, cat, { fontSize: 11.5, fill: d.theme.fg });
    });

    // Legend
    if (opts.showLegend !== false && series.length > 1) {
      const legY = boxY + boxH + 38;
      const itemW = Math.min(125, boxW / series.length);
      const startX = boxX + (boxW - itemW * series.length) / 2;
      series.forEach((s, si) => {
        const lx = startX + si * itemW;
        const col = s.color ?? palette[si % palette.length];
        d.rect(lx, legY - 5, 14, 10, { rx: 2, fill: col, stroke: 'none' });
        d.text(lx + 20, legY, s.name, { fontSize: 11, anchor: 'start', fill: d.theme.fg });
      });
    }
  });
}

export interface LineChartOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  title?: string;
  subtitle?: string;
  xLabel?: string;
  yLabel?: string;
  area?: boolean;
  stacked?: boolean;
  smooth?: boolean;
  colors?: string[];
  showPoints?: boolean;
  showLegend?: boolean;
}

/**
 * Renders a multi-series line chart, area chart, or stacked area chart with optional cubic spline smoothing.
 */
export function drawLineChart(
  d: AkshaDiagram,
  xLabels: Array<string | number>,
  series: DataSeries[],
  opts: LineChartOptions = {}
): void {
  if (xLabels.length < 2 || series.length === 0) return;

  const boxX = opts.x ?? 62;
  const boxY = opts.y ?? (opts.subtitle ? 54 : 42);
  const boxW = opts.width ?? d.width - 90;
  const boxH = opts.height ?? (d.height - boxY - 60);
  const palette = opts.colors ?? DEFAULT_PALETTE;

  let maxVal = 0;
  if (opts.stacked) {
    for (let i = 0; i < xLabels.length; i++) {
      let sum = 0;
      for (const s of series) sum += Math.max(0, s.values[i] ?? 0);
      if (sum > maxVal) maxVal = sum;
    }
  } else {
    for (const s of series) {
      for (const v of s.values) {
        if (v > maxVal) maxVal = v;
      }
    }
  }
  maxVal = maxVal <= 0 ? 10 : maxVal * 1.1;

  const xScale = scaleLinear().domain([0, xLabels.length - 1]).range([boxX, boxX + boxW]);
  const yScale = scaleLinear().domain([0, maxVal]).range([boxY + boxH, boxY]);
  const ticks = yScale.ticks(5);

  d.group({ className: 'ad-data-linechart' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);

    for (const t of ticks) {
      const py = yScale(t);
      d.line(boxX, py, boxX + boxW, py, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(boxX - 8, py, String(t), { fontSize: 10, anchor: 'end', fill: d.theme.muted });
    }

    d.line(boxX, boxY, boxX, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });
    d.line(boxX, boxY + boxH, boxX + boxW, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });

    xLabels.forEach((lbl, idx) => {
      const px = xScale(idx);
      d.line(px, boxY + boxH, px, boxY + boxH + 4, { stroke: d.theme.fg, strokeWidth: 1 });
      d.text(px, boxY + boxH + 15, String(lbl), { fontSize: 10.5, fill: d.theme.muted });
    });

    if (opts.xLabel) {
      d.text(boxX + boxW / 2, boxY + boxH + 34, opts.xLabel, { fontSize: 11.5, fill: d.theme.muted });
    }
    if (opts.yLabel) {
      d.text(18, boxY + boxH / 2, opts.yLabel, { fontSize: 11.5, fill: d.theme.muted, rotate: -90 });
    }

    const cumulative = new Array(xLabels.length).fill(0);

    series.forEach((s, si) => {
      const col = s.color ?? palette[si % palette.length];
      const upperPts = xLabels.map((_, idx) => {
        const v = s.values[idx] ?? 0;
        const topVal = opts.stacked ? cumulative[idx] + v : v;
        return { x: xScale(idx), y: yScale(topVal), baseVal: cumulative[idx], topVal };
      });

      if (opts.stacked || opts.area) {
        const lowerPts = xLabels.map((_, idx) => ({
          x: xScale(idx),
          y: yScale(opts.stacked ? cumulative[idx] : 0),
        }));
        const areaGrad = addLinearGradient(d, `area-${si}-${col.replace(/[^a-zA-Z0-9]/g, '')}`, [
          { offset: '0%', color: col, opacity: opts.stacked ? 0.9 : 0.36 },
          { offset: '100%', color: col, opacity: opts.stacked ? 0.65 : 0.04 },
        ]);
        const areaPath = [
          `M ${upperPts[0].x.toFixed(2)} ${upperPts[0].y.toFixed(2)}`,
          ...upperPts.slice(1).map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`),
          ...lowerPts.reverse().map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`),
          'Z',
        ].join(' ');
        d.path(areaPath, {
          fill: areaGrad,
          stroke: 'none',
        });
      }

      const linePath = opts.smooth
        ? smoothSplinePath(upperPts)
        : upperPts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
      d.path(linePath, { stroke: col, strokeWidth: 2.4 });

      if (opts.showPoints && !opts.stacked) {
        for (const p of upperPts) {
          d.circle(p.x, p.y, 3.2, { fill: col, stroke: '#ffffff', strokeWidth: 1.2 });
        }
      }

      if (opts.stacked) {
        for (let i = 0; i < xLabels.length; i++) {
          cumulative[i] += Math.max(0, s.values[i] ?? 0);
        }
      }
    });

    if (opts.showLegend !== false && series.length > 1) {
      const legY = boxY - 4;
      const itemW = Math.min(120, boxW / series.length);
      const startX = boxX + 10;
      series.forEach((s, si) => {
        const lx = startX + si * itemW;
        const col = s.color ?? palette[si % palette.length];
        d.rect(lx, legY - 4, 14, 8, { rx: 2, fill: col, stroke: 'none' });
        d.text(lx + 18, legY, s.name, { fontSize: 10.5, anchor: 'start', fill: d.theme.fg });
      });
    }
  });
}

export interface HistogramOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  title?: string;
  subtitle?: string;
  color?: string;
  xLabel?: string;
  yLabel?: string;
  binLabels?: string[];
  kde?: boolean;
}

export function drawHistogram(
  d: AkshaDiagram,
  counts: number[],
  opts: HistogramOptions = {}
): void {
  if (counts.length === 0) return;
  const boxX = opts.x ?? 56;
  const boxY = opts.y ?? (opts.subtitle ? 52 : 42);
  const boxW = opts.width ?? d.width - 84;
  const boxH = opts.height ?? (d.height - boxY - 50);
  const maxVal = Math.max(1, ...counts) * 1.14;
  const yScale = scaleLinear().domain([0, maxVal]).range([boxY + boxH, boxY]);
  const barW = boxW / counts.length;
  const color = opts.color ?? '#0284c7';

  d.group({ className: 'ad-data-histogram' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);
    for (const t of yScale.ticks(4)) {
      const py = yScale(t);
      d.line(boxX, py, boxX + boxW, py, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(boxX - 8, py, String(t), { fontSize: 10, anchor: 'end', fill: d.theme.muted });
    }
    d.line(boxX, boxY, boxX, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });
    d.line(boxX, boxY + boxH, boxX + boxW, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });

    const barGrad = addLinearGradient(d, `hist-${color.replace(/[^a-zA-Z0-9]/g, '')}`, [
      { offset: '0%', color, opacity: 0.92 },
      { offset: '100%', color, opacity: 0.65 },
    ]);

    counts.forEach((v, idx) => {
      const bx = boxX + idx * barW;
      const by = yScale(Math.max(0, v));
      d.rect(bx + 1, by, Math.max(1, barW - 2), boxY + boxH - by, {
        rx: 2,
        fill: barGrad,
        stroke: color,
        strokeWidth: 0.7,
      });
      if (opts.binLabels?.[idx]) {
        d.text(bx + barW / 2, boxY + boxH + 14, opts.binLabels[idx], { fontSize: 10, fill: d.theme.muted });
      }
    });

    if (opts.kde) {
      const kdePts = counts.map((v, idx) => ({
        x: boxX + (idx + 0.5) * barW,
        y: yScale(Math.max(0, v)),
      }));
      d.path(smoothSplinePath(kdePts), { stroke: d.theme.danger, strokeWidth: 2.2, fill: 'none' });
    }

    if (opts.xLabel) {
      d.text(boxX + boxW / 2, boxY + boxH + 30, opts.xLabel, { fontSize: 11, fill: d.theme.muted });
    }
    if (opts.yLabel) {
      d.text(18, boxY + boxH / 2, opts.yLabel, { fontSize: 11, fill: d.theme.muted, rotate: -90 });
    }
  });
}

export type HeatmapPalette = 'diverging' | 'sequential' | 'viridis' | 'plasma';

export interface HeatmapOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rowLabels?: string[];
  colLabels?: string[];
  title?: string;
  subtitle?: string;
  palette?: HeatmapPalette;
  showValues?: boolean;
  min?: number;
  max?: number;
  scaleLabel?: string;
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const clamp = Math.max(0, Math.min(1, t));
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * clamp);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * clamp);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * clamp);
  return `rgb(${r},${g},${b})`;
}

function sampleStops(stops: Array<[number, number, number]>, t: number): string {
  const clamp = Math.max(0, Math.min(1, t));
  const scaled = clamp * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  return lerpColor(stops[i], stops[i + 1], scaled - i);
}

const VIRIDIS_STOPS: Array<[number, number, number]> = [
  [68, 1, 84],
  [59, 82, 139],
  [33, 145, 140],
  [94, 201, 98],
  [253, 231, 37],
];

const PLASMA_STOPS: Array<[number, number, number]> = [
  [13, 8, 135],
  [126, 3, 168],
  [204, 71, 120],
  [248, 149, 64],
  [240, 249, 33],
];

export function mapHeatmapColor(val: number, min: number, max: number, palette: HeatmapPalette): { fill: string; text: string } {
  const norm = max === min ? 0.5 : Math.max(0, Math.min(1, (val - min) / (max - min)));
  if (palette === 'viridis') {
    return { fill: sampleStops(VIRIDIS_STOPS, norm), text: norm > 0.62 ? '#0f172a' : '#ffffff' };
  }
  if (palette === 'plasma') {
    return { fill: sampleStops(PLASMA_STOPS, norm), text: norm > 0.58 ? '#0f172a' : '#ffffff' };
  }
  if (palette === 'sequential') {
    const fill = lerpColor([239, 246, 255], [12, 45, 107], norm);
    return { fill, text: norm > 0.55 ? '#ffffff' : '#0f172a' };
  }
  // Diverging blue -> cream -> crimson (Seaborn RdBu_r style)
  if (norm < 0.5) {
    const fill = lerpColor([8, 48, 107], [247, 244, 240], norm * 2);
    return { fill, text: norm < 0.22 ? '#ffffff' : '#0f172a' };
  }
  const fill = lerpColor([247, 244, 240], [103, 0, 31], (norm - 0.5) * 2);
  return { fill, text: norm > 0.78 ? '#ffffff' : '#0f172a' };
}

/**
 * Renders a correlation or magnitude heatmap matrix with numeric cell annotations and colorbar.
 */
export function drawHeatmap(
  d: AkshaDiagram,
  matrix: number[][],
  opts: HeatmapOptions = {}
): void {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return;

  const palette = opts.palette ?? 'diverging';
  let minV = opts.min ?? (palette === 'diverging' ? -1 : Infinity);
  let maxV = opts.max ?? (palette === 'diverging' ? 1 : -Infinity);
  if (opts.min === undefined || opts.max === undefined) {
    for (const row of matrix) {
      for (const v of row) {
        if (opts.min === undefined && v < minV) minV = v;
        if (opts.max === undefined && v > maxV) maxV = v;
      }
    }
  }

  const gridX = opts.x ?? 95;
  const gridY = opts.y ?? 42;
  const gridW = opts.width ?? d.width - 190;
  const gridH = opts.height ?? d.height - 104;
  const cellW = gridW / cols;
  const cellH = gridH / rows;

  d.group({ className: 'ad-data-heatmap' }, () => {
    if (opts.title) {
      d.text(gridX + gridW / 2, gridY - 20, opts.title, { fontSize: 14, weight: 700 });
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = matrix[r][c] ?? 0;
        const { fill, text } = mapHeatmapColor(val, minV, maxV, palette);
        const cx = gridX + c * cellW;
        const cy = gridY + r * cellH;
        d.rect(cx, cy, cellW, cellH, {
          rx: 0,
          fill,
          stroke: 'rgba(255,255,255,0.45)',
          strokeWidth: 1,
        });
        if (opts.showValues !== false) {
          d.text(cx + cellW / 2, cy + cellH / 2, Number.isInteger(val) ? String(val) : val.toFixed(1), {
            fontSize: Math.min(13, Math.max(9.5, cellH * 0.34)),
            fill: text,
            weight: 600,
          });
        }
      }

      if (opts.rowLabels?.[r]) {
        d.text(gridX - 10, gridY + r * cellH + cellH / 2, opts.rowLabels[r], {
          fontSize: 11,
          anchor: 'end',
          fill: d.theme.fg,
        });
      }
    }

    for (let c = 0; c < cols; c++) {
      if (opts.colLabels?.[c]) {
        d.text(gridX + c * cellW + cellW / 2, gridY + gridH + 14, opts.colLabels[c], {
          fontSize: 11,
          fill: d.theme.fg,
          rotate: -28,
        });
      }
    }

    // Colorbar legend on right
    const cbX = gridX + gridW + 18;
    const cbW = 16;
    const steps = 20;
    const stepH = gridH / steps;
    for (let s = 0; s < steps; s++) {
      const frac = 1 - s / (steps - 1);
      const v = minV + frac * (maxV - minV);
      const { fill } = mapHeatmapColor(v, minV, maxV, palette);
      d.rect(cbX, gridY + s * stepH, cbW, stepH + 0.6, { rx: 0, fill, stroke: 'none' });
    }
    d.rect(cbX, gridY, cbW, gridH, { rx: 0, fill: 'none', stroke: d.theme.border, strokeWidth: 1 });

    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const val = minV + frac * (maxV - minV);
      const py = gridY + (1 - frac) * gridH;
      d.text(cbX + cbW + 6, py, val.toFixed(2).replace(/\.00$/, ''), {
        fontSize: 10,
        anchor: 'start',
        fill: d.theme.muted,
      });
    }

    if (opts.scaleLabel) {
      d.text(cbX + cbW + 44, gridY + gridH / 2, opts.scaleLabel, {
        fontSize: 11,
        fill: d.theme.muted,
        rotate: 90,
      });
    }
  });
}

export interface FlowStep {
  label: string;
  color?: string;
}

/**
 * Renders a horizontal or vertical workflow / pipeline of colored rounded step boxes connected by arrows.
 */
export function drawFlowSteps(
  d: AkshaDiagram,
  steps: Array<string | FlowStep>,
  opts: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    direction?: 'horizontal' | 'vertical';
    colors?: string[];
  } = {}
): void {
  if (steps.length === 0) return;
  const palette = opts.colors ?? ['#2563eb', '#eab308', '#10b981', '#ea580c', '#8b5cf6'];
  const horizontal = (opts.direction ?? 'horizontal') === 'horizontal';
  const startX = opts.x ?? 32;
  const startY = opts.y ?? (horizontal ? d.height / 2 - 42 : 30);
  const totalW = opts.width ?? d.width - 64;
  const totalH = opts.height ?? (horizontal ? 84 : d.height - 60);

  d.group({ className: 'ad-data-flowsteps' }, () => {
    const gap = 24;
    if (horizontal) {
      const boxW = (totalW - gap * (steps.length - 1)) / steps.length;
      const boxH = totalH;
      steps.forEach((st, i) => {
        const spec = typeof st === 'string' ? { label: st } : st;
        const col = spec.color ?? palette[i % palette.length];
        const bx = startX + i * (boxW + gap);
        d.rect(bx, startY, boxW, boxH, {
          rx: 10,
          fill: d.theme.surface,
          stroke: col,
          strokeWidth: 2.2,
          label: spec.label,
          fontSize: 12,
        });
        if (i < steps.length - 1) {
          d.arrow([bx + boxW + 2, startY + boxH / 2], [bx + boxW + gap - 2, startY + boxH / 2], {
            stroke: d.theme.muted,
            strokeWidth: 1.8,
            headSize: 6,
          });
        }
      });
    } else {
      const boxH = (totalH - gap * (steps.length - 1)) / steps.length;
      const boxW = Math.min(260, totalW);
      const bx = startX + (totalW - boxW) / 2;
      steps.forEach((st, i) => {
        const spec = typeof st === 'string' ? { label: st } : st;
        const col = spec.color ?? palette[i % palette.length];
        const by = startY + i * (boxH + gap);
        d.rect(bx, by, boxW, boxH, {
          rx: 10,
          fill: d.theme.surface,
          stroke: col,
          strokeWidth: 2.2,
          label: spec.label,
          fontSize: 12,
        });
        if (i < steps.length - 1) {
          d.arrow([bx + boxW / 2, by + boxH + 2], [bx + boxW / 2, by + boxH + gap - 2], {
            stroke: d.theme.muted,
            strokeWidth: 1.8,
            headSize: 6,
          });
        }
      });
    }
  });
}

export interface CompareCardSpec {
  title: string;
  subtitle?: string;
  bullets?: string[];
  color?: string;
}

/**
 * Renders side-by-side comparison cards with titles, subtitles, and pros/cons lists.
 */
export function drawCompareCards(
  d: AkshaDiagram,
  left: CompareCardSpec,
  right: CompareCardSpec,
  opts: { y?: number; cardWidth?: number; cardHeight?: number; gap?: number } = {}
): void {
  const gap = opts.gap ?? 36;
  const cardW = opts.cardWidth ?? (d.width - 80 - gap) / 2;
  const cardH = opts.cardHeight ?? 78;
  const topY = opts.y ?? 42;
  const leftX = (d.width - (cardW * 2 + gap)) / 2;
  const rightX = leftX + cardW + gap;

  d.group({ className: 'ad-data-compare' }, () => {
    const cards: Array<{ spec: CompareCardSpec; x: number; defaultColor: string }> = [
      { spec: left, x: leftX, defaultColor: '#2563eb' },
      { spec: right, x: rightX, defaultColor: '#d97706' },
    ];

    for (const item of cards) {
      const col = item.spec.color ?? item.defaultColor;
      d.rect(item.x, topY, cardW, cardH, {
        rx: 8,
        fill: d.theme.surface,
        stroke: col,
        strokeWidth: 2.2,
      });
      d.text(item.x + cardW / 2, topY + (item.spec.subtitle ? 22 : cardH / 2), item.spec.title, {
        fontSize: 14,
        weight: 700,
        fill: d.theme.fg,
      });
      if (item.spec.subtitle) {
        d.text(item.x + cardW / 2, topY + 46, item.spec.subtitle, {
          fontSize: 11.5,
          fill: d.theme.muted,
        });
      }

      (item.spec.bullets ?? []).forEach((line, idx) => {
        const isPro = line.trim().startsWith('+');
        const isCon = line.trim().startsWith('-');
        d.text(item.x + 12, topY + cardH + 24 + idx * 20, line, {
          fontSize: 11.5,
          anchor: 'start',
          fill: isPro ? d.theme.success : isCon ? d.theme.danger : d.theme.fg,
        });
      });
    }
  });
}

/**
 * Renders a 1-point perspective projection diagram with horizon line, vanishing point,
 * dashed perspective rays, and receding boxes.
 */
export function drawPerspective(
  d: AkshaDiagram,
  opts: {
    horizonY?: number;
    vpX?: number;
    count?: number;
    color?: string;
    label?: string;
  } = {}
): void {
  const hy = opts.horizonY ?? 68;
  const vpX = opts.vpX ?? d.width * 0.52;
  const count = Math.max(2, opts.count ?? 3);
  const col = opts.color ?? '#d97706';

  d.group({ className: 'ad-data-perspective' }, () => {
    d.line(36, hy, d.width - 36, hy, { stroke: d.theme.muted, strokeWidth: 1.4 });
    d.text(46, hy - 14, 'Horizon line', { fontSize: 11.5, anchor: 'start', fill: d.theme.muted });

    // Perspective rays
    const basePts = [
      [110, d.height - 28],
      [250, d.height - 28],
      [d.width - 100, d.height - 28],
    ];
    for (const [bx, by] of basePts) {
      d.line(bx, by, vpX, hy, { stroke: d.theme.accent, strokeWidth: 1.5, dash: '5 4' });
    }

    // Receding boxes along left ray
    for (let i = 0; i < count; i++) {
      const t = 0.18 + i * 0.24;
      const size = (1 - t * 0.72) * 86;
      const cx = 170 + (vpX - 170) * t;
      const cy = d.height - 80 - (d.height - 80 - hy) * t;
      d.rect(cx - size / 2, cy - size / 2, size, size, {
        rx: 2,
        fill: col,
        stroke: d.theme.fg,
        strokeWidth: 1.4,
        opacity: 0.9,
      });
    }

    d.circle(vpX, hy, 5, { fill: col, stroke: '#ffffff', strokeWidth: 1.5 });
    d.text(vpX + 12, hy - 14, opts.label ?? 'Vanishing point', {
      fontSize: 11.5,
      anchor: 'start',
      fill: col,
      weight: 600,
    });
  });
}

/**
 * Renders a 2D-to-3D texture mapping sphere with latitude/longitude wireframe curves.
 */
export function drawTextureSphere(
  d: AkshaDiagram,
  cx = d.width * 0.72,
  cy = d.height * 0.52,
  r = 78,
  opts: {
    fill?: string;
    gridColor?: string;
    label?: string;
    showSourceGrid?: boolean;
  } = {}
): void {
  const fill = opts.fill ?? '#d4a348';
  const gridCol = opts.gridColor ?? '#713f12';

  d.group({ className: 'ad-data-texturesphere' }, () => {
    if (opts.showSourceGrid !== false) {
      const gx = 46;
      const gy = cy - r;
      const cell = (r * 2) / 6;
      d.text(gx + r, gy - 16, '2-D texture image', { fontSize: 12.5, weight: 700 });
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
          d.rect(gx + col * cell, gy + row * cell, cell, cell, {
            rx: 0,
            fill: (row + col) % 2 === 0 ? '#5c240c' : '#fef9c3',
            stroke: 'none',
          });
        }
      }
      d.rect(gx, gy, r * 2, r * 2, { rx: 0, fill: 'none', stroke: d.theme.fg, strokeWidth: 1.2 });
      d.arrow([gx + r * 2 + 22, cy], [cx - r - 22, cy], {
        label: 'wrap onto surface',
        stroke: d.theme.fg,
        strokeWidth: 1.8,
      });
    }

    d.text(cx, cy - r - 16, opts.label ?? '3-D textured sphere', { fontSize: 12.5, weight: 700 });
    d.circle(cx, cy, r, { fill, stroke: d.theme.fg, strokeWidth: 1.8 });

    // Latitude ellipses/curves
    for (const frac of [-0.65, -0.32, 0, 0.32, 0.65]) {
      const ly = cy + frac * r;
      const halfW = Math.sqrt(Math.max(0, 1 - frac * frac)) * r;
      d.line(cx - halfW, ly, cx + halfW, ly, { stroke: gridCol, strokeWidth: 1, opacity: 0.75 });
    }
    // Longitude ellipses
    for (const rxFrac of [0.28, 0.58, 0.84]) {
      d.ellipse(cx, cy, r * rxFrac, r, {
        fill: 'none',
        stroke: gridCol,
        strokeWidth: 1,
        opacity: 0.75,
      });
    }
    d.line(cx, cy - r, cx, cy + r, { stroke: gridCol, strokeWidth: 1, opacity: 0.75 });
  });
}

export interface PieSlice {
  label: string;
  value: number;
  color?: string;
}

export interface PieChartOptions {
  cx?: number;
  cy?: number;
  radius?: number;
  donut?: boolean;
  innerRadiusRatio?: number;
  title?: string;
  subtitle?: string;
  centerLabel?: string;
  showPercentages?: boolean;
  showLegend?: boolean;
  colors?: string[];
}

/**
 * Renders a publication-quality Pie or Donut chart with percentage annotations and legend.
 */
export function drawPieChart(
  d: AkshaDiagram,
  slices: PieSlice[],
  opts: PieChartOptions = {}
): void {
  const valid = slices.filter((s) => s.value > 0);
  if (valid.length === 0) return;

  const total = valid.reduce((sum, s) => sum + s.value, 0);
  const palette = opts.colors ?? DEFAULT_PALETTE;
  const showLegend = opts.showLegend !== false;
  const r = opts.radius ?? Math.min(d.width * 0.28, d.height * 0.36);
  const cx = opts.cx ?? (showLegend ? d.width * 0.36 : d.width / 2);
  const cy = opts.cy ?? d.height * 0.54;
  const innerR = opts.donut ? r * (opts.innerRadiusRatio ?? 0.52) : 0;

  d.group({ className: 'ad-data-piechart' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);

    let angle = -Math.PI / 2;
    valid.forEach((slice, idx) => {
      const frac = slice.value / total;
      const span = frac * Math.PI * 2;
      const endAngle = angle + span;
      const col = slice.color ?? palette[idx % palette.length];
      const largeArc = span > Math.PI ? 1 : 0;

      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);

      let pathD: string;
      if (valid.length === 1) {
        pathD = `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`;
      } else if (innerR > 0) {
        const ix1 = cx + innerR * Math.cos(endAngle);
        const iy1 = cy + innerR * Math.sin(endAngle);
        const ix2 = cx + innerR * Math.cos(angle);
        const iy2 = cy + innerR * Math.sin(angle);
        pathD = [
          `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
          `A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
          `L ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
          `A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)}`,
          'Z',
        ].join(' ');
      } else {
        pathD = [
          `M ${cx.toFixed(2)} ${cy.toFixed(2)}`,
          `L ${x1.toFixed(2)} ${y1.toFixed(2)}`,
          `A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
          'Z',
        ].join(' ');
      }

      d.path(pathD, {
        fill: col,
        stroke: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg,
        strokeWidth: 1.8,
      });

      if (opts.showPercentages !== false && frac >= 0.06) {
        const midAng = angle + span / 2;
        const labelR = innerR > 0 ? (r + innerR) / 2 : r * 0.64;
        d.text(cx + labelR * Math.cos(midAng), cy + labelR * Math.sin(midAng), `${Math.round(frac * 100)}%`, {
          fontSize: 11.5,
          fill: '#ffffff',
          weight: 700,
        });
      }

      angle = endAngle;
    });

    if (opts.donut && (opts.centerLabel || total > 0)) {
      d.text(cx, cy - 5, opts.centerLabel ?? String(Math.round(total * 100) / 100), {
        fontSize: 16,
        weight: 700,
        fill: d.theme.fg,
      });
      d.text(cx, cy + 12, opts.centerLabel ? 'Total' : 'Total', {
        fontSize: 9.5,
        fill: d.theme.muted,
      });
    }

    if (showLegend) {
      const legX = cx + r + 34;
      const startY = cy - ((valid.length - 1) * 26) / 2;
      valid.forEach((slice, idx) => {
        const col = slice.color ?? palette[idx % palette.length];
        const ly = startY + idx * 26;
        const pct = Math.round((slice.value / total) * 100);
        d.rect(legX, ly - 6, 14, 12, { rx: 3, fill: col, stroke: 'none' });
        d.text(legX + 22, ly, `${slice.label} (${pct}%)`, {
          fontSize: 11.5,
          anchor: 'start',
          fill: d.theme.fg,
        });
      });
    }
  });
}

export interface BubblePoint {
  x: number;
  y: number;
  size: number;
  label?: string;
  color?: string;
}

export interface BubblePlotOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  title?: string;
  subtitle?: string;
  xLabel?: string;
  yLabel?: string;
  minRadius?: number;
  maxRadius?: number;
  regression?: boolean;
  colors?: string[];
}

/**
 * Renders a 2D bubble / scatter plot with linear axes, gridlines, scaled bubble radii, and labels.
 */
export function drawBubblePlot(
  d: AkshaDiagram,
  points: BubblePoint[],
  opts: BubblePlotOptions = {}
): void {
  if (points.length === 0) return;

  const boxX = opts.x ?? 64;
  const boxY = opts.y ?? 44;
  const boxW = opts.width ?? d.width - 96;
  const boxH = opts.height ?? d.height - 96;
  const palette = opts.colors ?? DEFAULT_PALETTE;

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const sizes = points.map((p) => Math.max(0.1, p.size));

  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const xPad = (xMax - xMin || 1) * 0.16;
  const yPad = (yMax - yMin || 1) * 0.18;

  const xScale = scaleLinear().domain([xMin - xPad, xMax + xPad]).range([boxX, boxX + boxW]);
  const yScale = scaleLinear().domain([yMin - yPad, yMax + yPad]).range([boxY + boxH, boxY]);
  const rScale = scaleLinear()
    .domain([Math.min(...sizes), Math.max(...sizes) === Math.min(...sizes) ? Math.min(...sizes) + 1 : Math.max(...sizes)])
    .range([opts.minRadius ?? 8, opts.maxRadius ?? 30]);

  d.group({ className: 'ad-data-bubbleplot' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);

    for (const tx of xScale.ticks(5)) {
      const px = xScale(tx);
      d.line(px, boxY, px, boxY + boxH, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(px, boxY + boxH + 15, String(tx), { fontSize: 10, fill: d.theme.muted });
    }
    for (const ty of yScale.ticks(5)) {
      const py = yScale(ty);
      d.line(boxX, py, boxX + boxW, py, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(boxX - 8, py, String(ty), { fontSize: 10, anchor: 'end', fill: d.theme.muted });
    }

    d.line(boxX, boxY, boxX, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });
    d.line(boxX, boxY + boxH, boxX + boxW, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });

    if (opts.regression && points.length >= 2) {
      const n = points.length;
      const mx = xs.reduce((a, b) => a + b, 0) / n;
      const my = ys.reduce((a, b) => a + b, 0) / n;
      let num = 0;
      let den = 0;
      let ssTot = 0;
      for (let i = 0; i < n; i++) {
        num += (xs[i] - mx) * (ys[i] - my);
        den += (xs[i] - mx) ** 2;
        ssTot += (ys[i] - my) ** 2;
      }
      const slope = den > 1e-9 ? num / den : 0;
      const intercept = my - slope * mx;
      let ssRes = 0;
      for (let i = 0; i < n; i++) {
        ssRes += (ys[i] - (slope * xs[i] + intercept)) ** 2;
      }
      const r2 = ssTot > 1e-9 ? 1 - ssRes / ssTot : 1;
      const rx1 = xMin - xPad * 0.4;
      const rx2 = xMax + xPad * 0.4;
      d.line(xScale(rx1), yScale(slope * rx1 + intercept), xScale(rx2), yScale(slope * rx2 + intercept), {
        stroke: d.theme.danger,
        strokeWidth: 1.8,
        dash: '5 3',
      });
      d.text(boxX + boxW - 8, boxY + 12, `R² = ${r2.toFixed(2)}`, {
        fontSize: 10,
        anchor: 'end',
        weight: 700,
        fill: d.theme.danger,
      });
    }

    if (opts.xLabel) {
      d.text(boxX + boxW / 2, boxY + boxH + 34, opts.xLabel, { fontSize: 11.5, fill: d.theme.muted });
    }
    if (opts.yLabel) {
      d.text(18, boxY + boxH / 2, opts.yLabel, { fontSize: 11.5, fill: d.theme.muted, rotate: -90 });
    }

    points.forEach((pt, idx) => {
      const px = xScale(pt.x);
      const py = yScale(pt.y);
      const pr = rScale(Math.max(0.1, pt.size));
      const col = pt.color ?? palette[idx % palette.length];

      d.circle(px, py, pr, {
        fill: col,
        stroke: col,
        strokeWidth: 2,
        opacity: 0.55,
      });
      d.circle(px, py, pr, {
        fill: 'none',
        stroke: col,
        strokeWidth: 1.8,
      });

      if (pt.label) {
        d.text(px, py, pt.label, {
          fontSize: 10.5,
          fill: d.theme.fg,
          weight: 700,
        });
      }
    });
  });
}

export * from './dataPhd.js';
export * from './dataChartsExtra.js';
