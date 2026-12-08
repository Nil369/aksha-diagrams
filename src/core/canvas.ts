import type {
  DiagramDomain,
  FenceMeta,
  Point2D,
  PointInput,
  RenderOptions,
  RenderResult,
  ThemeTokens,
} from '../types.js';
import {
  createSvgElement,
  ensureSvgDocument,
  getSvgDocumentSync,
  serializeSvgElement,
  SVG_NS,
} from './dom.js';
import { createIdFactory, fnv1aHash } from './hash.js';
import { wrapFigure } from './layout.js';
import { renderLatexToSvg } from './mathjax.js';
import { appendSvgFragment } from './svgFragment.js';
import { resolveTheme } from './themes.js';

export interface ShapeOptions {
  stroke?: string;
  fill?: string;
  strokeWidth?: number;
  dash?: string;
  opacity?: number;
  rx?: number;
  ry?: number;
  label?: string;
  className?: string;
  fontSize?: number;
}

export interface TextOptions {
  fontSize?: number;
  anchor?: 'start' | 'middle' | 'end';
  baseline?: 'auto' | 'middle' | 'central' | 'hanging';
  fill?: string;
  weight?: string | number;
  italic?: boolean;
  mono?: boolean;
  rotate?: number;
  opacity?: number;
  className?: string;
}

export interface MathOptions {
  size?: number;
  scale?: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  display?: boolean;
  opacity?: number;
}

export interface ArrowOptions extends ShapeOptions {
  headSize?: number;
  double?: boolean;
  labelOffset?: number;
  labelSide?: 'auto' | 'left' | 'right';
}

export interface GroupOptions {
  id?: string;
  x?: number;
  y?: number;
  rotate?: number;
  scale?: number;
  opacity?: number;
  transform?: string;
  className?: string;
}

export interface SvgDocHandle {
  createElementNS(ns: string, tag: string): Element;
  createTextNode(data: string): Text;
}

export function normalizePoint(pt: PointInput): Point2D {
  if (Array.isArray(pt)) {
    return { x: Number(pt[0]) || 0, y: Number(pt[1]) || 0 };
  }
  return { x: Number(pt.x) || 0, y: Number(pt.y) || 0 };
}

/**
 * Fluent SVG Diagram builder & runtime context used by both the DSL compiler
 * and programmatic TypeScript users (`new AkshaDiagram()`).
 */
export class AkshaDiagram {
  public readonly width: number;
  public readonly height: number;
  public readonly padding: number;
  public readonly theme: ThemeTokens;
  public domain: DiagramDomain;
  public title?: string;

  public readonly idPrefix: string;
  public readonly nextId: (localId: string) => string;

  private doc: SvgDocHandle;
  private svgEl: Element;
  private defsEl: Element;
  private rootLayer: Element;
  private currentLayer: Element;
  private markerCache = new Map<string, string>();
  private meta: FenceMeta;
  private backgroundRect: Element | null = null;
  private titleEl: Element | null = null;

  // Optional domain state slots (used by math axes, bio pathways, arch graphs)
  public state: Record<string, unknown> = {};

