import type { AkshaDiagram } from '../core/canvas.js';

export interface AnatomyOptions {
  cx?: number;
  cy?: number;
  scale?: number;
  title?: string;
  showLabels?: boolean;
}

export interface ReproductiveOptions extends AnatomyOptions {
  type?: 'female' | 'male';
}

export interface PlantDiagramOptions extends AnatomyOptions {
  type?: 'cell' | 'flower' | 'photosynthesis';
}

function drawCallout(
  d: AkshaDiagram,
  px: number,
  py: number,
  lx: number,
  ly: number,
  label: string,
  showLabels: boolean,
  color?: string
): void {
  if (!showLabels) return;
  const anchor = lx < px ? 'end' : lx > px ? 'start' : 'middle';
  const strokeCol = color ?? d.theme.muted;
  d.line(px, py, lx, ly, { stroke: strokeCol, strokeWidth: 1.1, dash: '2 2' });
  d.circle(px, py, 2.5, { fill: strokeCol, stroke: strokeCol });
  d.smartText(lx + (anchor === 'start' ? 4 : anchor === 'end' ? -4 : 0), ly, label, {
    fontSize: 10.5,
    anchor,
    fill: d.theme.fg,
    weight: 600,
  });
}

function drawHeading(d: AkshaDiagram, title?: string): void {
  if (!title) return;
  d.smartText(d.width / 2, 18, title, {
    fontSize: 13.5,
    weight: 700,
    fill: d.theme.fg,
  });
}

/**
 * Renders a labeled schematic cross-section of the 4-chambered Human Heart
 * showing Vena Cava, Aorta, Pulmonary vessels, Septum, Atria, Ventricles & SA Node.
 */
export function drawHumanHeart(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.54;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];

  d.group({ className: 'ad-bio-heart' }, () => {
    drawHeading(d, opts.title ?? 'Section of Human Heart');

    // Major vessels behind heart
    const [vcx, vcy] = p(-42, -92);
    d.rect(vcx - 11 * s, vcy, 22 * s, 52 * s, {
      rx: 4 * s,
      fill: 'rgba(59, 130, 246, 0.35)',
      stroke: '#2563eb',
      strokeWidth: 1.8,
    });
    // Aortic arch
    const [ax0, ay0] = p(-10, -45);
    const [ax1, ay1] = p(28, -96);
    const [ax2, ay2] = p(54, -44);
    d.path(
      `M ${ax0} ${ay0} C ${ax0 - 6 * s} ${ay1 - 12 * s}, ${ax1 + 26 * s} ${ay1}, ${ax2} ${ay2}`,
      { stroke: '#dc2626', strokeWidth: 15 * s, fill: 'none', opacity: 0.78 }
    );
    // Pulmonary artery T-branch
    const [pax0, pay0] = p(8, -28);
    const [pax1, pay1] = p(-8, -74);
    d.path(`M ${pax0} ${pay0} L ${pax1} ${pay1} L ${pax1 - 38 * s} ${pay1 - 4 * s}`, {
      stroke: '#3b82f6',
      strokeWidth: 10 * s,
      fill: 'none',
      opacity: 0.72,
    });

    // Right side (deoxygenated blue)
    const [r0x, r0y] = p(-8, -42);
    const [r1x, r1y] = p(-78, -10);
    const [r2x, r2y] = p(-56, 72);
    const [r3x, r3y] = p(2, 96);
    d.path(
      `M ${r0x} ${r0y} C ${r1x - 16 * s} ${r0y}, ${r1x} ${r1y + 20 * s}, ${r2x} ${r2y} Q ${r2x + 24 * s} ${r3y}, ${r3x} ${r3y} Z`,
      { fill: 'rgba(59, 130, 246, 0.24)', stroke: '#2563eb', strokeWidth: 2 }
    );

    // Left side (oxygenated red)
    const [l0x, l0y] = p(-2, -42);
    const [l1x, l1y] = p(76, -8);
    const [l2x, l2y] = p(54, 76);
    const [l3x, l3y] = p(4, 102);
    d.path(
      `M ${l0x} ${l0y} C ${l1x + 16 * s} ${l0y}, ${l1x} ${l1y + 24 * s}, ${l2x} ${l2y} Q ${l2x - 20 * s} ${l3y}, ${l3x} ${l3y} Z`,
      { fill: 'rgba(239, 68, 68, 0.24)', stroke: '#dc2626', strokeWidth: 2 }
    );

    // Interventricular & atrial septum + valves
    d.line(...p(-64, 4), ...p(64, 4), { stroke: d.theme.fg, strokeWidth: 1.8, dash: '5 4' });
    d.line(...p(-2, -40), ...p(2, 98), { stroke: '#9f1239', strokeWidth: 5 * s });

    // SA Node spark marker
    d.circle(...p(-48, -24), 4.5 * s, { fill: '#facc15', stroke: '#ca8a04', strokeWidth: 1.4 });

    // Callouts
    drawCallout(d, ...p(-42, -74), ...p(-118, -78), 'Vena cava', showLabels, '#2563eb');
    drawCallout(d, ...p(-48, -24), ...p(-124, -34), 'SA node & Right atrium', showLabels, '#2563eb');
    drawCallout(d, ...p(-38, 44), ...p(-120, 48), 'Right ventricle', showLabels, '#2563eb');
    drawCallout(d, ...p(20, -82), ...p(110, -86), 'Aorta', showLabels, '#dc2626');
    drawCallout(d, ...p(-20, -68), ...p(116, -46), 'Pulmonary artery', showLabels, '#2563eb');
    drawCallout(d, ...p(42, -16), ...p(116, -8), 'Left atrium', showLabels, '#dc2626');
    drawCallout(d, ...p(38, 46), ...p(116, 44), 'Left ventricle', showLabels, '#dc2626');
    drawCallout(d, ...p(2, 68), ...p(112, 84), 'Interventricular septum', showLabels);
  });
}

