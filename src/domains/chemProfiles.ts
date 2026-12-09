import type { AkshaDiagram } from '../core/canvas.js';

export type OrbitalType = 's' | 'p' | 'px' | 'py' | 'd' | 'sp' | 'sp2' | 'sp3';

export interface OrbitalOptions {
  type?: OrbitalType;
  scale?: number;
  label?: string;
  positiveColor?: string;
  negativeColor?: string;
}

/**
 * Draws an atomic/hybrid orbital wave-phase diagram (`s`, `p`, `px`, `py`, `d`, `sp`, `sp2`, or `sp3`).
 */
export function drawOrbital(
  d: AkshaDiagram,
  x = d.width / 2,
  y = d.height / 2,
  opts: OrbitalOptions = {}
): void {
  const type = opts.type ?? 'p';
  const s = opts.scale ?? 1;
  const pos = opts.positiveColor ?? '#2563eb';
  const neg = opts.negativeColor ?? '#ea580c';
  const r = 46 * s;

  const drawLobe = (angleRad: number, color: string, sign: string, len = r) => {
    const ux = Math.cos(angleRad);
    const uy = Math.sin(angleRad);
    const nx = -uy;
    const ny = ux;
    const tipX = x + ux * len * 1.15;
    const tipY = y + uy * len * 1.15;
    const w = len * 0.48;
    const c1x = x + ux * len * 0.68 + nx * w;
    const c1y = y + uy * len * 0.68 + ny * w;
    const c2x = x + ux * len * 0.68 - nx * w;
    const c2y = y + uy * len * 0.68 - ny * w;
    d.path(
      `M ${x} ${y} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${(tipX + nx * w * 0.45).toFixed(1)} ${(tipY + ny * w * 0.45).toFixed(1)}, ${tipX.toFixed(1)} ${tipY.toFixed(1)} C ${(tipX - nx * w * 0.45).toFixed(1)} ${(tipY - ny * w * 0.45).toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${x} ${y} Z`,
      { fill: color, opacity: 0.24, stroke: color, strokeWidth: 1.8 }
    );
    d.text(x + ux * len * 0.72, y + uy * len * 0.72, sign, { fontSize: 13, weight: 700, fill: color });
  };

  d.group({ className: `ad-chem-orbital ad-orbital-${type}` }, () => {
    d.line(x - r * 1.3, y, x + r * 1.3, y, { stroke: d.theme.muted, strokeWidth: 1, dash: '4 3' });
    d.line(x, y - r * 1.3, x, y + r * 1.3, { stroke: d.theme.muted, strokeWidth: 1, dash: '4 3' });

    if (type === 's') {
      d.circle(x, y, r * 0.85, { fill: pos, opacity: 0.22, stroke: pos, strokeWidth: 2 });
      d.text(x, y, '+', { fontSize: 16, weight: 700, fill: pos });
    } else if (type === 'px') {
      drawLobe(0, pos, '+');
      drawLobe(Math.PI, neg, '−');
    } else if (type === 'py' || type === 'p') {
      drawLobe(-Math.PI / 2, pos, '+');
      drawLobe(Math.PI / 2, neg, '−');
    } else if (type === 'd') {
      drawLobe(-Math.PI / 4, pos, '+');
      drawLobe((3 * Math.PI) / 4, pos, '+');
      drawLobe(Math.PI / 4, neg, '−');
      drawLobe((-3 * Math.PI) / 4, neg, '−');
    } else if (type === 'sp') {
      drawLobe(0, pos, '+', r * 1.15);
      drawLobe(Math.PI, pos, '+', r * 1.15);
    } else if (type === 'sp2') {
      for (const ang of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
        drawLobe(ang, pos, '+', r * 1.05);
      }
    } else {
      drawLobe(0, pos, '+', r * 1.15);
      drawLobe(Math.PI, neg, '−', r * 0.52);
    }

    d.circle(x, y, 3, { fill: d.theme.fg, stroke: 'none' });
    if (opts.label) {
      d.smartText(x, y + r * 1.45, opts.label, { fontSize: 12.5, weight: 600 });
    }
  });
}

export interface EnergyDiagramOptions {
  type?: 'exothermic' | 'endothermic';
  catalyst?: boolean;
  reactantsLabel?: string;
  productsLabel?: string;
  eaLabel?: string;
  dhLabel?: string;
  title?: string;
}

