import ELK from 'elkjs/lib/elk.bundled.js';
import { AkshaDiagram } from '../core/canvas.js';
import type { Point2D } from '../types.js';

export type ArchNodeType = 'service' | 'db' | 'queue' | 'client' | 'cache' | 'gateway' | 'lambda' | 'storage' | 'lb';

export interface ArchNodeSpec {
  id: string;
  label: string;
  type: ArchNodeType;
  sublabel?: string;
  color?: string;
  x?: number;
  y?: number;
  width: number;
  height: number;
}

export interface ArchEdgeSpec {
  id: string;
  from: string;
  to: string;
  weight: number;
  label?: string;
  style: 'solid' | 'dashed';
  bidirectional?: boolean;
  color?: string;
}

export interface ArchGraphState {
  nodes: ArchNodeSpec[];
  edges: ArchEdgeSpec[];
  direction: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP';
  topReserve?: number;
}

export function getArchState(d: AkshaDiagram): ArchGraphState {
  if (!d.state.archGraph) {
    d.state.archGraph = {
      nodes: [],
      edges: [],
      direction: 'RIGHT',
    } satisfies ArchGraphState;
  }
  return d.state.archGraph as ArchGraphState;
}

export function registerArchNode(
  d: AkshaDiagram,
  id: string,
  label: string,
  opts: {
    type?: ArchNodeType;
    sublabel?: string;
    color?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  } = {}
): void {
  const state = getArchState(d);
  const type = opts.type ?? 'service';
  const defaultW = Math.max(118, Math.min(180, label.length * 8.5 + 36));
  const defaultH = type === 'db' ? 62 : 54;

  state.nodes.push({
    id,
    label,
    type,
    sublabel: opts.sublabel,
    color: opts.color,
    x: opts.x,
    y: opts.y,
    width: opts.width ?? defaultW,
    height: opts.height ?? defaultH,
  });
}

export function registerArchEdge(
  d: AkshaDiagram,
  from: string,
  to: string,
  opts: {
    weight?: number;
    label?: string;
    style?: 'solid' | 'dashed';
    bidirectional?: boolean;
    color?: string;
  } = {}
): void {
  const state = getArchState(d);
  state.edges.push({
    id: `e${state.edges.length}`,
    from,
    to,
    weight: opts.weight ?? 1,
    label: opts.label,
    style: opts.style ?? 'solid',
    bidirectional: opts.bidirectional,
    color: opts.color,
  });
}

function getTypeAccent(d: AkshaDiagram, type: ArchNodeType, override?: string): string {
  if (override) return override;
  switch (type) {
    case 'client':
      return d.theme.accentSecondary;
    case 'db':
    case 'storage':
      return d.theme.success;
    case 'queue':
      return d.theme.warning;
    case 'cache':
      return d.theme.danger;
    case 'gateway':
    case 'lb':
      return '#0ea5e9';
    case 'lambda':
      return '#eab308';
    default:
      return d.theme.accent;
  }
}

