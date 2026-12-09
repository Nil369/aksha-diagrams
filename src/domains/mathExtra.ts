import { compile } from 'mathjs';
import type { AkshaDiagram } from '../core/canvas.js';
import { drawFigureHeader } from '../core/svgDefs.js';
import { drawAxes, drawPlot, type MathContext } from './math.js';

export interface UnitCircleOptions {
  /** Angle in degrees (default `45`). */
  angleDeg?: number;
  /** Angle in radians (overrides `angleDeg` if provided). */
  angleRad?: number;
  /** Show special angles (`30°`, `45°`, `60°`, etc.) around circumference (default `true`). */
  showSpecialAngles?: boolean;
  /** Show $\cos\theta$ & $\sin\theta$ projection legs (default `true`). */
  showSinCos?: boolean;
  /** Show $\tan\theta$ tangent segment at $x = 1$ (default `true`). */
  showTan?: boolean;
  /** Optional title. */
  title?: string;
}

/**
 * Draws a calibrated Trigonometric Unit Circle ($x^2 + y^2 = 1$) with $\cos\theta$, $\sin\theta$,
 * and $\tan\theta$ geometric projections and special-angle markers.
 */
export function drawUnitCircle(d: AkshaDiagram, opts: UnitCircleOptions = {}): void {
  const deg = opts.angleRad !== undefined ? (opts.angleRad * 180) / Math.PI : (opts.angleDeg ?? 45);
  const rad = opts.angleRad ?? (deg * Math.PI) / 180;
  const cx = d.width * 0.5;
  const cy = d.height * 0.54;
  const r = Math.min(d.width, d.height) * 0.3;

  const px = cx + Math.cos(rad) * r;
  const py = cy - Math.sin(rad) * r;

  d.group({ className: 'ad-math-unit-circle' }, () => {
    drawFigureHeader(
      d,
      opts.title ?? 'Trigonometric Unit Circle',
      `$\\theta = ${Math.round(deg)}^\\circ$, $\\cos\\theta = ${Math.cos(rad).toFixed(2)}$, $\\sin\\theta = ${Math.sin(rad).toFixed(2)}$`
    );

    const span = r * 1.38;
    d.arrow([cx - span, cy], [cx + span, cy], { stroke: d.theme.fg, strokeWidth: 1.5, headSize: 5.5 });
    d.arrow([cx, cy + span * 0.92], [cx, cy - span * 0.92], { stroke: d.theme.fg, strokeWidth: 1.5, headSize: 5.5 });
    d.smartText(cx + span + 10, cy, '$x$', { fontSize: 12, anchor: 'start' });
    d.smartText(cx + 10, cy - span * 0.92, '$y$', { fontSize: 12, anchor: 'start' });

    // Unit Circle
    d.circle(cx, cy, r, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 });

    // Special angles ticks
    if (opts.showSpecialAngles !== false) {
      for (const aDeg of [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330]) {
        const a = (aDeg * Math.PI) / 180;
        const tx = cx + Math.cos(a) * r;
        const ty = cy - Math.sin(a) * r;
        d.circle(tx, ty, 2.2, { fill: d.theme.muted, stroke: 'none', opacity: 0.7 });
      }
    }

    // Cosine & Sine projections
    if (opts.showSinCos !== false) {
      d.line(cx, cy, px, cy, { stroke: d.theme.accent, strokeWidth: 2.6 });
      d.line(px, cy, px, py, { stroke: d.theme.danger, strokeWidth: 2.6 });
      d.smartText((cx + px) / 2, cy + (Math.sin(rad) >= 0 ? 14 : -14), '$\\cos\\theta$', {
        fontSize: 11.5,
        fill: d.theme.accent,
      });
      d.smartText(px + (Math.cos(rad) >= 0 ? 18 : -18), (cy + py) / 2, '$\\sin\\theta$', {
        fontSize: 11.5,
        fill: d.theme.danger,
      });
    }

    // Tangent segment along x = 1 when cos(theta) is not too small
    if (opts.showTan !== false && Math.abs(Math.cos(rad)) > 0.25) {
      const tanVal = Math.tan(rad);
      const clampedTan = Math.max(-1.45, Math.min(1.45, tanVal));
      const tx = cx + r;
      const ty = cy - clampedTan * r;
      d.line(cx, cy, tx, ty, { stroke: d.theme.muted, strokeWidth: 1.2, dash: '4 3' });
      d.line(tx, cy, tx, ty, { stroke: d.theme.success, strokeWidth: 2.4 });
      d.smartText(tx + 14, (cy + ty) / 2, '$\\tan\\theta$', { fontSize: 11, anchor: 'start', fill: d.theme.success });
    }

    // Radius vector & angle arc
    d.line(cx, cy, px, py, { stroke: d.theme.fg, strokeWidth: 2.2 });
    const ar = r * 0.26;
    const ax = cx + Math.cos(rad) * ar;
    const ay = cy - Math.sin(rad) * ar;
    const largeArc = Math.abs(rad) % (Math.PI * 2) > Math.PI ? 1 : 0;
    const sweep = rad >= 0 ? 0 : 1;
    d.path(`M ${cx + ar} ${cy} A ${ar} ${ar} 0 ${largeArc} ${sweep} ${ax.toFixed(1)} ${ay.toFixed(1)}`, {
      fill: 'none',
      stroke: d.theme.accentSecondary,
      strokeWidth: 1.8,
    });
    d.smartText(cx + (ar + 14) * Math.cos(rad / 2), cy - (ar + 14) * Math.sin(rad / 2), '$\\theta$', {
      fontSize: 11.5,
      fill: d.theme.accentSecondary,
    });

    // Point (cos theta, sin theta)
    d.circle(px, py, 5, { fill: d.theme.accentSecondary, stroke: d.theme.bg === 'transparent' ? '#fff' : d.theme.bg, strokeWidth: 1.5 });
    d.smartText(px + (Math.cos(rad) >= 0 ? 12 : -12), py - 14, '$(\\cos\\theta, \\sin\\theta)$', {
      fontSize: 10.5,
      anchor: Math.cos(rad) >= 0 ? 'start' : 'end',
      fill: d.theme.fg,
    });
  });
}

