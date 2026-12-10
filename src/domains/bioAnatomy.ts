import type { AkshaDiagram } from '../core/canvas.js';
import {
  addLinearGradient,
  addLinePattern,
  addRadialGradient,
  drawFigureHeader,
  drawTextbookCallout,
} from '../core/svgDefs.js';
import { ANATOMY_MANIFEST } from './anatomy/manifest.js';
import { renderAnatomyEntry } from './anatomy/renderer.js';
import {
  getBioPalette,
  renderCustomBioLabels,
  resolveRegionStyle,
  shouldShowDefaultLabels,
  type AnatomyLabelSpec,
  type AnatomyOptions,
} from './bioTheme.js';

export type { AnatomyLabelSpec, AnatomyOptions };

export interface ReproductiveOptions extends AnatomyOptions {
  type?: 'female' | 'male';
}

export interface PlantDiagramOptions extends AnatomyOptions {
  type?:
    | 'cell'
    | 'animal-cell'
    | 'cell-comparison'
    | 'plant-vs-animal'
    | 'leaf'
    | 'flower'
    | 'root'
    | 'photosynthesis';
}

function makeTransform(d: AkshaDiagram, opts: AnatomyOptions, baseCy = 0.54) {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * baseCy;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 335);
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];
  const pt = (dx: number, dy: number): string => {
    const [x, y] = p(dx, dy);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  return { cx, cy, s, p, pt, showLabels: shouldShowDefaultLabels(opts) };
}

/**
 * Medical-atlas Human Heart supporting:
 * - 4-chamber coronal cross-section (`chambers: true` / `view: 'cross-section'`, default)
 * - External anterior surface view (`chambers: false` / `view: 'external'`) showing coronary arteries & cardiac veins
 * - Posterior view (`view: 'posterior'`), Heart Valves (`view: 'valves'`), & Conduction (`view: 'conduction'`)
 */
export function drawHumanHeart(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const view =
    opts.chambers === false || opts.view === 'external'
      ? 'external'
      : opts.view ?? 'cross-section';
  renderAnatomyEntry(d, ANATOMY_MANIFEST['human-heart'], { ...opts, view });
}

/**
 * Medical-atlas illustration of the Human Respiratory System:
 * Upper Airway, Pharynx, Larynx, Trachea, Bronchial tree, Alveoli, and Pulmonary Gas Exchange.
 */
export function drawRespiratorySystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  renderAnatomyEntry(d, ANATOMY_MANIFEST['human-respiratory-system'], opts);
}

/**
 * Medical-atlas Human Digestive System (Alimentary Canal & Accessory Glands).
 */
export function drawDigestiveSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  renderAnatomyEntry(d, ANATOMY_MANIFEST['human-digestive-system'], opts);
}

/**
 * Medical-atlas Human Brain supporting:
 * - Mid-Sagittal Cross Section (`view: 'sagittal'`, default)
 * - Lateral Cortical Lobes (`view: 'lobes'`) highlighting Frontal, Parietal, Temporal, Occipital lobes, Cerebellum & Brainstem
 * - Lateral & Superior Servier vector atlas views (`view: 'lateral' | 'superior'`)
 */
