import type { AkshaDiagram } from '../core/canvas.js';
import {
  addLinearGradient,
  addLinePattern,
  addRadialGradient,
  drawFigureHeader,
  drawTextbookCallout,
} from '../core/svgDefs.js';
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
 * Full theme adaptation (`light`, `dark`, `blueprint`, `paper`) and declarative `highlight` + custom `labels`.
 */
export function drawHumanHeart(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const { cx, s, p, pt, showLabels } = makeTransform(d, opts, 0.55);
  const pal = getBioPalette(d);
  const isExternal = opts.chambers === false || opts.view === 'external';
  const themeKey = d.theme.name;

  const deoxyGrad = addLinearGradient(d, `heart-deoxy-${themeKey}`, [
    { offset: '0%', color: pal.deoxyLight, opacity: 0.9 },
    { offset: '55%', color: pal.deoxyMid, opacity: 0.88 },
    { offset: '100%', color: pal.deoxyDark, opacity: 0.95 },
  ]);
  const oxyGrad = addLinearGradient(d, `heart-oxy-${themeKey}`, [
    { offset: '0%', color: pal.oxyLight, opacity: 0.92 },
    { offset: '55%', color: pal.oxyMid, opacity: 0.9 },
    { offset: '100%', color: pal.oxyDark, opacity: 0.96 },
  ]);
  const myoGrad = addLinearGradient(
    d,
    `heart-myo-${themeKey}`,
    [
      { offset: '0%', color: pal.myoLight },
      { offset: '50%', color: pal.myoMid },
      { offset: '100%', color: pal.myoDark, opacity: 0.55 },
    ],
    { x1: '0%', y1: '0%', x2: '100%', y2: '100%' }
  );
  const cavityBlue = addRadialGradient(d, `heart-cav-blue-${themeKey}`, [
    { offset: '0%', color: pal.cavityBlueLight, opacity: 0.85 },
    { offset: '100%', color: pal.cavityBlueDark, opacity: 0.96 },
  ]);
  const cavityRed = addRadialGradient(d, `heart-cav-red-${themeKey}`, [
    { offset: '0%', color: pal.cavityRedLight, opacity: 0.85 },
    { offset: '100%', color: pal.cavityRedDark, opacity: 0.96 },
  ]);

  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const anchors: Record<string, [number, number]> = {
    svc: p(-41, -92),
    'superior-vena-cava': p(-41, -92),
    ivc: p(-38, 94),
    'inferior-vena-cava': p(-38, 94),
    aorta: p(18, -88),
    'aortic-arch': p(18, -88),
    'pulmonary-trunk': p(30, -60),
    'pulmonary-artery': p(30, -60),
    'right-atrium': p(-56, -18),
    'right-ventricle': p(-34, 54),
    'left-atrium': p(42, -22),
    'left-ventricle': p(36, 54),
    'tricuspid-valve': p(-35, 16),
    'mitral-valve': p(34, 14),
    'sa-node': p(-56, -32),
    septum: p(6, 78),
    'coronary-arteries': p(4, 24),
  };

  d.group({ className: `ad-bio-heart ad-bio-heart-${isExternal ? 'external' : 'cross-section'}` }, () => {
    drawFigureHeader(
      d,
      opts.title ?? (isExternal ? 'Anterior External View of Human Heart' : 'Coronal Section of Human Heart'),
      isExternal
        ? 'Great Vessels, Auricles & Coronary Arterial/Venous Supply'
        : 'Chambers, Great Vessels, Valves & Conduction System'
    );

    // Superior & Inferior Vena Cava
    const svcS = rs('superior-vena-cava', pal.deoxyStroke, 1.4);
    d.path(`M ${pt(-52, -106)} L ${pt(-30, -106)} L ${pt(-28, -42)} L ${pt(-54, -42)} Z`, {
      fill: deoxyGrad,
      ...svcS,
    });
    d.ellipse(...p(-41, -106), 11 * s, 3.8 * s, {
      fill: pal.cavityBlueLight,
      stroke: pal.deoxyMid,
      strokeWidth: 1.2,
      opacity: svcS.opacity,
    });

    const ivcS = rs('inferior-vena-cava', pal.deoxyStroke, 1.4);
    d.path(`M ${pt(-48, 72)} L ${pt(-28, 72)} L ${pt(-28, 106)} L ${pt(-48, 106)} Z`, {
      fill: deoxyGrad,
      ...ivcS,
    });

    // Pulmonary Veins (entering Left Atrium)
    const pvS = rs('pulmonary-veins', pal.oxyStroke, 1.2);
    for (const [py1, py2] of [[-46, -38], [-24, -18]]) {
      d.path(`M ${pt(54, py1)} L ${pt(86, py1 - 6)} L ${pt(88, py2 - 4)} L ${pt(54, py2)} Z`, {
        fill: oxyGrad,
        ...pvS,
      });
    }

    // Descending Thoracic Aorta & Aortic Arch
    const aortaS = rs('aorta', pal.oxyStroke, 1.5);
    d.path(`M ${pt(-6, 78)} L ${pt(14, 78)} L ${pt(14, 114)} L ${pt(-6, 114)} Z`, {
      fill: oxyGrad,
      ...aortaS,
    });
    d.path(
      `M ${pt(-8, -32)} C ${pt(-12, -88)}, ${pt(24, -104)}, ${pt(50, -64)} L ${pt(34, -52)} C ${pt(18, -80)}, ${pt(6, -70)}, ${pt(8, -28)} Z`,
      { fill: oxyGrad, ...aortaS }
    );
    for (const bx of [2, 16, 29]) {
      d.path(`M ${pt(bx, -84)} L ${pt(bx - 3, -108)} L ${pt(bx + 6, -108)} L ${pt(bx + 8, -82)} Z`, {
        fill: oxyGrad,
        ...aortaS,
      });
    }

    // Outer Myocardial Silhouette
    const myoS = rs('myocardium', pal.oxyStroke, 1.9);
    d.path(
      `M ${pt(-52, -46)} C ${pt(-88, -32)}, ${pt(-94, 24)}, ${pt(-64, 68)} C ${pt(-38, 102)}, ${pt(18, 114)}, ${pt(46, 102)} C ${pt(78, 86)}, ${pt(84, 16)}, ${pt(62, -38)} C ${pt(44, -62)}, ${pt(-18, -62)}, ${pt(-52, -46)} Z`,
      { fill: myoGrad, ...myoS }
    );

    if (isExternal) {
      // Right & Left Auricles (pectinate atrial appendages)
      const raExtS = rs('right-atrium', pal.deoxyStroke, 1.4);
      d.path(`M ${pt(-54, -46)} C ${pt(-76, -34)}, ${pt(-78, -6)}, ${pt(-52, 6)} C ${pt(-36, -6)}, ${pt(-36, -32)}, ${pt(-54, -46)} Z`, {
        fill: pal.myoDark,
        ...raExtS,
      });
      const laExtS = rs('left-atrium', pal.oxyStroke, 1.4);
      d.path(`M ${pt(48, -42)} C ${pt(68, -32)}, ${pt(68, -6)}, ${pt(46, 2)} C ${pt(34, -10)}, ${pt(34, -28)}, ${pt(48, -42)} Z`, {
        fill: pal.myoDark,
        ...laExtS,
      });

      // Pulmonary Trunk anteriorly
      const pulmS = rs('pulmonary-trunk', pal.deoxyStroke, 1.4);
      d.path(
        `M ${pt(-18, 18)} C ${pt(-22, -26)}, ${pt(-12, -62)}, ${pt(6, -68)} L ${pt(46, -68)} L ${pt(46, -53)} L ${pt(10, -52)} C ${pt(-2, -46)}, ${pt(-4, -14)}, ${pt(-4, 18)} Z`,
        { fill: deoxyGrad, ...pulmS }
      );
      d.path(`M ${pt(-10, -64)} L ${pt(-58, -68)} L ${pt(-58, -56)} L ${pt(-12, -52)} Z`, {
        fill: deoxyGrad,
        ...pulmS,
      });

      // Epicardial Coronary Sulcus + LAD & Right Coronary Arteries + Cardiac Veins
      const corS = rs('coronary-arteries', pal.oxyMid, 2.4 * s);
      d.path(`M ${pt(-12, -16)} C ${pt(-42, 0)}, ${pt(-56, 36)}, ${pt(-36, 72)}`, { fill: 'none', ...corS });
      d.path(`M ${pt(4, -14)} C ${pt(6, 18)}, ${pt(12, 54)}, ${pt(24, 96)}`, { fill: 'none', ...corS });
      d.path(`M ${pt(6, 12)} C ${pt(32, 24)}, ${pt(52, 46)}, ${pt(56, 74)}`, { fill: 'none', stroke: corS.stroke, strokeWidth: 1.8 * s, opacity: corS.opacity });
      d.path(`M ${pt(10, -10)} C ${pt(14, 22)}, ${pt(18, 56)}, ${pt(28, 92)}`, { fill: 'none', stroke: pal.deoxyMid, strokeWidth: 1.5 * s, opacity: 0.85 });

      drawTextbookCallout(d, ...p(-41, -92), cx - 104 * s, cx - 114 * s, p(0, -92)[1], 'Superior vena cava', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(-62, -20), cx - 104 * s, cx - 114 * s, p(0, -34)[1], 'Right auricle (atrium)', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(-44, 34), cx - 104 * s, cx - 114 * s, p(0, 26)[1], 'Right coronary artery', { show: showLabels, color: pal.oxyMid });
      drawTextbookCallout(d, ...p(-38, 94), cx - 104 * s, cx - 114 * s, p(0, 94)[1], 'Inferior vena cava', { show: showLabels, color: pal.deoxyMid });

      drawTextbookCallout(d, ...p(18, -88), cx + 104 * s, cx + 114 * s, p(0, -90)[1], 'Aortic arch', { show: showLabels, color: pal.oxyMid });
      drawTextbookCallout(d, ...p(26, -60), cx + 104 * s, cx + 114 * s, p(0, -56)[1], 'Pulmonary trunk', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(56, -18), cx + 104 * s, cx + 114 * s, p(0, -14)[1], 'Left auricle', { show: showLabels, color: pal.oxyMid });
      drawTextbookCallout(d, ...p(14, 38), cx + 104 * s, cx + 114 * s, p(0, 38)[1], 'LAD Coronary artery', { show: showLabels, color: pal.oxyMid, sublabel: 'anterior interventricular' });
      drawTextbookCallout(d, ...p(34, 92), cx + 104 * s, cx + 114 * s, p(0, 88)[1], 'Cardiac apex (Left ventricle)', { show: showLabels, color: pal.oxyMid });
    } else {
      // 4-Chamber Cross Section
      const raS = rs('right-atrium', pal.deoxyMid, 1.3);
      d.path(
        `M ${pt(-54, -40)} C ${pt(-76, -28)}, ${pt(-76, 4)}, ${pt(-54, 10)} L ${pt(-18, 8)} C ${pt(-12, -16)}, ${pt(-20, -40)}, ${pt(-54, -40)} Z`,
        { fill: cavityBlue, ...raS }
      );
      const rvS = rs('right-ventricle', pal.deoxyMid, 1.3);
      d.path(
        `M ${pt(-52, 16)} C ${pt(-68, 42)}, ${pt(-48, 76)}, ${pt(-6, 82)} C ${pt(-4, 52)}, ${pt(-6, 28)}, ${pt(-16, 14)} Z`,
        { fill: cavityBlue, ...rvS }
      );
      const laS = rs('left-atrium', pal.oxyDark, 1.3);
      d.path(
        `M ${pt(10, -42)} C ${pt(48, -48)}, ${pt(64, -24)}, ${pt(54, 4)} L ${pt(14, 6)} C ${pt(4, -14)}, ${pt(4, -30)}, ${pt(10, -42)} Z`,
        { fill: cavityRed, ...laS }
      );
      const lvS = rs('left-ventricle', pal.oxyDark, 1.3);
      d.path(
        `M ${pt(14, 14)} L ${pt(52, 12)} C ${pt(60, 48)}, ${pt(44, 84)}, ${pt(28, 92)} C ${pt(14, 72)}, ${pt(8, 38)}, ${pt(14, 14)} Z`,
        { fill: cavityRed, ...lvS }
      );

      // Interventricular Septum
      const sepS = rs('septum', pal.oxyMid, 4.5 * s, 0.45);
      d.path(`M ${pt(-10, -28)} Q ${pt(2, 34)}, ${pt(14, 92)}`, { fill: 'none', ...sepS });

      // Pulmonary Trunk emerging anteriorly & bifurcating
      const pulmS = rs('pulmonary-trunk', pal.deoxyStroke, 1.4);
      d.path(
        `M ${pt(-18, 22)} C ${pt(-22, -26)}, ${pt(-12, -62)}, ${pt(6, -68)} L ${pt(46, -68)} L ${pt(46, -53)} L ${pt(10, -52)} C ${pt(-2, -46)}, ${pt(-4, -14)}, ${pt(-4, 22)} Z`,
        { fill: deoxyGrad, ...pulmS }
      );
      d.path(`M ${pt(-10, -64)} L ${pt(-58, -68)} L ${pt(-58, -56)} L ${pt(-12, -52)} Z`, {
        fill: deoxyGrad,
        ...pulmS,
      });

      // Tricuspid & Mitral Valve leaflets + Chordae Tendineae
      const drawValve = (id: string, vx: number, vy: number, span: number, depth: number) => {
        const vs = rs(id, pal.boneLight, 2 * s);
        d.path(`M ${pt(vx - span, vy)} Q ${pt(vx - span * 0.35, vy + depth)}, ${pt(vx - 2, vy + depth)}`, {
          fill: 'none',
          ...vs,
        });
        d.path(`M ${pt(vx + span, vy)} Q ${pt(vx + span * 0.35, vy + depth)}, ${pt(vx + 2, vy + depth)}`, {
          fill: 'none',
          ...vs,
        });
        for (const cxOff of [-5, -1, 1, 5]) {
          d.line(...p(vx + cxOff * 0.6, vy + depth), ...p(vx + cxOff * 1.4, vy + depth + 16), {
            stroke: pal.boneLight,
            strokeWidth: 0.9,
            opacity: 0.85 * vs.opacity,
          });
        }
      };
      drawValve('tricuspid-valve', -35, 11, 15, 10);
      drawValve('mitral-valve', 33, 9, 15, 10);

      // Semilunar valve cusps
      d.path(`M ${pt(-15, 10)} Q ${pt(-11, 4)}, ${pt(-7, 10)}`, { stroke: pal.boneLight, strokeWidth: 1.8, fill: 'none' });
      d.path(`M ${pt(0, -18)} Q ${pt(5, -24)}, ${pt(10, -18)}`, { stroke: pal.boneLight, strokeWidth: 1.8, fill: 'none' });

      // Cardiac Conduction System (SA Node -> AV Node -> Bundle of His -> Purkinje)
      const condS = rs('sa-node', pal.conductionColor, 1.6);
      d.path(`M ${pt(-56, -32)} Q ${pt(-38, -16)}, ${pt(-16, -2)} L ${pt(0, 14)} L ${pt(-6, 68)}`, {
        stroke: condS.stroke,
        strokeWidth: 1.6,
        dash: '3 2',
        fill: 'none',
        opacity: condS.opacity,
      });
      d.path(`M ${pt(0, 14)} L ${pt(12, 74)}`, { stroke: condS.stroke, strokeWidth: 1.6, dash: '3 2', fill: 'none', opacity: condS.opacity });
      d.circle(...p(-56, -32), 4.2 * s, { fill: pal.conductionColor, stroke: pal.ink, strokeWidth: 1.1, opacity: condS.opacity });
      d.circle(...p(-16, -2), 3.4 * s, { fill: pal.conductionColor, stroke: pal.ink, strokeWidth: 1.0, opacity: condS.opacity });

      drawTextbookCallout(d, ...p(-41, -92), cx - 104 * s, cx - 114 * s, p(0, -92)[1], 'Superior vena cava', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(-56, -32), cx - 104 * s, cx - 114 * s, p(0, -44)[1], 'SA node & Right atrium', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(-35, 16), cx - 104 * s, cx - 114 * s, p(0, 10)[1], 'Tricuspid valve', { show: showLabels, color: pal.deoxyMid, sublabel: 'chordae tendineae' });
      drawTextbookCallout(d, ...p(-34, 54), cx - 104 * s, cx - 114 * s, p(0, 56)[1], 'Right ventricle', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(-38, 94), cx - 104 * s, cx - 114 * s, p(0, 96)[1], 'Inferior vena cava', { show: showLabels, color: pal.deoxyMid });

      drawTextbookCallout(d, ...p(18, -88), cx + 104 * s, cx + 114 * s, p(0, -90)[1], 'Aorta (Aortic arch)', { show: showLabels, color: pal.oxyMid });
      drawTextbookCallout(d, ...p(30, -60), cx + 104 * s, cx + 114 * s, p(0, -56)[1], 'Pulmonary artery', { show: showLabels, color: pal.deoxyMid });
      drawTextbookCallout(d, ...p(42, -22), cx + 104 * s, cx + 114 * s, p(0, -18)[1], 'Left atrium', { show: showLabels, color: pal.oxyMid, sublabel: 'pulmonary veins' });
      drawTextbookCallout(d, ...p(34, 14), cx + 104 * s, cx + 114 * s, p(0, 18)[1], 'Mitral (bicuspid) valve', { show: showLabels, color: pal.oxyMid });
      drawTextbookCallout(d, ...p(36, 54), cx + 104 * s, cx + 114 * s, p(0, 54)[1], 'Left ventricle', { show: showLabels, color: pal.oxyMid, sublabel: 'thick myocardium' });
      drawTextbookCallout(d, ...p(6, 78), cx + 104 * s, cx + 114 * s, p(0, 92)[1], 'Interventricular septum', { show: showLabels, color: pal.oxyDark });
    }

    renderCustomBioLabels(d, opts, pal, anchors, cx, s);
  });
}

