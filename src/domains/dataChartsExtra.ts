import { scaleLinear } from 'd3-scale';
import { AkshaDiagram } from '../core/canvas.js';
import { drawFigureHeader } from '../core/svgDefs.js';
import {
  DEFAULT_PALETTE,
  mapHeatmapColor,
  type DataSeries,
  type HeatmapPalette,
} from './data.js';

export interface BasicChartFrameOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  title?: string;
  subtitle?: string;
  xLabel?: string;
  yLabel?: string;
  colors?: string[];
  palette?: HeatmapPalette;
}

interface PlotBox {
  bx: number;
  by: number;
  bw: number;
  bh: number;
}

function resolvePlotBox(d: AkshaDiagram, opts: BasicChartFrameOptions, hasRightColorbar = false): PlotBox {
  const bx = opts.x ?? 62;
  const by = opts.y ?? (opts.subtitle ? 54 : 42);
  const bw = opts.width ?? (d.width - bx - (hasRightColorbar ? 78 : 28));
  const bh = opts.height ?? (d.height - by - 54);
  return { bx, by, bw, bh };
}

function drawCartesianFrame(
  d: AkshaDiagram,
  box: PlotBox,
  xDom: [number, number],
  yDom: [number, number],
  opts: BasicChartFrameOptions,
  xCatLabels?: Array<string | number>
) {
  const xScale = scaleLinear().domain(xDom).range([box.bx, box.bx + box.bw]);
  const yScale = scaleLinear().domain(yDom).range([box.by + box.bh, box.by]);

  drawFigureHeader(d, opts.title, opts.subtitle);

  for (const ty of yScale.ticks(5)) {
    const py = yScale(ty);
    d.line(box.bx, py, box.bx + box.bw, py, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
    d.text(box.bx - 8, py, Number.isInteger(ty) ? String(ty) : ty.toFixed(1), {
      fontSize: 10,
      anchor: 'end',
      fill: d.theme.muted,
    });
  }

  if (xCatLabels && xCatLabels.length > 0) {
    const slotW = box.bw / Math.max(1, xCatLabels.length);
    xCatLabels.forEach((lbl, i) => {
      const px = xCatLabels.length > 1 ? xScale(i) : box.bx + slotW * (i + 0.5);
      d.line(px, box.by, px, box.by + box.bh, { stroke: d.theme.grid, strokeWidth: 0.7, dash: '2 4' });
      d.text(px, box.by + box.bh + 15, String(lbl), { fontSize: 10, fill: d.theme.fg });
    });
  } else {
    for (const tx of xScale.ticks(5)) {
      const px = xScale(tx);
      d.line(px, box.by, px, box.by + box.bh, { stroke: d.theme.grid, strokeWidth: 0.8, dash: '3 3' });
      d.text(px, box.by + box.bh + 15, Number.isInteger(tx) ? String(tx) : tx.toFixed(1), {
        fontSize: 10,
        fill: d.theme.muted,
      });
    }
  }

  d.line(box.bx, box.by, box.bx, box.by + box.bh, { stroke: d.theme.fg, strokeWidth: 1.4 });
  d.line(box.bx, box.by + box.bh, box.bx + box.bw, box.by + box.bh, { stroke: d.theme.fg, strokeWidth: 1.4 });

  if (opts.xLabel) {
    d.text(box.bx + box.bw / 2, box.by + box.bh + 34, opts.xLabel, { fontSize: 11.5, fill: d.theme.muted });
  }
  if (opts.yLabel) {
    d.text(18, box.by + box.bh / 2, opts.yLabel, { fontSize: 11.5, fill: d.theme.muted, rotate: -90 });
  }
  return { xScale, yScale };
}

function drawColorbar(
  d: AkshaDiagram,
  x: number,
  y: number,
  h: number,
  minV: number,
  maxV: number,
  palette: HeatmapPalette,
  label?: string
): void {
  const steps = 18;
  const barW = 14;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const val = maxV - t * (maxV - minV);
    const { fill } = mapHeatmapColor(val, minV, maxV, palette);
    const sy = y + (i / steps) * h;
    d.rect(x, sy, barW, h / steps + 1, { fill, stroke: 'none' });
  }
  d.rect(x, y, barW, h, { fill: 'none', stroke: d.theme.fg, strokeWidth: 0.8 });
  d.text(x + barW + 6, y + 6, Number.isInteger(maxV) ? String(maxV) : maxV.toFixed(2), { fontSize: 9.5, anchor: 'start', fill: d.theme.muted });
  d.text(x + barW + 6, y + h - 4, Number.isInteger(minV) ? String(minV) : minV.toFixed(2), { fontSize: 9.5, anchor: 'start', fill: d.theme.muted });
  if (label) {
    d.text(x + barW + 26, y + h / 2, label, { fontSize: 10, fill: d.theme.muted, rotate: -90 });
  }
}

export interface StemPlotOptions extends BasicChartFrameOptions {
  baseline?: number;
  color?: string;
}

/** Matplotlib `stem(x, y)` lollipop-stem discrete sequence chart. */
export function drawStemPlot(
  d: AkshaDiagram,
  xVals: number[],
  yVals: number[],
  opts: StemPlotOptions = {}
): void {
  const n = Math.min(xVals.length, yVals.length);
  if (n === 0) return;

  const box = resolvePlotBox(d, opts);
  const base = opts.baseline ?? 0;
  const xMin = Math.min(...xVals);
  const xMax = Math.max(...xVals);
  const yMin = Math.min(base, ...yVals);
  const yMax = Math.max(base, ...yVals);
  const xPad = (xMax - xMin || 1) * 0.1;
  const yPad = (yMax - yMin || 1) * 0.14;
  const col = opts.color ?? DEFAULT_PALETTE[0];

  d.group({ className: 'ad-data-stemplot' }, () => {
    const { xScale, yScale } = drawCartesianFrame(d, box, [xMin - xPad, xMax + xPad], [yMin - yPad, yMax + yPad], opts);
    const yBase = yScale(base);
    d.line(box.bx, yBase, box.bx + box.bw, yBase, { stroke: d.theme.danger, strokeWidth: 1.5, dash: '4 2' });

    for (let i = 0; i < n; i++) {
      const px = xScale(xVals[i]);
      const py = yScale(yVals[i]);
      d.line(px, yBase, px, py, { stroke: col, strokeWidth: 1.8 });
      d.circle(px, py, 4.4, { fill: col, stroke: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg, strokeWidth: 1.4 });
    }
  });
}

