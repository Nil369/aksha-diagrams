import OCL from 'openchemlib';
import { AkshaDiagram, normalizePoint } from '../core/canvas.js';
import type { PointInput } from '../types.js';

function getMoleculeClass(): typeof OCL.Molecule {
  const anyOcl = OCL as unknown as {
    Molecule?: typeof OCL.Molecule;
    default?: { Molecule?: typeof OCL.Molecule };
  };
  return anyOcl.Molecule ?? anyOcl.default?.Molecule ?? OCL.Molecule;
}

export interface MoleculeOptions {
  x?: number;
  y?: number;
  scale?: number;
  label?: string;
  width?: number;
  height?: number;
  atomColors?: boolean;
}

/**
 * Converts a SMILES string via OpenChemLib directly into crisp, theme-aware SVG
 * vectors positioned at (x, y) with optional chemical label below.
 */
export function drawMolecule(
  d: AkshaDiagram,
  smiles: string,
  x = d.width / 2,
  y = d.height / 2,
  scale = 1,
  label?: string,
  opts: MoleculeOptions = {}
): void {
  const Molecule = getMoleculeClass();
  let mol: ReturnType<typeof Molecule.fromSmiles>;
  try {
    mol = Molecule.fromSmiles(smiles);
  } catch {
    d.group({ className: 'ad-chem-molecule ad-chem-molecule-fallback' }, () => {
      d.rect(x - 75, y - 28, 150, 56, { rx: 8, fill: d.theme.surface, stroke: d.theme.border, strokeWidth: 1.5, dash: '4 3' });
      d.text(x, y - 6, label ?? smiles, { fontSize: 12, weight: 600, fill: d.theme.fg });
      d.text(x, y + 12, 'Structure fallback', { fontSize: 10, fill: d.theme.muted });
    });
    return;
  }
  const boxW = opts.width ?? 220;
  const boxH = opts.height ?? 160;
  const molId = d.nextId('mol');

  const rawSvg = mol.toSVG(boxW, boxH, molId, {
    autoCrop: true,
    autoCropMargin: 6,
    suppressChiralText: true,
    suppressESR: true,
    noStereoProblem: true,
    noImplicitAtomLabelColors: opts.atomColors === false,
  });

  const vbMatch = rawSvg.match(/viewBox="([^"]+)"/);
  const vb = vbMatch ? vbMatch[1].trim().split(/\s+/).map(Number) : [0, 0, boxW, boxH];
  const [vx, vy, vw, vh] = [vb[0] || 0, vb[1] || 0, vb[2] || boxW, vb[3] || boxH];

  const innerMatch = rawSvg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  let inner = innerMatch ? innerMatch[1] : '';
  // Strip embedded <style> block so inline presentation attributes remain clean & scoped
  inner = inner.replace(/<style[\s\S]*?<\/style>/gi, '');

  const finalScale = opts.scale ?? scale ?? 1;
  const tx = x - (vw * finalScale) / 2;
  const ty = y - (vh * finalScale) / 2;

  const groupEl = d.pushGroup({
    className: 'ad-chem-molecule',
    transform: `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${finalScale}) translate(${-vx}, ${-vy})`,
  });

  d.appendMarkup(inner, groupEl, (tag, attrs) => {
    // Strip invisible OCL interaction hit targets
    if (attrs.class === 'event' || attrs.opacity === '0') {
      return null;
    }

    const next: Record<string, string> = { ...attrs };
    delete next.id;

    // Normalize black carbon/bond strokes & fills to theme foreground (`currentColor`)
    if (next.stroke === 'rgb(0,0,0)' || next.stroke === '#000000' || next.stroke === 'black') {
      next.stroke = d.theme.fg;
    }
    if (next.fill === 'rgb(0,0,0)' || next.fill === '#000000' || next.fill === 'black') {
      next.fill = d.theme.fg;
    }

    // Lighten heteroatom colors slightly on dark/blueprint backgrounds for readability
    if (d.theme.name === 'dark' || d.theme.name === 'blueprint') {
      if (next.fill === 'rgb(255,13,13)') next.fill = '#fb7185'; // Oxygen
      if (next.fill === 'rgb(48,80,248)') next.fill = '#60a5fa'; // Nitrogen
      if (next.fill === 'rgb(255,255,48)') next.fill = '#fde047'; // Sulfur
      if (next.fill === 'rgb(31,240,31)') next.fill = '#4ade80'; // Chlorine
    }

    if (tag === 'line') {
      next['stroke-linecap'] = 'round';
    } else if (tag === 'polygon') {
      next['stroke-linejoin'] = 'round';
    } else if (tag === 'text') {
      next['font-family'] = d.theme.fontFamily;
      next['font-weight'] = '600';
    }

    return next;
  });

  d.popGroup();

  const finalLabel = label ?? opts.label;
  if (finalLabel) {
    d.smartText(x, y + (vh * finalScale) / 2 + 18, finalLabel, {
      fontSize: 13,
      fill: d.theme.fg,
      weight: 500,
    });
  }
}

