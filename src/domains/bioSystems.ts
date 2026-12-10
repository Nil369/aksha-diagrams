import type { AkshaDiagram } from '../core/canvas.js';
import {
  addLinearGradient,
  addLinePattern,
  drawFigureHeader,
  drawTextbookCallout,
} from '../core/svgDefs.js';
import { ANATOMY_MANIFEST } from './anatomy/manifest.js';
import { renderAnatomyEntry } from './anatomy/renderer.js';
import type { AnatomyOptions, PlantDiagramOptions } from './bioAnatomy.js';
import {
  getBioPalette,
  renderCustomBioLabels,
  resolveRegionStyle,
  shouldShowDefaultLabels,
} from './bioTheme.js';

function makeTransform(d: AkshaDiagram, opts: AnatomyOptions, baseCy = 0.54) {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * baseCy;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 345);
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];
  const pt = (dx: number, dy: number): string => {
    const [x, y] = p(dx, dy);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  return { cx, cy, s, p, pt, showLabels: shouldShowDefaultLabels(opts) };
}

/**
 * Medical-atlas Anterior/Posterior Human Skeletal System with theme tokens & highlighting.
 */
export function drawSkeletalSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  renderAnatomyEntry(d, ANATOMY_MANIFEST['human-skeletal-system'], opts);
}

/**
 * Medical-atlas Human Muscular System:
 * - Anterior Superficial Skeletal Myology (`view: 'anterior'` / `'front'`, default)
 * - Posterior Superficial Skeletal Myology (`view: 'posterior'` / `'back'`)
 */
export function drawMuscularSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const view =
    opts.view === 'back' || opts.view === 'posterior'
      ? 'posterior'
      : opts.view ?? 'anterior';
  renderAnatomyEntry(d, ANATOMY_MANIFEST['human-muscular-system'], { ...opts, view });
}

/**
 * Medical-atlas Human Lymphatic & Immune System with theme tokens & highlighting.
 */
export function drawLymphaticSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  renderAnatomyEntry(d, ANATOMY_MANIFEST['human-lymphatic-system'], opts);
}

