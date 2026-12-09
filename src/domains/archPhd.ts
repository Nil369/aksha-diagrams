import type { AkshaDiagram } from '../core/canvas.js';
import { addLinearGradient, drawFigureHeader } from '../core/svgDefs.js';

export interface SequenceMessage {
  from: string;
  to: string;
  label: string;
  style?: 'solid' | 'dashed';
  color?: string;
}

export interface SequenceDiagramOptions {
  participants: string[];
  messages: SequenceMessage[];
  title?: string;
}

/**
 * Publication-ready UML Sequence / Distributed Protocol Diagram with participant lifelines,
 * activation bars, synchronous arrows, and dashed return/async arrows.
 */
export function drawSequenceDiagram(d: AkshaDiagram, opts: SequenceDiagramOptions): void {
  const parts = opts.participants;
  const msgs = opts.messages;
  if (parts.length === 0) return;

  const top = opts.title ? 48 : 28;
  const boxH = 34;
  const bottom = d.height - 24;
  const marginX = 56;
  const spanW = d.width - marginX * 2;
  const colStep = parts.length > 1 ? spanW / (parts.length - 1) : 0;
  const xMap = new Map<string, number>();

  d.group({ className: 'ad-arch-sequence' }, () => {
    drawFigureHeader(d, opts.title ?? 'Distributed Protocol Sequence Diagram');

    parts.forEach((p, idx) => {
      const cx = parts.length === 1 ? d.width / 2 : marginX + idx * colStep;
      xMap.set(p, cx);
      const bw = Math.min(116, Math.max(78, p.length * 7.8 + 20));
      d.rect(cx - bw / 2, top, bw, boxH, { rx: 6, fill: d.theme.surface, stroke: d.theme.accent, strokeWidth: 1.8 });
      d.text(cx, top + boxH / 2, p, { fontSize: 11.5, weight: 700, fill: d.theme.fg });
      d.line(cx, top + boxH, cx, bottom, { stroke: d.theme.muted, strokeWidth: 1.2, dash: '5 4' });
    });

    const msgTop = top + boxH + 22;
    const stepY = msgs.length > 0 ? Math.min(36, (bottom - msgTop - 10) / msgs.length) : 30;

    msgs.forEach((m, idx) => {
      const x1 = xMap.get(m.from);
      const x2 = xMap.get(m.to);
      if (x1 === undefined || x2 === undefined) return;
      const y = msgTop + idx * stepY;
      const col = m.color ?? (m.style === 'dashed' ? d.theme.muted : d.theme.fg);

      // Small activation block on target lifeline
      d.rect(x2 - 4, y - 6, 8, Math.max(14, stepY * 0.6), {
        rx: 2,
        fill: d.theme.accent,
        stroke: 'none',
        opacity: 0.25,
      });

      if (Math.abs(x1 - x2) < 2) {
        // Self-call loop
        d.path(`M ${x1} ${y} L ${x1 + 32} ${y} L ${x1 + 32} ${y + 14} L ${x1 + 4} ${y + 14}`, {
          stroke: col,
          strokeWidth: 1.7,
          fill: 'none',
        });
        d.arrow([x1 + 12, y + 14], [x1 + 4, y + 14], { stroke: col, strokeWidth: 1.7, headSize: 5 });
        d.smartText(x1 + 38, y + 7, m.label, { fontSize: 10.5, anchor: 'start', fill: col });
      } else {
        d.arrow([x1, y], [x2, y], {
          stroke: col,
          strokeWidth: 1.8,
          dash: m.style === 'dashed' ? '5 3' : undefined,
          headSize: 6,
        });
        const pillW = Math.max(44, m.label.length * 6.4 + 12);
        d.rect((x1 + x2) / 2 - pillW / 2, y - 16, pillW, 14, {
          rx: 4,
          fill: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg,
          stroke: 'none',
          opacity: 0.9,
        });
        d.smartText((x1 + x2) / 2, y - 9, m.label, { fontSize: 10.5, fill: col, weight: 600 });
      }
    });
  });
}

export interface FsmStateSpec {
  id: string;
  label?: string;
  accepting?: boolean;
  initial?: boolean;
}

export interface FsmTransitionSpec {
  from: string;
  to: string;
  label: string;
  bend?: number;
}

export interface FsmOptions {
  states?: FsmStateSpec[];
  transitions?: FsmTransitionSpec[];
  title?: string;
}

/**
 * PhD Theory of Computation Finite Automaton (DFA / NFA / Markov Chain) with initial entry arrow,
 * double-ring accepting states, self-loops, and curved transition arcs.
 */
