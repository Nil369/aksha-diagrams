import type { AkshaDiagram } from '../core/canvas.js';
import { addLinearGradient, addRadialGradient, drawFigureHeader } from '../core/svgDefs.js';

export interface BohrOptions {
  /** Element symbol (`'H'`, `'C'`, `'O'`, `'Na'`, `'Cl'`, etc.). */
  element?: string;
  /** Atomic number $Z$ (overrides element lookup if specified). */
  atomicNumber?: number;
  /** Explicit electron count per shell (e.g. `[2, 8, 1]`). */
  shells?: number[];
  /** Formal ionic charge (e.g. `+1`, `-1`). */
  charge?: number;
  /** Show K, L, M, N shell labels (default `true`). */
  showShellLabels?: boolean;
  /** Optional title. */
  title?: string;
}

const ELEMENT_SHELLS: Record<string, { z: number; name: string; shells: number[] }> = {
  H: { z: 1, name: 'Hydrogen', shells: [1] },
  He: { z: 2, name: 'Helium', shells: [2] },
  Li: { z: 3, name: 'Lithium', shells: [2, 1] },
  Be: { z: 4, name: 'Beryllium', shells: [2, 2] },
  B: { z: 5, name: 'Boron', shells: [2, 3] },
  C: { z: 6, name: 'Carbon', shells: [2, 4] },
  N: { z: 7, name: 'Nitrogen', shells: [2, 5] },
  O: { z: 8, name: 'Oxygen', shells: [2, 6] },
  F: { z: 9, name: 'Fluorine', shells: [2, 7] },
  Ne: { z: 10, name: 'Neon', shells: [2, 8] },
  Na: { z: 11, name: 'Sodium', shells: [2, 8, 1] },
  Mg: { z: 12, name: 'Magnesium', shells: [2, 8, 2] },
  Al: { z: 13, name: 'Aluminum', shells: [2, 8, 3] },
  Si: { z: 14, name: 'Silicon', shells: [2, 8, 4] },
  P: { z: 15, name: 'Phosphorus', shells: [2, 8, 5] },
  S: { z: 16, name: 'Sulfur', shells: [2, 8, 6] },
  Cl: { z: 17, name: 'Chlorine', shells: [2, 8, 7] },
  Ar: { z: 18, name: 'Argon', shells: [2, 8, 8] },
  K: { z: 19, name: 'Potassium', shells: [2, 8, 8, 1] },
  Ca: { z: 20, name: 'Calcium', shells: [2, 8, 8, 2] },
  Fe: { z: 26, name: 'Iron', shells: [2, 8, 14, 2] },
  Cu: { z: 29, name: 'Copper', shells: [2, 8, 18, 1] },
  Zn: { z: 30, name: 'Zinc', shells: [2, 8, 18, 2] },
};

function computeShellsFromZ(z: number): number[] {
  const caps = [2, 8, 8, 18, 18, 32];
  let rem = Math.max(1, Math.round(z));
  const out: number[] = [];
  for (const cap of caps) {
    if (rem <= 0) break;
    const take = Math.min(cap, rem);
    out.push(take);
    rem -= take;
  }
  return out;
}

/**
 * Draws a Bohr Atomic Model with calibrated concentric electron shells (K, L, M, N) and nucleus.
 */
