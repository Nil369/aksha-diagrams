import { AkshaDiagram } from '../core/canvas.js';
import { createSvgElement } from '../core/dom.js';

export type LithologyType =
  | 'sandstone'
  | 'limestone'
  | 'shale'
  | 'conglomerate'
  | 'granite'
  | 'basalt'
  | 'coal'
  | 'alluvium';

export interface StrataLayer {
  name: string;
  lithology?: LithologyType;
  color?: string;
  thickness?: number;
}

const DEFAULT_LITHO_COLORS: Record<LithologyType, string> = {
  sandstone: '#fde68a',
  limestone: '#bfdbfe',
  shale: '#cbd5e1',
  conglomerate: '#fed7aa',
  granite: '#fecaca',
  basalt: '#94a3b8',
  coal: '#334155',
  alluvium: '#fef3c7',
};

/**
 * Registers deterministic SVG lithology patterns in `<defs>` for authentic USGS-style rock strata.
 */
function ensureLithologyPattern(
  d: AkshaDiagram,
  litho: LithologyType,
  baseColor?: string
): string {
  const fillBg = baseColor ?? DEFAULT_LITHO_COLORS[litho] ?? '#e2e8f0';
  const id = d.nextId(`litho-${litho}-${fillBg.replace(/[^a-zA-Z0-9]/g, '')}`);
  const doc = d.getDocument();
  const pat = createSvgElement(doc, 'pattern', {
    id,
    width: 18,
    height: 18,
    patternUnits: 'userSpaceOnUse',
  });

  pat.appendChild(
    createSvgElement(doc, 'rect', {
      x: 0,
      y: 0,
      width: 18,
      height: 18,
      fill: fillBg,
    })
  );

  const ink = litho === 'coal' ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.42)';

  if (litho === 'sandstone') {
    for (const [cx, cy] of [[4, 4], [13, 5], [8, 11], [3, 15], [15, 14]]) {
      pat.appendChild(createSvgElement(doc, 'circle', { cx, cy, r: 1.1, fill: ink }));
    }
  } else if (litho === 'limestone') {
    pat.appendChild(createSvgElement(doc, 'path', {
      d: 'M 0 9 L 18 9 M 9 0 L 9 9 M 0 9 L 0 18 M 18 9 L 18 18',
      fill: 'none',
      stroke: ink,
      'stroke-width': 1,
    }));
  } else if (litho === 'shale') {
    pat.appendChild(createSvgElement(doc, 'path', {
      d: 'M 2 5 L 8 5 M 11 10 L 17 10 M 3 15 L 10 15',
      fill: 'none',
      stroke: ink,
      'stroke-width': 1.2,
      'stroke-linecap': 'round',
    }));
  } else if (litho === 'conglomerate') {
    pat.appendChild(createSvgElement(doc, 'ellipse', { cx: 5, cy: 6, rx: 3, ry: 2, fill: 'none', stroke: ink, 'stroke-width': 1.1 }));
    pat.appendChild(createSvgElement(doc, 'circle', { cx: 13, cy: 13, r: 2.3, fill: 'none', stroke: ink, 'stroke-width': 1.1 }));
    pat.appendChild(createSvgElement(doc, 'circle', { cx: 14, cy: 5, r: 1.3, fill: ink }));
  } else if (litho === 'granite') {
    pat.appendChild(createSvgElement(doc, 'path', {
      d: 'M 3 5 L 7 5 M 5 3 L 5 7 M 11 13 L 15 13 M 13 11 L 13 15',
      fill: 'none',
      stroke: ink,
      'stroke-width': 1.1,
    }));
  } else if (litho === 'basalt') {
    pat.appendChild(createSvgElement(doc, 'path', {
      d: 'M 3 4 L 6 8 L 9 4 M 10 12 L 13 16 L 16 12',
      fill: 'none',
      stroke: ink,
      'stroke-width': 1.1,
    }));
  } else if (litho === 'alluvium') {
    for (const [cx, cy] of [[4, 5], [10, 4], [15, 7], [6, 13], [13, 14]]) {
      pat.appendChild(createSvgElement(doc, 'circle', { cx, cy, r: 1.4, fill: ink }));
    }
  }

  d.addDef(pat);
  return `url(#${id})`;
}

export interface StrataOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  foldAmplitude?: number;
  foldFrequency?: number;
  dip?: number;
  showLegend?: boolean;
  title?: string;
}