/**
 * Renders the Human Respiratory System: Trachea, Bronchi, Lungs, Bronchioles & Diaphragm.
 */
export function drawRespiratorySystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.54;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];

  d.group({ className: 'ad-bio-respiratory' }, () => {
    drawHeading(d, opts.title ?? 'Human Respiratory System');

    // Nasal/pharynx + Larynx + ringed Trachea
    d.rect(...p(-11, -104), 22 * s, 20 * s, {
      rx: 6 * s,
      fill: 'rgba(244, 114, 182, 0.25)',
      stroke: '#db2777',
      strokeWidth: 1.8,
    });
    d.rect(...p(-9, -84), 18 * s, 68 * s, {
      rx: 4 * s,
      fill: 'rgba(148, 163, 184, 0.16)',
      stroke: d.theme.fg,
      strokeWidth: 1.8,
    });
    for (let i = 0; i < 6; i++) {
      const ry = -76 + i * 10;
      d.line(...p(-8, ry), ...p(8, ry), { stroke: d.theme.muted, strokeWidth: 1.4 });
    }

    // Left & Right Lungs
    d.path(
      `M ${p(-12, -26)[0]} ${p(-12, -26)[1]} C ${p(-78, -28)[0]} ${p(-78, -28)[1]}, ${p(-96, 26)[0]} ${p(-96, 26)[1]}, ${p(-82, 72)[0]} ${p(-82, 72)[1]} Q ${p(-46, 80)[0]} ${p(-46, 80)[1]}, ${p(-14, 56)[0]} ${p(-14, 56)[1]} Z`,
      { fill: 'rgba(251, 113, 133, 0.24)', stroke: '#e11d48', strokeWidth: 2 }
    );
    d.path(
      `M ${p(12, -26)[0]} ${p(12, -26)[1]} C ${p(78, -28)[0]} ${p(78, -28)[1]}, ${p(96, 26)[0]} ${p(96, 26)[1]}, ${p(82, 72)[0]} ${p(82, 72)[1]} Q ${p(46, 80)[0]} ${p(46, 80)[1]}, ${p(14, 56)[0]} ${p(14, 56)[1]} Z`,
      { fill: 'rgba(251, 113, 133, 0.24)', stroke: '#e11d48', strokeWidth: 2 }
    );

    // Bronchi & Bronchioles
    d.path(`M ${p(0, -16)[0]} ${p(0, -16)[1]} L ${p(-44, 14)[0]} ${p(-44, 14)[1]} L ${p(-64, 42)[0]} ${p(-64, 42)[1]}`, {
      stroke: '#9f1239',
      strokeWidth: 3 * s,
      fill: 'none',
    });
    d.line(...p(-44, 14), ...p(-34, 48), { stroke: '#9f1239', strokeWidth: 1.8 });
    d.path(`M ${p(0, -16)[0]} ${p(0, -16)[1]} L ${p(44, 14)[0]} ${p(44, 14)[1]} L ${p(64, 42)[0]} ${p(64, 42)[1]}`, {
      stroke: '#9f1239',
      strokeWidth: 3 * s,
      fill: 'none',
    });
    d.line(...p(44, 14), ...p(34, 48), { stroke: '#9f1239', strokeWidth: 1.8 });

    // Alveoli cluster nodes
    for (const [ax, ay] of [
      [-64, 44],
      [-34, 50],
      [64, 44],
      [34, 50],
    ]) {
      d.circle(...p(ax, ay), 5 * s, { fill: '#fda4af', stroke: '#be123c', strokeWidth: 1.2 });
    }

    // Diaphragm arch
    d.path(
      `M ${p(-88, 86)[0]} ${p(-88, 86)[1]} Q ${p(0, 56)[0]} ${p(0, 56)[1]}, ${p(88, 86)[0]} ${p(88, 86)[1]}`,
      { stroke: '#b45309', strokeWidth: 5 * s, fill: 'none' }
    );

    drawCallout(d, ...p(-11, -94), ...p(-110, -94), 'Larynx', showLabels);
    drawCallout(d, ...p(-9, -54), ...p(-110, -56), 'Trachea (Cartilage rings)', showLabels);
    drawCallout(d, ...p(-42, 12), ...p(-118, 10), 'Bronchus', showLabels);
    drawCallout(d, ...p(-64, 46), ...p(-116, 48), 'Alveoli', showLabels, '#e11d48');
    drawCallout(d, ...p(68, -2), ...p(116, -20), 'Right Lung', showLabels, '#e11d48');
    drawCallout(d, ...p(42, 34), ...p(116, 30), 'Bronchioles', showLabels, '#9f1239');
    drawCallout(d, ...p(40, 74), ...p(116, 78), 'Diaphragm', showLabels, '#b45309');
  });
}