/**
 * Draws a reaction coordinate potential energy diagram with activation energy ($E_a$),
 * enthalpy change ($\Delta H$), and optional catalyzed pathway.
 */
export function drawEnergyDiagram(d: AkshaDiagram, opts: EnergyDiagramOptions = {}): void {
  const exo = (opts.type ?? 'exothermic') !== 'endothermic';
  const left = 64;
  const right = d.width - 36;
  const top = 42;
  const bottom = d.height - 46;
  const spanX = right - left;
  const spanY = bottom - top;

  const rY = exo ? top + spanY * 0.45 : top + spanY * 0.72;
  const pY = exo ? top + spanY * 0.78 : top + spanY * 0.42;
  const tsY = top + spanY * 0.12;
  const catY = top + spanY * 0.28;

  const x1 = left + spanX * 0.12;
  const x2 = left + spanX * 0.28;
  const xPeak = left + spanX * 0.5;
  const x3 = left + spanX * 0.74;
  const x4 = left + spanX * 0.92;

  d.group({ className: 'ad-chem-energy' }, () => {
    const axisMarker = d.ensureArrowMarker(d.theme.fg, 6, 'arrow');
    d.el('line', { x1: left, y1: bottom, x2: left, y2: top - 10, stroke: d.theme.fg, 'stroke-width': 1.8, 'marker-end': `url(#${axisMarker})` });
    d.el('line', { x1: left, y1: bottom, x2: right, y2: bottom, stroke: d.theme.fg, 'stroke-width': 1.8, 'marker-end': `url(#${axisMarker})` });

    d.smartText(left - 18, (top + bottom) / 2, 'Potential Energy', { fontSize: 12, rotate: -90, fill: d.theme.fg });
    d.smartText((left + right) / 2, bottom + 22, 'Reaction Coordinate', { fontSize: 12, fill: d.theme.fg });

    d.path(
      `M ${x1} ${rY} L ${x2} ${rY} C ${x2 + spanX * 0.08} ${rY}, ${xPeak - spanX * 0.09} ${tsY}, ${xPeak} ${tsY} C ${xPeak + spanX * 0.09} ${tsY}, ${x3 - spanX * 0.08} ${pY}, ${x3} ${pY} L ${x4} ${pY}`,
      { fill: 'none', stroke: '#2563eb', strokeWidth: 2.5 }
    );

    if (opts.catalyst) {
      d.path(
        `M ${x2} ${rY} C ${x2 + spanX * 0.08} ${rY}, ${xPeak - spanX * 0.09} ${catY}, ${xPeak} ${catY} C ${xPeak + spanX * 0.09} ${catY}, ${x3 - spanX * 0.08} ${pY}, ${x3} ${pY}`,
        { fill: 'none', stroke: '#10b981', strokeWidth: 2, dash: '5 4' }
      );
      d.smartText(xPeak + 46, catY - 8, 'Catalyzed path', { fontSize: 10.5, fill: '#10b981' });
    }

    d.line(x2, rY, x3, rY, { stroke: d.theme.muted, strokeWidth: 1.1, dash: '4 4' });
    d.line(xPeak - 20, tsY, xPeak + 20, tsY, { stroke: d.theme.muted, strokeWidth: 1.1, dash: '3 3' });

    const eaMarker = d.ensureArrowMarker('#dc2626', 6, 'arrow');
    d.el('line', { x1: xPeak, y1: rY, x2: xPeak, y2: tsY + 2, stroke: '#dc2626', 'stroke-width': 1.6, 'marker-end': `url(#${eaMarker})` });
    d.smartText(xPeak - 16, (rY + tsY) / 2, opts.eaLabel ?? '$E_a$', { fontSize: 12, anchor: 'end', fill: '#dc2626' });

    const dhColor = exo ? '#059669' : '#d97706';
    const dhMarker = d.ensureArrowMarker(dhColor, 6, 'arrow');
    d.el('line', { x1: x3 + 8, y1: rY, x2: x3 + 8, y2: pY, stroke: dhColor, 'stroke-width': 1.7, 'marker-end': `url(#${dhMarker})` });
    d.smartText(x3 + 16, (rY + pY) / 2, opts.dhLabel ?? '$\\Delta H$', { fontSize: 12, anchor: 'start', fill: dhColor });

    d.smartText((x1 + x2) / 2, rY - 12, opts.reactantsLabel ?? 'Reactants', { fontSize: 11.5, weight: 600 });
    d.smartText((x3 + x4) / 2, pY - 12, opts.productsLabel ?? 'Products', { fontSize: 11.5, weight: 600 });
    d.smartText(xPeak, tsY - 12, 'Transition State', { fontSize: 11, fill: d.theme.muted });
    if (opts.title) {
      d.smartText(d.width / 2, 20, opts.title, { fontSize: 13.5, weight: 700 });
    }
  });
}

