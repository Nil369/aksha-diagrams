export {
  LANGUAGE_SPEC,
  PRIMITIVE_BY_NAME,
  DIRECTIVE_BY_NAME,
  DOMAIN_ALIAS_MAP,
  type DomainSpec,
  type DirectiveSpec,
  type ParamSpec,
  type PrimitiveSpec,
} from './spec.js';

export {
  parseDiagram,
  validateDiagram,
  renderDiagram,
  renderDiagramSync,
  getCompletions,
  getHoverInfo,
  getSignatureHelp,
  getCodeActions,
  type Diagnostic,
  type DiagnosticSeverity,
  type CompletionItem,
  type CompletionKind,
  type HoverInfo,
  type SignatureHelpInfo,
  type CodeActionItem,
} from './intelligence.js';
