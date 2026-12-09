import { describe, expect, it } from 'vitest';
import { AkshaDiagram, renderAd, renderAdSync } from '../src/index.js';

function assertValidSvg(svg: string): void {
  expect(svg.startsWith('<svg ')).toBe(true);
  expect(svg.endsWith('</svg>')).toBe(true);
  expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  expect(svg).toMatch(/viewBox="0 0 \d+ \d+"/);
  expect(svg).not.toContain('<foreignObject');
  expect(svg).not.toContain('NaN');
  expect(svg).not.toContain('undefined');

  // Verify every url(#id) reference resolves to a declared id="..." in the SVG
  const declaredIds = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const usedRefs = [...svg.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
  for (const ref of usedRefs) {
    expect(declaredIds.has(ref)).toBe(true);
  }
}

describe('Expanded Biology, Themes & Highlighting', () => {
  it('supports fluent diagram.biology.anatomy() with chambers, highlight, and custom labels', async () => {
    const d = await AkshaDiagram.create({ width: 620, height: 380, domain: 'bio', theme: 'dark' });
    d.biology.anatomy('heart', {
      chambers: true,
      highlight: ['left-ventricle', 'aorta'],
      labels: [{ target: 'aorta', text: 'Systemic Outflow' }],
    });
    const res = await d.render();
    assertValidSvg(res.svg);
    expect(res.svg).toContain('ad-theme-dark');
    expect(res.svg).toContain('is-highlighted');
    expect(res.svg).toContain('Systemic Outflow');

    const ext = await AkshaDiagram.create({ width: 620, height: 380, domain: 'bio', theme: 'blueprint' });
    ext.biology.anatomy('heart', { chambers: false });
    const extRes = await ext.render();
    assertValidSvg(extRes.svg);
    expect(extRes.svg).toContain('ad-bio-heart-external');
    expect(extRes.svg).toContain('LAD Coronary artery');
  });

  it('renders Brain lobes & sagittal views, Posterior Muscular view (body-muscles), and EBI anatomograms across all themes', async () => {
    for (const theme of ['light', 'dark', 'blueprint', 'paper'] as const) {
      const brainLobes = await AkshaDiagram.create({ domain: 'bio', theme });
      brainLobes.biology.brain({ view: 'lobes', highlight: ['frontal-lobe'] });
      const bRes = await brainLobes.render();
      assertValidSvg(bRes.svg);
      expect(bRes.svg).toContain('ad-bio-brain-lobes');
      expect(bRes.svg).toContain('Frontal lobe');

      const backMusc = await AkshaDiagram.create({ domain: 'bio', theme });
      backMusc.biology.muscular({ view: 'posterior', highlight: ['glutes'] });
      const mRes = await backMusc.render();
      assertValidSvg(mRes.svg);
      expect(mRes.svg).toContain('ad-bio-muscular-posterior');
      expect(mRes.svg).toContain('Latissimus dorsi');
    }

    const ebi = await AkshaDiagram.create({ domain: 'bio', theme: 'paper' });
    ebi.biology.anatomogram('kidney', { highlight: ['UBERON'] });
    const ebiRes = await ebi.render();
    assertValidSvg(ebiRes.svg);
    expect(ebiRes.svg).toContain('ad-bio-anatomogram-kidney');
  });

  it('renders all Botany & Plant diagrams: plant cell, animal cell, comparison, leaf cross-section, flower, root, photosynthesis', async () => {
    const types = ['cell', 'animal-cell', 'cell-comparison', 'leaf', 'flower', 'root', 'photosynthesis'] as const;
    for (const t of types) {
      const d = await AkshaDiagram.create({ domain: 'bio', theme: 'light' });
      d.biology.plant(t, { highlight: t === 'leaf' ? ['xylem', 'stomata'] : undefined });
      const res = await d.render();
      assertValidSvg(res.svg);
      expect(res.svg).toContain(`ad-bio-plant-${t}`);
    }

    const leafDsl = await renderAd(`
      domain bio
      theme blueprint
      plant(type="leaf", highlight=["xylem", "stomata"])
    `);
    assertValidSvg(leafDsl.svg);
    expect(leafDsl.svg).toContain('Palisade mesophyll');
    expect(leafDsl.svg).toContain('Stoma &amp; Guard cells');
  });
});

describe('Expanded Physics, Chemistry, Mathematics & Semiconductors', () => {
  it('renders Physics freeBody, rayOptics (lenses/mirrors/prism), circuit sources, waveforms, and fieldLines', async () => {
    const d1 = await AkshaDiagram.create({ domain: 'physics', theme: 'light' });
    d1.physics.freeBody({ type: 'incline', angle: 32 });
    assertValidSvg((await d1.render()).svg);

    for (const elem of ['convex-lens', 'concave-lens', 'concave-mirror', 'convex-mirror', 'prism'] as const) {
      const ro = await AkshaDiagram.create({ domain: 'physics', theme: 'dark' });
      ro.physics.rayOptics({ element: elem });
      const res = await ro.render();
      assertValidSvg(res.svg);
      expect(res.svg).toContain(`ad-optics-${elem}`);
    }

    const waveRes = await renderAd(`
      domain physics
      waveform(type="damped", cycles=4, damping=0.45)
    `);
    assertValidSvg(waveRes.svg);
    expect(waveRes.svg).toContain('ad-wave-damped');

    const fieldRes = await renderAd(`
      domain physics
      fieldLines(type="dipole-magnetic")
    `);
    assertValidSvg(fieldRes.svg);
    expect(fieldRes.svg).toContain('ad-field-dipole-magnetic');

    const cktRes = await renderAd(`
      domain physics
      voltageSource([60, 120], [180, 120], type="ac", label="12 Vrms")
      currentSource([240, 120], [360, 120], label="2 A")
      ground(440, 160, label="GND")
    `);
    assertValidSvg(cktRes.svg);
    expect(cktRes.svg).toContain('ad-physics-voltage-source');
    expect(cktRes.svg).toContain('ad-physics-current-source');
    expect(cktRes.svg).toContain('ad-physics-ground');
  });

  it('renders Chemistry bohr, hybridization (sp/sp2/sp3), galvanicCell, and lab glassware setups', async () => {
    const d = await AkshaDiagram.create({ domain: 'chem', theme: 'light' });
    d.chemistry.bohr({ element: 'Na' });
    const bohrRes = await d.render();
    assertValidSvg(bohrRes.svg);
    expect(bohrRes.svg).toContain('ad-chem-bohr');
    expect(bohrRes.svg).toContain('Sodium');

    for (const h of ['sp', 'sp2', 'sp3'] as const) {
      const hd = await AkshaDiagram.create({ domain: 'chem', theme: 'blueprint' });
      hd.chemistry.hybridization({ type: h });
      const res = await hd.render();
      assertValidSvg(res.svg);
      expect(res.svg).toContain(`ad-hybrid-${h}`);
    }

    const galvRes = await renderAd(`
      domain chem
      galvanicCell(anode="Zn", cathode="Cu", voltage="1.10 V")
    `);
    assertValidSvg(galvRes.svg);
    expect(galvRes.svg).toContain('ad-chem-galvanic');

    for (const g of ['titration', 'distillation', 'beaker', 'erlenmeyer', 'round-bottom'] as const) {
      const gd = await AkshaDiagram.create({ domain: 'chem' });
      gd.chemistry.glassware({ type: g });
      const res = await gd.render();
      assertValidSvg(res.svg);
      expect(res.svg).toContain(`ad-glass-${g}`);
    }
  });

  it('renders Mathematics unitCircle, riemannSum, circleGeometry, and axes3d', async () => {
    const d = await AkshaDiagram.create({ domain: 'math', theme: 'light' });
    d.mathematics.unitCircle({ angleDeg: 60 });
    const ucRes = await d.render();
    assertValidSvg(ucRes.svg);
    expect(ucRes.svg).toContain('ad-math-unit-circle');

    const rRes = await renderAd(`
      domain math
      riemannSum("0.25*x^2 + 0.5", from=0, to=4, n=6, method="midpoint")
    `);
    assertValidSvg(rRes.svg);
    expect(rRes.svg).toContain('ad-math-riemann');

    const cgRes = await renderAd(`
      domain math
      circleGeometry(type="inscribed-angle")
    `);
    assertValidSvg(cgRes.svg);
    expect(cgRes.svg).toContain('ad-math-circle-geom');

    const a3dRes = await renderAd(`
      domain math
      axes3d(extent=3)
    `);
    assertValidSvg(a3dRes.svg);
    expect(a3dRes.svg).toContain('ad-math-axes3d');
  });

  it('renders Semiconductors pnJunction, bjt, mosfet, cmosInverter, bandDiagram (pn/mos/hetero/bulk), and ELK logicCircuit', async () => {
    const d = await AkshaDiagram.create({ domain: 'physics', theme: 'dark' });
    d.semiconductors.mosfet({ type: 'nmos', bias: 'saturation' });
    const mosRes = await d.render();
    assertValidSvg(mosRes.svg);
    expect(mosRes.svg).toContain('ad-semi-mosfet');
    expect(mosRes.svg).toContain('Pinch-off');

    const pnRes = await renderAd(`domain semiconductors\npnJunction(bias="forward")`);
    assertValidSvg(pnRes.svg);
    expect(pnRes.svg).toContain('ad-pn-forward');

    const bjtRes = await renderAd(`domain semiconductors\nbjt(type="npn", mode="active")`);
    assertValidSvg(bjtRes.svg);
    expect(bjtRes.svg).toContain('ad-semi-bjt');

    const cmosRes = await renderAd(`domain semiconductors\ncmosInverter()`);
    assertValidSvg(cmosRes.svg);
    expect(cmosRes.svg).toContain('ad-semi-cmos');

    for (const bt of ['pn', 'mos', 'hetero', 'bulk'] as const) {
      const bd = await AkshaDiagram.create({ domain: 'physics' });
      bd.semiconductors.bandDiagram({ type: bt, bias: bt === 'mos' ? 'inversion' : bt === 'bulk' ? 'n-type' : 'equilibrium' });
      const res = await bd.render();
      assertValidSvg(res.svg);
      expect(res.svg).toContain(`ad-bands-${bt}`);
    }

    const lcAsync = await renderAd(`domain semiconductors\nlogicCircuit(preset="half-adder")`);
    assertValidSvg(lcAsync.svg);
    expect(lcAsync.svg).toContain('ad-arch-graph');
    expect(lcAsync.svg).toContain('XOR');

    const lcSync = renderAdSync(`domain semiconductors\nlogicCircuit(preset="sr-latch")`);
    assertValidSvg(lcSync.svg);
    expect(lcSync.svg).toContain('NOR 1');
  });
});

describe('Graceful Fallback Pipeline (.customSvg, .embedPath, .schematicFallback)', () => {
  it('wraps external SVG markup & raw path data with themes, grid, and callouts', async () => {
    const d = await AkshaDiagram.create({ width: 520, height: 320, theme: 'dark' });
    d.customSvg(
      '<svg viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" fill="#000000" stroke="#000"/><circle cx="50" cy="50" r="20" fill="#ffffff"/></svg>',
      {
        title: 'Themed Custom SVG',
        grid: true,
        frame: true,
        labels: [{ target: [0.5, 0.5], normalized: true, text: 'Center Node' }],
      }
    );
    const customRes = await d.render();
    assertValidSvg(customRes.svg);
    expect(customRes.svg).toContain('ad-custom-svg');
    expect(customRes.svg).toContain('Center Node');
    expect(customRes.svg).not.toContain('fill="#000000"');

    const ep = await AkshaDiagram.create({ width: 520, height: 320, theme: 'blueprint' });
    ep.embedPath(
      [
        { d: 'M 10 50 L 50 10 L 90 50 L 50 90 Z', regionId: 'core-diamond' },
        { d: 'M 35 50 A 15 15 0 1 0 65 50 A 15 15 0 1 0 35 50 Z', regionId: 'inner-ring' },
      ],
      {
        viewBox: [0, 0, 100, 100],
        highlight: ['inner-ring'],
        grid: true,
        title: 'Embedded Vector Paths',
      }
    );
    const epRes = await ep.render();
    assertValidSvg(epRes.svg);
    expect(epRes.svg).toContain('ad-embed-path');
    expect(epRes.svg).toContain('data-region="inner-ring"');
  });

  it('falls back cleanly to elkjs schematic flow for unknown anatomical structures & invalid inputs', async () => {
    const d = await AkshaDiagram.create({ domain: 'bio', theme: 'light' });
    d.biology.anatomy('Hypothalamic-Pituitary-Adrenal Axis');
    const res = await d.render();
    assertValidSvg(res.svg);
    expect(res.svg).toContain('ad-schematic-fallback');
    expect(res.svg).toContain('ad-arch-graph');
    expect(res.svg).toContain('Hypothalamic-Pituitary-Adrenal Axis');

    // Sync fallback via DSL
    const syncFb = renderAdSync(`
      domain bio
      anatomy("Endocrine Feedback Loop")
    `);
    assertValidSvg(syncFb.svg);
    expect(syncFb.svg).toContain('ad-schematic-fallback');

    // Invalid SMILES and invalid math expression do not crash
    const safeFail = await renderAd(`
      domain chem
      molecule("((invalid_smiles", 150, 150, label="Fallback Mol")
    `);
    assertValidSvg(safeFail.svg);
    expect(safeFail.svg).toContain('Fallback Mol');

    const mathFail = await renderAd(`
      domain math
      axes(x=[-2,2], y=[-2,2])
      plot("1 / / 2")
    `);
    assertValidSvg(mathFail.svg);
    expect(mathFail.svg).toContain('Invalid expression');
  });
});
