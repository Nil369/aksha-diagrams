import { AkshaDiagram, parseAdScript, parseFenceMeta, renderAd, wrapFigure } from 'aksha-diagrams';
import type { RenderOptions, RenderResult } from 'aksha-diagrams';
import type { AkshaDiagram as SourceAkshaDiagram } from '../../../src/core/canvas.js';
import type { PointInput } from '../../../src/types.js';
import {
  drawDigestiveSystem,
  drawHumanBrain,
  drawHumanHeart,
  drawLymphaticSystem,
  drawMuscularSystem,
  drawPlantDiagram,
  drawReproductiveSystem,
  drawRespiratorySystem,
  drawSkeletalSystem,
} from '../../../src/domains/bioAnatomy.js';
import {
  drawBattery,
  drawDiode,
  drawInductor,
  drawLogicGate,
  drawPendulum,
  drawTransistor,
  type LogicGateType,
} from '../../../src/domains/semiconductors.js';
import {
  drawEnergyDiagram,
  drawOrbital,
  drawTitrationCurve,
  type OrbitalType,
} from '../../../src/domains/chemProfiles.js';
import { drawConic, drawNumberLine, drawVenn } from '../../../src/domains/mathVisuals.js';

const PALETTE = ['#0072b2', '#e69f00', '#009e73', '#d55e00', '#cc79a7', '#56b4e9'];

const EXTENDED_COMMANDS = new Set([
  'piechart',
  'donutchart',
  'bubbleplot',
  'scatterplot',
  'slice',
  'bubble',
  'heart',
  'respiratory',
  'digestive',
  'brain',
  'reproductive',
  'skeletal',
  'muscular',
  'lymphatic',
  'plant',
  'battery',
  'inductor',
  'diode',
  'transistor',
  'logicgate',
  'pendulum',
  'orbital',
  'energydiagram',
  'titrationcurve',
  'venn',
  'numberline',
  'conic',
]);

function strVal(v: unknown): string | undefined {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return undefined;
}

function numVal(v: unknown, fallback: number): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function optNumVal(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function boolVal(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') {
    if (v.toLowerCase() === 'true') return true;
    if (v.toLowerCase() === 'false') return false;
  }
  return fallback;
}

function pointVal(v: unknown, fallback: [number, number] = [0, 0]): PointInput {
  if (Array.isArray(v) && v.length >= 2) {
    return [numVal(v[0], fallback[0]), numVal(v[1], fallback[1])];
  }
  return fallback;
}

/**
 * Renders any `ad` script via `aksha-diagrams` plus extended PCMB, Semiconductor,
 * Anatomical/Botanical Biology, and Statistical Chart primitives cleanly in both SSR and browser.
 */
