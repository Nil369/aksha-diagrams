import { createSvgElement, SVG_NS } from './dom.js';

interface SvgDocLike {
  createElementNS(ns: string, tag: string): Element;
  createTextNode(data: string): Text;
}

const ATTR_RE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
const TOKEN_RE = /<(\/?)([a-zA-Z_:][-a-zA-Z0-9_:.]*)([^>]*?)(\/?)>|([^<]+)/g;

function decodeEntities(str: string): string {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

/**
 * Parses an SVG markup fragment and appends namespace-valid SVG DOM nodes to `parent`.
 * Works identically in browser DOM and Node.js svgdom without relying on `innerHTML`.
 */
export function appendSvgFragment(
  doc: SvgDocLike,
  parent: Element,
  markup: string,
  transformAttr?: (tag: string, attrs: Record<string, string>) => Record<string, string> | null
): void {
  const stack: Array<{ el: Element | null }> = [{ el: parent }];
  TOKEN_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(markup)) !== null) {
    const [, closingSlash, tagName, attrStr, selfClosing, text] = match;

    if (text !== undefined) {
      const top = stack[stack.length - 1];
      if (top?.el && text.trim().length > 0) {
        top.el.appendChild(doc.createTextNode(decodeEntities(text)));
      }
      continue;
    }

    if (closingSlash) {
      if (stack.length > 1) {
        stack.pop();
      }
      continue;
    }

    const rawAttrs: Record<string, string> = {};
    if (attrStr) {
      ATTR_RE.lastIndex = 0;
      let aMatch: RegExpExecArray | null;
      while ((aMatch = ATTR_RE.exec(attrStr)) !== null) {
        rawAttrs[aMatch[1]] = decodeEntities(aMatch[2] ?? aMatch[3] ?? '');
      }
    }

    const parentEntry = stack[stack.length - 1];
    if (!parentEntry?.el) {
      if (!selfClosing) stack.push({ el: null });
      continue;
    }

    const finalAttrs = transformAttr ? transformAttr(tagName, rawAttrs) : rawAttrs;
    if (finalAttrs === null) {
      if (!selfClosing) stack.push({ el: null });
      continue;
    }

    const el = doc.createElementNS(SVG_NS, tagName);
    for (const [k, v] of Object.entries(finalAttrs)) {
      el.setAttribute(k, v);
    }
    parentEntry.el.appendChild(el);

    if (!selfClosing) {
      stack.push({ el });
    }
  }
}

/**
 * Deterministically scopes all `id="..."` attributes and corresponding `url(#...)` / `href="#..."`
 * references inside raw SVG markup so embedded SVGs never collide or lose gradient/clipPath links.
 */
export function scopeSvgIds(markup: string, makeId: (rawId: string) => string): string {
  const idMap = new Map<string, string>();
  const withScopedIds = markup.replace(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/g, (_m, q1: string, q2: string) => {
    const oldId = q1 ?? q2;
    let mapped = idMap.get(oldId);
    if (!mapped) {
      mapped = makeId(oldId.replace(/[^a-zA-Z0-9_-]/g, '') || 'node');
      idMap.set(oldId, mapped);
    }
    return `id="${mapped}"`;
  });

  if (idMap.size === 0) return withScopedIds;

  return withScopedIds
    .replace(/url\(#([^)\s'"]+)\)/g, (full, ref: string) => {
      const mapped = idMap.get(ref);
      return mapped ? `url(#${mapped})` : full;
    })
    .replace(/(\b(?:xlink:)?href\s*=\s*)(?:"(#[^"]+)"|'(#[^']+)')/g, (full, prefix: string, h1: string, h2: string) => {
      const raw = (h1 ?? h2).slice(1);
      const mapped = idMap.get(raw);
      return mapped ? `${prefix}"#${mapped}"` : full;
    });
}

export { createSvgElement };