export interface StairsPlotOptions extends BasicChartFrameOptions {
  fillArea?: boolean;
  color?: string;
}

/** Matplotlib `stairs(values)` / piecewise constant step histogram chart. */
export function drawStairsPlot(
  d: AkshaDiagram,
  values: number[],
  edges?: number[],
  opts: StairsPlotOptions = {}
): void {
  if (values.length === 0) return;
  const xEdges = edges && edges.length === values.length + 1
    ? edges
    : Array.from({ length: values.length + 1 }, (_, i) => i);

  const box = resolvePlotBox(d, opts);
  const yMin = Math.min(0, ...values);
  const yMax = Math.max(0, ...values);
  const yPad = (yMax - yMin || 1) * 0.12;
  const col = opts.color ?? DEFAULT_PALETTE[0];

  d.group({ className: 'ad-data-stairsplot' }, () => {
    const { xScale, yScale } = drawCartesianFrame(d, box, [xEdges[0], xEdges[xEdges.length - 1]], [yMin, yMax + yPad], opts);
    const yZero = yScale(0);
    const parts: string[] = [`M ${xScale(xEdges[0]).toFixed(1)} ${yZero.toFixed(1)}`];
    for (let i = 0; i < values.length; i++) {
      const py = yScale(values[i]);
      parts.push(`L ${xScale(xEdges[i]).toFixed(1)} ${py.toFixed(1)}`, `L ${xScale(xEdges[i + 1]).toFixed(1)} ${py.toFixed(1)}`);
    }
    const linePath = parts.join(' ');
    if (opts.fillArea !== false) {
      d.path(`${linePath} L ${xScale(xEdges[xEdges.length - 1]).toFixed(1)} ${yZero.toFixed(1)} Z`, {
        fill: col,
        opacity: 0.22,
        stroke: 'none',
      });
    }
    d.path(linePath, { fill: 'none', stroke: col, strokeWidth: 2.3 });
  });
}

export interface FillBetweenOptions extends BasicChartFrameOptions {
  color?: string;
  bandLabel?: string;
}

/** Matplotlib `fill_between(x, y1, y2)` & Seaborn confidence-interval ribbon plot. */
export function drawFillBetween(
  d: AkshaDiagram,
  xVals: number[],
  yLow: number[],
  yHigh: number[],
  yMean?: number[],
  opts: FillBetweenOptions = {}
): void {
  const n = Math.min(xVals.length, yLow.length, yHigh.length);
  if (n < 2) return;

  const box = resolvePlotBox(d, opts);
  const allY = [...yLow.slice(0, n), ...yHigh.slice(0, n), ...(yMean ?? [])];
  const yMin = Math.min(...allY);
  const yMax = Math.max(...allY);
  const yPad = (yMax - yMin || 1) * 0.14;
  const col = opts.color ?? DEFAULT_PALETTE[0];

  d.group({ className: 'ad-data-fillbetween' }, () => {
    const { xScale, yScale } = drawCartesianFrame(d, box, [xVals[0], xVals[n - 1]], [yMin - yPad, yMax + yPad], opts);
    const topPts = Array.from({ length: n }, (_, i) => `${xScale(xVals[i]).toFixed(1)} ${yScale(yHigh[i]).toFixed(1)}`);
    const botPts = Array.from({ length: n }, (_, i) => `${xScale(xVals[n - 1 - i]).toFixed(1)} ${yScale(yLow[n - 1 - i]).toFixed(1)}`);
    d.path(`M ${topPts.join(' L ')} L ${botPts.join(' L ')} Z`, {
      fill: col,
      opacity: 0.24,
      stroke: 'none',
    });
    d.path(`M ${topPts.join(' L ')}`, { fill: 'none', stroke: col, strokeWidth: 1, dash: '3 2', opacity: 0.65 });
    d.path(`M ${botPts.reverse().join(' L ')}`, { fill: 'none', stroke: col, strokeWidth: 1, dash: '3 2', opacity: 0.65 });

    const center = yMean && yMean.length === n ? yMean : xVals.slice(0, n).map((_, i) => (yLow[i] + yHigh[i]) / 2);
    const midPts = center.map((y, i) => `${xScale(xVals[i]).toFixed(1)} ${yScale(y).toFixed(1)}`);
    d.path(`M ${midPts.join(' L ')}`, { fill: 'none', stroke: col, strokeWidth: 2.5 });

    if (opts.bandLabel) {
      d.text(box.bx + box.bw - 8, box.by + 14, opts.bandLabel, {
        fontSize: 10,
        anchor: 'end',
        weight: 600,
        fill: col,
      });
    }
  });
}

export interface PointPlotOptions extends BasicChartFrameOptions {
  joinLines?: boolean;
}