function renderArchNodeShape(d: AkshaDiagram, node: ArchNodeSpec, x: number, y: number): void {
  const w = node.width;
  const h = node.height;
  const accent = getTypeAccent(d, node.type, node.color);
  const fill = d.theme.surface;

  d.group({ className: `ad-arch-node ad-arch-${node.type}` }, () => {
    if (node.type === 'db') {
      const ry = 9;
      const bodyTop = y + ry;
      const bodyBot = y + h - ry;
      // Cylinder body
      d.path(
        `M ${x} ${bodyTop} L ${x} ${bodyBot} A ${w / 2} ${ry} 0 0 0 ${x + w} ${bodyBot} L ${x + w} ${bodyTop}`,
        { fill, stroke: accent, strokeWidth: 2 }
      );
      d.ellipse(x + w / 2, bodyTop, w / 2, ry, {
        fill,
        stroke: accent,
        strokeWidth: 2,
      });
    } else if (node.type === 'queue') {
      d.rect(x, y, w, h, { rx: 8, fill, stroke: accent, strokeWidth: 2 });
      // Partition lines representing queued messages
      d.line(x + 18, y + 6, x + 18, y + h - 6, { stroke: accent, strokeWidth: 1.2, opacity: 0.65 });
      d.line(x + w - 18, y + 6, x + w - 18, y + h - 6, { stroke: accent, strokeWidth: 1.2, opacity: 0.65 });
    } else if (node.type === 'client') {
      d.rect(x, y, w, h, { rx: 6, fill, stroke: accent, strokeWidth: 2 });
      // Browser/device top bar
      d.line(x, y + 14, x + w, y + 14, { stroke: accent, strokeWidth: 1.2, opacity: 0.7 });
      d.circle(x + 10, y + 7, 2.2, { fill: accent, stroke: 'none' });
      d.circle(x + 18, y + 7, 2.2, { fill: accent, stroke: 'none' });
      d.circle(x + 26, y + 7, 2.2, { fill: accent, stroke: 'none' });
    } else if (node.type === 'cache') {
      const cut = 12;
      d.polygon(
        [
          [x + cut, y],
          [x + w - cut, y],
          [x + w, y + h / 2],
          [x + w - cut, y + h],
          [x + cut, y + h],
          [x, y + h / 2],
        ],
        { fill, stroke: accent, strokeWidth: 2 }
      );
    } else if (node.type === 'gateway' || node.type === 'lb') {
      d.rect(x, y, w, h, { rx: h / 2, ry: h / 2, fill, stroke: accent, strokeWidth: 2 });
    } else if (node.type === 'lambda') {
      d.rect(x, y, w, h, { rx: 8, fill, stroke: accent, strokeWidth: 2, dash: '5 2' });
    } else if (node.type === 'storage') {
      d.rect(x, y, w, h, { rx: 4, fill, stroke: accent, strokeWidth: 2 });
      d.line(x + 8, y + h - 8, x + w - 8, y + h - 8, { stroke: accent, strokeWidth: 1.5, opacity: 0.65 });
    } else {
      // Service node
      d.rect(x, y, w, h, { rx: 8, fill, stroke: accent, strokeWidth: 2 });
      d.rect(x, y, 6, h, { rx: 2, fill: accent, stroke: 'none', opacity: 0.9 });
    }

    const textY = y + h / 2 + (node.type === 'client' ? 6 : node.type === 'db' ? 4 : 0);
    d.smartText(x + w / 2, node.sublabel ? textY - 7 : textY, node.label, {
      fontSize: 12.5,
      weight: 600,
      fill: d.theme.fg,
    });
    if (node.sublabel) {
      d.text(x + w / 2, textY + 10, node.sublabel, {
        fontSize: 10.5,
        fill: d.theme.muted,
      });
    }
  });
}

function renderArchEdgePath(
  d: AkshaDiagram,
  edge: ArchEdgeSpec,
  points: Point2D[]
): void {
  if (points.length < 2) return;
  const stroke = edge.color ?? d.theme.fg;
  const sw = Math.max(1.2, Math.min(6, 1.5 + (edge.weight - 1) * 1.1));
  const dash = edge.style === 'dashed' ? '6 4' : undefined;
  const markerId = d.ensureArrowMarker(stroke, Math.max(6, Math.min(10, 6 + edge.weight)), 'arrow');

  const pathD = points.length >= 3
    ? (() => {
        const segs = [`M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`];
        const r = 8;
        for (let i = 1; i < points.length - 1; i++) {
          const prev = points[i - 1];
          const curr = points[i];
          const next = points[i + 1];
          const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y) || 1;
          const d2 = Math.hypot(next.x - curr.x, next.y - curr.y) || 1;
          const cr = Math.min(r, d1 * 0.4, d2 * 0.4);
          const ax = curr.x - ((curr.x - prev.x) / d1) * cr;
          const ay = curr.y - ((curr.y - prev.y) / d1) * cr;
          const bx = curr.x + ((next.x - curr.x) / d2) * cr;
          const by = curr.y + ((next.y - curr.y) / d2) * cr;
          segs.push(`L ${ax.toFixed(2)} ${ay.toFixed(2)} Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}, ${bx.toFixed(2)} ${by.toFixed(2)}`);
        }
        const last = points[points.length - 1];
        segs.push(`L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`);
        return segs.join(' ');
      })()
    : points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');

  const attrs: Record<string, string | number | undefined> = {
    d: pathD,
    fill: 'none',
    stroke,
    'stroke-width': sw,
    'stroke-dasharray': dash,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'marker-end': `url(#${markerId})`,
    className: 'ad-arch-edge',
  };
  if (edge.bidirectional) {
    attrs['marker-start'] = `url(#${markerId})`;
  }
  d.el('path', attrs);

  if (edge.label) {
    // Place label at midpoint of the polyline
    const midIdx = Math.floor((points.length - 1) / 2);
    const a = points[midIdx];
    const b = points[midIdx + 1] ?? a;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const pillW = Math.max(36, edge.label.length * 7 + 14);

    d.rect(mx - pillW / 2, my - 10, pillW, 20, {
      rx: 10,
      fill: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg,
      stroke: d.theme.border,
      strokeWidth: 1,
      opacity: 0.92,
    });
    d.smartText(mx, my, edge.label, {
      fontSize: 11,
      fill: stroke,
      weight: 500,
    });
  }
}