/**
 * Renders the Human Alimentary Canal / Digestive System: Esophagus, Stomach, Liver,
 * Pancreas, Small Intestine & Large Intestine.
 */
export function drawDigestiveSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.54;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];

  d.group({ className: 'ad-bio-digestive' }, () => {
    drawHeading(d, opts.title ?? 'Human Digestive System');

    // Oral cavity & Esophagus
    d.ellipse(...p(0, -104), 18 * s, 10 * s, {
      fill: 'rgba(244, 114, 182, 0.22)',
      stroke: '#db2777',
      strokeWidth: 1.6,
    });
    d.rect(...p(-6, -94), 12 * s, 60 * s, {
      rx: 3 * s,
      fill: 'rgba(251, 146, 60, 0.25)',
      stroke: '#ea580c',
      strokeWidth: 1.6,
    });

    // Liver (left anatomic = viewer left)
    d.path(
      `M ${p(-58, -32)[0]} ${p(-58, -32)[1]} Q ${p(-6, -48)[0]} ${p(-48, -48)[1]}, ${p(14, -22)[0]} ${p(14, -22)[1]} L ${p(-52, 2)[0]} ${p(-52, 2)[1]} Z`,
      { fill: 'rgba(180, 83, 9, 0.34)', stroke: '#92400e', strokeWidth: 1.8 }
    );
    // Gallbladder
    d.ellipse(...p(-24, 0), 9 * s, 6 * s, {
      fill: 'rgba(22, 163, 74, 0.45)',
      stroke: '#15803d',
      strokeWidth: 1.4,
    });

    // J-shaped Stomach (viewer right)
    d.path(
      `M ${p(4, -34)[0]} ${p(4, -34)[1]} C ${p(48, -36)[0]} ${p(48, -36)[1]}, ${p(56, 16)[0]} ${p(56, 16)[1]}, ${p(12, 18)[0]} ${p(12, 18)[1]} Q ${p(-6, 16)[0]} ${p(-6, 16)[1]}, ${p(4, -34)[0]} ${p(4, -34)[1]} Z`,
      { fill: 'rgba(251, 146, 60, 0.28)', stroke: '#ea580c', strokeWidth: 2 }
    );

    // Pancreas
    d.ellipse(...p(18, 22), 26 * s, 7 * s, {
      fill: 'rgba(250, 204, 21, 0.38)',
      stroke: '#ca8a04',
      strokeWidth: 1.4,
    });

    // Large intestine outer frame
    d.path(
      `M ${p(-48, 86)[0]} ${p(-48, 86)[1]} L ${p(-48, 34)[0]} ${p(-48, 34)[1]} Q ${p(0, 26)[0]} ${p(0, 26)[1]}, ${p(48, 34)[0]} ${p(48, 34)[1]} L ${p(48, 86)[0]} ${p(48, 86)[1]} L ${p(8, 92)[0]} ${p(8, 92)[1]} L ${p(8, 108)[0]} ${p(8, 108)[1]}`,
      { stroke: '#059669', strokeWidth: 14 * s, fill: 'none', opacity: 0.4 }
    );

    // Small intestine inner coils
    d.path(
      `M ${p(-26, 46)[0]} ${p(-26, 46)[1]} Q ${p(0, 38)[0]} ${p(0, 38)[1]}, ${p(26, 48)[0]} ${p(26, 48)[1]} Q ${p(0, 58)[0]} ${p(0, 58)[1]}, ${p(-26, 64)[0]} ${p(-26, 64)[1]} Q ${p(0, 74)[0]} ${p(0, 74)[1]}, ${p(26, 78)[0]} ${p(26, 78)[1]}`,
      { stroke: '#d97706', strokeWidth: 7 * s, fill: 'none' }
    );

    drawCallout(d, ...p(-18, -104), ...p(-112, -102), 'Oral cavity', showLabels);
    drawCallout(d, ...p(-6, -64), ...p(-112, -64), 'Esophagus', showLabels);
    drawCallout(d, ...p(-42, -24), ...p(-114, -22), 'Liver', showLabels, '#92400e');
    drawCallout(d, ...p(-24, 2), ...p(-114, 12), 'Gallbladder', showLabels, '#15803d');
    drawCallout(d, ...p(-48, 60), ...p(-114, 62), 'Large intestine', showLabels, '#059669');
    drawCallout(d, ...p(38, -12), ...p(112, -16), 'Stomach', showLabels, '#ea580c');
    drawCallout(d, ...p(36, 22), ...p(112, 22), 'Pancreas', showLabels, '#ca8a04');
    drawCallout(d, ...p(22, 64), ...p(112, 64), 'Small intestine', showLabels, '#d97706');
  });
}

/**
 * Renders a Sagittal Cross-Section of the Human Brain: Cerebrum, Corpus Callosum,
 * Cerebellum, Pons & Medulla Brainstem.
 */
