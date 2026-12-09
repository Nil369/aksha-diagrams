import { scaleLinear } from 'd3-scale';
import { compile } from 'mathjs';
import type { AkshaDiagram } from '../core/canvas.js';
import { drawFigureHeader } from '../core/svgDefs.js';

function eval2D(c: { evaluate: (s: Record<string, number>) => unknown }, x: number, y: number): number {
  try {
    const v = Number(c.evaluate({ x, y }));
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}

function lerpRgb(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(c1[0] + (c2[0] - c1[0]) * k)},${Math.round(c1[1] + (c2[1] - c1[1]) * k)},${Math.round(c1[2] + (c2[2] - c1[2]) * k)})`;
}

function viridisColor(t: number): string {
  const stops: Array<[number, number, number]> = [
    [68, 1, 84],
    [59, 82, 139],
    [33, 145, 140],
    [94, 201, 98],
    [253, 231, 37],
  ];
  const s = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(s));
  return lerpRgb(stops[idx], stops[idx + 1], s - idx);
}

export interface VectorFieldOptions {
  x?: [number, number];
  y?: [number, number];
  density?: number;
  streamlines?: boolean;
  title?: string;
}

/**
 * PhD Multivariable Calculus & Dynamical Systems 2D Vector Field & RK4 Phase Portrait.
 * Evaluates $\\vec{F}(x, y) = (P(x, y), Q(x, y))$ via `mathjs`.
 */
export function drawVectorField(
  d: AkshaDiagram,
  fnP = '-y',
  fnQ = 'x - 0.3*y',
  opts: VectorFieldOptions = {}
): void {
  const cP = compile(fnP);
  const cQ = compile(fnQ);
  const xDom: [number, number] = opts.x ?? [-3, 3];
  const yDom: [number, number] = opts.y ?? [-3, 3];
  const density = Math.max(7, Math.min(18, opts.density ?? 12));

  const left = 58;
  const right = d.width - 36;
  const top = 48;
  const bottom = d.height - 42;
  const xS = scaleLinear().domain(xDom).range([left, right]);
  const yS = scaleLinear().domain(yDom).range([bottom, top]);

  d.group({ className: 'ad-math-vectorfield' }, () => {
    drawFigureHeader(d, opts.title ?? '2D Vector Field & Phase Portrait', `$\\vec{F}(x,y) = (${fnP},\\; ${fnQ})$`);

    for (const tx of xS.ticks(5)) {
      d.line(xS(tx), top, xS(tx), bottom, { stroke: d.theme.grid, strokeWidth: 0.9 });
      d.text(xS(tx), bottom + 14, String(tx), { fontSize: 10, fill: d.theme.muted });
    }
    for (const ty of yS.ticks(5)) {
      d.line(left, yS(ty), right, yS(ty), { stroke: d.theme.grid, strokeWidth: 0.9 });
      d.text(left - 8, yS(ty), String(ty), { fontSize: 10, anchor: 'end', fill: d.theme.muted });
    }
    d.rect(left, top, right - left, bottom - top, { rx: 0, fill: 'none', stroke: d.theme.fg, strokeWidth: 1.3 });

    const mags: number[] = [];
    const vecs: Array<{ x: number; y: number; vx: number; vy: number; m: number }> = [];
    for (let ix = 0; ix < density; ix++) {
      for (let iy = 0; iy < density; iy++) {
        const x = xDom[0] + ((ix + 0.5) / density) * (xDom[1] - xDom[0]);
        const y = yDom[0] + ((iy + 0.5) / density) * (yDom[1] - yDom[0]);
        const vx = eval2D(cP, x, y);
        const vy = eval2D(cQ, x, y);
        const m = Math.hypot(vx, vy);
        mags.push(m);
        vecs.push({ x, y, vx, vy, m });
      }
    }
    const maxMag = Math.max(0.01, ...mags);
    const cellPx = Math.min((right - left) / density, (bottom - top) / density) * 0.72;

    for (const v of vecs) {
      if (v.m < 1e-6) continue;
      const col = viridisColor(Math.min(1, v.m / maxMag));
      const lenPx = (0.35 + 0.65 * Math.min(1, v.m / maxMag)) * cellPx;
      const cx = xS(v.x);
      const cy = yS(v.y);
      const ux = v.vx / v.m;
      const uy = -v.vy / v.m; // SVG y is downward
      d.arrow([cx - ux * lenPx * 0.4, cy - uy * lenPx * 0.4], [cx + ux * lenPx * 0.6, cy + uy * lenPx * 0.6], {
        stroke: col,
        strokeWidth: 1.5,
        headSize: 4.5,
      });
    }

    // RK4 streamlines
    if (opts.streamlines !== false) {
      const seeds: Array<[number, number]> = [
        [xDom[1] * 0.72, 0],
        [xDom[0] * 0.72, 0],
        [0, yDom[1] * 0.72],
        [0, yDom[0] * 0.72],
      ];
      const dt = 0.05;
      for (const [sx0, sy0] of seeds) {
        let sx = sx0;
        let sy = sy0;
        const pts: string[] = [`M ${xS(sx).toFixed(1)} ${yS(sy).toFixed(1)}`];
        for (let step = 0; step < 90; step++) {
          const k1x = eval2D(cP, sx, sy);
          const k1y = eval2D(cQ, sx, sy);
          const k2x = eval2D(cP, sx + 0.5 * dt * k1x, sy + 0.5 * dt * k1y);
          const k2y = eval2D(cQ, sx + 0.5 * dt * k1x, sy + 0.5 * dt * k1y);
          const k3x = eval2D(cP, sx + 0.5 * dt * k2x, sy + 0.5 * dt * k2y);
          const k3y = eval2D(cQ, sx + 0.5 * dt * k2x, sy + 0.5 * dt * k2y);
          const k4x = eval2D(cP, sx + dt * k3x, sy + dt * k3y);
          const k4y = eval2D(cQ, sx + dt * k3x, sy + dt * k3y);
          sx += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
          sy += (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
          if (sx < xDom[0] || sx > xDom[1] || sy < yDom[0] || sy > yDom[1]) break;
          pts.push(`L ${xS(sx).toFixed(1)} ${yS(sy).toFixed(1)}`);
        }
        d.path(pts.join(' '), { stroke: '#dc2626', strokeWidth: 1.7, fill: 'none', opacity: 0.85 });
      }
    }
  });
}

export interface Surface3DOptions {
  x?: [number, number];
  y?: [number, number];
  grid?: number;
  title?: string;
}

/**
 * PhD Multivariable Calculus 3D Isometric Surface Mesh Plot ($z = f(x, y)$)
 * with painter's-algorithm depth sorting and Viridis height shading.
 */
export function drawSurface3D(
  d: AkshaDiagram,
  fnExpr = 'sin(sqrt(x^2 + y^2)) / (sqrt(x^2 + y^2) + 0.5)',
  opts: Surface3DOptions = {}
): void {
  const compiled = compile(fnExpr);
  const xDom: [number, number] = opts.x ?? [-5, 5];
  const yDom: [number, number] = opts.y ?? [-5, 5];
  const n = Math.max(10, Math.min(26, opts.grid ?? 18));

  const cx = d.width * 0.5;
  const cy = d.height * 0.56;
  const scaleXY = Math.min(d.width, d.height) * 0.038;
  const scaleZ = Math.min(d.width, d.height) * 0.16;

  // Isometric projection
  const project = (x: number, y: number, z: number): [number, number, number] => {
    const px = cx + (x - y) * 0.866 * scaleXY;
    const py = cy + (x + y) * 0.42 * scaleXY - z * scaleZ;
    return [px, py, x + y]; // depth = x + y (larger is closer to camera)
  };

  const zGrid: number[][] = [];
  let zMin = Infinity;
  let zMax = -Infinity;
  for (let i = 0; i <= n; i++) {
    const row: number[] = [];
    const x = xDom[0] + (i / n) * (xDom[1] - xDom[0]);
    for (let j = 0; j <= n; j++) {
      const y = yDom[0] + (j / n) * (yDom[1] - yDom[0]);
      const z = eval2D(compiled, x, y);
      row.push(z);
      if (z < zMin) zMin = z;
      if (z > zMax) zMax = z;
    }
    zGrid.push(row);
  }
  const zSpan = zMax - zMin || 1;

  const quads: Array<{ pts: Array<[number, number]>; depth: number; zNorm: number }> = [];
  for (let i = 0; i < n; i++) {
    const x0 = xDom[0] + (i / n) * (xDom[1] - xDom[0]);
    const x1 = xDom[0] + ((i + 1) / n) * (xDom[1] - xDom[0]);
    for (let j = 0; j < n; j++) {
      const y0 = yDom[0] + (j / n) * (yDom[1] - yDom[0]);
      const y1 = yDom[0] + ((j + 1) / n) * (yDom[1] - yDom[0]);
      const p00 = project(x0, y0, zGrid[i][j]);
      const p10 = project(x1, y0, zGrid[i + 1][j]);
      const p11 = project(x1, y1, zGrid[i + 1][j + 1]);
      const p01 = project(x0, y1, zGrid[i][j + 1]);
      const zAvg = (zGrid[i][j] + zGrid[i + 1][j] + zGrid[i + 1][j + 1] + zGrid[i][j + 1]) / 4;
      quads.push({
        pts: [[p00[0], p00[1]], [p10[0], p10[1]], [p11[0], p11[1]], [p01[0], p01[1]]],
        depth: (p00[2] + p10[2] + p11[2] + p01[2]) / 4,
        zNorm: (zAvg - zMin) / zSpan,
      });
    }
  }
  quads.sort((a, b) => a.depth - b.depth);

  d.group({ className: 'ad-math-surface3d' }, () => {
    drawFigureHeader(d, opts.title ?? '3D Surface Plot', `$z = ${fnExpr}$`);
    for (const q of quads) {
      d.polygon(q.pts, {
        fill: viridisColor(q.zNorm),
        stroke: 'rgba(15,23,42,0.28)',
        strokeWidth: 0.65,
      });
    }
  });
}

export interface ComplexPlaneOptions {
  roots?: number;
  poles?: Array<[number, number]>;
  zeros?: Array<[number, number]>;
  contourRadius?: number;
  title?: string;
}

/**
 * PhD Complex Analysis Argand Plane: Unit circle, $n$-th roots of unity,
 * poles ($\\times$), zeros ($\\circ$), and Cauchy contour integration path $\\oint_\\gamma$.
 */
export function drawComplexPlane(d: AkshaDiagram, opts: ComplexPlaneOptions = {}): void {
  const cx = d.width / 2;
  const cy = d.height / 2 + 12;
  const unitR = Math.min(d.width, d.height) * 0.3;
  const roots = opts.roots ?? 5;
  const mapX = (re: number) => cx + re * unitR;
  const mapY = (im: number) => cy - im * unitR;

  d.group({ className: 'ad-math-complex' }, () => {
    drawFigureHeader(d, opts.title ?? `Complex Argand Plane & ${roots}th Roots of Unity`, '$z_k = e^{2\\pi i k / n}$ with Cauchy Contour $\\gamma$');

    const span = unitR * 1.45;
    d.arrow([cx - span, cy], [cx + span, cy], { stroke: d.theme.fg, strokeWidth: 1.5, headSize: 5.5 });
    d.arrow([cx, cy + span * 0.85], [cx, cy - span * 0.85], { stroke: d.theme.fg, strokeWidth: 1.5, headSize: 5.5 });
    d.smartText(cx + span + 8, cy, '$\\text{Re}(z)$', { fontSize: 11.5, anchor: 'start' });
    d.smartText(cx + 10, cy - span * 0.85, '$\\text{Im}(z)$', { fontSize: 11.5, anchor: 'start' });

    const cR = (opts.contourRadius ?? 1.0) * unitR;
    d.circle(cx, cy, cR, { fill: 'rgba(37, 99, 235, 0.06)', stroke: '#2563eb', strokeWidth: 1.8, dash: '5 3' });

    // Polygon & roots of unity
    const polyPts: Array<[number, number]> = [];
    for (let k = 0; k < roots; k++) {
      const ang = (2 * Math.PI * k) / roots;
      const rx = Math.cos(ang);
      const ry = Math.sin(ang);
      const px = mapX(rx);
      const py = mapY(ry);
      polyPts.push([px, py]);
      d.arrow([cx, cy], [px, py], { stroke: '#7c3aed', strokeWidth: 1.5, headSize: 5 });
    }
    d.polygon(polyPts, { fill: 'rgba(124, 58, 237, 0.09)', stroke: '#7c3aed', strokeWidth: 1.4 });
    polyPts.forEach(([px, py], k) => {
      d.circle(px, py, 4.5, { fill: '#2563eb', stroke: '#ffffff', strokeWidth: 1.4 });
      const ang = (2 * Math.PI * k) / roots;
      d.smartText(cx + (unitR + 18) * Math.cos(ang), cy - (unitR + 18) * Math.sin(ang), `$\\omega^{${k}}$`, {
        fontSize: 11,
        fill: '#2563eb',
      });
    });

    // Optional poles (x) and zeros (o)
    for (const [px, py] of opts.poles ?? [[0.35, 0.35], [-0.4, -0.25]]) {
      const sx = mapX(px);
      const sy = mapY(py);
      d.line(sx - 5, sy - 5, sx + 5, sy + 5, { stroke: '#dc2626', strokeWidth: 2 });
      d.line(sx - 5, sy + 5, sx + 5, sy - 5, { stroke: '#dc2626', strokeWidth: 2 });
    }
    for (const [zx, zy] of opts.zeros ?? []) {
      d.circle(mapX(zx), mapY(zy), 4.5, { fill: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg, stroke: '#059669', strokeWidth: 2 });
    }
  });
}

export interface DistributionOptions {
  type?: 'normal' | 'student-t' | 'chi2';
  mu?: number;
  sigma?: number;
  df?: number;
  shadeFrom?: number;
  shadeTo?: number;
  title?: string;
}

/**
 * PhD Mathematical Statistics Probability Density Function (PDF) Plot with shaded
 * rejection/confidence regions and standard deviation markers.
 */
export function drawDistribution(d: AkshaDiagram, opts: DistributionOptions = {}): void {
  const kind = opts.type ?? 'normal';
  const mu = opts.mu ?? 0;
  const sigma = Math.max(0.2, opts.sigma ?? 1);
  const df = Math.max(1, opts.df ?? 4);

  const left = 58;
  const right = d.width - 34;
  const top = 52;
  const bottom = d.height - 46;

  const xMin = kind === 'chi2' ? 0 : mu - 4 * sigma;
  const xMax = kind === 'chi2' ? Math.max(12, df * 3) : mu + 4 * sigma;
  const pdf = (x: number) => {
    if (kind === 'student-t') {
      return Math.pow(1 + (x * x) / df, -(df + 1) / 2) * 0.39;
    }
    if (kind === 'chi2') {
      if (x <= 0.01) return 0;
      const k = df / 2;
      return Math.pow(x, k - 1) * Math.exp(-x / 2) / (Math.pow(2, k) * (k <= 1 ? 1 : k));
    }
    const z = (x - mu) / sigma;
    return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  };

  const samples = 160;
  const vals = Array.from({ length: samples + 1 }, (_, i) => {
    const x = xMin + (i / samples) * (xMax - xMin);
    return { x, y: pdf(x) };
  });
  const yMax = Math.max(0.1, ...vals.map((v) => v.y)) * 1.15;
  const xS = scaleLinear().domain([xMin, xMax]).range([left, right]);
  const yS = scaleLinear().domain([0, yMax]).range([bottom, top]);

  d.group({ className: 'ad-math-distribution' }, () => {
    const subtitle =
      kind === 'normal'
        ? `Gaussian $\\mathcal{N}(\\mu=${mu},\\;\\sigma=${sigma})$ with $95\\%$ interval`
        : kind === 'student-t'
        ? `Student's $t$-distribution ($\\nu = ${df}$) vs $\\mathcal{N}(0,1)$`
        : `$\\chi^2$-distribution ($k = ${df}$ degrees of freedom)`;
    drawFigureHeader(d, opts.title ?? 'Probability Density Function (PDF)', subtitle);

    for (const ty of yS.ticks(4)) {
      d.line(left, yS(ty), right, yS(ty), { stroke: d.theme.grid, strokeWidth: 0.9, dash: '3 3' });
      d.text(left - 8, yS(ty), ty.toFixed(2), { fontSize: 9.5, anchor: 'end', fill: d.theme.muted });
    }
    for (const tx of xS.ticks(7)) {
      d.line(xS(tx), bottom, xS(tx), bottom + 4, { stroke: d.theme.fg, strokeWidth: 1.1 });
      d.text(xS(tx), bottom + 15, String(tx), { fontSize: 10, fill: d.theme.muted });
    }
    d.line(left, top, left, bottom, { stroke: d.theme.fg, strokeWidth: 1.4 });
    d.line(left, bottom, right, bottom, { stroke: d.theme.fg, strokeWidth: 1.4 });

    const sFrom = opts.shadeFrom ?? (kind === 'chi2' ? df + 2 : mu - 1.96 * sigma);
    const sTo = opts.shadeTo ?? (kind === 'chi2' ? xMax : mu + 1.96 * sigma);
    const shadePts = vals.filter((v) => v.x >= sFrom && v.x <= sTo);
    if (shadePts.length >= 2) {
      const areaD = [
        `M ${xS(shadePts[0].x).toFixed(1)} ${bottom}`,
        ...shadePts.map((v) => `L ${xS(v.x).toFixed(1)} ${yS(v.y).toFixed(1)}`),
        `L ${xS(shadePts[shadePts.length - 1].x).toFixed(1)} ${bottom}`,
        'Z',
      ].join(' ');
      d.path(areaD, { fill: '#2563eb', stroke: 'none', opacity: 0.22 });
    }

    const lineD = vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${xS(v.x).toFixed(1)} ${yS(v.y).toFixed(1)}`).join(' ');
    d.path(lineD, { stroke: '#2563eb', strokeWidth: 2.5, fill: 'none' });
  });
}

export interface CommDiagramOptions {
  objects?: string[];
  morphisms?: Array<[number, number, string, string?]>; // [fromIdx, toIdx, label, style]
  title?: string;
}

/**
 * PhD Abstract Algebra / Category Theory Commutative Diagram (square/pullback grid).
 */
export function drawCommDiagram(d: AkshaDiagram, opts: CommDiagramOptions = {}): void {
  const objs = opts.objects ?? ['$A$', '$B$', '$C$', '$D$'];
  const cx = d.width / 2;
  const cy = d.height / 2 + 12;
  const dx = 115;
  const dy = 74;
  const pos: Array<[number, number]> = [
    [cx - dx, cy - dy],
    [cx + dx, cy - dy],
    [cx - dx, cy + dy],
    [cx + dx, cy + dy],
  ];
  const edges: Array<[number, number, string, string?]> = opts.morphisms ?? [
    [0, 1, '$f$'],
    [0, 2, '$g$'],
    [1, 3, '$h$'],
    [2, 3, '$k$'],
    [0, 3, '$\\exists!\\,\\varphi$', 'dashed'],
  ];

  d.group({ className: 'ad-math-commdiagram' }, () => {
    drawFigureHeader(d, opts.title ?? 'Commutative Diagram (Universal Property)', '$h \\circ f = k \\circ g$');

    for (const [i, j, lbl, style] of edges) {
      const p1 = pos[i];
      const p2 = pos[j];
      if (!p1 || !p2) continue;
      const vx = p2[0] - p1[0];
      const vy = p2[1] - p1[1];
      const len = Math.hypot(vx, vy) || 1;
      const pad = 26;
      const sPt: [number, number] = [p1[0] + (vx / len) * pad, p1[1] + (vy / len) * pad];
      const ePt: [number, number] = [p2[0] - (vx / len) * pad, p2[1] - (vy / len) * pad];
      d.arrow(sPt, ePt, {
        stroke: style === 'dashed' ? d.theme.accent : d.theme.fg,
        strokeWidth: 1.8,
        dash: style === 'dashed' ? '5 4' : undefined,
        label: lbl,
        headSize: 6,
      });
    }

    objs.slice(0, 4).forEach((obj, idx) => {
      const [ox, oy] = pos[idx];
      d.circle(ox, oy, 20, { fill: d.theme.surface, stroke: d.theme.border, strokeWidth: 1.2 });
      d.smartText(ox, oy, obj, { fontSize: 15, weight: 700 });
    });
  });
}