export interface ReactionArrowOptions {
  top?: string;
  bottom?: string;
  reversible?: boolean;
  color?: string;
  headSize?: number;
}

export function drawReactionArrow(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: ReactionArrowOptions = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const color = opts.color ?? d.theme.fg;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  d.group({ className: 'ad-chem-reaction-arrow' }, () => {
    if (opts.reversible) {
      const gap = 3.5;
      const topMarker = d.ensureArrowMarker(color, opts.headSize ?? 7, 'fishhook');
      const botMarker = d.ensureArrowMarker(color, opts.headSize ?? 7, 'fishhook');

      d.el('line', {
        x1: p1.x + nx * -gap,
        y1: p1.y + ny * -gap,
        x2: p2.x + nx * -gap,
        y2: p2.y + ny * -gap,
        stroke: color,
        'stroke-width': 1.8,
        'marker-end': `url(#${topMarker})`,
      });
      d.el('line', {
        x1: p2.x + nx * gap,
        y1: p2.y + ny * gap,
        x2: p1.x + nx * gap,
        y2: p1.y + ny * gap,
        stroke: color,
        'stroke-width': 1.8,
        'marker-end': `url(#${botMarker})`,
      });
    } else {
      d.arrow(p1, p2, {
        stroke: color,
        strokeWidth: 2,
        headSize: opts.headSize ?? 8,
      });
    }

    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    if (opts.top) {
      d.smartText(mx - nx * 16, my - ny * 16, opts.top, {
        fontSize: 12.5,
        fill: color,
      });
    }
    if (opts.bottom) {
      d.smartText(mx + nx * 16, my + ny * 16, opts.bottom, {
        fontSize: 12,
        fill: d.theme.muted,
      });
    }
  });
}

export interface ElectronArrowOptions {
  bend?: number;
  doubleHead?: boolean;
  color?: string;
}

/**
 * Draws a curved organic reaction mechanism electron-pushing arrow.
 */
export function drawElectronArrow(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: ElectronArrowOptions = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const bend = opts.bend ?? 0.35;
  const cx = (p1.x + p2.x) / 2 + nx * (len * bend);
  const cy = (p1.y + p2.y) / 2 + ny * (len * bend);

  const color = opts.color ?? d.theme.danger;
  const markerType = opts.doubleHead === false ? 'fishhook' : 'arrow';
  const markerId = d.ensureArrowMarker(color, 7, markerType);

  d.el('path', {
    d: `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    fill: 'none',
    stroke: color,
    'stroke-width': 1.8,
    'stroke-linecap': 'round',
    'marker-end': `url(#${markerId})`,
    className: 'ad-chem-electron-arrow',
  });
}

export * from './chemProfiles.js';
export * from './chemPhd.js';
export * from './chemExtra.js';
