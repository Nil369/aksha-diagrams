import { scaleLinear } from 'd3-scale';
import type { AkshaDiagram } from '../core/canvas.js';
import { addLinearGradient, drawFigureHeader } from '../core/svgDefs.js';

const PUB_PALETTE = ['#0072b2', '#d55e00', '#009e73', '#cc79a7', '#e69f00', '#56b4e9'];

/**
 * Computes Gaussian Kernel Density Estimate over `values` evaluated at `gridPoints`.
 */
function gaussianKde(values: number[], gridPoints: number[]): number[] {
  const n = values.length;
  if (n === 0) return gridPoints.map(() => 0);
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1);
  const std = Math.sqrt(variance) || 1;
  // Silverman's rule of thumb bandwidth
  const h = Math.max(0.08, 1.06 * std * Math.pow(n, -0.2));
  const norm = 1 / (n * h * Math.sqrt(2 * Math.PI));

  return gridPoints.map((x) => {
    let sum = 0;
    for (const v of values) {
      const z = (x - v) / h;
      sum += Math.exp(-0.5 * z * z);
    }
    return sum * norm;
  });
}

function quantileSorted(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  return sorted[base] + rest * ((sorted[base + 1] ?? sorted[base]) - sorted[base]);
}

export interface ViolinGroup {
  name: string;
  values: number[];
  color?: string;
}

export interface ViolinPlotOptions {
  title?: string;
  subtitle?: string;
  yLabel?: string;
  showBox?: boolean;
  showPoints?: boolean;
  halfViolin?: boolean;
  colors?: string[];
}

/**
 * Publication-grade Raincloud / Violin + Box-and-Whisker + Swarm Plot
 * with Silverman-bandwidth Gaussian KDE, IQR box, median marker, and jittered samples.
 */
