import * as vscode from 'vscode';
import { computeAkshaHover } from '../language/completion.js';

export class AkshaHoverProvider implements vscode.HoverProvider {
  provideHover(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.Hover | undefined {
    const info = computeAkshaHover(document.getText(), position.line, position.character);
    if (!info) return undefined;

    const md = new vscode.MarkdownString(info.contents);
    md.isTrusted = false;

    const range = info.range
      ? new vscode.Range(
          info.range.line,
          info.range.startCol,
          info.range.line,
          info.range.endCol
        )
      : undefined;

    return new vscode.Hover(md, range);
  }
}
