import { scaleLinear } from 'd3-scale';
import type { AkshaDiagram } from '../core/canvas.js';
import {
  addLinearGradient,
  addRadialGradient,
  drawFigureHeader,
  drawTextbookCallout,
} from '../core/svgDefs.js';
import type { AnatomyOptions } from './bioAnatomy.js';
import {
  getBioPalette,
  renderCustomBioLabels,
  resolveRegionStyle,
  shouldShowDefaultLabels,
} from './bioTheme.js';

export interface NeuronOptions extends AnatomyOptions {
  showSynapseInset?: boolean;
}

/**
 * Neuroscience / Medical Textbook Multipolar Neuron & Chemical Synapse with theme adaptation & highlighting.
 */
export function drawNeuron(d: AkshaDiagram, opts: NeuronOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.54;
  const s = opts.scale ?? Math.min(d.width / 580, d.height / 340);
  const showLabels = shouldShowDefaultLabels(opts);
  const showSynapse = opts.showSynapseInset !== false;
  const pal = getBioPalette(d);
  const themeKey = d.theme.name;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];
  const pt = (dx: number, dy: number) => `${p(dx, dy)[0].toFixed(1)} ${p(dx, dy)[1].toFixed(1)}`;
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const somaGrad = addRadialGradient(d, `neuro-soma-${themeKey}`, [
    { offset: '0%', color: pal.nerveLight },
    { offset: '65%', color: pal.nerveMid },
    { offset: '100%', color: pal.nerveDark, opacity: 0.85 },
  ]);
  const myelinGrad = addLinearGradient(d, `neuro-myelin-${themeKey}`, [
    { offset: '0%', color: pal.nerveLight },
    { offset: '50%', color: pal.conductionColor },
    { offset: '100%', color: pal.conductionColor },
  ]);

  const anchors: Record<string, [number, number]> = {
    dendrites: p(-204, -52),
    soma: p(-162, -2),
    'axon-hillock': p(-112, 0),
    myelin: p(-7, -13),
    'node-of-ranvier': p(21, -24),
    'axon-terminals': p(191, -14),
    synapse: p(165, 86),
  };

  d.group({ className: 'ad-bio-neuron' }, () => {
    drawFigureHeader(d, opts.title ?? 'Multipolar Motor Neuron & Saltatory Conduction', 'Dendritic Arbor, Myelinated Axon (Schwann Cells), Nodes of Ranvier & Synapse');

    const denS = rs('dendrites', pal.nerveDark, 2.3 * s);
    const dendrites = [
      `M ${pt(-168, -22)} Q ${pt(-186, -54)}, ${pt(-212, -72)}`,
      `M ${pt(-190, -52)} L ${pt(-182, -78)}`,
      `M ${pt(-180, -14)} Q ${pt(-214, -22)}, ${pt(-236, -34)}`,
      `M ${pt(-212, -24)} L ${pt(-228, -8)}`,
      `M ${pt(-182, 4)} Q ${pt(-216, 18)}, ${pt(-236, 32)}`,
      `M ${pt(-166, 16)} Q ${pt(-188, 46)}, ${pt(-204, 72)}`,
      `M ${pt(-182, 44)} L ${pt(-164, 68)}`,
      `M ${pt(-150, -26)} Q ${pt(-146, -56)}, ${pt(-158, -78)}`,
    ];
    for (const dPath of dendrites) {
      d.path(dPath, { fill: 'none', ...denS });
    }

    const axS = rs('axon-hillock', pal.nerveStroke, 1.3);
    d.path(
      `M ${pt(-136, -12)} Q ${pt(-112, -4)}, ${pt(-92, -3)} L ${pt(142, -3)} L ${pt(142, 3)} L ${pt(-92, 3)} Q ${pt(-112, 4)}, ${pt(-136, 12)} Z`,
      { fill: pal.nerveMid, ...axS }
    );

    const somaS = rs('soma', pal.nerveStroke, 1.8);
    d.path(
      `M ${pt(-184, -20)} C ${pt(-194, -4)}, ${pt(-186, 22)}, ${pt(-164, 24)} C ${pt(-144, 26)}, ${pt(-128, 12)}, ${pt(-126, 0)} C ${pt(-128, -12)}, ${pt(-144, -28)}, ${pt(-164, -28)} Z`,
      { fill: somaGrad, ...somaS }
    );
    d.circle(...p(-162, -2), 11 * s, { fill: pal.nerveLight, stroke: somaS.stroke, strokeWidth: 1.4, opacity: somaS.opacity });
    d.circle(...p(-162, -2), 4 * s, { fill: pal.nerveStroke, stroke: 'none', opacity: somaS.opacity });

    const myeS = rs('myelin', pal.sulcusStroke, 1.5);
    for (let i = 0; i < 4; i++) {
      const mx = -86 + i * 56;
      d.rect(...p(mx, -13), 46 * s, 26 * s, { rx: 10 * s, fill: myelinGrad, ...myeS });
      d.ellipse(...p(mx + 23, -10), 5.5 * s, 2.6 * s, { fill: pal.conductionColor, stroke: pal.sulcusStroke, strokeWidth: 0.8, opacity: myeS.opacity });
    }

    const nodeS = rs('node-of-ranvier', pal.oxyMid, 1.4);
    for (const nx of [-35, 21, 77]) {
      d.path(`M ${pt(nx - 14, -18)} Q ${pt(nx, -36)}, ${pt(nx + 14, -18)}`, {
        dash: '3 2',
        fill: 'none',
        ...nodeS,
      });
    }

    const termS = rs('axon-terminals', pal.nerveStroke, 1.3);
    for (const [ty, by] of [[-38, -42], [-12, -14], [14, 14], [38, 40]]) {
      d.path(`M ${pt(142, 0)} Q ${pt(166, ty * 0.55)}, ${pt(188, ty)}`, { stroke: termS.stroke, strokeWidth: 2 * s, fill: 'none', opacity: termS.opacity });
      d.circle(...p(191, by), 5 * s, { fill: pal.nerveMid, ...termS });
    }

    if (showSynapse) {
      const ix = 165;
      const iy = 86;
      const synS = rs('synapse', d.theme.border, 1.3);
      d.rect(...p(ix - 82, iy - 42), 164 * s, 84 * s, { rx: 8 * s, fill: d.theme.surface, ...synS });
      d.text(...p(ix, iy - 32), 'Chemical Synapse (Inset)', { fontSize: 9.5 * s, weight: 700, fill: pal.ink });
      d.path(`M ${pt(ix - 24, iy - 22)} L ${pt(ix + 24, iy - 22)} Q ${pt(ix + 28, iy)}, ${pt(ix, iy + 2)} Q ${pt(ix - 28, iy)}, ${pt(ix - 24, iy - 22)} Z`, {
        fill: pal.nerveLight,
        stroke: pal.nerveDark,
        strokeWidth: 1.3,
        opacity: synS.opacity,
      });
      for (const [vx, vy] of [[-8, -12], [6, -14], [0, -5]]) {
        d.circle(...p(ix + vx, iy + vy), 3.2 * s, { fill: pal.conductionColor, stroke: pal.sulcusStroke, strokeWidth: 0.9, opacity: synS.opacity });
      }
      for (const nx of [-6, 0, 6]) {
        d.circle(...p(ix + nx, iy + 7), 1.5 * s, { fill: pal.oxyMid, stroke: 'none', opacity: synS.opacity });
      }
      d.path(`M ${pt(ix - 34, iy + 14)} L ${pt(ix + 34, iy + 14)} L ${pt(ix + 34, iy + 32)} L ${pt(ix - 34, iy + 32)} Z`, {
        fill: pal.csfFill,
        stroke: pal.deoxyMid,
        strokeWidth: 1.3,
        opacity: synS.opacity,
      });
      for (const rx of [-12, 0, 12]) {
        d.rect(...p(ix + rx - 3, iy + 10), 6 * s, 8 * s, { rx: 1.5, fill: pal.deoxyLight, stroke: pal.deoxyDark, strokeWidth: 0.8, opacity: synS.opacity });
      }
    }

    drawTextbookCallout(d, ...p(-204, -52), p(-220, 0)[0], p(-232, 0)[0], p(0, -86)[1], 'Dendrites', { show: showLabels, color: pal.nerveDark });
    drawTextbookCallout(d, ...p(-162, -2), p(-220, 0)[0], p(-232, 0)[0], p(0, 88)[1], 'Soma & Nucleus', { show: showLabels, color: pal.nerveStroke });
    drawTextbookCallout(d, ...p(-112, 0), p(-112, 0)[0], p(-112, 0)[0], p(0, -68)[1], 'Axon hillock', { show: showLabels, color: pal.inkMuted });
    drawTextbookCallout(d, ...p(-7, -13), p(-7, 0)[0], p(-7, 0)[0], p(0, -68)[1], 'Myelin sheath (Schwann cell)', { show: showLabels, color: pal.conductionColor });
    drawTextbookCallout(d, ...p(21, -24), p(21, 0)[0], p(21, 0)[0], p(0, 66)[1], 'Node of Ranvier', { show: showLabels, color: pal.oxyMid, sublabel: 'saltatory conduction' });
    drawTextbookCallout(d, ...p(191, -14), p(222, 0)[0], p(232, 0)[0], p(0, -62)[1], 'Axon terminals', { show: showLabels, color: pal.nerveStroke });

    renderCustomBioLabels(d, opts, pal, anchors, cx, s);
  });
}

