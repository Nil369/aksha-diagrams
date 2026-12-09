import type { AkshaDiagram } from '../core/canvas.js';
import { addRadialGradient, drawFigureHeader } from '../core/svgDefs.js';

export type DiatomicSpecies = 'H2' | 'N2' | 'O2' | 'F2' | 'CO' | 'NO';

export interface MoDiagramOptions {
  molecule?: DiatomicSpecies;
  title?: string;
}

function drawSpinArrow(d: AkshaDiagram, x: number, y: number, up: boolean, col: string) {
  const y1 = up ? y + 6 : y - 6;
  const y2 = up ? y - 6 : y + 6;
  d.line(x, y1, x, y2, { stroke: col, strokeWidth: 1.5 });
  const tipDir = up ? 4 : -4;
  d.line(x, y2, x - 3, y2 + tipDir, { stroke: col, strokeWidth: 1.5 });
}

function drawOrbitalSlot(d: AkshaDiagram, cx: number, y: number, w: number, electrons: number, col: string) {
  d.line(cx - w / 2, y, cx + w / 2, y, { stroke: d.theme.fg, strokeWidth: 1.9 });
  if (electrons >= 1) drawSpinArrow(d, cx - 4, y, true, col);
  if (electrons >= 2) drawSpinArrow(d, cx + 4, y, false, col);
}

/**
 * PhD Inorganic / Physical Chemistry Molecular Orbital (MO) Energy Diagram
 * supporting s-p mixing order (`N2`, `CO` vs `O2`, `F2`, `NO`, `H2`) with correlation lines,
 * spin arrows, paramagnetic markers, and bond order calculation.
 */