export function drawHumanBrain(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.54;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];

  d.group({ className: 'ad-bio-brain' }, () => {
    drawHeading(d, opts.title ?? 'Human Brain (Sagittal Section)');

    // Cerebrum outer cortex
    d.path(
      `M ${p(-84, 18)[0]} ${p(-84, 18)[1]} C ${p(-96, -54)[0]} ${p(-96, -54)[1]}, ${p(-36, -98)[0]} ${p(-98, -98)[1]}, ${p(18, -94)[0]} ${p(18, -94)[1]} C ${p(82, -88)[0]} ${p(82, -88)[1]}, ${p(98, -22)[0]} ${p(98, -22)[1]}, ${p(76, 24)[0]} ${p(76, 24)[1]} Q ${p(14, 34)[0]} ${p(14, 34)[1]}, ${p(-84, 18)[0]} ${p(-84, 18)[1]} Z`,
      { fill: 'rgba(244, 114, 182, 0.22)', stroke: '#db2777', strokeWidth: 2.2 }
    );

    // Sulci cortical folds
    for (const [x1, y1, x2, y2] of [
      [-48, -68, -24, -44],
      [-6, -84, -10, -52],
      [34, -76, 24, -44],
      [66, -42, 42, -26],
    ]) {
      d.path(`M ${p(x1, y1)[0]} ${p(x1, y1)[1]} Q ${p((x1 + x2) / 2 + 8, (y1 + y2) / 2)[0]} ${p((x1 + x2) / 2 + 8, (y1 + y2) / 2)[1]}, ${p(x2, y2)[0]} ${p(x2, y2)[1]}`, {
        stroke: '#be185d',
        strokeWidth: 1.5,
        fill: 'none',
      });
    }

    // Corpus callosum arch
    d.path(
      `M ${p(-38, -14)[0]} ${p(-38, -14)[1]} Q ${p(4, -52)[0]} ${p(4, -52)[1]}, ${p(44, -12)[0]} ${p(44, -12)[1]}`,
      { stroke: '#eab308', strokeWidth: 7 * s, fill: 'none', opacity: 0.7 }
    );

    // Cerebellum
    d.ellipse(...p(48, 46), 34 * s, 26 * s, {
      fill: 'rgba(139, 92, 246, 0.25)',
      stroke: '#7c3aed',
      strokeWidth: 2,
    });
    d.line(...p(26, 46), ...p(70, 46), { stroke: '#6d28d9', strokeWidth: 1.2 });
    d.line(...p(48, 28), ...p(48, 64), { stroke: '#6d28d9', strokeWidth: 1.2 });

    // Brainstem (Pons + Medulla + Spinal cord)
    d.path(
      `M ${p(-6, 16)[0]} ${p(-6, 16)[1]} Q ${p(-14, 46)[0]} ${p(-14, 46)[1]}, ${p(-4, 98)[0]} ${p(-4, 98)[1]} L ${p(16, 98)[0]} ${p(16, 98)[1]} Q ${p(12, 48)[0]} ${p(12, 48)[1]}, ${p(18, 20)[0]} ${p(18, 20)[1]} Z`,
      { fill: 'rgba(56, 189, 248, 0.24)', stroke: '#0284c7', strokeWidth: 1.8 }
    );

    drawCallout(d, ...p(-46, -64), ...p(-116, -72), 'Cerebrum (Forebrain)', showLabels, '#db2777');
    drawCallout(d, ...p(-20, -28), ...p(-116, -24), 'Corpus callosum', showLabels, '#ca8a04');
    drawCallout(d, ...p(-6, 44), ...p(-112, 48), 'Pons', showLabels, '#0284c7');
    drawCallout(d, ...p(-2, 78), ...p(-112, 84), 'Medulla & Spinal cord', showLabels, '#0284c7');
    drawCallout(d, ...p(62, -62), ...p(116, -62), 'Occipital lobe', showLabels, '#db2777');
    drawCallout(d, ...p(64, 48), ...p(116, 52), 'Cerebellum', showLabels, '#7c3aed');
  });
}

/**
 * Renders Male or Female Human Reproductive System anatomical schematics.
 */