/** Matplotlib `errorbar(x, y, yerr)` & Seaborn `pointplot` categorical confidence intervals. */
export function drawPointPlot(
  d: AkshaDiagram,
  categories: Array<string | number>,
  series: DataSeries[],
  opts: PointPlotOptions = {}
): void {
  if (categories.length === 0 || series.length === 0) return;

  const box = resolvePlotBox(d, opts);
  const allVals: number[] = [];
  for (const s of series) {
    s.values.forEach((v, i) => {
      const e = s.errors?.[i] ?? 0;
      allVals.push(v - e, v + e);
    });
  }
  const yMin = Math.min(...allVals);
  const yMax = Math.max(...allVals);
  const yPad = (yMax - yMin || 1) * 0.15;
  const palette = opts.colors ?? DEFAULT_PALETTE;

  d.group({ className: 'ad-data-pointplot' }, () => {
    const { xScale, yScale } = drawCartesianFrame(
      d,
      box,
      [-0.4, Math.max(0.4, categories.length - 0.6)],
      [yMin - yPad, yMax + yPad],
      opts,
      categories
    );

    series.forEach((s, si) => {
      const col = s.color ?? palette[si % palette.length];
      const offset = (si - (series.length - 1) / 2) * 8;
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < categories.length; i++) {
        const val = s.values[i] ?? 0;
        const err = s.errors?.[i] ?? 0;
        const px = xScale(i) + offset;
        const py = yScale(val);
        pts.push([px, py]);
        if (err > 0) {
          const pyTop = yScale(val + err);
          const pyBot = yScale(val - err);
          d.line(px, pyTop, px, pyBot, { stroke: col, strokeWidth: 1.8 });
          d.line(px - 4.5, pyTop, px + 4.5, pyTop, { stroke: col, strokeWidth: 1.6 });
          d.line(px - 4.5, pyBot, px + 4.5, pyBot, { stroke: col, strokeWidth: 1.6 });
        }
      }
      if (opts.joinLines !== false && pts.length > 1) {
        d.path(`M ${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')}`, {
          fill: 'none',
          stroke: col,
          strokeWidth: 2,
        });
      }
      pts.forEach(([px, py]) => {
        d.circle(px, py, 4.2, { fill: col, stroke: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg, strokeWidth: 1.3 });
      });
    });

    if (series.length > 1) {
      series.forEach((s, si) => {
        const col = s.color ?? palette[si % palette.length];
        const lx = box.bx + 12 + si * 95;
        d.circle(lx, box.by + 12, 4, { fill: col });
        d.text(lx + 8, box.by + 12, s.name, { fontSize: 10, anchor: 'start', fill: d.theme.fg });
      });
    }
  });
}

/** Matplotlib `ecdf(x)` & Seaborn `ecdfplot` step empirical cumulative distribution curve. */
export function drawEcdfPlot(
  d: AkshaDiagram,
  groups: DataSeries[],
  opts: BasicChartFrameOptions = {}
): void {
  if (groups.length === 0) return;
  const allVals = groups.flatMap((g) => g.values);
  if (allVals.length === 0) return;

  const box = resolvePlotBox(d, opts);
  const xMin = Math.min(...allVals);
  const xMax = Math.max(...allVals);
  const xPad = (xMax - xMin || 1) * 0.08;
  const palette = opts.colors ?? DEFAULT_PALETTE;

  d.group({ className: 'ad-data-ecdfplot' }, () => {
    const { xScale, yScale } = drawCartesianFrame(d, box, [xMin - xPad, xMax + xPad], [0, 1.05], {
      ...opts,
      yLabel: opts.yLabel ?? 'Proportion (ECDF)',
    });

    groups.forEach((g, gi) => {
      const sorted = [...g.values].sort((a, b) => a - b);
      const col = g.color ?? palette[gi % palette.length];
      const cmds = [`M ${xScale(xMin - xPad).toFixed(1)} ${yScale(0).toFixed(1)}`];
      sorted.forEach((val, idx) => {
        const px = xScale(val);
        const yPrev = yScale(idx / sorted.length);
        const yNext = yScale((idx + 1) / sorted.length);
        cmds.push(`L ${px.toFixed(1)} ${yPrev.toFixed(1)}`, `L ${px.toFixed(1)} ${yNext.toFixed(1)}`);
      });
      cmds.push(`L ${xScale(xMax + xPad).toFixed(1)} ${yScale(1).toFixed(1)}`);
      d.path(cmds.join(' '), { fill: 'none', stroke: col, strokeWidth: 2.3 });
    });

    if (groups.length > 1) {
      groups.forEach((g, gi) => {
        const col = g.color ?? palette[gi % palette.length];
        const lx = box.bx + box.bw - 90;
        const ly = box.by + 16 + gi * 16;
        d.line(lx, ly, lx + 14, ly, { stroke: col, strokeWidth: 2.4 });
        d.text(lx + 18, ly, g.name, { fontSize: 10, anchor: 'start', fill: d.theme.fg });
      });
    }
  });
}

/** Matplotlib `eventplot(D)` multi-track spike & event raster visualization. */
export function drawEventPlot(
  d: AkshaDiagram,
  tracks: DataSeries[],
  opts: BasicChartFrameOptions = {}
): void {
  if (tracks.length === 0) return;
  const allVals = tracks.flatMap((t) => t.values);
  if (allVals.length === 0) return;

  const box = resolvePlotBox(d, { ...opts, x: opts.x ?? 86 });
  const xMin = Math.min(...allVals);
  const xMax = Math.max(...allVals);
  const xPad = (xMax - xMin || 1) * 0.06;
  const palette = opts.colors ?? DEFAULT_PALETTE;
  const rowH = box.bh / tracks.length;

  d.group({ className: 'ad-data-eventplot' }, () => {
    const xScale = scaleLinear().domain([xMin - xPad, xMax + xPad]).range([box.bx, box.bx + box.bw]);
    drawFigureHeader(d, opts.title, opts.subtitle);

    for (const tx of xScale.ticks(6)) {
      const px = xScale(tx);
      d.line(px, box.by, px, box.by + box.bh, { stroke: d.theme.grid, strokeWidth: 0.8, dash: '3 3' });
      d.text(px, box.by + box.bh + 15, Number.isInteger(tx) ? String(tx) : tx.toFixed(1), { fontSize: 10, fill: d.theme.muted });
    }

    tracks.forEach((tr, ti) => {
      const cy = box.by + (ti + 0.5) * rowH;
      const tickH = Math.min(26, rowH * 0.68);
      const col = tr.color ?? palette[ti % palette.length];
      d.text(box.bx - 10, cy, tr.name, { fontSize: 10.5, anchor: 'end', fill: d.theme.fg });
      tr.values.forEach((v) => {
        const px = xScale(v);
        d.line(px, cy - tickH / 2, px, cy + tickH / 2, { stroke: col, strokeWidth: 1.8 });
      });
    });

    d.line(box.bx, box.by + box.bh, box.bx + box.bw, box.by + box.bh, { stroke: d.theme.fg, strokeWidth: 1.4 });
    if (opts.xLabel) d.text(box.bx + box.bw / 2, box.by + box.bh + 34, opts.xLabel, { fontSize: 11.5, fill: d.theme.muted });
  });
}