export function drawHumanBrain(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  if (opts.view === 'lateral' || opts.view === 'superior') {
    renderAnatomyEntry(d, ANATOMY_MANIFEST['human-brain'], opts);
    return;
  }

  const { cx, s, p, pt, showLabels } = makeTransform(d, opts, 0.55);
  const pal = getBioPalette(d);
  const themeKey = d.theme.name;
  const isLobes = opts.view === 'lobes' || opts.view === 'external';

  const skullGrad = addLinearGradient(d, `brain-skull-${themeKey}`, [
    { offset: '0%', color: pal.skullLight },
    { offset: '50%', color: pal.skullMid },
    { offset: '100%', color: pal.skullDark },
  ]);
  const cortexGrad = addLinearGradient(d, `brain-cortex-${themeKey}`, [
    { offset: '0%', color: pal.cortexLight },
    { offset: '55%', color: pal.cortexMid },
    { offset: '100%', color: pal.cortexDark },
  ]);
  const callosumGrad = addLinearGradient(d, `brain-callosum-${themeKey}`, [
    { offset: '0%', color: pal.csfFill },
    { offset: '100%', color: pal.boneMid },
  ]);
  const cerebGrad = addRadialGradient(d, `brain-cereb-${themeKey}`, [
    { offset: '0%', color: pal.cortexMid },
    { offset: '100%', color: pal.cortexDark },
  ]);
  const stemGrad = addLinearGradient(d, `brain-stem-${themeKey}`, [
    { offset: '0%', color: pal.boneLight },
    { offset: '100%', color: pal.boneMid },
  ]);

  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const anchors: Record<string, [number, number]> = isLobes
    ? {
        'frontal-lobe': p(44, -42),
        'parietal-lobe': p(-24, -66),
        'occipital-lobe': p(-76, -12),
        'temporal-lobe': p(10, 12),
        cerebellum: p(-46, 52),
        pons: p(6, 44),
        medulla: p(-4, 84),
        brainstem: p(0, 66),
      }
    : {
        'parieto-occipital': p(-46, -66),
        pineal: p(-20, 4),
        aqueduct: p(-12, 26),
        cerebellum: p(-52, 48),
        medulla: p(-6, 78),
        'central-sulcus': p(-4, -76),
        'corpus-callosum': p(18, -32),
        thalamus: p(2, 0),
        pituitary: p(22, 29),
        pons: p(14, 38),
      };

  d.group({ className: `ad-bio-brain ad-bio-brain-${isLobes ? 'lobes' : 'sagittal'}` }, () => {
    if (isLobes) {
      drawFigureHeader(d, opts.title ?? 'Human Brain (Lateral Cortical Lobes)', 'Frontal, Parietal, Temporal & Occipital Lobes, Cerebellum & Brainstem');

      const frontS = rs('frontal-lobe', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-4, -96)} C ${pt(34, -98)}, ${pt(88, -68)}, ${pt(92, -16)} C ${pt(92, 12)}, ${pt(66, 20)}, ${pt(24, 10)} C ${pt(4, 4)}, ${pt(-10, -28)}, ${pt(-4, -96)} Z`,
        { fill: pal.deoxyLight, opacity: 0.34 * frontS.opacity, stroke: frontS.stroke, strokeWidth: frontS.strokeWidth }
      );
      const parS = rs('parietal-lobe', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-4, -96)} C ${pt(-46, -94)}, ${pt(-78, -68)}, ${pt(-86, -28)} L ${pt(-48, -14)} C ${pt(-26, -12)}, ${pt(-8, -12)}, ${pt(-2, -30)} Z`,
        { fill: pal.conductionColor, opacity: 0.32 * parS.opacity, stroke: parS.stroke, strokeWidth: parS.strokeWidth }
      );
      const occS = rs('occipital-lobe', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-86, -28)} C ${pt(-96, 2)}, ${pt(-88, 30)}, ${pt(-62, 32)} L ${pt(-40, 18)} L ${pt(-48, -14)} Z`,
        { fill: pal.lymphNode, opacity: 0.34 * occS.opacity, stroke: occS.stroke, strokeWidth: occS.strokeWidth }
      );
      const tempS = rs('temporal-lobe', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-48, -14)} C ${pt(-12, -14)}, ${pt(32, -2)}, ${pt(54, 14)} C ${pt(56, 36)}, ${pt(26, 44)}, ${pt(-14, 34)} C ${pt(-36, 28)}, ${pt(-52, 14)}, ${pt(-48, -14)} Z`,
        { fill: pal.myoMid, opacity: 0.44 * tempS.opacity, stroke: tempS.stroke, strokeWidth: tempS.strokeWidth }
      );

      d.path(`M ${pt(-4, -96)} Q ${pt(-6, -48)}, ${pt(-2, -12)}`, { stroke: pal.ink, strokeWidth: 2.2 * s, fill: 'none' });
      d.path(`M ${pt(-48, -14)} Q ${pt(14, -4)}, ${pt(54, 14)}`, { stroke: pal.ink, strokeWidth: 2.2 * s, fill: 'none' });
      for (const sPath of [
        `M ${pt(22, -82)} Q ${pt(36, -64)}, ${pt(20, -48)}`,
        `M ${pt(56, -54)} Q ${pt(68, -32)}, ${pt(48, -18)}`,
        `M ${pt(-44, -76)} Q ${pt(-32, -54)}, ${pt(-52, -40)}`,
        `M ${pt(-28, 8)} Q ${pt(6, 16)}, ${pt(38, 22)}`,
      ]) {
        d.path(sPath, { stroke: pal.sulcusStroke, strokeWidth: 1.3, fill: 'none', opacity: 0.78 });
      }

      const cerS = rs('cerebellum', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-18, 26)} C ${pt(-44, 22)}, ${pt(-78, 32)}, ${pt(-74, 58)} C ${pt(-68, 78)}, ${pt(-34, 80)}, ${pt(-16, 62)} Z`,
        { fill: cerebGrad, ...cerS }
      );
      for (let f = 0; f < 6; f++) {
        const fy = 34 + f * 6.5;
        d.path(`M ${pt(-66, fy)} Q ${pt(-44, fy + 2)}, ${pt(-22, fy)}`, { stroke: pal.sulcusStroke, strokeWidth: 0.9, fill: 'none', opacity: 0.65 * cerS.opacity });
      }
      const stemS = rs('brainstem', pal.sulcusStroke, 1.5);
      d.path(`M ${pt(-14, 24)} L ${pt(12, 26)} C ${pt(18, 38)}, ${pt(16, 52)}, ${pt(6, 58)} L ${pt(4, 100)} L ${pt(-10, 100)} L ${pt(-14, 56)} Z`, {
        fill: stemGrad,
        ...stemS,
      });

      drawTextbookCallout(d, ...p(-32, -64), cx - 104 * s, cx - 114 * s, p(0, -76)[1], 'Parietal lobe', { show: showLabels, color: pal.conductionColor });
      drawTextbookCallout(d, ...p(-74, 2), cx - 104 * s, cx - 114 * s, p(0, -14)[1], 'Occipital lobe', { show: showLabels, color: pal.lymphMain });
      drawTextbookCallout(d, ...p(-48, 52), cx - 104 * s, cx - 114 * s, p(0, 48)[1], 'Cerebellum', { show: showLabels, color: pal.sulcusStroke });
      drawTextbookCallout(d, ...p(-4, 82), cx - 104 * s, cx - 114 * s, p(0, 86)[1], 'Medulla oblongata', { show: showLabels, color: pal.inkMuted });

      drawTextbookCallout(d, ...p(44, -44), cx + 104 * s, cx + 114 * s, p(0, -64)[1], 'Frontal lobe', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(-2, -52), cx + 104 * s, cx + 114 * s, p(0, -24)[1], 'Central sulcus', { show: showLabels, color: pal.inkMuted });
      drawTextbookCallout(d, ...p(14, 16), cx + 104 * s, cx + 114 * s, p(0, 18)[1], 'Temporal lobe', { show: showLabels, color: pal.oxyMid, sublabel: 'lateral sulcus' });
      drawTextbookCallout(d, ...p(8, 44), cx + 104 * s, cx + 114 * s, p(0, 62)[1], 'Pons & Brainstem', { show: showLabels, color: pal.inkMuted });
    } else {
      drawFigureHeader(d, opts.title ?? 'Human Brain (Mid-Sagittal Cross Section)', 'Cranial Vault, Cerebral Gyri/Sulci, Ventricular System, Brainstem & Arbor Vitae');

      d.path(
        `M ${pt(-98, 20)} C ${pt(-108, -28)}, ${pt(-94, -76)}, ${pt(-54, -98)} C ${pt(-18, -114)}, ${pt(28, -114)}, ${pt(64, -94)} C ${pt(98, -74)}, ${pt(108, -24)}, ${pt(98, 22)} L ${pt(88, 22)} C ${pt(97, -20)}, ${pt(88, -66)}, ${pt(56, -84)} C ${pt(24, -102)}, ${pt(-18, -102)}, ${pt(-50, -86)} C ${pt(-84, -68)}, ${pt(-96, -24)}, ${pt(-88, 16)} Z`,
        { fill: skullGrad, stroke: pal.boneStroke, strokeWidth: 1.3 }
      );
      d.ellipse(...p(92, -6), 4.5 * s, 9 * s, { fill: pal.myoMid, stroke: pal.boneStroke, strokeWidth: 1 });
      d.path(
        `M ${pt(-88, 14)} C ${pt(-96, -24)}, ${pt(-84, -66)}, ${pt(-50, -86)} C ${pt(-18, -102)}, ${pt(24, -102)}, ${pt(56, -84)} C ${pt(88, -66)}, ${pt(96, -22)}, ${pt(88, 16)}`,
        { fill: 'none', stroke: pal.csfStroke, strokeWidth: 2.2 * s, opacity: 0.7 }
      );

      const cortexS = rs('cerebral-cortex', pal.sulcusStroke, 1.7);
      d.path(
        `M ${pt(-86, 12)} C ${pt(-94, -22)}, ${pt(-82, -64)}, ${pt(-48, -84)} C ${pt(-18, -100)}, ${pt(24, -100)}, ${pt(56, -82)} C ${pt(86, -64)}, ${pt(95, -20)}, ${pt(86, 16)} C ${pt(74, 24)}, ${pt(46, 22)}, ${pt(22, 16)} L ${pt(-16, 16)} Q ${pt(-52, 22)}, ${pt(-86, 12)} Z`,
        { fill: cortexGrad, ...cortexS }
      );

      const sulci = [
        `M ${pt(-58, -4)} C ${pt(-52, -48)}, ${pt(14, -62)}, ${pt(58, -18)} C ${pt(66, -8)}, ${pt(58, 8)}, ${pt(42, 8)}`,
        `M ${pt(-4, -96)} C ${pt(-10, -76)}, ${pt(-2, -66)}, ${pt(-8, -50)}`,
        `M ${pt(-46, -82)} C ${pt(-36, -64)}, ${pt(-40, -52)}, ${pt(-28, -42)}`,
        `M ${pt(-74, -44)} C ${pt(-58, -36)}, ${pt(-62, -56)}, ${pt(-46, -54)}`,
        `M ${pt(-82, -16)} C ${pt(-66, -18)}, ${pt(-64, -32)}, ${pt(-48, -28)}`,
        `M ${pt(-64, 12)} C ${pt(-56, -2)}, ${pt(-44, 6)}, ${pt(-36, -8)}`,
        `M ${pt(-28, -90)} C ${pt(-22, -74)}, ${pt(-32, -66)}, ${pt(-22, -54)}`,
        `M ${pt(16, -96)} C ${pt(10, -76)}, ${pt(24, -70)}, ${pt(16, -52)}`,
        `M ${pt(40, -88)} C ${pt(30, -68)}, ${pt(46, -60)}, ${pt(34, -44)}`,
        `M ${pt(64, -70)} C ${pt(48, -58)}, ${pt(58, -44)}, ${pt(44, -36)}`,
        `M ${pt(80, -44)} C ${pt(62, -40)}, ${pt(68, -24)}, ${pt(52, -22)}`,
        `M ${pt(86, -14)} C ${pt(68, -14)}, ${pt(70, 2)}, ${pt(56, 2)}`,
        `M ${pt(74, 14)} C ${pt(62, 6)}, ${pt(50, 14)}, ${pt(38, 6)}`,
        `M ${pt(-58, -70)} Q ${pt(-50, -62)}, ${pt(-56, -54)}`,
        `M ${pt(4, -78)} Q ${pt(14, -70)}, ${pt(4, -62)}`,
        `M ${pt(52, -78)} Q ${pt(46, -68)}, ${pt(56, -62)}`,
        `M ${pt(76, -28)} Q ${pt(68, -22)}, ${pt(74, -14)}`,
      ];
      for (const sPath of sulci) {
        d.path(sPath, { stroke: pal.boneLight, strokeWidth: 3.1 * s, fill: 'none', opacity: 0.35 * cortexS.opacity });
        d.path(sPath, { stroke: pal.sulcusStroke, strokeWidth: 1.35, fill: 'none', opacity: 0.88 * cortexS.opacity });
      }

      d.path(
        `M ${pt(-26, -12)} C ${pt(-16, -34)}, ${pt(24, -36)}, ${pt(34, -14)} C ${pt(22, -6)}, ${pt(-10, -6)}, ${pt(-26, -12)} Z`,
        { fill: pal.csfFill, stroke: pal.csfStroke, strokeWidth: 1.1 }
      );

      const ccS = rs('corpus-callosum', pal.boneStroke, 1.3);
      d.path(
        `M ${pt(-40, -10)} C ${pt(-34, -38)}, ${pt(14, -48)}, ${pt(46, -18)} C ${pt(50, -10)}, ${pt(42, -4)}, ${pt(34, -10)} C ${pt(12, -34)}, ${pt(-22, -28)}, ${pt(-28, -8)} C ${pt(-32, -3)}, ${pt(-40, -4)}, ${pt(-40, -10)} Z`,
        { fill: callosumGrad, ...ccS }
      );

      d.path(`M ${pt(-24, -8)} Q ${pt(0, -24)}, ${pt(22, -6)}`, { stroke: pal.lymphNode, strokeWidth: 3.4 * s, fill: 'none' });
      d.path(`M ${pt(-24, -8)} Q ${pt(0, -24)}, ${pt(22, -6)}`, { stroke: pal.lymphStroke, strokeWidth: 0.9, fill: 'none' });
      d.path(`M ${pt(-20, -4)} Q ${pt(0, -14)}, ${pt(12, -6)}`, { stroke: pal.oxyMid, strokeWidth: 1.5, dash: '2 1.5', fill: 'none' });

      const thalS = rs('thalamus', pal.sulcusStroke, 1.2);
      d.ellipse(...p(0, 0), 17 * s, 11 * s, { fill: pal.cortexLight, ...thalS });
      d.circle(...p(1, -1), 3 * s, { fill: pal.cortexDark, stroke: pal.sulcusStroke, strokeWidth: 0.8, opacity: thalS.opacity });

      const pinS = rs('pineal', pal.conductionColor, 1);
      d.ellipse(...p(-20, 4), 4.2 * s, 3 * s, { fill: pal.nerveLight, ...pinS });

      d.circle(...p(12, 16), 3.2 * s, { fill: pal.cortexLight, stroke: pal.sulcusStroke, strokeWidth: 0.9 });
      d.ellipse(...p(26, 14), 4.5 * s, 2.8 * s, { fill: pal.csfFill, stroke: pal.boneStroke, strokeWidth: 0.9 });
      d.line(...p(18, 12), ...p(22, 26), { stroke: pal.sulcusStroke, strokeWidth: 2 * s });

      const pitS = rs('pituitary', pal.nerveStroke, 1.2);
      d.ellipse(...p(22, 29), 6.2 * s, 4.4 * s, { fill: pal.nerveMid, ...pitS });

      const stemS = rs('pons', pal.sulcusStroke, 1.5);
      d.path(
        `M ${pt(-16, 10)} L ${pt(10, 12)} C ${pt(18, 22)}, ${pt(20, 42)}, ${pt(8, 52)} L ${pt(4, 102)} L ${pt(-10, 102)} L ${pt(-12, 54)} L ${pt(-16, 26)} Z`,
        { fill: stemGrad, ...stemS }
      );
      d.path(`M ${pt(6, 18)} C ${pt(22, 24)}, ${pt(22, 46)}, ${pt(6, 52)}`, {
        fill: pal.boneLight,
        stroke: pal.sulcusStroke,
        strokeWidth: 1.3,
        opacity: stemS.opacity,
      });
      d.path(`M ${pt(-12, 12)} L ${pt(-10, 36)} L ${pt(-19, 44)} L ${pt(-10, 56)}`, {
        fill: pal.csfFill,
        stroke: pal.csfStroke,
        strokeWidth: 1.2,
      });

      const cerS = rs('cerebellum', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-18, 22)} C ${pt(-44, 14)}, ${pt(-78, 26)}, ${pt(-76, 54)} C ${pt(-74, 78)}, ${pt(-36, 84)}, ${pt(-16, 66)} C ${pt(-12, 52)}, ${pt(-12, 34)}, ${pt(-18, 22)} Z`,
        { fill: cerebGrad, ...cerS }
      );
      for (let f = 0; f < 8; f++) {
        const fy = 26 + f * 6.8;
        d.path(`M ${pt(-70 + Math.abs(f - 3.5) * 3, fy)} Q ${pt(-44, fy + 3)}, ${pt(-20, fy)}`, {
          stroke: pal.sulcusStroke,
          strokeWidth: 0.85,
          opacity: 0.65 * cerS.opacity,
          fill: 'none',
        });
      }
      for (const aPath of [
        `M ${pt(-16, 44)} L ${pt(-54, 44)}`,
        `M ${pt(-26, 44)} L ${pt(-40, 26)}`,
        `M ${pt(-36, 44)} L ${pt(-58, 30)}`,
        `M ${pt(-46, 44)} L ${pt(-64, 42)}`,
        `M ${pt(-32, 44)} L ${pt(-46, 68)}`,
        `M ${pt(-44, 44)} L ${pt(-62, 60)}`,
      ]) {
        d.path(aPath, { stroke: pal.boneLight, strokeWidth: 2.1 * s, fill: 'none', opacity: 0.92 * cerS.opacity });
      }

      drawTextbookCallout(d, ...p(-46, -66), cx - 104 * s, cx - 114 * s, p(0, -78)[1], 'Parieto-occipital sulcus', { show: showLabels, color: pal.sulcusStroke });
      drawTextbookCallout(d, ...p(-20, 4), cx - 104 * s, cx - 114 * s, p(0, -44)[1], 'Pineal gland', { show: showLabels, color: pal.conductionColor });
      drawTextbookCallout(d, ...p(-12, 26), cx - 104 * s, cx - 114 * s, p(0, -10)[1], 'Cerebral aqueduct', { show: showLabels, color: pal.csfStroke });
      drawTextbookCallout(d, ...p(-52, 48), cx - 104 * s, cx - 114 * s, p(0, 44)[1], 'Cerebellum', { show: showLabels, color: pal.sulcusStroke, sublabel: 'Arbor vitae & folia' });
      drawTextbookCallout(d, ...p(-6, 78), cx - 104 * s, cx - 114 * s, p(0, 84)[1], 'Medulla oblongata', { show: showLabels, color: pal.inkMuted });

      drawTextbookCallout(d, ...p(-4, -76), cx + 104 * s, cx + 114 * s, p(0, -86)[1], 'Central sulcus & Gyri', { show: showLabels, color: pal.sulcusStroke });
      drawTextbookCallout(d, ...p(18, -32), cx + 104 * s, cx + 114 * s, p(0, -52)[1], 'Corpus callosum & Fornix', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(2, 0), cx + 104 * s, cx + 114 * s, p(0, -18)[1], 'Thalamus & 3rd ventricle', { show: showLabels, color: pal.sulcusStroke });
      drawTextbookCallout(d, ...p(22, 29), cx + 104 * s, cx + 114 * s, p(0, 20)[1], 'Pituitary gland (Hypophysis)', { show: showLabels, color: pal.nerveStroke });
      drawTextbookCallout(d, ...p(14, 38), cx + 104 * s, cx + 114 * s, p(0, 62)[1], 'Pons', { show: showLabels, color: pal.inkMuted });
    }

    renderCustomBioLabels(d, opts, pal, anchors, cx, s);
  });
}

