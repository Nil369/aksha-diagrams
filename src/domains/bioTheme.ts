import type { AkshaDiagram } from '../core/canvas.js';
import { drawTextbookCallout } from '../core/svgDefs.js';
import type { PointInput } from '../types.js';
import { normalizePoint } from '../core/canvas.js';

/**
 * Callout annotation attached to an anatomical or botanical region.
 */
export interface AnatomyLabelSpec {
  /** Region ID (e.g. `'aorta'`, `'left-ventricle'`) or `[x, y]` coordinates in local/canvas space. */
  target: string | PointInput;
  /** Callout label text (supports `$...$` LaTeX rendered via MathJax). */
  text: string;
  /** Optional secondary descriptor line. */
  sublabel?: string;
  /** Preferred side (`'left' | 'right'`). */
  side?: 'left' | 'right';
  /** Optional custom callout color. */
  color?: string;
}

/**
 * Shared options for Biology anatomical and physiological plates.
 */
export interface AnatomyOptions {
  /** Horizontal center override in pixels. */
  cx?: number;
  /** Vertical center override in pixels. */
  cy?: number;
  /** Uniform scale multiplier. */
  scale?: number;
  /** Diagram title rendered at top. */
  title?: string;
  /** Toggle default anatomical callout labels (default `true`). */
  showLabels?: boolean;
  /**
   * Region IDs or anatomical names to highlight (e.g. `['left-ventricle', 'aorta']`).
   * Matching regions receive high-contrast accent emphasis while other regions softly dim.
   */
  highlight?: string[];
  /**
   * Custom callout labels (`AnatomyLabelSpec[]`) attached to named regions or coordinates,
   * or `false` to hide default labels.
   */
  labels?: AnatomyLabelSpec[] | boolean;
  /**
   * View mode for anatomical plates:
   * - Heart: `'cross-section'` (4-chamber cutaway, default) or `'external'` (anterior surface & coronary vessels)
   * - Brain: `'sagittal'` (mid-sagittal cutaway, default) or `'lobes'` (lateral cortical lobes)
   * - Muscular: `'anterior'` (default) or `'posterior'` / `'back'` (posterior muscle atlas via `body-muscles`)
   */
  view?:
    | 'cross-section'
    | 'external'
    | 'sagittal'
    | 'lobes'
    | 'anterior'
    | 'posterior'
    | 'front'
    | 'back'
    | 'coronal'
    | 'lateral'
    | 'superior'
    | 'full'
    | 'alveoli'
    | 'valves'
    | 'conduction'
    | (string & {});
  /** Shorthand for Heart view: `true` renders 4-chamber cross-section (default), `false` renders external view. */
  chambers?: boolean;
  /** Anatomical detail level (`'high'`, `'medium'`, `'schematic'`). */
  detail?: 'high' | 'medium' | 'schematic';
  /** Labeling mode (`'callout'`, `'numbered'`, `'both'`, `'internal'`, `'legend'`). */
  labelMode?: 'callout' | 'numbered' | 'both' | 'internal' | 'legend';
  /** Terminology preference (`'common'`, `'scientific'`, `'both'`). */
  terminology?: 'common' | 'scientific' | 'both';
  /** Filter displayed structure labels/layers to matching IDs. */
  layers?: string[];
  /** Hide specific layers or structure labels by layer/ID. */
  hideLayers?: string[];
  /** Render numbered legend panel at side/bottom. */
  legend?: boolean;
  /** Display source & license attribution footer (default `true`). */
  attribution?: boolean;
  /** Add interactive metadata & hover targets (default `true`). */
  interactive?: boolean;
  /** Zoom into a specific structure or region ID (e.g. `'nephron'`, `'aorta'`, `'cochlea'`). */
  zoomRegion?: string;
  /** Automatically trim excess whitespace around anatomical artwork (default `true`). */
  trimWhitespace?: boolean;
  /** Rendering style (`'atlas'` = realistic full color, `'themed'` = theme tint, `'blueprint'` = cyan linework). */
  style?: 'atlas' | 'themed' | 'blueprint';
  /** Use numbered circle badges on structures (`labelMode='numbered'` shorthand). */
  numberMarkers?: boolean;
}