export function drawBohrModel(d: AkshaDiagram, opts: BohrOptions = {}): void {
  const sym = opts.element ?? 'C';
  const entry = ELEMENT_SHELLS[sym] ?? Object.values(ELEMENT_SHELLS).find((e) => e.z === opts.atomicNumber);
  const z = opts.atomicNumber ?? entry?.z ?? 6;
  const shells = opts.shells ?? entry?.shells ?? computeShellsFromZ(z);
  const cx = d.width * 0.5;
  const cy = d.height * 0.54;
  const maxR = Math.min(d.width, d.height) * 0.34;
  const baseR = 28;
  const stepR = shells.length > 1 ? (maxR - baseR) / (shells.length - 1) : 45;
  const shellNames = ['K', 'L', 'M', 'N', 'O', 'P'];

  const nucGrad = addRadialGradient(d, 'bohr-nuc', [
    { offset: '0%', color: d.theme.danger, opacity: 0.9 },
    { offset: '100%', color: d.theme.accentSecondary, opacity: 0.95 },
  ]);

  d.group({ className: 'ad-chem-bohr' }, () => {
    const labelName = entry ? `${entry.name} (${sym})` : `${sym} (Z=${z})`;
    const chargeStr = opts.charge ? (opts.charge > 0 ? `+${opts.charge}` : String(opts.charge)) : '';
    drawFigureHeader(
      d,
      opts.title ?? `Bohr Atomic Model: ${labelName}${chargeStr}`,
      `Electron Configuration: ${shells.join(', ')} ($Z = ${z}$)`
    );

    shells.forEach((eCount, idx) => {
      const r = baseR + (idx === 0 && shells.length === 1 ? 36 : idx * stepR + (shells.length <= 2 ? 22 : 12));
      d.circle(cx, cy, r, {
        fill: 'none',
        stroke: d.theme.border,
        strokeWidth: 1.5,
        dash: idx % 2 === 1 ? '4 3' : undefined,
      });

      if (opts.showShellLabels !== false) {
        d.text(cx + r + 8, cy - 8, `${shellNames[idx] ?? `n=${idx + 1}`} (${eCount})`, {
          fontSize: 9.5,
          anchor: 'start',
          fill: d.theme.muted,
        });
      }

      for (let e = 0; e < eCount; e++) {
        const ang = (e / eCount) * Math.PI * 2 - Math.PI / 2;
        const ex = cx + Math.cos(ang) * r;
        const ey = cy + Math.sin(ang) * r;
        d.circle(ex, ey, 4.4, {
          fill: d.theme.accent,
          stroke: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg,
          strokeWidth: 1.2,
        });
      }
    });

    d.circle(cx, cy, 19, { fill: nucGrad, stroke: d.theme.fg, strokeWidth: 1.5 });
    d.text(cx, cy - 3, sym, { fontSize: 12, weight: 700, fill: '#ffffff' });
    d.text(cx, cy + 9, `${z}p+`, { fontSize: 8.5, fill: '#ffffff', opacity: 0.9 });
  });
}

export interface HybridizationOptions {
  /** Hybridization state (`'sp' | 'sp2' | 'sp3'`). */
  type?: 'sp' | 'sp2' | 'sp3';
  /** Show orbital energy mixing diagram alongside 3D geometry (default `true`). */
  showEnergy?: boolean;
  /** Optional title. */
  title?: string;
}

/**
 * Draws atomic orbital hybridization ($sp$, $sp^2$, $sp^3$) with hybrid lobe geometry,
 * bond angles ($180^\\circ, 120^\\circ, 109.5^\\circ$), unhybridized $p$ orbitals, and energy-level mixing.
 */
