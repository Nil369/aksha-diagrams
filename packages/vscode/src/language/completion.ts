import {
  getCompletions,
  getHoverInfo,
  getSignatureHelp,
  type CompletionItem,
  type HoverInfo,
  type SignatureHelpInfo,
} from 'aksha-diagrams/language';

export function computeAkshaCompletions(
  source: string,
  line: number,
  character: number
): CompletionItem[] {
  return getCompletions(source, line, character);
}

export function computeAkshaHover(
  source: string,
  line: number,
  character: number
): HoverInfo | null {
  return getHoverInfo(source, line, character);
}

export function computeAkshaSignatureHelp(
  source: string,
  line: number,
  character: number
): SignatureHelpInfo | null {
  return getSignatureHelp(source, line, character);
}
