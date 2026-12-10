/**
 * Isomorphic SVG DOM provider.
 * Uses native browser `window.document` when `window` is defined,
 * and dynamically loads `svgdom` when running in Node.js so browser bundles remain lightweight.
 */

export const SVG_NS = 'http://www.w3.org/2000/svg';

interface SvgDomLike {
  createElementNS(ns: string, tag: string): Element;
  createTextNode(data: string): Text;
}

let cachedNodeDoc: SvgDomLike | null = null;
let nodeLoadPromise: Promise<SvgDomLike> | null = null;

function isBrowserDom(): boolean {
  return typeof window !== 'undefined' && typeof window.document !== 'undefined';
}

function getSvgdomSpecifier(): string {
  // Obfuscate specifier slightly so browser bundlers do not statically inline `svgdom`
  return ['svg', 'dom'].join('');
}

export async function ensureSvgDocument(): Promise<SvgDomLike> {
  if (isBrowserDom()) {
    return window.document;
  }
  const hostOverride = (globalThis as { __akshaSvgDocument?: SvgDomLike }).__akshaSvgDocument;
  if (hostOverride) {
    cachedNodeDoc = hostOverride;
    return hostOverride;
  }
  if (cachedNodeDoc) {
    return cachedNodeDoc;
  }
  if (!nodeLoadPromise) {
    nodeLoadPromise = (async () => {
      const mod = await import(/* @vite-ignore */ getSvgdomSpecifier());
      const createSVGWindow = mod.createSVGWindow ?? mod.default?.createSVGWindow;
      if (typeof createSVGWindow !== 'function') {
        throw new Error('aksha-diagrams: Failed to load svgdom.createSVGWindow in Node.js environment.');
      }
      const win = createSVGWindow();
      cachedNodeDoc = win.document as unknown as SvgDomLike;
      return cachedNodeDoc;
    })();
  }
  return nodeLoadPromise;
}

export function getSvgDocumentSync(): SvgDomLike {
  if (isBrowserDom()) {
    return window.document;
  }
  const hostOverride = (globalThis as { __akshaSvgDocument?: SvgDomLike }).__akshaSvgDocument;
  if (hostOverride) {
    cachedNodeDoc = hostOverride;
    return hostOverride;
  }
  if (cachedNodeDoc) {
    return cachedNodeDoc;
  }

  // Try synchronous dynamic load in Node.js (CJS require or Node >=20.16 process.getBuiltinModule)
  const proc = (globalThis as Record<string, unknown>).process as
    | { getBuiltinModule?: (id: string) => { createRequire?: (url: string) => (id: string) => unknown } }
    | undefined;

  let req: ((id: string) => unknown) | undefined;

  try {
    const fn = Function('return typeof require === "function" ? require : undefined') as () =>
      | ((id: string) => unknown)
      | undefined;
    req = fn();
  } catch {
    req = undefined;
  }

  if (!req && proc?.getBuiltinModule) {
    try {
      const modBuiltin = proc.getBuiltinModule('module');
      if (modBuiltin?.createRequire) {
        const baseUrl =
          typeof import.meta !== 'undefined' && import.meta.url
            ? import.meta.url
            : `file://${(globalThis as { process?: { cwd?: () => string } }).process?.cwd?.() ?? '.'}/index.js`;
        req = modBuiltin.createRequire(baseUrl);
      }
    } catch {
      req = undefined;
    }
  }

  if (req) {
    const mod = req(getSvgdomSpecifier()) as {
      createSVGWindow?: () => { document: SvgDomLike };
      default?: { createSVGWindow?: () => { document: SvgDomLike } };
    };
    const createSVGWindow = mod.createSVGWindow ?? mod.default?.createSVGWindow;
    if (typeof createSVGWindow === 'function') {
      const win = createSVGWindow();
      cachedNodeDoc = win.document;
      return cachedNodeDoc;
    }
  }

  throw new Error(
    'aksha-diagrams: Synchronous rendering in Node.js ESM requires Node >= 20.16 or calling await ensureSvgDocument() / renderDiagram() first.'
  );
}

export function createSvgElement(
  doc: SvgDomLike,
  tag: string,
  attrs: Record<string, string | number | undefined> = {},
  textContent?: string
): Element {
  const el = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      el.setAttribute(k, String(v));
    }
  }
  if (textContent !== undefined) {
    el.textContent = textContent;
  }
  return el;
}

export function serializeSvgElement(svgEl: Element): string {
  if (typeof XMLSerializer !== 'undefined' && isBrowserDom()) {
    return new XMLSerializer().serializeToString(svgEl);
  }
  // svgdom implements outerHTML cleanly on SVGSVGElement
  const outer = (svgEl as unknown as { outerHTML?: string }).outerHTML;
  if (typeof outer === 'string') {
    return outer;
  }
  throw new Error('aksha-diagrams: Unable to serialize SVG element.');
}
