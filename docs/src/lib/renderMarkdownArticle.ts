import MarkdownIt from 'markdown-it';
import { renderAdDocumentHtml, renderLatexToSvg } from 'aksha-diagrams';
import { markdownItAkshaDiagrams } from 'aksha-diagrams/markdown-it';
import { renderPreview } from './renderPreview';

const md = new MarkdownIt({ html: true, linkify: true }).use(markdownItAkshaDiagrams);

function renderInlineTexInHtml(html: string): string {
  if (!html.includes('$')) return html;
  const protectedChunks: string[] = [];
  const masked = html.replace(/<(svg|pre|code|figcaption)\b[^>]*>[\s\S]*?<\/\1>/gi, (m) => {
    const idx = protectedChunks.length;
    protectedChunks.push(m);
    return `\u0002PROTECTED${idx}\u0002`;
  });

  const withMath = masked.replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (full, expr) => {
    try {
      const payload = renderLatexToSvg(expr.trim(), false);
      const vb = payload.viewBox.join(' ');
      return `<svg class="ad-inline-math" xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${payload.widthEx}ex" height="${payload.heightEx}ex" style="vertical-align:${payload.verticalAlignEx}ex;overflow:visible;" fill="currentColor" stroke="currentColor" role="img" aria-label="${expr.replace(/"/g, '&quot;')}">${payload.innerSvg}</svg>`;
    } catch {
      return full;
    }
  });

  return withMath.replace(/\u0002PROTECTED(\d+)\u0002/g, (_m, i) => protectedChunks[Number(i)] ?? '');
}

export interface MarkdownArticleResult {
  html: string;
  domain: string;
  elapsedMs: number;
}

/**
 * Renders full Markdown (with ```ad fences, headings, prose, and text wrapping) OR
 * standalone `.ad` notebook documents (`h1()`, `p()`, `---`, `domain ...`) identically
 * across the live Playground, articles, and SSR pages.
 */
export async function renderMarkdownArticle(
  markdownSrc: string,
  themeOverride?: string
): Promise<MarkdownArticleResult> {
  const start =
    typeof performance !== 'undefined' ? performance.now() : Date.now();

  const hasFence = /```ad\b/i.test(markdownSrc);
  const looksLikeAdDocument =
    !hasFence &&
    (/^\s*(?:h1|h2|h3|h4|p|note|section|heading|divider)\s*\(/m.test(markdownSrc) ||
      /^\s*domain\s+\w+/m.test(markdownSrc));

  if (looksLikeAdDocument) {
    const normalizedScript = markdownSrc
      .replace(/^(\s*domain\s+)(?:semiconductors?|electronics)\b/gim, '$1physics')
      .replace(/^(\s*domain\s+)biology\b/gim, '$1bio')
      .replace(/^(\s*domain\s+)chemistry\b/gim, '$1chem')
      .replace(/^(\s*domain\s+)math(?:ematics|s)?\b/gim, '$1math');
    const docRes = await renderAdDocumentHtml(
      normalizedScript,
      themeOverride && themeOverride !== 'default' ? { theme: themeOverride } : {}
    );
    const firstDiag = docRes.items.find((i) => i.kind === 'diagram' && i.result);
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      html: docRes.html,
      domain: firstDiag?.result?.domain ?? 'core',
      elapsedMs: Math.max(1, Math.round(end - start)),
    };
  }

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
          /\barch\b/.test(b.meta.toLowerCase());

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

  html = renderInlineTexInHtml(html);

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    html,
    domain: lastDomain,
    elapsedMs: Math.max(1, Math.round(end - start)),
  };
}
