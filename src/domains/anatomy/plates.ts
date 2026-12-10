import type { AkshaDiagram } from '../../core/canvas.js';
import {
  addLinearGradient,
  addRadialGradient,
  drawFigureHeader,
} from '../../core/svgDefs.js';
import { scopeSvgIds } from '../../core/svgFragment.js';
import { getBioPalette, resolveRegionStyle } from '../bioTheme.js';
import { renderAnatomyLabels } from './labeling.js';
import { getAnatomySvgAsset } from './packs/index.js';
import { computeAnatomyStageBox } from './renderer.js';
import type { AnatomyStructureAnchor, ExtendedAnatomyOptions } from './types.js';

function createBoxMapper(box: { x: number; y: number; w: number; h: number }) {
  const p = (nx: number, ny: number): [number, number] => [box.x + nx * box.w, box.y + ny * box.h];
  const pt = (nx: number, ny: number): string => {
    const [x, y] = p(nx, ny);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  return { p, pt };
}

/**
 * High-detail Human Urinary System composed from Servier Medical Art kidneys & bladder
 * connected with anatomically accurate abdominal aorta, IVC, adrenal glands, renal vessels & ureters.
 */
export const URINARY_SYSTEM_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'adrenal-gland', name: 'Adrenal gland', scientificName: 'Glandula suprarenalis', layer: 'endocrine', x: 0.30, y: 0.14, side: 'left', description: 'Suprarenal endocrine gland seated atop the superior renal pole.' },
  { id: 'right-kidney', name: 'Right kidney (external)', scientificName: 'Ren dexter', layer: 'organs', x: 0.25, y: 0.27, side: 'left', description: 'Retroperitoneal bean-shaped organ slightly lower than the left kidney due to the liver.' },
  { id: 'renal-artery', name: 'Renal artery & vein', scientificName: 'A. et V. renalis', layer: 'vessels', x: 0.39, y: 0.24, side: 'left', description: 'Delivers ~20% of cardiac output to the kidneys for filtration.' },
  { id: 'abdominal-aorta', name: 'Abdominal aorta', scientificName: 'Aorta abdominalis', layer: 'vessels', x: 0.53, y: 0.36, side: 'right', description: 'Major arterial trunk supplying oxygenated blood to the renal arteries.' },
  { id: 'inferior-vena-cava', name: 'Inferior vena cava', scientificName: 'Vena cava inferior', layer: 'vessels', x: 0.45, y: 0.46, side: 'left', description: 'Returns filtered venous blood from the renal veins to the right atrium.' },
  { id: 'left-kidney', name: 'Left kidney (coronal section)', scientificName: 'Ren sinister', layer: 'organs', x: 0.75, y: 0.23, side: 'right', description: 'Longitudinal cutaway revealing outer renal cortex, medullary pyramids & renal pelvis.' },
  { id: 'renal-pelvis', name: 'Renal pelvis & calyces', scientificName: 'Pelvis renalis', layer: 'organs', x: 0.67, y: 0.26, side: 'right', description: 'Funnel-shaped collecting chamber channeling urine into the ureter.' },
  { id: 'ureter', name: 'Ureters', scientificName: 'Ureteres', layer: 'ducts', x: 0.34, y: 0.57, side: 'left', description: 'Muscular retroperitoneal tubes propelling urine via peristalsis to the bladder.' },
  { id: 'urinary-bladder', name: 'Urinary bladder', scientificName: 'Vesica urinaria', layer: 'organs', x: 0.50, y: 0.78, side: 'right', description: 'Distensible muscular reservoir lined with transitional epithelium and detrusor muscle.' },
  { id: 'urethra', name: 'Urethra', scientificName: 'Urethra', layer: 'ducts', x: 0.50, y: 0.94, side: 'right', description: 'Fibromuscular canal conducting urine from the internal urethral orifice to the exterior.' },
];

export function drawUrinarySystemPlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 0.78, opts, true);
  const { p, pt } = createBoxMapper(box);
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  drawFigureHeader(
    d,
    opts.title ?? 'Human Urinary & Excretory System',
    'Kidneys (External & Coronal Section), Renal Vasculature, Ureters, Bladder & Urethra'
  );

  // Subtle retroperitoneal trunk silhouette
  d.path(
    `M ${pt(0.14, 0.04)} C ${pt(0.10, 0.45)}, ${pt(0.14, 0.85)}, ${pt(0.28, 0.98)} L ${pt(0.72, 0.98)} C ${pt(0.86, 0.85)}, ${pt(0.90, 0.45)}, ${pt(0.86, 0.04)} Z`,
    { fill: pal.silhouetteFill, stroke: pal.silhouetteStroke, strokeWidth: 1, opacity: 0.35 }
  );

  // Abdominal Aorta & Inferior Vena Cava
  const ivcS = rs('inferior-vena-cava', pal.deoxyStroke, 1.3);
  d.path(`M ${pt(0.43, 0.04)} L ${pt(0.47, 0.04)} L ${pt(0.47, 0.58)} L ${pt(0.36, 0.72)} L ${pt(0.33, 0.70)} L ${pt(0.43, 0.56)} Z`, {
    fill: pal.deoxyLight,
    ...ivcS,
  });
  d.path(`M ${pt(0.46, 0.56)} L ${pt(0.60, 0.72)} L ${pt(0.57, 0.74)} L ${pt(0.44, 0.58)} Z`, {
    fill: pal.deoxyLight,
    ...ivcS,
  });

  const aoS = rs('abdominal-aorta', pal.oxyStroke, 1.3);
  d.path(`M ${pt(0.51, 0.04)} L ${pt(0.55, 0.04)} L ${pt(0.55, 0.56)} L ${pt(0.66, 0.72)} L ${pt(0.63, 0.74)} L ${pt(0.53, 0.58)} L ${pt(0.41, 0.74)} L ${pt(0.38, 0.72)} L ${pt(0.51, 0.56)} Z`, {
    fill: pal.oxyMid,
    ...aoS,
  });

  // Renal arteries & veins
  const rvS = rs('renal-artery', pal.deoxyStroke, 1.2);
  d.path(`M ${pt(0.44, 0.22)} L ${pt(0.33, 0.25)} L ${pt(0.33, 0.28)} L ${pt(0.44, 0.25)} Z`, { fill: pal.deoxyLight, ...rvS });
  d.path(`M ${pt(0.47, 0.20)} L ${pt(0.65, 0.22)} L ${pt(0.65, 0.25)} L ${pt(0.47, 0.23)} Z`, { fill: pal.deoxyLight, ...rvS });
  d.path(`M ${pt(0.51, 0.20)} L ${pt(0.34, 0.23)} L ${pt(0.34, 0.25)} L ${pt(0.51, 0.22)} Z`, { fill: pal.oxyMid, stroke: pal.oxyStroke, strokeWidth: 1.1 });
  d.path(`M ${pt(0.55, 0.19)} L ${pt(0.65, 0.20)} L ${pt(0.65, 0.22)} L ${pt(0.55, 0.21)} Z`, { fill: pal.oxyMid, stroke: pal.oxyStroke, strokeWidth: 1.1 });

  // Ureters
  const urS = rs('ureter', pal.conductionColor, 1.4);
  d.path(`M ${pt(0.34, 0.30)} C ${pt(0.33, 0.48)}, ${pt(0.34, 0.62)}, ${pt(0.43, 0.75)}`, {
    fill: 'none',
    stroke: pal.nerveMid,
    strokeWidth: Math.max(4, box.w * 0.018),
    opacity: urS.opacity,
  });
  d.path(`M ${pt(0.65, 0.27)} C ${pt(0.66, 0.46)}, ${pt(0.65, 0.61)}, ${pt(0.57, 0.75)}`, {
    fill: 'none',
    stroke: pal.nerveMid,
    strokeWidth: Math.max(4, box.w * 0.018),
    opacity: urS.opacity,
  });

  // Embed Servier Right Kidney (external) & Left Kidney (longitudinal section) & Bladder
  const embedServierPart = (assetKey: string, nx: number, ny: number, targetWFrac: number, flipX = false) => {
    const asset = getAnatomySvgAsset(assetKey);
    if (!asset) return;
    const vb = asset.contentBox ?? asset.viewBox;
    const targetW = box.w * targetWFrac;
    const sc = targetW / vb[2];
    const [tx, ty] = p(nx, ny);
    const transform = flipX
      ? `translate(${(tx + targetW).toFixed(1)}, ${ty.toFixed(1)}) scale(${(-sc).toFixed(4)}, ${sc.toFixed(4)}) translate(${-vb[0]}, ${-vb[1]})`
      : `translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${sc.toFixed(4)}) translate(${-vb[0]}, ${-vb[1]})`;
    const gEl = d.pushGroup({ transform });
    const scoped = scopeSvgIds(asset.markup, (id) => d.nextId(`ur-${assetKey}-${id}`));
    d.appendMarkup(scoped, gEl);
    d.popGroup();
  };

  embedServierPart('kidney-external', 0.17, 0.14, 0.20, false);
  embedServierPart('kidney-section', 0.61, 0.11, 0.22, true);
  embedServierPart('bladder', 0.37, 0.67, 0.26, false);

  // Adrenal glands sitting on superior poles
  const adrS = rs('adrenal-gland', pal.nerveStroke, 1.2);
  d.path(`M ${pt(0.24, 0.16)} Q ${pt(0.28, 0.08)}, ${pt(0.34, 0.16)} Q ${pt(0.29, 0.18)}, ${pt(0.24, 0.16)} Z`, { fill: pal.nerveLight, ...adrS });
  d.path(`M ${pt(0.66, 0.13)} Q ${pt(0.71, 0.06)}, ${pt(0.76, 0.13)} Q ${pt(0.71, 0.15)}, ${pt(0.66, 0.13)} Z`, { fill: pal.nerveLight, ...adrS });

  renderAnatomyLabels(d, URINARY_SYSTEM_STRUCTURES, box, pal, opts);
}

