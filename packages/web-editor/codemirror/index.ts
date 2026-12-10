import { akshaCompletionSource } from './completion.js';
import { akshaStreamParser } from './language.js';
import { akshaHoverTooltipSource, akshaLinterSource } from './lint.js';

export {
  akshaCompletionSource,
  akshaHoverTooltipSource,
  akshaLinterSource,
  akshaStreamParser,
};

export interface CodeMirror6Modules {
  StreamLanguage: {
    define(parser: typeof akshaStreamParser): unknown;
  };
  autocompletion?: (config: { override: Array<typeof akshaCompletionSource> }) => unknown;
  linter?: (source: typeof akshaLinterSource, config?: { delay?: number }) => unknown;
  hoverTooltip?: (source: typeof akshaHoverTooltipSource) => unknown;
  bracketMatching?: () => unknown;
  closeBrackets?: () => unknown;
}

/**
 * Builds a complete CodeMirror 6 extension array using caller-provided CodeMirror 6 modules.
 */
export function akshaCodeMirrorExtension(cm: CodeMirror6Modules): unknown[] {
  const extensions: unknown[] = [cm.StreamLanguage.define(akshaStreamParser)];
  if (cm.bracketMatching) extensions.push(cm.bracketMatching());
  if (cm.closeBrackets) extensions.push(cm.closeBrackets());
  if (cm.autocompletion) {
    extensions.push(cm.autocompletion({ override: [akshaCompletionSource] }));
  }
  if (cm.linter) {
    extensions.push(cm.linter(akshaLinterSource, { delay: 200 }));
  }
  if (cm.hoverTooltip) {
    extensions.push(cm.hoverTooltip(akshaHoverTooltipSource));
  }
  return extensions;
}
