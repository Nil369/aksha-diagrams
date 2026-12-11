import { AkshaDiagram, normalizePoint } from '../core/canvas.js';
import type { PointInput } from '../types.js';

export interface WallOptions {
  orientation?: 'vertical' | 'horizontal';
  hatchSide?: 'left' | 'right' | 'top' | 'bottom';
  hatchSpacing?: number;
  hatchLength?: number;
  stroke?: string;
  strokeWidth?: number;
}

export function drawWall(
  d: AkshaDiagram,
  x: number,
  y: number,
  length: number,
  opts: WallOptions = {}
): void {
  const orientation = opts.orientation ?? 'vertical';
  const stroke = opts.stroke ?? d.theme.fg;
  const sw = opts.strokeWidth ?? 2.4;
  const spacing = opts.hatchSpacing ?? 10;
  const hatchLen = opts.hatchLength ?? 10;

  d.group({ className: 'ad-physics-wall' }, () => {
    if (orientation === 'vertical') {
      d.line(x, y, x, y + length, { stroke, strokeWidth: sw });
      const dir = opts.hatchSide === 'right' ? 1 : -1;
      for (let py = y + 4; py <= y + length - 2; py += spacing) {
        d.line(x, py, x + dir * hatchLen, py + hatchLen * 0.8, {
          stroke: d.theme.muted,
          strokeWidth: 1.2,
        });
      }
    } else {
      d.line(x, y, x + length, y, { stroke, strokeWidth: sw });
      const dir = opts.hatchSide === 'top' ? -1 : 1;
      for (let px = x + 4; px <= x + length - 2; px += spacing) {
        d.line(px, y, px - hatchLen * 0.8, y + dir * hatchLen, {
          stroke: d.theme.muted,
          strokeWidth: 1.2,
        });
      }
    }
  });
}

export interface SpringOptions {
  coils?: number;
  amplitude?: number;
  lead?: number;
  stroke?: string;
  strokeWidth?: number;
  label?: string;
}

export function drawSpring(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  coils = 8,
  opts: SpringOptions = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const numCoils = Math.max(2, Math.round(opts.coils ?? coils));
  const amp = opts.amplitude ?? 10;
  const lead = Math.min(opts.lead ?? 14, len * 0.22);
  const bodyLen = Math.max(1, len - 2 * lead);
  const stroke = opts.stroke ?? d.theme.fg;
  const sw = opts.strokeWidth ?? 1.8;

  const startCoilX = p1.x + ux * lead;
  const startCoilY = p1.y + uy * lead;
  const endCoilX = p2.x - ux * lead;
  const endCoilY = p2.y - uy * lead;

  const pts: string[] = [`M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`];
  pts.push(`L ${startCoilX.toFixed(2)} ${startCoilY.toFixed(2)}`);

  const halfSteps = numCoils * 2;
  for (let i = 0; i < halfSteps; i++) {
    const t = (i + 0.5) / halfSteps;
    const sign = i % 2 === 0 ? 1 : -1;
    const px = startCoilX + ux * (bodyLen * t) + nx * (amp * sign);
    const py = startCoilY + uy * (bodyLen * t) + ny * (amp * sign);
    pts.push(`L ${px.toFixed(2)} ${py.toFixed(2)}`);
  }

  pts.push(`L ${endCoilX.toFixed(2)} ${endCoilY.toFixed(2)}`);
  pts.push(`L ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`);

  d.path(pts.join(' '), { stroke, strokeWidth: sw, className: 'ad-physics-spring' });

  if (opts.label) {
    const mx = (p1.x + p2.x) / 2 - nx * (amp + 14);
    const my = (p1.y + p2.y) / 2 - ny * (amp + 14);
    d.smartText(mx, my, opts.label, { fontSize: 13, fill: stroke });
  }
}

export interface MassOptions {
  label?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  rotate?: number;
  rx?: number;
}

