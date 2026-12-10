declare module 'svgdom' {
  export const config: {
    setFontDir(dir: string): unknown;
    setFontFamilyMappings(map: Record<string, string>): unknown;
    preloadFonts(): unknown;
  };
  export function createSVGWindow(): {
    document: {
      createElementNS(ns: string, tag: string): Element;
      createTextNode(data: string): Text;
    };
  };
}