/**
 * Medical-atlas illustration of the Human Respiratory System:
 * Pharynx, Larynx, Trachea with C-shaped hyaline cartilage rings, Carina,
 * Right (3 lobes) & Left (2 lobes + cardiac notch) Lungs, Bronchial tree, Alveoli, and Diaphragm.
 */
export function drawRespiratorySystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const { cx, s, p, pt, showLabels } = makeTransform(d, opts, 0.55);
  const pal = getBioPalette(d);
  const themeKey = d.theme.name;

  const lungGrad = addLinearGradient(d, `resp-lung-${themeKey}`, [
    { offset: '0%', color: pal.myoLight, opacity: 0.9 },
    { offset: '60%', color: pal.myoMid, opacity: 0.85 },
    { offset: '100%', color: pal.oxyLight, opacity: 0.9 },
  ]);
  const cartGrad = addLinearGradient(
    d,
    `resp-cart-${themeKey}`,
    [
      { offset: '0%', color: pal.boneMid },
      { offset: '50%', color: pal.boneLight },
      { offset: '100%', color: pal.boneDark },
    ],
    { x1: '0%', y1: '0%', x2: '100%', y2: '0%' }
  );
  const diaphGrad = addLinearGradient(d, `resp-diaph-${themeKey}`, [
    { offset: '0%', color: pal.oxyLight, opacity: 0.78 },
    { offset: '50%', color: pal.oxyMid, opacity: 0.88 },
    { offset: '100%', color: pal.oxyDark, opacity: 0.82 },
  ]);

  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const anchors: Record<string, [number, number]> = {
    pharynx: p(0, -104),
    larynx: p(-11, -84),
    trachea: p(-9, -48),
    carina: p(0, -20),
    bronchi: p(-28, 0),
    'right-lung': p(-56, 20),
    'left-lung': p(64, -12),
    alveoli: p(-68, 64),
    diaphragm: p(48, 76),
  };

  d.group({ className: 'ad-bio-respiratory' }, () => {
    drawFigureHeader(d, opts.title ?? 'Human Respiratory System', 'Upper Airway, Tracheobronchial Tree, Pulmonary Lobes & Diaphragm');

    const phS = rs('pharynx', pal.oxyStroke, 1.4);
    d.path(`M ${pt(-18, -112)} Q ${pt(0, -122)}, ${pt(14, -108)} L ${pt(11, -86)} L ${pt(-11, -86)} Z`, {
      fill: pal.silhouetteFill,
      ...phS,
    });

    const larS = rs('larynx', pal.boneStroke, 1.5);
    d.path(`M ${pt(-13, -92)} Q ${pt(0, -98)}, ${pt(13, -92)} L ${pt(10, -76)} Q ${pt(0, -73)}, ${pt(-10, -76)} Z`, {
      fill: cartGrad,
      ...larS,
    });

    // Right Lung (3 lobes)
    const rLungS = rs('right-lung', pal.oxyStroke, 1.8);
    d.path(
      `M ${pt(-14, -36)} C ${pt(-52, -48)}, ${pt(-88, -12)}, ${pt(-94, 42)} C ${pt(-96, 68)}, ${pt(-84, 82)}, ${pt(-66, 78)} C ${pt(-42, 74)}, ${pt(-20, 68)}, ${pt(-14, 54)} C ${pt(-12, 24)}, ${pt(-12, -10)}, ${pt(-14, -36)} Z`,
      { fill: lungGrad, ...rLungS }
    );
    d.path(`M ${pt(-14, 10)} Q ${pt(-52, 8)}, ${pt(-89, 18)}`, { stroke: pal.oxyDark, strokeWidth: 1.2, dash: '4 2', fill: 'none', opacity: rLungS.opacity });
    d.path(`M ${pt(-36, -12)} Q ${pt(-64, 28)}, ${pt(-86, 62)}`, { stroke: pal.oxyDark, strokeWidth: 1.2, dash: '4 2', fill: 'none', opacity: rLungS.opacity });

    // Left Lung (2 lobes + cardiac notch)
    const lLungS = rs('left-lung', pal.oxyStroke, 1.8);
    d.path(
      `M ${pt(14, -36)} C ${pt(52, -48)}, ${pt(88, -12)}, ${pt(94, 42)} C ${pt(96, 68)}, ${pt(84, 82)}, ${pt(64, 78)} C ${pt(44, 74)}, ${pt(32, 66)}, ${pt(28, 46)} C ${pt(24, 34)}, ${pt(16, 26)}, ${pt(14, 12)} C ${pt(12, -8)}, ${pt(12, -22)}, ${pt(14, -36)} Z`,
      { fill: lungGrad, ...lLungS }
    );
    d.path(`M ${pt(36, -16)} Q ${pt(64, 24)}, ${pt(86, 58)}`, { stroke: pal.oxyDark, strokeWidth: 1.2, dash: '4 2', fill: 'none', opacity: lLungS.opacity });

    // Trachea
    const trachS = rs('trachea', pal.boneStroke, 1.5);
    d.path(`M ${pt(-9, -76)} L ${pt(-9, -22)} L ${pt(9, -22)} L ${pt(9, -76)} Z`, {
      fill: cartGrad,
      ...trachS,
    });
    for (let i = 0; i < 8; i++) {
      const ry = -72 + i * 6.5;
      d.path(`M ${pt(-9, ry)} Q ${pt(0, ry + 2.4)}, ${pt(9, ry)}`, {
        stroke: pal.boneStroke,
        strokeWidth: 1.4,
        fill: 'none',
        opacity: trachS.opacity,
      });
    }

    // Bronchial Tree
    const bronS = rs('bronchi', pal.oxyDark, 5.5 * s);
    d.path(`M ${pt(-6, -24)} Q ${pt(-18, -10)}, ${pt(-36, 4)}`, { fill: 'none', ...bronS });
    d.path(`M ${pt(6, -24)} Q ${pt(18, -10)}, ${pt(36, 4)}`, { fill: 'none', ...bronS });

    for (const [bx, by, tx, ty, w] of [
      [-36, 4, -56, -18, 2.8],
      [-36, 4, -68, 22, 3.0],
      [-36, 4, -52, 48, 2.8],
      [-68, 22, -82, 42, 1.5],
      [-52, 48, -68, 62, 1.4],
      [-52, 48, -36, 62, 1.4],
      [36, 4, 56, -16, 2.8],
      [36, 4, 68, 20, 3.0],
      [36, 4, 56, 48, 2.8],
      [68, 20, 82, 38, 1.5],
      [56, 48, 72, 62, 1.4],
      [56, 48, 42, 60, 1.4],
    ] as const) {
      d.path(`M ${pt(bx, by)} Q ${pt((bx + tx) / 2, by + 6)}, ${pt(tx, ty)}`, {
        stroke: bronS.stroke,
        strokeWidth: w * s,
        fill: 'none',
        opacity: bronS.opacity,
      });
    }

    // Alveolar Acini
    const alvS = rs('alveoli', pal.oxyStroke, 0.9);
    for (const [ax, ay] of [
      [-82, 44], [-68, 64], [-36, 64],
      [82, 40], [72, 64], [42, 62],
    ]) {
      for (const [ox, oy] of [[0, 0], [-3.5, 3], [3.5, 3], [0, 5.5]]) {
        d.circle(...p(ax + ox, ay + oy), 2.8 * s, { fill: pal.myoLight, ...alvS });
      }
    }

    // Diaphragm Dome
    const diaS = rs('diaphragm', pal.oxyDark, 1.5);
    d.path(
      `M ${pt(-96, 86)} Q ${pt(-52, 62)}, ${pt(0, 72)} Q ${pt(52, 64)}, ${pt(96, 88)} L ${pt(96, 98)} Q ${pt(52, 74)}, ${pt(0, 82)} Q ${pt(-52, 72)}, ${pt(-96, 96)} Z`,
      { fill: diaphGrad, ...diaS }
    );

    drawTextbookCallout(d, ...p(0, -104), cx - 102 * s, cx - 114 * s, p(0, -104)[1], 'Nasal cavity & Pharynx', { show: showLabels, color: pal.inkMuted });
    drawTextbookCallout(d, ...p(-11, -84), cx - 102 * s, cx - 114 * s, p(0, -82)[1], 'Larynx (Thyroid cartilage)', { show: showLabels, color: pal.inkMuted });
    drawTextbookCallout(d, ...p(-9, -48), cx - 102 * s, cx - 114 * s, p(0, -48)[1], 'Trachea', { show: showLabels, color: pal.inkMuted, sublabel: 'hyaline cartilage rings' });
    drawTextbookCallout(d, ...p(-28, 0), cx - 102 * s, cx - 114 * s, p(0, -4)[1], 'Primary bronchus', { show: showLabels, color: pal.oxyMid });
    drawTextbookCallout(d, ...p(-68, 64), cx - 102 * s, cx - 114 * s, p(0, 56)[1], 'Alveoli (Acini)', { show: showLabels, color: pal.oxyMid });

    drawTextbookCallout(d, ...p(0, -20), cx + 102 * s, cx + 114 * s, p(0, -48)[1], 'Carina', { show: showLabels, color: pal.inkMuted });
    drawTextbookCallout(d, ...p(64, -12), cx + 102 * s, cx + 114 * s, p(0, -12)[1], 'Left Lung (Superior lobe)', { show: showLabels, color: pal.oxyMid });
    drawTextbookCallout(d, ...p(68, 20), cx + 102 * s, cx + 114 * s, p(0, 22)[1], 'Secondary bronchioles', { show: showLabels, color: pal.oxyMid });
    drawTextbookCallout(d, ...p(24, 42), cx + 102 * s, cx + 114 * s, p(0, 52)[1], 'Cardiac notch', { show: showLabels, color: pal.oxyMid });
    drawTextbookCallout(d, ...p(48, 76), cx + 102 * s, cx + 114 * s, p(0, 86)[1], 'Diaphragm', { show: showLabels, color: pal.oxyDark });

    renderCustomBioLabels(d, opts, pal, anchors, cx, s);
  });
}

