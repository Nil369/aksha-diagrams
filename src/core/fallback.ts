import type { AkshaDiagram } from './canvas.js';
import { addLinearGradient, drawFigureHeader, drawTextbookCallout } from './svgDefs.js';
import { scopeSvgIds } from './svgFragment.js';
import { registerArchEdge, registerArchNode, getArchState, type ArchNodeType } from '../domains/arch.js';
import type { PointInput } from '../types.js';
import { normalizePoint } from './canvas.js';

/**
 * Callout annotation attached to a custom SVG, embedded path, or schematic diagram.
 */
export interface CustomCalloutLabel {
  /** Target point `[x, y]` in diagram canvas coordinates (or `[0..1, 0..1]` if `normalized: true`). */
  target: PointInput;
  /** Label text (supports `$...$` LaTeX rendered via MathJax). */
  text: string;
  /** Optional secondary descriptive subtitle under the callout label. */
  sublabel?: string;
  /** Optional explicit label anchor X coordinate in canvas pixels. */
  lx?: number;
  /** Optional explicit label anchor Y coordinate in canvas pixels. */
  ly?: number;
  /** Preferred side when `lx` is omitted (`'left'` | `'right'`). */
  side?: 'left' | 'right';
  /** Optional callout stroke/anchor color. */
  color?: string;
  /** Interpret `target` as normalized `[0..1]` fractions of the embedded bounding box. */
  normalized?: boolean;
}

/**
 * Options for `.customSvg()` — wraps an external `<svg>` or SVG fragment in `aksha-diagrams` themes,
 * coordinate grids, and callout annotations.
 */
export interface CustomSvgOptions {
  /** Target top-left X coordinate (defaults to `d.padding`). */
  x?: number;
  /** Target top-left Y coordinate (defaults to header-adjusted top). */
  y?: number;
  /** Target bounding box width (defaults to canvas width minus padding). */
  width?: number;
  /** Target bounding box height (defaults to canvas height minus padding/header). */
  height?: number;
  /** Explicit uniform scale override (overrides auto-fit scaling). */
  scale?: number;
  /** Remap hardcoded black/white fills and strokes to active theme tokens (default `true`). */
  remapTheme?: boolean;
  /** Render a subtle calibrated coordinate grid behind the custom graphic (default `false`). */
  grid?: boolean;
  /** Render a subtle themed surface card behind the graphic (default `false`). */
  frame?: boolean;
  /** Optional figure title rendered at top. */
  title?: string;
  /** Optional subtitle rendered beneath title. */
  subtitle?: string;
  /** Optional textbook-style callout annotations. */
  labels?: CustomCalloutLabel[];
}

/**
 * Single path layer descriptor for `.embedPath()`.
 */
export interface EmbedPathLayer {
  /** SVG path `d` string. */
  d: string;
  /** Optional fill override (`'none'` by default unless specified). */
  fill?: string;
  /** Optional stroke override (defaults to `d.theme.fg`). */
  stroke?: string;
  /** Optional stroke width. */
  strokeWidth?: number;
  /** Optional opacity (`0..1`). */
  opacity?: number;
  /** Optional region identifier (`data-region`) for highlighting/grouping. */
  regionId?: string;
  /** Optional inline label at path centroid or callout. */
  label?: string;
}

/**
 * Options for `.embedPath()` — renders raw `<path>` data inside a theme-aware container
 * with optional auto-fitting, coordinate grid, and callouts.
 */
export interface EmbedPathOptions extends CustomSvgOptions {
  /** Source coordinate space `[minX, minY, width, height]` if known (auto-estimated from path coordinates if omitted). */
  viewBox?: [number, number, number, number];
  /** Default fill for raw path strings (defaults to `d.theme.surface`). */
  fill?: string;
  /** Default stroke for raw path strings (defaults to `d.theme.fg`). */
  stroke?: string;
  /** Default stroke width (defaults to `2`). */
  strokeWidth?: number;
  /** Region IDs to highlight with accent border/glow. */
  highlight?: string[];
}

/**
 * Node definition for `.schematicFallback()`.
 */
export interface SchematicFallbackNode {
  id: string;
  label: string;
  type?: ArchNodeType;
  sublabel?: string;
  color?: string;
}

/**
 * Edge definition for `.schematicFallback()`.
 */
export interface SchematicFallbackEdge {
  from: string;
  to: string;
  label?: string;
  style?: 'solid' | 'dashed';
  color?: string;
}

/**
 * Options for `.schematicFallback()` — builds an `elkjs`-routed schematic flow diagram
 * when a detailed illustration for a specific sub-structure is unavailable.
 */