export function drawHybridization(d: AkshaDiagram, opts: HybridizationOptions = {}): void {
  const kind = opts.type ?? 'sp3';
  const showEnergy = opts.showEnergy !== false;
  const geomCx = showEnergy ? d.width * 0.68 : d.width * 0.5;
  const geomCy = d.height * 0.56;
  const pos = d.theme.accent;
  const neg = d.theme.warning;
  const unhyb = d.theme.accentSecondary;

  const drawLobe = (cx: number, cy: number, angleRad: number, len: number, col: string, fillOp = 0.28) => {
    const ux = Math.cos(angleRad);
    const uy = Math.sin(angleRad);
    const nx = -uy;
    const ny = ux;
    const tipX = cx + ux * len;
    const tipY = cy + uy * len;
    const w = len * 0.34;
    const c1x = cx + ux * len * 0.58 + nx * w;
    const c1y = cy + uy * len * 0.58 + ny * w;
    const c2x = cx + ux * len * 0.58 - nx * w;
    const c2y = cy + uy * len * 0.58 - ny * w;
    d.path(
      `M ${cx} ${cy} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${(tipX + nx * w * 0.35).toFixed(1)} ${(tipY + ny * w * 0.35).toFixed(1)}, ${tipX.toFixed(1)} ${tipY.toFixed(1)} C ${(tipX - nx * w * 0.35).toFixed(1)} ${(tipY - ny * w * 0.35).toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${cx} ${cy} Z`,
      { fill: col, opacity: fillOp, stroke: col, strokeWidth: 1.8 }
    );
  };

  d.group({ className: `ad-chem-hybridization ad-hybrid-${kind}` }, () => {
    const desc =
      kind === 'sp'
        ? 'Linear Geometry ($180^\\circ$) · 2 $sp$ Hybrids + 2 Unhybridized $2p$ Orbitals'
        : kind === 'sp2'
        ? 'Trigonal Planar Geometry ($120^\\circ$) · 3 $sp^2$ Hybrids + 1 Unhybridized $2p_z$'
        : 'Tetrahedral Geometry ($109.5^\\circ$) · 4 Equivalent $sp^3$ Hybrid Orbitals';
    drawFigureHeader(d, opts.title ?? `$${kind === 'sp' ? 'sp' : kind === 'sp2' ? 'sp^2' : 'sp^3'}$ Orbital Hybridization`, desc);

    if (showEnergy) {
      const ex = 64;
      const ey2s = d.height - 68;
      const ey2p = 94;
      const eyHyb = 164;
      d.text(ex + 30, 56, 'Atomic', { fontSize: 10, fill: d.theme.muted });
      d.text(ex + 128, 56, 'Hybridized', { fontSize: 10, fill: d.theme.muted });
      // 2s & 3x 2p slots
      d.line(ex, ey2s, ex + 26, ey2s, { stroke: d.theme.fg, strokeWidth: 2 });
      d.smartText(ex - 8, ey2s, '$2s$', { fontSize: 10.5, anchor: 'end' });
      for (let i = 0; i < 3; i++) {
        d.line(ex + i * 24, ey2p, ex + i * 24 + 18, ey2p, { stroke: d.theme.fg, strokeWidth: 2 });
      }
      d.smartText(ex - 8, ey2p, '$2p$', { fontSize: 10.5, anchor: 'end' });

      const hybCount = kind === 'sp' ? 2 : kind === 'sp2' ? 3 : 4;
      const unhybCount = 4 - hybCount;
      for (let i = 0; i < hybCount; i++) {
        d.line(ex + 96 + i * 22, eyHyb, ex + 96 + i * 22 + 16, eyHyb, { stroke: pos, strokeWidth: 2.2 });
      }
      d.smartText(ex + 96 + (hybCount * 22) / 2, eyHyb + 16, `$${hybCount}\\times ${kind === 'sp' ? 'sp' : kind === 'sp2' ? 'sp^2' : 'sp^3'}$`, {
        fontSize: 10,
        fill: pos,
      });
      for (let i = 0; i < unhybCount; i++) {
        d.line(ex + 104 + i * 22, ey2p, ex + 104 + i * 22 + 16, ey2p, { stroke: unhyb, strokeWidth: 2 });
      }
      if (unhybCount > 0) {
        d.smartText(ex + 104 + (unhybCount * 22) / 2, ey2p - 14, `$${unhybCount}\\times 2p$`, { fontSize: 9.5, fill: unhyb });
      }
      d.arrow([ex + 66, (ey2s + ey2p) / 2], [ex + 90, eyHyb], { stroke: d.theme.muted, strokeWidth: 1.4, headSize: 5 });
    }

    if (kind === 'sp') {
      drawLobe(geomCx, geomCy, -Math.PI / 2, 74, unhyb, 0.16);
      drawLobe(geomCx, geomCy, Math.PI / 2, 74, unhyb, 0.16);
      drawLobe(geomCx, geomCy, 0, 82, pos);
      drawLobe(geomCx, geomCy, Math.PI, 82, pos);
      drawLobe(geomCx, geomCy, 0, 28, neg, 0.2);
      drawLobe(geomCx, geomCy, Math.PI, 28, neg, 0.2);
      d.smartText(geomCx, geomCy - 86, '$2p_y$', { fontSize: 10.5, fill: unhyb });
      d.smartText(geomCx, geomCy + 54, '$180^\\circ$', { fontSize: 12, fill: pos });
    } else if (kind === 'sp2') {
      drawLobe(geomCx, geomCy, -Math.PI / 2, 76, unhyb, 0.16);
      drawLobe(geomCx, geomCy, Math.PI / 2, 76, unhyb, 0.16);
      for (const ang of [-Math.PI / 6, (5 * Math.PI) / 6, Math.PI / 2 + 0.12]) {
        drawLobe(geomCx, geomCy, ang, 76, pos);
      }
      d.smartText(geomCx + 52, geomCy - 56, '$120^\\circ$', { fontSize: 11.5, fill: pos });
      d.smartText(geomCx, geomCy - 88, '$2p_z$', { fontSize: 10.5, fill: unhyb });
    } else {
      for (const [ang, len] of [[-Math.PI / 2, 82], [0.42, 78], [Math.PI - 0.42, 78], [Math.PI / 2 + 0.3, 62]] as const) {
        drawLobe(geomCx, geomCy, ang, len, pos);
        drawLobe(geomCx, geomCy, ang + Math.PI, len * 0.34, neg, 0.2);
      }
      d.smartText(geomCx + 48, geomCy - 46, '$109.5^\\circ$', { fontSize: 11.5, fill: pos });
    }

    d.circle(geomCx, geomCy, 5, { fill: d.theme.fg, stroke: 'none' });
  });
}