export function drawAutomaton(d: AkshaDiagram, opts: FsmOptions = {}): void {
  const states: FsmStateSpec[] = opts.states ?? [
    { id: 'q0', label: '$q_0$', initial: true },
    { id: 'q1', label: '$q_1$' },
    { id: 'q2', label: '$q_2$', accepting: true },
  ];
  const transitions: FsmTransitionSpec[] = opts.transitions ?? [
    { from: 'q0', to: 'q0', label: '0' },
    { from: 'q0', to: 'q1', label: '1' },
    { from: 'q1', to: 'q0', label: '0', bend: 0.25 },
    { from: 'q1', to: 'q2', label: '1' },
    { from: 'q2', to: 'q2', label: '0, 1' },
  ];

  const n = states.length;
  if (n === 0) return;

  const cy = d.height / 2 + 18;
  const r = 24;
  const margin = 96;
  const stepX = n > 1 ? (d.width - margin * 2) / (n - 1) : 0;
  const pos = new Map<string, [number, number]>();

  d.group({ className: 'ad-arch-fsm' }, () => {
    drawFigureHeader(d, opts.title ?? 'Deterministic Finite Automaton (DFA)', 'State Transition Graph with Initial & Accepting States');

    states.forEach((st, i) => {
      const sx = n === 1 ? d.width / 2 : margin + i * stepX;
      pos.set(st.id, [sx, cy]);
    });

    for (const tr of transitions) {
      const p1 = pos.get(tr.from);
      const p2 = pos.get(tr.to);
      if (!p1 || !p2) continue;

      if (tr.from === tr.to) {
        // Self-loop above state
        const [sx, sy] = p1;
        const mId = d.ensureArrowMarker(d.theme.fg, 6, 'arrow');
        d.el('path', {
          d: `M ${(sx - 10).toFixed(1)} ${(sy - r + 2).toFixed(1)} C ${(sx - 24).toFixed(1)} ${(sy - r - 44).toFixed(1)}, ${(sx + 24).toFixed(1)} ${(sy - r - 44).toFixed(1)}, ${(sx + 10).toFixed(1)} ${(sy - r + 2).toFixed(1)}`,
          fill: 'none',
          stroke: d.theme.fg,
          'stroke-width': 1.8,
          'marker-end': `url(#${mId})`,
        });
        d.smartText(sx, sy - r - 38, tr.label, { fontSize: 11.5, weight: 600, fill: d.theme.accent });
      } else {
        const dx = p2[0] - p1[0];
        const dy = p2[1] - p1[1];
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;
        const sx = p1[0] + ux * (r + 2);
        const sy = p1[1] + uy * (r + 2);
        const ex = p2[0] - ux * (r + 4);
        const ey = p2[1] - uy * (r + 4);
        const bend = tr.bend ?? (dx < 0 ? 0.28 : -0.14);
        const mx = (sx + ex) / 2 + nx * len * bend;
        const my = (sy + ey) / 2 + ny * len * bend;
        const mId = d.ensureArrowMarker(d.theme.fg, 6, 'arrow');
        d.el('path', {
          d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          fill: 'none',
          stroke: d.theme.fg,
          'stroke-width': 1.8,
          'marker-end': `url(#${mId})`,
        });
        d.smartText((sx + ex) / 2 + nx * len * bend * 0.55, (sy + ey) / 2 + ny * len * bend * 0.55 - 10, tr.label, {
          fontSize: 11.5,
          weight: 600,
          fill: d.theme.accent,
        });
      }
    }

    states.forEach((st) => {
      const [sx, sy] = pos.get(st.id)!;
      if (st.initial) {
        d.arrow([sx - r - 38, sy], [sx - r - 3, sy], { stroke: d.theme.accent, strokeWidth: 2, headSize: 6 });
        d.text(sx - r - 42, sy, 'start', { fontSize: 10, anchor: 'end', fill: d.theme.muted });
      }
      d.circle(sx, sy, r, { fill: d.theme.surface, stroke: st.accepting ? '#059669' : d.theme.fg, strokeWidth: 2 });
      if (st.accepting) {
        d.circle(sx, sy, r - 5, { fill: 'none', stroke: '#059669', strokeWidth: 1.5 });
      }
      d.smartText(sx, sy, st.label ?? st.id, { fontSize: 13.5, weight: 700 });
    });
  });
}

export interface NeuralNetOptions {
  layers?: number[];
  labels?: string[];
  type?: 'mlp' | 'transformer';
  title?: string;
}

/**
 * PhD Deep Learning Neural Network (`mlp` multi-layer perceptron or `transformer` attention block).
 */