export interface SchematicFallbackOptions {
  /** Topic or missing sub-structure name (used to generate sensible fallback nodes when `nodes` are omitted). */
  topic?: string;
  /** Diagram title. */
  title?: string;
  /** Diagram subtitle. */
  subtitle?: string;
  /** ELK layout direction (`'RIGHT' | 'DOWN' | 'LEFT' | 'UP'`). */
  direction?: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP';
  /** Custom nodes (if omitted, generated automatically from `topic`). */
  nodes?: SchematicFallbackNode[];
  /** Custom edges connecting `nodes`. */
  edges?: SchematicFallbackEdge[];
}

const DARK_BLACK_TOKENS = new Set([
  '#000',
  '#000000',
  '#0f172a',
  '#111',
  '#111111',
  '#222',
  '#222222',
  'black',
  'rgb(0,0,0)',
  'rgb(0, 0, 0)',
]);

const LIGHT_WHITE_TOKENS = new Set([
  '#fff',
  '#ffffff',
  '#f8fafc',
  'white',
  'rgb(255,255,255)',
  'rgb(255, 255, 255)',
]);

function remapColorToken(val: string | undefined, d: AkshaDiagram, role: 'stroke' | 'fill'): string | undefined {
  if (!val) return undefined;
  const norm = val.trim().toLowerCase();
  if (norm === 'none' || norm === 'transparent' || norm.startsWith('url(') || norm === 'currentcolor') {
    return val;
  }
  if (DARK_BLACK_TOKENS.has(norm)) {
    return role === 'stroke' ? d.theme.fg : d.theme.fg;
  }
  if (LIGHT_WHITE_TOKENS.has(norm)) {
    return d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg;
  }
  return val;
}

function drawOptionalGridAndFrame(
  d: AkshaDiagram,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  opts: { frame?: boolean; grid?: boolean }
): void {
  if (opts.frame) {
    d.rect(boxX, boxY, boxW, boxH, {
      rx: 10,
      fill: d.theme.surface,
      stroke: d.theme.border,
      strokeWidth: 1.2,
    });
  }
  if (opts.grid) {
    const step = 28;
    for (let gx = boxX + step; gx < boxX + boxW - 4; gx += step) {
      d.line(gx, boxY + 4, gx, boxY + boxH - 4, {
        stroke: d.theme.grid,
        strokeWidth: 0.85,
      });
    }
    for (let gy = boxY + step; gy < boxY + boxH - 4; gy += step) {
      d.line(boxX + 4, gy, boxX + boxW - 4, gy, {
        stroke: d.theme.grid,
        strokeWidth: 0.85,
      });
    }
  }
}

function drawCustomCallouts(
  d: AkshaDiagram,
  labels: CustomCalloutLabel[] | undefined,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
): void {
  if (!labels || labels.length === 0) return;
  labels.forEach((lbl) => {
    const pt = normalizePoint(lbl.target);
    const px = lbl.normalized ? boxX + pt.x * boxW : pt.x;
    const py = lbl.normalized ? boxY + pt.y * boxH : pt.y;
    const side = lbl.side ?? (px < d.width / 2 ? 'left' : 'right');
    const lx = lbl.lx ?? (side === 'left' ? Math.max(115, boxX - 8) : Math.min(d.width - 115, boxX + boxW + 8));
    const ly = lbl.ly ?? py;
    const elbowX = side === 'left' ? lx + 12 : lx - 12;
    drawTextbookCallout(d, px, py, elbowX, lx, ly, lbl.text, {
      show: true,
      color: lbl.color ?? d.theme.accent,
      sublabel: lbl.sublabel,
    });
  });
}

function estimatePathBounds(paths: string[]): [number, number, number, number] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const p of paths) {
    const nums = p.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi);
    if (!nums) continue;
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = Number(nums[i]);
      const y = Number(nums[i + 1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
    return [0, 0, 200, 200];
  }
  const w = Math.max(10, maxX - minX);
  const h = Math.max(10, maxY - minY);
  return [minX, minY, w, h];
}

