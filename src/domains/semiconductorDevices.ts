import type { AkshaDiagram } from '../core/canvas.js';
import { addLinearGradient, drawFigureHeader } from '../core/svgDefs.js';
import { getArchState, registerArchEdge, registerArchNode } from './arch.js';
import type { LogicGateType } from './semiconductors.js';

export interface PnJunctionOptions {
  /** Bias state (`'equilibrium' | 'forward' | 'reverse'`). */
  bias?: 'equilibrium' | 'forward' | 'reverse';
  /** Show space-charge ion grid and majority/minority carriers (default `true`). */
  showCarriers?: boolean;
  /** Optional title. */
  title?: string;
}

/**
 * Draws a P–N Junction Diode physical cross-section showing P/N doped regions,
 * bias-modulated Depletion Region width, fixed space-charge ions, and built-in electric field $\vec{E}_0$.
 */
export function drawPnJunction(d: AkshaDiagram, opts: PnJunctionOptions = {}): void {
  const bias = opts.bias ?? 'equilibrium';
  const cx = d.width * 0.5;
  const cy = d.height * 0.54;
  const boxW = 360;
  const boxH = 126;
  const left = cx - boxW / 2;
  const top = cy - boxH / 2;
  const depHalf = bias === 'forward' ? 24 : bias === 'reverse' ? 76 : 44;

  const pGrad = addLinearGradient(d, 'pn-p', [
    { offset: '0%', color: d.theme.accent, opacity: 0.22 },
    { offset: '100%', color: d.theme.accent, opacity: 0.1 },
  ]);
  const nGrad = addLinearGradient(d, 'pn-n', [
    { offset: '0%', color: d.theme.danger, opacity: 0.1 },
    { offset: '100%', color: d.theme.danger, opacity: 0.22 },
  ]);

  d.group({ className: `ad-semi-pn ad-pn-${bias}` }, () => {
    drawFigureHeader(
      d,
      opts.title ?? `p–n Junction Cross-Section (${bias.charAt(0).toUpperCase() + bias.slice(1)} Bias)`,
      bias === 'forward'
        ? 'Narrowed Depletion Width & Majority Carrier Injection'
        : bias === 'reverse'
        ? 'Widened Space-Charge Depletion Zone ($W \\propto \\sqrt{V_{bi} + V_R}$)'
        : 'Thermal Equilibrium: Drift-Diffusion Balance & Built-in Field $\\vec{E}_0$'
    );

    // P-region, N-region, and Depletion zone
    d.rect(left, top, boxW / 2 - depHalf, boxH, { rx: 4, fill: pGrad, stroke: d.theme.accent, strokeWidth: 1.8 });
    d.rect(cx + depHalf, top, boxW / 2 - depHalf, boxH, { rx: 4, fill: nGrad, stroke: d.theme.danger, strokeWidth: 1.8 });
    d.rect(cx - depHalf, top, depHalf * 2, boxH, { rx: 0, fill: d.theme.surface, stroke: d.theme.border, strokeWidth: 1.4, dash: '4 3' });

    // Anode & Cathode contacts + leads
    d.rect(left - 12, top + 16, 12, boxH - 32, { rx: 2, fill: d.theme.muted, stroke: d.theme.fg, strokeWidth: 1.4 });
    d.rect(left + boxW, top + 16, 12, boxH - 32, { rx: 2, fill: d.theme.muted, stroke: d.theme.fg, strokeWidth: 1.4 });
    d.line(left - 54, cy, left - 12, cy, { stroke: d.theme.fg, strokeWidth: 2 });
    d.line(left + boxW + 12, cy, left + boxW + 54, cy, { stroke: d.theme.fg, strokeWidth: 2 });
    d.text(left - 34, cy - 14, bias === 'forward' ? '+ (A)' : bias === 'reverse' ? '− (A)' : 'Anode', {
      fontSize: 10.5,
      weight: 600,
      fill: d.theme.accent,
    });
    d.text(left + boxW + 34, cy - 14, bias === 'forward' ? '− (K)' : bias === 'reverse' ? '+ (K)' : 'Cathode', {
      fontSize: 10.5,
      weight: 600,
      fill: d.theme.danger,
    });

    d.text((left + cx - depHalf) / 2, top + 20, 'p-type ($N_A$)', { fontSize: 11.5, weight: 700, fill: d.theme.accent });
    d.text((cx + depHalf + left + boxW) / 2, top + 20, 'n-type ($N_D$)', { fontSize: 11.5, weight: 700, fill: d.theme.danger });

    // Space-charge fixed ions inside depletion region (- on p-side, + on n-side)
    if (opts.showCarriers !== false) {
      for (const dy of [-28, 0, 28]) {
        d.circle(cx - depHalf * 0.5, cy + dy, 8, { fill: 'none', stroke: d.theme.accent, strokeWidth: 1.3 });
        d.text(cx - depHalf * 0.5, cy + dy, '−', { fontSize: 11, weight: 700, fill: d.theme.accent });
        d.circle(cx + depHalf * 0.5, cy + dy, 8, { fill: 'none', stroke: d.theme.danger, strokeWidth: 1.3 });
        d.text(cx + depHalf * 0.5, cy + dy, '+', { fontSize: 11, weight: 700, fill: d.theme.danger });
      }
      if (bias === 'forward') {
        d.arrow([cx - depHalf - 28, cy - 42], [cx + 8, cy - 42], { stroke: d.theme.accent, strokeWidth: 1.9, headSize: 5, label: '$h^+$' });
        d.arrow([cx + depHalf + 28, cy + 42], [cx - 8, cy + 42], { stroke: d.theme.danger, strokeWidth: 1.9, headSize: 5, label: '$e^-$' });
      }
    }

    // Built-in E-field arrow (n -> p)
    d.arrow([cx + depHalf - 6, top - 16], [cx - depHalf + 6, top - 16], {
      stroke: d.theme.warning,
      strokeWidth: 1.8,
      headSize: 5,
      label: '$\\vec{E}_0$',
    });
    d.smartText(cx, top + boxH + 18, `Depletion Width $W$ (${bias})`, { fontSize: 11, fill: d.theme.muted });
  });
}