/**
 * Long Bone Internal Anatomy & Osteon (Compact vs. Spongy Bone) Medical Plate.
 */
export const LONG_BONE_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'articular-cartilage', name: 'Articular cartilage', scientificName: 'Cartilago articularis', layer: 'cartilage', x: 0.36, y: 0.07, side: 'left', description: 'Hyaline cartilage covering the epiphyseal joint surface.' },
  { id: 'spongy-bone', name: 'Spongy (cancellous) bone', scientificName: 'Substantia spongiosa', layer: 'trabeculae', x: 0.34, y: 0.17, side: 'left', description: 'Trabecular lattice housing red bone marrow.' },
  { id: 'epiphyseal-line', name: 'Epiphyseal line', scientificName: 'Linea epiphysialis', layer: 'bone', x: 0.32, y: 0.24, side: 'left', description: 'Ossified remnant of the epiphyseal growth plate.' },
  { id: 'compact-bone', name: 'Compact (cortical) bone', scientificName: 'Substantia compacta', layer: 'cortex', x: 0.29, y: 0.44, side: 'left', description: 'Dense lamellar bone organized into Haversian osteons.' },
  { id: 'periosteum', name: 'Periosteum', scientificName: 'Periosteum', layer: 'membrane', x: 0.26, y: 0.62, side: 'left', description: 'Vascular fibrous sheath surrounding the diaphysis.' },
  { id: 'medullary-cavity', name: 'Medullary cavity & Yellow marrow', scientificName: 'Cavitas medullaris', layer: 'marrow', x: 0.35, y: 0.54, side: 'right', description: 'Central shaft cavity containing adipose yellow marrow.' },
  { id: 'endosteum', name: 'Endosteum', scientificName: 'Endosteum', layer: 'membrane', x: 0.38, y: 0.42, side: 'right', description: 'Thin cellular lining of the medullary cavity.' },
  { id: 'nutrient-artery', name: 'Nutrient artery', scientificName: 'Arteria nutricia', layer: 'vessels', x: 0.41, y: 0.58, side: 'right', description: 'Supplies the diaphyseal cortex and marrow via nutrient foramen.' },
  { id: 'osteon', name: 'Osteon (Haversian system)', scientificName: 'Osteonum', layer: 'micro', x: 0.76, y: 0.42, side: 'right', description: 'Concentric lamellae surrounding a central neurovascular canal.' },
];

export function drawLongBonePlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 1.05, opts, true);
  const { p, pt } = createBoxMapper(box);
  const themeKey = d.theme.name;
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const boneGrad = addLinearGradient(d, `lb-bone-${themeKey}`, [
    { offset: '0%', color: pal.boneLight },
    { offset: '50%', color: pal.boneMid },
    { offset: '100%', color: pal.boneDark },
  ]);

  drawFigureHeader(
    d,
    opts.title ?? 'Long Bone Internal Anatomy & Compact Bone Microstructure',
    'Epiphysis, Diaphysis, Trabecular Spongy Bone, Medullary Cavity & Haversian Osteon Inset'
  );

  // Outer bone shaft & condyles
  const compS = rs('compact-bone', pal.boneStroke, 1.7);
  d.path(
    `M ${pt(0.24, 0.14)} C ${pt(0.20, 0.06)}, ${pt(0.32, 0.03)}, ${pt(0.38, 0.08)} C ${pt(0.45, 0.05)}, ${pt(0.50, 0.12)}, ${pt(0.43, 0.22)} L ${pt(0.40, 0.34)} L ${pt(0.40, 0.72)} C ${pt(0.47, 0.80)}, ${pt(0.48, 0.93)}, ${pt(0.38, 0.94)} C ${pt(0.35, 0.91)}, ${pt(0.33, 0.91)}, ${pt(0.30, 0.94)} C ${pt(0.21, 0.93)}, ${pt(0.22, 0.80)}, ${pt(0.28, 0.72)} L ${pt(0.28, 0.34)} Z`,
    { fill: boneGrad, ...compS }
  );

  // Articular cartilage caps
  const cartS = rs('articular-cartilage', pal.csfStroke, 1.3);
  d.path(`M ${pt(0.24, 0.11)} C ${pt(0.24, 0.05)}, ${pt(0.35, 0.04)}, ${pt(0.44, 0.09)}`, {
    fill: 'none',
    stroke: pal.csfStroke,
    strokeWidth: 4.5,
    opacity: cartS.opacity,
  });
  d.path(`M ${pt(0.24, 0.91)} C ${pt(0.30, 0.96)}, ${pt(0.39, 0.96)}, ${pt(0.44, 0.90)}`, {
    fill: 'none',
    stroke: pal.csfStroke,
    strokeWidth: 4.5,
    opacity: cartS.opacity,
  });

  // Spongy bone trabeculae in proximal & distal epiphyses
  const spS = rs('spongy-bone', pal.oxyMid, 1.1);
  d.path(
    `M ${pt(0.26, 0.12)} C ${pt(0.30, 0.08)}, ${pt(0.40, 0.08)}, ${pt(0.42, 0.18)} L ${pt(0.38, 0.28)} L ${pt(0.30, 0.28)} Z`,
    { fill: pal.myoLight, ...spS }
  );
  d.path(
    `M ${pt(0.29, 0.76)} L ${pt(0.39, 0.76)} L ${pt(0.42, 0.88)} C ${pt(0.37, 0.92)}, ${pt(0.30, 0.92)}, ${pt(0.26, 0.88)} Z`,
    { fill: pal.myoLight, ...spS }
  );

  // Medullary cavity + yellow marrow
  const medS = rs('medullary-cavity', pal.conductionColor, 1.2);
  d.path(
    `M ${pt(0.31, 0.29)} L ${pt(0.37, 0.29)} L ${pt(0.37, 0.74)} L ${pt(0.31, 0.74)} Z`,
    { fill: pal.nerveLight, ...medS }
  );

  // Epiphyseal line
  const epiS = rs('epiphyseal-line', pal.boneStroke, 1.4);
  d.path(`M ${pt(0.27, 0.24)} Q ${pt(0.34, 0.22)}, ${pt(0.41, 0.24)}`, { fill: 'none', dash: '3 2', ...epiS });

  // Periosteum peel & nutrient artery
  const perS = rs('periosteum', pal.lymphStroke, 1.4);
  d.path(`M ${pt(0.28, 0.50)} L ${pt(0.24, 0.64)} L ${pt(0.28, 0.66)}`, { fill: pal.lymphNode, opacity: 0.45 * perS.opacity, stroke: perS.stroke, strokeWidth: 1.2 });

  const nutS = rs('nutrient-artery', pal.oxyMid, 1.8);
  d.path(`M ${pt(0.45, 0.62)} Q ${pt(0.39, 0.58)}, ${pt(0.35, 0.52)} L ${pt(0.34, 0.36)}`, { fill: 'none', ...nutS });
  d.path(`M ${pt(0.35, 0.52)} L ${pt(0.34, 0.68)}`, { fill: 'none', ...nutS });

  // Osteon (Haversian System) zoomed inset on right
  const ostS = rs('osteon', pal.boneStroke, 1.5);
  const [ocx, ocy] = p(0.76, 0.46);
  const or = Math.min(box.w, box.h) * 0.20;
  d.line(...p(0.40, 0.44), ocx - or, ocy - or * 0.4, { stroke: d.theme.muted, strokeWidth: 1, dash: '4 3' });
  d.line(...p(0.40, 0.48), ocx - or, ocy + or * 0.4, { stroke: d.theme.muted, strokeWidth: 1, dash: '4 3' });

  d.circle(ocx, ocy, or, { fill: boneGrad, ...ostS });
  for (const frac of [0.8, 0.6, 0.4]) {
    d.circle(ocx, ocy, or * frac, { fill: 'none', stroke: pal.boneStroke, strokeWidth: 0.9, opacity: 0.6 * ostS.opacity });
  }
  // Haversian canal with artery, vein & nerve
  d.circle(ocx, ocy, or * 0.2, { fill: pal.paperBg, stroke: pal.boneStroke, strokeWidth: 1.2 });
  d.circle(ocx - 3, ocy - 2, 3.2, { fill: pal.oxyMid, stroke: 'none' });
  d.circle(ocx + 3, ocy + 2, 3.2, { fill: pal.deoxyMid, stroke: 'none' });
  d.circle(ocx + 2, ocy - 3, 2, { fill: pal.conductionColor, stroke: 'none' });
  // Osteocytes in lacunae
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    d.ellipse(ocx + Math.cos(a) * or * 0.6, ocy + Math.sin(a) * or * 0.6, 3.5, 1.8, {
      fill: pal.inkMuted,
      stroke: 'none',
      opacity: 0.75,
    });
  }
  d.text(ocx, ocy + or + 14, 'Osteon (Haversian System)', { fontSize: 10, weight: 700, fill: d.theme.fg });

  renderAnatomyLabels(d, LONG_BONE_STRUCTURES, box, pal, opts);
}

