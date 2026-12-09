import { scaleLinear } from 'd3-scale';
import type { AkshaDiagram } from '../core/canvas.js';
import { addLinearGradient, drawFigureHeader } from '../core/svgDefs.js';
import type { PointInput } from '../types.js';
import { normalizePoint } from '../core/canvas.js';

export type FeynmanPreset = 'qed' | 'compton' | 'pair' | 'beta' | 'higgs';

export interface FeynmanEdge {
  from: PointInput;
  to: PointInput;
  type: 'fermion' | 'antifermion' | 'photon' | 'gluon' | 'boson';
  label?: string;
  color?: string;
}

export interface FeynmanOptions {
  type?: FeynmanPreset;
  title?: string;
  subtitle?: string;
  edges?: FeynmanEdge[];
}

function drawFermionLine(d: AkshaDiagram, x1: number, y1: number, x2: number, y2: number, col: string, reverse: boolean, label?: string) {
  d.line(x1, y1, x2, y2, { stroke: col, strokeWidth: 2.1 });
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const ang = Math.atan2(y2 - y1, x2 - x1) + (reverse ? Math.PI : 0);
  const sz = 6.5;
  const tip = [mx + Math.cos(ang) * sz, my + Math.sin(ang) * sz];
  const lPt = [mx - Math.cos(ang - 0.55) * sz, my - Math.sin(ang - 0.55) * sz];
  const rPt = [mx - Math.cos(ang + 0.55) * sz, my - Math.sin(ang + 0.55) * sz];
  d.polygon([tip as [number, number], lPt as [number, number], rPt as [number, number]], { fill: col, stroke: 'none' });
  if (label) {
    const nx = -Math.sin(Math.atan2(y2 - y1, x2 - x1));
    const ny = Math.cos(Math.atan2(y2 - y1, x2 - x1));
    d.smartText(mx + nx * 15, my + ny * 15, label, { fontSize: 12, fill: col });
  }
}

function drawWavyPhoton(d: AkshaDiagram, x1: number, y1: number, x2: number, y2: number, col: string, label?: string) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const waves = Math.max(4, Math.round(len / 14));
  const amp = 6;
  const pts: string[] = [];
  const samples = waves * 12;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const off = Math.sin(t * waves * Math.PI * 2) * amp;
    const px = x1 + dx * t + nx * off;
    const py = y1 + dy * t + ny * off;
    pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  d.path(pts.join(' '), { stroke: col, strokeWidth: 1.9, fill: 'none' });
  if (label) {
    d.smartText((x1 + x2) / 2 - nx * 15, (y1 + y2) / 2 - ny * 15, label, { fontSize: 12, fill: col });
  }
}

function drawLoopedGluon(d: AkshaDiagram, x1: number, y1: number, x2: number, y2: number, col: string, label?: string) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const loops = Math.max(4, Math.round(len / 16));
  const r = 6.5;
  const pts: string[] = [];
  const samples = loops * 16;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const th = t * loops * Math.PI * 2;
    const base = t * len;
    const px = x1 + ux * (base - r * 0.55 * Math.sin(th)) + nx * (r * (1 - Math.cos(th)) - r * 0.5);
    const py = y1 + uy * (base - r * 0.55 * Math.sin(th)) + ny * (r * (1 - Math.cos(th)) - r * 0.5);
    pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  d.path(pts.join(' '), { stroke: col, strokeWidth: 1.7, fill: 'none' });
  if (label) {
    d.smartText((x1 + x2) / 2 - nx * 16, (y1 + y2) / 2 - ny * 16, label, { fontSize: 12, fill: col });
  }
}

/**
 * PhD Particle Physics / QFT Feynman Diagram Builder (`qed`, `compton`, `pair`, `beta`, `higgs`).
 */
