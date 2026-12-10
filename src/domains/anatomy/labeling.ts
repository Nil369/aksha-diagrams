import type { AkshaDiagram } from '../../core/canvas.js';
import { normalizePoint } from '../../core/canvas.js';
import type { BioThemePalette } from '../bioTheme.js';
import { isRegionHighlighted, shouldShowDefaultLabels } from '../bioTheme.js';
import type {
  AnatomyLabelMode,
  AnatomyStructureAnchor,
  AnatomyTerminology,
  ExtendedAnatomyOptions,
} from './types.js';

export interface ResolvedAnchorPoint {
  structure: AnatomyStructureAnchor;
  px: number;
  py: number;
  side: 'left' | 'right';
  labelText: string;
  sublabelText?: string;
  color: string;
  highlighted: boolean;
  dimmed: boolean;
}

/**
 * Formats an anatomical structure label according to the requested terminology mode.
 */
export function formatStructureLabel(
  s: AnatomyStructureAnchor,
  terminology: AnatomyTerminology = 'common'
): { text: string; sublabel?: string } {
  if (terminology === 'scientific' && s.scientificName) {
    return { text: s.scientificName, sublabel: s.name !== s.scientificName ? s.name : undefined };
  }
  if (terminology === 'both' && s.scientificName && s.scientificName !== s.name) {
    return { text: s.name, sublabel: s.scientificName };
  }
  return { text: s.name, sublabel: undefined };
}

/**
 * 1D vertical collision-avoidance solver for left/right anatomical callouts.
 * Guarantees at least `minGap` spacing between adjacent labels within `[minY, maxY]`.
 */
export function resolveVerticalCollisions(
  items: Array<{ idealY: number; minGap: number }>,
  minY: number,
  maxY: number
): number[] {
  if (items.length === 0) return [];
  const ys = items.map((it) => Math.max(minY, Math.min(maxY, it.idealY)));

  // Forward pass: push overlapping labels downward
  for (let i = 1; i < ys.length; i++) {
    const gap = Math.max(items[i - 1].minGap, items[i].minGap);
    if (ys[i] < ys[i - 1] + gap) {
      ys[i] = ys[i - 1] + gap;
    }
  }

  // Clamp bottom and push upward if overflowed
  if (ys[ys.length - 1] > maxY) {
    ys[ys.length - 1] = maxY;
    for (let i = ys.length - 2; i >= 0; i--) {
      const gap = Math.max(items[i].minGap, items[i + 1].minGap);
      if (ys[i] > ys[i + 1] - gap) {
        ys[i] = ys[i + 1] - gap;
      }
    }
  }

  // Final safety clamp if there are more items than vertical budget
  for (let i = 0; i < ys.length; i++) {
    ys[i] = Math.max(minY, Math.min(maxY, ys[i]));
  }
  return ys;
}

/**
 * Renders an anatomical labeling overlay (elbowed textbook callouts with collision avoidance,
 * numbered circular markers, interactive target hotspots, and/or legend panels).
 */
