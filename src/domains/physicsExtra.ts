import { AkshaDiagram, normalizePoint } from '../core/canvas.js';
import { drawFigureHeader } from '../core/svgDefs.js';
import type { Point2D, PointInput } from '../types.js';
import { drawIncline, drawMass, drawPulley, drawVector } from './physics.js';

export interface FreeBodyForce {
  /** Force direction in degrees (0 = right, 90 = up, 180 = left, 270 = down). */
  angleDeg: number;
  /** Label (supports `$...$` LaTeX). */
  label: string;
  /** Relative vector length in px (default `72`). */
  length?: number;
  /** Optional stroke color. */
  color?: string;
}

export interface FreeBodyOptions {
  /** Preset configuration (`'incline' | 'block' | 'hanging' | 'pulley'`). */
  type?: 'incline' | 'block' | 'hanging' | 'pulley';
  /** Incline angle in degrees for `'incline'` preset (default `30`). */
  angle?: number;
  /** Mass label inside the body (default `'$m$'`). */
  massLabel?: string;
  /** Custom force vectors (if omitted, standard forces for the preset are generated). */
  forces?: FreeBodyForce[];
  /** Show friction vector on surface presets (default `true`). */
  friction?: boolean;
  /** Optional diagram title. */
  title?: string;
}

/**
 * Parameterized Free-Body Diagram (FBD) builder supporting inclined planes,
 * flat-surface blocks, hanging masses, and pulley systems with force vectors.
 */
export function drawFreeBody(d: AkshaDiagram, opts: FreeBodyOptions = {}): void {
  const kind = opts.type ?? 'incline';
  const angleDeg = Math.max(8, Math.min(70, opts.angle ?? 30));
  const rad = (angleDeg * Math.PI) / 180;
  const cx = d.width * 0.5;
  const cy = d.height * 0.56;
  const massLbl = opts.massLabel ?? '$m$';

  d.group({ className: `ad-physics-fbd ad-fbd-${kind}` }, () => {
    drawFigureHeader(
      d,
      opts.title ?? `Free-Body Diagram (${kind.charAt(0).toUpperCase() + kind.slice(1)})`,
      kind === 'incline' ? `Inclined Plane ($\\theta = ${angleDeg}^\\circ$)` : 'Force Balance & Resultant Vectors'
    );

    let bodyCx = cx;
    let bodyCy = cy;

    if (kind === 'incline') {
      const incX = cx - 150;
      const incY = d.height - 54;
      const incW = 300;
      drawIncline(d, angleDeg, { x: incX, y: incY, width: incW, label: `$${angleDeg}^\\circ$` });

      // Position block at mid-slope
      const midDist = (incW / Math.cos(rad)) * 0.52;
      const surfX = incX + midDist * Math.cos(rad);
      const surfY = incY - midDist * Math.sin(rad);
      const bw = 62;
      const bh = 44;
      const nx = -Math.sin(rad);
      const ny = -Math.cos(rad);
      bodyCx = surfX + nx * (bh / 2);
      bodyCy = surfY + ny * (bh / 2);

      drawMass(d, bodyCx - bw / 2, bodyCy - bh / 2, bw, bh, {
        label: massLbl,
        rotate: -angleDeg,
      });

      const forces: FreeBodyForce[] = opts.forces ?? [
        { angleDeg: 270, label: '$mg$', length: 82, color: d.theme.danger },
        { angleDeg: 90 + angleDeg, label: '$N$', length: 74, color: d.theme.accent },
        ...(opts.friction !== false
          ? [{ angleDeg: angleDeg, label: '$f_s$', length: 56, color: d.theme.success }]
          : []),
      ];
      for (const f of forces) {
        const fRad = (f.angleDeg * Math.PI) / 180;
        const len = f.length ?? 72;
        drawVector(
          d,
          [bodyCx, bodyCy],
          [bodyCx + Math.cos(fRad) * len, bodyCy - Math.sin(fRad) * len],
          f.label,
          f.color ?? d.theme.accent
        );
      }
    } else if (kind === 'pulley') {
      const px = cx;
      const py = 84;
      drawPulley(d, px, py, 26, { anchor: 'top', label: 'Pulley' });
      const leftX = px - 26;
      const rightX = px + 26;
      d.line(leftX, py, leftX, py + 115, { stroke: d.theme.fg, strokeWidth: 1.8 });
      d.line(rightX, py, rightX, py + 150, { stroke: d.theme.fg, strokeWidth: 1.8 });
      drawMass(d, leftX - 24, py + 115, 48, 40, { label: '$m_1$' });
      drawMass(d, rightX - 28, py + 150, 56, 46, { label: '$m_2$' });
      drawVector(d, [leftX, py + 115], [leftX, py + 62], '$T$', d.theme.accent);
      drawVector(d, [leftX, py + 155], [leftX, py + 215], '$m_1 g$', d.theme.danger);
      drawVector(d, [rightX, py + 150], [rightX, py + 95], '$T$', d.theme.accent);
      drawVector(d, [rightX, py + 196], [rightX, py + 258], '$m_2 g$', d.theme.danger);
    } else if (kind === 'hanging') {
      d.line(cx - 70, 60, cx + 70, 60, { stroke: d.theme.fg, strokeWidth: 2.5 });
      d.line(cx, 60, cx, cy - 28, { stroke: d.theme.fg, strokeWidth: 1.8 });
      drawMass(d, cx - 34, cy - 28, 68, 52, { label: massLbl });
      const forces: FreeBodyForce[] = opts.forces ?? [
        { angleDeg: 90, label: '$T$', length: 82, color: d.theme.accent },
        { angleDeg: 270, label: '$mg$', length: 82, color: d.theme.danger },
      ];
      for (const f of forces) {
        const fRad = (f.angleDeg * Math.PI) / 180;
        const len = f.length ?? 72;
        drawVector(d, [cx, cy], [cx + Math.cos(fRad) * len, cy - Math.sin(fRad) * len], f.label, f.color ?? d.theme.accent);
      }
    } else {
      const groundY = cy + 30;
      d.line(cx - 180, groundY, cx + 180, groundY, { stroke: d.theme.fg, strokeWidth: 2.2 });
      for (let hx = cx - 170; hx <= cx + 170; hx += 16) {
        d.line(hx, groundY, hx - 7, groundY + 8, { stroke: d.theme.muted, strokeWidth: 1.1 });
      }
      drawMass(d, cx - 38, groundY - 52, 76, 52, { label: massLbl });
      bodyCy = groundY - 26;
      const forces: FreeBodyForce[] = opts.forces ?? [
        { angleDeg: 90, label: '$N$', length: 76, color: d.theme.accent },
        { angleDeg: 270, label: '$mg$', length: 76, color: d.theme.danger },
        { angleDeg: 0, label: '$F_{\\text{app}}$', length: 88, color: d.theme.warning },
        ...(opts.friction !== false
          ? [{ angleDeg: 180, label: '$f_k$', length: 64, color: d.theme.success }]
          : []),
      ];
      for (const f of forces) {
        const fRad = (f.angleDeg * Math.PI) / 180;
        const len = f.length ?? 72;
        drawVector(d, [bodyCx, bodyCy], [bodyCx + Math.cos(fRad) * len, bodyCy - Math.sin(fRad) * len], f.label, f.color ?? d.theme.accent);
      }
    }
  });
}