export function drawMoDiagram(d: AkshaDiagram, opts: MoDiagramOptions = {}): void {
  const sp = ((opts.molecule ?? 'O2').toUpperCase() as DiatomicSpecies);
  const cx = d.width / 2;
  const leftX = cx - 148;
  const rightX = cx + 148;

  d.group({ className: 'ad-chem-mo' }, () => {
    // Energy axis
    const axM = d.ensureArrowMarker(d.theme.fg, 6, 'arrow');
    d.el('line', { x1: 42, y1: d.height - 28, x2: 42, y2: 48, stroke: d.theme.fg, 'stroke-width': 1.6, 'marker-end': `url(#${axM})` });
    d.smartText(24, d.height / 2 + 8, 'Energy', { fontSize: 11.5, rotate: -90, fill: d.theme.muted });

    if (sp === 'H2') {
      drawFigureHeader(d, opts.title ?? '$\\text{H}_2$ Molecular Orbital Diagram', 'Bond Order = 1 (Diamagnetic)');
      const yAo = d.height * 0.56;
      const ySig = d.height * 0.74;
      const ySigStar = d.height * 0.36;

      drawOrbitalSlot(d, leftX, yAo, 34, 1, '#2563eb');
      drawOrbitalSlot(d, rightX, yAo, 34, 1, '#2563eb');
      drawOrbitalSlot(d, cx, ySig, 38, 2, '#059669');
      drawOrbitalSlot(d, cx, ySigStar, 38, 0, '#dc2626');

      for (const sx of [leftX + 18, rightX - 18]) {
        const tx = sx < cx ? cx - 22 : cx + 22;
        d.line(sx, yAo, tx, ySig, { stroke: d.theme.muted, strokeWidth: 1, dash: '4 3' });
        d.line(sx, yAo, tx, ySigStar, { stroke: d.theme.muted, strokeWidth: 1, dash: '4 3' });
      }
      d.smartText(leftX, yAo + 16, '$1s$ (H)', { fontSize: 11 });
      d.smartText(rightX, yAo + 16, '$1s$ (H)', { fontSize: 11 });
      d.smartText(cx, ySig + 16, '$\\sigma_{1s}$', { fontSize: 11.5, fill: '#059669' });
      d.smartText(cx, ySigStar - 16, '$\\sigma^*_{1s}$', { fontSize: 11.5, fill: '#dc2626' });
      return;
    }

    // 2p + 2s valence MO diagram for N2, CO, NO, O2, F2
    const spMixed = sp === 'N2' || sp === 'CO';
    const valenceTotal = sp === 'N2' || sp === 'CO' ? 10 : sp === 'NO' ? 11 : sp === 'O2' ? 12 : 14;
    const leftP = sp === 'CO' ? 2 : sp === 'NO' ? 3 : sp === 'N2' ? 3 : sp === 'O2' ? 4 : 5;
    const rightP = sp === 'CO' ? 4 : sp === 'NO' ? 4 : leftP;
    const bondOrder = sp === 'N2' || sp === 'CO' ? '3.0 (Diamagnetic)' : sp === 'NO' ? '2.5 (Paramagnetic)' : sp === 'O2' ? '2.0 (Paramagnetic)' : '1.0 (Diamagnetic)';

    drawFigureHeader(d, opts.title ?? `${sp} Molecular Orbital Diagram`, `Valence Configuration · Bond Order = ${bondOrder}`);

    const y2s = d.height - 62;
    const ySig2s = d.height - 40;
    const ySig2sS = d.height - 84;
    const y2p = 152;
    const yPi2p = spMixed ? 168 : 194;
    const ySig2p = spMixed ? 196 : 168;
    const yPi2pS = 114;
    const ySig2pS = 78;

    const aoShift = sp === 'CO' || sp === 'NO' ? 12 : 0;
    // 2s AOs & MOs (always 4 electrons)
    drawOrbitalSlot(d, leftX, y2s - aoShift * 0.5, 30, 2, '#2563eb');
    drawOrbitalSlot(d, rightX, y2s + aoShift * 0.5, 30, 2, '#2563eb');
    drawOrbitalSlot(d, cx, ySig2s, 34, 2, '#059669');
    drawOrbitalSlot(d, cx, ySig2sS, 34, 2, '#dc2626');

    for (const [ax, ay] of [[leftX + 16, y2s - aoShift * 0.5], [rightX - 16, y2s + aoShift * 0.5]]) {
      const tx = ax < cx ? cx - 20 : cx + 20;
      d.line(ax, ay, tx, ySig2s, { stroke: d.theme.muted, strokeWidth: 0.9, dash: '3 3' });
      d.line(ax, ay, tx, ySig2sS, { stroke: d.theme.muted, strokeWidth: 0.9, dash: '3 3' });
    }

    // 2p AOs (3 degenerate slots each)
    const draw3p = (x: number, y: number, eCount: number) => {
      const fills = [0, 0, 0];
      for (let i = 0; i < eCount; i++) fills[i % 3]++;
      [-26, 0, 26].forEach((dx, idx) => drawOrbitalSlot(d, x + dx, y, 20, fills[idx], '#2563eb'));
    };
    draw3p(leftX, y2p - aoShift, leftP);
    draw3p(rightX, y2p + aoShift, rightP);
    d.smartText(leftX, y2p - aoShift + 16, '$2p$', { fontSize: 10.5 });
    d.smartText(rightX, y2p + aoShift + 16, '$2p$', { fontSize: 10.5 });

    // Fill 2p MOs according to Aufbau + Hund's rule
    const pElectrons = valenceTotal - 4; // 6 for N2/CO, 7 for NO, 8 for O2, 10 for F2
    const sigFirst = !spMixed;
    let rem = pElectrons;
    const take = (maxE: number) => {
      const n = Math.min(maxE, rem);
      rem -= n;
      return n;
    };

    const eSig2p = sigFirst ? take(2) : 0;
    const ePi2p = take(4);
    const eSig2pMixed = !sigFirst ? take(2) : eSig2p;
    const ePi2pS = take(4);
    const eSig2pS = take(2);

    // Draw center MO levels
    drawOrbitalSlot(d, cx, ySig2p, 32, eSig2pMixed, '#059669');
    drawOrbitalSlot(d, cx - 22, yPi2p, 26, Math.ceil(ePi2p / 2), '#059669');
    drawOrbitalSlot(d, cx + 22, yPi2p, 26, Math.floor(ePi2p / 2), '#059669');

    // Hund's rule filling for pi* (2 degenerate orbitals)
    const piS1 = ePi2pS === 0 ? 0 : ePi2pS === 1 ? 1 : ePi2pS === 2 ? 1 : 2;
    const piS2 = ePi2pS <= 1 ? 0 : ePi2pS <= 3 ? 1 : 2;
    drawOrbitalSlot(d, cx - 22, yPi2pS, 26, piS1, '#dc2626');
    drawOrbitalSlot(d, cx + 22, yPi2pS, 26, piS2, '#dc2626');
    drawOrbitalSlot(d, cx, ySig2pS, 32, eSig2pS, '#dc2626');

    // Correlation lines
    for (const [ax, ay] of [[leftX + 38, y2p - aoShift], [rightX - 38, y2p + aoShift]]) {
      const tx = ax < cx ? cx - 38 : cx + 38;
      d.line(ax, ay, tx, yPi2p, { stroke: d.theme.muted, strokeWidth: 0.9, dash: '3 3' });
      d.line(ax, ay, tx, ySig2p, { stroke: d.theme.muted, strokeWidth: 0.9, dash: '3 3' });
      d.line(ax, ay, tx, yPi2pS, { stroke: d.theme.muted, strokeWidth: 0.9, dash: '3 3' });
      d.line(ax, ay, cx + (ax < cx ? -18 : 18), ySig2pS, { stroke: d.theme.muted, strokeWidth: 0.9, dash: '3 3' });
    }

    d.smartText(cx + 48, yPi2p, '$\\pi_{2p}$', { fontSize: 10.5, anchor: 'start', fill: '#059669' });
    d.smartText(cx + 30, ySig2p, '$\\sigma_{2p}$', { fontSize: 10.5, anchor: 'start', fill: '#059669' });
    d.smartText(cx + 48, yPi2pS, '$\\pi^*_{2p}$', { fontSize: 10.5, anchor: 'start', fill: '#dc2626' });
    d.smartText(cx + 30, ySig2pS, '$\\sigma^*_{2p}$', { fontSize: 10.5, anchor: 'start', fill: '#dc2626' });
    d.smartText(cx + 28, ySig2s, '$\\sigma_{2s}$', { fontSize: 10, anchor: 'start', fill: '#059669' });
    d.smartText(cx + 28, ySig2sS, '$\\sigma^*_{2s}$', { fontSize: 10, anchor: 'start', fill: '#dc2626' });
  });
}