/**
 * Theme-mapped anatomical palette so every organ, bone, vessel, and tissue
 * adapts cleanly across `light`, `dark`, `blueprint`, `paper`, and `default` themes.
 */
export interface BioThemePalette {
  ink: string;
  inkMuted: string;
  paperBg: string;
  silhouetteFill: string;
  silhouetteStroke: string;
  oxyLight: string;
  oxyMid: string;
  oxyDark: string;
  oxyStroke: string;
  deoxyLight: string;
  deoxyMid: string;
  deoxyDark: string;
  deoxyStroke: string;
  myoLight: string;
  myoMid: string;
  myoDark: string;
  cavityBlueLight: string;
  cavityBlueDark: string;
  cavityRedLight: string;
  cavityRedDark: string;
  boneLight: string;
  boneMid: string;
  boneDark: string;
  boneStroke: string;
  muscleLight: string;
  muscleMid: string;
  muscleDark: string;
  muscleStroke: string;
  fasciaFill: string;
  nerveLight: string;
  nerveMid: string;
  nerveDark: string;
  nerveStroke: string;
  cortexLight: string;
  cortexMid: string;
  cortexDark: string;
  sulcusStroke: string;
  skullLight: string;
  skullMid: string;
  skullDark: string;
  csfFill: string;
  csfStroke: string;
  lymphMain: string;
  lymphNode: string;
  lymphStroke: string;
  plantWallFill: string;
  plantWallStroke: string;
  plantMembraneFill: string;
  plantMembraneStroke: string;
  chloroplastFill: string;
  chloroplastDark: string;
  vacuoleFill: string;
  vacuoleStroke: string;
  petalLight: string;
  petalMid: string;
  petalDark: string;
  petalStroke: string;
  highlightStroke: string;
  highlightGlow: string;
  conductionColor: string;
}

/**
 * Resolves a theme-aware anatomical color palette for `AkshaDiagram`.
 */