export function drawFeynman(d: AkshaDiagram, opts: FeynmanOptions = {}): void {
  const preset = opts.type ?? 'qed';
  const cx = d.width / 2;
  const cy = d.height / 2 + 10;

  let edges: FeynmanEdge[] = opts.edges ?? [];
  let defaultTitle = 'QED Electron–Electron Scattering';
  let defaultSub = 'Tree-level virtual photon ($\\gamma$) exchange ($t$-channel)';

  if (edges.length === 0) {
    if (preset === 'compton') {
      defaultTitle = 'Compton Scattering ($e^- + \\gamma \\to e^- + \\gamma$)';
      defaultSub = 'Tree-level $s$-channel QED amplitude';
      edges = [
        { from: [cx - 170, cy + 75], to: [cx - 75, cy], type: 'fermion', label: '$e^-$' },
        { from: [cx - 170, cy - 75], to: [cx - 75, cy], type: 'photon', label: '$\\gamma$' },
        { from: [cx - 75, cy], to: [cx + 75, cy], type: 'fermion', label: '$e^-$' },
        { from: [cx + 75, cy], to: [cx + 170, cy + 75], type: 'fermion', label: '$e^-$' },
        { from: [cx + 75, cy], to: [cx + 170, cy - 75], type: 'photon', label: '$\\gamma$' },
      ];
    } else if (preset === 'pair') {
      defaultTitle = 'Electron–Positron Annihilation ($e^- e^+ \\to \\mu^- \\mu^+$)';
      defaultSub = 'QED $s$-channel annihilation via virtual photon';
      edges = [
        { from: [cx - 170, cy - 75], to: [cx - 75, cy], type: 'fermion', label: '$e^-$' },
        { from: [cx - 170, cy + 75], to: [cx - 75, cy], type: 'antifermion', label: '$e^+$' },
        { from: [cx - 75, cy], to: [cx + 75, cy], type: 'photon', label: '$\\gamma^*$' },
        { from: [cx + 75, cy], to: [cx + 170, cy - 75], type: 'fermion', label: '$\\mu^-$' },
        { from: [cx + 75, cy], to: [cx + 170, cy + 75], type: 'antifermion', label: '$\\mu^+$' },
      ];
    } else if (preset === 'beta') {
      defaultTitle = 'Weak Beta-Minus Decay ($n \\to p + e^- + \\bar{\\nu}_e$)';
      defaultSub = 'Quark flavor transition $d \\to u + W^-$';
      edges = [
        { from: [cx - 175, cy - 60], to: [cx - 55, cy - 10], type: 'fermion', label: '$d$' },
        { from: [cx - 55, cy - 10], to: [cx + 175, cy - 65], type: 'fermion', label: '$u$' },
        { from: [cx - 55, cy - 10], to: [cx + 55, cy + 38], type: 'boson', label: '$W^-$' },
        { from: [cx + 55, cy + 38], to: [cx + 175, cy + 12], type: 'fermion', label: '$e^-$' },
        { from: [cx + 55, cy + 38], to: [cx + 175, cy + 88], type: 'antifermion', label: '$\\bar{\\nu}_e$' },
      ];
    } else if (preset === 'higgs') {
      defaultTitle = 'Higgs Production via Gluon Fusion ($gg \\to H \\to \\gamma\\gamma$)';
      defaultSub = 'Top-quark loop coupling to $H^0$ scalar boson';
      edges = [
        { from: [cx - 180, cy - 65], to: [cx - 80, cy - 42], type: 'gluon', label: '$g$' },
        { from: [cx - 180, cy + 65], to: [cx - 80, cy + 42], type: 'gluon', label: '$g$' },
        { from: [cx - 80, cy - 42], to: [cx - 80, cy + 42], type: 'fermion', label: '$t$' },
        { from: [cx - 80, cy + 42], to: [cx - 15, cy], type: 'fermion' },
        { from: [cx - 15, cy], to: [cx - 80, cy - 42], type: 'fermion' },
        { from: [cx - 15, cy], to: [cx + 85, cy], type: 'boson', label: '$H^0$' },
        { from: [cx + 85, cy], to: [cx + 180, cy - 60], type: 'photon', label: '$\\gamma$' },
        { from: [cx + 85, cy], to: [cx + 180, cy + 60], type: 'photon', label: '$\\gamma$' },
      ];
    } else {
      edges = [
        { from: [cx - 165, cy - 80], to: [cx - 55, cy], type: 'fermion', label: '$e^-$' },
        { from: [cx - 165, cy + 80], to: [cx - 55, cy], type: 'fermion', label: '$e^-$' },
        { from: [cx - 55, cy], to: [cx + 55, cy], type: 'photon', label: '$\\gamma$' },
        { from: [cx + 55, cy], to: [cx + 165, cy - 80], type: 'fermion', label: '$e^-$' },
        { from: [cx + 55, cy], to: [cx + 165, cy + 80], type: 'fermion', label: '$e^-$' },
      ];
    }
  }

  d.group({ className: 'ad-physics-feynman' }, () => {
    drawFigureHeader(d, opts.title ?? defaultTitle, opts.subtitle ?? defaultSub);

    const vertices = new Map<string, [number, number]>();
    const counts = new Map<string, number>();

    for (const e of edges) {
      const p1 = normalizePoint(e.from);
      const p2 = normalizePoint(e.to);
      for (const p of [p1, p2]) {
        const key = `${Math.round(p.x)},${Math.round(p.y)}`;
        vertices.set(key, [p.x, p.y]);
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }

      if (e.type === 'photon') {
        drawWavyPhoton(d, p1.x, p1.y, p2.x, p2.y, e.color ?? '#d97706', e.label);
      } else if (e.type === 'gluon') {
        drawLoopedGluon(d, p1.x, p1.y, p2.x, p2.y, e.color ?? '#059669', e.label);
      } else if (e.type === 'boson') {
        d.line(p1.x, p1.y, p2.x, p2.y, { stroke: e.color ?? '#7c3aed', strokeWidth: 2.2, dash: '6 4' });
        if (e.label) {
          d.smartText((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 14, e.label, { fontSize: 12, fill: e.color ?? '#7c3aed' });
        }
      } else {
        drawFermionLine(d, p1.x, p1.y, p2.x, p2.y, e.color ?? d.theme.fg, e.type === 'antifermion', e.label);
      }
    }

    for (const [key, cnt] of counts) {
      if (cnt >= 2) {
        const [vx, vy] = vertices.get(key)!;
        d.circle(vx, vy, 4, { fill: d.theme.accent, stroke: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg, strokeWidth: 1.2 });
      }
    }
  });
}

export interface QuantumWellOptions {
  type?: 'infinite' | 'harmonic' | 'barrier';
  levels?: number;
  probability?: boolean;
  title?: string;
  subtitle?: string;
}

/**
 * PhD Quantum Mechanics Potential Well & Eigenstates (`infinite`, `harmonic`, `barrier` tunneling).
 */
export function drawQuantumWell(d: AkshaDiagram, opts: QuantumWellOptions = {}): void {
  const kind = opts.type ?? 'infinite';
  const levels = Math.max(1, Math.min(4, opts.levels ?? 3));
  const left = 68;
  const right = d.width - 42;
  const top = 54;
  const bottom = d.height - 44;

  d.group({ className: 'ad-physics-quantum' }, () => {
    if (kind === 'barrier') {
      drawFigureHeader(d, opts.title ?? 'Quantum Tunneling Across a Potential Barrier', 'Incident, Evanescent Barrier Decay & Transmitted De Broglie Wave ($E < V_0$)');
      const bx1 = left + (right - left) * 0.42;
      const bx2 = left + (right - left) * 0.56;
      const vTop = top + 28;
      const baseLine = bottom - 34;

      d.rect(bx1, vTop, bx2 - bx1, baseLine - vTop, { fill: 'rgba(148, 163, 184, 0.25)', stroke: d.theme.fg, strokeWidth: 1.8 });
      d.line(left, baseLine, right, baseLine, { stroke: d.theme.fg, strokeWidth: 1.5 });
      d.smartText((bx1 + bx2) / 2, vTop - 12, '$V_0 > E$', { fontSize: 12, weight: 700 });

      const eLevel = vTop + (baseLine - vTop) * 0.45;
      d.line(left, eLevel, right, eLevel, { stroke: d.theme.muted, strokeWidth: 1, dash: '4 3' });
      d.smartText(left - 8, eLevel, '$E$', { fontSize: 12, anchor: 'end', fill: d.theme.muted });

      const pts: string[] = [];
      const samples = 180;
      for (let i = 0; i <= samples; i++) {
        const x = left + ((right - left) * i) / samples;
        let psi = 0;
        if (x < bx1) {
          psi = 28 * Math.sin((x - left) * 0.14) + 10 * Math.cos((x - left) * 0.14);
        } else if (x <= bx2) {
          const frac = (x - bx1) / (bx2 - bx1);
          psi = 28 * Math.sin((bx1 - left) * 0.14) * Math.exp(-frac * 1.45);
        } else {
          const amp = 28 * Math.exp(-1.45);
          psi = amp * Math.sin((x - bx2) * 0.14 + 0.5);
        }
        pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(eLevel - psi).toFixed(1)}`);
      }
      d.path(pts.join(' '), { stroke: '#2563eb', strokeWidth: 2.3, fill: 'none' });
      d.smartText((left + bx1) / 2, top + 16, 'Incident + Reflected', { fontSize: 10.5, fill: '#2563eb' });
      d.smartText((bx2 + right) / 2, top + 16, 'Transmitted ($T \\propto e^{-2\\kappa a}$)', { fontSize: 10.5, fill: '#059669' });
      return;
    }

    const isHarmonic = kind === 'harmonic';
    drawFigureHeader(
      d,
      opts.title ?? (isHarmonic ? 'Quantum Harmonic Oscillator Eigenstates' : 'Infinite Square Potential Well'),
      opts.subtitle ?? (opts.probability ? 'Probability Densities $|\\psi_n(x)|^2$ & Energy Eigenvalues $E_n$' : 'Stationary Wavefunctions $\\psi_n(x)$ & Energy Eigenvalues $E_n$')
    );

    const x1 = left + 56;
    const x2 = right - 56;
    const wellW = x2 - x1;

    if (isHarmonic) {
      const potPts: string[] = [];
      for (let i = 0; i <= 80; i++) {
        const u = (i / 80) * 2 - 1; // -1..1
        const px = x1 + ((u + 1) / 2) * wellW;
        const py = bottom - u * u * (bottom - top - 14);
        potPts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
      }
      d.path(potPts.join(' '), { stroke: d.theme.fg, strokeWidth: 2.2, fill: 'none' });
    } else {
      d.path(`M ${x1} ${top} L ${x1} ${bottom} L ${x2} ${bottom} L ${x2} ${top}`, { stroke: d.theme.fg, strokeWidth: 2.4, fill: 'none' });
      d.smartText(x1 - 12, top + 20, '$V = \\infty$', { fontSize: 11, anchor: 'end', fill: d.theme.muted });
      d.smartText(x2 + 12, top + 20, '$V = \\infty$', { fontSize: 11, anchor: 'start', fill: d.theme.muted });
    }

    const colors = ['#2563eb', '#059669', '#d97706', '#dc2626'];
    const amp = 22;
    for (let n = 1; n <= levels; n++) {
      const eFrac = isHarmonic ? (n - 0.5) / (levels + 0.3) : (n * n) / (levels * levels + 1.4);
      const ey = bottom - 22 - eFrac * (bottom - top - 52);
      const col = colors[(n - 1) % colors.length];
      const spanScale = isHarmonic ? Math.sqrt(n / levels) * 0.88 + 0.12 : 1;
      const sx1 = (x1 + x2) / 2 - (wellW * spanScale) / 2;
      const sx2 = (x1 + x2) / 2 + (wellW * spanScale) / 2;

      d.line(sx1, ey, sx2, ey, { stroke: d.theme.muted, strokeWidth: 1, dash: '4 3' });
      d.smartText(x2 + 10, ey, `$E_${n}$`, { fontSize: 11.5, anchor: 'start', fill: col });

      const wPts: string[] = [];
      const aPts: string[] = [`M ${sx1.toFixed(1)} ${ey.toFixed(1)}`];
      const samples = 90;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const px = sx1 + t * (sx2 - sx1);
        let val = Math.sin(n * Math.PI * t);
        if (isHarmonic) {
          const u = (t - 0.5) * 2.8;
          val *= Math.exp(-0.5 * u * u) * 1.15;
        }
        if (opts.probability) val = val * val;
        const py = ey - val * amp;
        wPts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
        aPts.push(`L ${px.toFixed(1)} ${py.toFixed(1)}`);
      }
      aPts.push(`L ${sx2.toFixed(1)} ${ey.toFixed(1)} Z`);
      d.path(aPts.join(' '), { fill: col, stroke: 'none', opacity: 0.18 });
      d.path(wPts.join(' '), { stroke: col, strokeWidth: 2.1, fill: 'none' });
    }
  });
}

export interface BandDiagramOptions {
  /** Semiconductor junction/structure (`'pn' | 'mos' | 'hetero' | 'bulk'`). */
  type?: 'pn' | 'mos' | 'hetero' | 'bulk';
  /** Bias / operating regime (`'equilibrium' | 'forward' | 'reverse' | 'accumulation' | 'depletion' | 'inversion' | 'n-type' | 'p-type'`). */
  bias?: 'equilibrium' | 'forward' | 'reverse' | 'accumulation' | 'depletion' | 'inversion' | 'n-type' | 'p-type';
  /** Optional title. */
  title?: string;
}

/**
 * PhD Solid-State & Semiconductor Physics Energy Band Diagram (`pn`, `mos`, `hetero`, `bulk`).
 */
export function drawBandDiagram(d: AkshaDiagram, opts: BandDiagramOptions = {}): void {
  const kind = opts.type ?? 'pn';
  const left = 64;
  const right = d.width - 54;
  const top = 56;
  const bottom = d.height - 46;
  const midX = (left + right) / 2;
  const w = 64;

  d.group({ className: `ad-physics-bands ad-bands-${kind}` }, () => {
    if (kind === 'bulk') {
      const doping = opts.bias === 'n-type' || opts.bias === 'p-type' ? opts.bias : 'intrinsic';
      drawFigureHeader(
        d,
        opts.title ?? `Semiconductor Energy Band Diagram (${doping})`,
        'Conduction Band ($E_c$), Valence Band ($E_v$), Intrinsic Level ($E_i$) & Fermi Level ($E_F$)'
      );
      const ecY = top + 46;
      const evY = bottom - 52;
      const eiY = (ecY + evY) / 2;
      const efY = doping === 'n-type' ? ecY + 26 : doping === 'p-type' ? evY - 26 : eiY;

      d.rect(left, top + 18, right - left, ecY - (top + 18), { rx: 3, fill: d.theme.accent, opacity: 0.12, stroke: 'none' });
      d.rect(left, evY, right - left, bottom - evY - 12, { rx: 3, fill: d.theme.success, opacity: 0.12, stroke: 'none' });
      d.line(left, ecY, right, ecY, { stroke: d.theme.accent, strokeWidth: 2.6 });
      d.line(left, evY, right, evY, { stroke: d.theme.success, strokeWidth: 2.6 });
      d.line(left, eiY, right, eiY, { stroke: d.theme.muted, strokeWidth: 1.2, dash: '3 3' });
      d.line(left, efY, right, efY, { stroke: d.theme.danger, strokeWidth: 2, dash: '6 4' });

      d.smartText(right + 10, ecY, '$E_c$', { fontSize: 12, anchor: 'start', fill: d.theme.accent });
      d.smartText(right + 10, evY, '$E_v$', { fontSize: 12, anchor: 'start', fill: d.theme.success });
      d.smartText(right + 10, eiY + (doping === 'intrinsic' ? 14 : 0), '$E_i$', { fontSize: 11, anchor: 'start', fill: d.theme.muted });
      d.smartText(left - 10, efY, '$E_F$', { fontSize: 12, anchor: 'end', fill: d.theme.danger });
      d.arrow([midX, ecY + 4], [midX, evY - 4], { stroke: d.theme.fg, strokeWidth: 1.5, headSize: 5, double: true, label: '$E_g$' });
      return;
    }

    if (kind === 'mos') {
      const regime = opts.bias === 'accumulation' || opts.bias === 'inversion' ? opts.bias : 'depletion';
      drawFigureHeader(
        d,
        opts.title ?? `MOS Capacitor Band Diagram (${regime})`,
        'Metal Gate ($E_{Fm}$), Oxide Barrier ($\\text{SiO}_2$) & Semiconductor Band Bending'
      );
      const oxL = left + 90;
      const oxR = oxL + 72;
      d.rect(oxL, top + 12, oxR - oxL, bottom - top - 24, { rx: 2, fill: 'rgba(148, 163, 184, 0.22)', stroke: d.theme.border, strokeWidth: 1.5 });
      d.text((oxL + oxR) / 2, bottom - 4, 'SiO2', { fontSize: 10, fill: d.theme.muted });
      d.text((left + oxL) / 2, top + 16, 'Metal', { fontSize: 11, weight: 700 });
      d.text((oxR + right) / 2, top + 16, 'p-Si', { fontSize: 11, weight: 700, fill: d.theme.accent });

      const bend = regime === 'accumulation' ? -24 : regime === 'inversion' ? 54 : 26;
      const efSemi = top + 138;
      const efMetal = efSemi + (regime === 'accumulation' ? -22 : regime === 'inversion' ? 42 : 18);
      d.line(left, efMetal, oxL, efMetal, { stroke: d.theme.danger, strokeWidth: 2, dash: '5 3' });
      d.smartText(left - 8, efMetal, '$E_{Fm}$', { fontSize: 11, anchor: 'end', fill: d.theme.danger });

      const ecBulk = top + 66;
      const evBulk = top + 158;
      const ecSurf = ecBulk + bend;
      const evSurf = evBulk + bend;
      d.path(`M ${oxR} ${ecSurf} Q ${oxR + 54} ${ecBulk}, ${right} ${ecBulk}`, { stroke: d.theme.accent, strokeWidth: 2.5, fill: 'none' });
      d.path(`M ${oxR} ${evSurf} Q ${oxR + 54} ${evBulk}, ${right} ${evBulk}`, { stroke: d.theme.success, strokeWidth: 2.5, fill: 'none' });
      d.line(oxR, efSemi, right, efSemi, { stroke: d.theme.danger, strokeWidth: 1.8, dash: '6 4' });
      d.smartText(right + 8, ecBulk, '$E_c$', { fontSize: 11.5, anchor: 'start', fill: d.theme.accent });
      d.smartText(right + 8, evBulk, '$E_v$', { fontSize: 11.5, anchor: 'start', fill: d.theme.success });
      d.smartText(right + 8, efSemi, '$E_F$', { fontSize: 11.5, anchor: 'start', fill: d.theme.danger });
      return;
    }

    if (kind === 'hetero') {
      drawFigureHeader(
        d,
        opts.title ?? 'Type-I Semiconductor Heterojunction Bands',
        'Bandgap Discontinuities ($\\Delta E_c$, $\\Delta E_v$) & Quantum Well Confinement'
      );
      d.line(midX, top + 12, midX, bottom - 16, { stroke: d.theme.border, strokeWidth: 1.4, dash: '4 3' });
      d.text((left + midX) / 2, top + 14, 'Wide-Gap (AlGaAs)', { fontSize: 11, weight: 700, fill: d.theme.accent });
      d.text((midX + right) / 2, top + 14, 'Narrow-Gap (GaAs)', { fontSize: 11, weight: 700, fill: d.theme.accentSecondary });

      const ec1 = top + 40;
      const ec2 = top + 76;
      const ev1 = bottom - 34;
      const ev2 = bottom - 68;
      d.path(`M ${left} ${ec1} L ${midX} ${ec1} L ${midX} ${ec2} L ${right} ${ec2}`, { stroke: d.theme.accent, strokeWidth: 2.5, fill: 'none' });
      d.path(`M ${left} ${ev1} L ${midX} ${ev1} L ${midX} ${ev2} L ${right} ${ev2}`, { stroke: d.theme.success, strokeWidth: 2.5, fill: 'none' });
      d.line(left, (ec2 + ev2) / 2, right, (ec2 + ev2) / 2, { stroke: d.theme.danger, strokeWidth: 1.6, dash: '6 4' });
      d.smartText(midX + 10, (ec1 + ec2) / 2, '$\\Delta E_c$', { fontSize: 11, anchor: 'start', fill: d.theme.accent });
      d.smartText(midX + 10, (ev1 + ev2) / 2, '$\\Delta E_v$', { fontSize: 11, anchor: 'start', fill: d.theme.success });
      d.smartText(right + 8, ec2, '$E_c$', { fontSize: 11.5, anchor: 'start', fill: d.theme.accent });
      d.smartText(right + 8, ev2, '$E_v$', { fontSize: 11.5, anchor: 'start', fill: d.theme.success });
      return;
    }

    drawFigureHeader(
      d,
      opts.title ?? `p–n Junction Energy Band Diagram (${opts.bias ?? 'Equilibrium'})`,
      'Conduction Band ($E_c$), Valence Band ($E_v$), Fermi Level ($E_F$) & Built-in Potential ($qV_{bi}$)'
    );

    const biasShift = opts.bias === 'forward' ? -24 : opts.bias === 'reverse' ? 28 : 0;
    const ecP = top + 34;
    const evP = ecP + 94;
    const ecN = top + 106 + biasShift;
    const evN = ecN + 94;

    d.rect(midX - w, top + 12, w * 2, bottom - top - 24, { rx: 3, fill: 'rgba(148, 163, 184, 0.12)', stroke: d.theme.border, strokeWidth: 1, dash: '4 3' });
    d.smartText(midX, bottom - 6, 'Depletion Region ($W$)', { fontSize: 10.5, fill: d.theme.muted });
    d.text((left + midX - w) / 2, top + 16, 'p-type', { fontSize: 12, weight: 700, fill: '#2563eb' });
    d.text((midX + w + right) / 2, top + 16, 'n-type', { fontSize: 12, weight: 700, fill: '#dc2626' });

    const bandCurve = (y1: number, y2: number, col: string, labelL: string, labelR: string) => {
      const pathD = `M ${left} ${y1} L ${midX - w} ${y1} C ${midX - w * 0.25} ${y1}, ${midX + w * 0.25} ${y2}, ${midX + w} ${y2} L ${right} ${y2}`;
      d.path(pathD, { stroke: col, strokeWidth: 2.6, fill: 'none' });
      d.smartText(left - 8, y1, labelL, { fontSize: 11.5, anchor: 'end', fill: col });
      d.smartText(right + 8, y2, labelR, { fontSize: 11.5, anchor: 'start', fill: col });
    };

    bandCurve(ecP, ecN, '#2563eb', '$E_c$', '$E_c$');
    bandCurve(evP, evN, '#059669', '$E_v$', '$E_v$');

    d.path(
      `M ${left} ${(ecP + evP) / 2} L ${midX - w} ${(ecP + evP) / 2} C ${midX - w * 0.25} ${(ecP + evP) / 2}, ${midX + w * 0.25} ${(ecN + evN) / 2}, ${midX + w} ${(ecN + evN) / 2} L ${right} ${(ecN + evN) / 2}`,
      { stroke: d.theme.muted, strokeWidth: 1.2, dash: '3 3', fill: 'none' }
    );

    const efY = evP - 22;
    if (biasShift === 0) {
      d.line(left, efY, right, efY, { stroke: '#dc2626', strokeWidth: 1.8, dash: '6 4' });
      d.smartText(right + 8, efY, '$E_F$', { fontSize: 11.5, anchor: 'start', fill: '#dc2626' });
    } else {
      d.line(left, efY, midX + w * 0.4, efY, { stroke: '#dc2626', strokeWidth: 1.8, dash: '6 4' });
      d.line(midX - w * 0.4, ecN + 22, right, ecN + 22, { stroke: '#dc2626', strokeWidth: 1.8, dash: '6 4' });
      d.smartText(left - 8, efY, '$E_{Fp}$', { fontSize: 11, anchor: 'end', fill: '#dc2626' });
      d.smartText(right + 8, ecN + 22, '$E_{Fn}$', { fontSize: 11, anchor: 'start', fill: '#dc2626' });
    }

    d.arrow([left + 26, ecP + 4], [left + 26, evP - 4], { stroke: d.theme.fg, strokeWidth: 1.4, headSize: 5, double: true, label: '$E_g$' });
    d.arrow([midX + w + 28, ecP], [midX + w + 28, ecN], { stroke: '#7c3aed', strokeWidth: 1.5, headSize: 5, double: true, label: '$qV_{bi}$' });
  });
}

export interface SpacetimeOptions {
  beta?: number; // v/c in (-0.8, 0.8)
  title?: string;
}

/**
 * PhD Special Relativity Minkowski Spacetime Diagram with Light Cones ($ct = \pm x$),
 * Lorentz-boosted $(ct', x')$ axes, and invariant calibration hyperbolae.
 */
export function drawSpacetime(d: AkshaDiagram, opts: SpacetimeOptions = {}): void {
  const beta = Math.max(-0.78, Math.min(0.78, opts.beta ?? 0.48));
  const cx = d.width / 2;
  const cy = d.height / 2 + 12;
  const span = Math.min(d.width * 0.38, d.height * 0.38);
  const scale = scaleLinear().domain([-2.5, 2.5]).range([-span, span]);

  d.group({ className: 'ad-physics-spacetime' }, () => {
    drawFigureHeader(d, opts.title ?? 'Minkowski Spacetime Diagram', `Lorentz Boost ($\\beta = v/c = ${beta.toFixed(2)}$), Light Cones & Invariant Hyperbolae`);

    // Future / Past light-cone shading
    d.polygon([[cx, cy], [cx - span, cy - span], [cx + span, cy - span]], { fill: '#facc15', stroke: 'none', opacity: 0.14 });
    d.polygon([[cx, cy], [cx - span, cy + span], [cx + span, cy + span]], { fill: '#facc15', stroke: 'none', opacity: 0.09 });

    // Null light cones (ct = +- x)
    d.line(cx - span, cy + span, cx + span, cy - span, { stroke: '#d97706', strokeWidth: 1.9, dash: '6 4' });
    d.line(cx - span, cy - span, cx + span, cy + span, { stroke: '#d97706', strokeWidth: 1.9, dash: '6 4' });
    d.smartText(cx + span - 8, cy - span + 14, '$ct = x$', { fontSize: 10.5, anchor: 'end', fill: '#b45309' });

    // Invariant hyperbolae c^2 t^2 - x^2 = 1 and -1
    const hPts1: string[] = [];
    const hPts2: string[] = [];
    for (let i = -30; i <= 30; i++) {
      const u = (i / 30) * 1.45;
      const x1 = scale(Math.sinh(u));
      const y1 = -scale(Math.cosh(u));
      hPts1.push(`${i === -30 ? 'M' : 'L'} ${(cx + x1).toFixed(1)} ${(cy + y1).toFixed(1)}`);
      const x2 = scale(Math.cosh(u));
      const y2 = -scale(Math.sinh(u));
      hPts2.push(`${i === -30 ? 'M' : 'L'} ${(cx + x2).toFixed(1)} ${(cy + y2).toFixed(1)}`);
    }
    d.path(hPts1.join(' '), { stroke: d.theme.muted, strokeWidth: 1.2, fill: 'none', opacity: 0.7 });
    d.path(hPts2.join(' '), { stroke: d.theme.muted, strokeWidth: 1.2, fill: 'none', opacity: 0.7 });

    // Stationary frame axes (x, ct)
    d.arrow([cx - span, cy], [cx + span + 10, cy], { stroke: d.theme.fg, strokeWidth: 1.8, headSize: 6 });
    d.arrow([cx, cy + span], [cx, cy - span - 10], { stroke: d.theme.fg, strokeWidth: 1.8, headSize: 6 });
    d.smartText(cx + span + 14, cy, '$x$', { fontSize: 12.5 });
    d.smartText(cx, cy - span - 18, '$ct$', { fontSize: 12.5 });

    // Lorentz-boosted primed frame axes (ct' has slope 1/beta, x' has slope beta)
    const pSpan = span * 0.92;
    d.arrow([cx - pSpan * beta, cy + pSpan], [cx + pSpan * beta, cy - pSpan], { stroke: '#2563eb', strokeWidth: 2.1, headSize: 6 });
    d.arrow([cx - pSpan, cy + pSpan * beta], [cx + pSpan, cy - pSpan * beta], { stroke: '#dc2626', strokeWidth: 2.1, headSize: 6 });
    d.smartText(cx + pSpan * beta + 10, cy - pSpan - 8, "$ct'$", { fontSize: 12.5, fill: '#2563eb' });
    d.smartText(cx + pSpan + 12, cy - pSpan * beta, "$x'$", { fontSize: 12.5, fill: '#dc2626' });

    d.circle(cx, cy, 3.8, { fill: d.theme.fg, stroke: 'none' });
  });
}

// Keep unused import check clean
export { addLinearGradient };