export function drawViolinPlot(
  d: AkshaDiagram,
  groups: ViolinGroup[],
  opts: ViolinPlotOptions = {}
): void {
  if (groups.length === 0) return;

  const boxX = 66;
  const boxY = opts.subtitle ? 52 : 42;
  const boxW = d.width - 96;
  const boxH = d.height - boxY - 48;
  const palette = opts.colors ?? PUB_PALETTE;

  const allVals = groups.flatMap((g) => g.values).filter(Number.isFinite);
  if (allVals.length === 0) return;
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const span = rawMax - rawMin || 1;
  const yScale = scaleLinear().domain([rawMin - span * 0.14, rawMax + span * 0.14]).range([boxY + boxH, boxY]);
  const slotW = boxW / groups.length;

  d.group({ className: 'ad-data-violinplot' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);

    for (const t of yScale.ticks(5)) {
      const py = yScale(t);
      d.line(boxX, py, boxX + boxW, py, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(boxX - 8, py, String(t), { fontSize: 10, anchor: 'end', fill: d.theme.muted });
    }
    d.line(boxX, boxY, boxX, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });
    d.line(boxX, boxY + boxH, boxX + boxW, boxY + boxH, { stroke: d.theme.fg, strokeWidth: 1.4 });

    if (opts.yLabel) {
      d.smartText(18, boxY + boxH / 2, opts.yLabel, { fontSize: 11, fill: d.theme.muted, rotate: -90 });
    }

    groups.forEach((grp, gi) => {
      const vals = [...grp.values].filter(Number.isFinite).sort((a, b) => a - b);
      if (vals.length === 0) return;
      const col = grp.color ?? palette[gi % palette.length];
      const cx = boxX + (gi + 0.5) * slotW;
      const maxHalfW = Math.min(46, slotW * 0.36);

      const gMin = vals[0] - span * 0.08;
      const gMax = vals[vals.length - 1] + span * 0.08;
      const samples = 36;
      const grid = Array.from({ length: samples + 1 }, (_, i) => gMin + (i / samples) * (gMax - gMin));
      const kde = gaussianKde(vals, grid);
      const peak = Math.max(...kde) || 1;

      const rightPts = grid.map((v, i) => [cx + (kde[i] / peak) * maxHalfW, yScale(v)] as const);
      const leftPts = [...grid].reverse().map((v, i) => {
        const idx = grid.length - 1 - i;
        const w = opts.halfViolin ? 0 : (kde[idx] / peak) * maxHalfW;
        return [cx - w, yScale(v)] as const;
      });
      const vPath = [
        `M ${rightPts[0][0].toFixed(1)} ${rightPts[0][1].toFixed(1)}`,
        ...rightPts.slice(1).map(([px, py]) => `L ${px.toFixed(1)} ${py.toFixed(1)}`),
        ...leftPts.map(([px, py]) => `L ${px.toFixed(1)} ${py.toFixed(1)}`),
        'Z',
      ].join(' ');
      d.path(vPath, { fill: col, stroke: col, strokeWidth: 1.5, opacity: 0.28 });
      d.path(vPath, { fill: 'none', stroke: col, strokeWidth: 1.6 });

      // Overlaid Box-and-Whisker (IQR + Median)
      if (opts.showBox !== false) {
        const q1 = quantileSorted(vals, 0.25);
        const med = quantileSorted(vals, 0.5);
        const q3 = quantileSorted(vals, 0.75);
        const iqr = q3 - q1;
        const loW = vals.find((v) => v >= q1 - 1.5 * iqr) ?? vals[0];
        const hiW = [...vals].reverse().find((v) => v <= q3 + 1.5 * iqr) ?? vals[vals.length - 1];
        const boxCenter = opts.halfViolin ? cx - 8 : cx;

        d.line(boxCenter, yScale(loW), boxCenter, yScale(hiW), { stroke: d.theme.fg, strokeWidth: 1.5 });
        const boxTop = yScale(q3);
        const boxBot = yScale(q1);
        d.rect(boxCenter - 7, boxTop, 14, Math.max(2, boxBot - boxTop), {
          rx: 2,
          fill: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg,
          stroke: d.theme.fg,
          strokeWidth: 1.5,
        });
        d.line(boxCenter - 7, yScale(med), boxCenter + 7, yScale(med), { stroke: col, strokeWidth: 2.6 });
      }

      // Deterministic jittered swarm dots
      if (opts.showPoints !== false) {
        vals.forEach((v, vi) => {
          const jitter = Math.sin(vi * 2.39996 + gi) * (opts.halfViolin ? 7 : maxHalfW * 0.34);
          const px = (opts.halfViolin ? cx - 18 : cx) + jitter;
          d.circle(px, yScale(v), 2.5, { fill: col, stroke: '#ffffff', strokeWidth: 0.7, opacity: 0.85 });
        });
      }

      d.text(cx, boxY + boxH + 16, grp.name, { fontSize: 11, fill: d.theme.fg, weight: 600 });
    });
  });
}

export interface RocCurveSeries {
  name: string;
  points: Array<[number, number]>; // [FPR, TPR]
  color?: string;
}

export interface RocCurveOptions {
  title?: string;
  subtitle?: string;
  showDiagonal?: boolean;
  fillAuc?: boolean;
  colors?: string[];
}

/**
 * Machine Learning & Biostatistics Multi-Model ROC Curve with trapezoidal AUC calculation,
 * translucent AUC shading, random baseline diagonal, and model legend.
 */
