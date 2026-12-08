import type MarkdownIt from 'markdown-it';
import { escapeHtml, parseFenceMeta } from '../core/layout.js';
import { renderAdSync } from '../core/renderer.js';
import type { RenderOptions } from '../types.js';

export interface MarkdownItAkshaOptions extends RenderOptions {
  /**
   * Fence language identifier. Defaults to `'ad'`.
   */
  lang?: string;
  /**
   * If true, rethrows diagram errors instead of rendering an inline error figure.
   */
  throwOnError?: boolean;
}

/**
 * Markdown-it plugin for `aksha-diagrams` (ideal for live editors and `md-to-pdf`).
 *
 * Example:
 * ```ts
 * import MarkdownIt from 'markdown-it';
 * import { markdownItAkshaDiagrams } from 'aksha-diagrams/markdown-it';
 *
 * const md = new MarkdownIt().use(markdownItAkshaDiagrams);
 * ```
 */
export function markdownItAkshaDiagrams(
  md: MarkdownIt,
  options: MarkdownItAkshaOptions = {}
): void {
  const targetLang = (options.lang ?? 'ad').toLowerCase();
  const defaultFence =
    md.renderer.rules.fence ??
    ((tokens, idx, opts, _env, self) => self.renderToken(tokens, idx, opts));

  md.renderer.rules.fence = (tokens, idx, opts, env, self) => {
    const token = tokens[idx];
    const info = (token.info ?? '').trim();

    if (info) {
      const spaceIdx = info.search(/\s/);
      const lang = (spaceIdx === -1 ? info : info.slice(0, spaceIdx)).toLowerCase();
      if (lang === targetLang) {
        const metaRaw = spaceIdx === -1 ? '' : info.slice(spaceIdx + 1).trim();
        try {
          const result = renderAdSync(token.content, options, metaRaw);
          return `${result.html}\n`;
        } catch (err) {
          if (options.throwOnError) throw err;
          const meta = parseFenceMeta(metaRaw);
          const msg = err instanceof Error ? err.message : String(err);
          return `<figure class="ad-figure ad-align-${meta.align} ad-error">Diagram error: ${escapeHtml(msg)}</figure>\n`;
        }
      }
    }

    return defaultFence(tokens, idx, opts, env, self);
  };
}

export default markdownItAkshaDiagrams;