/**
 * Computes layered layout asynchronously using `elkjs` and renders all registered
 * architecture nodes and weighted edges.
 */
export async function flushArchGraph(d: AkshaDiagram): Promise<void> {
  const state = d.state.archGraph as ArchGraphState | undefined;
  if (!state || state.nodes.length === 0) return;

  const ElkCtor = (ELK as unknown as { default?: typeof ELK }).default ?? ELK;
  const elk = new ElkCtor();

  const graph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': state.direction,
      'elk.spacing.nodeNode': '36',
      'elk.layered.spacing.nodeNodeBetweenLayers': '68',
      'elk.edgeRouting': 'ORTHOGONAL',
    },
    children: state.nodes.map((n) => ({
      id: n.id,
      width: n.width,
      height: n.height,
    })),
    edges: state.edges.map((e) => ({
      id: e.id,
      sources: [e.from],
      targets: [e.to],
    })),
  };

  const laidOut = await elk.layout(graph);

  const gw = laidOut.width ?? d.width;
  const gh = laidOut.height ?? d.height;
  const topPad = d.padding + (state.topReserve ?? 0);
  const availW = d.width - d.padding * 2;
  const availH = d.height - topPad - d.padding;
  const scale = Math.min(1, availW / Math.max(1, gw), availH / Math.max(1, gh));
  const offsetX = d.padding + (availW - gw * scale) / 2;
  const offsetY = topPad + (availH - gh * scale) / 2;

  const nodePosMap = new Map<string, { x: number; y: number; w: number; h: number }>();

  d.pushGroup({
    className: 'ad-arch-graph',
    transform: `translate(${offsetX.toFixed(2)}, ${offsetY.toFixed(2)}) scale(${scale.toFixed(4)})`,
  });

  // Render edges first, then nodes on top
  const childMap = new Map((laidOut.children ?? []).map((c) => [c.id, c]));
  for (const n of state.nodes) {
    const c = childMap.get(n.id);
    const nx = n.x ?? c?.x ?? 0;
    const ny = n.y ?? c?.y ?? 0;
    nodePosMap.set(n.id, { x: nx, y: ny, w: n.width, h: n.height });
  }

  for (const e of state.edges) {
    const elkEdge = (laidOut.edges ?? []).find((item) => item.id === e.id) as
      | {
          sections?: Array<{
            startPoint: Point2D;
            bendPoints?: Point2D[];
            endPoint: Point2D;
          }>;
        }
      | undefined;

    let pts: Point2D[] = [];
    if (elkEdge?.sections && elkEdge.sections.length > 0) {
      const sec = elkEdge.sections[0];
      pts = [sec.startPoint, ...(sec.bendPoints ?? []), sec.endPoint];
    } else {
      const src = nodePosMap.get(e.from);
      const dst = nodePosMap.get(e.to);
      if (src && dst) {
        pts = [
          { x: src.x + src.w, y: src.y + src.h / 2 },
          { x: dst.x, y: dst.y + dst.h / 2 },
        ];
      }
    }
    renderArchEdgePath(d, e, pts);
  }

  for (const n of state.nodes) {
    const pos = nodePosMap.get(n.id)!;
    renderArchNodeShape(d, n, pos.x, pos.y);
  }

  d.popGroup();
  state.nodes = [];
  state.edges = [];
}