export interface HexbinPlotOptions extends BasicChartFrameOptions {
  mode?: 'hexbin' | 'hist2d';
  bins?: number;
  scaleLabel?: string;
}

/** Matplotlib `hexbin(x, y)` / `hist2d(x, y)` 2D binned density plot. */
export function drawHexbinPlot(
  d: AkshaDiagram,
  points: Array<[number, number]>,
  opts: HexbinPlotOptions = {}
): void {
  if (points.length === 0) return;
  const box = resolvePlotBox(d, opts, true);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const cols = opts.bins ?? 7;
  const rows = opts.bins ?? 6;
  const pal = opts.palette ?? 'viridis';

  const counts = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (const [vx, vy] of points) {
    const cx = Math.min(cols - 1, Math.max(0, Math.floor(((vx - xMin) / (xMax - xMin || 1)) * cols)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor(((vy - yMin) / (yMax - yMin || 1)) * rows)));
    counts[cy][cx]++;
  }
  const maxC = Math.max(1, ...counts.flat());

  d.group({ className: 'ad-data-hexbin' }, () => {
    drawCartesianFrame(d, box, [xMin, xMax], [yMin, yMax], opts);
    const cellW = box.bw / cols;
    const cellH = box.bh / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cnt = counts[r][c];
        if (cnt === 0) continue;
        const { fill } = mapHeatmapColor(cnt, 0, maxC, pal);
        const offsetX = opts.mode === 'hist2d' ? 0 : (r % 2 === 1 ? cellW * 0.25 : -cellW * 0.25);
        const cx = box.bx + (c + 0.5) * cellW + offsetX;
        const cy = box.by + box.bh - (r + 0.5) * cellH;
        if (opts.mode === 'hist2d') {
          d.rect(box.bx + c * cellW, box.by + box.bh - (r + 1) * cellH, cellW, cellH, {
            fill,
            stroke: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg,
            strokeWidth: 0.6,
          });
        } else {
          const rx = Math.min(cellW, cellH) * 0.48;
          const pts = Array.from({ length: 6 }, (_, k) => {
            const ang = (Math.PI / 3) * k + Math.PI / 6;
            return `${(cx + rx * Math.cos(ang)).toFixed(1)} ${(cy + rx * Math.sin(ang)).toFixed(1)}`;
          });
          d.path(`M ${pts.join(' L ')} Z`, { fill, stroke: d.theme.fg, strokeWidth: 0.4, opacity: 0.92 });
        }
      }
    }
    drawColorbar(d, box.bx + box.bw + 12, box.by, box.bh, 0, maxC, pal, opts.scaleLabel ?? 'Count');
  });
}

/** Seaborn `jointplot`: central scatter + regression paired with top and right marginal histograms. */
export function drawJointPlot(
  d: AkshaDiagram,
  points: Array<[number, number]>,
  opts: BasicChartFrameOptions = {}
): void {
  if (points.length === 0) return;
  const margSize = 54;
  const bx = opts.x ?? 62;
  const by = (opts.y ?? (opts.subtitle ? 52 : 40)) + margSize;
  const bw = d.width - bx - margSize - 26;
  const bh = d.height - by - 50;
  const col = opts.colors?.[0] ?? DEFAULT_PALETTE[0];

  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const xPad = (xMax - xMin || 1) * 0.1;
  const yPad = (yMax - yMin || 1) * 0.1;

  d.group({ className: 'ad-data-jointplot' }, () => {
    const { xScale, yScale } = drawCartesianFrame(
      d,
      { bx, by, bw, bh },
      [xMin - xPad, xMax + xPad],
      [yMin - yPad, yMax + yPad],
      opts
    );

    const bins = 8;
    const xCounts = Array(bins).fill(0);
    const yCounts = Array(bins).fill(0);
    points.forEach(([px, py]) => {
      xCounts[Math.min(bins - 1, Math.floor(((px - xMin) / (xMax - xMin || 1)) * bins))]++;
      yCounts[Math.min(bins - 1, Math.floor(((py - yMin) / (yMax - yMin || 1)) * bins))]++;
    });
    const maxXc = Math.max(1, ...xCounts);
    const maxYc = Math.max(1, ...yCounts);

    // Top marginal histogram
    const topBarW = bw / bins;
    xCounts.forEach((cnt, i) => {
      const h = (cnt / maxXc) * (margSize - 10);
      d.rect(bx + i * topBarW + 1, by - 4 - h, topBarW - 2, h, {
        rx: 2,
        fill: col,
        opacity: 0.45,
        stroke: col,
        strokeWidth: 0.8,
      });
    });

    // Right marginal histogram
    const rightBarH = bh / bins;
    yCounts.forEach((cnt, i) => {
      const w = (cnt / maxYc) * (margSize - 10);
      d.rect(bx + bw + 4, by + bh - (i + 1) * rightBarH + 1, w, rightBarH - 2, {
        rx: 2,
        fill: col,
        opacity: 0.45,
        stroke: col,
        strokeWidth: 0.8,
      });
    });

    // Scatter points
    points.forEach(([px, py]) => {
      d.circle(xScale(px), yScale(py), 3.6, { fill: col, opacity: 0.72, stroke: '#ffffff', strokeWidth: 0.7 });
    });
  });
}

export interface ContourPlotOptions extends BasicChartFrameOptions {
  mode?: 'contour' | 'contourf' | 'pcolormesh';
  scaleLabel?: string;
}

