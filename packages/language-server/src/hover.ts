import { getHoverInfo } from 'aksha-diagrams/language';
import type { LspRange } from './diagnostics.js';

export interface LspHover {
  contents: { kind: 'markdown'; value: string };
  range?: LspRange;
}

export function getLspHover(
  source: string,
  line: number,
  character: number
): LspHover | null {
  const info = getHoverInfo(source, line, character);
  if (!info) return null;
  return {
    contents: { kind: 'markdown', value: info.contents },
    range: info.range
      ? {
          start: { line: info.range.line, character: info.range.startCol },
          end: { line: info.range.line, character: info.range.endCol },
        }
      : undefined,
  };
}