export interface JablonskiOptions {
  title?: string;
}

/**
 * PhD Photochemistry Jablonski Diagram showing Singlet ($S_0, S_1, S_2$) & Triplet ($T_1$)
 * electronic manifolds, vibrational sublevels, Absorption ($h\\nu$), Internal Conversion (IC),
 * Intersystem Crossing (ISC), Fluorescence, and Phosphorescence.
 */
export function drawJablonski(d: AkshaDiagram, opts: JablonskiOptions = {}): void {
  const s0Y = d.height - 56;
  const s1Y = 178;
  const s2Y = 92;
  const t1Y = 212;

  const drawStack = (x: number, y: number, w: number, label: string, color: string) => {
    d.line(x, y, x + w, y, { stroke: color, strokeWidth: 2.6 });
    for (let v = 1; v <= 3; v++) {
      d.line(x + 6, y - v * 11, x + w - 6, y - v * 11, { stroke: color, strokeWidth: 1.1, opacity: 0.75 });
    }
    d.smartText(x - 10, y, label, { fontSize: 12.5, anchor: 'end', fill: color });
  };

  const drawWavy = (x1: number, y1: number, x2: number, y2: number, col: string, label: string) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const pts: string[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const w = Math.sin(t * Math.PI * 6) * 4;
      pts.push(`${i === 0 ? 'M' : 'L'} ${(x1 + dx * t + nx * w).toFixed(1)} ${(y1 + dy * t + ny * w).toFixed(1)}`);
    }
    d.path(pts.join(' '), { stroke: col, strokeWidth: 1.6, fill: 'none' });
    d.smartText((x1 + x2) / 2, (y1 + y2) / 2 - 12, label, { fontSize: 10.5, fill: col, weight: 600 });
  };

  d.group({ className: 'ad-chem-jablonski' }, () => {
    drawFigureHeader(d, opts.title ?? 'Jablonski Photophysical Energy Diagram', 'Singlet ($S_0, S_1, S_2$) & Triplet ($T_1$) Radiative / Non-Radiative Transitions');

    drawStack(110, s0Y, 200, '$S_0$', d.theme.fg);
    drawStack(110, s1Y, 150, '$S_1$', '#2563eb');
    drawStack(110, s2Y, 130, '$S_2$', '#7c3aed');
    drawStack(375, t1Y, 140, '$T_1$', '#d97706');

    // Absorption (S0 -> S1/S2)
    d.arrow([145, s0Y], [145, s2Y - 22], { stroke: '#7c3aed', strokeWidth: 2.2, headSize: 6 });
    d.smartText(134, (s0Y + s2Y) / 2, 'Abs ($h\\nu$)', { fontSize: 10.5, anchor: 'end', fill: '#7c3aed' });

    // Vibrational relaxation + Internal Conversion (IC) S2 -> S1
    drawWavy(205, s2Y - 22, 205, s1Y, '#64748b', 'IC');

    // Fluorescence (S1 -> S0)
    d.arrow([235, s1Y], [235, s0Y - 11], { stroke: '#059669', strokeWidth: 2.2, headSize: 6 });
    d.smartText(246, (s1Y + s0Y) / 2, 'Fluorescence ($10^{-8}\\,\\text{s}$)', { fontSize: 10, anchor: 'start', fill: '#059669' });

    // Intersystem Crossing (S1 -> T1)
    drawWavy(260, s1Y, 375, t1Y - 22, '#dc2626', 'ISC');

    // Phosphorescence (T1 -> S0)
    d.arrow([445, t1Y], [300, s0Y - 11], { stroke: '#d97706', strokeWidth: 2.2, headSize: 6, dash: '5 3' });
    d.smartText(400, (t1Y + s0Y) / 2 + 12, 'Phosphorescence ($10^{-3}\\text{–}10\\,\\text{s}$)', { fontSize: 10, anchor: 'start', fill: '#b45309' });
  });
}