export interface RiemannSumOptions {
  /** Number of subintervals $n$ (default `6`). */
  n?: number;
  /** Quadrature rule (`'left' | 'right' | 'midpoint' | 'trapezoid'`). */
  method?: 'left' | 'right' | 'midpoint' | 'trapezoid';
  /** X-axis range `[min, max]` if initializing axes automatically. */
  x?: [number, number];
  /** Y-axis range `[min, max]` if initializing axes automatically. */
  y?: [number, number];
  /** Rectangle fill/stroke color. */
  color?: string;
  /** Draw the continuous function curve on top (default `true`). */
  showCurve?: boolean;
  /** Optional title. */
  title?: string;
}

/**
 * Draws a Calculus Riemann Sum / Trapezoidal approximation over `[from, to]` for `fnExpr`.
 */
export function drawRiemannSum(
  d: AkshaDiagram,
  fnExpr = '0.25*x^2 + 0.5',
  from = 0,
  to = 4,
  opts: RiemannSumOptions = {}
): void {
  const n = Math.max(2, Math.min(40, opts.n ?? 6));
  const method = opts.method ?? 'midpoint';
  const color = opts.color ?? d.theme.accent;

  let ctx = d.state.mathContext as MathContext | undefined;
  if (!ctx) {
    const pad = Math.max(1, (to - from) * 0.2);
    ctx = drawAxes(d, {
      x: opts.x ?? [from - pad * 0.5, to + pad * 0.5],
      y: opts.y ?? [-0.5, 5],
      grid: true,
      xLabel: 'x',
      yLabel: 'y',
    });
  }

  let compiled: { evaluate: (s: Record<string, number>) => unknown } | null = null;
  try {
    compiled = compile(fnExpr);
  } catch {
    compiled = null;
  }

  const evalSafe = (x: number): number => {
    if (!compiled) return 0;
    try {
      const v = Number(compiled.evaluate({ x }));
      return Number.isFinite(v) ? v : 0;
    } catch {
      return 0;
    }
  };

  const dx = (to - from) / n;
  const y0Px = ctx.yScale(0);

  d.group({ className: `ad-math-riemann ad-riemann-${method}` }, () => {
    if (opts.title) {
      d.smartText(d.width / 2, 16, opts.title, { fontSize: 13, weight: 700, fill: d.theme.fg });
    }

    for (let i = 0; i < n; i++) {
      const xL = from + i * dx;
      const xR = xL + dx;
      const pxL = ctx.xScale(xL);
      const pxR = ctx.xScale(xR);

      if (method === 'trapezoid') {
        const yL = ctx.yScale(evalSafe(xL));
        const yR = ctx.yScale(evalSafe(xR));
        d.polygon(
          [
            [pxL, y0Px],
            [pxL, yL],
            [pxR, yR],
            [pxR, y0Px],
          ],
          { fill: color, opacity: 0.26, stroke: color, strokeWidth: 1.4 }
        );
      } else {
        const sampleX = method === 'left' ? xL : method === 'right' ? xR : (xL + xR) / 2;
        const val = evalSafe(sampleX);
        const pyVal = ctx.yScale(val);
        const topY = Math.min(pyVal, y0Px);
        const h = Math.abs(y0Px - pyVal);
        d.rect(pxL, topY, pxR - pxL, h, {
          rx: 0,
          fill: color,
          opacity: 0.26,
          stroke: color,
          strokeWidth: 1.4,
        });
        if (method === 'midpoint') {
          d.circle(ctx.xScale(sampleX), pyVal, 3, { fill: color, stroke: 'none' });
        }
      }
    }

    if (opts.showCurve !== false) {
      drawPlot(d, fnExpr, { color: d.theme.danger, strokeWidth: 2.4 });
    }
  });
}