export interface RayOpticsOptions {
  /** Optical element (`'convex-lens' | 'concave-lens' | 'concave-mirror' | 'convex-mirror' | 'prism'`). */
  element?: 'convex-lens' | 'concave-lens' | 'concave-mirror' | 'convex-mirror' | 'prism';
  /** Focal length in px (default `85`). */
  focalLength?: number;
  /** Object distance from optical element in px (default `150`). */
  objectDist?: number;
  /** Object arrow height in px (default `52`). */
  objectHeight?: number;
  /** Show rainbow spectral dispersion for `'prism'` (default `true`). */
  dispersion?: boolean;
  /** Optional title. */
  title?: string;
}

/**
 * Ray Optics diagram builder supporting converging/diverging lenses,
 * concave/convex spherical mirrors, and triangular prisms with dispersion.
 */
export function drawRayOptics(d: AkshaDiagram, opts: RayOpticsOptions = {}): void {
  const elem = opts.element ?? 'convex-lens';
  const cx = d.width * 0.5;
  const cy = d.height * 0.54;
  const f = Math.max(40, Math.min(160, opts.focalLength ?? 85));
  const doPx = Math.max(45, Math.min(220, opts.objectDist ?? 150));
  const ho = Math.max(24, Math.min(84, opts.objectHeight ?? 52));
  const hElem = 160;

  d.group({ className: `ad-physics-optics ad-optics-${elem}` }, () => {
    if (elem === 'prism') {
      drawFigureHeader(d, opts.title ?? 'Prism Refraction & Spectral Dispersion', 'Snell’s Law Refraction & Wavelength Dispersion');
      const apex: Point2D = { x: cx, y: cy - 86 };
      const bl: Point2D = { x: cx - 92, y: cy + 74 };
      const br: Point2D = { x: cx + 92, y: cy + 74 };
      d.polygon([apex, bl, br], { fill: 'rgba(56, 189, 248, 0.16)', stroke: d.theme.accent, strokeWidth: 2.2 });

      const hitL: Point2D = { x: cx - 44, y: cy - 8 };
      const hitR: Point2D = { x: cx + 44, y: cy - 6 };
      d.arrow([cx - 190, cy + 28], [hitL.x, hitL.y], { stroke: d.theme.fg, strokeWidth: 2.4, headSize: 6, label: 'White Light' });

      if (opts.dispersion !== false) {
        const spectrum = [
          { col: '#ef4444', dy: 24, lbl: 'Red' },
          { col: '#f59e0b', dy: 34 },
          { col: '#22c55e', dy: 44 },
          { col: '#3b82f6', dy: 54 },
          { col: '#8b5cf6', dy: 64, lbl: 'Violet' },
        ];
        spectrum.forEach((band, idx) => {
          const exitY = hitR.y + idx * 4.5;
          const exitX = cx + 44 + idx * 2.5;
          d.line(hitL.x, hitL.y, exitX, exitY, { stroke: band.col, strokeWidth: 1.5, opacity: 0.85 });
          d.arrow([exitX, exitY], [cx + 195, exitY + band.dy], { stroke: band.col, strokeWidth: 1.9, headSize: 5 });
          if (band.lbl) {
            d.text(cx + 202, exitY + band.dy, band.lbl, { fontSize: 10.5, anchor: 'start', fill: band.col, weight: 600 });
          }
        });
      } else {
        d.line(hitL.x, hitL.y, hitR.x, hitR.y, { stroke: d.theme.accent, strokeWidth: 2.2 });
        d.arrow([hitR.x, hitR.y], [cx + 185, hitR.y + 42], { stroke: d.theme.accent, strokeWidth: 2.2, headSize: 6 });
      }
      return;
    }

    drawFigureHeader(
      d,
      opts.title ?? `Ray Tracing: ${elem.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
      'Principal Axis, Focal Points ($F, 2F$) & Principal Ray Construction'
    );

    // Optical axis
    d.line(28, cy, d.width - 28, cy, { stroke: d.theme.muted, strokeWidth: 1.3, dash: '6 4' });

    const isMirror = elem.includes('mirror');
    const isDiverging = elem === 'concave-lens' || elem === 'convex-mirror';
    const elemX = isMirror ? cx + 70 : cx;

    if (elem === 'convex-lens') {
      d.path(
        `M ${elemX} ${cy - hElem / 2} Q ${elemX + 24} ${cy} ${elemX} ${cy + hElem / 2} Q ${elemX - 24} ${cy} ${elemX} ${cy - hElem / 2} Z`,
        { fill: 'rgba(56, 189, 248, 0.16)', stroke: d.theme.accent, strokeWidth: 2.2 }
      );
    } else if (elem === 'concave-lens') {
      d.path(
        `M ${elemX - 15} ${cy - hElem / 2} L ${elemX + 15} ${cy - hElem / 2} Q ${elemX + 6} ${cy} ${elemX + 15} ${cy + hElem / 2} L ${elemX - 15} ${cy + hElem / 2} Q ${elemX - 6} ${cy} ${elemX - 15} ${cy - hElem / 2} Z`,
        { fill: 'rgba(56, 189, 248, 0.16)', stroke: d.theme.accent, strokeWidth: 2.2 }
      );
    } else if (elem === 'concave-mirror') {
      d.path(
        `M ${elemX - 14} ${cy - hElem / 2} Q ${elemX + 18} ${cy} ${elemX - 14} ${cy + hElem / 2}`,
        { fill: 'none', stroke: d.theme.accent, strokeWidth: 3.2 }
      );
      for (let hy = cy - hElem / 2 + 8; hy < cy + hElem / 2 - 4; hy += 12) {
        const dx = 18 * (1 - Math.pow((hy - cy) / (hElem / 2), 2)) - 14;
        d.line(elemX + dx, hy, elemX + dx + 8, hy + 6, { stroke: d.theme.muted, strokeWidth: 1 });
      }
    } else {
      d.path(
        `M ${elemX + 14} ${cy - hElem / 2} Q ${elemX - 18} ${cy} ${elemX + 14} ${cy + hElem / 2}`,
        { fill: 'none', stroke: d.theme.accent, strokeWidth: 3.2 }
      );
    }

    // Focal markers
    const fSigns = isMirror ? [-1] : [-1, 1];
    for (const sign of fSigns) {
      const fx = elemX + (isMirror && isDiverging ? -sign : sign) * f;
      if (fx > 30 && fx < d.width - 30) {
        d.circle(fx, cy, 3.2, { fill: d.theme.fg, stroke: 'none' });
        d.smartText(fx, cy + 15, sign < 0 ? '$F$' : "$F'$", { fontSize: 11.5 });
      }
    }

    // Object arrow
    const objX = Math.max(48, elemX - doPx);
    const objTopY = cy - ho;
    d.arrow([objX, cy], [objX, objTopY], { stroke: d.theme.success, strokeWidth: 2.5, headSize: 6 });
    d.text(objX, cy + 16, 'Object', { fontSize: 10.5, fill: d.theme.success, weight: 600 });

    const signedF = isDiverging ? -f : f;
    const di = (doPx * signedF) / (doPx - signedF);
    const hi = (-di / doPx) * ho;

    if (!isMirror) {
      const imgX = Math.max(40, Math.min(d.width - 40, elemX + di));
      const imgTopY = cy - hi;
      // Ray 1: Parallel -> through F' (or appears from F for diverging)
      d.line(objX, objTopY, elemX, objTopY, { stroke: d.theme.danger, strokeWidth: 1.7 });
      if (!isDiverging) {
        d.arrow([elemX, objTopY], [imgX, imgTopY], { stroke: d.theme.danger, strokeWidth: 1.7, headSize: 5 });
      } else {
        const slope = (objTopY - cy) / f;
        d.arrow([elemX, objTopY], [d.width - 36, objTopY + slope * (d.width - 36 - elemX)], { stroke: d.theme.danger, strokeWidth: 1.7, headSize: 5 });
        d.line(elemX - f, cy, elemX, objTopY, { stroke: d.theme.danger, strokeWidth: 1.2, dash: '4 3' });
      }
      // Ray 2: Straight through optical center
      d.arrow([objX, objTopY], [isDiverging ? d.width - 36 : imgX, isDiverging ? objTopY + ((cy - objTopY) / doPx) * (d.width - 36 - objX) : imgTopY], {
        stroke: d.theme.warning,
        strokeWidth: 1.7,
        headSize: 5,
      });

      d.arrow([imgX, cy], [imgX, imgTopY], {
        stroke: d.theme.accentSecondary,
        strokeWidth: 2.5,
        headSize: 6,
        dash: di < 0 ? '4 3' : undefined,
      });
      d.text(imgX, imgTopY + (hi < 0 ? 14 : -14), di < 0 ? 'Virtual Image' : 'Real Image', {
        fontSize: 10.5,
        fill: d.theme.accentSecondary,
        weight: 600,
      });
    } else {
      const imgX = Math.max(40, Math.min(d.width - 40, elemX - di));
      const imgTopY = cy - hi;
      d.line(objX, objTopY, elemX, objTopY, { stroke: d.theme.danger, strokeWidth: 1.7 });
      if (!isDiverging) {
        d.arrow([elemX, objTopY], [imgX, imgTopY], { stroke: d.theme.danger, strokeWidth: 1.7, headSize: 5 });
        d.arrow([objX, objTopY], [elemX, cy], { stroke: d.theme.warning, strokeWidth: 1.5, headSize: 5 });
        d.arrow([elemX, cy], [imgX, imgTopY], { stroke: d.theme.warning, strokeWidth: 1.7, headSize: 5 });
      } else {
        const slope = (objTopY - cy) / -f;
        d.arrow([elemX, objTopY], [44, objTopY - slope * (elemX - 44)], { stroke: d.theme.danger, strokeWidth: 1.7, headSize: 5 });
        d.line(elemX, objTopY, elemX + f, cy, { stroke: d.theme.danger, strokeWidth: 1.2, dash: '4 3' });
        d.line(objX, objTopY, elemX, cy, { stroke: d.theme.warning, strokeWidth: 1.5 });
        d.line(elemX, cy, imgX, imgTopY, { stroke: d.theme.warning, strokeWidth: 1.2, dash: '4 3' });
      }
      d.arrow([imgX, cy], [imgX, imgTopY], {
        stroke: d.theme.accentSecondary,
        strokeWidth: 2.5,
        headSize: 6,
        dash: di < 0 ? '4 3' : undefined,
      });
      d.text(imgX, imgTopY + (hi < 0 ? 14 : -14), di < 0 ? 'Virtual Image' : 'Real Image', {
        fontSize: 10.5,
        fill: d.theme.accentSecondary,
        weight: 600,
      });
    }
  });
}

export interface CircuitSourceOptions {
  type?: 'ac' | 'dc';
  label?: string;
  stroke?: string;
  color?: string;
}

/**
 * Draws an independent AC or DC voltage source symbol along segment `from -> to`.
 */
export function drawVoltageSource(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: CircuitSourceOptions = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const r = Math.min(20, len * 0.24);
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;

  d.group({ className: 'ad-physics-voltage-source' }, () => {
    d.line(p1.x, p1.y, mx - ux * r, my - uy * r, { stroke, strokeWidth: 2 });
    d.line(mx + ux * r, my + uy * r, p2.x, p2.y, { stroke, strokeWidth: 2 });
    d.circle(mx, my, r, { fill: d.theme.surface, stroke, strokeWidth: 2 });

    if (opts.type === 'ac') {
      d.path(
        `M ${(mx - r * 0.55).toFixed(1)} ${my.toFixed(1)} Q ${(mx - r * 0.27).toFixed(1)} ${(my - r * 0.5).toFixed(1)}, ${mx.toFixed(1)} ${my.toFixed(1)} T ${(mx + r * 0.55).toFixed(1)} ${my.toFixed(1)}`,
        { stroke, strokeWidth: 1.8, fill: 'none' }
      );
    } else {
      d.text(mx - ux * (r * 0.48), my - uy * (r * 0.48), '+', { fontSize: 12, weight: 700, fill: stroke });
      d.text(mx + ux * (r * 0.48), my + uy * (r * 0.48), '−', { fontSize: 12, weight: 700, fill: stroke });
    }

    if (opts.label) {
      d.smartText(mx - nx * (r + 16), my - ny * (r + 16), opts.label, { fontSize: 12, fill: stroke });
    }
  });
}

/**
 * Draws an independent current source symbol (circle with interior direction arrow) along `from -> to`.
 */
export function drawCurrentSource(
  d: AkshaDiagram,
  from: PointInput,
  to: PointInput,
  opts: { label?: string; stroke?: string; color?: string } = {}
): void {
  const p1 = normalizePoint(from);
  const p2 = normalizePoint(to);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const r = Math.min(20, len * 0.24);
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;

  d.group({ className: 'ad-physics-current-source' }, () => {
    d.line(p1.x, p1.y, mx - ux * r, my - uy * r, { stroke, strokeWidth: 2 });
    d.line(mx + ux * r, my + uy * r, p2.x, p2.y, { stroke, strokeWidth: 2 });
    d.circle(mx, my, r, { fill: d.theme.surface, stroke, strokeWidth: 2 });
    d.arrow(
      [mx - ux * r * 0.55, my - uy * r * 0.55],
      [mx + ux * r * 0.55, my + uy * r * 0.55],
      { stroke, strokeWidth: 1.8, headSize: 5 }
    );
    if (opts.label) {
      d.smartText(mx - nx * (r + 16), my - ny * (r + 16), opts.label, { fontSize: 12, fill: stroke });
    }
  });
}

/**
 * Draws a standard circuit Earth / Reference Ground symbol descending from `(x, y)`.
 */
export function drawGround(
  d: AkshaDiagram,
  x: number,
  y: number,
  opts: { stroke?: string; color?: string; label?: string } = {}
): void {
  const stroke = opts.stroke ?? opts.color ?? d.theme.fg;
  d.group({ className: 'ad-physics-ground' }, () => {
    d.line(x, y, x, y + 14, { stroke, strokeWidth: 2 });
    d.line(x - 14, y + 14, x + 14, y + 14, { stroke, strokeWidth: 2.2 });
    d.line(x - 9, y + 19, x + 9, y + 19, { stroke, strokeWidth: 2 });
    d.line(x - 4, y + 24, x + 4, y + 24, { stroke, strokeWidth: 1.8 });
    if (opts.label) {
      d.smartText(x, y + 36, opts.label, { fontSize: 11, fill: stroke });
    }
  });
}

export interface WaveformOptions {
  /** Waveform preset (`'sine' | 'cosine' | 'square' | 'triangle' | 'sawtooth' | 'damped' | 'standing' | 'superposition'`). */
  type?: 'sine' | 'cosine' | 'square' | 'triangle' | 'sawtooth' | 'damped' | 'standing' | 'superposition';
  /** Number of cycles across the plot (default `3`). */
  cycles?: number;
  /** Peak amplitude factor in `(0..1]` (default `0.8`). */
  amplitude?: number;
  /** Phase offset in radians (default `0`). */
  phase?: number;
  /** Damping coefficient for `'damped'` (default `0.45`). */
  damping?: number;
  /** Show amplitude/wavelength callouts (default `true`). */
  showAnnotations?: boolean;
  /** Stroke color override. */
  color?: string;
  /** Optional title. */
  title?: string;
}

/**
 * Draws calibrated periodic, damped, standing, or superimposed physics waveforms.
 */
export function drawWaveform(d: AkshaDiagram, opts: WaveformOptions = {}): void {
  const kind = opts.type ?? 'sine';
  const cycles = Math.max(1, Math.min(8, opts.cycles ?? 3));
  const ampScale = Math.max(0.2, Math.min(1, opts.amplitude ?? 0.8));
  const phase = opts.phase ?? 0;
  const damp = opts.damping ?? 0.45;
  const col = opts.color ?? d.theme.accent;

  const left = 56;
  const right = d.width - 36;
  const top = 54;
  const bottom = d.height - 46;
  const midY = (top + bottom) / 2;
  const maxAmp = ((bottom - top) / 2) * ampScale;

  const evalWave = (t: number): number => {
    const theta = t * cycles * Math.PI * 2 + phase;
    const cycFrac = ((t * cycles + phase / (Math.PI * 2)) % 1 + 1) % 1;
    switch (kind) {
      case 'cosine':
        return Math.cos(theta);
      case 'square':
        return cycFrac < 0.5 ? 1 : -1;
      case 'triangle':
        return cycFrac < 0.25 ? cycFrac * 4 : cycFrac < 0.75 ? 2 - cycFrac * 4 : cycFrac * 4 - 4;
      case 'sawtooth':
        return cycFrac * 2 - 1;
      case 'damped':
        return Math.exp(-t * cycles * damp) * Math.sin(theta);
      case 'superposition':
        return 0.62 * Math.sin(theta) + 0.38 * Math.sin(theta * 2.5);
      case 'standing':
        return Math.sin(t * cycles * Math.PI);
      default:
        return Math.sin(theta);
    }
  };

  d.group({ className: `ad-physics-waveform ad-wave-${kind}` }, () => {
    drawFigureHeader(
      d,
      opts.title ?? `${kind.charAt(0).toUpperCase() + kind.slice(1)} Waveform`,
      kind === 'standing'
        ? 'Harmonic Nodes ($N$) & Antinodes ($A$)'
        : kind === 'damped'
        ? 'Underdamped Harmonic Oscillation with Exponential Envelope'
        : 'Amplitude ($A$) & Period / Wavelength ($T, \\lambda$)'
    );

    // Subtle grid + equilibrium axis
    for (const frac of [-0.5, 0, 0.5]) {
      d.line(left, midY - frac * (bottom - top), right, midY - frac * (bottom - top), {
        stroke: d.theme.grid,
        strokeWidth: 0.9,
        dash: '3 3',
      });
    }
    d.arrow([left, midY], [right + 10, midY], { stroke: d.theme.fg, strokeWidth: 1.5, headSize: 5 });
    d.arrow([left, bottom], [left, top - 10], { stroke: d.theme.fg, strokeWidth: 1.5, headSize: 5 });
    d.smartText(left - 12, top, '$+A$', { fontSize: 10.5, anchor: 'end', fill: d.theme.muted });
    d.smartText(left - 12, bottom, '$-A$', { fontSize: 10.5, anchor: 'end', fill: d.theme.muted });

    if (kind === 'damped') {
      const envTop: string[] = [];
      const envBot: string[] = [];
      for (let i = 0; i <= 120; i++) {
        const t = i / 120;
        const px = left + t * (right - left);
        const e = Math.exp(-t * cycles * damp) * maxAmp;
        envTop.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${(midY - e).toFixed(1)}`);
        envBot.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${(midY + e).toFixed(1)}`);
      }
      d.path(envTop.join(' '), { stroke: d.theme.danger, strokeWidth: 1.3, dash: '5 4', fill: 'none' });
      d.path(envBot.join(' '), { stroke: d.theme.danger, strokeWidth: 1.3, dash: '5 4', fill: 'none' });
    }

    if (kind === 'standing') {
      for (const mult of [1, -1, 0.5, -0.5]) {
        const pts: string[] = [];
        for (let i = 0; i <= 160; i++) {
          const t = i / 160;
          const px = left + t * (right - left);
          const py = midY - evalWave(t) * maxAmp * mult;
          pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
        }
        d.path(pts.join(' '), {
          stroke: Math.abs(mult) === 1 ? col : d.theme.accentSecondary,
          strokeWidth: Math.abs(mult) === 1 ? 2.4 : 1.3,
          dash: Math.abs(mult) < 1 ? '4 3' : undefined,
          fill: 'none',
        });
      }
      for (let n = 0; n <= cycles; n++) {
        const nx = left + (n / cycles) * (right - left);
        d.circle(nx, midY, 4, { fill: d.theme.danger, stroke: d.theme.bg, strokeWidth: 1.2 });
        if (n < cycles) {
          d.text(nx + (right - left) / (cycles * 2), midY - maxAmp - 12, 'A', { fontSize: 10.5, fill: col, weight: 700 });
        }
      }
    } else {
      const pts: string[] = [];
      const samples = 240;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const px = left + t * (right - left);
        const py = midY - evalWave(t) * maxAmp;
        pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
      }
      d.path(pts.join(' '), { stroke: col, strokeWidth: 2.5, fill: 'none' });
    }

    if (opts.showAnnotations !== false && kind !== 'standing') {
      const lambdaPx = (right - left) / cycles;
      const yBar = top - 8;
      d.arrow([left + lambdaPx * 0.25, yBar], [left + lambdaPx * 1.25, yBar], {
        stroke: d.theme.accentSecondary,
        strokeWidth: 1.4,
        headSize: 5,
        double: true,
        label: '$\\lambda$',
      });
    }
  });
}

export interface FieldLinesOptions {
  /** Field geometry (`'dipole-electric' | 'dipole-magnetic' | 'point-charge' | 'parallel-plates' | 'wire' | 'solenoid'`). */
  type?: 'dipole-electric' | 'dipole-magnetic' | 'point-charge' | 'parallel-plates' | 'wire' | 'solenoid';
  /** Polarity for `'point-charge'` (`'+' | '-'`). */
  polarity?: '+' | '-';
  /** Number of field lines per side/region (default `5`). */
  density?: number;
  /** Optional title. */
  title?: string;
}

/**
 * Draws Electric ($\vec{E}$) or Magnetic ($\vec{B}$) field line visualizations.
 */
export function drawFieldLines(d: AkshaDiagram, opts: FieldLinesOptions = {}): void {
  const kind = opts.type ?? 'dipole-electric';
  const cx = d.width * 0.5;
  const cy = d.height * 0.54;
  const density = Math.max(3, Math.min(9, opts.density ?? 5));

  d.group({ className: `ad-physics-field ad-field-${kind}` }, () => {
    if (kind === 'parallel-plates') {
      drawFigureHeader(d, opts.title ?? 'Uniform Electric Field Between Parallel Plates', '$\\vec{E} = \\sigma / \\varepsilon_0$ directed from $+Q$ to $-Q$');
      const topY = cy - 64;
      const botY = cy + 64;
      const pw = 280;
      d.rect(cx - pw / 2, topY - 12, pw, 12, { rx: 3, fill: d.theme.danger, opacity: 0.25, stroke: d.theme.danger, strokeWidth: 1.8 });
      d.rect(cx - pw / 2, botY, pw, 12, { rx: 3, fill: d.theme.accent, opacity: 0.25, stroke: d.theme.accent, strokeWidth: 1.8 });
      for (let i = 0; i < density + 2; i++) {
        const fx = cx - pw * 0.42 + (i / (density + 1)) * (pw * 0.84);
        d.text(fx, topY - 22, '+', { fontSize: 12, weight: 700, fill: d.theme.danger });
        d.text(fx, botY + 24, '−', { fontSize: 13, weight: 700, fill: d.theme.accent });
        d.arrow([fx, topY + 3], [fx, botY - 3], { stroke: d.theme.accentSecondary, strokeWidth: 1.7, headSize: 5 });
      }
      // Fringe curving edges
      d.path(`M ${cx - pw / 2 + 4} ${topY} C ${cx - pw / 2 - 28} ${cy - 20}, ${cx - pw / 2 - 28} ${cy + 20}, ${cx - pw / 2 + 4} ${botY}`, {
        stroke: d.theme.accentSecondary,
        strokeWidth: 1.4,
        dash: '4 3',
        fill: 'none',
      });
      d.path(`M ${cx + pw / 2 - 4} ${topY} C ${cx + pw / 2 + 28} ${cy - 20}, ${cx + pw / 2 + 28} ${cy + 20}, ${cx + pw / 2 - 4} ${botY}`, {
        stroke: d.theme.accentSecondary,
        strokeWidth: 1.4,
        dash: '4 3',
        fill: 'none',
      });
      d.smartText(cx + pw / 2 + 44, cy, '$\\vec{E}$', { fontSize: 14, fill: d.theme.accentSecondary });
      return;
    }

    if (kind === 'point-charge') {
      const pos = (opts.polarity ?? '+') !== '-';
      const col = pos ? d.theme.danger : d.theme.accent;
      drawFigureHeader(d, opts.title ?? `${pos ? 'Positive' : 'Negative'} Point Charge Electric Field`, 'Radial Inverse-Square Field Lines ($|\\vec{E}| \\propto 1/r^2$)');
      const rays = density * 2;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2;
        const rIn = 24;
        const rOut = 115;
        const pIn: [number, number] = [cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn];
        const pOut: [number, number] = [cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut];
        d.arrow(pos ? pIn : pOut, pos ? pOut : pIn, { stroke: col, strokeWidth: 1.8, headSize: 5.5 });
      }
      d.circle(cx, cy, 20, { fill: col, stroke: d.theme.fg, strokeWidth: 1.8 });
      d.text(cx, cy, pos ? '+q' : '−q', { fontSize: 13, weight: 700, fill: '#ffffff' });
      return;
    }

    if (kind === 'wire' || kind === 'solenoid') {
      const isSol = kind === 'solenoid';
      drawFigureHeader(
        d,
        opts.title ?? (isSol ? 'Solenoid Magnetic Field ($\\vec{B}$)' : 'Magnetic Field Around Current-Carrying Wire'),
        isSol ? 'Uniform Axial Interior $\\vec{B} = \\mu_0 n I$' : 'Right-Hand Rule Concentric $\\vec{B}$-Field Loops'
      );
      if (!isSol) {
        for (const r of [42, 74, 108]) {
          d.circle(cx, cy, r, { fill: 'none', stroke: d.theme.accent, strokeWidth: 1.7 });
          d.arrow([cx + r, cy + 4], [cx + r, cy - 12], { stroke: d.theme.accent, strokeWidth: 1.7, headSize: 5 });
          d.arrow([cx - r, cy - 4], [cx - r, cy + 12], { stroke: d.theme.accent, strokeWidth: 1.7, headSize: 5 });
        }
        d.circle(cx, cy, 16, { fill: d.theme.surface, stroke: d.theme.fg, strokeWidth: 2 });
        d.circle(cx, cy, 4.5, { fill: d.theme.danger, stroke: 'none' });
        d.smartText(cx + 26, cy - 20, '$I$ (out)', { fontSize: 11.5, anchor: 'start', fill: d.theme.danger });
      } else {
        for (const dy of [-28, 0, 28]) {
          d.arrow([cx - 170, cy + dy], [cx + 170, cy + dy], { stroke: d.theme.accent, strokeWidth: 1.8, headSize: 5.5 });
        }
        for (const sign of [-1, 1]) {
          d.path(`M ${cx - 110} ${cy + sign * 42} C ${cx - 140} ${cy + sign * 115}, ${cx + 140} ${cy + sign * 115}, ${cx + 110} ${cy + sign * 42}`, {
            stroke: d.theme.accent,
            strokeWidth: 1.5,
            dash: '4 3',
            fill: 'none',
          });
        }
        for (let i = -3; i <= 3; i++) {
          d.ellipse(cx + i * 32, cy, 10, 44, { fill: 'none', stroke: d.theme.warning, strokeWidth: 2.2 });
        }
      }
      return;
    }

    const isMag = kind === 'dipole-magnetic';
    drawFigureHeader(
      d,
      opts.title ?? (isMag ? 'Bar Magnet Magnetic Field ($\\vec{B}$)' : 'Electric Dipole Field Lines'),
      isMag ? 'Closed Flux Loops from North (N) to South (S)' : 'Field Lines Originating at $+q$ and Terminating at $-q$'
    );

    const sep = isMag ? 92 : 95;
    for (const sign of [-1, 1]) {
      for (let k = 1; k <= 3; k++) {
        const arch = k * 34;
        d.path(
          `M ${cx - sep} ${cy} C ${cx - sep * 0.5} ${cy + sign * arch * 1.45}, ${cx + sep * 0.5} ${cy + sign * arch * 1.45}, ${cx + sep} ${cy}`,
          { stroke: d.theme.accent, strokeWidth: 1.6, fill: 'none' }
        );
        d.arrow([cx - 6, cy + sign * arch * 1.09], [cx + 8, cy + sign * arch * 1.09], {
          stroke: d.theme.accent,
          strokeWidth: 1.6,
          headSize: 4.5,
        });
      }
    }
    d.arrow([cx - sep + 20, cy], [cx + sep - 20, cy], { stroke: d.theme.accent, strokeWidth: 1.8, headSize: 5.5 });

    if (isMag) {
      d.rect(cx - sep - 20, cy - 22, sep + 20, 44, { rx: 3, fill: d.theme.danger, opacity: 0.85, stroke: d.theme.fg, strokeWidth: 1.6 });
      d.rect(cx, cy - 22, sep + 20, 44, { rx: 3, fill: d.theme.accent, opacity: 0.85, stroke: d.theme.fg, strokeWidth: 1.6 });
      d.text(cx - sep / 2 - 10, cy, 'N', { fontSize: 15, weight: 700, fill: '#ffffff' });
      d.text(cx + sep / 2 + 10, cy, 'S', { fontSize: 15, weight: 700, fill: '#ffffff' });
    } else {
      d.circle(cx - sep, cy, 18, { fill: d.theme.danger, stroke: d.theme.fg, strokeWidth: 1.8 });
      d.text(cx - sep, cy, '+q', { fontSize: 12, weight: 700, fill: '#ffffff' });
      d.circle(cx + sep, cy, 18, { fill: d.theme.accent, stroke: d.theme.fg, strokeWidth: 1.8 });
      d.text(cx + sep, cy, '−q', { fontSize: 12, weight: 700, fill: '#ffffff' });
    }
  });
}