export interface TitrationCurveOptions {
  eqVolume?: number;
  eqPh?: number;
  initialPh?: number;
  finalPh?: number;
  maxVolume?: number;
  title?: string;
}

/**
 * Draws an acid-base pH titration curve with equivalence point marker and pH 0–14 grid.
 */
export function drawTitrationCurve(d: AkshaDiagram, opts: TitrationCurveOptions = {}): void {
  const eqV = opts.eqVolume ?? 25;
  const maxV = opts.maxVolume ?? 50;
  const pHi = opts.initialPh ?? 1.5;
  const pHf = opts.finalPh ?? 12.8;
  const eqPh = opts.eqPh ?? 7.0;

  const left = 58;
  const right = d.width - 30;
  const top = 38;
  const bottom = d.height - 44;
  const mapX = (v: number) => left + (v / maxV) * (right - left);
  const mapY = (ph: number) => bottom - (ph / 14) * (bottom - top);

  const phAt = (v: number) => {
    const dV = v - eqV;
    const steep = 1 / (1 + Math.exp(-dV * 0.55));
    const bufferDrift = Math.tanh(dV * 0.08) * 1.1;
    const raw = pHi + (pHf - pHi) * steep + bufferDrift * 0.4;
    if (Math.abs(dV) < 0.01) return eqPh;
    return Math.max(0.4, Math.min(13.6, raw));
  };

  d.group({ className: 'ad-chem-titration' }, () => {
    for (const phTick of [0, 2, 4, 7, 10, 12, 14]) {
      const yy = mapY(phTick);
      d.line(left, yy, right, yy, { stroke: d.theme.grid, strokeWidth: 1 });
      d.text(left - 8, yy, String(phTick), { fontSize: 10.5, anchor: 'end', fill: d.theme.muted });
    }
    for (let v = 0; v <= maxV; v += Math.max(5, Math.round(maxV / 5))) {
      const xx = mapX(v);
      d.line(xx, top, xx, bottom, { stroke: d.theme.grid, strokeWidth: 1 });
      d.text(xx, bottom + 14, String(v), { fontSize: 10.5, fill: d.theme.muted });
    }

    d.line(left, top, left, bottom, { stroke: d.theme.fg, strokeWidth: 1.6 });
    d.line(left, bottom, right, bottom, { stroke: d.theme.fg, strokeWidth: 1.6 });
    d.smartText(18, (top + bottom) / 2, 'pH', { fontSize: 12, rotate: -90 });
    d.smartText((left + right) / 2, bottom + 30, 'Volume of Titrant (mL)', { fontSize: 12 });

    const pts: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const v = (i / 120) * maxV;
      const x = mapX(v);
      const y = mapY(phAt(v));
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    d.path(pts.join(' '), { fill: 'none', stroke: '#2563eb', strokeWidth: 2.5 });

    const ex = mapX(eqV);
    const ey = mapY(eqPh);
    d.line(left, ey, ex, ey, { stroke: '#dc2626', strokeWidth: 1.2, dash: '4 4' });
    d.line(ex, ey, ex, bottom, { stroke: '#dc2626', strokeWidth: 1.2, dash: '4 4' });
    d.circle(ex, ey, 4.5, { fill: '#dc2626', stroke: d.theme.bg, strokeWidth: 1.5 });
    d.smartText(ex + 10, ey - 10, `Equivalence (${eqV} mL, pH ${eqPh.toFixed(1)})`, {
      fontSize: 11,
      anchor: 'start',
      fill: '#dc2626',
      weight: 600,
    });

    if (opts.title) {
      d.smartText(d.width / 2, 18, opts.title, { fontSize: 13.5, weight: 700 });
    }
  });
}