/**
 * Renders a geological stratigraphic cross-section with authentic rock lithology patterns,
 * optional folding (anticline/syncline) or dip tilt, and rock unit legend.
 */
export function drawStrata(
  d: AkshaDiagram,
  layers: StrataLayer[],
  opts: StrataOptions = {}
): void {
  if (layers.length === 0) return;

  const x0 = opts.x ?? 42;
  const y0 = opts.y ?? 54;
  const w = opts.width ?? (opts.showLegend !== false ? d.width - 210 : d.width - 84);
  const h = opts.height ?? d.height - 96;
  const amp = opts.foldAmplitude ?? 0;
  const freq = opts.foldFrequency ?? 1.5;
  const dipPx = Math.tan(((opts.dip ?? 0) * Math.PI) / 180) * (w * 0.35);

  const totalThick = layers.reduce((acc, l) => acc + (l.thickness ?? 1), 0) || 1;
  const samples = 48;

  const yOffsetAt = (t: number) =>
    Math.sin(t * Math.PI * freq) * amp + (t - 0.5) * dipPx;

  d.group({ className: 'ad-geo-strata' }, () => {
    if (opts.title) {
      d.text(x0 + w / 2, y0 - 24, opts.title, { fontSize: 14, weight: 700 });
    }

    let cumTop = 0;
    const legendItems: Array<{ name: string; fill: string }> = [];

    layers.forEach((layer) => {
      const ratio = (layer.thickness ?? 1) / totalThick;
      const topBase = y0 + cumTop * h;
      const botBase = y0 + (cumTop + ratio) * h;
      cumTop += ratio;

      const fill = layer.lithology
        ? ensureLithologyPattern(d, layer.lithology, layer.color)
        : (layer.color ?? '#e2e8f0');

      legendItems.push({ name: layer.name, fill });

      const topPts: string[] = [];
      const botPts: string[] = [];
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const px = x0 + t * w;
        const dy = yOffsetAt(t);
        const pyTop = Math.max(y0 - 18, Math.min(y0 + h, topBase + dy));
        const pyBot = Math.max(y0, Math.min(y0 + h + 18, botBase + dy));
        topPts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${pyTop.toFixed(2)}`);
        botPts.unshift(`L ${px.toFixed(2)} ${pyBot.toFixed(2)}`);
      }

      d.path([...topPts, ...botPts, 'Z'].join(' '), {
        fill,
        stroke: '#0f172a',
        strokeWidth: 1.5,
      });
    });

    // Outer frame
    d.rect(x0, y0 - amp - Math.abs(dipPx) * 0.5, w, h + amp * 2 + Math.abs(dipPx), {
      rx: 0,
      fill: 'none',
      stroke: d.theme.fg,
      strokeWidth: 1.8,
    });

    if (opts.showLegend !== false) {
      const lx = x0 + w + 20;
      const ly = y0;
      d.text(lx, ly - 8, 'Stratigraphy', { fontSize: 12, weight: 700, anchor: 'start' });
      legendItems.forEach((item, idx) => {
        const iy = ly + 10 + idx * 28;
        d.rect(lx, iy, 24, 16, { rx: 2, fill: item.fill, stroke: '#0f172a', strokeWidth: 1.2 });
        d.text(lx + 32, iy + 8, item.name, { fontSize: 11.5, anchor: 'start', fill: d.theme.fg });
      });
    }
  });
}

export interface FaultOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  throwDist?: number;
  layers?: StrataLayer[];
  label?: string;
}

/**
 * Renders a geological fault cross-section (Normal, Reverse/Thrust, or Strike-Slip)
 * showing offset strata beds, fault plane, hanging/footwall labels, and slip arrows.
 */
export function drawFault(
  d: AkshaDiagram,
  type: 'normal' | 'reverse' | 'strike-slip' = 'normal',
  opts: FaultOptions = {}
): void {
  const x0 = opts.x ?? 70;
  const y0 = opts.y ?? 70;
  const w = opts.width ?? d.width - 140;
  const h = opts.height ?? d.height - 130;
  const throwD = opts.throwDist ?? 30;

  const layers: StrataLayer[] = opts.layers ?? [
    { name: 'Topsoil', lithology: 'alluvium', thickness: 1 },
    { name: 'Sandstone', lithology: 'sandstone', thickness: 1.3 },
    { name: 'Limestone', lithology: 'limestone', thickness: 1.3 },
    { name: 'Shale', lithology: 'shale', thickness: 1.4 },
  ];
  const totalT = layers.reduce((a, l) => a + (l.thickness ?? 1), 0);

  d.group({ className: `ad-geo-fault ad-geo-${type}` }, () => {
    if (opts.label) {
      d.text(x0 + w / 2, y0 - 24, opts.label, { fontSize: 14, weight: 700 });
    }

    if (type === 'strike-slip') {
      // Top-down / 3D oblique horizontal shear blocks
      const midY = y0 + h / 2;
      const shift = 32;
      // Top block shifted right
      d.polygon(
        [
          [x0 + shift, y0],
          [x0 + w + shift, y0],
          [x0 + w + shift - 20, midY - 4],
          [x0 + shift - 20, midY - 4],
        ],
        { fill: ensureLithologyPattern(d, 'sandstone'), stroke: '#0f172a', strokeWidth: 1.8 }
      );
      // Bottom block shifted left
      d.polygon(
        [
          [x0 - 20, midY + 4],
          [x0 + w - 20, midY + 4],
          [x0 + w - 40, y0 + h],
          [x0 - 40, y0 + h],
        ],
        { fill: ensureLithologyPattern(d, 'limestone'), stroke: '#0f172a', strokeWidth: 1.8 }
      );

      // Marker offset road/stream
      const rx = x0 + w * 0.48;
      d.line(rx + shift * 0.6, y0 + 4, rx + shift * 0.3, midY - 6, { stroke: '#2563eb', strokeWidth: 4 });
      d.line(rx - 22, midY + 6, rx - 32, y0 + h - 4, { stroke: '#2563eb', strokeWidth: 4 });

      d.arrow([x0 + 35, midY - 22], [x0 + 115, midY - 22], { stroke: '#dc2626', strokeWidth: 2.4 });
      d.arrow([x0 + w - 45, midY + 22], [x0 + w - 125, midY + 22], { stroke: '#dc2626', strokeWidth: 2.4 });
      return;
    }

    const faultTopX = x0 + w * 0.58;
    const faultBotX = x0 + w * 0.42;
    const rightShiftY = type === 'normal' ? throwD : -throwD;

    const faultXAtY = (y: number) => {
      const t = (y - y0) / h;
      return faultTopX + (faultBotX - faultTopX) * t;
    };

    let cum = 0;
    layers.forEach((layer) => {
      const ratio = (layer.thickness ?? 1) / totalT;
      const lyTop = y0 + cum * h;
      const lyBot = y0 + (cum + ratio) * h;
      cum += ratio;

      const fill = layer.lithology
        ? ensureLithologyPattern(d, layer.lithology, layer.color)
        : (layer.color ?? '#cbd5e1');

      // Footwall (left)
      d.polygon(
        [
          [x0, lyTop],
          [faultXAtY(lyTop), lyTop],
          [faultXAtY(lyBot), lyBot],
          [x0, lyBot],
        ],
        { fill, stroke: '#0f172a', strokeWidth: 1.5 }
      );

      // Hanging wall (right, displaced vertically)
      const ryTop = lyTop + rightShiftY;
      const ryBot = lyBot + rightShiftY;
      d.polygon(
        [
          [faultXAtY(ryTop), ryTop],
          [x0 + w, ryTop],
          [x0 + w, ryBot],
          [faultXAtY(ryBot), ryBot],
        ],
        { fill, stroke: '#0f172a', strokeWidth: 1.5 }
      );
    });

    // Fault plane line
    d.line(faultTopX + 8, y0 - 24, faultBotX - 8, y0 + h + 24, {
      stroke: '#dc2626',
      strokeWidth: 2.8,
    });

    // Slip arrows along fault plane
    const mx = (faultTopX + faultBotX) / 2;
    const my = y0 + h / 2;
    if (type === 'normal') {
      d.arrow([mx + 14, my - 26], [mx + 2, my + 12], { stroke: '#dc2626', strokeWidth: 2.2 });
      d.arrow([mx - 14, my + 14], [mx - 2, my - 24], { stroke: '#0f172a', strokeWidth: 2 });
    } else {
      d.arrow([mx + 2, my + 12], [mx + 14, my - 26], { stroke: '#dc2626', strokeWidth: 2.2 });
      d.arrow([mx - 2, my - 24], [mx - 14, my + 14], { stroke: '#0f172a', strokeWidth: 2 });
    }

    d.text(x0 + 54, y0 + h + 38, 'Footwall', { fontSize: 11.5, weight: 600 });
    d.text(x0 + w - 54, y0 + h + 38, 'Hanging Wall', { fontSize: 11.5, weight: 600 });
  });
}

/**
 * Renders a wedge cross-section of Earth's interior (Inner Core, Outer Core,
 * Lower Mantle, Upper Mantle, Crust) with leader callout labels.
 */
export function drawEarthLayers(
  d: AkshaDiagram,
  cx = d.width * 0.42,
  cy = d.height * 0.82,
  r = Math.min(d.width, d.height) * 0.68,
  opts: { title?: string; showLabels?: boolean } = {}
): void {
  const shells = [
    { name: 'Crust (0–70 km)', frac: 1.0, color: '#64748b' },
    { name: 'Upper Mantle', frac: 0.94, color: '#ea580c' },
    { name: 'Lower Mantle', frac: 0.78, color: '#f97316' },
    { name: 'Outer Core (Liquid)', frac: 0.52, color: '#facc15' },
    { name: 'Inner Core (Solid)', frac: 0.25, color: '#fef08a' },
  ];

  const startDeg = -125;
  const endDeg = -55;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  d.group({ className: 'ad-geo-earth-layers' }, () => {
    if (opts.title) {
      d.text(d.width / 2, 24, opts.title, { fontSize: 14, weight: 700 });
    }

    shells.forEach((sh) => {
      const sr = r * sh.frac;
      const x1 = cx + sr * Math.cos(toRad(startDeg));
      const y1 = cy + sr * Math.sin(toRad(startDeg));
      const x2 = cx + sr * Math.cos(toRad(endDeg));
      const y2 = cy + sr * Math.sin(toRad(endDeg));
      d.path(
        `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${sr.toFixed(2)} ${sr.toFixed(2)} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
        { fill: sh.color, stroke: '#0f172a', strokeWidth: 1.5 }
      );
    });

    if (opts.showLabels !== false) {
      const labelBaseX = cx + r * 0.62 + 32;
      shells.forEach((sh, idx) => {
        const midFrac = idx === shells.length - 1 ? sh.frac * 0.5 : (sh.frac + shells[idx + 1].frac) / 2;
        const anchorR = r * midFrac;
        const ax = cx + anchorR * Math.cos(toRad(-64));
        const ay = cy + anchorR * Math.sin(toRad(-64));
        const ly = cy - r + 24 + idx * 36;
        d.line(ax, ay, labelBaseX - 8, ly, { stroke: d.theme.muted, strokeWidth: 1.2, dash: '3 2' });
        d.circle(ax, ay, 2.5, { fill: '#0f172a', stroke: 'none' });
        d.text(labelBaseX, ly, sh.name, { fontSize: 11.5, anchor: 'start', weight: 600 });
      });
    }
  });
}