export interface PhaseDiagramOptions {
  substance?: 'CO2' | 'H2O';
  title?: string;
}

/**
 * PhD Thermodynamics Pressure–Temperature ($P$–$T$) Phase Diagram with Triple Point,
 * Critical Point, Supercritical Fluid zone, and coexistence boundaries.
 */
export function drawPhaseDiagram(d: AkshaDiagram, opts: PhaseDiagramOptions = {}): void {
  const isWater = (opts.substance ?? 'CO2').toUpperCase() === 'H2O';
  const left = 72;
  const right = d.width - 42;
  const top = 54;
  const bottom = d.height - 48;

  const tpX = left + (right - left) * 0.36;
  const tpY = bottom - (bottom - top) * 0.34;
  const cpX = left + (right - left) * 0.72;
  const cpY = top + (bottom - top) * 0.28;

  d.group({ className: 'ad-chem-phase' }, () => {
    drawFigureHeader(
      d,
      opts.title ?? `$P$–$T$ Phase Diagram (${isWater ? '$\\text{H}_2\\text{O}$' : '$\\text{CO}_2$'})`,
      isWater ? 'Negative Fusion Slope ($dP/dT < 0$), Triple Point & Supercritical Region' : 'Positive Fusion Slope, Triple Point & Critical Point'
    );

    // Supercritical Fluid shading
    d.rect(cpX, top, right - cpX, cpY - top, { rx: 4, fill: 'rgba(139, 92, 246, 0.14)', stroke: 'none' });
    d.line(cpX, top, cpX, cpY, { stroke: '#7c3aed', strokeWidth: 1.2, dash: '4 3' });
    d.line(cpX, cpY, right, cpY, { stroke: '#7c3aed', strokeWidth: 1.2, dash: '4 3' });

    // Sublimation curve (origin -> Triple Point)
    d.path(`M ${left + 14} ${bottom - 6} Q ${tpX - 40} ${bottom - 20}, ${tpX} ${tpY}`, {
      stroke: '#0284c7',
      strokeWidth: 2.5,
      fill: 'none',
    });
    // Vaporization curve (Triple Point -> Critical Point)
    d.path(`M ${tpX} ${tpY} Q ${tpX + 85} ${tpY - 26}, ${cpX} ${cpY}`, {
      stroke: '#dc2626',
      strokeWidth: 2.5,
      fill: 'none',
    });
    // Fusion curve (Triple Point -> Top; negatively sloped for H2O)
    const meltTopX = isWater ? tpX - 28 : tpX + 36;
    d.path(`M ${tpX} ${tpY} Q ${(tpX + meltTopX) / 2} ${(tpY + top) / 2}, ${meltTopX} ${top + 8}`, {
      stroke: '#059669',
      strokeWidth: 2.5,
      fill: 'none',
    });

    // Axes
    const axM = d.ensureArrowMarker(d.theme.fg, 6, 'arrow');
    d.el('line', { x1: left, y1: bottom, x2: left, y2: top - 10, stroke: d.theme.fg, 'stroke-width': 1.7, 'marker-end': `url(#${axM})` });
    d.el('line', { x1: left, y1: bottom, x2: right, y2: bottom, stroke: d.theme.fg, 'stroke-width': 1.7, 'marker-end': `url(#${axM})` });
    d.smartText(26, (top + bottom) / 2, 'Pressure $P$ (atm)', { fontSize: 11.5, rotate: -90 });
    d.smartText((left + right) / 2, bottom + 24, 'Temperature $T$ (K)', { fontSize: 11.5 });

    // Region labels
    d.text(left + (tpX - left) * 0.45, top + (tpY - top) * 0.52, 'SOLID', { fontSize: 13, weight: 700, fill: '#0284c7' });
    d.text((tpX + cpX) / 2 - 12, top + (cpY - top) * 0.65 + 24, 'LIQUID', { fontSize: 13, weight: 700, fill: '#059669' });
    d.text((tpX + right) / 2 + 24, bottom - 34, 'GAS (VAPOR)', { fontSize: 13, weight: 700, fill: '#dc2626' });
    d.text((cpX + right) / 2, top + 28, 'Supercritical', { fontSize: 10.5, weight: 700, fill: '#7c3aed' });
    d.text((cpX + right) / 2, top + 42, 'Fluid', { fontSize: 10.5, weight: 700, fill: '#7c3aed' });

    // Triple Point & Critical Point dots
    d.circle(tpX, tpY, 5, { fill: '#0f172a', stroke: '#ffffff', strokeWidth: 1.5 });
    d.smartText(tpX + 10, tpY + 14, 'Triple Point ($P_t, T_t$)', { fontSize: 10.5, anchor: 'start', weight: 600 });
    d.circle(cpX, cpY, 5, { fill: '#7c3aed', stroke: '#ffffff', strokeWidth: 1.5 });
    d.smartText(cpX - 8, cpY - 12, 'Critical Point ($P_c, T_c$)', { fontSize: 10.5, anchor: 'end', fill: '#7c3aed', weight: 600 });
  });
}