/**
 * Male Reproductive System — Anatomically Accurate Sagittal Pelvic Section.
 */
export const MALE_REPRODUCTIVE_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'urinary-bladder', name: 'Urinary bladder', scientificName: 'Vesica urinaria', layer: 'urinary', x: 0.45, y: 0.24, side: 'right', description: 'Muscular urine reservoir positioned superior to the prostate.' },
  { id: 'vas-deferens', name: 'Vas deferens (Ductus deferens)', scientificName: 'Ductus deferens', layer: 'ducts', x: 0.28, y: 0.18, side: 'left', description: 'Muscular tube transporting spermatozoa from epididymis to ejaculatory duct.' },
  { id: 'seminal-vesicle', name: 'Seminal vesicle', scientificName: 'Vesicula seminalis', layer: 'glands', x: 0.68, y: 0.30, side: 'right', description: 'Secretes fructose-rich alkaline seminal fluid.' },
  { id: 'prostate', name: 'Prostate gland', scientificName: 'Prostata', layer: 'glands', x: 0.53, y: 0.44, side: 'right', description: 'Surrounds the prostatic urethra; secretes milky prostatic fluid.' },
  { id: 'rectum', name: 'Rectum', scientificName: 'Rectum', layer: 'digestive', x: 0.78, y: 0.48, side: 'right', description: 'Terminal pelvic segment of the large intestine posterior to the prostate.' },
  { id: 'pubic-symphysis', name: 'Pubic symphysis', scientificName: 'Symphysis pubica', layer: 'skeletal', x: 0.28, y: 0.40, side: 'left', description: 'Fibrocartilaginous anterior pelvic joint.' },
  { id: 'penis', name: 'Corpus cavernosum & spongiosum', scientificName: 'Corpora cavernosa penis', layer: 'erectile', x: 0.26, y: 0.60, side: 'left', description: 'Three cylindrical columns of vascular erectile tissue.' },
  { id: 'urethra', name: 'Urethra', scientificName: 'Urethra masculina', layer: 'ducts', x: 0.22, y: 0.74, side: 'left', description: 'Shared urinary and reproductive conduit through prostate and corpus spongiosum.' },
  { id: 'epididymis', name: 'Epididymis', scientificName: 'Epididymis', layer: 'gonads', x: 0.59, y: 0.73, side: 'right', description: 'Coiled duct along the posterior testis where sperm mature and are stored.' },
  { id: 'testis', name: 'Testis (Testicle)', scientificName: 'Testis', layer: 'gonads', x: 0.48, y: 0.80, side: 'right', description: 'Site of spermatogenesis in seminiferous tubules and testosterone synthesis.' },
  { id: 'scrotum', name: 'Scrotum', scientificName: 'Scrotum', layer: 'external', x: 0.44, y: 0.93, side: 'left', description: 'Thermoregulatory fibromuscular pouch housing the testes.' },
];

export function drawMaleReproductivePlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 0.86, opts, true);
  const { p, pt } = createBoxMapper(box);
  const themeKey = d.theme.name;
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  const bladderGrad = addRadialGradient(d, `mr-blad-${themeKey}`, [
    { offset: '0%', color: pal.cortexLight },
    { offset: '100%', color: pal.oxyMid, opacity: 0.85 },
  ]);
  const testisGrad = addRadialGradient(d, `mr-test-${themeKey}`, [
    { offset: '0%', color: pal.boneLight },
    { offset: '100%', color: pal.boneDark },
  ]);

  drawFigureHeader(
    d,
    opts.title ?? 'Human Male Reproductive System',
    'Sagittal Pelvic Cross-Section: Bladder, Prostate, Seminal Vesicle, Vas Deferens, Urethra & Testis'
  );

  // Pelvic sagittal contour
  d.path(
    `M ${pt(0.16, 0.08)} L ${pt(0.18, 0.48)} C ${pt(0.10, 0.62)}, ${pt(0.10, 0.80)}, ${pt(0.17, 0.90)} C ${pt(0.24, 0.93)}, ${pt(0.30, 0.82)}, ${pt(0.32, 0.66)} C ${pt(0.34, 0.88)}, ${pt(0.46, 0.98)}, ${pt(0.60, 0.90)} C ${pt(0.70, 0.82)}, ${pt(0.70, 0.66)}, ${pt(0.86, 0.64)} L ${pt(0.86, 0.08)} Z`,
    { fill: pal.silhouetteFill, stroke: pal.silhouetteStroke, strokeWidth: 1.2, opacity: 0.48 }
  );

  // Sacrum & Rectum posteriorly
  const recS = rs('rectum', pal.oxyStroke, 1.3);
  d.path(`M ${pt(0.70, 0.14)} C ${pt(0.66, 0.42)}, ${pt(0.68, 0.56)}, ${pt(0.82, 0.58)} L ${pt(0.84, 0.14)} Z`, {
    fill: pal.cortexMid,
    ...recS,
  });

  // Pubic symphysis
  const pubS = rs('pubic-symphysis', pal.boneStroke, 1.4);
  d.ellipse(...p(0.27, 0.40), box.w * 0.045, box.h * 0.065, { fill: pal.boneLight, ...pubS });

  // Urinary bladder
  const bladS = rs('urinary-bladder', pal.oxyStroke, 1.6);
  d.path(
    `M ${pt(0.30, 0.25)} C ${pt(0.36, 0.12)}, ${pt(0.58, 0.12)}, ${pt(0.60, 0.28)} C ${pt(0.60, 0.38)}, ${pt(0.50, 0.40)}, ${pt(0.42, 0.39)} C ${pt(0.33, 0.38)}, ${pt(0.28, 0.32)}, ${pt(0.30, 0.25)} Z`,
    { fill: bladderGrad, ...bladS }
  );

  // Seminal vesicle & Ejaculatory duct
  const semS = rs('seminal-vesicle', pal.nerveStroke, 1.4);
  d.path(`M ${pt(0.57, 0.38)} C ${pt(0.64, 0.26)}, ${pt(0.74, 0.24)}, ${pt(0.70, 0.34)} C ${pt(0.66, 0.40)}, ${pt(0.59, 0.42)}, ${pt(0.54, 0.42)} Z`, {
    fill: pal.nerveMid,
    ...semS,
  });

  // Prostate gland
  const prosS = rs('prostate', pal.oxyStroke, 1.5);
  d.path(`M ${pt(0.42, 0.39)} C ${pt(0.40, 0.50)}, ${pt(0.58, 0.52)}, ${pt(0.58, 0.40)} Z`, {
    fill: pal.cortexLight,
    ...prosS,
  });

  // Penis erectile columns (corpus cavernosum + spongiosum) & Glans
  const penS = rs('penis', pal.oxyStroke, 1.5);
  d.path(
    `M ${pt(0.32, 0.45)} C ${pt(0.20, 0.54)}, ${pt(0.14, 0.70)}, ${pt(0.14, 0.85)} C ${pt(0.14, 0.90)}, ${pt(0.24, 0.91)}, ${pt(0.26, 0.84)} C ${pt(0.28, 0.72)}, ${pt(0.36, 0.56)}, ${pt(0.43, 0.50)} Z`,
    { fill: pal.cortexMid, ...penS }
  );
  d.path(
    `M ${pt(0.33, 0.47)} C ${pt(0.24, 0.55)}, ${pt(0.18, 0.68)}, ${pt(0.17, 0.80)} L ${pt(0.22, 0.81)} C ${pt(0.24, 0.68)}, ${pt(0.30, 0.56)}, ${pt(0.37, 0.49)} Z`,
    { fill: pal.myoMid, stroke: pal.oxyDark, strokeWidth: 1, opacity: penS.opacity }
  );

  // Urethra (prostatic -> membranous -> spongy)
  const ureS = rs('urethra', pal.oxyDark, 3.6);
  d.path(`M ${pt(0.48, 0.38)} L ${pt(0.48, 0.50)} C ${pt(0.40, 0.54)}, ${pt(0.24, 0.62)}, ${pt(0.19, 0.88)}`, {
    fill: 'none',
    ...ureS,
  });
  d.path(`M ${pt(0.48, 0.38)} L ${pt(0.48, 0.50)} C ${pt(0.40, 0.54)}, ${pt(0.24, 0.62)}, ${pt(0.19, 0.88)}`, {
    fill: 'none',
    stroke: pal.cortexLight,
    strokeWidth: 1.6,
    opacity: ureS.opacity,
  });

  // Scrotum, Testis (with lobules), Epididymis, Vas Deferens
  const scrS = rs('scrotum', pal.oxyStroke, 1.4);
  d.path(`M ${pt(0.36, 0.64)} C ${pt(0.34, 0.92)}, ${pt(0.50, 0.98)}, ${pt(0.62, 0.86)} C ${pt(0.66, 0.76)}, ${pt(0.62, 0.64)}, ${pt(0.54, 0.60)}`, {
    fill: pal.silhouetteFill,
    ...scrS,
  });

  const testS = rs('testis', pal.boneStroke, 1.5);
  d.ellipse(...p(0.48, 0.79), box.w * 0.085, box.h * 0.095, { fill: testisGrad, ...testS });
  // Seminiferous lobule septa
  for (const ang of [-0.5, 0, 0.5]) {
    d.line(
      ...p(0.48, 0.79),
      ...p(0.48 + Math.cos(ang) * 0.07, 0.79 + Math.sin(ang) * 0.07),
      { stroke: pal.boneStroke, strokeWidth: 0.8, opacity: 0.5 * testS.opacity }
    );
  }

  const epiS = rs('epididymis', pal.nerveStroke, 1.3);
  d.path(`M ${pt(0.48, 0.69)} C ${pt(0.60, 0.68)}, ${pt(0.62, 0.80)}, ${pt(0.54, 0.88)}`, {
    fill: 'none',
    stroke: pal.nerveMid,
    strokeWidth: 6,
    opacity: epiS.opacity,
  });

  const vasS = rs('vas-deferens', pal.oxyMid, 2.8);
  d.path(
    `M ${pt(0.54, 0.88)} C ${pt(0.46, 0.64)}, ${pt(0.24, 0.44)}, ${pt(0.27, 0.20)} C ${pt(0.30, 0.07)}, ${pt(0.66, 0.07)}, ${pt(0.64, 0.28)} C ${pt(0.62, 0.34)}, ${pt(0.56, 0.38)}, ${pt(0.52, 0.41)}`,
    { fill: 'none', ...vasS }
  );

  renderAnatomyLabels(d, MALE_REPRODUCTIVE_STRUCTURES, box, pal, opts);
}