/**
 * Medical-atlas Male or Female Human Reproductive System anatomical plates.
 */
export function drawReproductiveSystem(d: AkshaDiagram, opts: ReproductiveOptions = {}): void {
  const kind = opts.type ?? 'female';
  if (kind === 'male') {
    renderAnatomyEntry(d, ANATOMY_MANIFEST['male-reproductive-system'], opts);
    return;
  }
  if (opts.view === 'sagittal') {
    renderAnatomyEntry(d, ANATOMY_MANIFEST['female-reproductive-system'], opts);
    return;
  }

  const { cx, s, p, pt, showLabels } = makeTransform(d, opts, 0.55);
  const pal = getBioPalette(d);
  const themeKey = d.theme.name;
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  d.group({ className: `ad-bio-reproductive ad-bio-female` }, () => {
    drawFigureHeader(d, opts.title ?? 'Human Female Reproductive System', 'Coronal Section: Uterine Layers (Perimetrium, Myometrium, Endometrium), Tubes, Fimbriae & Ovaries');

    const myoGrad = addLinearGradient(
      d,
      `rep-f-myo-${themeKey}`,
      [
        { offset: '0%', color: pal.myoLight },
        { offset: '50%', color: pal.myoMid },
        { offset: '100%', color: pal.oxyDark },
      ],
      { x1: '0%', y1: '0%', x2: '100%', y2: '0%' }
    );
    const endoGrad = addLinearGradient(d, `rep-f-endo-${themeKey}`, [
      { offset: '0%', color: pal.oxyMid },
      { offset: '100%', color: pal.cavityRedDark },
    ]);
    const ovaryGrad = addRadialGradient(d, `rep-f-ovary-${themeKey}`, [
      { offset: '0%', color: pal.nerveLight },
      { offset: '65%', color: pal.cortexMid },
      { offset: '100%', color: pal.sulcusStroke },
    ]);

    const anchors: Record<string, [number, number]> = {
      'fallopian-tube': p(-76, -68),
      ovary: p(-68, -16),
      fimbriae: p(88, -10),
      uterus: p(18, 6),
      endometrium: p(10, -24),
      myometrium: p(18, 6),
      cervix: p(-12, 50),
      vagina: p(8, 82),
    };

    const ftS = rs('fallopian-tube', pal.oxyStroke, 9 * s);
    for (const side of [-1, 1]) {
      d.path(
        `M ${pt(side * 28, -42)} C ${pt(side * 48, -46)}, ${pt(side * 66, -78)}, ${pt(side * 86, -68)} C ${pt(side * 102, -58)}, ${pt(side * 108, -32)}, ${pt(side * 96, -12)}`,
        { fill: 'none', ...ftS }
      );
      d.path(
        `M ${pt(side * 28, -42)} C ${pt(side * 48, -46)}, ${pt(side * 66, -78)}, ${pt(side * 86, -68)} C ${pt(side * 102, -58)}, ${pt(side * 108, -32)}, ${pt(side * 96, -12)}`,
        { stroke: pal.myoLight, strokeWidth: 4.5 * s, fill: 'none', opacity: ftS.opacity }
      );
      for (const [fx, fy] of [[86, -6], [92, 0], [80, -2], [96, -2]]) {
        d.path(`M ${pt(side * 96, -16)} Q ${pt(side * (fx + 4), fy - 6)}, ${pt(side * fx, fy)}`, {
          stroke: pal.oxyDark,
          strokeWidth: 2.2 * s,
          fill: 'none',
          opacity: ftS.opacity,
        });
      }
      d.path(`M ${pt(side * 30, -34)} L ${pt(side * 56, -16)}`, { stroke: pal.conductionColor, strokeWidth: 2.6 * s });
    }

    const utS = rs('uterus', pal.oxyStroke, 1.6);
    d.path(
      `M ${pt(-32, -46)} C ${pt(-14, -66)}, ${pt(14, -66)}, ${pt(32, -46)} C ${pt(38, -22)}, ${pt(24, 4)}, ${pt(16, 26)} C ${pt(20, 38)}, ${pt(14, 50)}, ${pt(8, 52)} L ${pt(-8, 52)} C ${pt(-14, 50)}, ${pt(-20, 38)}, ${pt(-16, 26)} C ${pt(-24, 4)}, ${pt(-38, -22)}, ${pt(-32, -46)} Z`,
      { fill: myoGrad, ...utS }
    );
    const endoS = rs('endometrium', pal.oxyDark, 1.1);
    d.path(
      `M ${pt(-20, -40)} Q ${pt(0, -48)}, ${pt(20, -40)} L ${pt(4, 18)} L ${pt(3.5, 52)} L ${pt(-3.5, 52)} L ${pt(-4, 18)} Z`,
      { fill: endoGrad, ...endoS }
    );

    const vagS = rs('vagina', pal.oxyStroke, 1.5);
    d.path(
      `M ${pt(-10, 52)} C ${pt(-22, 58)}, ${pt(-16, 86)}, ${pt(-10, 108)} L ${pt(10, 108)} C ${pt(16, 86)}, ${pt(22, 58)}, ${pt(10, 52)} Z`,
      { fill: myoGrad, ...vagS }
    );
    d.path(`M ${pt(-8, 54)} L ${pt(-6, 108)} L ${pt(6, 108)} L ${pt(8, 54)} Z`, { fill: endoGrad, stroke: 'none', opacity: vagS.opacity });
    for (let ry = 60; ry <= 102; ry += 6) {
      d.path(`M ${pt(-6, ry)} Q ${pt(0, ry + 2)}, ${pt(6, ry)}`, { stroke: pal.myoLight, strokeWidth: 0.9, opacity: 0.55 * vagS.opacity, fill: 'none' });
    }

    const ovS = rs('ovary', pal.sulcusStroke, 1.3);
    for (const side of [-1, 1]) {
      d.ellipse(...p(side * 68, -14), 17 * s, 11 * s, {
        fill: ovaryGrad,
        ...ovS,
      });
    }

    drawTextbookCallout(d, ...p(-76, -68), cx - 102 * s, cx - 114 * s, p(0, -72)[1], 'Fallopian tube', { show: showLabels, color: pal.oxyDark });
    drawTextbookCallout(d, ...p(-68, -16), cx - 102 * s, cx - 114 * s, p(0, -34)[1], 'Ovary', { show: showLabels, color: pal.sulcusStroke });
    drawTextbookCallout(d, ...p(-42, -24), cx - 102 * s, cx - 114 * s, p(0, 6)[1], 'Ovarian ligament', { show: showLabels, color: pal.conductionColor });
    drawTextbookCallout(d, ...p(-3, 34), cx - 102 * s, cx - 114 * s, p(0, 34)[1], 'Cervical canal', { show: showLabels, color: pal.oxyDark });
    drawTextbookCallout(d, ...p(-12, 50), cx - 102 * s, cx - 114 * s, p(0, 58)[1], 'Cervix', { show: showLabels, color: pal.oxyDark });

    drawTextbookCallout(d, ...p(0, -58), cx + 102 * s, cx + 114 * s, p(0, -76)[1], 'Uterine fundus', { show: showLabels, color: pal.oxyDark });
    drawTextbookCallout(d, ...p(88, -10), cx + 102 * s, cx + 114 * s, p(0, -34)[1], 'Fimbriae', { show: showLabels, color: pal.oxyDark });
    drawTextbookCallout(d, ...p(10, -24), cx + 102 * s, cx + 114 * s, p(0, -6)[1], 'Endometrium', { show: showLabels, color: pal.oxyDark });
    drawTextbookCallout(d, ...p(18, 6), cx + 102 * s, cx + 114 * s, p(0, 18)[1], 'Myometrium', { show: showLabels, color: pal.oxyMid });
    drawTextbookCallout(d, ...p(18, 36), cx + 102 * s, cx + 114 * s, p(0, 44)[1], 'Perimetrium', { show: showLabels, color: pal.oxyDark });
    drawTextbookCallout(d, ...p(8, 82), cx + 102 * s, cx + 114 * s, p(0, 82)[1], 'Vagina', { show: showLabels, color: pal.oxyDark });

    renderCustomBioLabels(d, opts, pal, anchors, cx, s);
  });
}

export { addLinePattern };
