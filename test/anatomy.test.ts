import { describe, expect, it } from 'vitest';
import {
  ALL_ANATOMY_ASSETS,
  ANATOMY_MANIFEST,
  AkshaDiagram,
  getAnatomySvgAsset,
  listAnatomyEntriesBySystem,
  parseDiagram,
  renderAd,
  resolveAnatomyEntry,
  validateDiagram,
  type AnatomyBodySystem,
} from '../src/index.js';

const ALL_BODY_SYSTEMS: AnatomyBodySystem[] = [
  'skeletal',
  'muscular',
  'digestive',
  'urinary',
  'reproductive',
  'nervous',
  'cardiovascular',
  'respiratory',
  'endocrine',
  'lymphatic',
  'integumentary',
  'sensory',
];

function assertCleanStandaloneSvg(svg: string): void {
  expect(svg).toContain('<svg');
  expect(svg).toMatch(/viewBox="0 0 \d+(?:\.\d+)? \d+(?:\.\d+)?"/);
  expect(svg).not.toContain('NaN');
  expect(svg).not.toContain('undefined');
  expect(svg).not.toContain('<foreignObject');
  expect(svg).not.toContain('<script');
  expect(svg).not.toContain('<image');

  const urlRefs = Array.from(svg.matchAll(/url\(#([^)\s"']+)\)/g)).map((m) => m[1]);
  for (const id of urlRefs) {
    expect(svg).toContain(`id="${id}"`);
  }
}

describe('Human Anatomy Atlas & Provenance System', () => {
  it('loads all pure-vector SVG assets with complete licensing & attribution metadata', () => {
    const keys = Object.keys(ALL_ANATOMY_ASSETS);
    expect(keys.length).toBeGreaterThanOrEqual(70);

    for (const key of keys) {
      const asset = getAnatomySvgAsset(key);
      expect(asset).toBeDefined();
      expect(asset!.viewBox).toHaveLength(4);
      expect(asset!.viewBox[2]).toBeGreaterThan(0);
      expect(asset!.viewBox[3]).toBeGreaterThan(0);
      expect(asset!.markup.length).toBeGreaterThan(50);
      expect(asset!.markup).not.toContain('<image');
      expect(asset!.markup).not.toContain('<foreignObject');
      expect(asset!.markup).not.toContain('<script');

      // Every asset must carry full provenance & licensing metadata
      expect(asset!.source.origin.length).toBeGreaterThan(2);
      expect(asset!.source.creator.length).toBeGreaterThan(2);
      expect(asset!.source.url).toMatch(/^https?:\/\//);
      expect(asset!.source.license.length).toBeGreaterThan(1);
      expect(asset!.source.attribution.length).toBeGreaterThan(3);
      expect(asset!.source.modificationStatus.length).toBeGreaterThan(2);
    }
  });

  it('covers all 12 human body systems in ANATOMY_MANIFEST and verifies every assetKey exists', () => {
    for (const system of ALL_BODY_SYSTEMS) {
      const entries = listAnatomyEntriesBySystem(system);
      expect(entries.length).toBeGreaterThanOrEqual(1);
    }

    for (const entry of Object.values(ANATOMY_MANIFEST)) {
      expect(Object.keys(entry.views).length).toBeGreaterThanOrEqual(1);
      for (const viewSpec of Object.values(entry.views)) {
        if (viewSpec.assetKey) {
          expect(getAnatomySvgAsset(viewSpec.assetKey)).toBeDefined();
        } else {
          expect(viewSpec.procedural).toBeTypeOf('function');
          expect(viewSpec.source).toBeDefined();
          expect(viewSpec.source!.attribution.length).toBeGreaterThan(3);
        }
      }
    }

    // Alias resolution works cleanly
    expect(resolveAnatomyEntry('human-urinary-system')?.id).toBe('human-urinary-system');
    expect(resolveAnatomyEntry('urinary')?.id).toBe('human-urinary-system');
    expect(resolveAnatomyEntry('skull')?.id).toBe('human-skull');
    expect(resolveAnatomyEntry('human-eye')?.id).toBe('human-eye');
    expect(resolveAnatomyEntry('skin')?.id).toBe('human-skin');
    expect(resolveAnatomyEntry('does-not-exist')).toBeUndefined();
  });

  it('preserves aspect ratio, viewBox, whitespace trimming, and attribution footer across themes', async () => {
    const urinaryRes = await renderAd(`
      domain biology
      size 900 700
      anatomy("human-urinary-system", view="anterior", labels=true, detail="high")
    `);
    assertCleanStandaloneSvg(urinaryRes.svg);
    expect(urinaryRes.domain).toBe('bio');
    expect(urinaryRes.svg).toContain('viewBox="0 0 900 700"');
    expect(urinaryRes.svg).toContain('Servier Medical Art');
    expect(urinaryRes.svg).toContain('CC BY 3.0');
    expect(urinaryRes.svg).toContain('Adrenal gland');
    expect(urinaryRes.svg).toContain('Urinary bladder');

    // Blueprint & schematic modes work without losing SVG validity
    const bpRes = await renderAd(`
      domain biology
      theme blueprint
      anatomy("human-heart", view="valves", style="blueprint", detail="schematic")
    `);
    assertCleanStandaloneSvg(bpRes.svg);
    expect(bpRes.svg).toContain('ad-theme-blueprint');

    // Attribution opt-out works cleanly when requested
    const noAttrRes = await renderAd(`
      domain bio
      anatomy("human-eye", attribution=false, trimWhitespace=false)
    `);
    assertCleanStandaloneSvg(noAttrRes.svg);
    expect(noAttrRes.svg).not.toContain('Source: Servier Medical Art');
  });

  it('supports callouts, numbered markers, legend panels, terminology modes, and unlabelled exam practice mode', async () => {
    // Exam practice unlabelled mode: hides callout text but preserves interactive hotspots
    const examRes = await renderAd(`
      domain bio
      anatomy("human-skeletal-system", view="anterior", labels=false)
    `);
    assertCleanStandaloneSvg(examRes.svg);
    expect(examRes.svg).toContain('ad-anatomy-hotspots');
    expect(examRes.svg).not.toContain('class="ad-anatomy-callouts"');

    // Numbered + legend + scientific terminology mode
    const numRes = await renderAd(`
      domain bio
      size 920 640
      anatomy("human-kidney", view="longitudinal", labelMode="numbered", terminology="scientific", legend=true)
    `);
    assertCleanStandaloneSvg(numRes.svg);
    expect(numRes.svg).toContain('ad-anatomy-legend');
    expect(numRes.svg).toContain('Cortex renalis');
    expect(numRes.svg).toContain('Pyramides renales');

    // Highlighting & layer filtering & zoomRegion
    const hiRes = await renderAd(`
      domain biology
      size 900 620
      anatomy("human-neuron", labels=true, highlight=["axon", "dendrites", "soma"])
    `);
    assertCleanStandaloneSvg(hiRes.svg);
    expect(hiRes.svg).toContain('ad-bio-neuron');

    const zoomedHeart = await renderAd(`
      domain bio
      anatomy("human-heart", view="cross-section", highlight=["left-ventricle", "aorta"], zoomRegion="aorta", layers=["vessels", "chambers"])
    `);
    assertCleanStandaloneSvg(zoomedHeart.svg);
    expect(zoomedHeart.svg).toContain('is-highlighted');
    expect(zoomedHeart.svg).toContain('is-dimmed');
    expect(zoomedHeart.svg).toContain('Aorta (Aortic arch)');
  });

  it('renders dedicated DSL commands (urinary, endocrine, integumentary, sensory) and AkshaDiagram fluent methods', async () => {
    const cmds = await renderAd(`
      domain bio
      urinary(title="Urinary Tract")
    `);
    assertCleanStandaloneSvg(cmds.svg);
    expect(cmds.svg).toContain('Urinary bladder');

    const d = await AkshaDiagram.create({ width: 820, height: 560, domain: 'bio' });
    d.biology.endocrine({ highlight: ['thyroid', 'pituitary'] });
    const endSvg = d.toSvg();
    assertCleanStandaloneSvg(endSvg);
    expect(endSvg).toContain('Pituitary');
    expect(endSvg).toContain('Thyroid');

    const skinD = await AkshaDiagram.create({ width: 820, height: 560, domain: 'bio' });
    skinD.biology.integumentary({ terminology: 'both' });
    const skinSvg = skinD.toSvg();
    assertCleanStandaloneSvg(skinSvg);
    expect(skinSvg).toContain('Epidermis');
    expect(skinSvg).toContain('Dermis');

    const earD = await AkshaDiagram.create({ width: 820, height: 560, domain: 'bio' });
    earD.biology.anatomy('human-ear', { highlight: ['cochlea'] });
    const earSvg = earD.toSvg();
    assertCleanStandaloneSvg(earSvg);
    expect(earSvg).toContain('Cochlea');
  });

  it('falls back cleanly for missing/unknown anatomical sub-structures and reports invalid DSL diagnostics', async () => {
    const fallbackRes = await renderAd(`
      domain bio
      anatomy("unmapped-exotic-organelle-xyz", labels=true)
    `);
    assertCleanStandaloneSvg(fallbackRes.svg);
    expect(fallbackRes.svg).toContain('unmapped-exotic-organelle-xyz');

    // Unknown anatomy param should trigger diagnostic in validateDiagram while valid extended params pass cleanly
    const validSource = `
      domain biology
      size 900 700
      anatomy("human-urinary-system", view="anterior", labels=true, detail="high", terminology="scientific")
    `;
    const validParsed = parseDiagram(validSource);
    expect(validParsed.domain).toBe('bio');
    expect(validParsed.commands.length).toBe(1);
    expect(validateDiagram(validSource)).toHaveLength(0);

    const diags = validateDiagram(`
      domain bio
      anatomy("human-heart", bogusParam=123)
    `);
    expect(diags.length).toBeGreaterThan(0);
    expect(diags.some((diag) => diag.code === 'UNKNOWN_PARAMETER')).toBe(true);
  });

  it('validates and renders example .ad scripts across all 12 human body systems', async () => {
    const scripts: Array<{ name: string; expectedText: string; script: string }> = [
      {
        name: 'skeletal',
        expectedText: 'Cranium',
        script: `domain biology\nsize 900 700\ntheme light\nanatomy("human-skeletal-system", view="anterior", labels=true, terminology="both", legend=true)`,
      },
      {
        name: 'muscular',
        expectedText: 'Pectoralis major',
        script: `domain biology\nsize 900 700\ntheme light\nanatomy("human-muscular-system", view="anterior", labels=true, highlight=["pectoralis", "rectus-abdominis"])`,
      },
      {
        name: 'digestive',
        expectedText: 'Stomach',
        script: `domain biology\nsize 900 700\ntheme paper\nanatomy("human-digestive-system", view="anterior", labels=true, detail="high")`,
      },
      {
        name: 'urinary',
        expectedText: 'Urinary bladder',
        script: `domain biology\nsize 900 700\ntheme light\nanatomy("human-urinary-system", view="anterior", labels=true, detail="high", legend=true)`,
      },
      {
        name: 'reproductive',
        expectedText: 'Uterus',
        script: `domain biology\nsize 900 640\ntheme light\nanatomy("female-reproductive-system", view="sagittal", labels=true, terminology="both")`,
      },
      {
        name: 'nervous',
        expectedText: 'Myelin sheath',
        script: `domain biology\nsize 900 620\ntheme light\nanatomy("human-neuron", labels=true, highlight=["axon", "dendrites", "soma"])`,
      },
      {
        name: 'cardiovascular',
        expectedText: 'Left ventricle',
        script: `domain biology\nsize 900 680\ntheme light\nanatomy("human-heart", view="cross-section", labels=true, highlight=["left-ventricle", "aorta"])`,
      },
      {
        name: 'respiratory',
        expectedText: 'Trachea',
        script: `domain biology\nsize 900 680\ntheme paper\nanatomy("human-respiratory-system", view="full", labelMode="numbered", legend=true)`,
      },
      {
        name: 'endocrine',
        expectedText: 'Thyroid gland',
        script: `domain biology\nsize 900 680\ntheme light\nanatomy("human-endocrine-system", view="anterior", labels=true, highlight=["pituitary", "thyroid", "adrenal"])`,
      },
      {
        name: 'lymphatic',
        expectedText: 'Spleen',
        script: `domain biology\nsize 900 680\ntheme light\nanatomy("human-lymphatic-system", view="anterior", labels=true, highlight=["spleen", "thymus"])`,
      },
      {
        name: 'integumentary',
        expectedText: 'Epidermis',
        script: `domain biology\nsize 900 640\ntheme paper\nanatomy("human-skin", view="cross-section", labels=true, terminology="both")`,
      },
      {
        name: 'sensory',
        expectedText: 'Retina',
        script: `domain biology\nsize 900 620\ntheme light\nanatomy("human-eye", view="cross-section", labels=true, highlight=["retina", "optic-nerve", "lens"])`,
      },
    ];

    expect(scripts.length).toBe(12);
    for (const item of scripts) {
      expect(validateDiagram(item.script)).toEqual([]);
      const res = await renderAd(item.script);
      assertCleanStandaloneSvg(res.svg);
      expect(res.svg).toContain(item.expectedText);
    }
  });
});
