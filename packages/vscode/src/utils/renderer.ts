import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { config as svgdomConfig, createSVGWindow } from 'svgdom';
import {
  escapeHtml,
  parseFenceMeta,
  renderAd,
  renderAdDocument,
  renderAdSync,
  type RenderDocumentItem,
  type RenderOptions,
  type RenderResult,
} from 'aksha-diagrams';
import { validateDiagram, type Diagnostic } from 'aksha-diagrams/language';

let svgDomInitialized = false;

export function ensureVsCodeSvgDom(extensionRoot?: string): void {
  if (svgDomInitialized) return;

  const candidates = [
    extensionRoot ? resolve(extensionRoot, 'media/fonts') : '',
    resolve(__dirname, '../media/fonts'),
    resolve(__dirname, '../../media/fonts'),
  ].filter(Boolean);

  const fontDir = candidates.find((p) => existsSync(p));
  if (fontDir) {
    svgdomConfig.setFontDir(fontDir);
  }

  const win = createSVGWindow();
  (globalThis as Record<string, unknown>).__akshaSvgDocument = win.document;
  svgDomInitialized = true;
}

export async function renderAkshaDocument(
  source: string,
  options: RenderOptions = {},
  fenceMeta?: string
): Promise<{ result: RenderResult; diagnostics: Diagnostic[] }> {
  ensureVsCodeSvgDom();
  const diagnostics = validateDiagram(source);
  const result = await renderAd(source, options, fenceMeta);
  return { result, diagnostics };
}

export async function renderAkshaMultiDocument(
  source: string,
  options: RenderOptions = {},
  fenceMeta?: string
): Promise<{ items: RenderDocumentItem[]; diagnostics: Diagnostic[] }> {
  ensureVsCodeSvgDom();
  const diagnostics = validateDiagram(source);
  const items = await renderAdDocument(source, options, fenceMeta);
  return { items, diagnostics };
}

export function renderAkshaDocumentSync(
  source: string,
  options: RenderOptions = {},
  fenceMeta?: string
): { result: RenderResult; diagnostics: Diagnostic[] } {
  ensureVsCodeSvgDom();
  const diagnostics = validateDiagram(source);
  const result = renderAdSync(source, options, fenceMeta);
  return { result, diagnostics };
}

function unescapeHtmlEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function extractAttr(attrs: string, name: string): string | undefined {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = attrs.match(re);
  return m ? (m[1] ?? m[2]) : undefined;
}

function buildMetaFromHtmlAttrs(attrs: string): string {
  const explicit = extractAttr(attrs, 'data-ad-meta') ?? extractAttr(attrs, 'data-meta');
  if (explicit) return explicit;
  const parts: string[] = [];
  const align = extractAttr(attrs, 'data-align');
  const width = extractAttr(attrs, 'data-width');
  const caption = extractAttr(attrs, 'data-caption');
  const theme = extractAttr(attrs, 'data-theme');
  const domain = extractAttr(attrs, 'data-domain');
  if (align) parts.push(align);
  if (width) parts.push(`width="${width}"`);
  if (caption) parts.push(`caption="${caption.replace(/"/g, '\\"')}"`);
  if (theme) parts.push(`theme="${theme}"`);
  if (domain) parts.push(`domain="${domain}"`);
  return parts.join(' ');
}

/**
 * Replaces `<pre class="language-ad">...</pre>`, `<pre><code class="language-ad">...</code></pre>`,
 * and `<code class="language-ad">...</code>` blocks in HTML using the existing Aksha rendering engine.
 */
export async function transformHtmlWithAkshaDiagrams(
  html: string,
  options: RenderOptions = {}
): Promise<{ html: string; count: number; errors: string[] }> {
  ensureVsCodeSvgDom();
  let count = 0;
  const errors: string[] = [];

  // Match <pre ...><code class="...language-ad...">...</code></pre>, <pre class="...language-ad...">...</pre>, or <code class="...language-ad...">...</code>
  const blockRe =
    /<pre([^>]*)>\s*<code([^>]*\bclass\s*=\s*["'][^"']*\blanguage-ad\b[^"']*["'][^>]*)>([\s\S]*?)<\/code>\s*<\/pre>|<pre([^>]*\bclass\s*=\s*["'][^"']*\blanguage-ad\b[^"']*["'][^>]*)>([\s\S]*?)<\/pre>|<code([^>]*\bclass\s*=\s*["'][^"']*\blanguage-ad\b[^"']*["'][^>]*)>([\s\S]*?)<\/code>/gi;

  const matches: Array<{
    full: string;
    start: number;
    end: number;
    attrs: string;
    script: string;
  }> = [];

  let m: RegExpExecArray | null;
  while ((m = blockRe.exec(html)) !== null) {
    const attrs = m[2] ?? m[1] ?? m[4] ?? m[6] ?? '';
    const rawContent = m[3] ?? m[5] ?? m[7] ?? '';
    matches.push({
      full: m[0],
      start: m.index,
      end: m.index + m[0].length,
      attrs,
      script: unescapeHtmlEntities(rawContent),
    });
  }

  if (matches.length === 0) {
    return { html, count: 0, errors: [] };
  }

  const replacements = await Promise.all(
    matches.map(async (item) => {
      const metaRaw = buildMetaFromHtmlAttrs(item.attrs);
      try {
        const res = await renderAd(item.script, options, metaRaw);
        count++;
        return res.html;
      } catch (err) {
        const meta = parseFenceMeta(metaRaw);
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(msg);
        return `<figure class="ad-figure ad-align-${meta.align} ad-error">Diagram error: ${escapeHtml(msg)}</figure>`;
      }
    })
  );

  let out = '';
  let cursor = 0;
  for (let i = 0; i < matches.length; i++) {
    out += html.slice(cursor, matches[i].start);
    out += replacements[i];
    cursor = matches[i].end;
  }
  out += html.slice(cursor);

  return { html: out, count, errors };
}
