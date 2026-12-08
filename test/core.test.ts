import { describe, expect, it } from 'vitest';
import { AkshaDiagram, renderAd, renderAdSync } from '../src/index.js';

describe('Core SVG Engine & Deterministic IDs', () => {
  it('generates responsive viewBox, currentColor, and CSS variable fallbacks', async () => {
    const res = await renderAd(`
      rect(20, 20, 120, 60, label="Block")
      arrow([140, 50], [240, 50], label="Flow")
    `);

    expect(res.svg).toContain('viewBox="0 0 600 380"');
    expect(res.svg).toContain('currentColor');
    expect(res.svg).toContain('var(--ad-fg');
    expect(res.svg).toContain('preserveAspectRatio="xMidYMid meet"');
    expect(res.svg).not.toContain('<foreignObject');
  });

  it('produces deterministic hashed <defs> IDs that differ across distinct diagrams', async () => {
    const scriptA = 'arrow([10, 20], [120, 20], label="A")';
    const scriptB = 'arrow([10, 20], [140, 20], label="B")';

    const r1 = await renderAd(scriptA);
    const r2 = await renderAd(scriptA);
    const r3 = await renderAd(scriptB);

    expect(r1.idPrefix).toBe(r2.idPrefix);
    expect(r1.svg).toBe(r2.svg);
    expect(r1.idPrefix).not.toBe(r3.idPrefix);

    const idMatch1 = r1.svg.match(/id="(ad-[a-z0-9]+-[^"]+)"/);
    const idMatch3 = r3.svg.match(/id="(ad-[a-z0-9]+-[^"]+)"/);
    expect(idMatch1?.[1]).toBeTruthy();
    expect(idMatch3?.[1]).toBeTruthy();
    expect(idMatch1?.[1]).not.toBe(idMatch3?.[1]);
  });

  it('renders LaTeX math primitives as pure SVG paths with zero foreignObject', async () => {
    const res = await renderAd(`
      math(200, 120, "E = \\\\frac{1}{2}mv^2 + \\\\hbar\\\\omega", size=20)
    `);

    expect(res.svg).toContain('class="ad-math"');
    expect(res.svg).toContain('<path');
    expect(res.svg).not.toContain('<foreignObject');
  });

  it('supports fluent TypeScript API via new AkshaDiagram()', async () => {
    const d = await AkshaDiagram.create({ width: 420, height: 220, domain: 'physics', theme: 'blueprint' });
    d.wall(30, 40, 140)
      .spring([30, 110], [180, 110], 7)
      .mass(180, 82, 64, 56, { label: '$m$' })
      .vector([244, 110], [340, 110], '$F$')
      .group({ x: 10, y: 10 }, (g) => {
        g.circle(20, 20, 6);
      });

    const out = await d.render();
    expect(out.svg).toContain('viewBox="0 0 420 220"');
    expect(out.svg).toContain('ad-theme-blueprint');
    expect(out.svg).toContain('ad-physics-spring');
    expect(out.svg).toContain('ad-physics-mass');
  });

  it('works synchronously via renderAdSync in Node.js', () => {
    const res = renderAdSync(`
      circle(100, 100, 40, label="Sync")
      line(140, 100, 260, 100)
    `);
    expect(res.svg).toContain('<circle');
    expect(res.svg).toContain('Sync');
  });
});