export function drawRocCurve(
  d: AkshaDiagram,
  seriesList: RocCurveSeries[],
  opts: RocCurveOptions = {}
): void {
  if (seriesList.length === 0) return;
  const size = Math.min(d.width - 140, d.height - 96);
  const left = (d.width - size) / 2;
  const top = opts.subtitle ? 52 : 42;
  const palette = opts.colors ?? PUB_PALETTE;
  const xS = (v: number) => left + v * size;
  const yS = (v: number) => top + (1 - v) * size;

  d.group({ className: 'ad-data-roccurve' }, () => {
    drawFigureHeader(d, opts.title ?? 'Receiver Operating Characteristic (ROC)', opts.subtitle);

    for (const t of [0, 0.2, 0.4, 0.6, 0.8, 1.0]) {
      d.line(xS(t), top, xS(t), top + size, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.line(left, yS(t), left + size, yS(t), { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(xS(t), top + size + 14, t.toFixed(1), { fontSize: 10, fill: d.theme.muted });
      d.text(left - 8, yS(t), t.toFixed(1), { fontSize: 10, anchor: 'end', fill: d.theme.muted });
    }
    d.rect(left, top, size, size, { rx: 0, fill: 'none', stroke: d.theme.fg, strokeWidth: 1.4 });
    d.smartText(left + size / 2, top + size + 32, 'False Positive Rate (1 − Specificity)', { fontSize: 11, fill: d.theme.fg });
    d.smartText(left - 40, top + size / 2, 'True Positive Rate (Sensitivity)', { fontSize: 11, fill: d.theme.fg, rotate: -90 });

    if (opts.showDiagonal !== false) {
      d.line(xS(0), yS(0), xS(1), yS(1), { stroke: d.theme.muted, strokeWidth: 1.4, dash: '5 4' });
    }

    const legendEntries: Array<{ label: string; color: string }> = [];

    seriesList.forEach((s, si) => {
      const sorted = [...s.points].sort((a, b) => a[0] - b[0]);
      if (sorted.length < 2) return;
      const col = s.color ?? palette[si % palette.length];

      // Trapezoidal AUC
      let auc = 0;
      for (let i = 1; i < sorted.length; i++) {
        auc += ((sorted[i][0] - sorted[i - 1][0]) * (sorted[i][1] + sorted[i - 1][1])) / 2;
      }

      const lineD = sorted.map(([fpr, tpr], idx) => `${idx === 0 ? 'M' : 'L'} ${xS(fpr).toFixed(1)} ${yS(tpr).toFixed(1)}`).join(' ');
      if (opts.fillAuc !== false) {
        const areaD = `${lineD} L ${xS(sorted[sorted.length - 1][0]).toFixed(1)} ${yS(0).toFixed(1)} L ${xS(sorted[0][0]).toFixed(1)} ${yS(0).toFixed(1)} Z`;
        d.path(areaD, { fill: col, stroke: 'none', opacity: 0.12 });
      }
      d.path(lineD, { stroke: col, strokeWidth: 2.5, fill: 'none' });
      legendEntries.push({ label: `${s.name} (AUC = ${auc.toFixed(3)})`, color: col });
    });

    // Bottom-right clean legend card inside plot
    const legW = 166;
    const legH = legendEntries.length * 18 + 12;
    const lx = left + size - legW - 10;
    const ly = top + size - legH - 10;
    d.rect(lx, ly, legW, legH, {
      rx: 5,
      fill: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg,
      stroke: d.theme.border,
      strokeWidth: 1,
      opacity: 0.92,
    });
    legendEntries.forEach((ent, i) => {
      const ey = ly + 15 + i * 18;
      d.line(lx + 10, ey, lx + 26, ey, { stroke: ent.color, strokeWidth: 2.6 });
      d.text(lx + 32, ey, ent.label, { fontSize: 9.8, anchor: 'start', fill: d.theme.fg, weight: 600 });
    });
  });
}

export interface ForestStudy {
  name: string;
  estimate: number;
  low: number;
  high: number;
  weight?: number;
}

export interface ForestPlotOptions {
  title?: string;
  subtitle?: string;
  xLabel?: string;
  nullValue?: number;
  summaryEstimate?: [number, number, number]; // [est, low, high]
  color?: string;
}

/**
 * PhD Biostatistics / Meta-Analysis Forest Plot showing study point estimates,
 * 95% confidence interval whiskers, weight-scaled squares, null reference line, and pooled diamond.
 */
export function drawForestPlot(
  d: AkshaDiagram,
  studies: ForestStudy[],
  opts: ForestPlotOptions = {}
): void {
  if (studies.length === 0) return;

  const labelColW = 148;
  const statColW = 112;
  const plotLeft = labelColW + 16;
  const plotRight = d.width - statColW - 18;
  const top = opts.subtitle ? 58 : 48;
  const rowH = Math.min(28, (d.height - top - 56) / (studies.length + (opts.summaryEstimate ? 1.5 : 0.5)));
  const col = opts.color ?? '#0072b2';
  const nullVal = opts.nullValue ?? 1;

  const allX = studies.flatMap((s) => [s.low, s.high, s.estimate]).concat(opts.summaryEstimate ?? [nullVal]);
  const xMin = Math.min(...allX);
  const xMax = Math.max(...allX);
  const pad = (xMax - xMin || 1) * 0.14;
  const xScale = scaleLinear().domain([xMin - pad, xMax + pad]).range([plotLeft, plotRight]);

  d.group({ className: 'ad-data-forestplot' }, () => {
    drawFigureHeader(d, opts.title ?? 'Random-Effects Meta-Analysis Forest Plot', opts.subtitle);

    // Header row
    d.text(18, top - 12, 'Study / Cohort', { fontSize: 10.5, anchor: 'start', weight: 700, fill: d.theme.muted });
    d.text(d.width - 16, top - 12, 'Effect [95% CI]', { fontSize: 10.5, anchor: 'end', weight: 700, fill: d.theme.muted });

    const bottomY = top + studies.length * rowH + (opts.summaryEstimate ? rowH * 1.4 : 8);

    // Null reference line
    d.line(xScale(nullVal), top - 4, xScale(nullVal), bottomY, { stroke: d.theme.danger, strokeWidth: 1.4, dash: '4 3' });

    studies.forEach((st, idx) => {
      const ry = top + (idx + 0.5) * rowH;
      if (idx % 2 === 0) {
        d.rect(14, ry - rowH / 2, d.width - 28, rowH, { rx: 3, fill: d.theme.surface, stroke: 'none', opacity: 0.65 });
      }
      d.text(20, ry, st.name, { fontSize: 10.5, anchor: 'start', fill: d.theme.fg, weight: 500 });

      const xL = xScale(st.low);
      const xH = xScale(st.high);
      const xE = xScale(st.estimate);
      d.line(xL, ry, xH, ry, { stroke: d.theme.fg, strokeWidth: 1.6 });
      d.line(xL, ry - 4, xL, ry + 4, { stroke: d.theme.fg, strokeWidth: 1.3 });
      d.line(xH, ry - 4, xH, ry + 4, { stroke: d.theme.fg, strokeWidth: 1.3 });

      const sq = Math.max(6, Math.min(13, 6 + (st.weight ?? 1) * 2.5));
      d.rect(xE - sq / 2, ry - sq / 2, sq, sq, { rx: 1, fill: col, stroke: '#ffffff', strokeWidth: 0.9 });

      d.text(d.width - 18, ry, `${st.estimate.toFixed(2)} [${st.low.toFixed(2)}, ${st.high.toFixed(2)}]`, {
        fontSize: 9.8,
        anchor: 'end',
        mono: true,
        fill: d.theme.fg,
      });
    });

    if (opts.summaryEstimate) {
      const [est, lo, hi] = opts.summaryEstimate;
      const sy = top + (studies.length + 0.75) * rowH;
      d.line(16, sy - rowH * 0.55, d.width - 16, sy - rowH * 0.55, { stroke: d.theme.border, strokeWidth: 1 });
      d.text(20, sy, 'Pooled Summary (RE)', { fontSize: 10.8, anchor: 'start', weight: 700, fill: d.theme.fg });
      d.polygon(
        [
          [xScale(lo), sy],
          [xScale(est), sy - 7.5],
          [xScale(hi), sy],
          [xScale(est), sy + 7.5],
        ],
        { fill: '#059669', stroke: '#064e3b', strokeWidth: 1.2 }
      );
      d.text(d.width - 18, sy, `${est.toFixed(2)} [${lo.toFixed(2)}, ${hi.toFixed(2)}]`, {
        fontSize: 10,
        anchor: 'end',
        mono: true,
        weight: 700,
        fill: '#059669',
      });
    }

    // X-axis ticks
    d.line(plotLeft, bottomY, plotRight, bottomY, { stroke: d.theme.fg, strokeWidth: 1.4 });
    for (const tx of xScale.ticks(5)) {
      const px = xScale(tx);
      d.line(px, bottomY, px, bottomY + 4, { stroke: d.theme.fg, strokeWidth: 1.1 });
      d.text(px, bottomY + 15, String(tx), { fontSize: 9.8, fill: d.theme.muted });
    }
    if (opts.xLabel) {
      d.smartText((plotLeft + plotRight) / 2, bottomY + 32, opts.xLabel, { fontSize: 10.8, fill: d.theme.fg });
    }
  });
}

export interface RidgeSeries {
  name: string;
  values: number[];
  color?: string;
}

export interface RidgePlotOptions {
  title?: string;
  subtitle?: string;
  xLabel?: string;
  overlap?: number;
  colors?: string[];
}

/**
 * Publication-ready Ridgeline (Joy) Density Plot for comparing distributions across many conditions or layers.
 */
export function drawRidgePlot(
  d: AkshaDiagram,
  seriesList: RidgeSeries[],
  opts: RidgePlotOptions = {}
): void {
  if (seriesList.length === 0) return;

  const left = 104;
  const right = d.width - 34;
  const top = opts.subtitle ? 58 : 48;
  const bottom = d.height - 46;
  const palette = opts.colors ?? PUB_PALETTE;
  const overlap = opts.overlap ?? 1.45;

  const allVals = seriesList.flatMap((s) => s.values).filter(Number.isFinite);
  if (allVals.length === 0) return;
  const xMin = Math.min(...allVals);
  const xMax = Math.max(...allVals);
  const pad = (xMax - xMin || 1) * 0.14;
  const xScale = scaleLinear().domain([xMin - pad, xMax + pad]).range([left, right]);

  const samples = 64;
  const grid = Array.from({ length: samples + 1 }, (_, i) => (xMin - pad) + (i / samples) * (xMax - xMin + 2 * pad));
  const rowStep = (bottom - top) / (seriesList.length + 0.5);
  const ridgeMaxH = rowStep * overlap;

  d.group({ className: 'ad-data-ridgeplot' }, () => {
    drawFigureHeader(d, opts.title ?? 'Distribution Ridgeline Plot', opts.subtitle);

    for (const tx of xScale.ticks(6)) {
      const px = xScale(tx);
      d.line(px, top, px, bottom, { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(px, bottom + 15, String(tx), { fontSize: 10, fill: d.theme.muted });
    }
    d.line(left, bottom, right, bottom, { stroke: d.theme.fg, strokeWidth: 1.4 });
    if (opts.xLabel) {
      d.smartText((left + right) / 2, bottom + 32, opts.xLabel, { fontSize: 11, fill: d.theme.fg });
    }

    seriesList.forEach((s, idx) => {
      const baseY = top + (idx + 1) * rowStep;
      const col = s.color ?? palette[idx % palette.length];
      const kde = gaussianKde(s.values, grid);
      const peak = Math.max(...kde) || 1;
      const grad = addLinearGradient(d, `ridge-${idx}-${col.replace(/[^a-zA-Z0-9]/g, '')}`, [
        { offset: '0%', color: col, opacity: 0.78 },
        { offset: '100%', color: col, opacity: 0.18 },
      ]);

      const curvePts = grid.map((xv, i) => [xScale(xv), baseY - (kde[i] / peak) * ridgeMaxH] as const);
      const areaD = [
        `M ${xScale(grid[0]).toFixed(1)} ${baseY.toFixed(1)}`,
        ...curvePts.map(([px, py]) => `L ${px.toFixed(1)} ${py.toFixed(1)}`),
        `L ${xScale(grid[grid.length - 1]).toFixed(1)} ${baseY.toFixed(1)}`,
        'Z',
      ].join(' ');
      const topLine = curvePts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');

      d.path(areaD, { fill: grad, stroke: 'none' });
      d.path(topLine, { fill: 'none', stroke: col, strokeWidth: 2 });
      d.line(left, baseY, right, baseY, { stroke: d.theme.border, strokeWidth: 0.8 });
      d.text(left - 10, baseY - 4, s.name, { fontSize: 10.8, anchor: 'end', weight: 600, fill: d.theme.fg });
    });
  });
}

export interface RadarSeries {
  name: string;
  values: number[];
  color?: string;
}

export interface RadarChartOptions {
  title?: string;
  subtitle?: string;
  maxVal?: number;
  levels?: number;
  colors?: string[];
}

/**
 * Multivariate Publication Radar / Spider Chart with concentric grids and translucent polygons.
 */
export function drawRadarChart(
  d: AkshaDiagram,
  axesLabels: string[],
  seriesList: RadarSeries[],
  opts: RadarChartOptions = {}
): void {
  const n = axesLabels.length;
  if (n < 3 || seriesList.length === 0) return;

  const cx = d.width * 0.44;
  const cy = d.height * 0.54;
  const R = Math.min(d.width * 0.28, d.height * 0.34);
  const levels = opts.levels ?? 4;
  const maxVal = opts.maxVal ?? Math.max(1, ...seriesList.flatMap((s) => s.values));
  const palette = opts.colors ?? PUB_PALETTE;

  d.group({ className: 'ad-data-radarchart' }, () => {
    drawFigureHeader(d, opts.title ?? 'Multivariate Benchmark Radar', opts.subtitle);

    // Concentric polygons
    for (let l = 1; l <= levels; l++) {
      const r = (R * l) / levels;
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
        pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
      }
      d.polygon(pts, { fill: 'none', stroke: d.theme.grid, strokeWidth: 1 });
      d.text(cx + 4, cy - r, ((maxVal * l) / levels).toFixed(1).replace(/\.0$/, ''), {
        fontSize: 8.5,
        anchor: 'start',
        fill: d.theme.muted,
      });
    }

    // Spokes & labels
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      const px = cx + R * Math.cos(ang);
      const py = cy + R * Math.sin(ang);
      d.line(cx, cy, px, py, { stroke: d.theme.border, strokeWidth: 1 });
      const lx = cx + (R + 18) * Math.cos(ang);
      const ly = cy + (R + 18) * Math.sin(ang);
      const anchor = Math.cos(ang) > 0.25 ? 'start' : Math.cos(ang) < -0.25 ? 'end' : 'middle';
      d.text(lx, ly, axesLabels[i], { fontSize: 10.5, anchor, weight: 600, fill: d.theme.fg });
    }

    // Series polygons
    seriesList.forEach((s, si) => {
      const col = s.color ?? palette[si % palette.length];
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < n; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
        const frac = Math.max(0, Math.min(1, (s.values[i] ?? 0) / maxVal));
        pts.push([cx + R * frac * Math.cos(ang), cy + R * frac * Math.sin(ang)]);
      }
      d.polygon(pts, { fill: col, stroke: col, strokeWidth: 2, opacity: 0.22 });
      d.polygon(pts, { fill: 'none', stroke: col, strokeWidth: 2.2 });
      for (const [vx, vy] of pts) {
        d.circle(vx, vy, 3.2, { fill: col, stroke: '#ffffff', strokeWidth: 1 });
      }

      const ly = cy - ((seriesList.length - 1) * 22) / 2 + si * 22;
      const lx = cx + R + 78;
      d.rect(lx, ly - 5, 13, 10, { rx: 2, fill: col, stroke: 'none' });
      d.text(lx + 18, ly, s.name, { fontSize: 10.8, anchor: 'start', fill: d.theme.fg, weight: 600 });
    });
  });
}