/**
 * PhD Physiology: Sarcomere Striated Muscle Ultrastructure with theme adaptation & highlighting.
 */
export function drawSarcomere(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.54;
  const s = opts.scale ?? Math.min(d.width / 580, d.height / 340);
  const showLabels = shouldShowDefaultLabels(opts);
  const pal = getBioPalette(d);
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const anchors: Record<string, [number, number]> = {
    'z-disc': p(-190, 0),
    'm-line': p(0, 0),
    actin: p(-100, 0),
    myosin: p(60, 11),
    titin: p(-148, -11),
  };

  d.group({ className: 'ad-bio-sarcomere' }, () => {
    drawFigureHeader(d, opts.title ?? 'Sarcomere Ultrastructure (Sliding Filament Model)', 'Z-Discs, Actin Thin Filaments, Myosin Cross-Bridges, Titin & Band Architecture');

    const drawBracket = (x1: number, x2: number, y: number, label: string, color: string) => {
      d.path(`M ${p(x1, y + 6)[0]} ${p(x1, y + 6)[1]} L ${p(x1, y)[0]} ${p(x1, y)[1]} L ${p(x2, y)[0]} ${p(x2, y)[1]} L ${p(x2, y + 6)[0]} ${p(x2, y + 6)[1]}`, {
        stroke: color,
        strokeWidth: 1.4,
        fill: 'none',
      });
      d.smartText(...p((x1 + x2) / 2, y - 10), label, { fontSize: 10.5 * s, weight: 700, fill: color });
    };
    drawBracket(-190, -108, -82, 'I-Band', pal.deoxyMid);
    drawBracket(-108, 108, -96, 'A-Band (Anisotropic)', pal.oxyMid);
    drawBracket(-38, 38, -74, 'H-Zone', pal.conductionColor);

    const zS = rs('z-disc', pal.ink, 3.4 * s);
    for (const zx of [-190, 190]) {
      const pts: string[] = [];
      for (let i = 0; i <= 12; i++) {
        const py = -58 + i * 10;
        const px = zx + (i % 2 === 0 ? -4 : 4);
        pts.push(`${i === 0 ? 'M' : 'L'} ${p(px, py)[0].toFixed(1)} ${p(px, py)[1].toFixed(1)}`);
      }
      d.path(pts.join(' '), { fill: 'none', ...zS });
    }

    const mS = rs('m-line', pal.nerveDark, 3 * s);
    d.line(...p(0, -56), ...p(0, 62), { dash: '6 3', ...mS });

    const actS = rs('actin', pal.deoxyMid, 3.2 * s);
    for (const ry of [-44, -22, 0, 22, 44]) {
      d.line(...p(-186, ry), ...p(-38, ry), actS);
      d.line(...p(38, ry), ...p(186, ry), actS);
    }

    const titS = rs('titin', pal.lymphMain, 1.5);
    const myoS = rs('myosin', pal.oxyStroke, 1.1);
    for (const my of [-33, -11, 11, 33]) {
      d.path(`M ${p(-186, my)[0]} ${p(-186, my)[1]} L ${p(-112, my)[0]} ${p(-112, my)[1]}`, {
        dash: '2 2',
        ...titS,
      });
      d.path(`M ${p(112, my)[0]} ${p(112, my)[1]} L ${p(186, my)[0]} ${p(186, my)[1]}`, {
        dash: '2 2',
        ...titS,
      });
      d.rect(...p(-110, my - 3.5), 220 * s, 7 * s, { rx: 3 * s, fill: pal.oxyMid, ...myoS });
      for (const hx of [-96, -78, -60, -42, 42, 60, 78, 96]) {
        d.circle(...p(hx, my - 5.5), 2.2 * s, { fill: pal.oxyLight, stroke: myoS.stroke, strokeWidth: 0.7, opacity: myoS.opacity });
        d.circle(...p(hx, my + 5.5), 2.2 * s, { fill: pal.oxyLight, stroke: myoS.stroke, strokeWidth: 0.7, opacity: myoS.opacity });
      }
    }

    if (showLabels) {
      d.smartText(...p(-190, 78), 'Z-Disc', { fontSize: 11 * s, weight: 700, fill: pal.ink });
      d.smartText(...p(0, 78), 'M-Line', { fontSize: 11 * s, weight: 700, fill: pal.nerveDark });
      d.smartText(...p(190, 78), 'Z-Disc', { fontSize: 11 * s, weight: 700, fill: pal.ink });
      d.smartText(...p(-146, 98), 'Titin (elastic)', { fontSize: 10.2 * s, fill: pal.lymphMain, weight: 600 });
      d.smartText(...p(-72, 98), 'Actin (thin filament)', { fontSize: 10.2 * s, fill: pal.deoxyMid, weight: 600 });
      d.smartText(...p(78, 98), 'Myosin + cross-bridges', { fontSize: 10.2 * s, fill: pal.oxyMid, weight: 600 });
    }
    renderCustomBioLabels(d, opts, pal, anchors, cx, s);
  });
}

