import MarkdownIt from 'markdown-it';
import { markdownItAkshaDiagrams } from 'aksha-diagrams/markdown-it';
import { renderPreview } from './renderPreview';

const md = new MarkdownIt({ html: true, linkify: true }).use(markdownItAkshaDiagrams);

export interface MarkdownArticleResult {
  html: string;
  domain: string;
  elapsedMs: number;
}

/**
 * Renders full Markdown (with ```ad fences, headings, prose, and text wrapping) identically
 * to the root `/playground`, upgrading `arch`, extended charts, and explicit theme overrides.
 */
export async function renderMarkdownArticle(
  markdownSrc: string,
  themeOverride?: string
): Promise<MarkdownArticleResult> {
  const start =
    typeof performance !== 'undefined' ? performance.now() : Date.now();

  let html = md.render(markdownSrc);
  let lastDomain = 'data';

  const blocks: Array<{ meta: string; code: string }> = [];
  const fenceRe = /```ad([^\n]*)\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = fenceRe.exec(markdownSrc)) !== null) {
    blocks.push({ meta: match[1].trim(), code: match[2] });
  }

  if (blocks.length > 0 && typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div id="__root">${html}</div>`, 'text/html');
    const root = doc.getElementById('__root');
    if (root) {
      const figures = Array.from(root.querySelectorAll('figure.ad-figure'));
      for (let i = 0; i < Math.min(blocks.length, figures.length); i++) {
        const b = blocks[i];
        const lowerCode = b.code.toLowerCase();
        const needsUpgrade =
          Boolean(themeOverride && themeOverride !== 'default') ||
          /\bdomain\s*=?\s*arch\b|\bnode\s*\(/.test(lowerCode) ||
          /\barch\b/.test(b.meta.toLowerCase()) ||
          /\b(?:piechart|donutchart|bubbleplot|scatterplot)\b/.test(lowerCode);

        if (needsUpgrade) {
          try {
            const res = await renderPreview(
              b.code,
              themeOverride && themeOverride !== 'default' ? { theme: themeOverride } : {},
              b.meta
            );
            lastDomain = res.domain;
            const tmpDoc = parser.parseFromString(res.html, 'text/html');
            const replacement = tmpDoc.body.firstElementChild;
            if (replacement) {
              figures[i].replaceWith(replacement);
            }
          } catch {
            // Keep sync fallback figure if block has incomplete edits
          }
        }
      }
      html = root.innerHTML;
    }
  } else if (blocks.length > 0) {
    // SSR path: upgrade figures cleanly via regex replacement when theme/extended charts apply
    const figureParts = html.split(/(<figure class="ad-figure[\s\S]*?<\/figure>)/g);
    let figIdx = 0;
    for (let i = 0; i < figureParts.length; i++) {
      if (figureParts[i].startsWith('<figure class="ad-figure') && figIdx < blocks.length) {
        const b = blocks[figIdx++];
        try {
          const res = await renderPreview(
            b.code,
            themeOverride && themeOverride !== 'default' ? { theme: themeOverride } : {},
            b.meta
          );
          lastDomain = res.domain;
          figureParts[i] = res.html;
        } catch {
          // Keep fallback
        }
      }
    }
    html = figureParts.join('');
  }

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    html,
    domain: lastDomain,
    elapsedMs: Math.max(1, Math.round(end - start)),
  };
}