export interface BjtCrossSectionOptions {
  /** Transistor polarity (`'npn' | 'pnp'`). */
  type?: 'npn' | 'pnp';
  /** Operating mode (`'active' | 'saturation' | 'cutoff'`). */
  mode?: 'active' | 'saturation' | 'cutoff';
  /** Optional title. */
  title?: string;
}

/**
 * Draws a Planar BJT (`npn` or `pnp`) semiconductor device cross-section showing Emitter, Base,
 * Collector wells, oxide passivation, depletion boundaries, and carrier transport.
 */
export function drawBjtCrossSection(d: AkshaDiagram, opts: BjtCrossSectionOptions = {}): void {
  const kind = opts.type ?? 'npn';
  const mode = opts.mode ?? 'active';
  const cx = d.width * 0.5;
  const cy = d.height * 0.58;
  const subW = 350;
  const subH = 136;
  const left = cx - subW / 2;
  const top = cy - subH / 2;
  const isNpn = kind === 'npn';

  const colFill = isNpn ? d.theme.accent : d.theme.danger;
  const baseFill = isNpn ? d.theme.danger : d.theme.accent;

  d.group({ className: `ad-semi-bjt ad-bjt-${kind}` }, () => {
    drawFigureHeader(
      d,
      opts.title ?? `${kind.toUpperCase()} Bipolar Junction Transistor Cross-Section`,
      `Mode: ${mode.charAt(0).toUpperCase() + mode.slice(1)} · Emitter–Base & Collector–Base Junctions`
    );

    // Collector substrate
    d.rect(left, top, subW, subH, { rx: 4, fill: colFill, opacity: 0.14, stroke: colFill, strokeWidth: 2 });
    d.text(left + subW - 48, top + subH - 22, isNpn ? 'n-Collector' : 'p-Collector', {
      fontSize: 11,
      weight: 700,
      fill: colFill,
    });

    // Base well
    const baseW = 210;
    const baseH = 82;
    const baseX = cx - baseW / 2 - 20;
    d.rect(baseX, top, baseW, baseH, { rx: 4, fill: baseFill, opacity: 0.2, stroke: baseFill, strokeWidth: 1.8 });
    d.text(baseX + baseW - 36, top + baseH - 16, isNpn ? 'p-Base' : 'n-Base', {
      fontSize: 10.5,
      weight: 700,
      fill: baseFill,
    });

    // Emitter well inside Base
    const emW = 104;
    const emH = 42;
    const emX = baseX + 24;
    d.rect(emX, top, emW, emH, { rx: 4, fill: colFill, opacity: 0.34, stroke: colFill, strokeWidth: 1.8 });
    d.text(emX + emW / 2, top + 22, isNpn ? 'n+ Emitter' : 'p+ Emitter', {
      fontSize: 10.5,
      weight: 700,
      fill: d.theme.fg,
    });

    // SiO2 passivation spacers & E/B/C contacts
    for (const [cxContact, label, col] of [
      [emX + emW / 2, 'E', colFill],
      [baseX + baseW - 26, 'B', baseFill],
      [left + subW - 32, 'C', colFill],
    ] as const) {
      d.rect(cxContact - 14, top - 10, 28, 10, { rx: 1, fill: d.theme.muted, stroke: d.theme.fg, strokeWidth: 1.2 });
      d.line(cxContact, top - 10, cxContact, top - 34, { stroke: d.theme.fg, strokeWidth: 2 });
      d.circle(cxContact, top - 34, 4, { fill: col, stroke: d.theme.fg, strokeWidth: 1.2 });
      d.text(cxContact, top - 48, label, { fontSize: 12, weight: 700, fill: col });
    }

    if (mode !== 'cutoff') {
      d.arrow([emX + emW / 2, top + 46], [emX + emW / 2, top + subH - 16], {
        stroke: d.theme.warning,
        strokeWidth: 2.2,
        headSize: 5.5,
        label: isNpn ? '$e^-$ flux' : '$h^+$ flux',
      });
    }
  });
}

