import { AkshaDiagram } from '../diagram.js';
import { escapeHtml, parseFenceMeta } from '../core/layout.js';
import { parseAdScript } from '../core/parser.js';
import { renderAd, renderAdSync } from '../core/renderer.js';
import type { RenderOptions, RenderResult } from '../types.js';
import { attachAnatomyInteractivity } from './anatomyInteractive.js';

export interface AutoRenderOptions extends RenderOptions {
  /**
   * CSS selector for code blocks to convert. Defaults to `'code.language-ad, pre.language-ad'`.
   */
  selector?: string;
  /**
   * Root element to scan. Defaults to `document`.
   */
  root?: ParentNode;
}

function extractMetaFromElement(el: Element): string {
  const explicitMeta = el.getAttribute('data-ad-meta') ?? el.getAttribute('data-meta');
  if (explicitMeta) return explicitMeta;

  const parts: string[] = [];
  const align = el.getAttribute('data-align');
  const width = el.getAttribute('data-width');
  const caption = el.getAttribute('data-caption');
  const theme = el.getAttribute('data-theme');
  const domain = el.getAttribute('data-domain');

  if (align) parts.push(align);
  if (width) parts.push(`width="${width}"`);
  if (caption) parts.push(`caption="${caption.replace(/"/g, '\\"')}"`);
  if (theme) parts.push(`theme="${theme}"`);
  if (domain) parts.push(`domain="${domain}"`);
  return parts.join(' ');
}

/**
 * Scans the DOM for `<code class="language-ad">` blocks and replaces them
 * (or their enclosing `<pre>`) with rendered `<figure class="ad-figure">...</figure>` SVGs.
 */
export async function renderAll(options: AutoRenderOptions = {}): Promise<RenderResult[]> {
  if (typeof document === 'undefined') return [];

  const root = options.root ?? document;
  const selector = options.selector ?? 'code.language-ad, pre.language-ad';
  const nodes = Array.from(root.querySelectorAll(selector));
  const results: RenderResult[] = [];

  for (const el of nodes) {
    if (el.getAttribute('data-ad-rendered') === 'true') continue;
    el.setAttribute('data-ad-rendered', 'true');

    const script = el.textContent ?? '';
    const metaRaw = extractMetaFromElement(el);

    try {
      const res = await renderAd(script, options, metaRaw);
      const container = document.createElement('div');
      container.innerHTML = res.html;
      const figure = container.firstElementChild;

      if (figure) {
        const preParent = el.parentElement?.tagName.toLowerCase() === 'pre' ? el.parentElement : null;
        const target = preParent ?? el;
        target.replaceWith(figure);
        attachAnatomyInteractivity(figure);
      }
      results.push(res);
    } catch (err) {
      const meta = parseFenceMeta(metaRaw);
      const msg = err instanceof Error ? err.message : String(err);
      const errFig = document.createElement('figure');
      errFig.className = `ad-figure ad-align-${meta.align} ad-error`;
      errFig.innerHTML = `Diagram error: ${escapeHtml(msg)}`;
      const preParent = el.parentElement?.tagName.toLowerCase() === 'pre' ? el.parentElement : null;
      (preParent ?? el).replaceWith(errFig);
    }
  }

  return results;
}

export function observeAdBlocks(options: AutoRenderOptions = {}): MutationObserver | null {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  const observer = new MutationObserver(() => {
    void renderAll(options);
  });
  observer.observe(document.body ?? document.documentElement, {
    childList: true,
    subtree: true,
  });
  return observer;
}

// Auto-run in browser environments on DOMContentLoaded
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const run = () => {
    void renderAll();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    queueMicrotask(run);
  }
}

export { AkshaDiagram, attachAnatomyInteractivity, parseAdScript, parseFenceMeta, renderAd, renderAdSync };