export function drawReproductiveSystem(
  d: AkshaDiagram,
  opts: ReproductiveOptions = {}
): void {
  const kind = opts.type ?? 'female';
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.54;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];

  d.group({ className: `ad-bio-reproductive ad-bio-${kind}` }, () => {
    if (kind === 'male') {
      drawHeading(d, opts.title ?? 'Human Male Reproductive System');

      // Bladder
      d.ellipse(...p(-10, -52), 34 * s, 26 * s, {
        fill: 'rgba(250, 204, 21, 0.22)',
        stroke: '#ca8a04',
        strokeWidth: 1.8,
      });
      // Prostate & Seminal vesicle
      d.ellipse(...p(24, -46), 14 * s, 8 * s, {
        fill: 'rgba(139, 92, 246, 0.28)',
        stroke: '#7c3aed',
        strokeWidth: 1.6,
      });
      d.circle(...p(-4, -18), 14 * s, {
        fill: 'rgba(59, 130, 246, 0.22)',
        stroke: '#2563eb',
        strokeWidth: 1.8,
      });
      // Vas deferens loop
      d.path(
        `M ${p(14, 58)[0]} ${p(14, 58)[1]} C ${p(46, 20)[0]} ${p(46, 20)[1]}, ${p(42, -74)[0]} ${p(42, -74)[1]}, ${p(12, -52)[0]} ${p(12, -52)[1]}`,
        { stroke: '#059669', strokeWidth: 3 * s, fill: 'none' }
      );
      // Urethra canal
      d.path(
        `M ${p(-8, -26)[0]} ${p(-8, -26)[1]} Q ${p(-32, 16)[0]} ${p(-32, 16)[1]}, ${p(-46, 74)[0]} ${p(-46, 74)[1]}`,
        { stroke: '#dc2626', strokeWidth: 4 * s, fill: 'none' }
      );
      // Testis + Epididymis
      d.ellipse(...p(12, 64), 16 * s, 22 * s, {
        fill: 'rgba(251, 146, 60, 0.28)',
        stroke: '#ea580c',
        strokeWidth: 2,
      });
      d.path(
        `M ${p(24, 48)[0]} ${p(24, 48)[1]} Q ${p(34, 64)[0]} ${p(34, 64)[1]}, ${p(20, 82)[0]} ${p(20, 82)[1]}`,
        { stroke: '#0f766e', strokeWidth: 4 * s, fill: 'none' }
      );

      drawCallout(d, ...p(-32, -56), ...p(-116, -62), 'Urinary bladder', showLabels, '#ca8a04');
      drawCallout(d, ...p(-18, -18), ...p(-116, -16), 'Prostate gland', showLabels, '#7c3aed');
      drawCallout(d, ...p(-34, 34), ...p(-116, 36), 'Urethra', showLabels, '#dc2626');
      drawCallout(d, ...p(34, -46), ...p(112, -48), 'Seminal vesicle', showLabels, '#7c3aed');
      drawCallout(d, ...p(40, -6), ...p(112, -6), 'Vas deferens', showLabels, '#059669');
      drawCallout(d, ...p(26, 64), ...p(112, 56), 'Epididymis & Testis', showLabels, '#ea580c');
    } else {
      drawHeading(d, opts.title ?? 'Human Female Reproductive System');

      // Uterus inverted pear body
      d.path(
        `M ${p(-36, -54)[0]} ${p(-36, -54)[1]} Q ${p(0, -78)[0]} ${p(0, -78)[1]}, ${p(36, -54)[0]} ${p(36, -54)[1]} L ${p(16, 22)[0]} ${p(16, 22)[1]} L ${p(-16, 22)[0]} ${p(-16, 22)[1]} Z`,
        { fill: 'rgba(244, 114, 182, 0.25)', stroke: '#db2777', strokeWidth: 2.2 }
      );
      // Cervix & Vaginal canal
      d.rect(...p(-14, 22), 28 * s, 58 * s, {
        rx: 4 * s,
        fill: 'rgba(244, 114, 182, 0.16)',
        stroke: '#be185d',
        strokeWidth: 1.8,
      });
      // Fallopian tubes (left & right)
      d.path(
        `M ${p(-34, -52)[0]} ${p(-34, -52)[1]} Q ${p(-76, -68)[0]} ${p(-76, -68)[1]}, ${p(-88, -28)[0]} ${p(-88, -28)[1]}`,
        { stroke: '#db2777', strokeWidth: 6 * s, fill: 'none' }
      );
      d.path(
        `M ${p(34, -52)[0]} ${p(34, -52)[1]} Q ${p(76, -68)[0]} ${p(76, -68)[1]}, ${p(88, -28)[0]} ${p(88, -28)[1]}`,
        { stroke: '#db2777', strokeWidth: 6 * s, fill: 'none' }
      );
      // Left & Right Ovaries
      d.ellipse(...p(-74, -14), 16 * s, 11 * s, {
        fill: 'rgba(251, 146, 60, 0.35)',
        stroke: '#ea580c',
        strokeWidth: 1.8,
      });
      d.ellipse(...p(74, -14), 16 * s, 11 * s, {
        fill: 'rgba(251, 146, 60, 0.35)',
        stroke: '#ea580c',
        strokeWidth: 1.8,
      });

      drawCallout(d, ...p(-68, -56), ...p(-124, -64), 'Fallopian tube', showLabels, '#db2777');
      drawCallout(d, ...p(-78, -14), ...p(-124, -10), 'Ovary', showLabels, '#ea580c');
      drawCallout(d, ...p(-14, 26), ...p(-116, 36), 'Cervix', showLabels, '#be185d');
      drawCallout(d, ...p(0, -56), ...p(114, -64), 'Uterine fundus', showLabels, '#db2777');
      drawCallout(d, ...p(14, -20), ...p(114, -16), 'Endometrium', showLabels, '#be185d');
      drawCallout(d, ...p(14, 56), ...p(114, 58), 'Vagina', showLabels, '#be185d');
    }
  });
}

/**
 * Renders the Human Skeletal System: Skull, Rib Cage, Spine, Pelvis & Limbs.
 */