/** Matplotlib `contour` / `contourf` / `pcolormesh` 2D gridded field visualization. */
export function drawContourPlot(
  d: AkshaDiagram,
  matrix: number[][],
  opts: ContourPlotOptions = {}
): void {
  const rows = matrix.length;
  const cols = matrix[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return;

  const box = resolvePlotBox(d, opts, true);
  const flat = matrix.flat();
  const minV = Math.min(...flat);
  const maxV = Math.max(...flat);
  const pal = opts.palette ?? 'viridis';
  const mode = opts.mode ?? 'contourf';

  d.group({ className: 'ad-data-contourplot' }, () => {
    drawCartesianFrame(d, box, [0, cols - 1], [0, rows - 1], opts);
    const cellW = box.bw / cols;
    const cellH = box.bh / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = matrix[r][c];
        const { fill } = mapHeatmapColor(v, minV, maxV, pal);
        const rx = box.bx + c * cellW;
        const ry = box.by + (rows - 1 - r) * cellH;
        if (mode !== 'contour') {
          d.rect(rx, ry, cellW + 0.6, cellH + 0.6, {
            rx: mode === 'contourf' ? Math.min(cellW, cellH) * 0.2 : 0,
            fill,
            stroke: mode === 'pcolormesh' ? d.theme.grid : 'none',
            strokeWidth: 0.5,
          });
        }
        if (mode !== 'pcolormesh') {
          // Draw crisp contour boundary arc inside peak bands
          const norm = (v - minV) / (maxV - minV || 1);
          if (Math.abs((norm * 5) % 1 - 0.5) < 0.2) {
            d.ellipse(rx + cellW / 2, ry + cellH / 2, cellW * 0.44, cellH * 0.44, {
              fill: 'none',
              stroke: mode === 'contour' ? fill : '#ffffff',
              strokeWidth: 1.1,
              opacity: mode === 'contour' ? 0.95 : 0.6,
            });
          }
        }
      }
    }
    drawColorbar(d, box.bx + box.bw + 12, box.by, box.bh, minV, maxV, pal, opts.scaleLabel ?? 'Z(x, y)');
  });
}

export interface GridFieldOptions extends BasicChartFrameOptions {
  mode?: 'quiver' | 'stream' | 'barbs';
}

/** Matplotlib `quiver(X,Y,U,V)` / `streamplot(X,Y,U,V)` / `barbs(X,Y,U,V)` regular vector field plot. */
export function drawGridFieldPlot(
  d: AkshaDiagram,
  opts: GridFieldOptions = {}
): void {
  const mode = opts.mode ?? 'quiver';
  const box = resolvePlotBox(d, opts);
  const cols = 8;
  const rows = 6;
  const pal = opts.palette ?? 'viridis';

  d.group({ className: 'ad-data-gridfield' }, () => {
    const { xScale, yScale } = drawCartesianFrame(d, box, [-3, 3], [-2, 2], opts);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = -2.6 + (c / (cols - 1)) * 5.2;
        const y = -1.7 + (r / (rows - 1)) * 3.4;
        const u = -y * 0.8 + 0.25 * Math.cos(x);
        const v = x * 0.55 + 0.2 * Math.sin(y);
        const mag = Math.hypot(u, v) || 1;
        const px = xScale(x);
        const py = yScale(y);
        const len = Math.min(24, 9 + mag * 5);
        const dx = (u / mag) * len;
        const dy = -(v / mag) * len;
        const { fill: col } = mapHeatmapColor(mag, 0.3, 2.4, pal);

        if (mode === 'stream') {
          const x0 = px - dx * 0.45;
          const y0 = py - dy * 0.45;
          const x1 = px + dx * 0.65;
          const y1 = py + dy * 0.65;
          const cx = px + dx * 0.55 - dy * 0.18;
          const cy = py + dy * 0.55 + dx * 0.18;
          d.path(`M ${x0.toFixed(1)} ${y0.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`, {
            fill: 'none',
            stroke: col,
            strokeWidth: 1.6,
          });
          const ang = Math.atan2(y1 - cy, x1 - cx);
          const hx1 = x1 - 5.2 * Math.cos(ang - 0.5);
          const hy1 = y1 - 5.2 * Math.sin(ang - 0.5);
          const hx2 = x1 - 5.2 * Math.cos(ang + 0.5);
          const hy2 = y1 - 5.2 * Math.sin(ang + 0.5);
          d.path(`M ${hx1.toFixed(1)} ${hy1.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${hx2.toFixed(1)} ${hy2.toFixed(1)}`, {
            fill: 'none',
            stroke: col,
            strokeWidth: 1.4,
          });
        } else if (mode === 'barbs') {
          d.line(px, py, px + dx, py + dy, { stroke: d.theme.fg, strokeWidth: 1.3 });
          const nx = -dy * 0.32;
          const ny = dx * 0.32;
          d.line(px + dx * 0.78, py + dy * 0.78, px + dx * 0.78 + nx, py + dy * 0.78 + ny, { stroke: d.theme.fg, strokeWidth: 1.2 });
          if (mag > 1.2) {
            d.line(px + dx * 0.55, py + dy * 0.55, px + dx * 0.55 + nx * 0.75, py + dy * 0.55 + ny * 0.75, { stroke: d.theme.fg, strokeWidth: 1.1 });
          }
          d.circle(px, py, 2.2, { fill: col });
        } else {
          d.arrow([px - dx * 0.35, py - dy * 0.35], [px + dx * 0.55, py + dy * 0.55], {
            stroke: col,
            strokeWidth: 1.65,
            headSize: 5.5,
          });
        }
      }
    }
  });
}

export interface TriPlotOptions extends BasicChartFrameOptions {
  mode?: 'triplot' | 'tripcolor' | 'tricontour' | 'tricontourf';
}