export function renderAnatomyLabels(
  d: AkshaDiagram,
  structures: AnatomyStructureAnchor[],
  box: { x: number; y: number; w: number; h: number },
  pal: BioThemePalette,
  opts: ExtendedAnatomyOptions
): void {
  const showDefault = shouldShowDefaultLabels(opts);
  const labelMode: AnatomyLabelMode =
    opts.labelMode ?? (opts.numberMarkers ? 'numbered' : 'callout');
  const terminology: AnatomyTerminology = opts.terminology ?? 'common';
  const hasHighlight = Boolean(opts.highlight && opts.highlight.length > 0);
  const activeLayers = opts.layers ? new Set(opts.layers.map((l) => l.toLowerCase())) : null;
  const hiddenLayers = opts.hideLayers ? new Set(opts.hideLayers.map((l) => l.toLowerCase())) : null;

  const visibleStructures = structures.filter((s) => {
    const layer = (s.layer ?? 'default').toLowerCase();
    if (activeLayers && !activeLayers.has(layer)) return false;
    if (hiddenLayers && hiddenLayers.has(layer)) return false;
    return true;
  });

  const centerX = box.x + box.w / 2;
  const haloCol = d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg;

  const resolved: ResolvedAnchorPoint[] = visibleStructures.map((s, idx) => {
    const px = box.x + s.x * box.w;
    const py = box.y + s.y * box.h;
    const side: 'left' | 'right' = s.side ?? (px <= centerX ? 'left' : 'right');
    const fmt = formatStructureLabel(s, terminology);
    const highlighted =
      isRegionHighlighted(opts.highlight, s.id) ||
      isRegionHighlighted(opts.highlight, s.name) ||
      (s.scientificName ? isRegionHighlighted(opts.highlight, s.scientificName) : false);
    const dimmed = hasHighlight && !highlighted;
    return {
      structure: { ...s, number: s.number ?? idx + 1 },
      px,
      py,
      side,
      labelText: fmt.text,
      sublabelText: fmt.sublabel,
      color: highlighted ? pal.highlightStroke : s.color ?? pal.inkMuted,
      highlighted,
      dimmed,
    };
  });

  // Always render interactive hotspot targets (invisible or subtle dot in unlabelled mode,
  // crisp anchor dot or numbered badge in labelled mode) so interactive inspection works even in exam mode!
  const targetLayer = d.pushGroup({ className: 'ad-anatomy-hotspots' });
  for (const item of resolved) {
    const g = d.pushGroup({
      className: `ad-anatomy-target ad-bio-region ad-region-${item.structure.id}${
        item.highlighted ? ' is-highlighted' : item.dimmed ? ' is-dimmed' : ''
      }`,
    });
    g.setAttribute('data-structure-id', item.structure.id);
    g.setAttribute('data-label', item.structure.name);
    if (item.structure.scientificName) {
      g.setAttribute('data-scientific', item.structure.scientificName);
    }
    if (item.structure.description) {
      g.setAttribute('data-description', item.structure.description);
    }
    if (item.structure.layer) {
      g.setAttribute('data-layer', item.structure.layer);
    }

    // Highlight halo ring when highlighted
    if (item.highlighted) {
      d.circle(item.px, item.py, 11, {
        fill: pal.highlightGlow,
        stroke: pal.highlightStroke,
        strokeWidth: 1.8,
        className: 'ad-anatomy-highlight-ring',
      });
    }

    // Generous transparent hit-target for hover/click interactivity
    d.circle(item.px, item.py, 11, {
      fill: 'rgba(0,0,0,0.001)',
      stroke: 'none',
      className: 'ad-anatomy-hit',
    });

    if (showDefault && (labelMode === 'numbered' || labelMode === 'both')) {
      const badgeR = 8.5;
      d.circle(item.px, item.py, badgeR, {
        fill: item.highlighted ? pal.highlightStroke : haloCol,
        stroke: item.highlighted ? d.theme.fg : item.color,
        strokeWidth: 1.5,
        opacity: item.dimmed ? 0.45 : 0.96,
      });
      d.text(item.px, item.py + 0.5, String(item.structure.number), {
        fontSize: 8.8,
        weight: 700,
        fill: item.highlighted ? '#0f172a' : d.theme.fg,
        baseline: 'central',
      });
    } else if (showDefault || item.highlighted) {
      d.circle(item.px, item.py, item.highlighted ? 4.2 : 3.2, {
        fill: haloCol,
        stroke: item.color,
        strokeWidth: item.highlighted ? 1.8 : 1.35,
        opacity: item.dimmed ? 0.35 : 0.95,
      });
      d.circle(item.px, item.py, item.highlighted ? 2.0 : 1.4, {
        fill: item.color,
        stroke: 'none',
        opacity: item.dimmed ? 0.35 : 1,
      });
    }
    d.popGroup();
  }
  d.popGroup();

  // Render collision-avoided textbook callout leader lines
  if (showDefault && (labelMode === 'callout' || labelMode === 'both' || labelMode === 'internal')) {
    const leftItems = resolved
      .filter((r) => r.side === 'left')
      .sort((a, b) => a.py - b.py);
    const rightItems = resolved
      .filter((r) => r.side === 'right')
      .sort((a, b) => a.py - b.py);

    const topY = Math.max(48, box.y + 8);
    const bottomY = Math.min(d.height - 28, box.y + box.h - 4);
    const leftElbowX = Math.max(122, box.x - 10);
    const leftLabelX = Math.max(114, box.x - 18);
    const rightElbowX = Math.min(d.width - 122, box.x + box.w + 10);
    const rightLabelX = Math.min(d.width - 114, box.x + box.w + 18);

    const drawSide = (items: ResolvedAnchorPoint[], elbowX: number, labelX: number, side: 'left' | 'right') => {
      if (items.length === 0) return;
      const ys = resolveVerticalCollisions(
        items.map((it) => ({
          idealY: it.py,
          minGap: it.sublabelText ? 26 : 19,
        })),
        topY,
        bottomY
      );

      items.forEach((item, idx) => {
        const ly = ys[idx];
        const cg = d.pushGroup({
          className: `ad-anatomy-callout ad-bio-region ad-region-${item.structure.id}${
            item.highlighted ? ' is-highlighted' : item.dimmed ? ' is-dimmed' : ''
          }`,
        });
        cg.setAttribute('data-structure-id', item.structure.id);
        cg.setAttribute('data-label', item.structure.name);
        if (item.structure.scientificName) {
          cg.setAttribute('data-scientific', item.structure.scientificName);
        }
        if (item.structure.description) {
          cg.setAttribute('data-description', item.structure.description);
        }

        const opacity = item.dimmed ? 0.35 : 0.94;
        const leaderPath = `M ${item.px.toFixed(1)} ${item.py.toFixed(1)} L ${elbowX.toFixed(1)} ${ly.toFixed(1)} L ${labelX.toFixed(1)} ${ly.toFixed(1)}`;
        d.path(leaderPath, {
          stroke: item.color,
          strokeWidth: item.highlighted ? 1.7 : 1.05,
          fill: 'none',
          opacity,
        });

        const anchor = side === 'left' ? 'end' : 'start';
        const tx = labelX + (side === 'left' ? -5 : 5);
        const prefix = labelMode === 'both' ? `${item.structure.number}. ` : '';
        const fs = d.width >= 760 ? 11.2 : 10.2;
        d.smartText(tx, item.sublabelText ? ly - 4.5 : ly, `${prefix}${item.labelText}`, {
          fontSize: fs,
          anchor,
          fill: item.highlighted ? pal.highlightStroke : d.theme.fg,
          weight: item.highlighted ? 700 : 600,
          opacity,
        });
        if (item.sublabelText) {
          d.text(tx, ly + 7.5, item.sublabelText, {
            fontSize: fs - 1.7,
            anchor,
            fill: d.theme.muted,
            italic: true,
            opacity,
          });
        }
        d.popGroup();
      });
    };

    const calloutLayer = d.pushGroup({ className: 'ad-anatomy-callouts' });
    drawSide(leftItems, leftElbowX, leftLabelX, 'left');
    drawSide(rightItems, rightElbowX, rightLabelX, 'right');
    d.popGroup();
    void targetLayer;
  }

  // Render Legend Panel for numbered / legend mode (or when opts.legend === true)
  const showLegend =
    showDefault && (opts.legend === true || labelMode === 'numbered' || labelMode === 'legend');
  if (showLegend && resolved.length > 0) {
    const panelW = Math.min(230, Math.max(170, d.width * 0.27));
    const panelX = d.width - panelW - 14;
    const panelY = 48;
    const lineH = 17;
    const maxItems = Math.min(resolved.length, Math.floor((d.height - panelY - 34) / lineH));
    const panelH = maxItems * lineH + 26;

    const lg = d.pushGroup({ className: 'ad-anatomy-legend' });
    d.rect(panelX, panelY, panelW, panelH, {
      rx: 8,
      fill: d.theme.surface,
      stroke: d.theme.border,
      strokeWidth: 1.1,
      opacity: 0.94,
    });
    d.text(panelX + 10, panelY + 15, 'Anatomical Key', {
      fontSize: 10.5,
      weight: 700,
      anchor: 'start',
      fill: d.theme.fg,
    });
    for (let i = 0; i < maxItems; i++) {
      const item = resolved[i];
      const ry = panelY + 32 + i * lineH;
      d.circle(panelX + 15, ry - 1, 6, {
        fill: item.highlighted ? pal.highlightStroke : pal.inkMuted,
        opacity: item.dimmed ? 0.35 : 0.2,
      });
      d.text(panelX + 15, ry - 1, String(item.structure.number), {
        fontSize: 8.2,
        weight: 700,
        fill: item.highlighted ? pal.highlightStroke : d.theme.fg,
        baseline: 'central',
      });
      d.text(panelX + 26, ry, item.labelText, {
        fontSize: 9.6,
        anchor: 'start',
        fill: item.highlighted ? pal.highlightStroke : d.theme.fg,
        weight: item.highlighted ? 700 : 500,
        opacity: item.dimmed ? 0.45 : 1,
      });
    }
    d.popGroup();
  }

  // Preserve custom user-supplied labels array (`opts.labels: AnatomyLabelSpec[]`)
  if (Array.isArray(opts.labels) && opts.labels.length > 0) {
    const customLayer = d.pushGroup({ className: 'ad-anatomy-custom-labels' });
    for (const custom of opts.labels) {
      let pt: [number, number] | null = null;
      if (typeof custom.target === 'string') {
        const q = custom.target.trim().toLowerCase();
        const found = resolved.find(
          (r) =>
            r.structure.id.toLowerCase() === q ||
            r.structure.name.toLowerCase().includes(q) ||
            q.includes(r.structure.id.toLowerCase())
        );
        if (found) pt = [found.px, found.py];
      } else {
        const n = normalizePoint(custom.target);
        pt = [n.x, n.y];
      }
      if (!pt) continue;
      const side = custom.side ?? (pt[0] <= centerX ? 'left' : 'right');
      const elbowX = side === 'left' ? Math.max(122, box.x - 10) : Math.min(d.width - 122, box.x + box.w + 10);
      const lx = side === 'left' ? Math.max(114, box.x - 18) : Math.min(d.width - 114, box.x + box.w + 18);
      const col = custom.color ?? pal.highlightStroke;
      d.path(`M ${pt[0].toFixed(1)} ${pt[1].toFixed(1)} L ${elbowX.toFixed(1)} ${pt[1].toFixed(1)} L ${lx.toFixed(1)} ${pt[1].toFixed(1)}`, {
        stroke: col,
        strokeWidth: 1.4,
        fill: 'none',
      });
      d.circle(pt[0], pt[1], 3.5, { fill: haloCol, stroke: col, strokeWidth: 1.5 });
      d.smartText(lx + (side === 'left' ? -5 : 5), custom.sublabel ? pt[1] - 4 : pt[1], custom.text, {
        fontSize: 10.6,
        anchor: side === 'left' ? 'end' : 'start',
        fill: d.theme.fg,
        weight: 700,
      });
      if (custom.sublabel) {
        d.text(lx + (side === 'left' ? -5 : 5), pt[1] + 8, custom.sublabel, {
          fontSize: 9,
          anchor: side === 'left' ? 'end' : 'start',
          fill: d.theme.muted,
          italic: true,
        });
      }
    }
    d.popGroup();
    void customLayer;
  }
}