export function drawSkeletalSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.52;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];
  const bone = '#e2e8f0';
  const boneStroke = d.theme.fg;

  d.group({ className: 'ad-bio-skeletal' }, () => {
    drawHeading(d, opts.title ?? 'Human Skeletal System');

    // Skull
    d.ellipse(...p(0, -86), 19 * s, 21 * s, { fill: bone, stroke: boneStroke, strokeWidth: 1.8 });
    // Spine & Clavicle
    d.line(...p(0, -65), ...p(0, 26), { stroke: boneStroke, strokeWidth: 4.5 * s });
    d.line(...p(-34, -52), ...p(34, -52), { stroke: boneStroke, strokeWidth: 3 * s });

    // Rib cage
    for (let i = 0; i < 4; i++) {
      const ry = -44 + i * 11;
      const rw = (28 - i * 2) * s;
      d.ellipse(...p(0, ry), rw, 5 * s, {
        fill: 'none',
        stroke: boneStroke,
        strokeWidth: 1.8,
      });
    }
    d.line(...p(0, -48), ...p(0, -10), { stroke: '#64748b', strokeWidth: 4 * s });

    // Pelvis
    d.ellipse(...p(0, 26), 30 * s, 13 * s, { fill: bone, stroke: boneStroke, strokeWidth: 1.8 });

    // Arms (Humerus + Forearm)
    for (const side of [-1, 1]) {
      d.line(...p(side * 34, -52), ...p(side * 44, -6), { stroke: boneStroke, strokeWidth: 3 * s });
      d.line(...p(side * 44, -6), ...p(side * 50, 36), { stroke: boneStroke, strokeWidth: 2.4 * s });
      // Legs (Femur + Tibia/Fibula)
      d.line(...p(side * 18, 32), ...p(side * 20, 74), { stroke: boneStroke, strokeWidth: 3.6 * s });
      d.line(...p(side * 20, 78), ...p(side * 22, 118), { stroke: boneStroke, strokeWidth: 2.8 * s });
    }

    drawCallout(d, ...p(-18, -88), ...p(-116, -90), 'Skull (Cranium)', showLabels);
    drawCallout(d, ...p(-28, -32), ...p(-116, -34), 'Rib cage & Sternum', showLabels);
    drawCallout(d, ...p(-44, -18), ...p(-118, 6), 'Humerus & Radius', showLabels);
    drawCallout(d, ...p(-28, 26), ...p(-116, 48), 'Pelvic girdle', showLabels);
    drawCallout(d, ...p(26, -52), ...p(114, -62), 'Clavicle', showLabels);
    drawCallout(d, ...p(4, -6), ...p(114, -10), 'Vertebral column', showLabels);
    drawCallout(d, ...p(19, 54), ...p(114, 52), 'Femur', showLabels);
    drawCallout(d, ...p(21, 96), ...p(114, 96), 'Tibia & Fibula', showLabels);
  });
}

/**
 * Renders the Human Muscular System highlighting major superficial skeletal muscle groups.
 */
export function drawMuscularSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.52;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];
  const muscleFill = 'rgba(225, 29, 72, 0.34)';
  const muscleStroke = '#be123c';

  d.group({ className: 'ad-bio-muscular' }, () => {
    drawHeading(d, opts.title ?? 'Human Muscular System');

    // Head outline & Torso core
    d.ellipse(...p(0, -86), 16 * s, 19 * s, {
      fill: d.theme.surface,
      stroke: d.theme.muted,
      strokeWidth: 1.5,
    });
    // Pectorals
    d.ellipse(...p(-15, -42), 14 * s, 11 * s, { fill: muscleFill, stroke: muscleStroke, strokeWidth: 1.6 });
    d.ellipse(...p(15, -42), 14 * s, 11 * s, { fill: muscleFill, stroke: muscleStroke, strokeWidth: 1.6 });
    // Rectus abdominis segments
    for (let i = 0; i < 3; i++) {
      d.rect(...p(-12, -26 + i * 14), 10 * s, 11 * s, { rx: 3 * s, fill: muscleFill, stroke: muscleStroke, strokeWidth: 1.3 });
      d.rect(...p(2, -26 + i * 14), 10 * s, 11 * s, { rx: 3 * s, fill: muscleFill, stroke: muscleStroke, strokeWidth: 1.3 });
    }
    // Deltoids, Biceps, Quads & Calves
    for (const side of [-1, 1]) {
      d.ellipse(...p(side * 34, -46), 11 * s, 12 * s, { fill: muscleFill, stroke: muscleStroke, strokeWidth: 1.6 });
      d.ellipse(...p(side * 42, -16), 8 * s, 16 * s, { fill: muscleFill, stroke: muscleStroke, strokeWidth: 1.5 });
      d.ellipse(...p(side * 16, 52), 12 * s, 26 * s, { fill: muscleFill, stroke: muscleStroke, strokeWidth: 1.7 });
      d.ellipse(...p(side * 17, 98), 8 * s, 18 * s, { fill: muscleFill, stroke: muscleStroke, strokeWidth: 1.5 });
    }

    drawCallout(d, ...p(-36, -48), ...p(-116, -64), 'Deltoid', showLabels, muscleStroke);
    drawCallout(d, ...p(-44, -18), ...p(-116, -20), 'Biceps brachii', showLabels, muscleStroke);
    drawCallout(d, ...p(-18, 52), ...p(-116, 48), 'Quadriceps femoris', showLabels, muscleStroke);
    drawCallout(d, ...p(18, -44), ...p(114, -52), 'Pectoralis major', showLabels, muscleStroke);
    drawCallout(d, ...p(12, -4), ...p(114, -4), 'Rectus abdominis', showLabels, muscleStroke);
    drawCallout(d, ...p(19, 98), ...p(114, 96), 'Gastrocnemius', showLabels, muscleStroke);
  });
}

/**
 * Renders the Human Lymphatic System: Thymus, Spleen, Lymph Vessels & Node Clusters.
 */
