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

  return {
    viewBox,
    widthEx: widthMatch ? parseFloat(widthMatch[1]) : 2,
    heightEx: heightMatch ? parseFloat(heightMatch[1]) : 1.5,
    innerSvg: innerMatch ? innerMatch[1] : '',
  };
}
