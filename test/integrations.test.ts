import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import MarkdownIt from 'markdown-it';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';
import { markdownItAkshaDiagrams } from '../src/integrations/markdown-it.js';
import { remarkAkshaDiagrams } from '../src/integrations/remark.js';

const SAMPLE_MD = `
# Oscillations

\`\`\`ad right width="45%" caption="Fig 1: Harmonic Oscillator"
domain physics
wall(30, 30, 120)
spring([30, 90], [180, 90], 8)
mass(180, 65, 60, 50, label="$m$")
\`\`\`

Text wrapping alongside the oscillator diagram.
`;

describe('Markdown Integrations & CSS', () => {
  it('renders ```ad fences in markdown-it with figure wrapper and caption', () => {
    const md = new MarkdownIt().use(markdownItAkshaDiagrams);
    const html = md.render(SAMPLE_MD);

    expect(html).toContain('<figure class="ad-figure ad-align-right" style="width: 45%">');
    expect(html).toContain('<figcaption class="ad-caption">Fig 1: Harmonic Oscillator</figcaption>');
    expect(html).toContain('<svg ');
    expect(html).toContain('ad-physics-spring');
  });

  it('leaves non-ad fenced code blocks untouched in markdown-it', () => {
    const md = new MarkdownIt().use(markdownItAkshaDiagrams);
    const html = md.render('```ts\nconst x = 1;\n```');
    expect(html).toContain('<code class="language-ts">');
    expect(html).not.toContain('ad-figure');
  });

  it('renders ```ad fences in unified/remark (default hast mode without allowDangerousHtml)', async () => {
    const file = await unified()
      .use(remarkParse)
      .use(remarkAkshaDiagrams)
      .use(remarkRehype)
      .use(rehypeStringify)
      .process(SAMPLE_MD);

    const html = String(file);
    expect(html).toContain('<figure class="ad-figure ad-align-right" style="width: 45%">');
    expect(html).toContain('<figcaption class="ad-caption">Fig 1: Harmonic Oscillator</figcaption>');
    expect(html).toContain('<svg ');
  });

  it('renders ```ad fences in unified/remark (html mode with allowDangerousHtml)', async () => {
    const file = await unified()
      .use(remarkParse)
      .use(remarkAkshaDiagrams, { mode: 'html' })
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(rehypeStringify, { allowDangerousHtml: true })
      .process(SAMPLE_MD);

    const html = String(file);
    expect(html).toContain('<figure class="ad-figure ad-align-right" style="width: 45%">');
    expect(html).toContain('<figcaption class="ad-caption">Fig 1: Harmonic Oscillator</figcaption>');
    expect(html).toContain('<svg ');
  });

  it('ships print-safe & responsive layout rules in styles.css', () => {
    const css = readFileSync(resolve('src/styles.css'), 'utf8');
    expect(css).toContain('.ad-align-left');
    expect(css).toContain('float: left;');
    expect(css).toContain('margin: 0.25rem 1.5rem 1rem 0;');
    expect(css).toContain('.ad-align-right');
    expect(css).toContain('float: right;');
    expect(css).toContain('margin: 0.25rem 0 1rem 1.5rem;');
    expect(css).toContain('.ad-align-center');
    expect(css).toContain('break-inside: avoid');
    expect(css).toContain('clear: both');
    expect(css).toContain('@media screen and (max-width: 640px)');
    expect(css).toContain('@media print');
  });
});
