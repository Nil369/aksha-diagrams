import { AkshaDiagram, normalizePoint } from '../core/canvas.js';
import type { Point2D, PointInput } from '../types.js';

export interface BilayerOptions {
  spacing?: number;
  headRadius?: number;
  tailLength?: number;
  wave?: number;
  headColor?: string;
  tailColor?: string;
}

/**
 * Procedurally renders a phospholipid bilayer along a segment/curve from `from` to `to`,
 * with hydrophilic polar heads on both leaflets and dual wavy hydrophobic tails facing inward.
 */
export function drawBilayer(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: BilayerOptions = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 10) return;

  const spacing = opts.spacing ?? 16;
  const headR = opts.headRadius ?? 5.5;
  const tailLen = opts.tailLength ?? 17;
  const halfGap = tailLen + headR + 2;
  const waveAmp = opts.wave ?? 0;

  const headColor = opts.headColor ?? d.theme.accent;
  const tailColor = opts.tailColor ?? d.theme.muted;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const count = Math.max(2, Math.floor(len / spacing));

  d.group({ className: 'ad-bio-bilayer' }, () => {
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const waveOffset = waveAmp ? Math.sin(t * Math.PI * 2) * waveAmp : 0;
      const cx = p1.x + dx * t + nx * waveOffset;
      const cy = p1.y + dy * t + ny * waveOffset;

      // Top and bottom leaflet heads
      for (const side of [-1, 1] as const) {
        const hx = cx + nx * (halfGap * side);
        const hy = cy + ny * (halfGap * side);

        // Two hydrophobic tails pointing inward toward bilayer midplane
        for (const leg of [-2.2, 2.2]) {
          const tx0 = hx + ux * leg - nx * (headR * side);
          const ty0 = hy + uy * leg - ny * (headR * side);
          const tx1 = tx0 - nx * (tailLen * 0.5 * side) + ux * (side * 1.4);
          const ty1 = ty0 - ny * (tailLen * 0.5 * side) + uy * (side * 1.4);
          const tx2 = tx0 - nx * (tailLen * side) - ux * (side * 0.8);
          const ty2 = ty0 - ny * (tailLen * side) - uy * (side * 0.8);

          d.path(
            `M ${tx0.toFixed(2)} ${ty0.toFixed(2)} Q ${tx1.toFixed(2)} ${ty1.toFixed(2)} ${tx2.toFixed(2)} ${ty2.toFixed(2)}`,
            { stroke: tailColor, strokeWidth: 1.3 }
          );
        }

        d.circle(hx, hy, headR, {
          fill: headColor,
          stroke: d.theme.fg,
          strokeWidth: 1.1,
        });
      }
    }
  });
}

export interface DnaOptions {
  amplitude?: number;
  orientation?: 'horizontal' | 'vertical';
  basePairs?: boolean;
  colorA?: string;
  colorB?: string;
}

export function drawDna(
  d: AkshaDiagram,
  x: number,
  y: number,
  length = 260,
  turns = 3,
  opts: DnaOptions = {}
): void {
  const amp = opts.amplitude ?? 22;
  const orientation = opts.orientation ?? 'horizontal';
  const colorA = opts.colorA ?? d.theme.accent;
  const colorB = opts.colorB ?? d.theme.accentSecondary;
  const samples = Math.max(48, Math.round(turns * 28));

  const strand1: string[] = [];
  const strand2: string[] = [];
  const rungs: Array<{ p1: Point2D; p2: Point2D; phase: number }> = [];

  const rungStep = Math.max(3, Math.floor(samples / (turns * 7)));

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const angle = t * turns * Math.PI * 2;
    const offset = Math.sin(angle) * amp;

    const p1: Point2D =
      orientation === 'horizontal'
        ? { x: x + t * length, y: y + offset }
        : { x: x + offset, y: y + t * length };
    const p2: Point2D =
      orientation === 'horizontal'
        ? { x: x + t * length, y: y - offset }
        : { x: x - offset, y: y + t * length };

    strand1.push(`${i === 0 ? 'M' : 'L'} ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`);
    strand2.push(`${i === 0 ? 'M' : 'L'} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`);

    if (opts.basePairs !== false && i > 0 && i < samples && i % rungStep === 0 && Math.abs(offset) > 4) {
      rungs.push({ p1, p2, phase: Math.cos(angle) });
    }
  }

  d.group({ className: 'ad-bio-dna' }, () => {
    for (const rung of rungs) {
      const mx = (rung.p1.x + rung.p2.x) / 2;
      const my = (rung.p1.y + rung.p2.y) / 2;
      d.line(rung.p1.x, rung.p1.y, mx, my, { stroke: d.theme.success, strokeWidth: 1.6 });
      d.line(mx, my, rung.p2.x, rung.p2.y, { stroke: d.theme.warning, strokeWidth: 1.6 });
    }

    d.path(strand1.join(' '), { stroke: colorA, strokeWidth: 3.2 });
    d.path(strand2.join(' '), { stroke: colorB, strokeWidth: 3.2 });
  });
}

export type PathwayShape = 'enzyme' | 'receptor' | 'metabolite';

export interface PathwayNodeRecord {
  id: string;
  label: string;
  shape: PathwayShape;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
}

export interface PathwayNodeOptions {
  shape?: PathwayShape;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  color?: string;
  fill?: string;
}