/** Matplotlib `triplot` / `tripcolor` / `tricontour` / `tricontourf` on unstructured scattered points. */
export function drawTriPlot(
  d: AkshaDiagram,
  points: Array<[number, number, number]>,
  opts: TriPlotOptions = {}
): void {
  if (points.length < 3) return;
  const box = resolvePlotBox(d, opts, opts.mode !== 'triplot');
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const zs = points.map((p) => p[2]);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const zMin = Math.min(...zs);
  const zMax = Math.max(...zs);
  const mode = opts.mode ?? 'tripcolor';
  const pal = opts.palette ?? 'plasma';

  // Simple deterministic fan/nearest Delaunay-compatible triangulation over sorted unstructured nodes
  const sortedIdx = points.map((_, i) => i).sort((a, b) => points[a][0] - points[b][0] || points[a][1] - points[b][1]);
  const tris: Array<[number, number, number]> = [];
  for (let i = 0; i < sortedIdx.length - 2; i++) {
    tris.push([sortedIdx[i], sortedIdx[i + 1], sortedIdx[i + 2]]);
    if (i + 3 < sortedIdx.length) {
      tris.push([sortedIdx[i], sortedIdx[i + 2], sortedIdx[i + 3]]);
    }
  }

  d.group({ className: 'ad-data-triplot' }, () => {
    const { xScale, yScale } = drawCartesianFrame(d, box, [xMin - 0.5, xMax + 0.5], [yMin - 0.5, yMax + 0.5], opts);
    tris.forEach(([ia, ib, ic]) => {
      const pa = points[ia];
      const pb = points[ib];
      const pc = points[ic];
      const zMean = (pa[2] + pb[2] + pc[2]) / 3;
      const { fill } = mapHeatmapColor(zMean, zMin, zMax, pal);
      const pathD = `M ${xScale(pa[0]).toFixed(1)} ${yScale(pa[1]).toFixed(1)} L ${xScale(pb[0]).toFixed(1)} ${yScale(pb[1]).toFixed(1)} L ${xScale(pc[0]).toFixed(1)} ${yScale(pc[1]).toFixed(1)} Z`;
      d.path(pathD, {
        fill: mode === 'triplot' ? 'none' : fill,
        opacity: mode === 'tricontour' ? 0.14 : mode === 'triplot' ? 1 : 0.85,
        stroke: mode === 'tricontourf' ? 'rgba(255,255,255,0.4)' : d.theme.fg,
        strokeWidth: mode === 'triplot' ? 1.2 : 0.8,
      });
    });
    points.forEach(([px, py]) => {
      d.circle(xScale(px), yScale(py), 3, { fill: d.theme.fg });
    });
    if (mode !== 'triplot') {
      drawColorbar(d, box.bx + box.bw + 12, box.by, box.bh, zMin, zMax, pal, 'Z');
    }
  });
}

export interface Plot3DOptions extends BasicChartFrameOptions {
  mode?: 'scatter' | 'line' | 'stem' | 'bar3d' | 'voxels' | 'wireframe' | 'surface' | 'trisurf' | 'quiver' | 'fill_between';
}

/**
 * Isometric 3D & Volumetric visualizer covering Matplotlib `mpl_toolkits.mplot3d`:
 * `scatter`, `plot`, `stem`, `bar3d`, `voxels`, `plot_surface`, `plot_wireframe`, `plot_trisurf`, `quiver`, `fill_between`.
 */