/**
 * Complete Human Endocrine System Plate.
 */
export const ENDOCRINE_SYSTEM_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'hypothalamus', name: 'Hypothalamus', scientificName: 'Hypothalamus', layer: 'cns', x: 0.48, y: 0.09, side: 'left', description: 'Neuroendocrine link regulating pituitary hormone release.' },
  { id: 'pituitary', name: 'Pituitary gland', scientificName: 'Hypophysis', layer: 'cns', x: 0.48, y: 0.12, side: 'left', description: 'Master gland secreting GH, TSH, ACTH, FSH, LH, oxytocin & ADH.' },
  { id: 'pineal', name: 'Pineal gland', scientificName: 'Glandula pinealis', layer: 'cns', x: 0.54, y: 0.08, side: 'right', description: 'Secretes melatonin to regulate circadian sleep-wake rhythms.' },
  { id: 'thyroid', name: 'Thyroid gland', scientificName: 'Glandula thyroidea', layer: 'neck', x: 0.47, y: 0.21, side: 'left', description: 'Butterfly-shaped gland producing T3, T4, and calcitonin.' },
  { id: 'parathyroid', name: 'Parathyroid glands', scientificName: 'Glandulae parathyroideae', layer: 'neck', x: 0.54, y: 0.21, side: 'right', description: 'Four posterior nodules regulating serum Ca2+ via PTH.' },
  { id: 'thymus', name: 'Thymus', scientificName: 'Thymus', layer: 'thorax', x: 0.50, y: 0.29, side: 'right', description: 'Produces thymosin for T-lymphocyte maturation.' },
  { id: 'adrenal', name: 'Adrenal glands', scientificName: 'Glandulae suprarenales', layer: 'abdomen', x: 0.43, y: 0.41, side: 'left', description: 'Cortex (cortisol, aldosterone) & medulla (epinephrine).' },
  { id: 'pancreas', name: 'Pancreatic islets', scientificName: 'Insulae pancreaticae', layer: 'abdomen', x: 0.54, y: 0.44, side: 'right', description: 'Islets of Langerhans secreting insulin (beta) and glucagon (alpha).' },
  { id: 'ovary', name: 'Ovaries (female)', scientificName: 'Ovarium', layer: 'gonads', x: 0.42, y: 0.58, side: 'left', description: 'Produce estrogens and progesterone.' },
  { id: 'testis', name: 'Testes (male)', scientificName: 'Testis', layer: 'gonads', x: 0.52, y: 0.65, side: 'right', description: 'Produce androgens (testosterone).' },
];

export function drawEndocrineSystemPlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 0.52, opts, true);
  const { p, pt } = createBoxMapper(box);
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  drawFigureHeader(
    d,
    opts.title ?? 'Human Endocrine System',
    'Neuroendocrine Axis, Thyroid/Parathyroid, Thymus, Adrenals, Pancreatic Islets & Gonads'
  );

  // Full human anatomical silhouette
  d.path(
    `M ${pt(0.50, 0.02)} C ${pt(0.36, 0.02)}, ${pt(0.33, 0.14)}, ${pt(0.41, 0.17)} L ${pt(0.41, 0.21)} L ${pt(0.18, 0.26)} L ${pt(0.08, 0.54)} L ${pt(0.17, 0.56)} L ${pt(0.28, 0.34)} L ${pt(0.31, 0.58)} L ${pt(0.28, 0.96)} L ${pt(0.43, 0.96)} L ${pt(0.49, 0.66)} L ${pt(0.51, 0.66)} L ${pt(0.57, 0.96)} L ${pt(0.72, 0.96)} L ${pt(0.69, 0.58)} L ${pt(0.72, 0.34)} L ${pt(0.83, 0.56)} L ${pt(0.92, 0.54)} L ${pt(0.82, 0.26)} L ${pt(0.59, 0.21)} L ${pt(0.59, 0.17)} C ${pt(0.67, 0.14)}, ${pt(0.64, 0.02)}, ${pt(0.50, 0.02)} Z`,
    { fill: pal.silhouetteFill, stroke: pal.silhouetteStroke, strokeWidth: 1.3 }
  );

  // Brain outline in cranium
  d.ellipse(...p(0.50, 0.08), box.w * 0.11, box.h * 0.045, { fill: pal.cortexLight, stroke: pal.sulcusStroke, strokeWidth: 1, opacity: 0.7 });

  // Hypothalamus, Pituitary, Pineal
  d.circle(...p(0.48, 0.09), 5, { fill: pal.nerveMid, ...rs('hypothalamus', pal.nerveStroke, 1.2) });
  d.circle(...p(0.48, 0.12), 4.5, { fill: pal.oxyMid, ...rs('pituitary', pal.oxyStroke, 1.2) });
  d.circle(...p(0.54, 0.08), 3.8, { fill: pal.conductionColor, ...rs('pineal', pal.nerveStroke, 1.1) });

  // Thyroid butterfly & 4 parathyroids
  const thyS = rs('thyroid', pal.oxyStroke, 1.3);
  d.path(`M ${pt(0.42, 0.20)} Q ${pt(0.45, 0.18)}, ${pt(0.50, 0.21)} Q ${pt(0.55, 0.18)}, ${pt(0.58, 0.20)} Q ${pt(0.57, 0.24)}, ${pt(0.50, 0.22)} Q ${pt(0.43, 0.24)}, ${pt(0.42, 0.20)} Z`, {
    fill: pal.myoMid,
    ...thyS,
  });
  const paraS = rs('parathyroid', pal.conductionColor, 1);
  for (const [px, py] of [[0.45, 0.20], [0.45, 0.22], [0.55, 0.20], [0.55, 0.22]]) {
    d.circle(...p(px, py), 2.3, { fill: pal.conductionColor, ...paraS });
  }

  // Thymus
  const thymS = rs('thymus', pal.lymphStroke, 1.2);
  d.path(`M ${pt(0.45, 0.27)} Q ${pt(0.50, 0.25)}, ${pt(0.55, 0.27)} Q ${pt(0.54, 0.33)}, ${pt(0.50, 0.32)} Q ${pt(0.46, 0.33)}, ${pt(0.45, 0.27)} Z`, {
    fill: pal.lymphNode,
    opacity: 0.78 * thymS.opacity,
    stroke: thymS.stroke,
    strokeWidth: thymS.strokeWidth,
  });

  // Kidneys (subtle backdrop) + Adrenal glands
  d.ellipse(...p(0.42, 0.44), box.w * 0.055, box.h * 0.032, { fill: pal.myoDark, stroke: pal.oxyStroke, strokeWidth: 0.9, opacity: 0.45 });
  d.ellipse(...p(0.58, 0.44), box.w * 0.055, box.h * 0.032, { fill: pal.myoDark, stroke: pal.oxyStroke, strokeWidth: 0.9, opacity: 0.45 });
  const adrS = rs('adrenal', pal.nerveStroke, 1.3);
  d.path(`M ${pt(0.39, 0.415)} Q ${pt(0.42, 0.385)}, ${pt(0.46, 0.415)} Z`, { fill: pal.conductionColor, ...adrS });
  d.path(`M ${pt(0.54, 0.415)} Q ${pt(0.58, 0.385)}, ${pt(0.61, 0.415)} Z`, { fill: pal.conductionColor, ...adrS });

  // Pancreas
  const panS = rs('pancreas', pal.nerveStroke, 1.3);
  d.path(`M ${pt(0.44, 0.45)} Q ${pt(0.54, 0.42)}, ${pt(0.62, 0.43)} Q ${pt(0.61, 0.47)}, ${pt(0.46, 0.47)} Z`, {
    fill: pal.nerveLight,
    ...panS,
  });

  // Gonads
  const ovS = rs('ovary', pal.petalStroke, 1.2);
  d.ellipse(...p(0.42, 0.58), box.w * 0.035, box.h * 0.015, { fill: pal.petalMid, ...ovS });
  d.ellipse(...p(0.58, 0.58), box.w * 0.035, box.h * 0.015, { fill: pal.petalMid, ...ovS });
  const teS = rs('testis', pal.deoxyStroke, 1.2);
  d.ellipse(...p(0.47, 0.65), box.w * 0.025, box.h * 0.017, { fill: pal.deoxyLight, ...teS });
  d.ellipse(...p(0.53, 0.65), box.w * 0.025, box.h * 0.017, { fill: pal.deoxyLight, ...teS });

  renderAnatomyLabels(d, ENDOCRINE_SYSTEM_STRUCTURES, box, pal, opts);
}

