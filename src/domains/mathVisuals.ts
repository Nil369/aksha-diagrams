import type { AkshaDiagram } from '../core/canvas.js';

export interface VennOptions {
  sets?: number;
  labels?: string[];
  items?: string[];
  intersection?: string;
  universal?: string;
  colors?: string[];
  title?: string;
}

/**
 * Draws a 2-set or 3-set Venn diagram inside a labeled Universal Set rectangle.
 */
export function drawVenn(d: AkshaDiagram, opts: VennOptions = {}): void {
  const count = opts.sets === 3 ? 3 : 2;
  const cx = d.width / 2;
  const cy = d.height / 2 + 8;
  const padX = 36;
  const padY = 36;
  const colors = opts.colors ?? ['#2563eb', '#16a34a', '#ea580c'];
  const labels = opts.labels ?? (count === 3 ? ['A', 'B', 'C'] : ['A', 'B']);

  d.group({ className: 'ad-math-venn' }, () => {
    d.rect(padX, padY, d.width - padX * 2, d.height - padY - 22, {
      fill: d.theme.surface,
      stroke: d.theme.fg,
      strokeWidth: 1.8,
      rx: 8,
    });
    d.smartText(d.width - padX - 18, padY + 18, opts.universal ?? '$U$', {
      fontSize: 13,
      weight: 700,
    });

    if (count === 2) {
      const r = Math.min(d.width * 0.21, d.height * 0.28);
      const sep = r * 0.62;
      const c1x = cx - sep;
      const c2x = cx + sep;
      d.circle(c1x, cy, r, { fill: colors[0], opacity: 0.22, stroke: colors[0], strokeWidth: 2 });
      d.circle(c2x, cy, r, { fill: colors[1], opacity: 0.22, stroke: colors[1], strokeWidth: 2 });

      d.smartText(c1x - r * 0.55, cy - r - 12, labels[0] ?? 'A', { fontSize: 13.5, weight: 700, fill: colors[0] });
      d.smartText(c2x + r * 0.55, cy - r - 12, labels[1] ?? 'B', { fontSize: 13.5, weight: 700, fill: colors[1] });

      if (opts.items?.[0]) d.smartText(c1x - r * 0.42, cy, opts.items[0], { fontSize: 11.5 });
      if (opts.items?.[1]) d.smartText(c2x + r * 0.42, cy, opts.items[1], { fontSize: 11.5 });
      if (opts.intersection) {
        d.smartText(cx, cy, opts.intersection, { fontSize: 11.5, weight: 600 });
      }
    } else {
      const r = Math.min(d.width * 0.17, d.height * 0.24);
      const centers = [
        { x: cx - r * 0.52, y: cy - r * 0.28, lx: cx - r * 1.15, ly: cy - r * 1.05 },
        { x: cx + r * 0.52, y: cy - r * 0.28, lx: cx + r * 1.15, ly: cy - r * 1.05 },
        { x: cx, y: cy + r * 0.46, lx: cx, ly: cy + r * 1.62 },
      ];
      centers.forEach((c, i) => {
        const col = colors[i % colors.length];
        d.circle(c.x, c.y, r, { fill: col, opacity: 0.2, stroke: col, strokeWidth: 2 });
        d.smartText(c.lx, c.ly, labels[i] ?? String.fromCharCode(65 + i), {
          fontSize: 13,
          weight: 700,
          fill: col,
        });
        if (opts.items?.[i]) {
          d.smartText(c.x + (i === 0 ? -r * 0.35 : i === 1 ? r * 0.35 : 0), c.y + (i === 2 ? r * 0.35 : -r * 0.2), opts.items[i], {
            fontSize: 11,
          });
        }
      });
      if (opts.intersection) {
        d.smartText(cx, cy + 2, opts.intersection, { fontSize: 11, weight: 700 });
      }
    }

    if (opts.title) {
      d.smartText(d.width / 2, 18, opts.title, { fontSize: 13.5, weight: 700 });
    }
  });
}

export interface NumberLineOptions {
  min?: number;
  max?: number;
  step?: number;
  closedPoints?: number[];
  openPoints?: number[];
  highlight?: number[];
  title?: string;
}

/**
 * Draws a real number line with calibrated ticks, open/closed inequality circles, and shaded intervals.
 */
export function drawNumberLine(d: AkshaDiagram, opts: NumberLineOptions = {}): void {
  const min = opts.min ?? -5;
  const max = opts.max ?? 5;
  const step = Math.max(0.25, opts.step ?? 1);
  const left = 46;
  const right = d.width - 46;
  const y = d.height / 2 + 10;
  const mapX = (v: number) => left + ((v - min) / Math.max(0.001, max - min)) * (right - left);
  const marker = d.ensureArrowMarker(d.theme.fg, 6, 'arrow');

  d.group({ className: 'ad-math-numberline' }, () => {
    d.el('line', {
      x1: left - 16,
      y1: y,
      x2: right + 16,
      y2: y,
      stroke: d.theme.fg,
      'stroke-width': 2,
      'marker-end': `url(#${marker})`,
    });

    if (opts.highlight && opts.highlight.length >= 2) {
      const xA = mapX(opts.highlight[0]);
      const xB = mapX(opts.highlight[1]);
      d.line(xA, y, xB, y, { stroke: '#2563eb', strokeWidth: 5 });
    }

    const totalSteps = Math.min(40, Math.round((max - min) / step));
    for (let i = 0; i <= totalSteps; i++) {
      const val = min + i * step;
      const tx = mapX(val);
      d.line(tx, y - 6, tx, y + 6, { stroke: d.theme.fg, strokeWidth: 1.5 });
      const label = Number.isInteger(val) ? String(val) : val.toFixed(1);
      d.text(tx, y + 20, label, { fontSize: 11, fill: d.theme.muted });
    }

    for (const pt of opts.closedPoints ?? []) {
      d.circle(mapX(pt), y, 5.5, { fill: '#2563eb', stroke: d.theme.bg, strokeWidth: 1.5 });
    }
    for (const pt of opts.openPoints ?? []) {
      d.circle(mapX(pt), y, 5.5, { fill: d.theme.bg, stroke: '#2563eb', strokeWidth: 2.2 });
    }

    if (opts.title) {
      d.smartText(d.width / 2, 22, opts.title, { fontSize: 13.5, weight: 700 });
    }
  });
}