  constructor(options: RenderOptions = {}, docOverride?: SvgDocHandle) {
    this.width = options.width ?? 600;
    this.height = options.height ?? 380;
    this.padding = options.padding ?? 24;
    this.theme = resolveTheme(options.theme ?? options.meta?.theme);
    this.domain = options.domain ?? options.meta?.domain ?? 'core';
    this.title = options.title ?? options.meta?.title;
    this.meta = {
      align: options.meta?.align ?? 'center',
      width: options.meta?.width,
      caption: options.meta?.caption,
      theme: options.meta?.theme ?? this.theme.name,
      domain: options.meta?.domain ?? this.domain,
      className: options.meta?.className,
      title: this.title,
      raw: options.meta?.raw ?? '',
    };

    const seed =
      options.idSeed ??
      `${this.domain}:${this.theme.name}:${this.width}x${this.height}:${this.title ?? ''}`;
    this.idPrefix = `ad-${fnv1aHash(seed)}`;
    this.nextId = createIdFactory(seed);

    this.doc = docOverride ?? getSvgDocumentSync();
    this.svgEl = createSvgElement(this.doc, 'svg', {
      xmlns: SVG_NS,
      viewBox: `0 0 ${this.width} ${this.height}`,
      width: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': this.title ?? this.meta.caption ?? `${this.domain} diagram`,
      class: `ad-svg ad-domain-${this.domain} ad-theme-${this.theme.name}`,
      style: `max-width: 100%; height: auto; display: block; color: ${this.theme.fg}; font-family: ${this.theme.fontFamily};`,
    });

    if (this.title) {
      this.titleEl = createSvgElement(this.doc, 'title', {}, this.title);
      this.svgEl.appendChild(this.titleEl);
    }

    this.defsEl = createSvgElement(this.doc, 'defs');
    this.svgEl.appendChild(this.defsEl);

    if (this.theme.bg && this.theme.bg !== 'transparent') {
      this.backgroundRect = createSvgElement(this.doc, 'rect', {
        x: 0,
        y: 0,
        width: this.width,
        height: this.height,
        rx: 8,
        fill: this.theme.bg,
      });
      this.svgEl.appendChild(this.backgroundRect);
    }

    // Subtle blueprint grid if blueprint theme
    if (this.theme.name === 'blueprint') {
      const patternId = this.nextId('bp-grid');
      const pat = createSvgElement(this.doc, 'pattern', {
        id: patternId,
        width: 24,
        height: 24,
        patternUnits: 'userSpaceOnUse',
      });
      pat.appendChild(
        createSvgElement(this.doc, 'path', {
          d: 'M 24 0 L 0 0 0 24',
          fill: 'none',
          stroke: this.theme.grid,
          'stroke-width': 0.8,
        })
      );
      this.defsEl.appendChild(pat);
      this.svgEl.appendChild(
        createSvgElement(this.doc, 'rect', {
          x: 0,
          y: 0,
          width: this.width,
          height: this.height,
          rx: 8,
          fill: `url(#${patternId})`,
        })
      );
    }

    this.rootLayer = createSvgElement(this.doc, 'g', { class: 'ad-root' });
    this.svgEl.appendChild(this.rootLayer);
    this.currentLayer = this.rootLayer;
  }

  public static async create(options: RenderOptions = {}): Promise<AkshaDiagram> {
    const doc = await ensureSvgDocument();
    return new AkshaDiagram(options, doc);
  }

  public getDocument(): SvgDocHandle {
    return this.doc;
  }

  public getDefs(): Element {
    return this.defsEl;
  }

  public getCurrentLayer(): Element {
    return this.currentLayer;
  }

  public addDef(el: Element): void {
    this.defsEl.appendChild(el);
  }

  public el(
    tag: string,
    attrs: Record<string, string | number | undefined> = {},
    textContent?: string
  ): Element {
    const node = createSvgElement(this.doc, tag, attrs, textContent);
    this.currentLayer.appendChild(node);
    return node;
  }

  public appendMarkup(
    markup: string,
    target: Element = this.currentLayer,
    transformAttr?: (tag: string, attrs: Record<string, string>) => Record<string, string> | null
  ): void {
    appendSvgFragment(this.doc, target, markup, transformAttr);
  }