/**
 * Complete Human Nervous System (CNS + Peripheral Nerve Plexuses).
 */
export const NERVOUS_SYSTEM_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'brain', name: 'Brain (Cerebrum & Cerebellum)', scientificName: 'Encephalon', layer: 'cns', x: 0.50, y: 0.07, side: 'left', description: 'Central processing organ of the central nervous system.' },
  { id: 'cranial-nerves', name: 'Cranial nerves (I–XII)', scientificName: 'Nervi craniales', layer: 'pns', x: 0.54, y: 0.13, side: 'right', description: 'Twelve pairs of nerves emerging directly from the brain and brainstem.' },
  { id: 'spinal-cord', name: 'Spinal cord', scientificName: 'Medulla spinalis', layer: 'cns', x: 0.50, y: 0.30, side: 'left', description: 'Cylindrical neural bundle transmitting sensory and motor signals.' },
  { id: 'brachial-plexus', name: 'Brachial plexus', scientificName: 'Plexus brachialis', layer: 'pns', x: 0.60, y: 0.22, side: 'right', description: 'C5–T1 nerve network innervating the upper limb.' },
  { id: 'intercostal-nerves', name: 'Thoracic / Intercostal nerves', scientificName: 'Nervi intercostales', layer: 'pns', x: 0.40, y: 0.31, side: 'left', description: 'Segmental thoracic spinal nerves innervating the chest wall.' },
  { id: 'radial-median-ulnar', name: 'Radial, Median & Ulnar nerves', scientificName: 'N. radialis, medianus, ulnaris', layer: 'pns', x: 0.78, y: 0.42, side: 'right', description: 'Terminal branches of the brachial plexus serving forearm & hand.' },
  { id: 'lumbosacral-plexus', name: 'Lumbar & Sacral plexuses', scientificName: 'Plexus lumbosacralis', layer: 'pns', x: 0.45, y: 0.48, side: 'left', description: 'Lower spinal nerve networks serving pelvis and lower extremities.' },
  { id: 'sciatic-nerve', name: 'Sciatic nerve', scientificName: 'Nervus ischiadicus', layer: 'pns', x: 0.58, y: 0.63, side: 'right', description: 'Largest peripheral nerve in the human body.' },
  { id: 'tibial-fibular', name: 'Tibial & Common fibular nerves', scientificName: 'N. tibialis et fibularis', layer: 'pns', x: 0.38, y: 0.80, side: 'left', description: 'Distal leg and foot motor/sensory branches.' },
];

export function drawNervousSystemPlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 0.52, opts, true);
  const { p, pt } = createBoxMapper(box);
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  drawFigureHeader(
    d,
    opts.title ?? 'Human Nervous System (CNS & PNS)',
    'Brain, Spinal Cord, Cranial Nerves, Brachial & Lumbosacral Plexuses & Peripheral Nerves'
  );

  // Anatomical body silhouette
  d.path(
    `M ${pt(0.50, 0.02)} C ${pt(0.36, 0.02)}, ${pt(0.33, 0.14)}, ${pt(0.41, 0.17)} L ${pt(0.41, 0.21)} L ${pt(0.18, 0.26)} L ${pt(0.08, 0.54)} L ${pt(0.17, 0.56)} L ${pt(0.28, 0.34)} L ${pt(0.31, 0.58)} L ${pt(0.28, 0.96)} L ${pt(0.43, 0.96)} L ${pt(0.49, 0.66)} L ${pt(0.51, 0.66)} L ${pt(0.57, 0.96)} L ${pt(0.72, 0.96)} L ${pt(0.69, 0.58)} L ${pt(0.72, 0.34)} L ${pt(0.83, 0.56)} L ${pt(0.92, 0.54)} L ${pt(0.82, 0.26)} L ${pt(0.59, 0.21)} L ${pt(0.59, 0.17)} C ${pt(0.67, 0.14)}, ${pt(0.64, 0.02)}, ${pt(0.50, 0.02)} Z`,
    { fill: pal.silhouetteFill, stroke: pal.silhouetteStroke, strokeWidth: 1.3 }
  );

  // Brain & Spinal Cord (CNS)
  const brS = rs('brain', pal.nerveStroke, 1.5);
  d.ellipse(...p(0.50, 0.08), box.w * 0.115, box.h * 0.048, { fill: pal.nerveMid, ...brS });
  const scS = rs('spinal-cord', pal.nerveStroke, 3.8);
  d.line(...p(0.50, 0.12), ...p(0.50, 0.49), { ...scS });

  // Cranial nerves
  const crS = rs('cranial-nerves', pal.conductionColor, 1.4);
  for (const side of [-1, 1]) {
    d.path(`M ${pt(0.50, 0.11)} Q ${pt(0.50 + side * 0.05, 0.12)}, ${pt(0.50 + side * 0.08, 0.14)}`, { fill: 'none', ...crS });
  }

  // Brachial plexus & Upper limb nerves
  const bpS = rs('brachial-plexus', pal.conductionColor, 1.8);
  const armS = rs('radial-median-ulnar', pal.conductionColor, 1.5);
  for (const side of [-1, 1]) {
    d.path(`M ${pt(0.50, 0.20)} Q ${pt(0.50 + side * 0.10, 0.21)}, ${pt(0.50 + side * 0.22, 0.27)}`, { fill: 'none', ...bpS });
    d.path(`M ${pt(0.50 + side * 0.22, 0.27)} L ${pt(0.50 + side * 0.34, 0.53)}`, { fill: 'none', ...armS });
    d.path(`M ${pt(0.50 + side * 0.24, 0.29)} L ${pt(0.50 + side * 0.37, 0.51)}`, { fill: 'none', ...armS });
  }

  // Intercostal nerves
  const icS = rs('intercostal-nerves', pal.nerveDark, 1.3);
  for (let i = 0; i < 6; i++) {
    const iy = 0.25 + i * 0.025;
    for (const side of [-1, 1]) {
      d.path(`M ${pt(0.50, iy)} Q ${pt(0.50 + side * 0.08, iy + 0.006)}, ${pt(0.50 + side * 0.13, iy + 0.012)}`, { fill: 'none', ...icS });
    }
  }

  // Lumbosacral plexus & Lower limb nerves (Sciatic, Femoral, Tibial)
  const lpS = rs('lumbosacral-plexus', pal.conductionColor, 1.8);
  const sciS = rs('sciatic-nerve', pal.conductionColor, 2.2);
  const tibS = rs('tibial-fibular', pal.nerveDark, 1.5);
  for (const side of [-1, 1]) {
    d.path(`M ${pt(0.50, 0.44)} Q ${pt(0.50 + side * 0.07, 0.48)}, ${pt(0.50 + side * 0.10, 0.56)}`, { fill: 'none', ...lpS });
    d.path(`M ${pt(0.50 + side * 0.08, 0.52)} L ${pt(0.50 + side * 0.11, 0.72)}`, { fill: 'none', ...sciS });
    d.path(`M ${pt(0.50 + side * 0.11, 0.72)} L ${pt(0.50 + side * 0.14, 0.94)}`, { fill: 'none', ...tibS });
    d.path(`M ${pt(0.50 + side * 0.11, 0.72)} L ${pt(0.50 + side * 0.09, 0.94)}`, { fill: 'none', ...tibS });
  }

  renderAnatomyLabels(d, NERVOUS_SYSTEM_STRUCTURES, box, pal, opts);
}