/**
 * Medical-atlas Human Digestive System (Alimentary Canal & Accessory Glands).
 */
export function drawDigestiveSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const { cx, s, p, pt, showLabels } = makeTransform(d, opts, 0.55);
  const pal = getBioPalette(d);
  const themeKey = d.theme.name;

  const liverGrad = addLinearGradient(d, `dig-liver-${themeKey}`, [
    { offset: '0%', color: pal.oxyDark, opacity: 0.92 },
    { offset: '55%', color: pal.muscleDark, opacity: 0.95 },
    { offset: '100%', color: pal.cavityRedDark, opacity: 0.96 },
  ]);
  const stomGrad = addLinearGradient(d, `dig-stom-${themeKey}`, [
    { offset: '0%', color: pal.cortexLight },
    { offset: '55%', color: pal.oxyLight, opacity: 0.78 },
    { offset: '100%', color: pal.oxyMid, opacity: 0.85 },
  ]);
  const colonGrad = addLinearGradient(d, `dig-colon-${themeKey}`, [
    { offset: '0%', color: pal.lymphNode, opacity: 0.82 },
    { offset: '100%', color: pal.lymphMain, opacity: 0.76 },
  ]);
  const smallGrad = addLinearGradient(d, `dig-small-${themeKey}`, [
    { offset: '0%', color: pal.nerveLight },
    { offset: '100%', color: pal.conductionColor, opacity: 0.85 },
  ]);

  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const anchors: Record<string, [number, number]> = {
    'oral-cavity': p(-24, -94),
    esophagus: p(-5, -62),
    liver: p(-40, -24),
    gallbladder: p(-24, 2),
    stomach: p(36, -14),
    pancreas: p(40, 4),
    'small-intestine': p(22, 56),
    'large-intestine': p(-50, 52),
    appendix: p(-46, 94),
    rectum: p(6, 100),
  };

  d.group({ className: 'ad-bio-digestive' }, () => {
    drawFigureHeader(d, opts.title ?? 'Human Digestive System', 'Alimentary Canal, Hepatobiliary Tree & Pancreas');

    d.path(
      `M ${pt(-20, -112)} Q ${pt(0, -118)}, ${pt(20, -112)} L ${pt(20, -82)} C ${pt(56, -70)}, ${pt(74, -42)}, ${pt(72, 108)} L ${pt(-72, 108)} C ${pt(-74, -42)}, ${pt(-56, -70)}, ${pt(-20, -82)} Z`,
      { fill: pal.silhouetteFill, stroke: pal.silhouetteStroke, strokeWidth: 1.1, opacity: 0.5 }
    );

    const oralS = rs('oral-cavity', pal.oxyStroke, 1.4);
    d.ellipse(...p(-8, -102), 18 * s, 9 * s, { fill: pal.myoMid, ...oralS });
    d.ellipse(...p(-24, -92), 7 * s, 9 * s, { fill: pal.nerveLight, stroke: pal.conductionColor, strokeWidth: 1.1, opacity: oralS.opacity });

    const esoS = rs('esophagus', pal.oxyStroke, 1.4);
    d.path(`M ${pt(-6, -94)} L ${pt(-5, -30)} L ${pt(6, -30)} L ${pt(5, -94)} Z`, {
      fill: pal.cortexLight,
      ...esoS,
    });

    const pancS = rs('pancreas', pal.nerveStroke, 1.4);
    d.path(
      `M ${pt(-12, 6)} C ${pt(14, 0)}, ${pt(40, -6)}, ${pt(54, -2)} C ${pt(58, 4)}, ${pt(46, 12)}, ${pt(18, 16)} C ${pt(-4, 22)}, ${pt(-18, 16)}, ${pt(-12, 6)} Z`,
      { fill: pal.conductionColor, ...pancS }
    );
    d.path(`M ${pt(-8, 11)} Q ${pt(22, 6)}, ${pt(48, 3)}`, { stroke: pal.ink, strokeWidth: 1, dash: '2 2', fill: 'none', opacity: pancS.opacity });

    const stomS = rs('stomach', pal.oxyStroke, 1.7);
    d.path(`M ${pt(4, -2)} C ${pt(-24, -4)}, ${pt(-28, 26)}, ${pt(-4, 26)}`, {
      stroke: pal.conductionColor,
      strokeWidth: 8 * s,
      fill: 'none',
      opacity: stomS.opacity,
    });
    d.path(
      `M ${pt(-2, -32)} C ${pt(20, -48)}, ${pt(56, -34)}, ${pt(52, 0)} C ${pt(48, 22)}, ${pt(18, 26)}, ${pt(2, 12)} C ${pt(-6, 4)}, ${pt(4, -8)}, ${pt(12, -16)} C ${pt(14, -22)}, ${pt(6, -28)}, ${pt(-2, -32)} Z`,
      { fill: stomGrad, ...stomS }
    );
    for (const [rx1, ry1, rx2, ry2] of [[18, -22, 34, 4], [26, -16, 40, 8], [16, -6, 26, 12]]) {
      d.path(`M ${pt(rx1, ry1)} Q ${pt((rx1 + rx2) / 2 - 4, (ry1 + ry2) / 2)}, ${pt(rx2, ry2)}`, {
        stroke: pal.oxyDark,
        strokeWidth: 0.95,
        fill: 'none',
        opacity: 0.65 * stomS.opacity,
      });
    }

    const liverS = rs('liver', pal.oxyStroke, 1.6);
    d.path(
      `M ${pt(-58, -14)} C ${pt(-62, -46)}, ${pt(-12, -52)}, ${pt(24, -36)} C ${pt(18, -24)}, ${pt(-6, -14)}, ${pt(-52, 6)} C ${pt(-58, 4)}, ${pt(-60, -4)}, ${pt(-58, -14)} Z`,
      { fill: liverGrad, ...liverS }
    );
    d.line(...p(-14, -44), ...p(-18, -14), { stroke: pal.boneLight, strokeWidth: 1.3, opacity: 0.75 * liverS.opacity });

    const gallS = rs('gallbladder', pal.lymphStroke, 1.3);
    d.ellipse(...p(-24, 0), 9 * s, 5.5 * s, { fill: pal.lymphNode, ...gallS });
    d.path(`M ${pt(-16, 0)} Q ${pt(-10, 4)}, ${pt(-10, 12)}`, { stroke: pal.lymphMain, strokeWidth: 1.4, fill: 'none', opacity: gallS.opacity });

    const colonS = rs('large-intestine', pal.lymphStroke, 16 * s);
    const haustraPts: Array<[number, number]> = [
      [-48, 76], [-50, 56], [-50, 34], [-46, 18],
      [-26, 20], [0, 24], [26, 22], [48, 22],
      [50, 42], [50, 64], [46, 82], [22, 86], [4, 92], [4, 110],
    ];
    const colonPath = haustraPts.map((ptCoord, idx) => `${idx === 0 ? 'M' : 'L'} ${pt(...ptCoord)}`).join(' ');
    d.path(colonPath, { stroke: colonGrad, strokeWidth: 16 * s, fill: 'none', opacity: colonS.opacity });
    d.path(colonPath, { stroke: pal.lymphStroke, strokeWidth: 1.3, fill: 'none', dash: '5 9', opacity: 0.55 * colonS.opacity });

    const appS = rs('appendix', pal.lymphMain, 3.5 * s);
    d.path(`M ${pt(-48, 82)} Q ${pt(-54, 94)}, ${pt(-42, 96)}`, { fill: 'none', ...appS });

    const smallS = rs('small-intestine', pal.sulcusStroke, 9.5 * s);
    const coilCurves = [
      `M ${pt(-6, 28)} C ${pt(28, 26)}, ${pt(34, 42)}, ${pt(0, 42)} C ${pt(-34, 42)}, ${pt(-34, 56)}, ${pt(0, 56)}`,
      `M ${pt(0, 56)} C ${pt(34, 56)}, ${pt(34, 70)}, ${pt(0, 70)} C ${pt(-30, 70)}, ${pt(-32, 82)}, ${pt(-6, 82)} L ${pt(-38, 76)}`,
    ];
    for (const cPath of coilCurves) {
      d.path(cPath, { fill: 'none', ...smallS });
      d.path(cPath, { stroke: smallGrad, strokeWidth: 6.8 * s, fill: 'none', opacity: smallS.opacity });
    }

    drawTextbookCallout(d, ...p(-24, -94), cx - 102 * s, cx - 114 * s, p(0, -100)[1], 'Oral cavity & Parotid gland', { show: showLabels, color: pal.inkMuted });
    drawTextbookCallout(d, ...p(-5, -62), cx - 102 * s, cx - 114 * s, p(0, -64)[1], 'Esophagus', { show: showLabels, color: pal.inkMuted });
    drawTextbookCallout(d, ...p(-40, -24), cx - 102 * s, cx - 114 * s, p(0, -24)[1], 'Liver (Right & Left lobes)', { show: showLabels, color: pal.oxyDark });
    drawTextbookCallout(d, ...p(-24, 2), cx - 102 * s, cx - 114 * s, p(0, 8)[1], 'Gallbladder & Bile duct', { show: showLabels, color: pal.lymphMain });
    drawTextbookCallout(d, ...p(-50, 52), cx - 102 * s, cx - 114 * s, p(0, 50)[1], 'Large intestine (Colon)', { show: showLabels, color: pal.lymphMain });
    drawTextbookCallout(d, ...p(-46, 94), cx - 102 * s, cx - 114 * s, p(0, 94)[1], 'Appendix', { show: showLabels, color: pal.lymphMain });

    drawTextbookCallout(d, ...p(36, -14), cx + 102 * s, cx + 114 * s, p(0, -22)[1], 'Stomach (Rugae)', { show: showLabels, color: pal.oxyMid });
    drawTextbookCallout(d, ...p(40, 4), cx + 102 * s, cx + 114 * s, p(0, 12)[1], 'Pancreas', { show: showLabels, color: pal.conductionColor });
    drawTextbookCallout(d, ...p(22, 56), cx + 102 * s, cx + 114 * s, p(0, 54)[1], 'Small intestine', { show: showLabels, color: pal.conductionColor, sublabel: 'duodenum, jejunum, ileum' });
    drawTextbookCallout(d, ...p(6, 100), cx + 102 * s, cx + 114 * s, p(0, 96)[1], 'Rectum', { show: showLabels, color: pal.lymphMain });

    renderCustomBioLabels(d, opts, pal, anchors, cx, s);
  });
}