/**
 * Renders a 3D oblique geological block diagram with subsurface strata,
 * optional magma pluton/dike intrusion, and surface outcrop.
 */
export function drawGeoBlock(
  d: AkshaDiagram,
  layers: StrataLayer[],
  opts: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    depth?: number;
    intrusion?: boolean;
    title?: string;
  } = {}
): void {
  const x0 = opts.x ?? 80;
  const y0 = opts.y ?? 105;
  const w = opts.width ?? d.width - 210;
  const h = opts.height ?? d.height - 150;
  const dx = opts.depth ?? 58;
  const dy = -dx * 0.55;

  const list = layers.length > 0 ? layers : [
    { name: 'Alluvium', lithology: 'alluvium' as LithologyType, thickness: 1 },
    { name: 'Limestone', lithology: 'limestone' as LithologyType, thickness: 1.3 },
    { name: 'Sandstone', lithology: 'sandstone' as LithologyType, thickness: 1.4 },
    { name: 'Basalt', lithology: 'basalt' as LithologyType, thickness: 1.2 },
  ];
  const totalT = list.reduce((a, l) => a + (l.thickness ?? 1), 0);

  d.group({ className: 'ad-geo-block' }, () => {
    if (opts.title) {
      d.text(x0 + w / 2 + dx * 0.4, 24, opts.title, { fontSize: 14, weight: 700 });
    }

    // Top surface face
    const topFill = list[0].lithology
      ? ensureLithologyPattern(d, list[0].lithology, list[0].color)
      : (list[0].color ?? '#dcfce7');
    d.polygon(
      [
        [x0, y0],
        [x0 + dx, y0 + dy],
        [x0 + w + dx, y0 + dy],
        [x0 + w, y0],
      ],
      { fill: '#86efac', stroke: '#0f172a', strokeWidth: 1.6 }
    );

    let cum = 0;
    list.forEach((layer) => {
      const ratio = (layer.thickness ?? 1) / totalT;
      const lyTop = y0 + cum * h;
      const lyBot = y0 + (cum + ratio) * h;
      cum += ratio;

      const fill = layer.lithology
        ? ensureLithologyPattern(d, layer.lithology, layer.color)
        : (layer.color ?? topFill);

      // Front face slice
      d.rect(x0, lyTop, w, lyBot - lyTop, { rx: 0, fill, stroke: '#0f172a', strokeWidth: 1.4 });

      // Right side oblique slice
      d.polygon(
        [
          [x0 + w, lyTop],
          [x0 + w + dx, lyTop + dy],
          [x0 + w + dx, lyBot + dy],
          [x0 + w, lyBot],
        ],
        { fill, stroke: '#0f172a', strokeWidth: 1.4 }
      );
    });

    if (opts.intrusion) {
      // Igneous magma dike/pluton rising through front strata
      const ix = x0 + w * 0.42;
      const granFill = ensureLithologyPattern(d, 'granite', '#fca5a5');
      d.path(
        `M ${ix - 26} ${y0 + h} Q ${ix - 18} ${y0 + h * 0.4} ${ix - 6} ${y0 + 18} L ${ix + 10} ${y0 + 18} Q ${ix + 22} ${y0 + h * 0.45} ${ix + 34} ${y0 + h} Z`,
        { fill: granFill, stroke: '#991b1b', strokeWidth: 1.8 }
      );
      d.text(ix + 2, y0 + h * 0.72, 'Intrusion', { fontSize: 10.5, weight: 700, fill: '#7f1d1d' });
    }
  });
}