export function getBioPalette(d: AkshaDiagram): BioThemePalette {
  const name = d.theme.name;
  const paperBg = d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg;

  if (name === 'blueprint') {
    return {
      ink: '#e0f2fe',
      inkMuted: '#93c5fd',
      paperBg: '#0c2d57',
      silhouetteFill: 'rgba(56, 189, 248, 0.12)',
      silhouetteStroke: '#7dd3fc',
      oxyLight: '#38bdf8',
      oxyMid: '#0284c7',
      oxyDark: '#0369a1',
      oxyStroke: '#e0f2fe',
      deoxyLight: '#93c5fd',
      deoxyMid: '#3b82f6',
      deoxyDark: '#1d4ed8',
      deoxyStroke: '#bae6fd',
      myoLight: 'rgba(56, 189, 248, 0.28)',
      myoMid: 'rgba(56, 189, 248, 0.2)',
      myoDark: 'rgba(14, 165, 233, 0.35)',
      cavityBlueLight: 'rgba(30, 58, 138, 0.72)',
      cavityBlueDark: 'rgba(12, 45, 87, 0.9)',
      cavityRedLight: 'rgba(2, 132, 199, 0.55)',
      cavityRedDark: 'rgba(12, 74, 110, 0.85)',
      boneLight: '#bae6fd',
      boneMid: '#7dd3fc',
      boneDark: '#38bdf8',
      boneStroke: '#e0f2fe',
      muscleLight: 'rgba(56, 189, 248, 0.45)',
      muscleMid: 'rgba(56, 189, 248, 0.3)',
      muscleDark: 'rgba(14, 165, 233, 0.55)',
      muscleStroke: '#e0f2fe',
      fasciaFill: 'rgba(56, 189, 248, 0.1)',
      nerveLight: '#fde047',
      nerveMid: '#facc15',
      nerveDark: '#eab308',
      nerveStroke: '#fef08a',
      cortexLight: 'rgba(56, 189, 248, 0.26)',
      cortexMid: 'rgba(56, 189, 248, 0.18)',
      cortexDark: 'rgba(14, 165, 233, 0.32)',
      sulcusStroke: '#bae6fd',
      skullLight: 'rgba(186, 230, 253, 0.28)',
      skullMid: 'rgba(125, 211, 252, 0.22)',
      skullDark: 'rgba(56, 189, 248, 0.3)',
      csfFill: 'rgba(186, 230, 253, 0.35)',
      csfStroke: '#7dd3fc',
      lymphMain: '#6ee7b7',
      lymphNode: '#34d399',
      lymphStroke: '#a7f3d0',
      plantWallFill: 'rgba(110, 231, 183, 0.16)',
      plantWallStroke: '#6ee7b7',
      plantMembraneFill: 'rgba(56, 189, 248, 0.1)',
      plantMembraneStroke: '#7dd3fc',
      chloroplastFill: 'rgba(110, 231, 183, 0.38)',
      chloroplastDark: '#6ee7b7',
      vacuoleFill: 'rgba(56, 189, 248, 0.24)',
      vacuoleStroke: '#bae6fd',
      petalLight: 'rgba(253, 224, 71, 0.32)',
      petalMid: 'rgba(253, 224, 71, 0.22)',
      petalDark: 'rgba(250, 204, 21, 0.4)',
      petalStroke: '#fde047',
      highlightStroke: '#fde047',
      highlightGlow: 'rgba(253, 224, 71, 0.35)',
      conductionColor: '#fde047',
    };
  }

  if (name === 'dark') {
    return {
      ink: '#f1f5f9',
      inkMuted: '#94a3b8',
      paperBg: '#0f172a',
      silhouetteFill: 'rgba(148, 163, 184, 0.16)',
      silhouetteStroke: '#64748b',
      oxyLight: '#fb7185',
      oxyMid: '#f43f5e',
      oxyDark: '#be123c',
      oxyStroke: '#fda4af',
      deoxyLight: '#60a5fa',
      deoxyMid: '#3b82f6',
      deoxyDark: '#1d4ed8',
      deoxyStroke: '#93c5fd',
      myoLight: '#fda4af',
      myoMid: '#fb7185',
      myoDark: '#e11d48',
      cavityBlueLight: '#1e3a8a',
      cavityBlueDark: '#172554',
      cavityRedLight: '#881337',
      cavityRedDark: '#4c0519',
      boneLight: '#f1f5f9',
      boneMid: '#cbd5e1',
      boneDark: '#94a3b8',
      boneStroke: '#e2e8f0',
      muscleLight: '#fb7185',
      muscleMid: '#f43f5e',
      muscleDark: '#be123c',
      muscleStroke: '#fda4af',
      fasciaFill: '#1e293b',
      nerveLight: '#c4b5fd',
      nerveMid: '#a78bfa',
      nerveDark: '#7c3aed',
      nerveStroke: '#ddd6fe',
      cortexLight: '#f5d0c5',
      cortexMid: '#e2a391',
      cortexDark: '#b87665',
      sulcusStroke: '#fed7aa',
      skullLight: '#e2e8f0',
      skullMid: '#cbd5e1',
      skullDark: '#94a3b8',
      csfFill: 'rgba(96, 165, 250, 0.3)',
      csfStroke: '#60a5fa',
      lymphMain: '#34d399',
      lymphNode: '#6ee7b7',
      lymphStroke: '#a7f3d0',
      plantWallFill: 'rgba(52, 211, 153, 0.18)',
      plantWallStroke: '#34d399',
      plantMembraneFill: 'rgba(30, 41, 59, 0.85)',
      plantMembraneStroke: '#6ee7b7',
      chloroplastFill: '#10b981',
      chloroplastDark: '#a7f3d0',
      vacuoleFill: 'rgba(56, 189, 248, 0.25)',
      vacuoleStroke: '#38bdf8',
      petalLight: '#fbcfe8',
      petalMid: '#f472b6',
      petalDark: '#db2777',
      petalStroke: '#f9a8d4',
      highlightStroke: '#fbbf24',
      highlightGlow: 'rgba(251, 191, 36, 0.35)',
      conductionColor: '#fde047',
    };
  }

  if (name === 'paper') {
    return {
      ink: '#1c1917',
      inkMuted: '#57534e',
      paperBg: '#fffbeb',
      silhouetteFill: 'rgba(214, 211, 209, 0.42)',
      silhouetteStroke: '#78716c',
      oxyLight: '#fca5a5',
      oxyMid: '#dc2626',
      oxyDark: '#991b1b',
      oxyStroke: '#7f1d1d',
      deoxyLight: '#93c5fd',
      deoxyMid: '#2563eb',
      deoxyDark: '#1e40af',
      deoxyStroke: '#1e3a8a',
      myoLight: '#fecaca',
      myoMid: '#fca5a5',
      myoDark: '#dc2626',
      cavityBlueLight: '#1e3a8a',
      cavityBlueDark: '#172554',
      cavityRedLight: '#991b1b',
      cavityRedDark: '#450a0a',
      boneLight: '#fefce8',
      boneMid: '#f5f5f4',
      boneDark: '#d6d3d1',
      boneStroke: '#44403c',
      muscleLight: '#fca5a5',
      muscleMid: '#dc2626',
      muscleDark: '#991b1b',
      muscleStroke: '#7f1d1d',
      fasciaFill: '#f5f5f4',
      nerveLight: '#fde68a',
      nerveMid: '#d97706',
      nerveDark: '#92400e',
      nerveStroke: '#78350f',
      cortexLight: '#fce7d6',
      cortexMid: '#e6b89c',
      cortexDark: '#c28870',
      sulcusStroke: '#57534e',
      skullLight: '#fef3c7',
      skullMid: '#e7e5e4',
      skullDark: '#d6d3d1',
      csfFill: '#dbeafe',
      csfStroke: '#1d4ed8',
      lymphMain: '#15803d',
      lymphNode: '#4ade80',
      lymphStroke: '#14532d',
      plantWallFill: '#ecfccb',
      plantWallStroke: '#3f6212',
      plantMembraneFill: '#fefce8',
      plantMembraneStroke: '#15803d',
      chloroplastFill: '#4ade80',
      chloroplastDark: '#14532d',
      vacuoleFill: 'rgba(29, 78, 216, 0.16)',
      vacuoleStroke: '#1d4ed8',
      petalLight: '#fef2f2',
      petalMid: '#fb7185',
      petalDark: '#be123c',
      petalStroke: '#881337',
      highlightStroke: '#b45309',
      highlightGlow: 'rgba(180, 83, 9, 0.28)',
      conductionColor: '#d97706',
    };
  }

  // Light & Default themes
  return {
    ink: d.theme.fg,
    inkMuted: d.theme.muted,
    paperBg,
    silhouetteFill: d.theme.surface,
    silhouetteStroke: d.theme.border,
    oxyLight: '#f43f5e',
    oxyMid: '#e11d48',
    oxyDark: '#9f1239',
    oxyStroke: '#881337',
    deoxyLight: '#3b82f6',
    deoxyMid: '#2563eb',
    deoxyDark: '#1d4ed8',
    deoxyStroke: '#1e3a8a',
    myoLight: '#fecdd3',
    myoMid: '#fda4af',
    myoDark: '#e11d48',
    cavityBlueLight: '#1e3a8a',
    cavityBlueDark: '#172554',
    cavityRedLight: '#991b1b',
    cavityRedDark: '#450a0a',
    boneLight: '#f8fafc',
    boneMid: '#e2e8f0',
    boneDark: '#cbd5e1',
    boneStroke: d.theme.name === 'default' ? 'var(--ad-muted, #475569)' : '#334155',
    muscleLight: '#f43f5e',
    muscleMid: '#e11d48',
    muscleDark: '#9f1239',
    muscleStroke: '#881337',
    fasciaFill: d.theme.name === 'default' ? 'var(--ad-surface, #f1f5f9)' : '#f1f5f9',
    nerveLight: '#ede9fe',
    nerveMid: '#c4b5fd',
    nerveDark: '#7c3aed',
    nerveStroke: '#4c1d95',
    cortexLight: '#fce5d8',
    cortexMid: '#efc3ae',
    cortexDark: '#d89b82',
    sulcusStroke: '#7c4d3a',
    skullLight: '#f5e6d3',
    skullMid: '#e6ccb2',
    skullDark: '#d4a373',
    csfFill: '#dbeafe',
    csfStroke: '#3b82f6',
    lymphMain: '#059669',
    lymphNode: '#34d399',
    lymphStroke: '#065f46',
    plantWallFill: '#dcfce7',
    plantWallStroke: '#14532d',
    plantMembraneFill: '#f0fdf4',
    plantMembraneStroke: '#16a34a',
    chloroplastFill: '#22c55e',
    chloroplastDark: '#14532d',
    vacuoleFill: 'rgba(56, 189, 248, 0.25)',
    vacuoleStroke: '#0284c7',
    petalLight: '#fce7f3',
    petalMid: '#f472b6',
    petalDark: '#be185d',
    petalStroke: '#9d174d',
    highlightStroke: '#f59e0b',
    highlightGlow: 'rgba(245, 158, 11, 0.38)',
    conductionColor: '#facc15',
  };
}