function getBioNodeMap(d: AkshaDiagram): Map<string, PathwayNodeRecord> {
  if (!d.state.bioNodes) {
    d.state.bioNodes = new Map<string, PathwayNodeRecord>();
  }
  return d.state.bioNodes as Map<string, PathwayNodeRecord>;
}

export function drawPathwayNode(
  d: AkshaDiagram,
  id: string,
  label: string,
  opts: PathwayNodeOptions = {}
): void {
  const map = getBioNodeMap(d);
  const shape = opts.shape ?? 'enzyme';
  const w = opts.width ?? (shape === 'metabolite' ? 96 : 112);
  const h = opts.height ?? (shape === 'receptor' ? 54 : 44);

  const idx = map.size;
  const cols = Math.max(2, Math.floor((d.width - 80) / 145));
  const autoX = 95 + (idx % cols) * 150;
  const autoY = 80 + Math.floor(idx / cols) * 100;

  const cx = opts.x ?? autoX;
  const cy = opts.y ?? autoY;
  const color = opts.color ?? (shape === 'enzyme' ? d.theme.accent : shape === 'receptor' ? d.theme.accentSecondary : d.theme.success);
  const fill = opts.fill ?? d.theme.surface;

  const rec: PathwayNodeRecord = { id, label, shape, x: cx, y: cy, width: w, height: h, color };
  map.set(id, rec);

  d.group({ className: `ad-bio-node ad-bio-${shape}` }, () => {
    if (shape === 'metabolite') {
      d.ellipse(cx, cy, w / 2, h / 2, {
        fill,
        stroke: color,
        strokeWidth: 2,
      });
    } else if (shape === 'receptor') {
      // Cupped transmembrane receptor silhouette
      const x0 = cx - w / 2;
      const y0 = cy - h / 2;
      const notch = 12;
      const pathD = [
        `M ${x0} ${y0}`,
        `L ${cx - notch} ${y0}`,
        `Q ${cx} ${y0 + 16} ${cx + notch} ${y0}`,
        `L ${x0 + w} ${y0}`,
        `L ${x0 + w} ${y0 + h}`,
        `L ${x0} ${y0 + h}`,
        'Z',
      ].join(' ');
      d.path(pathD, { fill, stroke: color, strokeWidth: 2.2 });
    } else {
      // Enzyme stadium pill
      d.rect(cx - w / 2, cy - h / 2, w, h, {
        rx: h / 2,
        ry: h / 2,
        fill,
        stroke: color,
        strokeWidth: 2.2,
      });
    }

    d.smartText(cx, cy + (shape === 'receptor' ? 5 : 0), label, {
      fontSize: 12.5,
      fill: d.theme.fg,
      weight: 600,
    });
  });
}

export interface PathwayEdgeOptions {
  type?: 'activate' | 'inhibit';
  label?: string;
  color?: string;
  bend?: number;
}

function clipToBox(center: Point2D, w: number, h: number, towards: Point2D): Point2D {
  const dx = towards.x - center.x;
  const dy = towards.y - center.y;
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return center;
  const scaleX = Math.abs(dx) > 1e-6 ? (w / 2 + 4) / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 1e-6 ? (h / 2 + 4) / Math.abs(dy) : Infinity;
  const t = Math.min(scaleX, scaleY, 1);
  return { x: center.x + dx * t, y: center.y + dy * t };
}

export function drawPathwayEdge(
  d: AkshaDiagram,
  from: string | PointInput,
  to: string | PointInput,
  opts: PathwayEdgeOptions = {}
): void {
  const map = getBioNodeMap(d);
  const edgeType = opts.type ?? 'activate';
  const color = opts.color ?? (edgeType === 'inhibit' ? d.theme.danger : d.theme.success);

  let p1: Point2D;
  let p2: Point2D;

  const n1 = typeof from === 'string' ? map.get(from) : undefined;
  const n2 = typeof to === 'string' ? map.get(to) : undefined;

  const c1 = n1 ? { x: n1.x, y: n1.y } : normalizePoint(from as PointInput);
  const c2 = n2 ? { x: n2.x, y: n2.y } : normalizePoint(to as PointInput);

  p1 = n1 ? clipToBox(c1, n1.width, n1.height, c2) : c1;
  p2 = n2 ? clipToBox(c2, n2.width, n2.height, c1) : c2;

  const markerId = d.ensureArrowMarker(
    color,
    edgeType === 'inhibit' ? 7 : 8,
    edgeType === 'inhibit' ? 'tbar' : 'arrow'
  );

  const bend = opts.bend ?? 0;
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;

  if (Math.abs(bend) > 0.01) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const cx = mx + (-dy / len) * len * bend;
    const cy = my + (dx / len) * len * bend;
    d.el('path', {
      d: `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
      fill: 'none',
      stroke: color,
      'stroke-width': 2.2,
      'marker-end': `url(#${markerId})`,
      className: `ad-bio-edge ad-bio-${edgeType}`,
    });
    if (opts.label) {
      d.smartText((mx + cx) / 2, (my + cy) / 2 - 10, opts.label, { fontSize: 11.5, fill: color });
    }
  } else {
    d.el('line', {
      x1: p1.x,
      y1: p1.y,
      x2: p2.x,
      y2: p2.y,
      stroke: color,
      'stroke-width': 2.2,
      'marker-end': `url(#${markerId})`,
      className: `ad-bio-edge ad-bio-${edgeType}`,
    });
    if (opts.label) {
      d.smartText(mx, my - 12, opts.label, { fontSize: 11.5, fill: color });
    }
  }
}

export * from './bioAnatomy.js';