/**
 * PhD Electrophysiology: Neuronal Action Potential (Vm in mV) & Ion Channel Conductances (g_Na, g_K).
 */
export function drawActionPotential(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const left = 64;
  const right = d.width - 42;
  const top = 48;
  const bottom = d.height - 48;
  const xScale = scaleLinear().domain([0, 5]).range([left, right]);
  const yScale = scaleLinear().domain([-90, 45]).range([bottom, top]);
  const pal = getBioPalette(d);
  const showLabels = shouldShowDefaultLabels(opts);

  d.group({ className: 'ad-bio-action-potential' }, () => {
    drawFigureHeader(d, opts.title ?? 'Neuronal Action Potential & Ion Conductance', 'Hodgkin–Huxley Membrane Potential Waveform (mV) vs Time (ms)');

    for (const mv of [-80, -70, -55, -20, 0, 20, 40]) {
      const py = yScale(mv);
      const isRef = mv === -70 || mv === -55 || mv === 0;
      d.line(left, py, right, py, {
        stroke: mv === -55 ? pal.oxyMid : d.theme.grid,
        strokeWidth: isRef ? 1.2 : 0.9,
        dash: mv === -55 ? '5 3' : mv === -70 ? '3 3' : undefined,
      });
      d.text(left - 8, py, String(mv), { fontSize: 10, anchor: 'end', fill: mv === -55 ? pal.oxyMid : d.theme.muted });
    }
    for (let t = 0; t <= 5; t++) {
      const px = xScale(t);
      d.line(px, top, px, bottom, { stroke: d.theme.grid, strokeWidth: 0.9 });
      d.text(px, bottom + 14, String(t), { fontSize: 10.5, fill: d.theme.muted });
    }

    d.line(left, top, left, bottom, { stroke: d.theme.fg, strokeWidth: 1.5 });
    d.line(left, bottom, right, bottom, { stroke: d.theme.fg, strokeWidth: 1.5 });
    d.smartText(18, (top + bottom) / 2, 'Membrane Potential $V_m$ (mV)', { fontSize: 11, rotate: -90, fill: d.theme.fg });
    d.smartText((left + right) / 2, bottom + 32, 'Time (ms)', { fontSize: 11.5, fill: d.theme.fg });

    const vmAt = (t: number) => {
      if (t < 0.8) return -70;
      if (t < 1.1) return -70 + ((t - 0.8) / 0.3) * 15;
      const u = t - 1.1;
      const spike = 102 * Math.exp(-Math.pow((u - 0.55) / 0.36, 2));
      const ahp = -14 * Math.exp(-Math.pow((u - 1.55) / 0.72, 2));
      return -70 + 15 * Math.exp(-u * 1.4) + spike + ahp;
    };

    const gNaAt = (t: number) => {
      const u = t - 1.1;
      if (u < 0) return -88;
      return -88 + 68 * Math.exp(-Math.pow((u - 0.42) / 0.28, 2));
    };
    const gKAt = (t: number) => {
      const u = t - 1.1;
      if (u < 0) return -88;
      return -88 + 46 * Math.exp(-Math.pow((u - 0.95) / 0.52, 2));
    };

    const vmPts: string[] = [];
    const naPts: string[] = [];
    const kPts: string[] = [];
    for (let i = 0; i <= 140; i++) {
      const t = (i / 140) * 5;
      const px = xScale(t).toFixed(1);
      vmPts.push(`${i === 0 ? 'M' : 'L'} ${px} ${yScale(vmAt(t)).toFixed(1)}`);
      naPts.push(`${i === 0 ? 'M' : 'L'} ${px} ${yScale(gNaAt(t)).toFixed(1)}`);
      kPts.push(`${i === 0 ? 'M' : 'L'} ${px} ${yScale(gKAt(t)).toFixed(1)}`);
    }

    d.path(naPts.join(' '), { stroke: pal.conductionColor, strokeWidth: 1.8, dash: '5 3', fill: 'none' });
    d.path(kPts.join(' '), { stroke: pal.lymphMain, strokeWidth: 1.8, dash: '2 2', fill: 'none' });
    d.path(vmPts.join(' '), { stroke: pal.deoxyLight, strokeWidth: 2.8, fill: 'none' });

    if (showLabels) {
      d.smartText(xScale(0.45), yScale(-64), 'Resting (-70 mV)', { fontSize: 10, fill: d.theme.muted });
      d.smartText(xScale(4.35), yScale(-51), 'Threshold (-55 mV)', { fontSize: 10, fill: pal.oxyMid, weight: 600 });
      d.smartText(xScale(1.65), yScale(38), 'Peak (+32 mV)', { fontSize: 10.5, weight: 700, fill: pal.deoxyLight });
      d.smartText(xScale(1.22), yScale(-10), 'Depolarization (Na+)', { fontSize: 9.8, anchor: 'end', fill: pal.deoxyLight });
      d.smartText(xScale(2.15), yScale(-8), 'Repolarization (K+)', { fontSize: 9.8, anchor: 'start', fill: pal.deoxyLight });
      d.smartText(xScale(2.95), yScale(-83), 'Hyperpolarization (Refractory)', { fontSize: 9.8, anchor: 'start', fill: d.theme.muted });
      d.smartText(xScale(1.55), yScale(-28), '$g_{Na}$', { fontSize: 10.5, fill: pal.conductionColor });
      d.smartText(xScale(2.38), yScale(-46), '$g_K$', { fontSize: 10.5, fill: pal.lymphMain });
    }
  });
}

