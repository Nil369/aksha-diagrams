import type { AkshaDiagram } from '../../core/canvas.js';
import { addLinePattern, addLinearGradient, drawFigureHeader } from '../../core/svgDefs.js';
import { scopeSvgIds } from '../../core/svgFragment.js';
import { getBioPalette, shouldShowDefaultLabels } from '../bioTheme.js';
import { renderAnatomyLabels } from './labeling.js';
import { getAnatomySvgAsset } from './packs/index.js';
import type {
  AnatomyAssetEntry,
  AnatomyViewSpec,
  ExtendedAnatomyOptions,
  RawAnatomySvgAsset,
} from './types.js';

function isFullBleedWhiteBg(tag: string, attrs: Record<string, string>, vb: [number, number, number, number]): boolean {
  const fill = (attrs.fill ?? '').trim().toLowerCase();
  const styleFill = attrs.style?.match(/fill:\s*([^;]+)/i)?.[1]?.trim().toLowerCase();
  const effectiveFill = fill || styleFill || '';
  if (effectiveFill !== '#fff' && effectiveFill !== '#ffffff' && effectiveFill !== 'white') {
    return false;
  }
  if (tag === 'rect') {
    const w = Number(attrs.width);
    const h = Number(attrs.height);
    return Number.isFinite(w) && Number.isFinite(h) && w >= vb[2] * 0.9 && h >= vb[3] * 0.9;
  }
  if (tag === 'path') {
    const d = (attrs.d ?? '').trim();
    // Matches simple full-canvas background rectangle paths like `M0 0h810.4v434.6H0z`
    return /^M\s*0[\s,]+0\s*[hH]\s*[\d.]+\s*[vV]\s*[\d.]+\s*[hH]\s*0\s*[zZ]?$/.test(d);
  }
  return false;
}

function remapToBlueprintColor(color: string, role: 'fill' | 'stroke'): string {
  const c = color.trim().toLowerCase();
  if (!c || c === 'none' || c === 'transparent' || c.startsWith('url(')) return color;
  if (c === '#fff' || c === '#ffffff' || c === 'white') {
    return role === 'stroke' ? '#e0f2fe' : 'rgba(186, 230, 253, 0.22)';
  }
  if (c === '#000' || c === '#000000' || c === 'black' || c === '#231f20' || c === '#333' || c === '#333333') {
    return role === 'stroke' ? '#bae6fd' : 'rgba(56, 189, 248, 0.35)';
  }
  return role === 'stroke' ? '#7dd3fc' : 'rgba(56, 189, 248, 0.28)';
}

function ensureAnatomyCss(d: AkshaDiagram): void {
  if (d.state._anatomyCssInjected) return;
  d.state._anatomyCssInjected = true;
  const doc = d.getDocument();
  const styleEl = doc.createElementNS('http://www.w3.org/2000/svg', 'style');
  styleEl.textContent = [
    '.ad-anatomy-target { cursor: pointer; transition: opacity 140ms ease, transform 140ms ease; }',
    '.ad-anatomy-target:hover .ad-anatomy-hit { fill: rgba(245, 158, 11, 0.22); stroke: #f59e0b; stroke-width: 1.5; }',
    '.ad-anatomy-callout { cursor: pointer; transition: opacity 140ms ease; }',
    '.ad-anatomy-callout:hover { opacity: 1 !important; }',
    '.ad-anatomy-callout:hover path { stroke-width: 2.2 !important; }',
  ].join(' ');
  d.addDef(styleEl);
}