function sanitizeSvgMarkup(raw: string): {
  inner: string;
  viewBox: [number, number, number, number];
} {
  let cleaned = raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');

  const vbMatch = cleaned.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  const wMatch = cleaned.match(/<svg[^>]*\bwidth\s*=\s*["']([0-9.]+)/i);
  const hMatch = cleaned.match(/<svg[^>]*\bheight\s*=\s*["']([0-9.]+)/i);

  let viewBox: [number, number, number, number] = [
    0,
    0,
    wMatch ? Math.max(10, Number(wMatch[1])) : 240,
    hMatch ? Math.max(10, Number(hMatch[1])) : 180,
  ];
  if (vbMatch) {
    const nums = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (nums.length >= 4 && nums.every(Number.isFinite)) {
      viewBox = [nums[0], nums[1], Math.max(1, nums[2]), Math.max(1, nums[3])];
    }
  }

  const innerMatch = cleaned.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  const inner = (innerMatch ? innerMatch[1] : cleaned).trim();

  if (!vbMatch && !wMatch && inner) {
    const dMatches = [...inner.matchAll(/\bd\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
    if (dMatches.length > 0) {
      viewBox = estimatePathBounds(dMatches);
    }
  }

  return { inner, viewBox };
}

/**
 * Safely wraps an external `<svg>` string or raw SVG fragment in `aksha-diagrams` themes,
 * optional coordinate grids, and callout annotations. Works identically in Node SSR and browsers.
 */
export function drawCustomSvg(
  d: AkshaDiagram,
  svgMarkup: string,
  opts: CustomSvgOptions = {}
): void {
  const hasHeader = Boolean(opts.title || opts.subtitle);
  const topOffset = opts.y ?? (hasHeader ? (opts.subtitle ? 48 : 38) : d.padding);
  const boxX = opts.x ?? d.padding;
  const boxW = opts.width ?? d.width - d.padding * 2;
  const boxH = opts.height ?? d.height - topOffset - d.padding;

  const { inner, viewBox } = sanitizeSvgMarkup(svgMarkup);
  const [vx, vy, vw, vh] = viewBox;
  const scale = opts.scale ?? Math.min((boxW * 0.9) / Math.max(1, vw), (boxH * 0.9) / Math.max(1, vh));
  const tx = boxX + (boxW - vw * scale) / 2;
  const ty = topOffset + (boxH - vh * scale) / 2;
  const remap = opts.remapTheme !== false;

  d.group({ className: 'ad-custom-svg' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);
    drawOptionalGridAndFrame(d, boxX, topOffset, boxW, boxH, opts);

    if (!inner) {
      drawSchematicFallback(d, {
        topic: opts.title ?? 'Empty Custom SVG',
        subtitle: 'Auto-generated schematic fallback',
      });
      return;
    }

    const scopedInner = scopeSvgIds(inner, (raw) => d.nextId(`ext-${raw}`));
    const container = d.pushGroup({
      className: 'ad-custom-svg-content',
      transform: `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(5)}) translate(${-vx}, ${-vy})`,
    });

    d.appendMarkup(scopedInner, container, (tag, attrs) => {
      if (tag === 'script' || tag === 'foreignObject' || tag === 'style') {
        return null;
      }
      const next: Record<string, string> = { ...attrs };
      if (remap) {
        const remappedStroke = remapColorToken(next.stroke, d, 'stroke');
        const remappedFill = remapColorToken(next.fill, d, 'fill');
        if (remappedStroke !== undefined) next.stroke = remappedStroke;
        if (remappedFill !== undefined) next.fill = remappedFill;
        if (!next.stroke && !next.fill && (tag === 'path' || tag === 'rect' || tag === 'circle' || tag === 'ellipse' || tag === 'polygon')) {
          next.fill = d.theme.accent;
          next.stroke = d.theme.fg;
        }
      }
      return next;
    });

    d.popGroup();
    drawCustomCallouts(d, opts.labels, boxX, topOffset, boxW, boxH);
  });
}

/**
 * Wraps raw `<path>` data (a single `d` string or array of themed path layers)
 * into a centered, theme-aware vector diagram with optional grid and callouts.
 */
export function drawEmbedPath(
  d: AkshaDiagram,
  pathData: string | EmbedPathLayer | Array<string | EmbedPathLayer>,
  opts: EmbedPathOptions = {}
): void {
  const layers: EmbedPathLayer[] = (Array.isArray(pathData) ? pathData : [pathData]).map((item) =>
    typeof item === 'string' ? { d: item } : item
  );

  const hasHeader = Boolean(opts.title || opts.subtitle);
  const topOffset = opts.y ?? (hasHeader ? (opts.subtitle ? 48 : 38) : d.padding);
  const boxX = opts.x ?? d.padding;
  const boxW = opts.width ?? d.width - d.padding * 2;
  const boxH = opts.height ?? d.height - topOffset - d.padding;

  const bounds = opts.viewBox ?? estimatePathBounds(layers.map((l) => l.d));
  const [vx, vy, vw, vh] = bounds;
  const scale = opts.scale ?? Math.min((boxW * 0.88) / Math.max(1, vw), (boxH * 0.88) / Math.max(1, vh));
  const tx = boxX + (boxW - vw * scale) / 2;
  const ty = topOffset + (boxH - vh * scale) / 2;
  const hiSet = new Set((opts.highlight ?? []).map((h) => h.trim().toLowerCase()));

  d.group({ className: 'ad-embed-path' }, () => {
    drawFigureHeader(d, opts.title, opts.subtitle);
    drawOptionalGridAndFrame(d, boxX, topOffset, boxW, boxH, opts);

    d.group(
      {
        className: 'ad-embed-path-content',
        transform: `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(5)}) translate(${-vx}, ${-vy})`,
      },
      () => {
        for (const layer of layers) {
          const isHighlighted = layer.regionId && hiSet.has(layer.regionId.toLowerCase());
          const dimmed = hiSet.size > 0 && !isHighlighted;
          const stroke = isHighlighted ? d.theme.accent : (layer.stroke ?? opts.stroke ?? d.theme.fg);
          const fill = isHighlighted ? d.theme.accent : (layer.fill ?? opts.fill ?? d.theme.surface);
          const baseOpacity = layer.opacity ?? (isHighlighted ? 0.42 : dimmed ? 0.35 : 0.9);
          const sw = ((layer.strokeWidth ?? opts.strokeWidth ?? 2) * (isHighlighted ? 1.5 : 1)) / Math.max(0.25, scale);

          d.el('path', {
            d: layer.d,
            fill,
            stroke,
            'stroke-width': sw.toFixed(2),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            opacity: baseOpacity,
            'data-region': layer.regionId,
            class: layer.regionId ? `ad-region-${layer.regionId}` : undefined,
          });
        }
      }
    );

    drawCustomCallouts(d, opts.labels, boxX, topOffset, boxW, boxH);
  });
}

/**
 * Graceful schematic fallback powered by `elkjs` (async) / deterministic layered layout (sync).
 * When a specific sub-structure or topic lacks a dedicated illustration, renders a clean
 * node-edge schematic flow diagram instead of failing silently.
 */
export function drawSchematicFallback(
  d: AkshaDiagram,
  opts: SchematicFallbackOptions = {}
): void {
  const topic = (opts.topic ?? 'Subsystem').trim();
  const title = opts.title ?? `${topic} — Schematic Flow`;
  const subtitle = opts.subtitle ?? 'Auto-routed schematic fallback (ELK layered layout)';

  // Subtle accent header & background tint so fallback looks intentional & publication-grade
  const badgeGrad = addLinearGradient(d, 'fallback-bg', [
    { offset: '0%', color: d.theme.surface, opacity: 0.9 },
    { offset: '100%', color: d.theme.bg === 'transparent' ? d.theme.surface : d.theme.bg, opacity: 0.4 },
  ]);

  d.group({ className: 'ad-schematic-fallback' }, () => {
    d.rect(14, 14, d.width - 28, d.height - 28, {
      rx: 10,
      fill: badgeGrad,
      stroke: d.theme.border,
      strokeWidth: 1,
      dash: '4 3',
    });
    drawFigureHeader(d, title, subtitle);
  });

  const nodes: SchematicFallbackNode[] =
    opts.nodes && opts.nodes.length > 0
      ? opts.nodes
      : [
          { id: 'input', label: 'Input / Stimulus', type: 'client', sublabel: 'Precursor' },
          { id: 'core', label: topic, type: 'service', sublabel: 'Core Structure', color: d.theme.accent },
          { id: 'reg', label: 'Regulation', type: 'gateway', sublabel: 'Control / Feedback' },
          { id: 'output', label: 'Functional Output', type: 'storage', sublabel: 'Response' },
        ];

  const edges: SchematicFallbackEdge[] =
    opts.edges && opts.edges.length > 0
      ? opts.edges
      : [
          { from: 'input', to: 'core', label: 'feeds' },
          { from: 'core', to: 'output', label: 'produces' },
          { from: 'reg', to: 'core', label: 'modulates', style: 'dashed' },
        ];

  if (opts.direction) {
    getArchState(d).direction = opts.direction;
  }
  getArchState(d).topReserve = 44;

  for (const n of nodes) {
    registerArchNode(d, n.id, n.label, {
      type: n.type ?? 'service',
      sublabel: n.sublabel,
      color: n.color,
    });
  }
  for (const e of edges) {
    registerArchEdge(d, e.from, e.to, {
      label: e.label,
      style: e.style ?? 'solid',
      color: e.color,
    });
  }
}