export function drawMass(
  d: AkshaDiagram,
  x: number,
  y: number,
  w = 64,
  h = 48,
  opts: MassOptions = {}
): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const fill = opts.fill ?? d.theme.surface;
  const stroke = opts.stroke ?? d.theme.fg;
  const sw = opts.strokeWidth ?? 2;

  const gOpts = opts.rotate
    ? { transform: `rotate(${opts.rotate} ${cx} ${cy})`, className: 'ad-physics-mass' }
    : { className: 'ad-physics-mass' };

  d.group(gOpts, () => {
    d.rect(x, y, w, h, {
      fill,
      stroke,
      strokeWidth: sw,
      rx: opts.rx ?? 4,
    });
    if (opts.label) {
      d.smartText(cx, cy, opts.label, { fontSize: 14, fill: d.theme.fg });
    }
  });
}

export interface PulleyOptions {
  anchor?: 'top' | 'bottom' | 'left' | 'right' | 'none';
  label?: string;
  stroke?: string;
  fill?: string;
}

export function drawPulley(
  d: AkshaDiagram,
  cx: number,
  cy: number,
  r = 24,
  opts: PulleyOptions = {}
): void {
  const stroke = opts.stroke ?? d.theme.fg;
  const fill = opts.fill ?? d.theme.surface;

  d.group({ className: 'ad-physics-pulley' }, () => {
    // Mounting bracket
    const anchor = opts.anchor ?? 'top';
    if (anchor !== 'none') {
      let bx = cx;
      let by = cy;
      if (anchor === 'top') by = cy - r - 18;
      else if (anchor === 'bottom') by = cy + r + 18;
      else if (anchor === 'left') bx = cx - r - 18;
      else if (anchor === 'right') bx = cx + r + 18;
      d.line(cx, cy, bx, by, { stroke, strokeWidth: 3.2 });
    }

    // Outer wheel + inner groove
    d.circle(cx, cy, r, { fill, stroke, strokeWidth: 2.2 });
    d.circle(cx, cy, Math.max(4, r * 0.72), {
      fill: 'none',
      stroke: d.theme.muted,
      strokeWidth: 1,
      dash: '3 2',
    });
    // Axle pin
    d.circle(cx, cy, Math.max(3.5, r * 0.16), { fill: stroke, stroke });

    if (opts.label) {
      d.smartText(cx, cy + r + 16, opts.label, { fontSize: 12.5 });
    }
  });
}

export interface InclineOptions {
  x?: number;
  y?: number;
  width?: number;
  label?: string;
  showAngle?: boolean;
  hatch?: boolean;
  fill?: string;
  stroke?: string;
}

export function drawIncline(
  d: AkshaDiagram,
  angleDeg = 30,
  opts: InclineOptions = {}
): void {
  const rad = (Math.max(5, Math.min(80, angleDeg)) * Math.PI) / 180;
  const x0 = opts.x ?? 80;
  const y0 = opts.y ?? d.height - 60;
  const baseW = opts.width ?? 280;
  const h = baseW * Math.tan(rad);

  const pA = { x: x0, y: y0 };
  const pB = { x: x0 + baseW, y: y0 };
  const pC = { x: x0 + baseW, y: y0 - h };

  const stroke = opts.stroke ?? d.theme.fg;
  const fill = opts.fill ?? d.theme.surface;

  d.group({ className: 'ad-physics-incline' }, () => {
    d.polygon([pA, pB, pC], { fill, stroke, strokeWidth: 2 });

    if (opts.hatch !== false) {
      for (let gx = x0 + 10; gx <= x0 + baseW - 6; gx += 16) {
        d.line(gx, y0, gx - 7, y0 + 8, { stroke: d.theme.muted, strokeWidth: 1.1 });
      }
    }

    if (opts.showAngle !== false) {
      const arcR = Math.min(44, baseW * 0.25);
      const ax = x0 + arcR;
      const ay = y0;
      const bx = x0 + arcR * Math.cos(rad);
      const by = y0 - arcR * Math.sin(rad);
      d.path(`M ${ax.toFixed(2)} ${ay.toFixed(2)} A ${arcR} ${arcR} 0 0 0 ${bx.toFixed(2)} ${by.toFixed(2)}`, {
        stroke: d.theme.accent,
        strokeWidth: 1.6,
      });

      const labelR = arcR + 18;
      const midAngle = rad / 2;
      const lx = x0 + labelR * Math.cos(midAngle);
      const ly = y0 - labelR * Math.sin(midAngle);
      d.smartText(lx, ly, opts.label ?? `${angleDeg}°`, {
        fontSize: 12.5,
        fill: d.theme.accent,
      });
    }
  });
}