/**
 * Spinal Cord Cross-Section & Monosynaptic/Polysynaptic Reflex Arc.
 */
export const SPINAL_REFLEX_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'white-matter', name: 'White matter (Funiculi)', scientificName: 'Substantia alba', layer: 'cord', x: 0.30, y: 0.36, side: 'left', description: 'Myelinated ascending and descending nerve tracts.' },
  { id: 'gray-matter', name: 'Gray matter (Dorsal & Ventral horns)', scientificName: 'Substantia grisea', layer: 'cord', x: 0.25, y: 0.46, side: 'left', description: 'Butterfly-shaped core of neuronal cell bodies and interneurons.' },
  { id: 'central-canal', name: 'Central canal (CSF)', scientificName: 'Canalis centralis', layer: 'cord', x: 0.24, y: 0.50, side: 'left', description: 'CSF-filled lumen continuous with the 4th ventricle.' },
  { id: 'dorsal-root-ganglion', name: 'Dorsal root ganglion', scientificName: 'Ganglion spinale', layer: 'afferent', x: 0.46, y: 0.31, side: 'left', description: 'Houses unipolar cell bodies of sensory afferent neurons.' },
  { id: 'sensory-neuron', name: 'Sensory (afferent) neuron', scientificName: 'Neuronum sensorium', layer: 'afferent', x: 0.64, y: 0.35, side: 'right', description: 'Conducts action potentials from receptor into dorsal horn.' },
  { id: 'interneuron', name: 'Interneuron', scientificName: 'Interneuronum', layer: 'integration', x: 0.31, y: 0.44, side: 'right', description: 'Integrates sensory input and activates alpha motor neuron.' },
  { id: 'motor-neuron', name: 'Motor (efferent) neuron', scientificName: 'Motoneuron alpha', layer: 'efferent', x: 0.60, y: 0.66, side: 'right', description: 'Exits ventral root to innervate skeletal muscle fibers.' },
  { id: 'effector-muscle', name: 'Effector (Skeletal muscle)', scientificName: 'Musculus skeletalis', layer: 'effector', x: 0.80, y: 0.68, side: 'right', description: 'Contracts in response to motor end-plate depolarization.' },
];

export function drawSpinalReflexPlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 1.35, opts, true);
  const { p, pt } = createBoxMapper(box);
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  drawFigureHeader(
    d,
    opts.title ?? 'Spinal Cord Cross-Section & Reflex Arc',
    'Dorsal/Ventral Horns, White Matter Funiculi, Dorsal Root Ganglion, Sensory & Motor Pathways'
  );

  // Spinal cord cross-section oval (left)
  const wmS = rs('white-matter', pal.sulcusStroke, 1.8);
  d.ellipse(...p(0.24, 0.49), box.w * 0.17, box.h * 0.24, { fill: pal.boneLight, ...wmS });

  // Butterfly gray matter
  const gmS = rs('gray-matter', pal.sulcusStroke, 1.4);
  d.path(
    `M ${pt(0.15, 0.33)} C ${pt(0.20, 0.36)}, ${pt(0.21, 0.45)}, ${pt(0.24, 0.45)} C ${pt(0.27, 0.45)}, ${pt(0.28, 0.36)}, ${pt(0.33, 0.33)} C ${pt(0.34, 0.44)}, ${pt(0.31, 0.51)}, ${pt(0.34, 0.64)} C ${pt(0.27, 0.66)}, ${pt(0.26, 0.56)}, ${pt(0.24, 0.54)} C ${pt(0.22, 0.56)}, ${pt(0.21, 0.66)}, ${pt(0.14, 0.64)} C ${pt(0.17, 0.51)}, ${pt(0.14, 0.44)}, ${pt(0.15, 0.33)} Z`,
    { fill: pal.cortexMid, ...gmS }
  );
  d.circle(...p(0.24, 0.50), 3.5, { fill: pal.csfFill, ...rs('central-canal', pal.csfStroke, 1.2) });

  // Dorsal root + ganglion & Ventral root
  d.path(`M ${pt(0.31, 0.36)} C ${pt(0.42, 0.28)}, ${pt(0.56, 0.30)}, ${pt(0.68, 0.42)}`, { fill: 'none', stroke: pal.boneMid, strokeWidth: 9 });
  d.path(`M ${pt(0.31, 0.60)} C ${pt(0.42, 0.70)}, ${pt(0.56, 0.68)}, ${pt(0.68, 0.54)}`, { fill: 'none', stroke: pal.boneMid, strokeWidth: 9 });

  const drgS = rs('dorsal-root-ganglion', pal.deoxyStroke, 1.4);
  d.ellipse(...p(0.46, 0.31), box.w * 0.045, box.h * 0.055, { fill: pal.deoxyLight, ...drgS });

  // Sensory afferent neuron (blue)
  const senS = rs('sensory-neuron', pal.deoxyMid, 2.5);
  d.path(`M ${pt(0.80, 0.38)} C ${pt(0.66, 0.34)}, ${pt(0.54, 0.30)}, ${pt(0.46, 0.31)} Q ${pt(0.38, 0.32)}, ${pt(0.30, 0.39)}`, {
    fill: 'none',
    ...senS,
  });
  d.circle(...p(0.46, 0.31), 4.5, { fill: pal.deoxyMid, stroke: pal.deoxyStroke, strokeWidth: 1.1 });

  // Interneuron
  const intS = rs('interneuron', pal.conductionColor, 2.2);
  d.path(`M ${pt(0.30, 0.40)} Q ${pt(0.32, 0.48)}, ${pt(0.29, 0.57)}`, { fill: 'none', ...intS });
  d.circle(...p(0.31, 0.47), 3.8, { fill: pal.conductionColor, stroke: pal.ink, strokeWidth: 0.9 });

  // Motor efferent neuron (red/orange)
  const motS = rs('motor-neuron', pal.oxyMid, 2.5);
  d.circle(...p(0.28, 0.58), 4.5, { fill: pal.oxyMid, stroke: pal.oxyStroke, strokeWidth: 1.1 });
  d.path(`M ${pt(0.29, 0.58)} C ${pt(0.40, 0.68)}, ${pt(0.56, 0.68)}, ${pt(0.76, 0.66)}`, { fill: 'none', ...motS });

  // Receptor & Skeletal Muscle Effector on right
  d.circle(...p(0.82, 0.38), 10, { fill: pal.deoxyLight, stroke: pal.deoxyStroke, strokeWidth: 1.4 });
  const effS = rs('effector-muscle', pal.muscleStroke, 1.5);
  d.path(`M ${pt(0.73, 0.60)} Q ${pt(0.82, 0.54)}, ${pt(0.90, 0.66)} Q ${pt(0.82, 0.78)}, ${pt(0.73, 0.72)} Z`, {
    fill: pal.muscleMid,
    ...effS,
  });

  renderAnatomyLabels(d, SPINAL_REFLEX_STRUCTURES, box, pal, opts);
}

/**
 * Chemical Synapse & Neuromuscular Junction Plate.
 */
export const SYNAPSE_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'axon-terminal', name: 'Presynaptic axon terminal', scientificName: 'Terminatio presynaptica', layer: 'pre', x: 0.46, y: 0.16, side: 'left', description: 'Distal synaptic bouton arriving from the motor or central axon.' },
  { id: 'mitochondrion', name: 'Mitochondria (ATP supply)', scientificName: 'Mitochondria', layer: 'pre', x: 0.41, y: 0.28, side: 'left', description: 'Provides ATP for neurotransmitter synthesis and vesicle recycling.' },
  { id: 'ca-channel', name: 'Voltage-gated Ca2+ channels', scientificName: 'Canales calcii', layer: 'channels', x: 0.34, y: 0.46, side: 'left', description: 'Depolarization opens Ca2+ channels to trigger vesicle exocytosis.' },
  { id: 'synaptic-vesicles', name: 'Synaptic vesicles (ACh / NT)', scientificName: 'Vesiculae synapticae', layer: 'pre', x: 0.52, y: 0.38, side: 'right', description: 'Membrane-bound sacs storing neurotransmitter quanta.' },
  { id: 'synaptic-cleft', name: 'Synaptic cleft', scientificName: 'Fissura synaptica', layer: 'cleft', x: 0.50, y: 0.56, side: 'left', description: '20–40 nm extracellular gap traversed by diffusing neurotransmitter.' },
  { id: 'receptors', name: 'Ligand-gated ion receptors', scientificName: 'Receptores nicotinici / ionotropici', layer: 'post', x: 0.45, y: 0.65, side: 'right', description: 'Postsynaptic channels opening Na+/K+ flux upon ligand binding.' },
  { id: 'postsynaptic-membrane', name: 'Postsynaptic membrane / Motor end-plate', scientificName: 'Membrana postsynaptica', layer: 'post', x: 0.62, y: 0.78, side: 'right', description: 'Junctional folds generating excitatory postsynaptic potential (EPSP).' },
];

