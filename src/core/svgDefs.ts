import type { AkshaDiagram } from './canvas.js';
import { createSvgElement } from './dom.js';

export interface GradientStop {
  offset: string;
  color: string;
  opacity?: number;
}

function getCache(d: AkshaDiagram): Map<string, string> {
  if (!d.state._defsCache) {
    d.state._defsCache = new Map<string, string>();
  }
  return d.state._defsCache as Map<string, string>;
}

/**
 * Registers a deterministic, deduplicated SVG `<linearGradient>` in `<defs>`
 * and returns its `url(#id)` paint server string.
 */
export function addLinearGradient(
  d: AkshaDiagram,
  key: string,
  stops: GradientStop[],
  coords: { x1?: string; y1?: string; x2?: string; y2?: string } = {}
): string {
  const cacheKey = `lg:${key}`;
  const cache = getCache(d);
  const existing = cache.get(cacheKey);
  if (existing) return existing;

  const doc = d.getDocument();
  const id = d.nextId(`lg-${key.replace(/[^a-zA-Z0-9_-]/g, '')}`);
  const grad = createSvgElement(doc, 'linearGradient', {
    id,
    x1: coords.x1 ?? '0%',
    y1: coords.y1 ?? '0%',
    x2: coords.x2 ?? '0%',
    y2: coords.y2 ?? '100%',
  });

  for (const s of stops) {
    grad.appendChild(
      createSvgElement(doc, 'stop', {
        offset: s.offset,
        'stop-color': s.color,
        'stop-opacity': s.opacity ?? 1,
      })
    );
  }

  d.addDef(grad);
  const url = `url(#${id})`;
  cache.set(cacheKey, url);
  return url;
}

/**
 * Registers a deterministic, deduplicated SVG `<radialGradient>` in `<defs>`
 * and returns its `url(#id)` paint server string.
 */
export function addRadialGradient(
  d: AkshaDiagram,
  key: string,
  stops: GradientStop[],
  coords: { cx?: string; cy?: string; r?: string; fx?: string; fy?: string } = {}
): string {
  const cacheKey = `rg:${key}`;
  const cache = getCache(d);
  const existing = cache.get(cacheKey);
  if (existing) return existing;

  const doc = d.getDocument();
  const id = d.nextId(`rg-${key.replace(/[^a-zA-Z0-9_-]/g, '')}`);
  const grad = createSvgElement(doc, 'radialGradient', {
    id,
    cx: coords.cx ?? '40%',
    cy: coords.cy ?? '35%',
    r: coords.r ?? '60%',
    fx: coords.fx,
    fy: coords.fy,
  });

  for (const s of stops) {
    grad.appendChild(
      createSvgElement(doc, 'stop', {
        offset: s.offset,
        'stop-color': s.color,
        'stop-opacity': s.opacity ?? 1,
      })
    );
  }

  d.addDef(grad);
  const url = `url(#${id})`;
  cache.set(cacheKey, url);
  return url;
}

/**
 * Registers a deterministic SVG `<pattern>` for fine anatomical muscle striations,
 * trabecular bone stippling, or scientific hatch fills.
 */
export function addLinePattern(
  d: AkshaDiagram,
  key: string,
  color: string,
  opts: { spacing?: number; angle?: number; strokeWidth?: number; opacity?: number } = {}
): string {
  const cacheKey = `pat:${key}`;
  const cache = getCache(d);
  const existing = cache.get(cacheKey);
  if (existing) return existing;

  const doc = d.getDocument();
  const id = d.nextId(`pat-${key.replace(/[^a-zA-Z0-9_-]/g, '')}`);
  const spacing = opts.spacing ?? 5;
  const pat = createSvgElement(doc, 'pattern', {
    id,
    width: spacing,
    height: spacing,
    patternUnits: 'userSpaceOnUse',
    patternTransform: opts.angle ? `rotate(${opts.angle})` : undefined,
  });
  pat.appendChild(
    createSvgElement(doc, 'line', {
      x1: 0,
      y1: 0,
      x2: 0,
      y2: spacing,
      stroke: color,
      'stroke-width': opts.strokeWidth ?? 0.85,
      opacity: opts.opacity ?? 0.35,
    })
  );
  d.addDef(pat);
  const url = `url(#${id})`;
  cache.set(cacheKey, url);
  return url;
}

/**
 * Draws a medical/scientific textbook elbowed leader callout with a high-contrast target dot,
 * crisp orthogonal bend, and optional secondary descriptor line.
 */
export function drawTextbookCallout(
  d: AkshaDiagram,
  px: number,
  py: number,
  elbowX: number,
  lx: number,
  ly: number,
  label: string,
  opts: {
    show?: boolean;
    color?: string;
    sublabel?: string;
    fontSize?: number;
  } = {}
): void {
  if (opts.show === false) return;
  const col = opts.color ?? d.theme.muted;
  const anchor = lx < px ? 'end' : lx > px ? 'start' : 'middle';
  const haloCol = d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg;

  // Clean 2-segment elbow leader: target -> (elbowX, ly) -> (lx, ly)
  d.path(`M ${px.toFixed(1)} ${py.toFixed(1)} L ${elbowX.toFixed(1)} ${ly.toFixed(1)} L ${lx.toFixed(1)} ${ly.toFixed(1)}`, {
    stroke: col,
    strokeWidth: 1.05,
    fill: 'none',
    opacity: 0.9,
  });

  // High-contrast target anchor ring + core dot (Gray's / Netter atlas style)
  d.circle(px, py, 3.1, { fill: haloCol, stroke: col, strokeWidth: 1.3 });
  d.circle(px, py, 1.4, { fill: col, stroke: 'none' });

  const tx = lx + (anchor === 'start' ? 5 : anchor === 'end' ? -5 : 0);
  const fs = opts.fontSize ?? 10.2;
  d.smartText(tx, opts.sublabel ? ly - 4 : ly, label, {
    fontSize: fs,
    anchor,
    fill: d.theme.fg,
    weight: 600,
  });
  if (opts.sublabel) {
    d.text(tx, ly + 8, opts.sublabel, {
      fontSize: fs - 1.7,
      anchor,
      fill: d.theme.muted,
      italic: true,
    });
  }
}

/**
 * Draws a clean, consistent publication-style title & optional subtitle block at top.
 */
export function drawFigureHeader(d: AkshaDiagram, title?: string, subtitle?: string): void {
  if (!title) return;
  d.smartText(d.width / 2, subtitle ? 16 : 18, title, {
    fontSize: 13.5,
    weight: 700,
    fill: d.theme.fg,
  });
  if (subtitle) {
    d.smartText(d.width / 2, 31, subtitle, {
      fontSize: 10.5,
      fill: d.theme.muted,
    });
  }
}