export function drawLymphaticSystem(d: AkshaDiagram, opts: AnatomyOptions = {}): void {
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.52;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];
  const lymphCol = '#059669';

  d.group({ className: 'ad-bio-lymphatic' }, () => {
    drawHeading(d, opts.title ?? 'Human Lymphatic System');

    // Subtle body silhouette
    d.ellipse(...p(0, -84), 17 * s, 20 * s, { fill: 'none', stroke: d.theme.muted, strokeWidth: 1.4 });
    d.rect(...p(-34, -58), 68 * s, 96 * s, { rx: 16 * s, fill: 'none', stroke: d.theme.muted, strokeWidth: 1.4 });

    // Central thoracic duct & vessel branches
    d.line(...p(0, -64), ...p(0, 32), { stroke: lymphCol, strokeWidth: 2.6 });
    d.line(...p(-26, -42), ...p(26, -42), { stroke: lymphCol, strokeWidth: 1.8 });
    d.line(...p(0, 32), ...p(-20, 96), { stroke: lymphCol, strokeWidth: 2 });
    d.line(...p(0, 32), ...p(20, 96), { stroke: lymphCol, strokeWidth: 2 });

    // Thymus & Spleen
    d.ellipse(...p(0, -40), 12 * s, 9 * s, {
      fill: 'rgba(16, 185, 129, 0.35)',
      stroke: lymphCol,
      strokeWidth: 1.6,
    });
    d.ellipse(...p(22, -6), 11 * s, 15 * s, {
      fill: 'rgba(139, 92, 246, 0.3)',
      stroke: '#7c3aed',
      strokeWidth: 1.6,
    });

    // Lymph node clusters (Cervical, Axillary, Inguinal)
    for (const [nx, ny] of [
      [-10, -64],
      [10, -64],
      [-28, -42],
      [28, -42],
      [-16, 28],
      [16, 28],
    ]) {
      d.circle(...p(nx, ny), 4 * s, { fill: '#34d399', stroke: '#065f46', strokeWidth: 1.2 });
    }

    drawCallout(d, ...p(-12, -64), ...p(-118, -72), 'Cervical lymph nodes', showLabels, lymphCol);
    drawCallout(d, ...p(-28, -42), ...p(-118, -36), 'Axillary lymph nodes', showLabels, lymphCol);
    drawCallout(d, ...p(-16, 28), ...p(-118, 30), 'Inguinal lymph nodes', showLabels, lymphCol);
    drawCallout(d, ...p(10, -40), ...p(116, -46), 'Thymus & Thoracic duct', showLabels, lymphCol);
    drawCallout(d, ...p(24, -6), ...p(116, -4), 'Spleen', showLabels, '#7c3aed');
    drawCallout(d, ...p(18, 72), ...p(116, 72), 'Lymphatic vessels', showLabels, lymphCol);
  });
}

/**
 * Renders Botanical & Plant Biology diagrams: Plant Cell, Flower Anatomy, or Photosynthesis.
 */