export interface CrystalLatticeOptions {
  type?: 'sc' | 'bcc' | 'fcc';
  title?: string;
}

/**
 * PhD Solid-State Chemistry / Crystallography 3D Isometric Unit Cell (`sc`, `bcc`, `fcc`).
 */
export function drawCrystalLattice(d: AkshaDiagram, opts: CrystalLatticeOptions = {}): void {
  const kind = (opts.type ?? 'fcc').toLowerCase() as 'sc' | 'bcc' | 'fcc';
  const cx = d.width / 2 - 14;
  const cy = d.height / 2 + 16;
  const a = 128;
  const dx = 48;
  const dy = -34;

  const project = (u: number, v: number, w: number): [number, number] => [
    cx + (u - 0.5) * a + v * dx,
    cy + (0.5 - w) * a + v * dy,
  ];

  const atomGrad = addRadialGradient(d, 'crys-atom', [
    { offset: '0%', color: '#93c5fd' },
    { offset: '45%', color: '#2563eb' },
    { offset: '100%', color: '#1e3a8a' },
  ]);
  const centerGrad = addRadialGradient(d, 'crys-center', [
    { offset: '0%', color: '#fde047' },
    { offset: '50%', color: '#f59e0b' },
    { offset: '100%', color: '#92400e' },
  ]);

  d.group({ className: `ad-chem-lattice ad-lattice-${kind}` }, () => {
    const desc = kind === 'sc' ? 'Simple Cubic ($Z=1$, CN=6)' : kind === 'bcc' ? 'Body-Centered Cubic ($Z=2$, CN=8)' : 'Face-Centered Cubic ($Z=4$, CN=12)';
    drawFigureHeader(d, opts.title ?? `Cubic Crystal Unit Cell (${kind.toUpperCase()})`, desc);

    // Back edges (dashed)
    const backEdges: Array<[[number, number, number], [number, number, number]]> = [
      [[0, 1, 0], [1, 1, 0]],
      [[0, 1, 0], [0, 1, 1]],
      [[0, 1, 0], [0, 0, 0]],
    ];
    for (const [p1, p2] of backEdges) {
      d.line(...project(...p1), ...project(...p2), { stroke: d.theme.muted, strokeWidth: 1.4, dash: '5 4' });
    }

    // Front/visible cube edges
    const frontEdges: Array<[[number, number, number], [number, number, number]]> = [
      [[0, 0, 0], [1, 0, 0]], [[1, 0, 0], [1, 0, 1]], [[1, 0, 1], [0, 0, 1]], [[0, 0, 1], [0, 0, 0]],
      [[0, 1, 1], [1, 1, 1]], [[1, 1, 1], [1, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[1, 0, 1], [1, 1, 1]], [[0, 0, 1], [0, 1, 1]],
    ];
    for (const [p1, p2] of frontEdges) {
      d.line(...project(...p1), ...project(...p2), { stroke: d.theme.fg, strokeWidth: 1.8 });
    }

    const atoms: Array<{ u: number; v: number; w: number; special: boolean }> = [];
    for (const u of [0, 1]) {
      for (const v of [0, 1]) {
        for (const w of [0, 1]) {
          atoms.push({ u, v, w, special: false });
        }
      }
    }
    if (kind === 'bcc') {
      atoms.push({ u: 0.5, v: 0.5, w: 0.5, special: true });
    } else if (kind === 'fcc') {
      atoms.push(
        { u: 0.5, v: 0.5, w: 0, special: true },
        { u: 0.5, v: 0.5, w: 1, special: true },
        { u: 0.5, v: 0, w: 0.5, special: true },
        { u: 0.5, v: 1, w: 0.5, special: true },
        { u: 0, v: 0.5, w: 0.5, special: true },
        { u: 1, v: 0.5, w: 0.5, special: true }
      );
    }

    // Depth sort back-to-front (largest v first)
    atoms.sort((a1, a2) => a2.v - a1.v);
    for (const at of atoms) {
      const [px, py] = project(at.u, at.v, at.w);
      d.circle(px, py, at.special ? 13 : 11.5, {
        fill: at.special ? centerGrad : atomGrad,
        stroke: d.theme.fg,
        strokeWidth: 1.1,
      });
    }

    const b1 = project(0, 0, 0);
    const b2 = project(1, 0, 0);
    d.smartText((b1[0] + b2[0]) / 2, b1[1] + 20, 'Lattice constant $a$', { fontSize: 11.5 });
  });
}