export interface VectorOptions {
  label?: string;
  color?: string;
  strokeWidth?: number;
  headSize?: number;
  labelOffset?: number;
  dash?: string;
}

/**
 * Draws a physics vector arrow and auto-offsets its label perpendicular to the shaft
 * so labels never collide with the vector line.
 */
export function drawVector(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  label?: string,
  color?: string,
  opts: VectorOptions = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const stroke = color ?? opts.color ?? d.theme.accent;
  const sw = opts.strokeWidth ?? 2.4;
  const headSize = opts.headSize ?? 8;
  const markerId = d.ensureArrowMarker(stroke, headSize, 'arrow');

  d.line(p1.x, p1.y, p2.x, p2.y, {
    stroke,
    strokeWidth: sw,
    dash: opts.dash,
  });
  // Re-emit with marker-end on line via el
  const last = d.getCurrentLayer().lastChild as Element | null;
  if (last) {
    last.setAttribute('marker-end', `url(#${markerId})`);
  }

  const finalLabel = label ?? opts.label;
  if (finalLabel) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    // Unit normal vector perpendicular to arrow direction; prefer upward/leftward offset
    let nx = -dy / len;
    let ny = dx / len;
    if (ny > 0.35) {
      nx = -nx;
      ny = -ny;
    }
    const offset = opts.labelOffset ?? 16;
    const lx = (p1.x + p2.x) / 2 + nx * offset;
    const ly = (p1.y + p2.y) / 2 + ny * offset;
    d.smartText(lx, ly, finalLabel, {
      fontSize: 13.5,
      fill: stroke,
      weight: 600,
    });
  }
}

export interface ResistorOptions {
  peaks?: number;
  amplitude?: number;
  label?: string;
  stroke?: string;
  strokeWidth?: number;
}

export function drawResistor(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: ResistorOptions = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const peaks = opts.peaks ?? 6;
  const amp = opts.amplitude ?? 8;
  const lead = Math.max(12, len * 0.22);
  const bodyLen = Math.max(10, len - 2 * lead);
  const stroke = opts.stroke ?? d.theme.fg;

  const sx = p1.x + ux * lead;
  const sy = p1.y + uy * lead;
  const ex = p2.x - ux * lead;
  const ey = p2.y - uy * lead;

  const cmds: string[] = [`M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`, `L ${sx.toFixed(2)} ${sy.toFixed(2)}`];
  for (let i = 0; i < peaks; i++) {
    const t = (i + 0.5) / peaks;
    const sign = i % 2 === 0 ? 1 : -1;
    const px = sx + ux * (bodyLen * t) + nx * (amp * sign);
    const py = sy + uy * (bodyLen * t) + ny * (amp * sign);
    cmds.push(`L ${px.toFixed(2)} ${py.toFixed(2)}`);
  }
  cmds.push(`L ${ex.toFixed(2)} ${ey.toFixed(2)}`, `L ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`);

  d.path(cmds.join(' '), {
    stroke,
    strokeWidth: opts.strokeWidth ?? 2,
    className: 'ad-physics-resistor',
  });

  if (opts.label) {
    const isVertical = Math.abs(nx) > 0.7;
    const dist = isVertical ? amp + 10 : amp + 14;
    const lx = (p1.x + p2.x) / 2 - nx * dist;
    const ly = (p1.y + p2.y) / 2 - ny * dist;
    const anchor = isVertical ? (nx > 0 ? 'end' : 'start') : 'middle';
    d.smartText(lx, ly, opts.label, { fontSize: 12.5, fill: stroke, anchor });
  }
}

export interface CapacitorOptions {
  plateGap?: number;
  plateLength?: number;
  label?: string;
  stroke?: string;
  strokeWidth?: number;
}