export interface MosfetOptions {
  /** MOSFET channel type (`'nmos' | 'pmos'`). */
  type?: 'nmos' | 'pmos';
  /** Bias regime (`'cutoff' | 'linear' | 'saturation'`). */
  bias?: 'cutoff' | 'linear' | 'saturation';
  /** Show inversion channel & depletion boundary (default `true`). */
  showChannel?: boolean;
  /** Optional title. */
  title?: string;
}

/**
 * Draws a Planar MOSFET (`nmos` or `pmos`) cross-section showing Body/Substrate,
 * $n^+$/$p^+$ Source & Drain wells, $\\text{SiO}_2$ Gate Oxide, Gate, and bias-dependent
 * inversion channel (`cutoff`, `linear`, or pinched-off `saturation`).
 */
export function drawMosfet(d: AkshaDiagram, opts: MosfetOptions = {}): void {
  const kind = opts.type ?? 'nmos';
  const bias = opts.bias ?? 'saturation';
  const isNmos = kind === 'nmos';
  const cx = d.width * 0.5;
  const cy = d.height * 0.6;
  const subW = 360;
  const subH = 128;
  const left = cx - subW / 2;
  const top = cy - subH / 2;

  const bodyCol = isNmos ? d.theme.accent : d.theme.danger;
  const sdCol = isNmos ? d.theme.danger : d.theme.accent;

  d.group({ className: `ad-semi-mosfet ad-mosfet-${kind} ad-bias-${bias}` }, () => {
    drawFigureHeader(
      d,
      opts.title ?? `${kind.toUpperCase()} Device Cross-Section (${bias.charAt(0).toUpperCase() + bias.slice(1)})`,
      bias === 'saturation'
        ? 'Channel Pinch-Off at Drain ($V_{DS} \\geq V_{GS} - V_{th}$)'
        : bias === 'linear'
        ? 'Continuous Inversion Channel ($V_{GS} > V_{th},\\; V_{DS} < V_{GS} - V_{th}$)'
        : 'Subthreshold / Cutoff ($V_{GS} < V_{th}$, No Inversion Channel)'
    );

    // Body substrate
    d.rect(left, top, subW, subH, { rx: 4, fill: bodyCol, opacity: 0.14, stroke: bodyCol, strokeWidth: 2 });
    d.text(cx, top + subH - 22, isNmos ? 'p-type Substrate (Body)' : 'n-type Body / n-Well', {
      fontSize: 11,
      weight: 700,
      fill: bodyCol,
    });

    // Source & Drain heavily doped wells
    const wellW = 86;
    const wellH = 48;
    const sX = left + 22;
    const dX = left + subW - 22 - wellW;
    d.rect(sX, top, wellW, wellH, { rx: 4, fill: sdCol, opacity: 0.34, stroke: sdCol, strokeWidth: 1.8 });
    d.rect(dX, top, wellW, wellH, { rx: 4, fill: sdCol, opacity: 0.34, stroke: sdCol, strokeWidth: 1.8 });
    d.text(sX + wellW / 2, top + 24, isNmos ? 'n+ Source' : 'p+ Source', { fontSize: 10.5, weight: 700, fill: d.theme.fg });
    d.text(dX + wellW / 2, top + 24, isNmos ? 'n+ Drain' : 'p+ Drain', { fontSize: 10.5, weight: 700, fill: d.theme.fg });

    // Gate Oxide (SiO2) + Gate Electrode
    const gateL = sX + wellW - 8;
    const gateR = dX + 8;
    d.rect(gateL, top - 12, gateR - gateL, 12, { rx: 1, fill: d.theme.warning, opacity: 0.32, stroke: d.theme.warning, strokeWidth: 1.3 });
    d.rect(gateL + 6, top - 28, gateR - gateL - 12, 16, { rx: 2, fill: d.theme.muted, stroke: d.theme.fg, strokeWidth: 1.5 });
    d.text(cx, top - 20, 'Gate (Poly-Si)', { fontSize: 9.5, weight: 700, fill: '#ffffff' });

    // Inversion channel & depletion envelope
    if (opts.showChannel !== false) {
      d.path(
        `M ${sX - 8} ${top + wellH} Q ${cx} ${top + wellH + 34}, ${dX + wellW + 8} ${top + wellH}`,
        { fill: 'none', stroke: d.theme.border, strokeWidth: 1.4, dash: '4 3' }
      );
      if (bias === 'linear') {
        d.rect(sX + wellW, top + 2, dX - (sX + wellW), 10, { rx: 1, fill: sdCol, opacity: 0.65, stroke: 'none' });
      } else if (bias === 'saturation') {
        const pinchX = dX - 24;
        d.path(
          `M ${sX + wellW} ${top + 1} L ${pinchX} ${top + 3} L ${sX + wellW} ${top + 13} Z`,
          { fill: sdCol, opacity: 0.72, stroke: 'none' }
        );
        d.text(pinchX + 12, top + 24, 'Pinch-off', { fontSize: 9.5, fill: d.theme.warning, weight: 600 });
      }
    }

    // Terminals: S, G, D, B
    for (const [tx, ty, targetY, lbl] of [
      [sX + wellW / 2, top, top - 44, 'S'],
      [cx, top - 28, top - 52, 'G'],
      [dX + wellW / 2, top, top - 44, 'D'],
    ] as const) {
      d.line(tx, ty, tx, targetY, { stroke: d.theme.fg, strokeWidth: 1.8 });
      d.circle(tx, targetY, 3.8, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 1.5 });
      d.text(tx, targetY - 12, lbl, { fontSize: 11.5, weight: 700 });
    }
    d.line(cx, top + subH, cx, top + subH + 22, { stroke: d.theme.fg, strokeWidth: 1.8 });
    d.text(cx + 12, top + subH + 18, 'B', { fontSize: 11.5, weight: 700 });
  });
}