export function drawPlantDiagram(d: AkshaDiagram, opts: PlantDiagramOptions = {}): void {
  const kind = opts.type ?? 'cell';
  const cx = opts.cx ?? d.width * 0.5;
  const cy = opts.cy ?? d.height * 0.54;
  const s = opts.scale ?? Math.min(d.width / 560, d.height / 320);
  const showLabels = opts.showLabels !== false;
  const p = (dx: number, dy: number): [number, number] => [cx + dx * s, cy + dy * s];

  d.group({ className: `ad-bio-plant ad-bio-plant-${kind}` }, () => {
    if (kind === 'flower') {
      drawHeading(d, opts.title ?? 'Longitudinal Section of a Flower');

      // Stem & Receptacle + Sepals
      d.rect(...p(-5, 42), 10 * s, 56 * s, { fill: '#16a34a', stroke: '#15803d', strokeWidth: 1.5 });
      d.path(
        `M ${p(-36, 46)[0]} ${p(-36, 46)[1]} Q ${p(0, 34)[0]} ${p(0, 34)[1]}, ${p(36, 46)[0]} ${p(36, 46)[1]} Q ${p(0, 56)[0]} ${p(0, 56)[1]}, ${p(-36, 46)[0]} ${p(-36, 46)[1]} Z`,
        { fill: '#4ade80', stroke: '#15803d', strokeWidth: 1.6 }
      );
      // Petals
      d.path(
        `M ${p(-16, 36)[0]} ${p(-16, 36)[1]} C ${p(-92, -16)[0]} ${p(-92, -16)[1]}, ${p(-68, -82)[0]} ${p(-68, -82)[1]}, ${p(-18, -32)[0]} ${p(-18, -32)[1]}`,
        { fill: 'rgba(244, 114, 182, 0.34)', stroke: '#db2777', strokeWidth: 2 }
      );
      d.path(
        `M ${p(16, 36)[0]} ${p(16, 36)[1]} C ${p(92, -16)[0]} ${p(92, -16)[1]}, ${p(68, -82)[0]} ${p(68, -82)[1]}, ${p(18, -32)[0]} ${p(18, -32)[1]}`,
        { fill: 'rgba(244, 114, 182, 0.34)', stroke: '#db2777', strokeWidth: 2 }
      );
      // Carpel (Stigma, Style, Ovary + Ovules)
      d.ellipse(...p(0, 22), 20 * s, 22 * s, {
        fill: 'rgba(132, 204, 22, 0.32)',
        stroke: '#65a30d',
        strokeWidth: 2,
      });
      d.circle(...p(0, 22), 6 * s, { fill: '#fef08a', stroke: '#ca8a04', strokeWidth: 1.2 });
      d.rect(...p(-5, -48), 10 * s, 50 * s, { fill: '#bef264', stroke: '#65a30d', strokeWidth: 1.6 });
      d.ellipse(...p(0, -52), 14 * s, 6 * s, { fill: '#a3e635', stroke: '#4d7c0f', strokeWidth: 1.6 });

      // Stamens (Filaments + Anthers)
      for (const side of [-1, 1]) {
        d.line(...p(side * 14, 28), ...p(side * 42, -32), { stroke: '#ca8a04', strokeWidth: 2 });
        d.ellipse(...p(side * 44, -36), 9 * s, 5 * s, {
          fill: '#facc15',
          stroke: '#a16207',
          strokeWidth: 1.5,
        });
      }

      drawCallout(d, ...p(-62, -26), ...p(-118, -36), 'Petal (Corolla)', showLabels, '#db2777');
      drawCallout(d, ...p(-44, -36), ...p(-118, -68), 'Anther & Filament', showLabels, '#a16207');
      drawCallout(d, ...p(-26, 44), ...p(-116, 48), 'Sepal (Calyx)', showLabels, '#15803d');
      drawCallout(d, ...p(12, -52), ...p(116, -60), 'Stigma & Style', showLabels, '#4d7c0f');
      drawCallout(d, ...p(18, 22), ...p(116, 20), 'Ovary & Ovule', showLabels, '#65a30d');
    } else if (kind === 'photosynthesis') {
      drawHeading(d, opts.title ?? 'Photosynthesis in a Chloroplast');

      d.ellipse(...p(0, 6), 96 * s, 58 * s, {
        fill: 'rgba(34, 197, 94, 0.22)',
        stroke: '#16a34a',
        strokeWidth: 2.5,
      });
      // Grana thylakoid stacks
      for (const gx of [-42, 0, 42]) {
        for (let r = 0; r < 3; r++) {
          d.rect(...p(gx - 14, -10 + r * 11), 28 * s, 8 * s, {
            rx: 4 * s,
            fill: '#15803d',
            stroke: '#14532d',
            strokeWidth: 1,
          });
        }
      }
      d.arrow(p(-118, -56), p(-52, -22), { stroke: '#eab308', strokeWidth: 2.4, label: 'Sunlight' });
      d.arrow(p(-130, 12), p(-94, 12), { stroke: '#0284c7', strokeWidth: 2.2, label: 'H2O + CO2' });
      d.arrow(p(94, 12), p(142, 12), { stroke: '#dc2626', strokeWidth: 2.2, label: 'C6H12O6 + O2' });
      d.smartText(...p(0, 80), 'Light Reaction (Thylakoids) + Calvin Cycle (Stroma)', {
        fontSize: 11,
        fill: d.theme.muted,
      });
    } else {
      drawHeading(d, opts.title ?? 'Eukaryotic Plant Cell Structure');

      // Rigid cell wall & inner membrane
      d.rect(...p(-104, -76), 208 * s, 156 * s, {
        rx: 18 * s,
        fill: 'rgba(34, 197, 94, 0.14)',
        stroke: '#15803d',
        strokeWidth: 4 * s,
      });
      d.rect(...p(-96, -68), 192 * s, 140 * s, {
        rx: 14 * s,
        fill: 'none',
        stroke: '#4ade80',
        strokeWidth: 1.5,
      });

      // Large central vacuole
      d.ellipse(...p(-20, 6), 56 * s, 44 * s, {
        fill: 'rgba(56, 189, 248, 0.24)',
        stroke: '#0284c7',
        strokeWidth: 1.8,
      });
      // Nucleus + Nucleolus
      d.circle(...p(54, -22), 24 * s, {
        fill: 'rgba(139, 92, 246, 0.26)',
        stroke: '#7c3aed',
        strokeWidth: 2,
      });
      d.circle(...p(54, -22), 8 * s, { fill: '#6d28d9', stroke: '#4c1d95', strokeWidth: 1.2 });

      // Chloroplasts & Mitochondrion
      d.ellipse(...p(-58, -46), 18 * s, 9 * s, { fill: '#22c55e', stroke: '#14532d', strokeWidth: 1.4 });
      d.ellipse(...p(54, 42), 18 * s, 9 * s, { fill: '#22c55e', stroke: '#14532d', strokeWidth: 1.4 });
      d.ellipse(...p(-58, 52), 16 * s, 8 * s, { fill: '#fb923c', stroke: '#c2410c', strokeWidth: 1.4 });

      drawCallout(d, ...p(-102, -32), ...p(-132, -34), 'Cell wall', showLabels, '#15803d');
      drawCallout(d, ...p(-58, -46), ...p(-132, -62), 'Chloroplast', showLabels, '#15803d');
      drawCallout(d, ...p(-46, 12), ...p(-132, 12), 'Central vacuole', showLabels, '#0284c7');
      drawCallout(d, ...p(-58, 52), ...p(-132, 54), 'Mitochondrion', showLabels, '#c2410c');
      drawCallout(d, ...p(74, -24), ...p(132, -30), 'Nucleus & Nucleolus', showLabels, '#7c3aed');
      drawCallout(d, ...p(64, 42), ...p(132, 42), 'Chloroplast', showLabels, '#15803d');
    }
  });
}
