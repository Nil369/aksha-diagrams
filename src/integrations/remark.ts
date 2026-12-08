import type { Code, Root } from 'mdast';
import { visit } from 'unist-util-visit';
import { escapeHtml, parseFenceMeta } from '../core/layout.js';
import { renderAd } from '../core/renderer.js';
import type { RenderOptions } from '../types.js';

export interface RemarkAkshaOptions extends RenderOptions {
  /**
   * Language tag to match in fenced code blocks. Defaults to `'ad'`.
   */
  lang?: string;
  /**
   * Output node format:
   * - `'hast'` (default): attaches HAST `data.hName` / `data.hProperties` / `data.hChildren` directly
   *   for zero-config `react-markdown`, Astro, MDX, and `remark-rehype` without `rehype-raw` or `allowDangerousHtml`.
   * - `'html'`: replaces the code node with an mdast `html` node (`<figure>...</figure>`).
   *   Use with `rehype-raw` or `allowDangerousHtml: true`.
   */
  mode?: 'html' | 'hast';
  /**
   * If true, throws on diagram errors instead of rendering an inline error figure.
   */
  throwOnError?: boolean;
}

interface HastElement {
  type: 'element';
  tagName: string;
  properties: Record<string, string | string[]>;
  children: Array<HastElement | { type: 'text'; value: string }>;
}

function parseXmlToHast(markup: string): HastElement[] {
  const root: HastElement = {
    type: 'element',
    tagName: 'root',
    properties: {},
    children: [],
  };
  const stack: HastElement[] = [root];
  const tokenRe = /<(\/?)([a-zA-Z_:][-a-zA-Z0-9_:.]*)([^>]*?)(\/?)>|([^<]+)/g;
  const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(markup)) !== null) {
    const [, closing, tag, attrStr, selfClose, text] = m;
    if (text !== undefined) {
      if (text.trim()) {
        stack[stack.length - 1].children.push({ type: 'text', value: text });
      }
      continue;
    }
    if (closing) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const props: Record<string, string | string[]> = {};
    if (attrStr) {
      attrRe.lastIndex = 0;
      let am: RegExpExecArray | null;
      while ((am = attrRe.exec(attrStr)) !== null) {
        const key = am[1] === 'class' ? 'className' : am[1];
        const val = am[2] ?? am[3] ?? '';
        props[key] = key === 'className' ? val.split(/\s+/).filter(Boolean) : val;
      }
    }
    const el: HastElement = {
      type: 'element',
      tagName: tag,
      properties: props,
      children: [],
    };
    stack[stack.length - 1].children.push(el);
    if (!selfClose) {
      stack.push(el);
    }
  }
  return root.children as HastElement[];
}

/**
 * Unified / Remark plugin for `aksha-diagrams`.
 * Transforms fenced code blocks tagged with ```ad (e.g. ```ad right width="45%" caption="...").
 */
export function remarkAkshaDiagrams(options: RemarkAkshaOptions = {}) {
  const targetLang = (options.lang ?? 'ad').toLowerCase();
  const mode = options.mode ?? 'hast';

  return async function transformer(tree: Root): Promise<void> {
    const matches: Array<{ node: Code; index: number; parent: { children: unknown[] } }> = [];

    visit(tree, 'code', (node, index, parent) => {
      if (
        parent &&
        typeof index === 'number' &&
        node.lang &&
        node.lang.toLowerCase() === targetLang
      ) {
        matches.push({ node, index, parent: parent as { children: unknown[] } });
      }
    });

    await Promise.all(
      matches.map(async ({ node, index, parent }) => {
        const metaRaw = node.meta ?? '';
        try {
          const result = await renderAd(node.value, options, metaRaw);

          if (mode === 'hast') {
            const parsedChildren = parseXmlToHast(result.svg);
            const classes = ['ad-figure', `ad-align-${result.meta.align}`];
            if (result.meta.theme && result.meta.theme !== 'default') {
              classes.push(`ad-theme-${result.meta.theme}`);
            }
            if (result.meta.className) {
              classes.push(result.meta.className);
            }
            if (result.meta.caption) {
              parsedChildren.push({
                type: 'element',
                tagName: 'figcaption',
                properties: { className: ['ad-caption'] },
                children: [{ type: 'text', value: result.meta.caption }],
              });
            }

            parent.children[index] = {
              type: 'paragraph',
              data: {
                hName: 'figure',
                hProperties: {
                  className: classes,
                  ...(result.meta.theme ? { 'data-ad-theme': result.meta.theme } : {}),
                  ...(result.meta.width ? { style: `width: ${result.meta.width}` } : {}),
                },
                hChildren: parsedChildren,
              },
              children: [],
            };
          } else {
            parent.children[index] = {
              type: 'html',
              value: result.html,
            };
          }
        } catch (err) {
          if (options.throwOnError) throw err;
          const meta = parseFenceMeta(metaRaw);
          const msg = err instanceof Error ? err.message : String(err);
          parent.children[index] = {
            type: 'html',
            value: `<figure class="ad-figure ad-align-${meta.align} ad-error">Diagram error: ${escapeHtml(msg)}</figure>`,
          };
        }
      })
    );
  };
}

export default remarkAkshaDiagrams;
