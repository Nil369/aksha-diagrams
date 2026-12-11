import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';

interface MathSvgPayload {
  viewBox: [number, number, number, number];
  widthEx: number;
  heightEx: number;
  verticalAlignEx: number;
  innerSvg: string;
}

let cachedDoc: ReturnType<typeof mathjax.document> | null = null;
let cachedAdaptor: ReturnType<typeof liteAdaptor> | null = null;

function getMathJaxInstance() {
  if (!cachedDoc || !cachedAdaptor) {
    const adaptor = liteAdaptor();
    RegisterHTMLHandler(adaptor);
    const tex = new TeX({ packages: AllPackages });
    // fontCache: 'none' outputs pure inline <path d="..."> without <defs> IDs or <foreignObject>
    const svg = new SVG({ fontCache: 'none' });
    cachedDoc = mathjax.document('', { InputJax: tex, OutputJax: svg });
    cachedAdaptor = adaptor;
  }
  return { doc: cachedDoc, adaptor: cachedAdaptor };
}

/**
 * Converts a LaTeX expression synchronously into inline SVG path markup
 * using MathJax's SVG output jax (zero <foreignObject>, 100% PDF-safe).
 */
export function renderLatexToSvg(texExpr: string, display = false): MathSvgPayload {
  const { doc, adaptor } = getMathJaxInstance();
  const node = doc.convert(texExpr, { display });
  const rawHtml = adaptor.innerHTML(node);

  const vbMatch = rawHtml.match(/viewBox="([^"]+)"/);
  const widthMatch = rawHtml.match(/width="([\d.]+)ex"/);
  const heightMatch = rawHtml.match(/height="([\d.]+)ex"/);
  const vAlignMatch = rawHtml.match(/vertical-align:\s*([-\d.]+)ex/);
  const innerMatch = rawHtml.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);

  const viewBoxParts = vbMatch
    ? vbMatch[1].trim().split(/\s+/).map(Number)
    : [0, -700, 1000, 900];

  const viewBox: [number, number, number, number] = [
    viewBoxParts[0] || 0,
    viewBoxParts[1] || -700,
    viewBoxParts[2] || 1000,
    viewBoxParts[3] || 900,
  ];

  const computedVAlign = Number((-(viewBox[1] + viewBox[3]) / 442).toFixed(3));

  return {
    viewBox,
    widthEx: widthMatch ? parseFloat(widthMatch[1]) : 2,
    heightEx: heightMatch ? parseFloat(heightMatch[1]) : 1.5,
    verticalAlignEx: vAlignMatch ? parseFloat(vAlignMatch[1]) : computedVAlign,
    innerSvg: innerMatch ? innerMatch[1] : '',
  };
}

function escapeRichHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineMarkdownSegment(text: string): string {
  const codeSpans: string[] = [];
  const withPlaceholders = text.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code class="ad-inline-code">${escapeRichHtml(code)}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  let escaped = escapeRichHtml(withPlaceholders);
  escaped = escaped.replace(/\*\*([^*\n][^*\n]*?)\*\*/g, '<strong>$1</strong>');
  escaped = escaped.replace(/(^|[\s(>])\*([^\s*\n][^*\n]*?[^\s*\n]|[^\s*\n])\*/g, '$1<em>$2</em>');
  escaped = escaped.replace(/\n/g, '<br />');

  return escaped.replace(/\u0000CODE(\d+)\u0000/g, (_m, i) => codeSpans[Number(i)] ?? '');
}

/**
 * Renders `.ad` prose strings (`h1`..`h4`, `p`, `note`, `caption`) into clean HTML
 * with pure-vector inline MathJax `<svg class="ad-inline-math">` formulas (`$...$` / `$$...$$`),
 * inline code `` `...` ``, and emphasis (`**bold**`, `*italic*`).
 */
export function renderInlineRichTextHtml(text: string): string {
  if (!text) return '';

  const ESCAPED_DOLLAR = '\u0001DOLLAR\u0001';
  const prepared = text.replace(/\\\$/g, ESCAPED_DOLLAR);
  if (!prepared.includes('$')) {
    return formatInlineMarkdownSegment(prepared.replace(new RegExp(ESCAPED_DOLLAR, 'g'), '$'));
  }

  const mathTokenRe = /\$\$([\s\S]+?)\$\$|\$(?!\s)((?:\\.|[^$\\])+?)(?<!\s)\$/g;
  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = mathTokenRe.exec(prepared)) !== null) {
    if (match.index > lastIndex) {
      const plain = prepared
        .slice(lastIndex, match.index)
        .replace(new RegExp(ESCAPED_DOLLAR, 'g'), '$');
      out += formatInlineMarkdownSegment(plain);
    }

    const isDisplay = match[1] !== undefined;
    const rawExpr = (match[1] ?? match[2] ?? '').replace(new RegExp(ESCAPED_DOLLAR, 'g'), '\\$').trim();
    if (rawExpr) {
      try {
        const payload = renderLatexToSvg(rawExpr, isDisplay);
        const vb = payload.viewBox.join(' ');
        const svgHtml = `<svg class="ad-inline-math${isDisplay ? ' is-display' : ''}" xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${payload.widthEx}ex" height="${payload.heightEx}ex" style="vertical-align:${payload.verticalAlignEx}ex;overflow:visible;" fill="currentColor" stroke="currentColor" role="img" aria-label="${escapeRichHtml(rawExpr)}" data-math-tex="${escapeRichHtml(rawExpr)}">${payload.innerSvg}</svg>`;
        out += isDisplay ? `<span class="ad-display-math">${svgHtml}</span>` : svgHtml;
      } catch {
        out += escapeRichHtml(match[0]);
      }
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < prepared.length) {
    const tail = prepared.slice(lastIndex).replace(new RegExp(ESCAPED_DOLLAR, 'g'), '$');
    out += formatInlineMarkdownSegment(tail);
  }

  return out;
}