export function drawPlot3D(d: AkshaDiagram, opts: Plot3DOptions = {}): void {
  const mode = opts.mode ?? 'surface';
  const cx = d.width * 0.5;
  const cy = d.height * 0.54;
  const s = Math.min(d.width, d.height) * 0.25;
  const proj = (x: number, y: number, z: number): [number, number] => [
    cx + (x - y) * s * 0.86,
    cy + (x + y) * s * 0.42 - z * s * 0.85,
  ];
  const pal = opts.palette ?? 'viridis';

  d.group({ className: `ad-data-plot3d ad-data-plot3d-${mode}` }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);

    // 3D bounding grid floor & coordinate triad
    for (let t = -1; t <= 1; t += 0.5) {
      d.line(...proj(t, -1, 0), ...proj(t, 1, 0), { stroke: d.theme.grid, strokeWidth: 0.7 });
      d.line(...proj(-1, t, 0), ...proj(1, t, 0), { stroke: d.theme.grid, strokeWidth: 0.7 });
    }
    d.arrow(proj(-1, -1, 0), proj(1.15, -1, 0), { stroke: d.theme.fg, strokeWidth: 1.4, headSize: 6 });
    d.arrow(proj(-1, -1, 0), proj(-1, 1.15, 0), { stroke: d.theme.fg, strokeWidth: 1.4, headSize: 6 });
    d.arrow(proj(-1, -1, 0), proj(-1, -1, 1.25), { stroke: d.theme.fg, strokeWidth: 1.4, headSize: 6 });
    d.text(...proj(1.22, -1, 0), 'X', { fontSize: 10.5, weight: 700, fill: d.theme.fg });
    d.text(...proj(-1, 1.22, 0), 'Y', { fontSize: 10.5, weight: 700, fill: d.theme.fg });
    d.text(...proj(-1, -1, 1.33), 'Z', { fontSize: 10.5, weight: 700, fill: d.theme.fg });

    if (mode === 'bar3d' || mode === 'voxels') {
      const cells = mode === 'voxels' ? [[-0.6, -0.6, 0.4], [0, -0.6, 0.7], [-0.6, 0, 0.8], [0, 0, 1.0], [0.5, 0.4, 0.5]] : [[-0.6, -0.4, 0.45], [0, -0.4, 0.82], [0.5, -0.4, 0.58], [-0.4, 0.3, 0.72], [0.2, 0.3, 0.96]];
      cells.forEach(([x, y, z], i) => {
        const w = 0.35;
        const { fill } = mapHeatmapColor(z, 0.3, 1.0, pal);
        const top = [proj(x, y, z), proj(x + w, y, z), proj(x + w, y + w, z), proj(x, y + w, z)];
        const left = [proj(x, y + w, 0), proj(x + w, y + w, 0), proj(x + w, y + w, z), proj(x, y + w, z)];
        const right = [proj(x + w, y, 0), proj(x + w, y + w, 0), proj(x + w, y + w, z), proj(x + w, y, z)];
        d.path(`M ${left.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L ')} Z`, { fill, opacity: 0.78, stroke: d.theme.fg, strokeWidth: 0.8 });
        d.path(`M ${right.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L ')} Z`, { fill, opacity: 0.62, stroke: d.theme.fg, strokeWidth: 0.8 });
        d.path(`M ${top.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L ')} Z`, { fill, opacity: 0.96, stroke: d.theme.fg, strokeWidth: 0.8 });
        if (i === 0 && mode === 'voxels') {
          d.circle(...proj(0.2, 0.2, 1.15), 1, { fill: 'none' });
        }
      });
    } else if (mode === 'line' || mode === 'scatter' || mode === 'stem' || mode === 'fill_between') {
      const steps = 18;
      const pts: Array<[number, number, number]> = Array.from({ length: steps }, (_, i) => {
        const t = (i / (steps - 1)) * 2.8 * Math.PI;
        return [Math.cos(t) * 0.72, Math.sin(t) * 0.72, 0.15 + (i / steps) * 0.95];
      });
      if (mode === 'fill_between') {
        const top = pts.map(([x, y, z]) => proj(x, y, z));
        const bot = pts.slice().reverse().map(([x, y]) => proj(x, y, 0));
        d.path(`M ${[...top, ...bot].map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L ')} Z`, {
          fill: DEFAULT_PALETTE[0],
          opacity: 0.28,
          stroke: 'none',
        });
      }
      if (mode === 'line' || mode === 'fill_between') {
        d.path(`M ${pts.map(([x, y, z]) => proj(x, y, z).map((n) => n.toFixed(1)).join(' ')).join(' L ')}`, {
          fill: 'none',
          stroke: DEFAULT_PALETTE[0],
          strokeWidth: 2.3,
        });
      }
      pts.forEach(([x, y, z]) => {
        const p3 = proj(x, y, z);
        if (mode === 'stem') d.line(...proj(x, y, 0), ...p3, { stroke: DEFAULT_PALETTE[1], strokeWidth: 1.3 });
        if (mode !== 'line') {
          const { fill } = mapHeatmapColor(z, 0.1, 1.1, pal);
          d.circle(...p3, 3.8, { fill, stroke: d.theme.fg, strokeWidth: 0.6 });
        }
      });
    } else if (mode === 'quiver') {
      for (const x of [-0.6, 0, 0.6]) {
        for (const y of [-0.6, 0, 0.6]) {
          for (const z of [0.25, 0.8]) {
            const p0 = proj(x, y, z);
            const p1 = proj(x - y * 0.3, y + x * 0.3, z + 0.18);
            const { fill } = mapHeatmapColor(z, 0.2, 0.9, pal);
            d.arrow(p0, p1, { stroke: fill, strokeWidth: 1.6, headSize: 5 });
          }
        }
      }
    } else {
      // surface / wireframe / trisurf
      const n = 7;
      for (let r = 0; r < n - 1; r++) {
        for (let c = 0; c < n - 1; c++) {
          const x0 = -0.85 + (c / (n - 1)) * 1.7;
          const x1 = -0.85 + ((c + 1) / (n - 1)) * 1.7;
          const y0 = -0.85 + (r / (n - 1)) * 1.7;
          const y1 = -0.85 + ((r + 1) / (n - 1)) * 1.7;
          const f = (vx: number, vy: number) => 0.52 + 0.38 * Math.cos(vx * 2.5) * Math.sin(vy * 2.5);
          const zAvg = (f(x0, y0) + f(x1, y0) + f(x1, y1) + f(x0, y1)) / 4;
          const { fill } = mapHeatmapColor(zAvg, 0.1, 0.9, pal);
          const p00 = proj(x0, y0, f(x0, y0));
          const p10 = proj(x1, y0, f(x1, y0));
          const p11 = proj(x1, y1, f(x1, y1));
          const p01 = proj(x0, y1, f(x0, y1));
          if (mode === 'trisurf') {
            d.path(`M ${p00[0].toFixed(1)} ${p00[1].toFixed(1)} L ${p10[0].toFixed(1)} ${p10[1].toFixed(1)} L ${p11[0].toFixed(1)} ${p11[1].toFixed(1)} Z`, {
              fill,
              opacity: 0.85,
              stroke: d.theme.fg,
              strokeWidth: 0.6,
            });
            d.path(`M ${p00[0].toFixed(1)} ${p00[1].toFixed(1)} L ${p11[0].toFixed(1)} ${p11[1].toFixed(1)} L ${p01[0].toFixed(1)} ${p01[1].toFixed(1)} Z`, {
              fill,
              opacity: 0.78,
              stroke: d.theme.fg,
              strokeWidth: 0.6,
            });
          } else {
            d.path(`M ${p00[0].toFixed(1)} ${p00[1].toFixed(1)} L ${p10[0].toFixed(1)} ${p10[1].toFixed(1)} L ${p11[0].toFixed(1)} ${p11[1].toFixed(1)} L ${p01[0].toFixed(1)} ${p01[1].toFixed(1)} Z`, {
              fill: mode === 'wireframe' ? 'none' : fill,
              opacity: mode === 'wireframe' ? 1 : 0.84,
              stroke: mode === 'wireframe' ? DEFAULT_PALETTE[0] : d.theme.fg,
              strokeWidth: mode === 'wireframe' ? 1.15 : 0.55,
            });
          }
        }
      }
    }
  });
}

