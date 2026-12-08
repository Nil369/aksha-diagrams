import { AkshaDiagram, parseAdScript, parseFenceMeta, renderAd, wrapFigure } from 'aksha-diagrams';
import type { RenderOptions, RenderResult } from 'aksha-diagrams';

const PALETTE = ['#0072b2', '#e69f00', '#009e73', '#d55e00', '#cc79a7', '#56b4e9'];

/**
 * Renders any `ad` script via `aksha-diagrams`, and also polyfills `pieChart`/`bubblePlot`
 * when running against `aksha-diagrams@1.0.0` so all Charts docs render live immediately.
 */
export async function renderPreview(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): Promise<RenderResult> {
  const parsed = parseAdScript(script);
  const hasExtendedChart = parsed.commands.some((c) => {
    const n = c.name.toLowerCase();
    return n === 'piechart' || n === 'donutchart' || n === 'bubbleplot' || n === 'scatterplot';
  });

  // Always strip conflicting `theme="..."` from fenceMetaRaw if `options.theme` is explicitly supplied
  let cleanMeta = fenceMetaRaw ?? '';
  if (options.theme && cleanMeta) {
    cleanMeta = cleanMeta.replace(/\btheme\s*=\s*(?:"[^"]*"|'[^']*'|[^\s]+)/gi, '').trim();
  }

  if (!hasExtendedChart) {
    return renderAd(script, options, cleanMeta);
  }

  const meta = parseFenceMeta(cleanMeta);
  const themeName = options.theme ?? parsed.theme ?? meta.theme ?? 'default';
  const width = options.width ?? parsed.width ?? 600;
  const height = options.height ?? parsed.height ?? 360;

  const diagram = await AkshaDiagram.create({
    width,
    height,
    padding: options.padding ?? parsed.padding ?? 24,
    theme: themeName,
    domain: 'data',
    idSeed: `${cleanMeta}\n${script}`,
    meta: { ...meta, theme: themeName },
  });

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
    }
  }

  const svg = diagram.toSvg();
  const mergedMeta = { ...meta, theme: themeName };
  return {
    svg,
    html: wrapFigure(svg, mergedMeta),
    width,
    height,
    domain: 'data',
    theme: themeName,
    idPrefix: diagram.idPrefix,
    meta: mergedMeta,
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
