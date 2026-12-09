import type { AkshaDiagram } from '../core/canvas.js';
import type { Point2D, PointInput } from '../types.js';

function normPt(p: PointInput): Point2D {
  return Array.isArray(p) ? { x: p[0], y: p[1] } : { x: p.x, y: p.y };
}

function twoTerminalFrame(from: PointInput, to: PointInput) {
  const p1 = normPt(from);
  const p2 = normPt(to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  return { p1, p2, len, ux, uy, nx, ny, mx: (p1.x + p2.x) / 2, my: (p1.y + p2.y) / 2 };
}

export interface BatteryOptions {
  cells?: number;
  voltage?: string;
  label?: string;
  stroke?: string;
  color?: string;
}

/**
 * Draws a DC voltage source / battery cell symbol along an arbitrary segment.
 */
export function drawBattery(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: BatteryOptions = {}
): void {
  const { p1, p2, len, ux, uy, nx, ny, mx, my } = twoTerminalFrame(from, to);
  const cells = Math.max(1, Math.min(4, opts.cells ?? 2));
  const cellGap = 10;
  const bodyLen = Math.min(len * 0.55, (cells * 2 - 1) * cellGap);
  const leadLen = Math.max(8, (len - bodyLen) / 2);
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;
  const startX = p1.x + ux * leadLen;
  const startY = p1.y + uy * leadLen;
  const endX = p2.x - ux * leadLen;
  const endY = p2.y - uy * leadLen;

  d.group({ className: 'ad-physics-battery' }, () => {
    d.line(p1.x, p1.y, startX, startY, { stroke, strokeWidth: 2 });
    d.line(endX, endY, p2.x, p2.y, { stroke, strokeWidth: 2 });

    const plates = cells * 2;
    const step = bodyLen / Math.max(1, plates - 1);
    for (let i = 0; i < plates; i++) {
      const px = startX + ux * (i * step);
      const py = startY + uy * (i * step);
      const isLong = i % 2 === 0;
      const halfH = isLong ? 16 : 8;
      d.line(px - nx * halfH, py - ny * halfH, px + nx * halfH, py + ny * halfH, {
        stroke,
        strokeWidth: isLong ? 2 : 3.2,
      });
    }

    d.text(startX - ux * 8 - nx * 16, startY - uy * 8 - ny * 16, '+', {
      fontSize: 12,
      weight: 700,
      fill: stroke,
    });
    d.text(endX + ux * 8 - nx * 16, endY + uy * 8 - ny * 16, '-', {
      fontSize: 13,
      weight: 700,
      fill: stroke,
    });

    const lbl = opts.label ?? opts.voltage;
    if (lbl) {
      d.smartText(mx - nx * 28, my - ny * 28, lbl, { fontSize: 12.5, fill: stroke });
    }
  });
}

export interface InductorOptions {
  loops?: number;
  radius?: number;
  core?: boolean;
  label?: string;
  stroke?: string;
  color?: string;
}

/**
 * Draws an inductor / solenoid coil with optional iron core lines.
 */
export function drawInductor(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: InductorOptions = {}
): void {
  const { p1, p2, len, ux, uy, nx, ny, mx, my } = twoTerminalFrame(from, to);
  const loops = Math.max(2, Math.min(8, opts.loops ?? 4));
  const bodyLen = Math.min(len * 0.65, loops * 18);
  const r = opts.radius ?? bodyLen / (loops * 2);
  const lead = (len - bodyLen) / 2;
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;
  const startX = p1.x + ux * lead;
  const startY = p1.y + uy * lead;
  const endX = p2.x - ux * lead;
  const endY = p2.y - uy * lead;

  d.group({ className: 'ad-physics-inductor' }, () => {
    d.line(p1.x, p1.y, startX, startY, { stroke, strokeWidth: 2 });
    const parts = [`M ${startX.toFixed(2)} ${startY.toFixed(2)}`];
    for (let i = 1; i <= loops; i++) {
      const lx = startX + ux * (i * (bodyLen / loops));
      const ly = startY + uy * (i * (bodyLen / loops));
      parts.push(`A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${lx.toFixed(2)} ${ly.toFixed(2)}`);
    }
    d.path(parts.join(' '), { fill: 'none', stroke, strokeWidth: 2.1 });
    d.line(endX, endY, p2.x, p2.y, { stroke, strokeWidth: 2 });

    if (opts.core) {
      for (const offset of [r + 5, r + 9]) {
        d.line(startX + nx * offset, startY + ny * offset, endX + nx * offset, endY + ny * offset, {
          stroke: d.theme.muted,
          strokeWidth: 1.4,
        });
      }
    }

    if (opts.label) {
      d.smartText(mx - nx * (r + 18), my - ny * (r + 18), opts.label, {
        fontSize: 12.5,
        fill: stroke,
      });
    }
  });
}

export interface DiodeOptions {
  type?: 'pn' | 'zener' | 'led' | 'photodiode';
  label?: string;
  stroke?: string;
  color?: string;
  fill?: string;
}

/**
 * Draws a semiconductor diode (`pn`, `zener`, `led`, or `photodiode`) from anode to cathode.
 */
export function drawDiode(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: DiodeOptions = {}
): void {
  const { p1, p2, len, ux, uy, nx, ny, mx, my } = twoTerminalFrame(from, to);
  const type = opts.type ?? 'pn';
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;
  const triW = Math.min(24, len * 0.28);
  const halfH = triW * 0.56;
  const ax = mx - ux * (triW / 2);
  const ay = my - uy * (triW / 2);
  const kx = mx + ux * (triW / 2);
  const ky = my + uy * (triW / 2);

  d.group({ className: 'ad-physics-diode' }, () => {
    d.line(p1.x, p1.y, ax, ay, { stroke, strokeWidth: 2 });
    d.line(kx, ky, p2.x, p2.y, { stroke, strokeWidth: 2 });

    const pTop = { x: ax + nx * halfH, y: ay + ny * halfH };
    const pBot = { x: ax - nx * halfH, y: ay - ny * halfH };
    d.polygon([pTop, pBot, { x: kx, y: ky }], {
      fill: opts.fill ?? d.theme.surface,
      stroke,
      strokeWidth: 2,
    });

    const kTop = { x: kx + nx * halfH, y: ky + ny * halfH };
    const kBot = { x: kx - nx * halfH, y: ky - ny * halfH };
    d.line(kTop.x, kTop.y, kBot.x, kBot.y, { stroke, strokeWidth: 2.4 });

    if (type === 'zener') {
      d.line(kTop.x, kTop.y, kTop.x - ux * 6 + nx * 3, kTop.y - uy * 6 + ny * 3, {
        stroke,
        strokeWidth: 2,
      });
      d.line(kBot.x, kBot.y, kBot.x + ux * 6 - nx * 3, kBot.y + uy * 6 - ny * 3, {
        stroke,
        strokeWidth: 2,
      });
    } else if (type === 'led' || type === 'photodiode') {
      const photoColor = type === 'led' ? d.theme.warning : d.theme.accent;
      const mid = d.ensureArrowMarker(photoColor, 6, 'arrow');
      for (const shift of [-5, 7]) {
        const bx = mx + ux * shift - nx * (halfH + 8);
        const by = my + uy * shift - ny * (halfH + 8);
        const ox = bx + (ux * 0.45 - nx * 0.85) * 16;
        const oy = by + (uy * 0.45 - ny * 0.85) * 16;
        const [sx, sy, ex, ey] = type === 'led' ? [bx, by, ox, oy] : [ox, oy, bx, by];
        d.el('line', {
          x1: sx,
          y1: sy,
          x2: ex,
          y2: ey,
          stroke: photoColor,
          'stroke-width': 1.6,
          'marker-end': `url(#${mid})`,
        });
      }
    }

    if (opts.label) {
      d.smartText(mx + nx * (halfH + 18), my + ny * (halfH + 18), opts.label, {
        fontSize: 12.5,
        fill: stroke,
      });
    }
  });
}

export interface TransistorOptions {
  type?: 'npn' | 'pnp' | 'nmos' | 'pmos';
  label?: string;
  stroke?: string;
  color?: string;
  showPins?: boolean;
}

/**
 * Draws a BJT (`npn`, `pnp`) or MOSFET (`nmos`, `pmos`) semiconductor transistor centered at `(x, y)`.
 */
export function drawTransistor(
  d: AkshaDiagram,
  x: number,
  y: number,
  opts: TransistorOptions = {}
): void {
  const type = opts.type ?? 'npn';
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;
  const showPins = opts.showPins !== false;
  const r = 28;
  const markerId = d.ensureArrowMarker(stroke, 6, 'arrow');

  d.group({ className: `ad-physics-transistor ad-transistor-${type}` }, () => {
    d.circle(x, y, r, { fill: d.theme.surface, stroke, strokeWidth: 1.8 });

    if (type === 'npn' || type === 'pnp') {
      d.line(x - r - 20, y, x - 9, y, { stroke, strokeWidth: 2 });
      d.line(x - 9, y - 15, x - 9, y + 15, { stroke, strokeWidth: 3 });

      d.line(x - 9, y - 7, x + 12, y - 19, { stroke, strokeWidth: 2 });
      d.line(x + 12, y - 19, x + 12, y - r - 16, { stroke, strokeWidth: 2 });

      const ex1 = x - 9;
      const ey1 = y + 7;
      const ex2 = x + 12;
      const ey2 = y + 19;
      if (type === 'npn') {
        d.el('line', {
          x1: ex1,
          y1: ey1,
          x2: ex2,
          y2: ey2,
          stroke,
          'stroke-width': 2,
          'marker-end': `url(#${markerId})`,
        });
      } else {
        d.el('line', {
          x1: ex2,
          y1: ey2,
          x2: ex1 + 2,
          y2: ey1 + 1,
          stroke,
          'stroke-width': 2,
          'marker-end': `url(#${markerId})`,
        });
      }
      d.line(ex2, ey2, x + 12, y + r + 16, { stroke, strokeWidth: 2 });

      if (showPins) {
        d.text(x - r - 26, y - 8, 'B', { fontSize: 11, fill: d.theme.muted });
        d.text(x + 22, y - r - 10, 'C', { fontSize: 11, fill: d.theme.muted });
        d.text(x + 22, y + r + 14, 'E', { fontSize: 11, fill: d.theme.muted });
      }
    } else {
      d.line(x - r - 20, y + 10, x - 12, y + 10, { stroke, strokeWidth: 2 });
      d.line(x - 12, y - 14, x - 12, y + 14, { stroke, strokeWidth: 2.2 });

      for (const sy of [-12, -1, 10]) {
        d.line(x - 5, y + sy - 3, x - 5, y + sy + 4, { stroke, strokeWidth: 2.4 });
      }

      d.line(x - 5, y - 12, x + 14, y - 12, { stroke, strokeWidth: 2 });
      d.line(x + 14, y - 12, x + 14, y - r - 16, { stroke, strokeWidth: 2 });

      d.line(x - 5, y + 11, x + 14, y + 11, { stroke, strokeWidth: 2 });
      d.line(x + 14, y + 11, x + 14, y + r + 16, { stroke, strokeWidth: 2 });
      d.line(x + 14, y, x + 14, y + 11, { stroke, strokeWidth: 1.6 });

      const subX1 = type === 'nmos' ? x + 14 : x - 5;
      const subX2 = type === 'nmos' ? x - 4 : x + 13;
      d.el('line', {
        x1: subX1,
        y1: y,
        x2: subX2,
        y2: y,
        stroke,
        'stroke-width': 1.8,
        'marker-end': `url(#${markerId})`,
      });

      if (showPins) {
        d.text(x - r - 26, y + 2, 'G', { fontSize: 11, fill: d.theme.muted });
        d.text(x + 23, y - r - 10, 'D', { fontSize: 11, fill: d.theme.muted });
        d.text(x + 23, y + r + 14, 'S', { fontSize: 11, fill: d.theme.muted });
      }
    }

    if (opts.label) {
      d.smartText(x + r + 24, y, opts.label, { fontSize: 12, anchor: 'start', fill: stroke });
    }
  });
}

export type LogicGateType = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';

export interface LogicGateOptions {
  type?: LogicGateType;
  inputs?: string[];
  output?: string;
  label?: string;
  stroke?: string;
  color?: string;
  fill?: string;
}

/**
 * Draws an ANSI digital logic gate (`AND`, `OR`, `NOT`, `NAND`, `NOR`, `XOR`, `XNOR`) centered at `(x, y)`.
 */
export function drawLogicGate(
  d: AkshaDiagram,
  x: number,
  y: number,
  opts: LogicGateOptions = {}
): void {
  const type = (opts.type ?? 'AND').toUpperCase() as LogicGateType;
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;
  const fill = opts.fill ?? d.theme.surface;
  const w = 60;
  const h = 44;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const inverted = type === 'NOT' || type === 'NAND' || type === 'NOR' || type === 'XNOR';

  d.group({ className: `ad-physics-gate ad-gate-${type.toLowerCase()}` }, () => {
    if (type === 'AND' || type === 'NAND') {
      const pathD = `M ${x0} ${y0} L ${x + 4} ${y0} A ${h / 2} ${h / 2} 0 0 1 ${x + 4} ${y0 + h} L ${x0} ${y0 + h} Z`;
      d.path(pathD, { fill, stroke, strokeWidth: 2 });
    } else if (type === 'NOT') {
      d.polygon(
        [
          { x: x0 + 6, y: y0 + 2 },
          { x: x0 + 6, y: y0 + h - 2 },
          { x: x + w / 2 - 4, y },
        ],
        { fill, stroke, strokeWidth: 2 }
      );
    } else {
      const bodyLeft = type === 'XOR' || type === 'XNOR' ? x0 + 6 : x0;
      const pathD = [
        `M ${bodyLeft} ${y0}`,
        `Q ${bodyLeft + 14} ${y} ${bodyLeft} ${y0 + h}`,
        `Q ${x + 12} ${y0 + h} ${x + w / 2} ${y}`,
        `Q ${x + 12} ${y0} ${bodyLeft} ${y0}`,
        'Z',
      ].join(' ');
      d.path(pathD, { fill, stroke, strokeWidth: 2 });

      if (type === 'XOR' || type === 'XNOR') {
        d.path(`M ${x0 - 2} ${y0} Q ${x0 + 12} ${y} ${x0 - 2} ${y0 + h}`, {
          fill: 'none',
          stroke,
          strokeWidth: 2,
        });
      }
    }

    const outStartX = inverted ? x + w / 2 + (type === 'NOT' ? 4 : 8) : x + w / 2;
    if (inverted) {
      d.circle(outStartX - 4, y, 4.5, { fill, stroke, strokeWidth: 2 });
    }

    d.line(outStartX, y, x + w / 2 + 26, y, { stroke, strokeWidth: 2 });
    if (opts.output) {
      d.smartText(x + w / 2 + 32, y, opts.output, { fontSize: 12, anchor: 'start', fill: stroke });
    }

    const inYs = type === 'NOT' ? [y] : [y - 11, y + 11];
    inYs.forEach((iy, idx) => {
      const stubEnd = type === 'OR' || type === 'NOR' || type === 'XOR' || type === 'XNOR' ? x0 + 7 : x0 + (type === 'NOT' ? 6 : 0);
      d.line(x0 - 24, iy, stubEnd, iy, { stroke, strokeWidth: 2 });
      const lbl = opts.inputs?.[idx];
      if (lbl) {
        d.smartText(x0 - 30, iy, lbl, { fontSize: 12, anchor: 'end', fill: stroke });
      }
    });

    d.smartText(x - (inverted ? 4 : 0), y, opts.label ?? type, {
      fontSize: 11,
      weight: 600,
      fill: stroke,
    });
  });
}

export interface PendulumOptions {
  length?: number;
  angleDeg?: number;
  angle?: number;
  bobRadius?: number;
  label?: string;
  showArc?: boolean;
  stroke?: string;
  color?: string;
  fill?: string;
}

/**
 * Draws a simple pendulum displaced from equilibrium by `angleDeg` with optional angle arc.
 */
export function drawPendulum(
  d: AkshaDiagram,
  pivotX = d.width / 2,
  pivotY = 44,
  opts: PendulumOptions = {}
): void {
  const L = opts.length ?? 150;
  const deg = opts.angleDeg ?? opts.angle ?? 24;
  const rad = (deg * Math.PI) / 180;
  const rBob = opts.bobRadius ?? 16;
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;
  const bx = pivotX + L * Math.sin(rad);
  const by = pivotY + L * Math.cos(rad);

  d.group({ className: 'ad-physics-pendulum' }, () => {
    d.line(pivotX - 48, pivotY, pivotX + 48, pivotY, { stroke, strokeWidth: 2.4 });
    for (let hx = pivotX - 42; hx <= pivotX + 42; hx += 12) {
      d.line(hx, pivotY, hx + 6, pivotY - 8, { stroke: d.theme.muted, strokeWidth: 1.2 });
    }
    d.line(pivotX, pivotY, pivotX, pivotY + L + 18, {
      stroke: d.theme.muted,
      strokeWidth: 1.3,
      dash: '5 4',
    });
    d.line(pivotX, pivotY, bx, by, { stroke, strokeWidth: 2 });

    if (opts.showArc !== false && Math.abs(deg) > 2) {
      const ar = 38;
      const ax = pivotX + ar * Math.sin(rad);
      const ay = pivotY + ar * Math.cos(rad);
      const sweep = deg > 0 ? 0 : 1;
      d.path(`M ${pivotX} ${pivotY + ar} A ${ar} ${ar} 0 0 ${sweep} ${ax.toFixed(2)} ${ay.toFixed(2)}`, {
        fill: 'none',
        stroke: d.theme.accent,
        strokeWidth: 1.6,
      });
      d.smartText(pivotX + (ar + 14) * Math.sin(rad / 2), pivotY + (ar + 14) * Math.cos(rad / 2), '$\\theta$', {
        fontSize: 12,
        fill: d.theme.accent,
      });
    }

    d.circle(bx, by, rBob, {
      fill: opts.fill ?? d.theme.surface,
      stroke,
      strokeWidth: 2,
    });
    d.smartText(bx, by, opts.label ?? '$m$', { fontSize: 13, fill: stroke });
  });
}

export * from './semiconductorDevices.js';