export function drawNeuralNet(d: AkshaDiagram, opts: NeuralNetOptions = {}): void {
  const kind = opts.type ?? 'mlp';

  d.group({ className: `ad-arch-neural ad-neural-${kind}` }, () => {
    if (kind === 'transformer') {
      drawFigureHeader(d, opts.title ?? 'Transformer Encoder–Decoder Block', 'Multi-Head Self-Attention, Residual LayerNorm & Feed-Forward Sublayers');
      const drawBlock = (x: number, y: number, w: number, h: number, label: string, col: string) => {
        const grad = addLinearGradient(d, `tr-${col.replace(/[^a-zA-Z0-9]/g, '')}`, [
          { offset: '0%', color: col, opacity: 0.22 },
          { offset: '100%', color: col, opacity: 0.08 },
        ]);
        d.rect(x, y, w, h, { rx: 6, fill: grad, stroke: col, strokeWidth: 1.7 });
        d.smartText(x + w / 2, y + h / 2, label, { fontSize: 11, weight: 600 });
      };

      const ex = d.width * 0.28;
      const dx = d.width * 0.72;
      d.rect(ex - 96, 62, 192, d.height - 96, { rx: 10, fill: 'none', stroke: d.theme.border, strokeWidth: 1.4, dash: '5 3' });
      d.text(ex, 74, 'Encoder (N×)', { fontSize: 10.5, weight: 700, fill: d.theme.muted });
      drawBlock(ex - 78, d.height - 92, 156, 36, 'Multi-Head Attention', '#d97706');
      drawBlock(ex - 78, d.height - 142, 156, 30, 'Add & LayerNorm', '#059669');
      drawBlock(ex - 78, d.height - 198, 156, 36, 'Feed Forward (MLP)', '#2563eb');
      drawBlock(ex - 78, d.height - 248, 156, 30, 'Add & LayerNorm', '#059669');

      d.rect(dx - 96, 62, 192, d.height - 96, { rx: 10, fill: 'none', stroke: d.theme.border, strokeWidth: 1.4, dash: '5 3' });
      d.text(dx, 74, 'Decoder (N×)', { fontSize: 10.5, weight: 700, fill: d.theme.muted });
      drawBlock(dx - 78, d.height - 92, 156, 36, 'Masked Self-Attention', '#d97706');
      drawBlock(dx - 78, d.height - 146, 156, 36, 'Cross-Attention (Q, K, V)', '#7c3aed');
      drawBlock(dx - 78, d.height - 200, 156, 36, 'Feed Forward (MLP)', '#2563eb');
      drawBlock(dx - 78, d.height - 248, 156, 30, 'Linear + Softmax', '#dc2626');

      // Cross-attention K, V bridge
      d.arrow([ex + 78, d.height - 233], [dx - 78, d.height - 128], { stroke: '#7c3aed', strokeWidth: 1.8, headSize: 6, label: 'K, V' });
      return;
    }

    const layers = opts.layers ?? [3, 5, 5, 2];
    const labels = opts.labels ?? ['Input', 'Hidden 1', 'Hidden 2', 'Output'];
    drawFigureHeader(d, opts.title ?? 'Deep Feedforward Neural Network', `Architecture: [${layers.join(' → ')}]`);

    const left = 84;
    const right = d.width - 84;
    const top = 66;
    const bottom = d.height - 48;
    const colStep = layers.length > 1 ? (right - left) / (layers.length - 1) : 0;
    const layerColors = ['#059669', '#2563eb', '#7c3aed', '#d55e00'];

    const coords: Array<Array<[number, number]>> = layers.map((count, li) => {
      const lx = left + li * colStep;
      const spanH = Math.min(bottom - top, count * 44);
      const y0 = (top + bottom) / 2 - spanH / 2 + 16;
      const dy = count > 1 ? (spanH - 32) / (count - 1) : 0;
      return Array.from({ length: count }, (_, ni) => [lx, count === 1 ? (top + bottom) / 2 : y0 + ni * dy]);
    });

    // Connections first
    for (let li = 0; li < coords.length - 1; li++) {
      for (const [x1, y1] of coords[li]) {
        for (const [x2, y2] of coords[li + 1]) {
          d.line(x1, y1, x2, y2, { stroke: d.theme.muted, strokeWidth: 0.9, opacity: 0.45 });
        }
      }
    }

    // Neurons on top
    coords.forEach((nodes, li) => {
      const col = layerColors[li % layerColors.length];
      nodes.forEach(([nx, ny]) => {
        d.circle(nx, ny, 12, { fill: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg, stroke: col, strokeWidth: 2 });
        d.circle(nx, ny, 6, { fill: col, stroke: 'none', opacity: 0.35 });
      });
      if (labels[li]) {
        d.text(nodes[0][0], bottom + 18, labels[li], { fontSize: 10.8, weight: 600, fill: col });
      }
    });
  });
}