export function drawSynapsePlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 1.15, opts, true);
  const { p, pt } = createBoxMapper(box);
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  drawFigureHeader(
    d,
    opts.title ?? 'Chemical Synapse & Neuromuscular Junction',
    'Presynaptic Bouton, Voltage-Gated Ca2+ Influx, Vesicle Exocytosis & Postsynaptic Receptors'
  );

  // Presynaptic terminal bulb
  const preS = rs('axon-terminal', pal.nerveStroke, 2);
  d.path(
    `M ${pt(0.42, 0.06)} L ${pt(0.42, 0.18)} C ${pt(0.32, 0.26)}, ${pt(0.30, 0.48)}, ${pt(0.36, 0.52)} L ${pt(0.64, 0.52)} C ${pt(0.70, 0.48)}, ${pt(0.68, 0.26)}, ${pt(0.58, 0.18)} L ${pt(0.58, 0.06)} Z`,
    { fill: pal.nerveLight, ...preS }
  );

  // Mitochondrion
  const mitS = rs('mitochondrion', pal.oxyStroke, 1.4);
  d.ellipse(...p(0.41, 0.28), box.w * 0.055, box.h * 0.075, { fill: pal.oxyLight, ...mitS });

  // Ca2+ channels on presynaptic flanks
  const caS = rs('ca-channel', pal.conductionColor, 1.5);
  d.rect(...p(0.32, 0.43), 12, 16, { rx: 3, fill: pal.conductionColor, ...caS });
  d.rect(...p(0.65, 0.43), 12, 16, { rx: 3, fill: pal.conductionColor, ...caS });

  // Synaptic vesicles + exocytosis
  const vesS = rs('synaptic-vesicles', pal.sulcusStroke, 1.3);
  for (const [vx, vy] of [[0.48, 0.34], [0.56, 0.36], [0.46, 0.43], [0.54, 0.45]]) {
    d.circle(...p(vx, vy), 9, { fill: pal.conductionColor, ...vesS });
    for (const [dx, dy] of [[-2.5, -2], [2.5, 1], [0, 3]]) {
      d.circle(p(vx, vy)[0] + dx, p(vx, vy)[1] + dy, 1.5, { fill: pal.oxyMid, stroke: 'none' });
    }
  }

  // Neurotransmitters in cleft
  for (const [nx, ny] of [[0.43, 0.55], [0.48, 0.57], [0.53, 0.55], [0.57, 0.58], [0.46, 0.60]]) {
    d.circle(...p(nx, ny), 2.3, { fill: pal.oxyMid, stroke: 'none' });
  }

  // Postsynaptic membrane / Motor end-plate with junctional folds
  const postS = rs('postsynaptic-membrane', pal.deoxyStroke, 1.8);
  d.path(
    `M ${pt(0.24, 0.64)} L ${pt(0.38, 0.64)} L ${pt(0.40, 0.72)} L ${pt(0.43, 0.64)} L ${pt(0.49, 0.64)} L ${pt(0.51, 0.72)} L ${pt(0.54, 0.64)} L ${pt(0.60, 0.64)} L ${pt(0.62, 0.72)} L ${pt(0.65, 0.64)} L ${pt(0.76, 0.64)} L ${pt(0.76, 0.90)} L ${pt(0.24, 0.90)} Z`,
    { fill: pal.csfFill, ...postS }
  );

  // Receptors embedded in postsynaptic membrane
  const recS = rs('receptors', pal.deoxyDark, 1.2);
  for (const rx of [0.35, 0.45, 0.56, 0.67]) {
    d.rect(...p(rx, 0.62), 9, 13, { rx: 2.5, fill: pal.deoxyMid, ...recS });
  }

  renderAnatomyLabels(d, SYNAPSE_STRUCTURES, box, pal, opts);
}

/**
 * Ovarian Follicle Maturation & Uterine Wall Plate.
 */
export const OVARIAN_FOLLICLE_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'primordial-follicles', name: 'Primordial follicles', scientificName: 'Folliculi ovarici primordiales', layer: 'cortex', x: 0.28, y: 0.26, side: 'left', description: 'Primary oocytes arrested in prophase I.' },
  { id: 'primary-follicle', name: 'Primary & Secondary follicles', scientificName: 'Folliculus ovaricus primarius', layer: 'cortex', x: 0.44, y: 0.19, side: 'left', description: 'Granulosa cell proliferation and zona pellucida formation.' },
  { id: 'graafian-follicle', name: 'Mature (Graafian) follicle', scientificName: 'Folliculus vesicularis', layer: 'cortex', x: 0.66, y: 0.25, side: 'right', description: 'Fluid-filled antrum ready for LH-surge ovulation.' },
  { id: 'ovulation', name: 'Ovulation (Secondary oocyte)', scientificName: 'Oocytus secundarius', layer: 'ovulation', x: 0.80, y: 0.46, side: 'right', description: 'Expulsion of oocyte surrounded by corona radiata.' },
  { id: 'corpus-luteum', name: 'Corpus luteum', scientificName: 'Corpus luteum', layer: 'luteal', x: 0.58, y: 0.72, side: 'right', description: 'Progesterone-secreting endocrine remnant post-ovulation.' },
  { id: 'corpus-albicans', name: 'Corpus albicans', scientificName: 'Corpus albicans', layer: 'luteal', x: 0.34, y: 0.72, side: 'left', description: 'Fibrous scar tissue after luteolysis.' },
  { id: 'ovarian-vessels', name: 'Ovarian artery & vein (Medulla)', scientificName: 'Vasa ovarica', layer: 'vessels', x: 0.22, y: 0.50, side: 'left', description: 'Vascular hilum supplying the ovarian stroma.' },
];

export function drawOvarianFolliclePlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 1.25, opts, true);
  const { p, pt } = createBoxMapper(box);
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  drawFigureHeader(
    d,
    opts.title ?? 'Ovarian Follicle Maturation & Ovulation Cycle',
    'Primordial to Mature Graafian Follicle, Ovulation, Corpus Luteum & Corpus Albicans'
  );

  // Outer ovary cortex & inner medulla
  d.path(
    `M ${pt(0.20, 0.46)} C ${pt(0.18, 0.16)}, ${pt(0.46, 0.08)}, ${pt(0.68, 0.18)} C ${pt(0.80, 0.24)}, ${pt(0.84, 0.44)}, ${pt(0.76, 0.64)} C ${pt(0.68, 0.86)}, ${pt(0.32, 0.88)}, ${pt(0.22, 0.68)} Z`,
    { fill: pal.cortexLight, stroke: pal.sulcusStroke, strokeWidth: 1.8 }
  );
  d.ellipse(...p(0.42, 0.50), box.w * 0.18, box.h * 0.20, { fill: pal.myoLight, stroke: 'none', opacity: 0.45 });

  // Hilum vessels
  const vesS = rs('ovarian-vessels', pal.oxyMid, 2);
  d.path(`M ${pt(0.10, 0.48)} L ${pt(0.34, 0.48)}`, { fill: 'none', ...vesS });
  d.path(`M ${pt(0.10, 0.52)} L ${pt(0.34, 0.52)}`, { fill: 'none', stroke: pal.deoxyMid, strokeWidth: 2 });

  // Primordial & Primary follicles
  const pfS = rs('primordial-follicles', pal.petalStroke, 1.2);
  for (const [fx, fy] of [[0.27, 0.30], [0.30, 0.24], [0.34, 0.22]]) {
    d.circle(...p(fx, fy), 6, { fill: pal.petalLight, ...pfS });
  }
  const prS = rs('primary-follicle', pal.petalStroke, 1.4);
  d.circle(...p(0.44, 0.20), 14, { fill: pal.petalMid, ...prS });
  d.circle(...p(0.44, 0.20), 6, { fill: pal.nerveLight, stroke: pal.sulcusStroke, strokeWidth: 1 });

  // Graafian mature follicle with antrum
  const gfS = rs('graafian-follicle', pal.petalStroke, 1.7);
  d.circle(...p(0.65, 0.27), 28, { fill: pal.petalLight, ...gfS });
  d.circle(...p(0.67, 0.29), 17, { fill: pal.csfFill, stroke: pal.csfStroke, strokeWidth: 1 });
  d.circle(...p(0.61, 0.24), 7, { fill: pal.nerveMid, stroke: pal.nerveStroke, strokeWidth: 1 });

  // Ovulated secondary oocyte
  const ovS = rs('ovulation', pal.conductionColor, 1.6);
  d.circle(...p(0.82, 0.46), 11, { fill: pal.nerveLight, dash: '2 1.5', ...ovS });
  d.circle(...p(0.82, 0.46), 5, { fill: pal.oxyMid, stroke: 'none' });

  // Corpus luteum & Corpus albicans
  const clS = rs('corpus-luteum', pal.conductionColor, 1.6);
  d.path(`M ${pt(0.50, 0.68)} Q ${pt(0.58, 0.60)}, ${pt(0.66, 0.70)} Q ${pt(0.62, 0.80)}, ${pt(0.52, 0.78)} Z`, {
    fill: pal.nerveLight,
    ...clS,
  });
  const caS = rs('corpus-albicans', pal.boneStroke, 1.3);
  d.ellipse(...p(0.35, 0.72), 14, 10, { fill: pal.boneLight, ...caS });

  renderAnatomyLabels(d, OVARIAN_FOLLICLE_STRUCTURES, box, pal, opts);
}

