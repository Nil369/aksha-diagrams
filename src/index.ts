export {
  AkshaDiagram,
  type BiologyNamespace,
  type ChemistryNamespace,
  type MathematicsNamespace,
  type PhysicsNamespace,
  type SemiconductorsNamespace,
} from './diagram.js';
export { renderAd, renderAdSync, renderAdDocument, renderAdDocumentSync, renderAdDocumentHtml, renderAdDocumentHtmlSync } from './core/renderer.js';
export { parseAdScript, parseAdDocument } from './core/parser.js';
export {
  parseDiagram,
  validateDiagram,
  renderDiagram,
  renderDiagramSync,
  type Diagnostic,
  type DiagnosticSeverity,
} from './language/intelligence.js';
export { parseFenceMeta, wrapFigure, escapeHtml } from './core/layout.js';
export { ensureSvgDocument, getSvgDocumentSync } from './core/dom.js';
export { fnv1aHash, createIdFactory } from './core/hash.js';
export { resolveTheme, THEMES } from './core/themes.js';
export { renderLatexToSvg, renderInlineRichTextHtml } from './core/mathjax.js';
export {
  drawCustomSvg,
  drawEmbedPath,
  drawSchematicFallback,
  type CustomCalloutLabel,
  type CustomSvgOptions,
  type EmbedPathLayer,
  type EmbedPathOptions,
  type SchematicFallbackEdge,
  type SchematicFallbackNode,
  type SchematicFallbackOptions,
} from './core/fallback.js';

export * from './domains/physics.js';
export * from './domains/math.js';
export * from './domains/chem.js';
export * from './domains/bio.js';
export * from './domains/arch.js';
export * from './domains/data.js';
export * from './domains/geo.js';

export type {
  AdDocumentItem,
  AdProseBlock,
  DiagramAlignment,
  DiagramDomain,
  DslCommand,
  DslValue,
  FenceMeta,
  ParsedAdScript,
  Point2D,
  PointInput,
  RenderDocumentItem,
  RenderOptions,
  RenderResult,
  ThemeName,
  ThemeTokens,
} from './types.js';