export function resolveAssetBox(
  asset: RawAnatomySvgAsset,
  opts: ExtendedAnatomyOptions,
  viewSpec: AnatomyViewSpec
): [number, number, number, number] {
  const baseBox =
    opts.trimWhitespace === false
      ? asset.viewBox
      : asset.contentBox ?? asset.viewBox;

  if (opts.zoomRegion) {
    const q = opts.zoomRegion.trim().toLowerCase();
    const match = viewSpec.structures.find(
      (s) => s.id.toLowerCase() === q || s.name.toLowerCase().includes(q)
    );
    if (match) {
      const zw = baseBox[2] * 0.48;
      const zh = baseBox[3] * 0.48;
      const cx = baseBox[0] + match.x * baseBox[2];
      const cy = baseBox[1] + match.y * baseBox[3];
      const zx = Math.max(baseBox[0], Math.min(baseBox[0] + baseBox[2] - zw, cx - zw / 2));
      const zy = Math.max(baseBox[1], Math.min(baseBox[1] + baseBox[3] - zh, cy - zh / 2));
      return [zx, zy, zw, zh];
    }
  }
  return baseBox;
}

/**
 * Computes generous target layout box inside `AkshaDiagram` preserving aspect ratio
 * while leaving crisp gutters for collision-avoided textbook callouts or legend panels.
 */
export function computeAnatomyStageBox(
  d: AkshaDiagram,
  sourceAspect: number,
  opts: ExtendedAnatomyOptions,
  hasStructures: boolean
): { x: number; y: number; w: number; h: number } {
  const showLabels = shouldShowDefaultLabels(opts) && hasStructures;
  const labelMode = opts.labelMode ?? (opts.numberMarkers ? 'numbered' : 'callout');
  const hasCalloutGutters =
    showLabels && (labelMode === 'callout' || labelMode === 'both' || labelMode === 'internal');
  const hasLegendPanel =
    showLabels && (opts.legend === true || labelMode === 'numbered' || labelMode === 'legend');

  const topMargin = 46;
  const bottomMargin = opts.attribution === false ? 18 : 26;

  let leftGutter = d.padding;
  let rightGutter = d.padding;

  if (hasCalloutGutters) {
    const gutter = Math.min(185, Math.max(126, d.width * 0.24));
    leftGutter = gutter;
    rightGutter = hasLegendPanel ? Math.max(gutter, Math.min(240, d.width * 0.28)) : gutter;
  } else if (hasLegendPanel) {
    leftGutter = Math.max(24, d.padding);
    rightGutter = Math.min(250, Math.max(190, d.width * 0.30));
  }

  const availW = Math.max(120, d.width - leftGutter - rightGutter);
  const availH = Math.max(120, d.height - topMargin - bottomMargin);

  let w: number;
  let h: number;
  if (availW / availH > sourceAspect) {
    h = availH;
    w = h * sourceAspect;
  } else {
    w = availW;
    h = w / Math.max(0.1, sourceAspect);
  }

  const scaleMult = opts.scale ?? 1;
  w *= scaleMult;
  h *= scaleMult;

  const cx = opts.cx ?? leftGutter + availW / 2;
  const cy = opts.cy ?? topMargin + availH / 2;

  return {
    x: cx - w / 2,
    y: cy - h / 2,
    w,
    h,
  };
}

/**
 * Renders an entry from the Aksha Anatomical Atlas Manifest using either a bundled
 * high-resolution vector SVG asset or a procedural medical textbook plate, with full
 * labeling, highlighting, layer filtering, theme adaptation, and attribution.
 */