/**
 * Midsagittal Human Skull Cross-Section Plate.
 */
export const SKULL_CROSS_SECTION_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'frontal-bone', name: 'Frontal bone & Sinus', scientificName: 'Os frontale', layer: 'cranium', x: 0.70, y: 0.22, side: 'right' },
  { id: 'parietal-bone', name: 'Parietal bone (Diploë)', scientificName: 'Os parietale', layer: 'cranium', x: 0.46, y: 0.14, side: 'left' },
  { id: 'occipital-bone', name: 'Occipital bone', scientificName: 'Os occipitale', layer: 'cranium', x: 0.20, y: 0.46, side: 'left' },
  { id: 'sphenoid-sella', name: 'Sphenoid bone (Sella turcica)', scientificName: 'Os sphenoidale', layer: 'base', x: 0.54, y: 0.50, side: 'right' },
  { id: 'ethmoid-plate', name: 'Ethmoid (Cribriform plate)', scientificName: 'Os ethmoidale', layer: 'base', x: 0.66, y: 0.46, side: 'right' },
  { id: 'hard-palate', name: 'Maxilla & Hard palate', scientificName: 'Palatum durum', layer: 'facial', x: 0.72, y: 0.66, side: 'right' },
  { id: 'mandible', name: 'Mandible', scientificName: 'Mandibula', layer: 'facial', x: 0.68, y: 0.84, side: 'right' },
  { id: 'foramen-magnum', name: 'Foramen magnum', scientificName: 'Foramen magnum', layer: 'base', x: 0.34, y: 0.64, side: 'left' },
];

export function drawSkullCrossSectionPlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 1.15, opts, true);
  const { pt } = createBoxMapper(box);
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  drawFigureHeader(
    d,
    opts.title ?? 'Human Skull (Midsagittal Cross-Section)',
    'Cranial Vault (Diploë), Sella Turcica, Cribriform Plate, Paranasal Sinuses & Jaw'
  );

  const parS = rs('parietal-bone', pal.boneStroke, 1.8);
  d.path(
    `M ${pt(0.20, 0.56)} C ${pt(0.14, 0.34)}, ${pt(0.28, 0.12)}, ${pt(0.52, 0.11)} C ${pt(0.72, 0.11)}, ${pt(0.80, 0.24)}, ${pt(0.79, 0.38)} L ${pt(0.74, 0.38)} C ${pt(0.74, 0.26)}, ${pt(0.66, 0.17)}, ${pt(0.50, 0.17)} C ${pt(0.32, 0.17)}, ${pt(0.21, 0.34)}, ${pt(0.26, 0.55)} Z`,
    { fill: pal.skullMid, ...parS }
  );

  // Cranial floor + sella turcica + ethmoid
  const sphS = rs('sphenoid-sella', pal.boneStroke, 1.5);
  d.path(
    `M ${pt(0.26, 0.55)} L ${pt(0.46, 0.53)} Q ${pt(0.54, 0.45)}, ${pt(0.60, 0.51)} L ${pt(0.74, 0.46)} L ${pt(0.78, 0.64)} L ${pt(0.64, 0.66)} L ${pt(0.52, 0.58)} L ${pt(0.34, 0.64)} Z`,
    { fill: pal.skullLight, ...sphS }
  );

  // Mandible
  const manS = rs('mandible', pal.boneStroke, 1.6);
  d.path(
    `M ${pt(0.54, 0.72)} L ${pt(0.58, 0.86)} L ${pt(0.80, 0.86)} L ${pt(0.82, 0.78)} L ${pt(0.62, 0.78)} L ${pt(0.60, 0.70)} Z`,
    { fill: pal.boneMid, ...manS }
  );

  renderAnatomyLabels(d, SKULL_CROSS_SECTION_STRUCTURES, box, pal, opts);
}

/**
 * Cervical, Thoracic & Lumbar Vertebrae Comparison Plate.
 */
export const VERTEBRAE_COMPARISON_STRUCTURES: AnatomyStructureAnchor[] = [
  { id: 'cervical-vertebra', name: 'Cervical vertebra (C4)', scientificName: 'Vertebra cervicalis', layer: 'cervical', x: 0.22, y: 0.42, side: 'left', description: 'Small oval body, triangular foramen, bifid spinous process & transverse foramina.' },
  { id: 'thoracic-vertebra', name: 'Thoracic vertebra (T6)', scientificName: 'Vertebra thoracica', layer: 'thoracic', x: 0.50, y: 0.44, side: 'left', description: 'Heart-shaped body, costal facets for ribs & long inferiorly angled spinous process.' },
  { id: 'lumbar-vertebra', name: 'Lumbar vertebra (L3)', scientificName: 'Vertebra lumbalis', layer: 'lumbar', x: 0.78, y: 0.44, side: 'right', description: 'Massive kidney-shaped weight-bearing body & blunt hatchet-like spinous process.' },
];

export function drawVertebraePlate(d: AkshaDiagram, opts: ExtendedAnatomyOptions = {}): void {
  const pal = getBioPalette(d);
  const box = computeAnatomyStageBox(d, 1.75, opts, true);
  const { p } = createBoxMapper(box);
  const rs = (id: string, baseStroke: string, sw = 1.4, op = 1) =>
    resolveRegionStyle(opts, pal, id, baseStroke, sw, op);

  drawFigureHeader(
    d,
    opts.title ?? 'Regional Vertebral Anatomy (Cervical, Thoracic & Lumbar)',
    'Superior Views Comparing Vertebral Body Size, Transverse Foramina, Costal Facets & Spinous Processes'
  );

  // Cervical C4
  const cS = rs('cervical-vertebra', pal.boneStroke, 1.5);
  const [cx1, cy1] = p(0.22, 0.46);
  d.ellipse(cx1, cy1 - 24, 24, 14, { fill: pal.boneMid, ...cS });
  d.circle(cx1, cy1 + 4, 16, { fill: pal.paperBg, stroke: cS.stroke, strokeWidth: 6 });
  d.circle(cx1 - 26, cy1 - 8, 5, { fill: pal.paperBg, stroke: cS.stroke, strokeWidth: 2 });
  d.circle(cx1 + 26, cy1 - 8, 5, { fill: pal.paperBg, stroke: cS.stroke, strokeWidth: 2 });
  d.path(`M ${cx1 - 6} ${cy1 + 18} L ${cx1 - 7} ${cy1 + 38} M ${cx1 + 6} ${cy1 + 18} L ${cx1 + 7} ${cy1 + 38}`, { stroke: cS.stroke, strokeWidth: 5, fill: 'none' });
  d.text(cx1, cy1 + 64, 'Cervical (C4)', { fontSize: 11, weight: 700, fill: d.theme.fg });

  // Thoracic T6
  const tS = rs('thoracic-vertebra', pal.boneStroke, 1.5);
  const [cx2, cy2] = p(0.50, 0.46);
  d.ellipse(cx2, cy2 - 22, 28, 22, { fill: pal.boneMid, ...tS });
  d.circle(cx2, cy2 + 6, 13, { fill: pal.paperBg, stroke: tS.stroke, strokeWidth: 6 });
  d.line(cx2 - 34, cy2 - 4, cx2 + 34, cy2 - 4, { stroke: tS.stroke, strokeWidth: 8 });
  d.line(cx2, cy2 + 18, cx2, cy2 + 52, { stroke: tS.stroke, strokeWidth: 7 });
  d.text(cx2, cy2 + 72, 'Thoracic (T6)', { fontSize: 11, weight: 700, fill: d.theme.fg });

  // Lumbar L3
  const lS = rs('lumbar-vertebra', pal.boneStroke, 1.6);
  const [cx3, cy3] = p(0.78, 0.46);
  d.ellipse(cx3, cy3 - 20, 38, 26, { fill: pal.boneMid, ...lS });
  d.circle(cx3, cy3 + 10, 12, { fill: pal.paperBg, stroke: lS.stroke, strokeWidth: 7 });
  d.line(cx3 - 40, cy3 + 2, cx3 + 40, cy3 + 2, { stroke: lS.stroke, strokeWidth: 7 });
  d.rect(cx3 - 5, cy3 + 20, 10, 26, { rx: 3, fill: pal.boneMid, ...lS });
  d.text(cx3, cy3 + 68, 'Lumbar (L3)', { fontSize: 11, weight: 700, fill: d.theme.fg });

  renderAnatomyLabels(d, VERTEBRAE_COMPARISON_STRUCTURES, box, pal, opts);
}