export function drawCapacitor(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: CapacitorOptions = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const gap = opts.plateGap ?? 10;
  const plateHalf = (opts.plateLength ?? 30) / 2;
  const stroke = opts.stroke ?? d.theme.fg;
  const sw = opts.strokeWidth ?? 2.2;

  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;

  const leftPlateCenter = { x: mx - ux * (gap / 2), y: my - uy * (gap / 2) };
  const rightPlateCenter = { x: mx + ux * (gap / 2), y: my + uy * (gap / 2) };

  d.group({ className: 'ad-physics-capacitor' }, () => {
    d.line(p1.x, p1.y, leftPlateCenter.x, leftPlateCenter.y, { stroke, strokeWidth: 1.8 });
    d.line(rightPlateCenter.x, rightPlateCenter.y, p2.x, p2.y, { stroke, strokeWidth: 1.8 });

    d.line(
      leftPlateCenter.x - nx * plateHalf,
      leftPlateCenter.y - ny * plateHalf,
      leftPlateCenter.x + nx * plateHalf,
      leftPlateCenter.y + ny * plateHalf,
      { stroke, strokeWidth: sw }
    );
    d.line(
      rightPlateCenter.x - nx * plateHalf,
      rightPlateCenter.y - ny * plateHalf,
      rightPlateCenter.x + nx * plateHalf,
      rightPlateCenter.y + ny * plateHalf,
      { stroke, strokeWidth: sw }
    );

    if (opts.label) {
      const isVertical = Math.abs(nx) > 0.7;
      const dist = isVertical ? plateHalf + 10 : plateHalf + 14;
      const anchor = isVertical ? (nx > 0 ? 'end' : 'start') : 'middle';
      d.smartText(mx - nx * dist, my - ny * dist, opts.label, {
        fontSize: 12.5,
        fill: stroke,
        anchor,
      });
    }
  });
}

export interface LensOptions {
  type?: 'convex' | 'concave';
  height?: number;
  width?: number;
  focalLength?: number;
  opticalAxis?: boolean;
  label?: string;
  stroke?: string;
  fill?: string;
}

export function drawLens(
  d: AkshaDiagram,
  x: number,
  y: number,
  opts: LensOptions = {}
): void {
  const type = opts.type ?? 'convex';
  const h = opts.height ?? 160;
  const w = opts.width ?? 28;
  const stroke = opts.stroke ?? d.theme.accent;
  const fill = opts.fill ?? 'rgba(56, 189, 248, 0.16)';

  const topY = y - h / 2;
  const botY = y + h / 2;

  d.group({ className: 'ad-physics-lens' }, () => {
    if (opts.opticalAxis !== false) {
      d.line(24, y, d.width - 24, y, {
        stroke: d.theme.muted,
        strokeWidth: 1.2,
        dash: '6 4',
      });
    }

    if (type === 'convex') {
      const pathD = [
        `M ${x} ${topY}`,
        `Q ${x + w} ${y} ${x} ${botY}`,
        `Q ${x - w} ${y} ${x} ${topY}`,
        'Z',
      ].join(' ');
      d.path(pathD, { fill, stroke, strokeWidth: 2.2 });
    } else {
      const halfRim = w * 0.55;
      const waist = w * 0.22;
      const pathD = [
        `M ${x - halfRim} ${topY}`,
        `L ${x + halfRim} ${topY}`,
        `Q ${x + waist} ${y} ${x + halfRim} ${botY}`,
        `L ${x - halfRim} ${botY}`,
        `Q ${x - waist} ${y} ${x - halfRim} ${topY}`,
        'Z',
      ].join(' ');
      d.path(pathD, { fill, stroke, strokeWidth: 2.2 });
    }

    // Vertical centerline
    d.line(x, topY - 10, x, botY + 10, {
      stroke: d.theme.muted,
      strokeWidth: 1,
      dash: '3 3',
    });

    if (opts.focalLength && opts.focalLength > 0) {
      const f = opts.focalLength;
      for (const sign of [-1, 1]) {
        const fx = x + sign * f;
        if (fx > 20 && fx < d.width - 20) {
          d.circle(fx, y, 3, { fill: stroke, stroke });
          d.text(fx, y + 14, sign < 0 ? 'F' : "F'", { fontSize: 12, fill: stroke });
        }
      }
    }

    if (opts.label) {
      d.smartText(x, topY - 18, opts.label, { fontSize: 13, fill: stroke });
    }
  });
}

export * from './semiconductors.js';
export * from './physicsPhd.js';
export * from './physicsExtra.js';
