import * as vscode from 'vscode';
import type { CompletionKind } from 'aksha-diagrams/language';
import { computeAkshaCompletions, computeAkshaSignatureHelp } from '../language/completion.js';

function mapKind(kind: CompletionKind): vscode.CompletionItemKind {
  switch (kind) {
    case 'keyword':
      return vscode.CompletionItemKind.Keyword;
    case 'function':
      return vscode.CompletionItemKind.Function;
    case 'property':
      return vscode.CompletionItemKind.Property;
    case 'enum':
      return vscode.CompletionItemKind.EnumMember;
    case 'value':
      return vscode.CompletionItemKind.Value;
    case 'snippet':
      return vscode.CompletionItemKind.Snippet;
    case 'type':
      return vscode.CompletionItemKind.TypeParameter;
    default:
      return vscode.CompletionItemKind.Text;
  }
}

export class AkshaCompletionProvider implements vscode.CompletionItemProvider {
  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.CompletionItem[] {
    const items = computeAkshaCompletions(
      document.getText(),
      position.line,
      position.character
    );

    return items.map((item) => {
      const ci = new vscode.CompletionItem(item.label, mapKind(item.kind));
      ci.detail = item.detail;
      if (item.documentation) {
        ci.documentation = new vscode.MarkdownString(item.documentation);
      }
      if (item.snippetText) {
        ci.insertText = new vscode.SnippetString(item.snippetText);
      } else if (item.insertText) {
        ci.insertText = item.insertText;
      }
      if (item.triggerSignatureHelp) {
        ci.command = {
          command: 'editor.action.triggerParameterHints',
          title: 'Trigger Parameter Hints',
        };
      }
      if (item.sortPriority) {
        ci.sortText = item.sortPriority;
      }
      return ci;
    });
  }
}

export class AkshaSignatureHelpProvider implements vscode.SignatureHelpProvider {
  provideSignatureHelp(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.SignatureHelp | undefined {
    const info = computeAkshaSignatureHelp(
      document.getText(),
      position.line,
      position.character
    );
    if (!info) return undefined;

    const sig = new vscode.SignatureInformation(
      info.label,
      info.documentation ? new vscode.MarkdownString(info.documentation) : undefined
    );
    sig.parameters = info.parameters.map(
      (p) =>
        new vscode.ParameterInformation(
          p.label,
          p.documentation ? new vscode.MarkdownString(p.documentation) : undefined
        )
    );

    const help = new vscode.SignatureHelp();
    help.signatures = [sig];
    help.activeSignature = 0;
    help.activeParameter = info.activeParameter;
    return help;
  }
}