export interface CircleGeometryOptions {
  /** Theorem preset (`'inscribed-angle' | 'tangent-radius' | 'chord-bisector' | 'secant-tangent'`). */
  type?: 'inscribed-angle' | 'tangent-radius' | 'chord-bisector' | 'secant-tangent';
  /** Circle radius in px (default `95`). */
  radius?: number;
  /** Optional title. */
  title?: string;
}

/**
 * Draws Euclidean Circle Geometry constructions (inscribed angle theorem, tangent-radius right angle,
 * perpendicular chord bisector, or secant-tangent theorem).
 */
export function drawCircleGeometry(d: AkshaDiagram, opts: CircleGeometryOptions = {}): void {
  const kind = opts.type ?? 'inscribed-angle';
  const cx = d.width * 0.5;
  const cy = d.height * 0.56;
  const r = opts.radius ?? Math.min(d.width, d.height) * 0.28;

  const ptOn = (deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy - Math.sin(a) * r];
  };

  d.group({ className: `ad-math-circle-geom ad-geom-${kind}` }, () => {
    if (kind === 'tangent-radius') {
      drawFigureHeader(d, opts.title ?? 'Tangent–Radius Perpendicularity Theorem', 'Tangent line at $P$ is perpendicular ($90^\\circ$) to radius $OP$');
      d.circle(cx, cy, r, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 });
      const P = ptOn(35);
      const ang = (35 * Math.PI) / 180;
      const tx = -Math.sin(ang);
      const ty = -Math.cos(ang);
      d.line(cx, cy, P[0], P[1], { stroke: d.theme.accent, strokeWidth: 2.2 });
      d.line(P[0] - tx * 95, P[1] - ty * 95, P[0] + tx * 95, P[1] + ty * 95, { stroke: d.theme.danger, strokeWidth: 2 });
      // Right angle box
      const ux = Math.cos(ang);
      const uy = -Math.sin(ang);
      const sz = 12;
      d.path(
        `M ${(P[0] - ux * sz).toFixed(1)} ${(P[1] - uy * sz).toFixed(1)} L ${(P[0] - ux * sz + tx * sz).toFixed(1)} ${(P[1] - uy * sz + ty * sz).toFixed(1)} L ${(P[0] + tx * sz).toFixed(1)} ${(P[1] + ty * sz).toFixed(1)}`,
        { stroke: d.theme.success, strokeWidth: 1.6, fill: 'none' }
      );
      d.circle(cx, cy, 4, { fill: d.theme.fg, stroke: 'none' });
      d.circle(P[0], P[1], 4.5, { fill: d.theme.danger, stroke: 'none' });
      d.text(cx - 12, cy + 12, 'O', { fontSize: 12, weight: 700 });
      d.text(P[0] + 14, P[1] - 10, 'P', { fontSize: 12, weight: 700, fill: d.theme.danger });
      d.text((cx + P[0]) / 2 - 12, (cy + P[1]) / 2 - 10, 'r', { fontSize: 12, italic: true, fill: d.theme.accent });
    } else if (kind === 'chord-bisector') {
      drawFigureHeader(d, opts.title ?? 'Perpendicular Bisector of a Chord', 'Line $OM \\perp AB$ bisects chord $AB$ ($AM = MB$)');
      d.circle(cx, cy, r, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 });
      const A = ptOn(210);
      const B = ptOn(-30);
      const M: [number, number] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      d.line(A[0], A[1], B[0], B[1], { stroke: d.theme.accent, strokeWidth: 2.2 });
      d.line(cx, cy, M[0], M[1], { stroke: d.theme.danger, strokeWidth: 2 });
      d.rect(M[0], M[1] - 11, 11, 11, { rx: 0, fill: 'none', stroke: d.theme.success, strokeWidth: 1.4 });
      d.circle(cx, cy, 4, { fill: d.theme.fg, stroke: 'none' });
      d.circle(M[0], M[1], 4, { fill: d.theme.danger, stroke: 'none' });
      d.text(cx, cy - 14, 'O', { fontSize: 12, weight: 700 });
      d.text(A[0] - 14, A[1] + 6, 'A', { fontSize: 12, weight: 700 });
      d.text(B[0] + 14, B[1] + 6, 'B', { fontSize: 12, weight: 700 });
      d.text(M[0] - 14, M[1] + 16, 'M', { fontSize: 12, weight: 700, fill: d.theme.danger });
    } else if (kind === 'secant-tangent') {
      drawFigureHeader(d, opts.title ?? 'Tangent–Secant Power Theorem', '$PT^2 = PA \\cdot PB$');
      const ccx = cx + 40;
      d.circle(ccx, cy, r * 0.85, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 });
      const sr = r * 0.85;
      const P: [number, number] = [cx - 175, cy + 16];
      const T: [number, number] = [ccx - sr * 0.35, cy - sr * 0.93];
      const A: [number, number] = [ccx - sr * 0.96, cy + sr * 0.25];
      const B: [number, number] = [ccx + sr * 0.96, cy - sr * 0.28];
      d.line(P[0], P[1], T[0], T[1], { stroke: d.theme.danger, strokeWidth: 2.2 });
      d.line(P[0], P[1], B[0], B[1], { stroke: d.theme.accent, strokeWidth: 2.2 });
      for (const [pt, lbl, ox, oy] of [[P, 'P', -14, 0], [T, 'T', 0, -14], [A, 'A', -8, 16], [B, 'B', 14, -8]] as const) {
        d.circle(pt[0], pt[1], 4, { fill: d.theme.fg, stroke: 'none' });
        d.text(pt[0] + ox, pt[1] + oy, lbl, { fontSize: 12, weight: 700 });
      }
    } else {
      drawFigureHeader(d, opts.title ?? 'Inscribed Angle Theorem', 'Central Angle $\\angle AOB = 2\\theta$ vs. Inscribed Angle $\\angle ACB = \\theta$');
      d.circle(cx, cy, r, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 });
      const A = ptOn(215);
      const B = ptOn(-35);
      const C = ptOn(100);
      d.line(cx, cy, A[0], A[1], { stroke: d.theme.danger, strokeWidth: 2 });
      d.line(cx, cy, B[0], B[1], { stroke: d.theme.danger, strokeWidth: 2 });
      d.line(C[0], C[1], A[0], A[1], { stroke: d.theme.accent, strokeWidth: 2 });
      d.line(C[0], C[1], B[0], B[1], { stroke: d.theme.accent, strokeWidth: 2 });
      d.circle(cx, cy, 4, { fill: d.theme.danger, stroke: 'none' });
      d.smartText(cx, cy + 20, '$2\\theta$', { fontSize: 12, fill: d.theme.danger });
      d.smartText(C[0], C[1] + 24, '$\\theta$', { fontSize: 12, fill: d.theme.accent });
      d.text(cx + 12, cy - 8, 'O', { fontSize: 12, weight: 700 });
      d.text(A[0] - 14, A[1] + 8, 'A', { fontSize: 12, weight: 700 });
      d.text(B[0] + 14, B[1] + 8, 'B', { fontSize: 12, weight: 700 });
      d.text(C[0], C[1] - 14, 'C', { fontSize: 12, weight: 700 });
    }
  });
}