export * from './archPhd.js';

/**
 * Deterministic synchronous layered layout fallback for synchronous callers (e.g. markdown-it).
 */
export function flushArchGraphSync(d: AkshaDiagram): void {
  const state = d.state.archGraph as ArchGraphState | undefined;
  if (!state || state.nodes.length === 0) return;

  // Compute topological layer assignment
  const layerMap = new Map<string, number>();
  for (const n of state.nodes) layerMap.set(n.id, 0);

  for (let pass = 0; pass < state.nodes.length; pass++) {
    for (const e of state.edges) {
      const srcL = layerMap.get(e.from) ?? 0;
      const dstL = layerMap.get(e.to) ?? 0;
      if (dstL <= srcL) {
        layerMap.set(e.to, srcL + 1);
      }
    }
  }

  const layers = new Map<number, ArchNodeSpec[]>();
  for (const n of state.nodes) {
    const l = layerMap.get(n.id) ?? 0;
    const arr = layers.get(l) ?? [];
    arr.push(n);
    layers.set(l, arr);
  }

  const horizontal = state.direction === 'RIGHT' || state.direction === 'LEFT';
  const layerKeys = [...layers.keys()].sort((a, b) => a - b);
  const gapMain = 64;
  const gapCross = 32;

  const posMap = new Map<string, { x: number; y: number }>();
  let cursorMain = 0;
  let maxMain = 0;
  let maxCross = 0;

  for (const lk of layerKeys) {
    const items = layers.get(lk)!;
    let cursorCross = 0;
    let layerDepth = 0;

    for (const n of items) {
      if (horizontal) {
        posMap.set(n.id, { x: n.x ?? cursorMain, y: n.y ?? cursorCross });
        cursorCross += n.height + gapCross;
        layerDepth = Math.max(layerDepth, n.width);
      } else {
        posMap.set(n.id, { x: n.x ?? cursorCross, y: n.y ?? cursorMain });
        cursorCross += n.width + gapCross;
        layerDepth = Math.max(layerDepth, n.height);
      }
    }
    maxCross = Math.max(maxCross, cursorCross - gapCross);
    cursorMain += layerDepth + gapMain;
  }
  maxMain = Math.max(1, cursorMain - gapMain);

  const gw = horizontal ? maxMain : Math.max(1, maxCross);
  const gh = horizontal ? Math.max(1, maxCross) : maxMain;
  const topPad = d.padding + (state.topReserve ?? 0);
  const availW = d.width - d.padding * 2;
  const availH = d.height - topPad - d.padding;
  const scale = Math.min(1, availW / gw, availH / gh);
  const offsetX = d.padding + (availW - gw * scale) / 2;
  const offsetY = topPad + (availH - gh * scale) / 2;

  d.pushGroup({
    className: 'ad-arch-graph',
    transform: `translate(${offsetX.toFixed(2)}, ${offsetY.toFixed(2)}) scale(${scale.toFixed(4)})`,
  });

  for (const e of state.edges) {
    const srcNode = state.nodes.find((n) => n.id === e.from);
    const dstNode = state.nodes.find((n) => n.id === e.to);
    const sp = posMap.get(e.from);
    const dp = posMap.get(e.to);
    if (!srcNode || !dstNode || !sp || !dp) continue;

    const p1: Point2D = horizontal
      ? { x: sp.x + srcNode.width, y: sp.y + srcNode.height / 2 }
      : { x: sp.x + srcNode.width / 2, y: sp.y + srcNode.height };
    const p2: Point2D = horizontal
      ? { x: dp.x, y: dp.y + dstNode.height / 2 }
      : { x: dp.x + dstNode.width / 2, y: dp.y };

    renderArchEdgePath(d, e, [p1, p2]);
  }

  for (const n of state.nodes) {
    const p = posMap.get(n.id)!;
    renderArchNodeShape(d, n, p.x, p.y);
  }

  d.popGroup();
  state.nodes = [];
  state.edges = [];
}

export * from './archPhd.js';