export interface CmosInverterOptions {
  /** Display view (`'cross-section' | 'both'`). */
  view?: 'cross-section' | 'both';
  /** Optional title. */
  title?: string;
}

/**
 * Draws an n-well CMOS Inverter cross-section (PMOS in n-well + NMOS in p-substrate)
 * with STI isolation and complementary $V_{DD} / V_{\\text{in}} / V_{\\text{out}} / GND$ rails.
 */
export function drawCmosInverter(d: AkshaDiagram, opts: CmosInverterOptions = {}): void {
  const cx = d.width * 0.5;
  const cy = d.height * 0.62;
  const w = 440;
  const h = 118;
  const left = cx - w / 2;
  const top = cy - h / 2;

  d.group({ className: 'ad-semi-cmos' }, () => {
    drawFigureHeader(
      d,
      opts.title ?? 'CMOS Inverter (n-Well Cross-Section)',
      'Complementary PMOS (Pull-Up in n-Well) & NMOS (Pull-Down in p-Substrate)'
    );

    // p-substrate
    d.rect(left, top, w, h, { rx: 4, fill: d.theme.accent, opacity: 0.14, stroke: d.theme.accent, strokeWidth: 1.8 });
    d.text(cx + 110, top + h - 18, 'p-Substrate', { fontSize: 11, weight: 700, fill: d.theme.accent });

    // n-well for PMOS (left half)
    d.rect(left + 14, top, w * 0.44, h * 0.72, { rx: 4, fill: d.theme.danger, opacity: 0.14, stroke: d.theme.danger, strokeWidth: 1.6 });
    d.text(left + w * 0.23, top + h * 0.58, 'n-Well (PMOS)', { fontSize: 10.5, weight: 700, fill: d.theme.danger });

    // PMOS p+ source/drain & Gate
    for (const wx of [left + 32, left + 132]) {
      d.rect(wx, top, 44, 30, { rx: 3, fill: d.theme.accent, opacity: 0.34, stroke: d.theme.accent, strokeWidth: 1.5 });
      d.text(wx + 22, top + 15, 'p+', { fontSize: 10, weight: 700 });
    }
    const pGateX = left + 104;
    d.rect(pGateX - 24, top - 18, 48, 12, { rx: 2, fill: d.theme.muted, stroke: d.theme.fg, strokeWidth: 1.3 });

    // STI Isolation trench
    d.rect(cx - 10, top, 20, 32, { rx: 2, fill: d.theme.warning, opacity: 0.35, stroke: d.theme.warning, strokeWidth: 1.2 });
    d.text(cx, top + 44, 'STI', { fontSize: 9, fill: d.theme.warning, weight: 700 });

    // NMOS n+ drain/source & Gate
    for (const wx of [left + w - 176, left + w - 76]) {
      d.rect(wx, top, 44, 30, { rx: 3, fill: d.theme.danger, opacity: 0.34, stroke: d.theme.danger, strokeWidth: 1.5 });
      d.text(wx + 22, top + 15, 'n+', { fontSize: 10, weight: 700 });
    }
    const nGateX = left + w - 104;
    d.rect(nGateX - 24, top - 18, 48, 12, { rx: 2, fill: d.theme.muted, stroke: d.theme.fg, strokeWidth: 1.3 });

    // Shared Vin bus connecting both gates
    d.path(`M ${pGateX} ${top - 18} L ${pGateX} ${top - 48} L ${nGateX} ${top - 48} L ${nGateX} ${top - 18}`, {
      fill: 'none',
      stroke: d.theme.accentSecondary,
      strokeWidth: 2,
    });
    d.line(cx, top - 48, cx, top - 66, { stroke: d.theme.accentSecondary, strokeWidth: 2 });
    d.smartText(cx, top - 78, '$V_{\\text{in}}$', { fontSize: 12, fill: d.theme.accentSecondary });

    // Shared Vout bus connecting PMOS drain & NMOS drain
    const pDrainX = left + 154;
    const nDrainX = left + w - 154;
    d.path(`M ${pDrainX} ${top} L ${pDrainX} ${top - 32} L ${nDrainX} ${top - 32} L ${nDrainX} ${top}`, {
      fill: 'none',
      stroke: d.theme.success,
      strokeWidth: 2,
    });
    d.smartText(cx, top - 38, '$V_{\\text{out}}$', { fontSize: 11.5, fill: d.theme.success });

    // VDD & GND rails
    d.line(left + 54, top, left + 54, top - 44, { stroke: d.theme.danger, strokeWidth: 2 });
    d.smartText(left + 54, top - 56, '$V_{DD}$', { fontSize: 11.5, fill: d.theme.danger });
    d.line(left + w - 54, top, left + w - 54, top - 44, { stroke: d.theme.fg, strokeWidth: 2 });
    d.text(left + w - 54, top - 56, 'GND', { fontSize: 11, weight: 700, fill: d.theme.fg });
  });
}