/**
 * Checks if a region identifier is matched by `opts.highlight`.
 */
export function isRegionHighlighted(highlight: string[] | undefined, regionId: string): boolean {
  if (!highlight || highlight.length === 0) return false;
  const target = regionId.toLowerCase();
  return highlight.some((h) => {
    const q = h.trim().toLowerCase();
    return q === target || target.includes(q) || q.includes(target);
  });
}

/**
 * Resolves opacity/stroke emphasis for an anatomical region when `opts.highlight` is provided.
 */
export function resolveRegionStyle(
  opts: AnatomyOptions,
  pal: BioThemePalette,
  regionId: string,
  baseStroke: string,
  baseStrokeWidth: number,
  baseOpacity = 1
): { stroke: string; strokeWidth: number; opacity: number; className: string } {
  const hasHighlight = Boolean(opts.highlight && opts.highlight.length > 0);
  const active = isRegionHighlighted(opts.highlight, regionId);
  if (!hasHighlight) {
    return {
      stroke: baseStroke,
      strokeWidth: baseStrokeWidth,
      opacity: baseOpacity,
      className: `ad-bio-region ad-region-${regionId}`,
    };
  }
  return {
    stroke: active ? pal.highlightStroke : baseStroke,
    strokeWidth: active ? baseStrokeWidth * 1.85 : baseStrokeWidth,
    opacity: active ? 1 : Math.min(baseOpacity, 0.34),
    className: `ad-bio-region ad-region-${regionId}${active ? ' is-highlighted' : ' is-dimmed'}`,
  };
}