function drawPlantCellInterior(
  d: AkshaDiagram,
  opts: AnatomyOptions,
  pal: ReturnType<typeof getBioPalette>,
  cxOff: number,
  scaleMult: number,
  baseP: (dx: number, dy: number) => [number, number],
  s: number,
  showSideCallouts: boolean
): void {
  const lp = (dx: number, dy: number): [number, number] => baseP(cxOff + dx * scaleMult, dy * scaleMult);
  const lpt = (dx: number, dy: number): string => {
    const [x, y] = lp(dx, dy);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  const ls = s * scaleMult;
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const wallS = rs('cell-wall', pal.plantWallStroke, 4.2 * ls);
  d.rect(...lp(-104, -78), 208 * ls, 160 * ls, { rx: 16 * ls, fill: pal.plantWallFill, ...wallS });
  d.rect(...lp(-96, -70), 192 * ls, 144 * ls, { rx: 12 * ls, fill: pal.plantMembraneFill, stroke: pal.plantMembraneStroke, strokeWidth: 1.5 });
  for (const py of [-32, 32]) {
    d.line(...lp(-107, py), ...lp(-95, py), { stroke: pal.plantMembraneFill, strokeWidth: 3 * ls });
    d.line(...lp(95, py), ...lp(107, py), { stroke: pal.plantMembraneFill, strokeWidth: 3 * ls });
  }

  const vacS = rs('vacuole', pal.vacuoleStroke, 1.7);
  d.path(
    `M ${lpt(-74, -18)} C ${lpt(-80, -48)}, ${lpt(-18, -56)}, ${lpt(6, -34)} C ${lpt(14, -22)}, ${lpt(12, 32)}, ${lpt(2, 48)} C ${lpt(-18, 62)}, ${lpt(-78, 48)}, ${lpt(-74, -18)} Z`,
    { fill: pal.vacuoleFill, ...vacS }
  );

  const nucS = rs('nucleus', pal.nerveStroke, 2);
  d.circle(...lp(52, -22), 26 * ls, { fill: pal.nerveLight, dash: '7 2', ...nucS, opacity: 0.45 * nucS.opacity });
  d.circle(...lp(52, -22), 9 * ls, { fill: pal.nerveDark, stroke: pal.nerveStroke, strokeWidth: 1.2, opacity: nucS.opacity });

  const erS = rs('rough-er', pal.nerveDark, 2.2 * ls);
  for (const rOff of [30, 36]) {
    d.path(`M ${lpt(52 - rOff, -14)} Q ${lpt(52 - rOff - 4, -22)}, ${lpt(52 - rOff, -34)}`, {
      fill: 'none',
      ...erS,
    });
  }

  const golS = rs('golgi', pal.conductionColor, 2.5 * ls);
  for (let g = 0; g < 3; g++) {
    d.path(`M ${lpt(22, 30 + g * 6)} Q ${lpt(38, 26 + g * 6)}, ${lpt(54, 30 + g * 6)}`, {
      fill: 'none',
      ...golS,
    });
  }

  const chlS = rs('chloroplast', pal.chloroplastDark, 1.4);
  for (const [chx, chy] of [[-58, -50], [66, 46]]) {
    d.ellipse(...lp(chx, chy), 21 * ls, 10 * ls, { fill: pal.chloroplastFill, ...chlS });
    for (const gx of [-8, 0, 8]) {
      d.rect(...lp(chx + gx - 2.5, chy - 4), 5 * ls, 8 * ls, { rx: 1, fill: pal.chloroplastDark, stroke: 'none', opacity: chlS.opacity });
    }
  }

  const mitoS = rs('mitochondrion', pal.oxyStroke, 1.4);
  d.ellipse(...lp(-56, 54), 19 * ls, 9 * ls, { fill: pal.oxyLight, ...mitoS });
  d.path(`M ${lpt(-68, 54)} L ${lpt(-62, 50)} L ${lpt(-56, 58)} L ${lpt(-50, 50)} L ${lpt(-44, 54)}`, {
    stroke: pal.oxyDark,
    strokeWidth: 1.2,
    fill: 'none',
    opacity: mitoS.opacity,
  });

  if (showSideCallouts) {
    const [cx] = baseP(0, 0);
    drawTextbookCallout(d, ...lp(-104, -32), cx - 114 * s, cx - 122 * s, lp(0, -32)[1], 'Cell wall & Plasmodesmata', { show: true, color: pal.plantWallStroke });
    drawTextbookCallout(d, ...lp(-58, -50), cx - 114 * s, cx - 122 * s, lp(0, -64)[1], 'Chloroplast (Grana)', { show: true, color: pal.plantMembraneStroke });
    drawTextbookCallout(d, ...lp(-44, 8), cx - 114 * s, cx - 122 * s, lp(0, 12)[1], 'Central vacuole', { show: true, color: pal.vacuoleStroke });
    drawTextbookCallout(d, ...lp(-56, 54), cx - 114 * s, cx - 122 * s, lp(0, 56)[1], 'Mitochondrion (Cristae)', { show: true, color: pal.oxyMid });

    drawTextbookCallout(d, ...lp(68, -24), cx + 114 * s, cx + 122 * s, lp(0, -32)[1], 'Nucleus & Nucleolus', { show: true, color: pal.nerveStroke });
    drawTextbookCallout(d, ...lp(20, -22), cx + 114 * s, cx + 122 * s, lp(0, -4)[1], 'Rough ER', { show: true, color: pal.nerveDark });
    drawTextbookCallout(d, ...lp(46, 36), cx + 114 * s, cx + 122 * s, lp(0, 26)[1], 'Golgi apparatus', { show: true, color: pal.conductionColor });
    drawTextbookCallout(d, ...lp(70, 48), cx + 114 * s, cx + 122 * s, lp(0, 56)[1], 'Chloroplast', { show: true, color: pal.plantMembraneStroke });
  }
}

function drawAnimalCellInterior(
  d: AkshaDiagram,
  opts: AnatomyOptions,
  pal: ReturnType<typeof getBioPalette>,
  cxOff: number,
  scaleMult: number,
  baseP: (dx: number, dy: number) => [number, number],
  s: number,
  showSideCallouts: boolean
): void {
  const lp = (dx: number, dy: number): [number, number] => baseP(cxOff + dx * scaleMult, dy * scaleMult);
  const lpt = (dx: number, dy: number): string => {
    const [x, y] = lp(dx, dy);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  const ls = s * scaleMult;
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  // Flexible rounded-organic Plasma Membrane (no rigid cell wall)
  const memS = rs('plasma-membrane', pal.deoxyMid, 2.5 * ls);
  d.path(
    `M ${lpt(-84, -46)} C ${lpt(-98, -14)}, ${lpt(-92, 42)}, ${lpt(-58, 66)} C ${lpt(-18, 84)}, ${lpt(42, 82)}, ${lpt(74, 54)} C ${lpt(98, 28)}, ${lpt(96, -34)}, ${lpt(64, -64)} C ${lpt(24, -84)}, ${lpt(-52, -78)}, ${lpt(-84, -46)} Z`,
    { fill: pal.silhouetteFill, ...memS }
  );

  // Central Nucleus & Nucleolus + Rough ER
  const nucS = rs('nucleus', pal.nerveStroke, 2);
  d.circle(...lp(-8, -8), 28 * ls, { fill: pal.nerveLight, dash: '6 2', ...nucS, opacity: 0.48 * nucS.opacity });
  d.circle(...lp(-8, -8), 10 * ls, { fill: pal.nerveDark, stroke: pal.nerveStroke, strokeWidth: 1.2, opacity: nucS.opacity });

  const erS = rs('rough-er', pal.nerveDark, 2.2 * ls);
  for (const rOff of [32, 39]) {
    d.path(`M ${lpt(-8 - rOff, -20)} Q ${lpt(-8 - rOff - 6, -6)}, ${lpt(-8 - rOff, 14)}`, {
      fill: 'none',
      ...erS,
    });
  }

  // Centrosome / Centriole pair (unique to animal cells)
  const centS = rs('centrioles', pal.conductionColor, 1.4);
  d.rect(...lp(34, -42), 14 * ls, 5 * ls, { rx: 1.5 * ls, fill: pal.conductionColor, ...centS });
  d.rect(...lp(40, -34), 5 * ls, 14 * ls, { rx: 1.5 * ls, fill: pal.conductionColor, ...centS });

  // Lysosomes (unique acidic vesicles)
  const lysoS = rs('lysosome', pal.oxyDark, 1.3);
  d.circle(...lp(-52, 34), 9 * ls, { fill: pal.oxyLight, ...lysoS });
  d.circle(...lp(46, 36), 8 * ls, { fill: pal.oxyLight, ...lysoS });

  // Golgi apparatus
  const golS = rs('golgi', pal.conductionColor, 2.4 * ls);
  for (let g = 0; g < 3; g++) {
    d.path(`M ${lpt(24, 6 + g * 6)} Q ${lpt(42, 2 + g * 6)}, ${lpt(58, 6 + g * 6)}`, { fill: 'none', ...golS });
  }

  // Mitochondria
  const mitoS = rs('mitochondrion', pal.oxyStroke, 1.4);
  d.ellipse(...lp(-28, 48), 20 * ls, 9.5 * ls, { fill: pal.oxyLight, ...mitoS });
  d.path(`M ${lpt(-40, 48)} L ${lpt(-34, 44)} L ${lpt(-28, 52)} L ${lpt(-22, 44)} L ${lpt(-16, 48)}`, {
    stroke: pal.oxyDark,
    strokeWidth: 1.2,
    fill: 'none',
    opacity: mitoS.opacity,
  });

  if (showSideCallouts) {
    const [cx] = baseP(0, 0);
    drawTextbookCallout(d, ...lp(-88, -14), cx - 114 * s, cx - 122 * s, lp(0, -34)[1], 'Plasma membrane', { show: true, color: pal.deoxyMid });
    drawTextbookCallout(d, ...lp(-44, -6), cx - 114 * s, cx - 122 * s, lp(0, -2)[1], 'Rough ER', { show: true, color: pal.nerveDark });
    drawTextbookCallout(d, ...lp(-52, 34), cx - 114 * s, cx - 122 * s, lp(0, 32)[1], 'Lysosome', { show: true, color: pal.oxyDark });
    drawTextbookCallout(d, ...lp(-28, 48), cx - 114 * s, cx - 122 * s, lp(0, 58)[1], 'Mitochondrion', { show: true, color: pal.oxyMid });

    drawTextbookCallout(d, ...lp(42, -38), cx + 114 * s, cx + 122 * s, lp(0, -44)[1], 'Centrioles (Centrosome)', { show: true, color: pal.conductionColor });
    drawTextbookCallout(d, ...lp(16, -12), cx + 114 * s, cx + 122 * s, lp(0, -14)[1], 'Nucleus & Nucleolus', { show: true, color: pal.nerveStroke });
    drawTextbookCallout(d, ...lp(48, 14), cx + 114 * s, cx + 122 * s, lp(0, 18)[1], 'Golgi apparatus', { show: true, color: pal.conductionColor });
  }
}

/**
 * University & NCERT-level Botanical & Cellular Diagrams:
 * - `'cell'`: Eukaryotic Plant Cell
 * - `'animal-cell'`: Eukaryotic Animal Cell
 * - `'cell-comparison'` | `'plant-vs-animal'`: Comparative Plant vs. Animal Cell plate
 * - `'leaf'`: Dicot Leaf Cross-Section (Cuticle, Palisade/Spongy Mesophyll, Xylem, Phloem, Stomata)
 * - `'flower'`: Longitudinal Angiosperm Flower
 * - `'root'`: Root & Vascular Stele Cross-Section (Epidermis, Root Hairs, Cortex, Endodermis, Xylem, Phloem)
 * - `'photosynthesis'`: Chloroplast Light Reactions & Calvin Cycle
 */
export function drawPlantDiagram(d: AkshaDiagram, opts: PlantDiagramOptions = {}): void {
  const kind = opts.type ?? 'cell';
  const { cx, s, p, pt, showLabels } = makeTransform(d, opts, 0.55);
  const pal = getBioPalette(d);
  const themeKey = d.theme.name;
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  d.group({ className: `ad-bio-plant ad-bio-plant-${kind}` }, () => {
    if (kind === 'flower') {
      drawFigureHeader(d, opts.title ?? 'Longitudinal Section of an Angiosperm Flower', 'Perianth, Androecium, Gynoecium & Double Fertilization Anatomy');

      const anchors: Record<string, [number, number]> = {
        anther: p(-46, -44),
        stamen: p(-46, -44),
        petal: p(-62, -16),
        sepal: p(-44, 52),
        stigma: p(8, -64),
        style: p(5, -30),
        ovary: p(16, 20),
      };

      const sepS = rs('sepal', pal.plantWallStroke, 1.4);
      d.rect(...p(-7, 48), 14 * s, 56 * s, { fill: pal.plantMembraneStroke, ...sepS });
      d.path(`M ${pt(-30, 52)} Q ${pt(0, 32)}, ${pt(30, 52)} Q ${pt(0, 62)}, ${pt(-30, 52)} Z`, {
        fill: pal.chloroplastFill,
        ...sepS,
      });
      for (const side of [-1, 1]) {
        d.path(`M ${pt(side * 18, 46)} Q ${pt(side * 54, 42)}, ${pt(side * 64, 62)} Q ${pt(side * 42, 56)}, ${pt(side * 16, 52)} Z`, {
          fill: pal.chloroplastFill,
          ...sepS,
        });
      }

      const petalGrad = addLinearGradient(d, `fl-petal-${themeKey}`, [
        { offset: '0%', color: pal.petalLight },
        { offset: '60%', color: pal.petalMid, opacity: 0.72 },
        { offset: '100%', color: pal.petalDark, opacity: 0.85 },
      ]);
      const petS = rs('petal', pal.petalStroke, 1.6);
      for (const side of [-1, 1]) {
        d.path(
          `M ${pt(side * 14, 42)} C ${pt(side * 86, 6)}, ${pt(side * 94, -68)}, ${pt(side * 36, -78)} C ${pt(side * 18, -62)}, ${pt(side * 22, -20)}, ${pt(side * 10, 38)} Z`,
          { fill: petalGrad, ...petS }
        );
        d.path(`M ${pt(side * 14, 34)} Q ${pt(side * 58, -14)}, ${pt(side * 48, -62)}`, {
          stroke: pal.petalStroke,
          strokeWidth: 0.9,
          opacity: 0.45 * petS.opacity,
          fill: 'none',
        });
      }

      const pistS = rs('ovary', pal.plantWallStroke, 1.7);
      d.path(
        `M ${pt(-18, 42)} C ${pt(-26, 20)}, ${pt(-22, -4)}, ${pt(-6, -12)} L ${pt(-5, -56)} C ${pt(-16, -62)}, ${pt(-12, -72)}, ${pt(0, -68)} C ${pt(12, -72)}, ${pt(16, -62)}, ${pt(5, -56)} L ${pt(6, -12)} C ${pt(22, -4)}, ${pt(26, 20)}, ${pt(18, 42)} Z`,
        { fill: pal.plantWallFill, ...pistS }
      );
      d.ellipse(...p(0, 18), 13 * s, 16 * s, { fill: pal.plantMembraneFill, stroke: pal.plantMembraneStroke, strokeWidth: 1.2, opacity: pistS.opacity });
      d.ellipse(...p(0, 20), 7.5 * s, 9.5 * s, { fill: pal.nerveLight, stroke: pal.conductionColor, strokeWidth: 1.2, opacity: pistS.opacity });
      d.circle(...p(-4, -68), 2.5 * s, { fill: pal.conductionColor, stroke: pal.inkMuted, strokeWidth: 0.8 });
      d.path(`M ${pt(-4, -66)} Q ${pt(-1, -24)}, ${pt(-1, 16)}`, { stroke: pal.conductionColor, strokeWidth: 1.4, dash: '3 2', fill: 'none' });

      const stamS = rs('stamen', pal.conductionColor, 2.4 * s);
      for (const side of [-1, 1]) {
        d.path(`M ${pt(side * 14, 34)} Q ${pt(side * 42, -2)}, ${pt(side * 46, -40)}`, { fill: 'none', ...stamS });
        d.ellipse(...p(side * 46 - 2, -44), 5.5 * s, 7.5 * s, { fill: pal.nerveLight, stroke: stamS.stroke, strokeWidth: 1.2, opacity: stamS.opacity });
        d.ellipse(...p(side * 46 + 3, -44), 5.5 * s, 7.5 * s, { fill: pal.conductionColor, stroke: stamS.stroke, strokeWidth: 1.2, opacity: stamS.opacity });
      }

      drawTextbookCallout(d, ...p(-46, -44), cx - 102 * s, cx - 114 * s, p(0, -60)[1], 'Anther & Filament (Stamen)', { show: showLabels, color: pal.conductionColor });
      drawTextbookCallout(d, ...p(-62, -16), cx - 102 * s, cx - 114 * s, p(0, -14)[1], 'Petal (Corolla)', { show: showLabels, color: pal.petalStroke });
      drawTextbookCallout(d, ...p(-44, 52), cx - 102 * s, cx - 114 * s, p(0, 52)[1], 'Sepal (Calyx)', { show: showLabels, color: pal.plantMembraneStroke });

      drawTextbookCallout(d, ...p(8, -64), cx + 102 * s, cx + 114 * s, p(0, -64)[1], 'Stigma & Pollen tube', { show: showLabels, color: pal.plantWallStroke });
      drawTextbookCallout(d, ...p(5, -30), cx + 102 * s, cx + 114 * s, p(0, -24)[1], 'Style', { show: showLabels, color: pal.plantWallStroke });
      drawTextbookCallout(d, ...p(16, 20), cx + 102 * s, cx + 114 * s, p(0, 22)[1], 'Ovary & Ovule', { show: showLabels, color: pal.plantMembraneStroke });

      renderCustomBioLabels(d, opts, pal, anchors, cx, s);
    } else if (kind === 'photosynthesis') {
      drawFigureHeader(d, opts.title ?? 'Photosynthesis in a Chloroplast', 'Thylakoid Light Reactions (Z-Scheme) & Stroma Calvin-Benson Cycle');

      const chloroGrad = addLinearGradient(d, `photo-chloro-${themeKey}`, [
        { offset: '0%', color: pal.plantWallFill },
        { offset: '100%', color: pal.chloroplastFill, opacity: 0.45 },
      ]);
      d.ellipse(...p(0, 8), 124 * s, 72 * s, { fill: chloroGrad, stroke: pal.plantWallStroke, strokeWidth: 2.6 });
      d.ellipse(...p(0, 8), 117 * s, 65 * s, { fill: 'none', stroke: pal.plantMembraneStroke, strokeWidth: 1.3 });

      const granaS = rs('thylakoid', pal.chloroplastDark, 0.9);
      d.line(...p(-64, 14), ...p(-8, 14), { stroke: pal.plantMembraneStroke, strokeWidth: 2.5 * s, opacity: granaS.opacity });
      for (const gx of [-56, -24]) {
        for (let r = 0; r < 5; r++) {
          d.rect(...p(gx - 12, -16 + r * 9.5), 24 * s, 6.8 * s, { rx: 3 * s, fill: pal.chloroplastFill, ...granaS });
        }
      }
      d.text(...p(-40, 44), 'Light Reactions', { fontSize: 10.5 * s, weight: 700, fill: pal.ink });
      d.text(...p(-40, 56), '(Thylakoid Grana)', { fontSize: 9.2 * s, fill: pal.inkMuted });

      d.arrow(p(-8, -10), p(30, -10), { stroke: pal.conductionColor, strokeWidth: 1.8, headSize: 5.5 });
      d.text(...p(11, -21), 'ATP, NADPH', { fontSize: 9.2 * s, weight: 700, fill: pal.conductionColor });
      d.arrow(p(30, 32), p(-8, 32), { stroke: pal.inkMuted, strokeWidth: 1.5, headSize: 5 });
      d.text(...p(11, 43), 'ADP + Pi, NADP+', { fontSize: 8.8 * s, fill: pal.inkMuted });

      const calS = rs('calvin-cycle', pal.vacuoleStroke, 2.2);
      d.circle(...p(64, 10), 28 * s, { fill: pal.silhouetteFill, dash: '6 3', ...calS });
      d.text(...p(64, 4), 'Calvin', { fontSize: 10.5 * s, weight: 700, fill: pal.ink });
      d.text(...p(64, 17), 'Cycle', { fontSize: 10.5 * s, weight: 700, fill: pal.ink });
      d.text(...p(64, 52), '(Stroma)', { fontSize: 9.2 * s, fill: pal.vacuoleStroke });

      d.arrow(p(-116, -68), p(-58, -22), { stroke: pal.conductionColor, strokeWidth: 2.4, label: 'Photons (hv)' });
      d.arrow(p(-154, 10), p(-122, 10), { stroke: pal.vacuoleStroke, strokeWidth: 2.1 });
      d.text(...p(-158, 10), 'H2O', { fontSize: 10.5 * s, anchor: 'end', weight: 700, fill: pal.vacuoleStroke });
      d.arrow(p(-68, 72), p(-88, 96), { stroke: pal.oxyMid, strokeWidth: 2 });
      d.text(...p(-92, 102), 'O2 (photolysis)', { fontSize: 10 * s, anchor: 'end', weight: 600, fill: pal.oxyMid });

      d.arrow(p(64, -76), p(64, -22), { stroke: pal.inkMuted, strokeWidth: 2 });
      d.text(...p(64, -84), 'CO2 (RuBisCO)', { fontSize: 10 * s, weight: 700, fill: pal.ink });
      d.arrow(p(96, 12), p(150, 12), { stroke: pal.plantMembraneStroke, strokeWidth: 2.3 });
      d.text(...p(154, 12), 'G3P / Glucose', { fontSize: 10.5 * s, anchor: 'start', weight: 700, fill: pal.plantMembraneStroke });
    } else if (kind === 'leaf') {
      drawFigureHeader(d, opts.title ?? 'Dicot Leaf Cross-Section', 'Cuticle, Palisade & Spongy Mesophyll, Vascular Bundle (Xylem/Phloem) & Stomata');
      const anchors: Record<string, [number, number]> = {
        cuticle: p(-120, -74),
        'upper-epidermis': p(-120, -58),
        'palisade-mesophyll': p(-115, -24),
        'spongy-mesophyll': p(-105, 24),
        xylem: p(0, -14),
        phloem: p(0, 16),
        'vascular-bundle': p(0, 2),
        'lower-epidermis': p(120, 58),
        stomata: p(48, 66),
        'guard-cells': p(48, 66),
      };

      // Waxy Cuticle
      const cutS = rs('cuticle', pal.conductionColor, 1.3);
      d.rect(...p(-172, -76), 344 * s, 8 * s, { rx: 3 * s, fill: pal.nerveLight, ...cutS });

      // Upper Epidermis bricks
      const ueS = rs('upper-epidermis', pal.plantWallStroke, 1.1);
      for (let i = 0; i < 11; i++) {
        d.rect(...p(-172 + i * 31.2, -68), 31.2 * s, 18 * s, { rx: 2 * s, fill: pal.plantWallFill, ...ueS });
      }

      // Palisade Mesophyll columnar cells + chloroplasts
      const palS = rs('palisade-mesophyll', pal.plantMembraneStroke, 1.2);
      for (let i = 0; i < 12; i++) {
        const px = -168 + i * 28;
        if (Math.abs(px + 12) < 34) continue; // make room for central vascular bundle
        d.rect(...p(px, -48), 24 * s, 46 * s, { rx: 6 * s, fill: pal.plantMembraneFill, ...palS });
        for (const cyOff of [-36, -22, -10]) {
          d.circle(...p(px + 7, cyOff), 2.5 * s, { fill: pal.chloroplastFill, stroke: 'none', opacity: palS.opacity });
          d.circle(...p(px + 17, cyOff + 3), 2.5 * s, { fill: pal.chloroplastFill, stroke: 'none', opacity: palS.opacity });
        }
      }

      // Spongy Mesophyll irregular cells + intercellular air spaces
      const spS = rs('spongy-mesophyll', pal.plantMembraneStroke, 1.2);
      const spongyPts: Array<[number, number, number, number]> = [
        [-148, 12, 16, 11], [-108, 22, 18, 12], [-72, 10, 14, 10], [-74, 38, 15, 11],
        [-128, 42, 15, 10], [74, 14, 16, 11], [116, 16, 18, 12], [148, 34, 16, 11],
        [86, 40, 14, 10], [124, 42, 15, 10],
      ];
      for (const [sx, sy, rx, ry] of spongyPts) {
        d.ellipse(...p(sx, sy), rx * s, ry * s, { fill: pal.plantWallFill, ...spS });
        d.circle(...p(sx - 4, sy), 2.4 * s, { fill: pal.chloroplastFill, stroke: 'none', opacity: spS.opacity });
        d.circle(...p(sx + 5, sy + 2), 2.4 * s, { fill: pal.chloroplastFill, stroke: 'none', opacity: spS.opacity });
      }

      // Central Vascular Bundle (Bundle sheath + Xylem vessels on top + Phloem sieve tubes below)
      const vbS = rs('vascular-bundle', pal.plantWallStroke, 1.6);
      d.circle(...p(0, 0), 38 * s, { fill: pal.silhouetteFill, ...vbS });
      const xylS = rs('xylem', pal.oxyStroke, 1.4);
      for (const [xx, xy, xr] of [[-12, -14, 7], [0, -18, 8], [12, -14, 7], [-6, -4, 6], [6, -4, 6]]) {
        d.circle(...p(xx, xy), xr * s, { fill: pal.oxyLight, ...xylS, opacity: 0.72 * xylS.opacity });
      }
      const phlS = rs('phloem', pal.deoxyStroke, 1.3);
      for (const [px, py, pr] of [[-12, 14, 5.5], [0, 16, 6], [12, 14, 5.5], [-6, 25, 5], [6, 25, 5]]) {
        d.circle(...p(px, py), pr * s, { fill: pal.deoxyLight, ...phlS, opacity: 0.72 * phlS.opacity });
      }

      // Lower Epidermis with Stomatal Pore & Guard Cells
      const leS = rs('lower-epidermis', pal.plantWallStroke, 1.1);
      for (let i = 0; i < 11; i++) {
        if (i === 7) continue; // stoma gap at x ~ 48
        d.rect(...p(-172 + i * 31.2, 54), 31.2 * s, 16 * s, { rx: 2 * s, fill: pal.plantWallFill, ...leS });
      }
      const stS = rs('stomata', pal.plantWallStroke, 1.5);
      d.ellipse(...p(48, 63), 12 * s, 6.5 * s, { fill: pal.paperBg, stroke: 'none' });
      d.ellipse(...p(37, 63), 6.5 * s, 8.5 * s, { fill: pal.chloroplastFill, ...stS });
      d.ellipse(...p(59, 63), 6.5 * s, 8.5 * s, { fill: pal.chloroplastFill, ...stS });

      if (showLabels) {
        drawTextbookCallout(d, ...p(-130, -72), cx - 165 * s, cx - 175 * s, p(0, -82)[1], 'Waxy cuticle', { show: true, color: pal.conductionColor });
        drawTextbookCallout(d, ...p(-130, -58), cx - 165 * s, cx - 175 * s, p(0, -58)[1], 'Upper epidermis', { show: true, color: pal.plantWallStroke });
        drawTextbookCallout(d, ...p(-128, -24), cx - 165 * s, cx - 175 * s, p(0, -24)[1], 'Palisade mesophyll', { show: true, color: pal.plantMembraneStroke });
        drawTextbookCallout(d, ...p(-120, 24), cx - 165 * s, cx - 175 * s, p(0, 24)[1], 'Spongy mesophyll', { show: true, color: pal.plantMembraneStroke, sublabel: 'air spaces' });

        drawTextbookCallout(d, ...p(12, -16), cx + 165 * s, cx + 175 * s, p(0, -28)[1], 'Xylem (water)', { show: true, color: pal.oxyMid });
        drawTextbookCallout(d, ...p(12, 16), cx + 165 * s, cx + 175 * s, p(0, 14)[1], 'Phloem (sugars)', { show: true, color: pal.deoxyMid });
        drawTextbookCallout(d, ...p(128, 60), cx + 165 * s, cx + 175 * s, p(0, 48)[1], 'Lower epidermis', { show: true, color: pal.plantWallStroke });
        drawTextbookCallout(d, ...p(48, 68), cx + 165 * s, cx + 175 * s, p(0, 82)[1], 'Stoma & Guard cells', { show: true, color: pal.plantWallStroke });
      }
      renderCustomBioLabels(d, opts, pal, anchors, cx, s);
    } else if (kind === 'root') {
      drawFigureHeader(d, opts.title ?? 'Dicot Root Cross-Section & Vascular Cylinder', 'Epidermis, Root Hairs, Parenchyma Cortex, Endodermis (Casparian Strip), Xylem & Phloem');
      const anchors: Record<string, [number, number]> = {
        'root-hair': p(-104, -22),
        epidermis: p(-86, 26),
        cortex: p(-58, -12),
        endodermis: p(-36, 0),
        pericycle: p(-28, 12),
        xylem: p(0, 0),
        phloem: p(18, -18),
      };

      // Epidermis + Root Hair protrusions
      const epS = rs('epidermis', pal.plantWallStroke, 2);
      const rhS = rs('root-hair', pal.plantWallStroke, 1.8);
      d.path(
        `M ${pt(-88, -28)} L ${pt(-132, -38)} L ${pt(-132, -26)} L ${pt(-92, -14)}`,
        { fill: pal.plantWallFill, ...rhS }
      );
      d.path(
        `M ${pt(88, 22)} L ${pt(132, 34)} L ${pt(132, 22)} L ${pt(92, 10)}`,
        { fill: pal.plantWallFill, ...rhS }
      );
      d.circle(...p(0, 0), 94 * s, { fill: pal.plantWallFill, ...epS });

      // Cortex parenchyma ring
      const corS = rs('cortex', pal.plantMembraneStroke, 1.4);
      d.circle(...p(0, 0), 82 * s, { fill: pal.plantMembraneFill, ...corS });
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        d.circle(...p(Math.cos(ang) * 62, Math.sin(ang) * 62), 11 * s, {
          fill: pal.plantWallFill,
          stroke: pal.plantMembraneStroke,
          strokeWidth: 0.9,
          opacity: 0.7 * corS.opacity,
        });
      }

      // Endodermis with Casparian strip
      const endoS = rs('endodermis', pal.conductionColor, 3 * s);
      d.circle(...p(0, 0), 40 * s, { fill: pal.nerveLight, dash: '7 3', ...endoS, opacity: 0.7 * endoS.opacity });

      // Pericycle
      const periS = rs('pericycle', pal.plantWallStroke, 1.4);
      d.circle(...p(0, 0), 33 * s, { fill: pal.paperBg, ...periS });

      // Star-shaped Xylem (4-armed cross in center)
      const xylS = rs('xylem', pal.oxyStroke, 1.6);
      d.path(
        `M ${pt(-6, -26)} L ${pt(6, -26)} L ${pt(6, -6)} L ${pt(26, -6)} L ${pt(26, 6)} L ${pt(6, 6)} L ${pt(6, 26)} L ${pt(-6, 26)} L ${pt(-6, 6)} L ${pt(-26, 6)} L ${pt(-26, -6)} L ${pt(-6, -6)} Z`,
        { fill: pal.oxyLight, ...xylS }
      );

      // Phloem clusters nestled between xylem arms
      const phlS = rs('phloem', pal.deoxyStroke, 1.3);
      for (const [px, py] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) {
        d.circle(...p(px, py), 6.5 * s, { fill: pal.deoxyLight, ...phlS });
      }

      drawTextbookCallout(d, ...p(-116, -32), cx - 118 * s, cx - 126 * s, p(0, -68)[1], 'Root hair', { show: showLabels, color: pal.plantWallStroke });
      drawTextbookCallout(d, ...p(-88, 22), cx - 118 * s, cx - 126 * s, p(0, -24)[1], 'Epidermis', { show: showLabels, color: pal.plantWallStroke });
      drawTextbookCallout(d, ...p(-62, 0), cx - 118 * s, cx - 126 * s, p(0, 18)[1], 'Cortex (Parenchyma)', { show: showLabels, color: pal.plantMembraneStroke });
      drawTextbookCallout(d, ...p(-39, 10), cx - 118 * s, cx - 126 * s, p(0, 62)[1], 'Endodermis', { show: showLabels, color: pal.conductionColor, sublabel: 'Casparian strip' });

      drawTextbookCallout(d, ...p(32, -8), cx + 118 * s, cx + 126 * s, p(0, -56)[1], 'Pericycle', { show: showLabels, color: pal.plantWallStroke });
      drawTextbookCallout(d, ...p(16, -16), cx + 118 * s, cx + 126 * s, p(0, -14)[1], 'Phloem', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(16, 0), cx + 118 * s, cx + 126 * s, p(0, 28)[1], 'Xylem (star stele)', { show: showLabels, color: pal.oxyMid });

      renderCustomBioLabels(d, opts, pal, anchors, cx, s);
    } else if (kind === 'animal-cell') {
      drawFigureHeader(d, opts.title ?? 'Eukaryotic Animal Cell Ultrastructure', 'Plasma Membrane, Nucleus, Rough ER, Golgi Apparatus, Centrioles, Lysosomes & Mitochondria');
      drawAnimalCellInterior(d, opts, pal, 0, 1, p, s, showLabels);
      const anchors: Record<string, [number, number]> = {
        'plasma-membrane': p(-88, -14),
        nucleus: p(-8, -8),
        'rough-er': p(-44, -6),
        lysosome: p(-52, 34),
        mitochondrion: p(-28, 48),
        centrioles: p(42, -38),
        golgi: p(48, 14),
      };
      renderCustomBioLabels(d, opts, pal, anchors, cx, s);
    } else if (kind === 'cell-comparison' || kind === 'plant-vs-animal') {
      drawFigureHeader(d, opts.title ?? 'Plant Cell vs. Animal Cell Comparison', 'Shared Eukaryotic Organelles vs. Specialized Plant (Cell Wall, Chloroplasts, Vacuole) & Animal (Centrioles, Lysosomes) Structures');
      drawPlantCellInterior(d, opts, pal, -126, 0.78, p, s, false);
      drawAnimalCellInterior(d, opts, pal, 126, 0.78, p, s, false);

      d.line(...p(0, -76), ...p(0, 74), { stroke: pal.silhouetteStroke, strokeWidth: 1.2, dash: '4 4' });
      d.text(...p(-126, -78), 'Plant Cell', { fontSize: 11.5 * s, weight: 700, fill: pal.plantWallStroke });
      d.text(...p(126, -78), 'Animal Cell', { fontSize: 11.5 * s, weight: 700, fill: pal.deoxyMid });

      if (showLabels) {
        d.text(...p(-126, 84), 'Cell Wall · Chloroplasts · Central Vacuole', { fontSize: 9.2 * s, fill: pal.plantMembraneStroke, weight: 600 });
        d.text(...p(126, 84), 'Flexible Membrane · Centrioles · Lysosomes', { fontSize: 9.2 * s, fill: pal.deoxyMid, weight: 600 });
        d.text(...p(0, 102), 'Shared: Nucleus, ER, Golgi Apparatus, Mitochondria, Ribosomes', { fontSize: 9.2 * s, fill: pal.inkMuted, italic: true });
      }
    } else {
      drawFigureHeader(d, opts.title ?? 'Eukaryotic Plant Cell Ultrastructure', 'Cell Wall, Plasmodesmata, Central Vacuole, Nucleus, ER, Golgi & Chloroplasts');
      drawPlantCellInterior(d, opts, pal, 0, 1, p, s, showLabels);
      const anchors: Record<string, [number, number]> = {
        'cell-wall': p(-104, -32),
        chloroplast: p(-58, -50),
        vacuole: p(-44, 8),
        mitochondrion: p(-56, 54),
        nucleus: p(68, -24),
        'rough-er': p(20, -22),
        golgi: p(46, 36),
      };
      renderCustomBioLabels(d, opts, pal, anchors, cx, s);
    }
  });
}