/**
 * Medical-atlas Human Brain supporting:
 * - Mid-Sagittal Cross Section (`view: 'sagittal'`, default)
 * - Lateral Cortical Lobes (`view: 'lobes'`) highlighting Frontal, Parietal, Temporal, Occipital lobes, Cerebellum & Brainstem.
 */
export function drawHumanBrain(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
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

      // Frontal Lobe (anterior right)
      const frontS = rs('frontal-lobe', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-4, -96)} C ${pt(34, -98)}, ${pt(88, -68)}, ${pt(92, -16)} C ${pt(92, 12)}, ${pt(66, 20)}, ${pt(24, 10)} C ${pt(4, 4)}, ${pt(-10, -28)}, ${pt(-4, -96)} Z`,
        { fill: pal.deoxyLight, opacity: 0.34 * frontS.opacity, stroke: frontS.stroke, strokeWidth: frontS.strokeWidth }
      );
      // Parietal Lobe (superior-posterior)
      const parS = rs('parietal-lobe', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-4, -96)} C ${pt(-46, -94)}, ${pt(-78, -68)}, ${pt(-86, -28)} L ${pt(-48, -14)} C ${pt(-26, -12)}, ${pt(-8, -12)}, ${pt(-2, -30)} Z`,
        { fill: pal.conductionColor, opacity: 0.32 * parS.opacity, stroke: parS.stroke, strokeWidth: parS.strokeWidth }
      );
      // Occipital Lobe (posterior pole)
      const occS = rs('occipital-lobe', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-86, -28)} C ${pt(-96, 2)}, ${pt(-88, 30)}, ${pt(-62, 32)} L ${pt(-40, 18)} L ${pt(-48, -14)} Z`,
        { fill: pal.lymphNode, opacity: 0.34 * occS.opacity, stroke: occS.stroke, strokeWidth: occS.strokeWidth }
      );
      // Temporal Lobe (inferior-lateral)
      const tempS = rs('temporal-lobe', pal.sulcusStroke, 1.6);
      d.path(
        `M ${pt(-48, -14)} C ${pt(-12, -14)}, ${pt(32, -2)}, ${pt(54, 14)} C ${pt(56, 36)}, ${pt(26, 44)}, ${pt(-14, 34)} C ${pt(-36, 28)}, ${pt(-52, 14)}, ${pt(-48, -14)} Z`,
        { fill: pal.myoMid, opacity: 0.44 * tempS.opacity, stroke: tempS.stroke, strokeWidth: tempS.strokeWidth }
      );

      // Major sulci & gyri folds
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

      // Cerebellum & Brainstem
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
  const { cx, s, p, pt, showLabels } = makeTransform(d, opts, 0.55);
  const pal = getBioPalette(d);
  const themeKey = d.theme.name;

  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  d.group({ className: `ad-bio-reproductive ad-bio-${kind}` }, () => {
    if (kind === 'male') {
      drawFigureHeader(d, opts.title ?? 'Human Male Reproductive System', 'Sagittal Pelvic Anatomy: Bladder, Prostate, Vas Deferens, Penis, Epididymis & Testis');

      const bladderGrad = addRadialGradient(d, `rep-m-blad-${themeKey}`, [
        { offset: '0%', color: pal.cortexLight },
        { offset: '60%', color: pal.oxyLight },
        { offset: '100%', color: pal.oxyDark },
      ]);
      const testisGrad = addRadialGradient(d, `rep-m-test-${themeKey}`, [
        { offset: '0%', color: pal.boneLight },
        { offset: '60%', color: pal.boneMid },
        { offset: '100%', color: pal.boneDark },
      ]);

      const anchors: Record<string, [number, number]> = {
        'vas-deferens': p(-36, -64),
        bladder: p(0, -44),
        'seminal-vesicle': p(36, -32),
        prostate: p(12, -2),
        urethra: p(-48, 72),
        penis: p(-40, 34),
        epididymis: p(22, 56),
        testis: p(6, 72),
        scrotum: p(-8, 92),
      };

      d.path(
        `M ${pt(-62, -74)} L ${pt(-54, 18)} C ${pt(-66, 46)}, ${pt(-68, 78)}, ${pt(-58, 96)} C ${pt(-44, 102)}, ${pt(-32, 86)}, ${pt(-26, 46)} C ${pt(-22, 88)}, ${pt(0, 106)}, ${pt(24, 98)} C ${pt(42, 88)}, ${pt(46, 52)}, ${pt(42, 34)} L ${pt(68, 34)} L ${pt(68, -74)} Z`,
        { fill: pal.silhouetteFill, stroke: pal.silhouetteStroke, strokeWidth: 1.1, opacity: 0.48 }
      );

      d.path(`M ${pt(38, -22)} C ${pt(34, 10)}, ${pt(44, 24)}, ${pt(64, 24)} L ${pt(64, -22)} Z`, {
        fill: pal.cortexMid,
        stroke: pal.oxyStroke,
        strokeWidth: 1.2,
      });

      d.path(
        `M ${pt(-48, -28)} C ${pt(-42, -32)}, ${pt(-34, -18)}, ${pt(-32, -2)} C ${pt(-32, 4)}, ${pt(-38, 6)}, ${pt(-44, -8)} Z`,
        { fill: pal.boneLight, stroke: pal.boneStroke, strokeWidth: 1.4 }
      );

      const bladS = rs('bladder', pal.oxyStroke, 1.6);
      d.path(
        `M ${pt(-36, -54)} C ${pt(-18, -74)}, ${pt(24, -72)}, ${pt(28, -42)} C ${pt(28, -24)}, ${pt(14, -16)}, ${pt(0, -16)} C ${pt(-20, -18)}, ${pt(-38, -34)}, ${pt(-36, -54)} Z`,
        { fill: pal.cortexLight, ...bladS }
      );
      d.path(
        `M ${pt(-30, -52)} C ${pt(-14, -66)}, ${pt(18, -64)}, ${pt(21, -42)} C ${pt(21, -28)}, ${pt(10, -22)}, ${pt(0, -22)} C ${pt(-14, -24)}, ${pt(-30, -38)}, ${pt(-30, -52)} Z`,
        { fill: bladderGrad, stroke: pal.oxyStroke, strokeWidth: 1.1, opacity: bladS.opacity }
      );

      const semS = rs('seminal-vesicle', pal.nerveStroke, 1.4);
      d.path(`M ${pt(18, -18)} C ${pt(30, -34)}, ${pt(46, -44)}, ${pt(42, -26)} C ${pt(38, -16)}, ${pt(26, -12)}, ${pt(14, -10)} Z`, {
        fill: pal.nerveMid,
        ...semS,
      });

      const prosS = rs('prostate', pal.oxyStroke, 1.5);
      d.path(`M ${pt(-8, -16)} C ${pt(-10, 4)}, ${pt(18, 6)}, ${pt(20, -14)} C ${pt(20, -20)}, ${pt(-4, -20)}, ${pt(-8, -16)} Z`, {
        fill: pal.cortexLight,
        ...prosS,
      });
      d.line(...p(18, -14), ...p(2, 0), { stroke: pal.oxyDark, strokeWidth: 1.4, opacity: prosS.opacity });

      const penS = rs('penis', pal.oxyStroke, 1.4);
      d.path(
        `M ${pt(-28, -2)} C ${pt(-46, 16)}, ${pt(-58, 48)}, ${pt(-58, 86)} C ${pt(-58, 96)}, ${pt(-42, 98)}, ${pt(-38, 84)} C ${pt(-34, 56)}, ${pt(-20, 26)}, ${pt(-8, 12)} Z`,
        { fill: pal.cortexMid, ...penS }
      );

      const ureS = rs('urethra', pal.oxyDark, 3.4 * s);
      d.path(`M ${pt(2, -22)} L ${pt(2, 6)} C ${pt(-8, 14)}, ${pt(-42, 26)}, ${pt(-50, 92)}`, { fill: 'none', ...ureS });
      d.path(`M ${pt(2, -22)} L ${pt(2, 6)} C ${pt(-8, 14)}, ${pt(-42, 26)}, ${pt(-50, 92)}`, {
        stroke: pal.cortexLight,
        strokeWidth: 1.6 * s,
        fill: 'none',
        opacity: ureS.opacity,
      });

      d.path(
        `M ${pt(-14, 34)} C ${pt(-20, 86)}, ${pt(8, 106)}, ${pt(30, 86)} C ${pt(36, 68)}, ${pt(30, 40)}, ${pt(18, 30)}`,
        { fill: pal.silhouetteFill, stroke: pal.oxyStroke, strokeWidth: 1.4 }
      );
      const testS = rs('testis', pal.boneStroke, 1.5);
      d.ellipse(...p(6, 66), 15 * s, 21 * s, { fill: testisGrad, ...testS });

      const epiS = rs('epididymis', pal.nerveStroke, 1.2);
      d.path(`M ${pt(4, 44)} C ${pt(24, 42)}, ${pt(28, 66)}, ${pt(16, 86)}`, { stroke: pal.nerveMid, strokeWidth: 5 * s, fill: 'none', opacity: epiS.opacity });
      d.path(`M ${pt(4, 44)} C ${pt(24, 42)}, ${pt(28, 66)}, ${pt(16, 86)}`, { fill: 'none', ...epiS });

      const vasS = rs('vas-deferens', pal.oxyMid, 2.6 * s);
      d.path(
        `M ${pt(16, 84)} C ${pt(6, 46)}, ${pt(-44, 4)}, ${pt(-40, -54)} C ${pt(-36, -86)}, ${pt(38, -86)}, ${pt(36, -42)} C ${pt(34, -28)}, ${pt(26, -18)}, ${pt(18, -14)}`,
        { fill: 'none', ...vasS }
      );

      drawTextbookCallout(d, ...p(-36, -64), cx - 102 * s, cx - 114 * s, p(0, -82)[1], 'Vas deferens', { show: showLabels, color: pal.oxyMid });
      drawTextbookCallout(d, ...p(-40, -14), cx - 102 * s, cx - 114 * s, p(0, -24)[1], 'Pubic bone', { show: showLabels, color: pal.inkMuted });
      drawTextbookCallout(d, ...p(-40, 34), cx - 102 * s, cx - 114 * s, p(0, 26)[1], 'Penis', { show: showLabels, color: pal.oxyStroke });
      drawTextbookCallout(d, ...p(-48, 72), cx - 102 * s, cx - 114 * s, p(0, 68)[1], 'Urethra', { show: showLabels, color: pal.oxyDark });
      drawTextbookCallout(d, ...p(-8, 92), cx - 102 * s, cx - 114 * s, p(0, 96)[1], 'Scrotum', { show: showLabels, color: pal.oxyDark });

      drawTextbookCallout(d, ...p(0, -44), cx + 102 * s, cx + 114 * s, p(0, -64)[1], 'Urinary bladder', { show: showLabels, color: pal.oxyMid });
      drawTextbookCallout(d, ...p(36, -32), cx + 102 * s, cx + 114 * s, p(0, -34)[1], 'Seminal vesicle', { show: showLabels, color: pal.nerveStroke });
      drawTextbookCallout(d, ...p(14, -10), cx + 102 * s, cx + 114 * s, p(0, -8)[1], 'Ejaculatory duct', { show: showLabels, color: pal.oxyDark });
      drawTextbookCallout(d, ...p(52, 6), cx + 102 * s, cx + 114 * s, p(0, 14)[1], 'Rectum', { show: showLabels, color: pal.oxyDark });
      drawTextbookCallout(d, ...p(12, -2), cx + 102 * s, cx + 114 * s, p(0, 38)[1], 'Prostate gland', { show: showLabels, color: pal.oxyDark });
      drawTextbookCallout(d, ...p(22, 56), cx + 102 * s, cx + 114 * s, p(0, 64)[1], 'Epididymis', { show: showLabels, color: pal.nerveStroke });
      drawTextbookCallout(d, ...p(6, 72), cx + 102 * s, cx + 114 * s, p(0, 92)[1], 'Testicle (Testis)', { show: showLabels, color: pal.inkMuted });

      renderCustomBioLabels(d, opts, pal, anchors, cx, s);
    } else {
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
    }
  });
}

export { addLinePattern };