/**
 * Medical Renal Physiology: Nephron Ultrastructure with theme adaptation & highlighting.
 */
export function drawNephron(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.55;
  const s = opts.scale ?? Math.min(d.width / 580, d.height / 340);
  const showLabels = shouldShowDefaultLabels(opts);
  const pal = getBioPalette(d);
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];
  const pt = (dx: number, dy: number) => `${p(dx, dy)[0].toFixed(1)} ${p(dx, dy)[1].toFixed(1)}`;
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const anchors: Record<string, [number, number]> = {
    glomerulus: p(-158, -54),
    pct: p(-62, -54),
    'loop-of-henle': p(-42, 42),
    dct: p(68, -50),
    'collecting-duct': p(118, 66),
  };

  d.group({ className: 'ad-bio-nephron' }, () => {
    drawFigureHeader(d, opts.title ?? 'Renal Nephron & Countercurrent Loop', 'Glomerular Filtration, Tubular Reabsorption & Osmolarity Gradient');

    d.rect(...p(-240, -96), 480 * s, 94 * s, { rx: 4, fill: pal.silhouetteFill, stroke: 'none', opacity: 0.65 });
    d.rect(...p(-240, -2), 480 * s, 114 * s, { rx: 4, fill: pal.myoLight, stroke: 'none', opacity: 0.14 });
    d.line(...p(-240, -2), ...p(240, -2), { stroke: d.theme.muted, strokeWidth: 1, dash: '5 4' });
    d.text(...p(-228, -82), 'Renal Cortex (300 mOsm/L)', { fontSize: 9.5 * s, anchor: 'start', fill: d.theme.muted, weight: 600 });
    d.text(...p(-228, 98), 'Renal Medulla (up to 1200 mOsm/L)', { fontSize: 9.5 * s, anchor: 'start', fill: d.theme.muted, weight: 600 });

    const tubS = rs('loop-of-henle', pal.conductionColor, 9.5 * s);
    const tubulePath = [
      `M ${pt(-136, -54)}`,
      `C ${pt(-114, -76)}, ${pt(-88, -68)}, ${pt(-80, -46)}`,
      `C ${pt(-72, -26)}, ${pt(-52, -70)}, ${pt(-42, -46)}`,
      `L ${pt(-42, 68)}`,
      `C ${pt(-42, 92)}, ${pt(6, 92)}, ${pt(6, 68)}`,
      `L ${pt(6, -16)}`,
      `C ${pt(6, -58)}, ${pt(38, -70)}, ${pt(54, -46)}`,
      `C ${pt(66, -28)}, ${pt(86, -64)}, ${pt(108, -44)}`,
      `L ${pt(118, -44)}`,
    ].join(' ');
    d.path(tubulePath, { fill: 'none', ...tubS });
    d.path(tubulePath, { stroke: pal.nerveLight, strokeWidth: 6.2 * s, fill: 'none', opacity: tubS.opacity });

    const colS = rs('collecting-duct', pal.lymphStroke, 11 * s);
    d.path(`M ${pt(118, -74)} L ${pt(118, 96)}`, { fill: 'none', ...colS });
    d.path(`M ${pt(118, -74)} L ${pt(118, 96)}`, { stroke: pal.lymphNode, strokeWidth: 7.5 * s, fill: 'none', opacity: colS.opacity });
    d.line(...p(122, 10), ...p(144, -6), { stroke: colS.stroke, strokeWidth: 5 * s, opacity: colS.opacity });
    d.line(...p(122, 46), ...p(144, 30), { stroke: colS.stroke, strokeWidth: 5 * s, opacity: colS.opacity });

    const glomS = rs('glomerulus', pal.oxyMid, 2);
    d.circle(...p(-154, -54), 22 * s, { fill: pal.nerveLight, stroke: pal.conductionColor, strokeWidth: 2, opacity: glomS.opacity });
    d.path(
      `M ${pt(-194, -64)} L ${pt(-168, -60)} C ${pt(-154, -70)}, ${pt(-142, -52)}, ${pt(-158, -44)} C ${pt(-168, -42)}, ${pt(-150, -56)}, ${pt(-166, -46)} L ${pt(-194, -42)}`,
      { stroke: glomS.stroke, strokeWidth: 3 * s, fill: 'none', opacity: glomS.opacity }
    );

    if (showLabels) {
      drawTextbookCallout(d, ...p(-158, -54), p(-178, 0)[0], p(-184, 0)[0], p(0, -18)[1], 'Glomerulus & Bowman capsule', { show: showLabels, color: pal.oxyMid });
      drawTextbookCallout(d, ...p(-62, -54), p(-62, 0)[0], p(-62, 0)[0], p(0, -82)[1], 'Proximal convoluted tubule', { show: showLabels, color: pal.conductionColor });
      drawTextbookCallout(d, ...p(-42, 42), p(-92, 0)[0], p(-104, 0)[0], p(0, 44)[1], 'Loop of Henle (Descending)', { show: showLabels, color: pal.conductionColor });
      drawTextbookCallout(d, ...p(6, 28), p(48, 0)[0], p(58, 0)[0], p(0, 28)[1], 'Ascending limb (NaCl)', { show: showLabels, color: pal.conductionColor });
      drawTextbookCallout(d, ...p(68, -50), p(68, 0)[0], p(68, 0)[0], p(0, -82)[1], 'Distal convoluted tubule', { show: showLabels, color: pal.conductionColor });
      drawTextbookCallout(d, ...p(118, 66), p(150, 0)[0], p(160, 0)[0], p(0, 68)[1], 'Collecting duct (ADH)', { show: showLabels, color: pal.lymphMain });
    }
    renderCustomBioLabels(d, opts, pal, anchors, cx, s);
  });
}