  public ensureArrowMarker(color: string, headSize = 8, type: 'arrow' | 'tbar' | 'fishhook' = 'arrow'): string {
    const key = `${type}:${color}:${headSize}`;
    const existing = this.markerCache.get(key);
    if (existing) return existing;

    const id = this.nextId(`m-${type}`);
    if (type === 'tbar') {
      const marker = createSvgElement(this.doc, 'marker', {
        id,
        viewBox: '0 0 10 14',
        refX: 5,
        refY: 7,
        markerWidth: headSize,
        markerHeight: headSize * 1.4,
        orient: 'auto-start-reverse',
      });
      marker.appendChild(
        createSvgElement(this.doc, 'line', {
          x1: 5,
          y1: 1,
          x2: 5,
          y2: 13,
          stroke: color,
          'stroke-width': 2.5,
          'stroke-linecap': 'round',
        })
      );
      this.defsEl.appendChild(marker);
    } else if (type === 'fishhook') {
      const marker = createSvgElement(this.doc, 'marker', {
        id,
        viewBox: '0 0 10 10',
        refX: 8,
        refY: 5,
        markerWidth: headSize,
        markerHeight: headSize,
        orient: 'auto',
      });
      marker.appendChild(
        createSvgElement(this.doc, 'path', {
          d: 'M 0 1 L 9 5 L 3 5 Z',
          fill: color,
        })
      );
      this.defsEl.appendChild(marker);
    } else {
      const marker = createSvgElement(this.doc, 'marker', {
        id,
        viewBox: '0 0 10 10',
        refX: 8.5,
        refY: 5,
        markerWidth: headSize,
        markerHeight: headSize,
        orient: 'auto-start-reverse',
      });
      marker.appendChild(
        createSvgElement(this.doc, 'path', {
          d: 'M 0 1.2 L 9.5 5 L 0 8.8 L 2.2 5 Z',
          fill: color,
        })
      );
      this.defsEl.appendChild(marker);
    }

    this.markerCache.set(key, id);
    return id;
  }

  // ---- Core Primitives ----

  public rect(x: number, y: number, w: number, h: number, opts: ShapeOptions = {}): this {
    this.el('rect', {
      x,
      y,
      width: w,
      height: h,
      rx: opts.rx ?? 4,
      ry: opts.ry ?? opts.rx ?? 4,
      fill: opts.fill ?? this.theme.surface,
      stroke: opts.stroke ?? this.theme.fg,
      'stroke-width': opts.strokeWidth ?? 1.8,
      'stroke-dasharray': opts.dash,
      opacity: opts.opacity,
      class: opts.className,
    });
    if (opts.label) {
      this.smartText(x + w / 2, y + h / 2, opts.label, {
        anchor: 'middle',
        baseline: 'central',
        fontSize: opts.fontSize ?? 13,
      });
    }
    return this;
  }

  public circle(cx: number, cy: number, r: number, opts: ShapeOptions = {}): this {
    this.el('circle', {
      cx,
      cy,
      r,
      fill: opts.fill ?? this.theme.surface,
      stroke: opts.stroke ?? this.theme.fg,
      'stroke-width': opts.strokeWidth ?? 1.8,
      'stroke-dasharray': opts.dash,
      opacity: opts.opacity,
      class: opts.className,
    });
    if (opts.label) {
      this.smartText(cx, cy, opts.label, {
        anchor: 'middle',
        baseline: 'central',
        fontSize: opts.fontSize ?? 13,
      });
    }
    return this;
  }

  public ellipse(cx: number, cy: number, rx: number, ry: number, opts: ShapeOptions = {}): this {
    this.el('ellipse', {
      cx,
      cy,
      rx,
      ry,
      fill: opts.fill ?? this.theme.surface,
      stroke: opts.stroke ?? this.theme.fg,
      'stroke-width': opts.strokeWidth ?? 1.8,
      'stroke-dasharray': opts.dash,
      opacity: opts.opacity,
      class: opts.className,
    });
    if (opts.label) {
      this.smartText(cx, cy, opts.label, {
        anchor: 'middle',
        baseline: 'central',
        fontSize: opts.fontSize ?? 13,
      });
    }
    return this;
  }

  public line(x1: number, y1: number, x2: number, y2: number, opts: ShapeOptions = {}): this {
    this.el('line', {
      x1,
      y1,
      x2,
      y2,
      stroke: opts.stroke ?? this.theme.fg,
      'stroke-width': opts.strokeWidth ?? 1.8,
      'stroke-linecap': 'round',
      'stroke-dasharray': opts.dash,
      opacity: opts.opacity,
      class: opts.className,
    });
    return this;
  }

