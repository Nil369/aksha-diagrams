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

export { createSvgElement };