export interface LogicCircuitGateSpec {
  id: string;
  type: LogicGateType | 'INPUT' | 'OUTPUT';
  label?: string;
}

export interface LogicCircuitEdgeSpec {
  from: string;
  to: string;
  label?: string;
}

export interface LogicCircuitOptions {
  /** Built-in preset (`'half-adder' | 'sr-latch' | 'mux2'`) or custom netlist via `gates` & `connections`. */
  preset?: 'half-adder' | 'sr-latch' | 'mux2';
  /** Custom logic gate nodes routed via `elkjs`. */
  gates?: LogicCircuitGateSpec[];
  /** Custom interconnections routed via `elkjs`. */
  connections?: LogicCircuitEdgeSpec[];
  /** Optional title. */
  title?: string;
}

/**
 * Digital Logic Circuit builder powered by `elkjs` layered orthogonal routing
 * (async in `render()`, deterministic layered fallback in `renderSync()`).
 */
export function drawLogicCircuit(d: AkshaDiagram, opts: LogicCircuitOptions = {}): void {
  const preset = opts.preset ?? 'half-adder';
  let gates = opts.gates;
  let conns = opts.connections;

  if (!gates || gates.length === 0) {
    if (preset === 'sr-latch') {
      gates = [
        { id: 'S', type: 'INPUT', label: 'S' },
        { id: 'R', type: 'INPUT', label: 'R' },
        { id: 'G1', type: 'NOR', label: 'NOR 1' },
        { id: 'G2', type: 'NOR', label: 'NOR 2' },
        { id: 'Q', type: 'OUTPUT', label: 'Q' },
        { id: 'Qn', type: 'OUTPUT', label: "Q'" },
      ];
      conns = [
        { from: 'R', to: 'G1' },
        { from: 'S', to: 'G2' },
        { from: 'G1', to: 'Q' },
        { from: 'G2', to: 'Qn' },
        { from: 'G1', to: 'G2', label: 'fb' },
      ];
    } else if (preset === 'mux2') {
      gates = [
        { id: 'D0', type: 'INPUT', label: 'D0' },
        { id: 'D1', type: 'INPUT', label: 'D1' },
        { id: 'SEL', type: 'INPUT', label: 'S' },
        { id: 'INV', type: 'NOT', label: 'NOT' },
        { id: 'A1', type: 'AND', label: 'AND 1' },
        { id: 'A2', type: 'AND', label: 'AND 2' },
        { id: 'OR1', type: 'OR', label: 'OR' },
        { id: 'Y', type: 'OUTPUT', label: 'Y' },
      ];
      conns = [
        { from: 'SEL', to: 'INV' },
        { from: 'D0', to: 'A1' },
        { from: 'INV', to: 'A1' },
        { from: 'D1', to: 'A2' },
        { from: 'SEL', to: 'A2' },
        { from: 'A1', to: 'OR1' },
        { from: 'A2', to: 'OR1' },
        { from: 'OR1', to: 'Y' },
      ];
    } else {
      gates = [
        { id: 'A', type: 'INPUT', label: 'A' },
        { id: 'B', type: 'INPUT', label: 'B' },
        { id: 'XOR1', type: 'XOR', label: 'XOR' },
        { id: 'AND1', type: 'AND', label: 'AND' },
        { id: 'SUM', type: 'OUTPUT', label: 'Sum' },
        { id: 'CARRY', type: 'OUTPUT', label: 'Carry' },
      ];
      conns = [
        { from: 'A', to: 'XOR1' },
        { from: 'B', to: 'XOR1' },
        { from: 'A', to: 'AND1' },
        { from: 'B', to: 'AND1' },
        { from: 'XOR1', to: 'SUM' },
        { from: 'AND1', to: 'CARRY' },
      ];
    }
  }

  d.group({ className: `ad-semi-logic-circuit ad-logic-${preset}` }, () => {
    drawFigureHeader(
      d,
      opts.title ?? `Digital Logic Circuit (${preset.toUpperCase()})`,
      'ELK Orthogonal Netlist Routing'
    );
  });

  getArchState(d).topReserve = 40;
  for (const g of gates) {
    const nodeType = g.type === 'INPUT' ? 'client' : g.type === 'OUTPUT' ? 'storage' : 'service';
    registerArchNode(d, g.id, g.label ?? g.type, {
      type: nodeType,
      sublabel: g.type !== 'INPUT' && g.type !== 'OUTPUT' ? 'Logic Gate' : undefined,
      width: g.type === 'INPUT' || g.type === 'OUTPUT' ? 76 : 96,
      height: 44,
    });
  }

  for (const c of conns ?? []) {
    registerArchEdge(d, c.from, c.to, { label: c.label });
  }
}