/**
 * Determines whether default anatomical callout labels should be displayed.
 */
export function shouldShowDefaultLabels(opts: AnatomyOptions): boolean {
  if (opts.labels === false) return false;
  return opts.showLabels !== false;
}

/**
 * Renders user-supplied `labels` callouts anchored either to named anatomical regions or explicit coordinates.
 */
export function renderCustomBioLabels(
  d: AkshaDiagram,
  opts: AnatomyOptions,
  pal: BioThemePalette,
  anchors: Record<string, [number, number]>,
  cx: number,
  s: number
): void {
  if (!Array.isArray(opts.labels) || opts.labels.length === 0) return;
  for (const item of opts.labels) {
    let pt: [number, number];
    if (typeof item.target === 'string') {
      const key = item.target.trim().toLowerCase();
      const found =
        anchors[key] ??
        Object.entries(anchors).find(([k]) => k.includes(key) || key.includes(k))?.[1];
      if (!found) continue;
      pt = found;
    } else {
      const n = normalizePoint(item.target);
      pt = [n.x, n.y];
    }

    const side = item.side ?? (pt[0] <= cx ? 'left' : 'right');
    const elbowX = side === 'left' ? cx - 104 * s : cx + 104 * s;
    const lx = side === 'left' ? cx - 114 * s : cx + 114 * s;
    drawTextbookCallout(d, pt[0], pt[1], elbowX, lx, pt[1], item.text, {
      show: true,
      color: item.color ?? pal.highlightStroke,
      sublabel: item.sublabel,
    });
  }
}