/** Seaborn `clustermap`: hierarchically linked top & left dendrograms paired with an annotated matrix. */
export function drawClusterMap(
  d: AkshaDiagram,
  matrix: number[][],
  opts: { rows?: string[]; cols?: string[]; palette?: HeatmapPalette; title?: string; subtitle?: string } = {}
): void {
  const nR = matrix.length;
  const nC = matrix[0]?.length ?? 0;
  if (nR === 0 || nC === 0) return;

  const dend = 44;
  const bx = 92 + dend;
  const by = (opts.subtitle ? 54 : 42) + dend;
  const bw = d.width - bx - 78;
  const bh = d.height - by - 46;
  const pal = opts.palette ?? 'diverging';
  const minV = Math.min(...matrix.flat());
  const maxV = Math.max(...matrix.flat());

  d.group({ className: 'ad-data-clustermap' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);
    const cw = bw / nC;
    const ch = bh / nR;

    // Top hierarchical tree branches
    for (let c = 0; c < nC - 1; c += 2) {
      const x1 = bx + (c + 0.5) * cw;
      const x2 = bx + (c + 1.5) * cw;
      const my = by - 14 - (c % 4) * 4;
      d.path(`M ${x1.toFixed(1)} ${(by - 4).toFixed(1)} L ${x1.toFixed(1)} ${my.toFixed(1)} L ${x2.toFixed(1)} ${my.toFixed(1)} L ${x2.toFixed(1)} ${(by - 4).toFixed(1)}`, {
        fill: 'none',
        stroke: d.theme.muted,
        strokeWidth: 1.2,
      });
    }
    if (nC >= 4) {
      d.path(`M ${(bx + cw).toFixed(1)} ${(by - 14).toFixed(1)} L ${(bx + cw).toFixed(1)} ${(by - dend + 6).toFixed(1)} L ${(bx + bw - cw).toFixed(1)} ${(by - dend + 6).toFixed(1)} L ${(bx + bw - cw).toFixed(1)} ${(by - 14).toFixed(1)}`, {
        fill: 'none',
        stroke: d.theme.muted,
        strokeWidth: 1.2,
      });
    }

    // Left hierarchical tree branches
    for (let r = 0; r < nR - 1; r += 2) {
      const y1 = by + (r + 0.5) * ch;
      const y2 = by + (r + 1.5) * ch;
      const mx = bx - 14 - (r % 4) * 4;
      d.path(`M ${(bx - 4).toFixed(1)} ${y1.toFixed(1)} L ${mx.toFixed(1)} ${y1.toFixed(1)} L ${mx.toFixed(1)} ${y2.toFixed(1)} L ${(bx - 4).toFixed(1)} ${y2.toFixed(1)}`, {
        fill: 'none',
        stroke: d.theme.muted,
        strokeWidth: 1.2,
      });
    }

    matrix.forEach((row, r) => {
      row.forEach((v, c) => {
        const { fill, text } = mapHeatmapColor(v, minV, maxV, pal);
        const rx = bx + c * cw;
        const ry = by + r * ch;
        d.rect(rx, ry, cw, ch, { fill, stroke: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg, strokeWidth: 0.7 });
        if (cw >= 24 && ch >= 18) {
          d.text(rx + cw / 2, ry + ch / 2, Number.isInteger(v) ? String(v) : v.toFixed(1), { fontSize: 9, fill: text });
        }
      });
    });

    opts.rows?.forEach((lbl, r) => {
      d.text(bx - dend - 6, by + (r + 0.5) * ch, lbl, { fontSize: 9.5, anchor: 'end', fill: d.theme.fg });
    });
    opts.cols?.forEach((lbl, c) => {
      d.text(bx + (c + 0.5) * cw, by + bh + 14, lbl, { fontSize: 9.5, fill: d.theme.fg });
    });

    drawColorbar(d, bx + bw + 12, by, bh, minV, maxV, pal);
  });
}

/** Seaborn `pairplot`: multi-feature matrix showing diagonal histograms + off-diagonal scatters. */
export function drawPairPlot(
  d: AkshaDiagram,
  features: DataSeries[],
  opts: BasicChartFrameOptions = {}
): void {
  const k = Math.min(4, features.length);
  if (k < 2) return;
  const bx = 54;
  const by = opts.subtitle ? 52 : 40;
  const gap = 10;
  const size = Math.min((d.width - bx - 24 - gap * (k - 1)) / k, (d.height - by - 34 - gap * (k - 1)) / k);
  const palette = opts.colors ?? DEFAULT_PALETTE;

  d.group({ className: 'ad-data-pairplot' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);
    for (let r = 0; r < k; r++) {
      for (let c = 0; c < k; c++) {
        const px = bx + c * (size + gap);
        const py = by + r * (size + gap);
        d.rect(px, py, size, size, { fill: d.theme.surface, stroke: d.theme.border, strokeWidth: 0.9 });

        const fx = features[c].values;
        const fy = features[r].values;
        const xScale = scaleLinear().domain([Math.min(...fx), Math.max(...fx) || 1]).range([px + 6, px + size - 6]);
        const yScale = scaleLinear().domain([Math.min(...fy), Math.max(...fy) || 1]).range([py + size - 6, py + 6]);

        if (r === c) {
          const bins = 5;
          const cnts = Array(bins).fill(0);
          const fMin = Math.min(...fx);
          const fMax = Math.max(...fx);
          fx.forEach((v) => cnts[Math.min(bins - 1, Math.floor(((v - fMin) / (fMax - fMin || 1)) * bins))]++);
          const maxC = Math.max(1, ...cnts);
          const bw = (size - 12) / bins;
          cnts.forEach((cnt, bi) => {
            const bh = (cnt / maxC) * (size - 16);
            d.rect(px + 6 + bi * bw, py + size - 6 - bh, bw - 1, bh, {
              fill: palette[r % palette.length],
              opacity: 0.72,
              stroke: 'none',
            });
          });
        } else {
          const n = Math.min(fx.length, fy.length);
          for (let i = 0; i < n; i++) {
            d.circle(xScale(fx[i]), yScale(fy[i]), 2.8, {
              fill: palette[(r + c) % palette.length],
              opacity: 0.75,
            });
          }
        }
        if (r === k - 1) d.text(px + size / 2, py + size + 13, features[c].name, { fontSize: 9.5, fill: d.theme.fg });
        if (c === 0) d.text(px - 8, py + size / 2, features[r].name, { fontSize: 9.5, anchor: 'end', fill: d.theme.fg });
      }
    }
  });
}