  public path(d: string, opts: ShapeOptions = {}): this {
    this.el('path', {
      d,
      fill: opts.fill ?? 'none',
      stroke: opts.stroke ?? this.theme.fg,
      'stroke-width': opts.strokeWidth ?? 1.8,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-dasharray': opts.dash,
      opacity: opts.opacity,
      class: opts.className,
    });
    return this;
  }

  public polygon(points: PointInput[], opts: ShapeOptions = {}): this {
    const pts = points.map((p) => {
      const n = normalizePoint(p);
      return `${n.x},${n.y}`;
    });
    this.el('polygon', {
      points: pts.join(' '),
      fill: opts.fill ?? this.theme.surface,
      stroke: opts.stroke ?? this.theme.fg,
      'stroke-width': opts.strokeWidth ?? 1.8,
      'stroke-linejoin': 'round',
      'stroke-dasharray': opts.dash,
      opacity: opts.opacity,
      class: opts.className,
    });
    return this;
  }

  public arrow(from: PointInput, to: PointInput, opts: ArrowOptions = {}): this {
    const p1 = normalizePoint(from);
    const p2 = normalizePoint(to);
    const stroke = opts.stroke ?? this.theme.fg;
    const headSize = opts.headSize ?? 7;
    const markerId = this.ensureArrowMarker(stroke, headSize, 'arrow');

    const attrs: Record<string, string | number | undefined> = {
      x1: p1.x,
      y1: p1.y,
      x2: p2.x,
      y2: p2.y,
      stroke,
      'stroke-width': opts.strokeWidth ?? 2,
      'stroke-linecap': 'round',
      'stroke-dasharray': opts.dash,
      opacity: opts.opacity,
      'marker-end': `url(#${markerId})`,
      class: opts.className,
    };
    if (opts.double) {
      attrs['marker-start'] = `url(#${markerId})`;
    }
    this.el('line', attrs);

    if (opts.label) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const side = opts.labelSide === 'right' ? 1 : -1;
      const offset = opts.labelOffset ?? 14;
      const nx = (-dy / len) * offset * side;
      const ny = (dx / len) * offset * side;
      this.smartText((p1.x + p2.x) / 2 + nx, (p1.y + p2.y) / 2 + ny, opts.label, {
        anchor: 'middle',
        baseline: 'central',
        fill: stroke,
        fontSize: opts.fontSize ?? 13,
      });
    }
    return this;
  }

  public text(x: number, y: number, content: string, opts: TextOptions = {}): this {
    const attrs: Record<string, string | number | undefined> = {
      x,
      y,
      fill: opts.fill ?? this.theme.fg,
      'font-size': opts.fontSize ?? 13.5,
      'font-family': opts.mono ? this.theme.monoFamily : this.theme.fontFamily,
      'font-weight': opts.weight ?? 500,
      'font-style': opts.italic ? 'italic' : undefined,
      'text-anchor': opts.anchor ?? 'middle',
      'dominant-baseline': opts.baseline ?? 'central',
      opacity: opts.opacity,
      class: opts.className,
    };
    if (opts.rotate) {
      attrs.transform = `rotate(${opts.rotate} ${x} ${y})`;
    }
    this.el('text', attrs, content);
    return this;
  }

  /**
   * Renders a LaTeX math expression as pure vector SVG `<path>` elements via MathJax.
   * Zero `<foreignObject>` elements so PDF engines always render equations crisply.
   */
  public math(x: number, y: number, tex: string, opts: MathOptions = {}): this {
    const cleanTex = tex.replace(/^\$+|\$+$/g, '').trim();
    if (!cleanTex) return this;

    const payload = renderLatexToSvg(cleanTex, opts.display ?? false);
    const [vx, vy, vw, vh] = payload.viewBox;
    const fontSize = opts.size ?? 16;
    const scaleFactor = (opts.scale ?? 1) * (fontSize / 900);
    const renderW = vw * scaleFactor;
    const renderH = vh * scaleFactor;

    let dx = x;
    if ((opts.anchor ?? 'middle') === 'middle') {
      dx = x - renderW / 2;
    } else if (opts.anchor === 'end') {
      dx = x - renderW;
    }
    const dy = y - renderH / 2;

    const wrapper = this.el('g', {
      class: 'ad-math',
      color: opts.color ?? this.theme.fg,
      opacity: opts.opacity,
      transform: `translate(${dx.toFixed(2)}, ${dy.toFixed(2)}) scale(${scaleFactor.toFixed(5)}) translate(${-vx}, ${-vy})`,
    });

    this.appendMarkup(payload.innerSvg, wrapper);
    return this;
  }

  /**
   * Renders `$...$` as MathJax SVG paths or plain text otherwise.
   */
  public smartText(x: number, y: number, content: string, opts: TextOptions = {}): this {
    const trimmed = content.trim();
    if (trimmed.startsWith('$') && trimmed.endsWith('$') && trimmed.length >= 2) {
      return this.math(x, y, trimmed, {
        size: opts.fontSize ? opts.fontSize * 1.1 : 15,
        color: opts.fill,
        anchor: opts.anchor ?? 'middle',
        opacity: opts.opacity,
      });
    }
    return this.text(x, y, content, opts);
  }

  public group(opts: GroupOptions = {}, fn?: (diagram: AkshaDiagram) => void): this {
    const transforms: string[] = [];
    if (opts.transform) transforms.push(opts.transform);
    if (opts.x !== undefined || opts.y !== undefined) {
      transforms.push(`translate(${opts.x ?? 0}, ${opts.y ?? 0})`);
    }
    if (opts.rotate !== undefined) {
      transforms.push(`rotate(${opts.rotate})`);
    }
    if (opts.scale !== undefined) {
      transforms.push(`scale(${opts.scale})`);
    }

    const g = createSvgElement(this.doc, 'g', {
      id: opts.id ? this.nextId(opts.id) : undefined,
      transform: transforms.length > 0 ? transforms.join(' ') : undefined,
      opacity: opts.opacity,
      class: opts.className,
    });
    this.currentLayer.appendChild(g);

    if (fn) {
      const prev = this.currentLayer;
      this.currentLayer = g;
      try {
        fn(this);
      } finally {
        this.currentLayer = prev;
      }
    }
    return this;
  }

  public pushGroup(opts: GroupOptions = {}): Element {
    const transforms: string[] = [];
    if (opts.transform) transforms.push(opts.transform);
    if (opts.x !== undefined || opts.y !== undefined) {
      transforms.push(`translate(${opts.x ?? 0}, ${opts.y ?? 0})`);
    }
    if (opts.rotate !== undefined) {
      transforms.push(`rotate(${opts.rotate})`);
    }
    if (opts.scale !== undefined) {
      transforms.push(`scale(${opts.scale})`);
    }
    const g = createSvgElement(this.doc, 'g', {
      id: opts.id ? this.nextId(opts.id) : undefined,
      transform: transforms.length > 0 ? transforms.join(' ') : undefined,
      opacity: opts.opacity,
      class: opts.className,
    });
    this.currentLayer.appendChild(g);
    this.currentLayer = g;
    return g;
  }

  public popGroup(): void {
    const parent = this.currentLayer.parentNode as Element | null;
    if (parent && this.currentLayer !== this.rootLayer) {
      this.currentLayer = parent;
    }
  }

  public toSvg(): string {
    return serializeSvgElement(this.svgEl);
  }

  public toResult(metaOverride?: Partial<FenceMeta>): RenderResult {
    const mergedMeta: FenceMeta = {
      ...this.meta,
      ...metaOverride,
      align: metaOverride?.align ?? this.meta.align,
    };
    const svg = this.toSvg();
    const html = wrapFigure(svg, mergedMeta);
    return {
      svg,
      html,
      width: this.width,
      height: this.height,
      domain: this.domain,
      theme: this.theme.name,
      idPrefix: this.idPrefix,
      meta: mergedMeta,
    };
  }
}