export function renderAnatomyEntry(
  d: AkshaDiagram,
  entry: AnatomyAssetEntry,
  opts: ExtendedAnatomyOptions = {}
): void {
  const requestedView = (opts.view ?? entry.defaultView).toLowerCase().trim();
  const viewSpec =
    entry.views[requestedView] ??
    Object.entries(entry.views).find(([k]) => k.toLowerCase() === requestedView)?.[1] ??
    entry.views[entry.defaultView] ??
    Object.values(entry.views)[0];

  if (!viewSpec) return;

  const pal = getBioPalette(d);
  ensureAnatomyCss(d);

  const classes = [
    'ad-anatomy-root',
    `ad-bio-${entry.id}`,
    ...(entry.id === 'female-reproductive-system'
      ? ['ad-bio-reproductive', 'ad-bio-female']
      : entry.id === 'male-reproductive-system'
        ? ['ad-bio-reproductive', 'ad-bio-male']
        : [`ad-bio-${entry.system}`]),
    `ad-bio-system-${entry.system}`,
    `ad-bio-view-${viewSpec.view}`,
  ];
  if (entry.id === 'human-heart') {
    classes.push('ad-bio-heart');
    if (viewSpec.view === 'external' || viewSpec.view === 'anterior' || opts.chambers === false) {
      classes.push('ad-bio-heart-external');
    }
  } else if (entry.id === 'human-muscular-system' && (viewSpec.view === 'posterior' || viewSpec.view === 'back')) {
    classes.push('ad-bio-muscular-posterior');
  } else if (entry.id === 'human-brain') {
    classes.push('ad-bio-brain');
    if (viewSpec.view === 'lobes') classes.push('ad-bio-brain-lobes');
  }
  const className = Array.from(new Set(classes)).join(' ');

  // If this view is a procedural textbook plate (e.g. male-reproductive sagittal, long-bone, etc.)
  if (viewSpec.procedural && !viewSpec.assetKey) {
    const rootG = d.pushGroup({ className });
    rootG.setAttribute('data-anatomy-id', entry.id);
    rootG.setAttribute('data-anatomy-system', entry.system);
    rootG.setAttribute('data-anatomy-view', viewSpec.view);
    rootG.setAttribute('data-anatomy-views', Object.keys(entry.views).join(','));

    viewSpec.procedural(d, opts);

    if (opts.attribution !== false && viewSpec.source) {
      d.text(d.width - 12, d.height - 8, `${viewSpec.source.attribution}`, {
        fontSize: 8.2,
        anchor: 'end',
        fill: d.theme.muted,
        opacity: 0.78,
      });
    }
    d.popGroup();
    return;
  }

  const asset = viewSpec.assetKey ? getAnatomySvgAsset(viewSpec.assetKey) : undefined;
  if (!asset) {
    if (viewSpec.procedural) {
      viewSpec.procedural(d, opts);
    }
    return;
  }

  const box = resolveAssetBox(asset, opts, viewSpec);
  const [vx, vy, vw, vh] = box;
  const stage = computeAnatomyStageBox(d, vw / Math.max(1, vh), opts, viewSpec.structures.length > 0);
  const scaleX = stage.w / Math.max(1, vw);
  const scaleY = stage.h / Math.max(1, vh);
  const uniformScale = Math.min(scaleX, scaleY);

  const isBlueprint = opts.style === 'blueprint' || d.theme.name === 'blueprint';
  const isSchematic = opts.detail === 'schematic';
  const hasHighlight = Boolean(opts.highlight && opts.highlight.length > 0);

  const rootG = d.pushGroup({ className });
  rootG.setAttribute('data-anatomy-id', entry.id);
  rootG.setAttribute('data-anatomy-system', entry.system);
  rootG.setAttribute('data-anatomy-view', viewSpec.view);
  rootG.setAttribute('data-anatomy-views', Object.keys(entry.views).join(','));

  drawFigureHeader(
    d,
    opts.title ?? `${entry.title}${viewSpec.label ? ` (${viewSpec.label})` : ''}`,
    entry.subtitle
  );

  // Subtle textbook plate halo with linearGradient backing so medical artwork separates cleanly
  const plateBgGrad = addLinearGradient(d, `anat-stage-${entry.system}-${d.theme.name}`, [
    { offset: '0%', color: pal.silhouetteFill, opacity: d.theme.name === 'dark' ? 0.14 : 0.22 },
    { offset: '100%', color: pal.paperBg, opacity: d.theme.name === 'dark' ? 0.06 : 0.04 },
  ]);
  if (!isBlueprint) {
    d.rect(stage.x - 10, stage.y - 8, stage.w + 20, stage.h + 16, {
      rx: 12,
      fill: plateBgGrad,
      stroke: d.theme.name === 'dark' ? 'rgba(148, 163, 184, 0.22)' : pal.silhouetteStroke,
      strokeWidth: 0.9,
      opacity: d.theme.name === 'dark' ? 0.85 : 0.35,
    });
    if (entry.system === 'muscular') {
      const muscPat = addLinePattern(d, `anat-musc-grid-${d.theme.name}`, pal.muscleStroke, {
        spacing: 14,
        angle: 45,
        strokeWidth: 0.6,
        opacity: 0.08,
      });
      d.rect(stage.x - 10, stage.y - 8, stage.w + 20, stage.h + 16, {
        rx: 12,
        fill: muscPat,
        stroke: 'none',
      });
    }
  }

  // Clip embedded asset to resolved contentBox when zooming or trimming
  const clipId = d.nextId('anat-clip');
  const doc = d.getDocument();
  const clipEl = doc.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
  clipEl.setAttribute('id', clipId);
  const clipRect = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
  clipRect.setAttribute('x', stage.x.toFixed(1));
  clipRect.setAttribute('y', stage.y.toFixed(1));
  clipRect.setAttribute('width', stage.w.toFixed(1));
  clipRect.setAttribute('height', stage.h.toFixed(1));
  clipEl.appendChild(clipRect);
  d.addDef(clipEl);

  const artWrapper = d.pushGroup({
    className: 'ad-anatomy-artwork-clip',
  });
  artWrapper.setAttribute('clip-path', `url(#${clipId})`);

  const gEl = d.pushGroup({
    className: 'ad-anatomy-artwork',
    transform: `translate(${stage.x.toFixed(2)}, ${stage.y.toFixed(2)}) scale(${uniformScale.toFixed(4)}) translate(${(-vx).toFixed(2)}, ${(-vy).toFixed(2)})`,
    opacity: hasHighlight ? 0.86 : 1,
  });

  const scopedMarkup = scopeSvgIds(asset.markup, (raw) => d.nextId(`anat-${raw}`));

  d.appendMarkup(scopedMarkup, gEl, (tag, attrs) => {
    if (tag === 'a' || tag === 'title' || tag === 'desc' || tag === 'script') return null;
    if (isFullBleedWhiteBg(tag, attrs, asset.viewBox)) return null;

    const next: Record<string, string> = { ...attrs };
    if (isBlueprint || isSchematic) {
      if (next.fill && next.fill !== 'none') {
        next.fill = isBlueprint
          ? remapToBlueprintColor(next.fill, 'fill')
          : 'rgba(148, 163, 184, 0.12)';
      }
      if (next.stroke && next.stroke !== 'none') {
        next.stroke = isBlueprint ? remapToBlueprintColor(next.stroke, 'stroke') : pal.ink;
      } else if (isSchematic && (tag === 'path' || tag === 'circle' || tag === 'ellipse' || tag === 'polygon')) {
        next.stroke = pal.inkMuted;
        next['stroke-width'] = next['stroke-width'] ?? '0.8';
      }
      if (next.style) {
        next.style = next.style
          .replace(/fill:\s*([^;]+)/gi, (_, val) =>
            `fill:${isBlueprint ? remapToBlueprintColor(val, 'fill') : 'rgba(148,163,184,0.12)'}`
          )
          .replace(/stroke:\s*([^;]+)/gi, (_, val) =>
            `stroke:${isBlueprint ? remapToBlueprintColor(val, 'stroke') : pal.ink}`
          );
      }
    }
    return next;
  });

  d.popGroup(); // artwork
  d.popGroup(); // clip wrapper

  // Render anatomical labeling, numbered markers, collision-avoided callouts, and interactive targets
  if (viewSpec.structures.length > 0) {
    renderAnatomyLabels(d, viewSpec.structures, stage, pal, opts);
  }

  // Attribution footer (required for CC-BY / helpful for all sources)
  if (opts.attribution !== false) {
    const src = viewSpec.source ?? asset.source;
    d.text(d.width - 12, d.height - 8, `Source: ${src.attribution}`, {
      fontSize: 8.2,
      anchor: 'end',
      fill: d.theme.muted,
      opacity: 0.78,
    });
  }

  d.popGroup(); // rootG
}