export async function renderPreview(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): Promise<RenderResult> {
  const normalizedScript = script
    .replace(/^(\s*domain\s+)(?:semiconductors?|electronics)\b/gim, '$1physics')
    .replace(/^(\s*domain\s+)biology\b/gim, '$1bio')
    .replace(/^(\s*domain\s+)chemistry\b/gim, '$1chem')
    .replace(/^(\s*domain\s+)math(?:ematics|s)?\b/gim, '$1math');

  const parsed = parseAdScript(normalizedScript);
  const hasExtended = parsed.commands.some((c) => EXTENDED_COMMANDS.has(c.name.toLowerCase()));

  // Always strip conflicting `theme="..."` from fenceMetaRaw if `options.theme` is explicitly supplied
  let cleanMeta = fenceMetaRaw ?? '';
  if (options.theme && cleanMeta) {
    cleanMeta = cleanMeta.replace(/\btheme\s*=\s*(?:"[^"]*"|'[^']*'|[^\s]+)/gi, '').trim();
  }

  const base = await renderAd(normalizedScript, options, cleanMeta);
  if (!hasExtended) {
    return base;
  }

  const meta = parseFenceMeta(cleanMeta);
  const themeName = options.theme ?? parsed.theme ?? meta.theme ?? 'default';
  const diagram = await AkshaDiagram.create({
    width: base.width,
    height: base.height,
    padding: options.padding ?? parsed.padding ?? 24,
    theme: themeName,
    domain: base.domain,
    idSeed: `${cleanMeta}\next\n${normalizedScript}`,
    meta: { ...meta, theme: themeName },
  });
  const d = diagram as unknown as SourceAkshaDiagram;

  const slices: Array<{ label: string; value: number; color?: string }> = [];
  const bubbles: Array<{ x: number; y: number; size: number; label?: string; color?: string }> = [];

  for (const cmd of parsed.commands) {
    const n = cmd.name.toLowerCase();
    const a = cmd.args;
    const k = cmd.kwargs;

    if (n === 'slice') {
      slices.push({
        label: String(k.label ?? k.name ?? a[0] ?? `Slice ${slices.length + 1}`),
        value: Number(k.value ?? a[1] ?? 1),
        color: k.color ? String(k.color) : undefined,
      });
    } else if (n === 'piechart' || n === 'donutchart') {
      const raw = k.slices ?? a[0];
      const list = Array.isArray(raw)
        ? raw
            .filter((x) => Array.isArray(x) && x.length >= 2)
            .map((x) => {
              const arr = x as unknown[];
              return { label: String(arr[0]), value: Number(arr[1]), color: arr[2] ? String(arr[2]) : undefined };
            })
        : slices;
      drawPie(diagram, list, {
        title: k.title ? String(k.title) : undefined,
        donut: n === 'donutchart' || Boolean(k.donut),
      });
    } else if (n === 'bubble') {
      bubbles.push({
        x: Number(k.x ?? a[0] ?? 0),
        y: Number(k.y ?? a[1] ?? 0),
        size: Number(k.size ?? k.r ?? a[2] ?? 12),
        label: k.label ?? a[3] ? String(k.label ?? a[3]) : undefined,
        color: k.color ?? a[4] ? String(k.color ?? a[4]) : undefined,
      });
    } else if (n === 'bubbleplot' || n === 'scatterplot') {
      const raw = k.points ?? a[0];
      const list = Array.isArray(raw)
        ? raw
            .filter((x) => Array.isArray(x) && x.length >= 2)
            .map((x) => {
              const arr = x as unknown[];
              return {
                x: Number(arr[0]),
                y: Number(arr[1]),
                size: arr[2] !== undefined ? Number(arr[2]) : 12,
                label: arr[3] ? String(arr[3]) : undefined,
                color: arr[4] ? String(arr[4]) : undefined,
              };
            })
        : bubbles;
      drawBubble(diagram, list, {
        title: k.title ? String(k.title) : undefined,
        xLabel: k.xLabel ? String(k.xLabel) : undefined,
        yLabel: k.yLabel ? String(k.yLabel) : undefined,
      });
    } else if (n === 'heart') {
      drawHumanHeart(d, { cx: optNumVal(k.cx ?? k.x ?? a[0]), cy: optNumVal(k.cy ?? k.y ?? a[1]), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'respiratory') {
      drawRespiratorySystem(d, { cx: optNumVal(k.cx ?? k.x ?? a[0]), cy: optNumVal(k.cy ?? k.y ?? a[1]), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'digestive') {
      drawDigestiveSystem(d, { cx: optNumVal(k.cx ?? k.x ?? a[0]), cy: optNumVal(k.cy ?? k.y ?? a[1]), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'brain') {
      drawHumanBrain(d, { cx: optNumVal(k.cx ?? k.x ?? a[0]), cy: optNumVal(k.cy ?? k.y ?? a[1]), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'reproductive') {
      drawReproductiveSystem(d, { type: strVal(k.type ?? a[0]) as 'female' | 'male' | undefined, cx: optNumVal(k.cx ?? k.x), cy: optNumVal(k.cy ?? k.y), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'skeletal') {
      drawSkeletalSystem(d, { cx: optNumVal(k.cx ?? k.x ?? a[0]), cy: optNumVal(k.cy ?? k.y ?? a[1]), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'muscular') {
      drawMuscularSystem(d, { cx: optNumVal(k.cx ?? k.x ?? a[0]), cy: optNumVal(k.cy ?? k.y ?? a[1]), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'lymphatic') {
      drawLymphaticSystem(d, { cx: optNumVal(k.cx ?? k.x ?? a[0]), cy: optNumVal(k.cy ?? k.y ?? a[1]), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'plant') {
      drawPlantDiagram(d, { type: strVal(k.type ?? a[0]) as 'cell' | 'flower' | 'photosynthesis' | undefined, cx: optNumVal(k.cx ?? k.x), cy: optNumVal(k.cy ?? k.y), scale: optNumVal(k.scale), showLabels: boolVal(k.labels ?? k.showLabels, true), title: strVal(k.title) });
    } else if (n === 'battery') {
      drawBattery(d, pointVal(k.from ?? a[0], [80, 120]), pointVal(k.to ?? a[1], [180, 120]), { cells: optNumVal(k.cells), voltage: strVal(k.voltage ?? k.value ?? a[2]), label: strVal(k.label), stroke: strVal(k.stroke ?? k.color) });
    } else if (n === 'inductor') {
      drawInductor(d, pointVal(k.from ?? a[0], [80, 120]), pointVal(k.to ?? a[1], [220, 120]), { loops: optNumVal(k.loops), radius: optNumVal(k.radius ?? k.r), core: boolVal(k.core, false), label: strVal(k.label ?? k.value ?? a[2]), stroke: strVal(k.stroke ?? k.color) });
    } else if (n === 'diode') {
      drawDiode(d, pointVal(k.from ?? a[0], [100, 120]), pointVal(k.to ?? a[1], [220, 120]), { type: strVal(k.type ?? a[2]) as 'pn' | 'zener' | 'led' | 'photodiode' | undefined, label: strVal(k.label ?? a[3]), stroke: strVal(k.stroke ?? k.color), fill: strVal(k.fill) });
    } else if (n === 'transistor') {
      drawTransistor(d, numVal(k.x ?? a[0], d.width / 2), numVal(k.y ?? a[1], d.height / 2), { type: strVal(k.type ?? a[2]) as 'npn' | 'pnp' | 'nmos' | 'pmos' | undefined, label: strVal(k.label ?? a[3]), stroke: strVal(k.stroke ?? k.color), showPins: boolVal(k.showPins, true) });
    } else if (n === 'logicgate') {
      drawLogicGate(d, numVal(k.x ?? a[0], d.width / 2), numVal(k.y ?? a[1], d.height / 2), { type: strVal(k.type ?? a[2]) as LogicGateType | undefined, inputs: Array.isArray(k.inputs) ? k.inputs.map(String) : undefined, output: strVal(k.output ?? k.out), label: strVal(k.label), stroke: strVal(k.stroke ?? k.color), fill: strVal(k.fill) });
    } else if (n === 'pendulum') {
      drawPendulum(d, numVal(k.x ?? k.pivotX ?? a[0], d.width / 2), numVal(k.y ?? k.pivotY ?? a[1], 44), { length: optNumVal(k.length ?? k.len), angleDeg: optNumVal(k.angle ?? k.angleDeg ?? a[2]), bobRadius: optNumVal(k.bobRadius ?? k.r), label: strVal(k.label), showArc: boolVal(k.showArc, true), stroke: strVal(k.stroke ?? k.color), fill: strVal(k.fill) });
    } else if (n === 'orbital') {
      drawOrbital(d, numVal(k.x ?? a[0], d.width / 2), numVal(k.y ?? a[1], d.height / 2), { type: strVal(k.type ?? a[2]) as OrbitalType | undefined, scale: optNumVal(k.scale), label: strVal(k.label), positiveColor: strVal(k.positiveColor), negativeColor: strVal(k.negativeColor) });
    } else if (n === 'energydiagram') {
      drawEnergyDiagram(d, { type: strVal(k.type ?? a[0]) as 'exothermic' | 'endothermic' | undefined, catalyst: boolVal(k.catalyst, false), reactantsLabel: strVal(k.reactantsLabel ?? k.reactants), productsLabel: strVal(k.productsLabel ?? k.products), eaLabel: strVal(k.eaLabel ?? k.ea), dhLabel: strVal(k.dhLabel ?? k.dh), title: strVal(k.title) });
    } else if (n === 'titrationcurve') {
      drawTitrationCurve(d, { eqVolume: optNumVal(k.eqVolume ?? k.eq ?? a[0]), eqPh: optNumVal(k.eqPh ?? a[1]), initialPh: optNumVal(k.initialPh), finalPh: optNumVal(k.finalPh), maxVolume: optNumVal(k.maxVolume), title: strVal(k.title) });
    } else if (n === 'venn') {
      drawVenn(d, { sets: optNumVal(k.sets ?? a[0]), labels: Array.isArray(k.labels) ? k.labels.map(String) : undefined, items: Array.isArray(k.items) ? k.items.map(String) : undefined, intersection: strVal(k.intersection), universal: strVal(k.universal), colors: Array.isArray(k.colors) ? k.colors.map(String) : undefined, title: strVal(k.title) });
    } else if (n === 'numberline') {
      const closedRaw = k.closed ?? k.closedPoints;
      const openRaw = k.open ?? k.openPoints;
      drawNumberLine(d, { min: optNumVal(k.min ?? a[0]), max: optNumVal(k.max ?? a[1]), step: optNumVal(k.step), closedPoints: Array.isArray(closedRaw) ? closedRaw.map((v) => numVal(v, 0)) : undefined, openPoints: Array.isArray(openRaw) ? openRaw.map((v) => numVal(v, 0)) : undefined, highlight: Array.isArray(k.highlight) ? k.highlight.map((v) => numVal(v, 0)) : undefined, title: strVal(k.title) });
    } else if (n === 'conic') {
      drawConic(d, { type: strVal(k.type ?? a[0]) as 'ellipse' | 'parabola' | 'hyperbola' | undefined, a: optNumVal(k.a), b: optNumVal(k.b), showFoci: boolVal(k.showFoci, true), showDirectrix: boolVal(k.showDirectrix, true), showAsymptotes: boolVal(k.showAsymptotes, true), title: strVal(k.title) });
    }
  }

  const extSvg = diagram.toSvg();
  const extDefsMatch = extSvg.match(/<defs>([\s\S]*?)<\/defs>/i);
  const extRootMatch = extSvg.match(/<g class="ad-root">([\s\S]*)<\/g>\s*<\/svg>\s*$/i);
  const extDefs = extDefsMatch?.[1] ?? '';
  const extRoot = extRootMatch?.[1] ?? '';

  let mergedSvg = base.svg;
  if (extDefs) {
    if (/<defs\s*\/>/i.test(mergedSvg)) {
      mergedSvg = mergedSvg.replace(/<defs\s*\/>/i, `<defs>${extDefs}</defs>`);
    } else {
      mergedSvg = mergedSvg.replace(/<\/defs>/i, `${extDefs}</defs>`);
    }
  }
  if (extRoot) {
    if (/<g class="ad-root"\s*\/>/i.test(mergedSvg)) {
      mergedSvg = mergedSvg.replace(/<g class="ad-root"\s*\/>/i, `<g class="ad-root">${extRoot}</g>`);
    } else {
      mergedSvg = mergedSvg.replace(/<\/g>\s*<\/svg>\s*$/i, `${extRoot}</g></svg>`);
    }
  }

  return {
    ...base,
    svg: mergedSvg,
    html: wrapFigure(mergedSvg, base.meta),
  };
}

function drawPie(
  d: AkshaDiagram,
  slices: Array<{ label: string; value: number; color?: string }>,
  opts: { title?: string; donut?: boolean }
) {
  const valid = slices.filter((s) => s.value > 0);
  if (valid.length === 0) return;
  const total = valid.reduce((a, b) => a + b.value, 0);
  const r = Math.min(d.width * 0.28, d.height * 0.36);
  const cx = d.width * 0.36;
  const cy = d.height * 0.54;
  const innerR = opts.donut ? r * 0.52 : 0;

  if (opts.title) d.text(d.width / 2, 26, opts.title, { fontSize: 14.5, weight: 700 });

  let angle = -Math.PI / 2;
  valid.forEach((s, idx) => {
    const frac = s.value / total;
    const span = frac * Math.PI * 2;
    const end = angle + span;
    const col = s.color ?? PALETTE[idx % PALETTE.length];
    const largeArc = span > Math.PI ? 1 : 0;
    const x1 = cx + r * Math.cos(angle);
    const y1 = cy + r * Math.sin(angle);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);

    let pathD: string;
    if (innerR > 0) {
      const ix1 = cx + innerR * Math.cos(end);
      const iy1 = cy + innerR * Math.sin(end);
      const ix2 = cx + innerR * Math.cos(angle);
      const iy2 = cy + innerR * Math.sin(angle);
      pathD = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${ix1.toFixed(2)} ${iy1.toFixed(2)} A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)} Z`;
    } else {
      pathD = `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
    }
    d.path(pathD, { fill: col, stroke: d.theme.bg === 'transparent' ? '#ffffff' : d.theme.bg, strokeWidth: 1.8 });

    if (frac >= 0.06) {
      const mid = angle + span / 2;
      const lr = innerR > 0 ? (r + innerR) / 2 : r * 0.64;
      d.text(cx + lr * Math.cos(mid), cy + lr * Math.sin(mid), `${Math.round(frac * 100)}%`, {
        fontSize: 11.5,
        fill: '#ffffff',
        weight: 700,
      });
    }
    angle = end;
  });

  const legX = cx + r + 34;
  const startY = cy - ((valid.length - 1) * 26) / 2;
  valid.forEach((s, idx) => {
    const col = s.color ?? PALETTE[idx % PALETTE.length];
    const ly = startY + idx * 26;
    const pct = Math.round((s.value / total) * 100);
    d.rect(legX, ly - 6, 14, 12, { rx: 3, fill: col, stroke: 'none' });
    d.text(legX + 22, ly, `${s.label} (${pct}%)`, { fontSize: 11.5, anchor: 'start', fill: d.theme.fg });
  });
}

function drawBubble(
  d: AkshaDiagram,
  pts: Array<{ x: number; y: number; size: number; label?: string; color?: string }>,
  opts: { title?: string; xLabel?: string; yLabel?: string }
) {
  if (pts.length === 0) return;
  const bx = 64;
  const by = 44;
  const bw = d.width - 96;
  const bh = d.height - 96;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const ss = pts.map((p) => Math.max(0.1, p.size));
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = Math.min(...ys);
  const yMax = Math.max(...ys);
  const xPad = (xMax - xMin || 1) * 0.16;
  const yPad = (yMax - yMin || 1) * 0.18;
  const sMin = Math.min(...ss);
  const sMax = Math.max(...ss) === sMin ? sMin + 1 : Math.max(...ss);

  const sx = (v: number) => bx + ((v - (xMin - xPad)) / (xMax + xPad - (xMin - xPad))) * bw;
  const sy = (v: number) => by + bh - ((v - (yMin - yPad)) / (yMax + yPad - (yMin - yPad))) * bh;
  const sr = (v: number) => 9 + ((v - sMin) / (sMax - sMin)) * 21;

  if (opts.title) d.text(bx + bw / 2, by - 20, opts.title, { fontSize: 14, weight: 700 });
  for (let i = 0; i <= 4; i++) {
    const xv = xMin - xPad + ((xMax + xPad - (xMin - xPad)) * i) / 4;
    const yv = yMin - yPad + ((yMax + yPad - (yMin - yPad)) * i) / 4;
    d.line(sx(xv), by, sx(xv), by + bh, { stroke: d.theme.grid, strokeWidth: 1 });
    d.text(sx(xv), by + bh + 15, xv.toFixed(1).replace(/\.0$/, ''), { fontSize: 10.5, fill: d.theme.muted });
    d.line(bx, sy(yv), bx + bw, sy(yv), { stroke: d.theme.grid, strokeWidth: 1 });
    d.text(bx - 8, sy(yv), yv.toFixed(1).replace(/\.0$/, ''), { fontSize: 10.5, anchor: 'end', fill: d.theme.muted });
  }
  d.line(bx, by, bx, by + bh, { stroke: d.theme.fg, strokeWidth: 1.5 });
  d.line(bx, by + bh, bx + bw, by + bh, { stroke: d.theme.fg, strokeWidth: 1.5 });
  if (opts.xLabel) d.text(bx + bw / 2, by + bh + 34, opts.xLabel, { fontSize: 11.5, fill: d.theme.muted });
  if (opts.yLabel) d.text(18, by + bh / 2, opts.yLabel, { fontSize: 11.5, fill: d.theme.muted, rotate: -90 });

  pts.forEach((p, idx) => {
    const col = p.color ?? PALETTE[idx % PALETTE.length];
    const px = sx(p.x);
    const py = sy(p.y);
    const pr = sr(Math.max(0.1, p.size));
    d.circle(px, py, pr, { fill: col, stroke: col, strokeWidth: 2, opacity: 0.55 });
    d.circle(px, py, pr, { fill: 'none', stroke: col, strokeWidth: 1.8 });
    if (p.label) d.text(px, py, p.label, { fontSize: 10.5, fill: d.theme.fg, weight: 700 });
  });
}