export interface GalvanicCellOptions {
  /** Anode metal symbol (default `'Zn'`). */
  anode?: string;
  /** Cathode metal symbol (default `'Cu'`). */
  cathode?: string;
  /** Anode half-cell solution label (default `'$\\text{ZnSO}_4(aq)$'`). */
  anodeSolution?: string;
  /** Cathode half-cell solution label (default `'$\\text{CuSO}_4(aq)$'`). */
  cathodeSolution?: string;
  /** Cell potential reading on voltmeter (default `'1.10 V'`). */
  voltage?: string;
  /** Salt bridge electrolyte (default `'$\\text{KCl}$'`). */
  saltBridge?: string;
  /** Cell mode (`'galvanic'` default or `'electrolytic'`). */
  type?: 'galvanic' | 'electrolytic';
  /** Optional title. */
  title?: string;
}

/**
 * Draws an Electrochemical / Galvanic (Daniell) or Electrolytic Cell with half-cell beakers,
 * electrodes, salt bridge, voltmeter, electron flow ($e^-$), and ion migration arrows.
 */
export function drawGalvanicCell(d: AkshaDiagram, opts: GalvanicCellOptions = {}): void {
  const anode = opts.anode ?? 'Zn';
  const cathode = opts.cathode ?? 'Cu';
  const voltage = opts.voltage ?? '1.10 V';
  const isElec = opts.type === 'electrolytic';
  const cx = d.width * 0.5;
  const cy = d.height * 0.62;
  const leftX = cx - 125;
  const rightX = cx + 125;
  const bkW = 128;
  const bkH = 112;

  const solL = addLinearGradient(d, 'galv-sol-l', [
    { offset: '0%', color: d.theme.accent, opacity: 0.16 },
    { offset: '100%', color: d.theme.accent, opacity: 0.32 },
  ]);
  const solR = addLinearGradient(d, 'galv-sol-r', [
    { offset: '0%', color: d.theme.success, opacity: 0.16 },
    { offset: '100%', color: d.theme.success, opacity: 0.32 },
  ]);

  d.group({ className: `ad-chem-galvanic ad-chem-${isElec ? 'electrolytic' : 'galvanic'}` }, () => {
    drawFigureHeader(
      d,
      opts.title ?? (isElec ? 'Electrolytic Cell' : `Galvanic (Voltaic) Cell: ${anode} | ${anode}^{2+} || ${cathode}^{2+} | ${cathode}`),
      isElec ? 'Driven Non-Spontaneous Redox Electrolysis' : `Spontaneous Redox ($E^\\circ_{\\text{cell}} = ${voltage}$)`
    );

    // Beakers & Electrolyte Solutions
    for (const [bx, solGrad, solLabel] of [
      [leftX, solL, opts.anodeSolution ?? `$\\text{${anode}SO}_4(aq)$`],
      [rightX, solR, opts.cathodeSolution ?? `$\\text{${cathode}SO}_4(aq)$`],
    ] as const) {
      d.rect(bx - bkW / 2, cy - 18, bkW, bkH - 22, { rx: 4, fill: solGrad, stroke: 'none' });
      d.path(
        `M ${bx - bkW / 2} ${cy - 40} L ${bx - bkW / 2} ${cy + bkH - 40} Q ${bx - bkW / 2} ${cy + bkH - 32}, ${bx - bkW / 2 + 8} ${cy + bkH - 32} L ${bx + bkW / 2 - 8} ${cy + bkH - 32} Q ${bx + bkW / 2} ${cy + bkH - 32}, ${bx + bkW / 2} ${cy + bkH - 40} L ${bx + bkW / 2} ${cy - 40}`,
        { fill: 'none', stroke: d.theme.fg, strokeWidth: 2 }
      );
      d.smartText(bx, cy + bkH - 12, solLabel, { fontSize: 10.5 });
    }

    // Salt Bridge U-tube
    d.path(
      `M ${leftX + 26} ${cy + 24} L ${leftX + 26} ${cy - 54} Q ${leftX + 26} ${cy - 76}, ${leftX + 48} ${cy - 76} L ${rightX - 48} ${cy - 76} Q ${rightX - 26} ${cy - 76}, ${rightX - 26} ${cy - 54} L ${rightX - 26} ${cy + 24}`,
      { fill: 'none', stroke: d.theme.border, strokeWidth: 16 }
    );
    d.path(
      `M ${leftX + 26} ${cy + 24} L ${leftX + 26} ${cy - 54} Q ${leftX + 26} ${cy - 76}, ${leftX + 48} ${cy - 76} L ${rightX - 48} ${cy - 76} Q ${rightX - 26} ${cy - 76}, ${rightX - 26} ${cy - 54} L ${rightX - 26} ${cy + 24}`,
      { fill: 'none', stroke: d.theme.surface, strokeWidth: 12 }
    );
    d.smartText(cx, cy - 88, `Salt Bridge (${opts.saltBridge ?? '$\\text{KCl}$'})`, { fontSize: 10, fill: d.theme.muted });

    // Anode & Cathode metal bars
    d.rect(leftX - 36, cy - 72, 20, 110, { rx: 2, fill: d.theme.muted, stroke: d.theme.fg, strokeWidth: 1.6 });
    d.rect(rightX + 16, cy - 72, 20, 110, { rx: 2, fill: d.theme.warning, opacity: 0.85, stroke: d.theme.fg, strokeWidth: 1.6 });
    d.text(leftX - 26, cy - 20, anode, { fontSize: 11.5, weight: 700, fill: '#ffffff' });
    d.text(rightX + 26, cy - 20, cathode, { fontSize: 11.5, weight: 700, fill: '#ffffff' });

    d.text(leftX - 26, cy + 54, isElec ? 'Anode (+)' : 'Anode (−)', { fontSize: 10, weight: 700, fill: d.theme.danger });
    d.text(rightX + 26, cy + 54, isElec ? 'Cathode (−)' : 'Cathode (+)', { fontSize: 10, weight: 700, fill: d.theme.success });

    // External wire + Voltmeter / Power Supply
    const wireY = 76;
    d.path(`M ${leftX - 26} ${cy - 72} L ${leftX - 26} ${wireY} L ${cx - 24} ${wireY}`, { stroke: d.theme.fg, strokeWidth: 2, fill: 'none' });
    d.path(`M ${cx + 24} ${wireY} L ${rightX + 26} ${wireY} L ${rightX + 26} ${cy - 72}`, { stroke: d.theme.fg, strokeWidth: 2, fill: 'none' });
    d.circle(cx, wireY, 24, { fill: d.theme.surface, stroke: d.theme.accent, strokeWidth: 2 });
    d.text(cx, wireY - 4, isElec ? 'DC' : 'V', { fontSize: 12, weight: 700, fill: d.theme.accent });
    d.text(cx, wireY + 10, voltage, { fontSize: 9.5, fill: d.theme.fg });

    // Electron flow arrow along top wire
    d.arrow([leftX + 18, wireY - 12], [cx - 38, wireY - 12], {
      stroke: d.theme.danger,
      strokeWidth: 1.8,
      headSize: 5,
      label: '$e^-$',
    });
    d.arrow([cx + 38, wireY - 12], [rightX - 18, wireY - 12], {
      stroke: d.theme.danger,
      strokeWidth: 1.8,
      headSize: 5,
      label: '$e^-$',
    });
  });
}