export interface Axes3DVector {
  to: [number, number, number];
  from?: [number, number, number];
  label?: string;
  color?: string;
}

export interface Axes3DOptions {
  /** Axis extent (default `3`). */
  extent?: number;
  /** Draw $xy$-plane reference grid (default `true`). */
  grid?: boolean;
  /** Optional 3D vectors to render in isometric space. */
  vectors?: Axes3DVector[];
  /** Optional title. */
  title?: string;
}

/**
 * Draws an Isometric 3D Cartesian Coordinate System ($x, y, z$) with optional $xy$-grid and 3D vectors.
 */
export function drawAxes3D(d: AkshaDiagram, opts: Axes3DOptions = {}): void {
  const ext = opts.extent ?? 3;
  const cx = d.width * 0.5;
  const cy = d.height * 0.58;
  const s = Math.min(d.width, d.height) * 0.1;

  const project = (x: number, y: number, z: number): [number, number] => [
    cx + (y - x * 0.72) * s,
    cy + (x * 0.42 - z) * s,
  ];

  d.group({ className: 'ad-math-axes3d' }, () => {
    drawFigureHeader(d, opts.title ?? '3D Cartesian Coordinate System ($\\mathbb{R}^3$)', 'Orthogonal $(x, y, z)$ Basis & Isometric Grid');

    if (opts.grid !== false) {
      for (let i = -ext; i <= ext; i++) {
        d.line(...project(i, -ext, 0), ...project(i, ext, 0), { stroke: d.theme.grid, strokeWidth: 0.9 });
        d.line(...project(-ext, i, 0), ...project(ext, i, 0), { stroke: d.theme.grid, strokeWidth: 0.9 });
      }
    }

    const ax = ext + 0.6;
    d.arrow(project(-ax * 0.6, 0, 0), project(ax, 0, 0), { stroke: d.theme.fg, strokeWidth: 1.8, headSize: 6 });
    d.arrow(project(0, -ax * 0.6, 0), project(0, ax, 0), { stroke: d.theme.fg, strokeWidth: 1.8, headSize: 6 });
    d.arrow(project(0, 0, -ax * 0.4), project(0, 0, ax), { stroke: d.theme.fg, strokeWidth: 1.8, headSize: 6 });

    const [lx, ly] = project(ax + 0.35, 0, 0);
    const [rx, ry] = project(0, ax + 0.35, 0);
    const [zx, zy] = project(0, 0, ax + 0.35);
    d.smartText(lx, ly, '$x$', { fontSize: 13 });
    d.smartText(rx, ry, '$y$', { fontSize: 13 });
    d.smartText(zx, zy, '$z$', { fontSize: 13 });

    const vecs = opts.vectors ?? [
      { to: [2, 2.2, 2.1], label: '$\\vec{v} = (2, 2.2, 2.1)$', color: d.theme.accent },
    ];
    for (const v of vecs) {
      const f = v.from ?? [0, 0, 0];
      const p1 = project(f[0], f[1], f[2]);
      const p2 = project(v.to[0], v.to[1], v.to[2]);
      const pProj = project(v.to[0], v.to[1], 0);
      d.line(p2[0], p2[1], pProj[0], pProj[1], { stroke: d.theme.muted, strokeWidth: 1.1, dash: '3 3' });
      d.line(p1[0], p1[1], pProj[0], pProj[1], { stroke: d.theme.muted, strokeWidth: 1.1, dash: '3 3' });
      d.arrow(p1, p2, { stroke: v.color ?? d.theme.accent, strokeWidth: 2.3, headSize: 6, label: v.label });
    }
  });
}