/**
 * Renders a smooth topographic elevation contour map with hypsometric fill and elevation labels.
 */
export function drawContourMap(
  d: AkshaDiagram,
  cx = d.width / 2,
  cy = d.height / 2,
  opts: {
    rings?: number;
    width?: number;
    height?: number;
    interval?: number;
    baseElevation?: number;
    title?: string;
  } = {}
): void {
  const rings = Math.max(3, opts.rings ?? 6);
  const w = opts.width ?? d.width - 140;
  const h = opts.height ?? d.height - 96;
  const interval = opts.interval ?? 50;
  const base = opts.baseElevation ?? 100;

  d.group({ className: 'ad-geo-contours' }, () => {
    if (opts.title) {
      d.text(cx, 24, opts.title, { fontSize: 14, weight: 700 });
    }

    for (let i = 0; i < rings; i++) {
      const scale = 1 - i / (rings + 0.4);
      const rx = (w / 2) * scale;
      const ry = (h / 2) * scale;
      const shiftX = i * 6;
      const shiftY = -i * 3;
      const pts: string[] = [];
      const steps = 40;
      for (let s = 0; s <= steps; s++) {
        const ang = (s / steps) * Math.PI * 2;
        const wobble = 1 + 0.08 * Math.sin(ang * 3 + i) + 0.05 * Math.cos(ang * 2);
        const px = cx + shiftX + rx * wobble * Math.cos(ang);
        const py = cy + shiftY + ry * wobble * Math.sin(ang);
        pts.push(`${s === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`);
      }
      pts.push('Z');

      const fill = lerpColor([220, 252, 231], [180, 83, 9], i / Math.max(1, rings - 1));
      d.path(pts.join(' '), {
        fill,
        stroke: '#334155',
        strokeWidth: i % 2 === 0 ? 1.6 : 1,
        opacity: 0.75,
      });

      const elev = base + i * interval;
      if (i % 2 === 0 || i === rings - 1) {
        d.text(cx + shiftX + rx * 0.72, cy + shiftY, `${elev}m`, {
          fontSize: 9.5,
          fill: '#0f172a',
          weight: 700,
        });
      }
    }
  });
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const cl = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(c1[0] + (c2[0] - c1[0]) * cl)},${Math.round(c1[1] + (c2[1] - c1[1]) * cl)},${Math.round(c1[2] + (c2[2] - c1[2]) * cl)})`;
}