export interface GlasswareOptions {
  /** Lab glassware setup (`'titration' | 'distillation' | 'beaker' | 'erlenmeyer' | 'round-bottom'`). */
  type?: 'titration' | 'distillation' | 'beaker' | 'erlenmeyer' | 'round-bottom';
  /** Liquid color override. */
  liquidColor?: string;
  /** Optional title. */
  title?: string;
}

/**
 * Draws Chemistry laboratory glassware setups (`titration`, `distillation`, `beaker`, `erlenmeyer`, `round-bottom`).
 */
export function drawGlassware(d: AkshaDiagram, opts: GlasswareOptions = {}): void {
  const kind = opts.type ?? 'titration';
  const cx = d.width * 0.5;
  const cy = d.height * 0.56;
  const liqCol = opts.liquidColor ?? d.theme.accent;

  d.group({ className: `ad-chem-glassware ad-glass-${kind}` }, () => {
    if (kind === 'distillation') {
      drawFigureHeader(d, opts.title ?? 'Simple Distillation Apparatus', 'Boiling Flask, Thermometer, Liebig Condenser & Receiving Flask');
      // Stand & Flame heat source
      d.rect(cx - 165, cy + 72, 60, 14, { rx: 3, fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 1.4 });
      d.path(`M ${cx - 135} ${cy + 70} Q ${cx - 144} ${cy + 52}, ${cx - 135} ${cy + 42} Q ${cx - 126} ${cy + 52}, ${cx - 135} ${cy + 70} Z`, {
        fill: d.theme.warning,
        stroke: d.theme.danger,
        strokeWidth: 1.1,
      });
      // Distillation Round-bottom flask
      d.circle(cx - 135, cy + 8, 34, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 });
      d.path(`M ${cx - 165} ${cy + 16} A 32 32 0 0 0 ${cx - 105} ${cy + 16} Z`, { fill: liqCol, opacity: 0.35, stroke: 'none' });
      d.rect(cx - 144, cy - 64, 18, 42, { rx: 2, fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 1.8 });
      // Thermometer
      d.line(cx - 135, cy - 86, cx - 135, cy - 18, { stroke: d.theme.danger, strokeWidth: 2 });
      d.circle(cx - 135, cy - 18, 3.5, { fill: d.theme.danger, stroke: 'none' });

      // Distillation head + Liebig Condenser
      d.path(`M ${cx - 126} ${cy - 44} L ${cx - 72} ${cy - 44} L ${cx + 78} ${cy + 14}`, {
        stroke: d.theme.fg,
        strokeWidth: 6,
        fill: 'none',
      });
      d.path(`M ${cx - 56} ${cy - 38} L ${cx + 58} ${cy + 6}`, {
        stroke: d.theme.accent,
        strokeWidth: 20,
        opacity: 0.22,
        fill: 'none',
      });
      d.text(cx, cy - 42, 'Liebig Condenser', { fontSize: 10.5, fill: d.theme.muted, weight: 600 });
      d.arrow([cx + 42, cy + 36], [cx + 42, cy + 16], { stroke: d.theme.accent, strokeWidth: 1.5, headSize: 4.5, label: 'Water in' });
      d.arrow([cx - 42, cy - 44], [cx - 42, cy - 66], { stroke: d.theme.accent, strokeWidth: 1.5, headSize: 4.5, label: 'Water out' });

      // Receiving Erlenmeyer flask
      d.path(
        `M ${cx + 76} ${cy + 10} L ${cx + 94} ${cy + 10} L ${cx + 122} ${cy + 78} L ${cx + 52} ${cy + 78} Z`,
        { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 }
      );
      d.path(`M ${cx + 62} ${cy + 56} L ${cx + 112} ${cy + 56} L ${cx + 120} ${cy + 76} L ${cx + 54} ${cy + 76} Z`, {
        fill: d.theme.success,
        opacity: 0.35,
        stroke: 'none',
      });
      d.text(cx + 87, cy + 94, 'Distillate', { fontSize: 10.5, fill: d.theme.success, weight: 600 });
      d.text(cx - 135, cy + 100, 'Boiling Flask', { fontSize: 10.5, fill: d.theme.muted, weight: 600 });
    } else if (kind === 'titration') {
      drawFigureHeader(d, opts.title ?? 'Acid–Base Titration Setup', 'Burette, Stopcock, Retort Stand & Erlenmeyer Flask');
      // Retort stand
      d.rect(cx - 120, cy + 90, 220, 12, { rx: 3, fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 1.8 });
      d.line(cx - 88, cy + 90, cx - 88, 52, { stroke: d.theme.fg, strokeWidth: 4 });
      d.line(cx - 88, 96, cx - 8, 96, { stroke: d.theme.muted, strokeWidth: 3 });

      // Graduated Burette
      d.rect(cx - 8, 56, 16, 120, { rx: 2, fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 1.8 });
      d.rect(cx - 6, 82, 12, 92, { rx: 0, fill: liqCol, opacity: 0.3, stroke: 'none' });
      for (let gy = 72; gy <= 162; gy += 12) {
        d.line(cx - 8, gy, cx - 2, gy, { stroke: d.theme.muted, strokeWidth: 1 });
      }
      // Stopcock & Nozzle
      d.rect(cx - 12, 178, 24, 6, { rx: 2, fill: d.theme.danger, stroke: d.theme.fg, strokeWidth: 1.2 });
      d.path(`M ${cx - 4} 184 L ${cx + 4} 184 L ${cx + 1} 202 L ${cx - 1} 202 Z`, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 1.4 });
      d.circle(cx, 210, 2.8, { fill: liqCol, stroke: 'none' });

      // Erlenmeyer flask below
      d.path(
        `M ${cx - 14} 220 L ${cx + 14} 220 L ${cx + 46} ${cy + 88} L ${cx - 46} ${cy + 88} Z`,
        { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 }
      );
      d.path(
        `M ${cx - 32} ${cy + 54} L ${cx + 32} ${cy + 54} L ${cx + 44} ${cy + 86} L ${cx - 44} ${cy + 86} Z`,
        { fill: d.theme.accentSecondary, opacity: 0.28, stroke: 'none' }
      );

      d.text(cx + 28, 114, 'Burette (Titrant)', { fontSize: 11, anchor: 'start', fill: d.theme.fg, weight: 600 });
      d.text(cx + 28, 181, 'Stopcock', { fontSize: 10.5, anchor: 'start', fill: d.theme.danger });
      d.text(cx + 56, cy + 68, 'Erlenmeyer Flask', { fontSize: 11, anchor: 'start', fill: d.theme.fg, weight: 600 });
    } else if (kind === 'beaker') {
      drawFigureHeader(d, opts.title ?? 'Graduated Lab Beaker', 'Volume Calibration & Meniscus');
      d.path(
        `M ${cx - 64} ${cy - 76} L ${cx - 56} ${cy + 78} Q ${cx - 56} ${cy + 88}, ${cx - 46} ${cy + 88} L ${cx + 46} ${cy + 88} Q ${cx + 56} ${cy + 88}, ${cx + 56} ${cy + 78} L ${cx + 64} ${cy - 76}`,
        { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2.2 }
      );
      d.rect(cx - 54, cy - 10, 108, 96, { rx: 4, fill: liqCol, opacity: 0.28, stroke: 'none' });
      for (let i = 0; i < 5; i++) {
        const gy = cy - 48 + i * 26;
        d.line(cx - 28, gy, cx + 12, gy, { stroke: d.theme.muted, strokeWidth: 1.3 });
      }
    } else if (kind === 'erlenmeyer') {
      drawFigureHeader(d, opts.title ?? 'Erlenmeyer Conical Flask', 'Titration & Mixing Vessel');
      d.path(
        `M ${cx - 18} ${cy - 86} L ${cx + 18} ${cy - 86} L ${cx + 18} ${cy - 44} L ${cx + 76} ${cy + 76} Q ${cx + 78} ${cy + 88}, ${cx + 64} ${cy + 88} L ${cx - 64} ${cy + 88} Q ${cx - 78} ${cy + 88}, ${cx - 76} ${cy + 76} L ${cx - 18} ${cy - 44} Z`,
        { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2.2 }
      );
      d.path(`M ${cx - 52} ${cy + 30} L ${cx + 52} ${cy + 30} L ${cx + 74} ${cy + 78} Q ${cx + 74} ${cy + 86}, ${cx + 62} ${cy + 86} L ${cx - 62} ${cy + 86} Q ${cx - 74} ${cy + 86}, ${cx - 74} ${cy + 78} Z`, {
        fill: liqCol,
        opacity: 0.32,
        stroke: 'none',
      });
    } else {
      drawFigureHeader(d, opts.title ?? 'Round-Bottom Boiling Flask', 'Reflux & Distillation Vessel');
      d.circle(cx, cy + 20, 62, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2.2 });
      d.path(`M ${cx - 58} ${cy + 30} A 60 60 0 0 0 ${cx + 58} ${cy + 30} Z`, { fill: liqCol, opacity: 0.34, stroke: 'none' });
      d.rect(cx - 16, cy - 88, 32, 54, { rx: 2, fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 });
    }
  });
}