export interface ConicOptions {
  type?: 'ellipse' | 'parabola' | 'hyperbola';
  a?: number;
  b?: number;
  showFoci?: boolean;
  showDirectrix?: boolean;
  showAsymptotes?: boolean;
  title?: string;
}

/**
 * Draws a conic section (`ellipse`, `parabola`, or `hyperbola`) with axes, vertices, foci, and asymptotes/directrix.
 */
export function drawConic(d: AkshaDiagram, opts: ConicOptions = {}): void {
  const type = opts.type ?? 'ellipse';
  const cx = d.width / 2;
  const cy = d.height / 2 + 8;
  const a = opts.a ?? (type === 'parabola' ? 38 : 110);
  const b = opts.b ?? 66;
  const marker = d.ensureArrowMarker(d.theme.muted, 5, 'arrow');

  d.group({ className: `ad-math-conic ad-conic-${type}` }, () => {
    d.el('line', { x1: 30, y1: cy, x2: d.width - 30, y2: cy, stroke: d.theme.muted, 'stroke-width': 1.3, 'marker-end': `url(#${marker})` });
    d.el('line', { x1: cx, y1: d.height - 22, x2: cx, y2: 28, stroke: d.theme.muted, 'stroke-width': 1.3, 'marker-end': `url(#${marker})` });

    if (type === 'ellipse') {
      d.ellipse(cx, cy, a, b, { fill: '#2563eb', opacity: 0.1, stroke: '#2563eb', strokeWidth: 2.4 });
      if (opts.showFoci !== false) {
        const c = Math.sqrt(Math.max(0, a * a - b * b));
        d.circle(cx - c, cy, 4, { fill: '#dc2626', stroke: 'none' });
        d.circle(cx + c, cy, 4, { fill: '#dc2626', stroke: 'none' });
        d.smartText(cx - c, cy + 16, '$F_1$', { fontSize: 11.5, fill: '#dc2626' });
        d.smartText(cx + c, cy + 16, '$F_2$', { fontSize: 11.5, fill: '#dc2626' });
      }
      d.smartText(cx + a + 10, cy - 12, '$(a,0)$', { fontSize: 11, anchor: 'start' });
      d.smartText(cx + 12, cy - b - 10, '$(0,b)$', { fontSize: 11, anchor: 'start' });
    } else if (type === 'parabola') {
      const scaleP = a;
      const pts: string[] = [];
      const maxT = 1.9;
      for (let i = -30; i <= 30; i++) {
        const t = (i / 30) * maxT;
        const px = cx + scaleP * t * t;
        const py = cy - 2 * scaleP * t;
        pts.push(`${i === -30 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
      }
      d.path(pts.join(' '), { fill: 'none', stroke: '#2563eb', strokeWidth: 2.5 });
      if (opts.showFoci !== false) {
        d.circle(cx + scaleP, cy, 4, { fill: '#dc2626', stroke: 'none' });
        d.smartText(cx + scaleP, cy + 16, '$F(p,0)$', { fontSize: 11, fill: '#dc2626' });
      }
      if (opts.showDirectrix !== false) {
        d.line(cx - scaleP, 36, cx - scaleP, d.height - 28, { stroke: '#16a34a', strokeWidth: 1.5, dash: '5 4' });
        d.smartText(cx - scaleP - 8, 52, '$x=-p$', { fontSize: 11, anchor: 'end', fill: '#16a34a' });
      }
    } else {
      const ha = Math.min(70, a * 0.55);
      const hb = Math.min(54, b * 0.78);
      if (opts.showAsymptotes !== false) {
        const span = 125;
        const dy = (hb / ha) * span;
        d.line(cx - span, cy - dy, cx + span, cy + dy, { stroke: d.theme.muted, strokeWidth: 1.3, dash: '5 4' });
        d.line(cx - span, cy + dy, cx + span, cy - dy, { stroke: d.theme.muted, strokeWidth: 1.3, dash: '5 4' });
      }
      for (const sign of [-1, 1]) {
        const branch: string[] = [];
        for (let i = -24; i <= 24; i++) {
          const u = (i / 24) * 1.25;
          const px = cx + sign * ha * Math.cosh(u);
          const py = cy - hb * Math.sinh(u);
          branch.push(`${i === -24 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
        }
        d.path(branch.join(' '), { fill: 'none', stroke: '#2563eb', strokeWidth: 2.4 });
      }
      if (opts.showFoci !== false) {
        const c = Math.hypot(ha, hb);
        d.circle(cx - c, cy, 4, { fill: '#dc2626', stroke: 'none' });
        d.circle(cx + c, cy, 4, { fill: '#dc2626', stroke: 'none' });
        d.smartText(cx - c, cy + 16, '$F_1$', { fontSize: 11, fill: '#dc2626' });
        d.smartText(cx + c, cy + 16, '$F_2$', { fontSize: 11, fill: '#dc2626' });
      }
    }

    if (opts.title) {
      d.smartText(d.width / 2, 18, opts.title, { fontSize: 13.5, weight: 700 });
    }
  });
}
