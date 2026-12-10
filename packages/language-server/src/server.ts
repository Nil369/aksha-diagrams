#!/usr/bin/env node
import { getLspCompletions, getLspSignatureHelp } from './completion.js';
import { getLspCodeActions, getLspDiagnostics } from './diagnostics.js';
import { getLspHover } from './hover.js';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: number | string | null;
  method: string;
  params?: Record<string, unknown>;
}

type NotifyFn = (method: string, params: unknown) => void;

export function createLspDispatcher(notify: NotifyFn) {
  const documents = new Map<string, string>();
  let shuttingDown = false;

  function publishDiagnostics(uri: string, text: string): void {
    notify('textDocument/publishDiagnostics', {
      uri,
      diagnostics: getLspDiagnostics(text),
    });
  }

  return {
    getDocument(uri: string): string | undefined {
      return documents.get(uri);
    },

    handleMessage(msg: JsonRpcRequest): { result?: unknown; error?: { code: number; message: string }; exit?: boolean } | null {
      const { id, method, params = {} } = msg;

      if (method === 'initialize') {
        return {
          result: {
            capabilities: {
              textDocumentSync: 1,
              completionProvider: {
                triggerCharacters: ['(', ',', '=', ' ', '"'],
                resolveProvider: false,
              },
              hoverProvider: true,
              signatureHelpProvider: {
                triggerCharacters: ['(', ','],
              },
              codeActionProvider: {
                codeActionKinds: ['quickfix'],
              },
            },
            serverInfo: {
              name: 'aksha-language-server',
              version: '1.0.4',
            },
          },
        };
      }

      if (method === 'initialized') {
        return null;
      }

      if (method === 'shutdown') {
        shuttingDown = true;
        return { result: null };
      }

      if (method === 'exit') {
        return { exit: true };
      }

      if (method === 'textDocument/didOpen') {
        const td = params.textDocument as { uri: string; text: string } | undefined;
        if (td) {
          documents.set(td.uri, td.text);
          publishDiagnostics(td.uri, td.text);
        }
        return null;
      }

      if (method === 'textDocument/didChange') {
        const td = params.textDocument as { uri: string } | undefined;
        const changes = params.contentChanges as Array<{ text: string }> | undefined;
        if (td && changes && changes.length > 0) {
          const text = changes[changes.length - 1].text;
          documents.set(td.uri, text);
          publishDiagnostics(td.uri, text);
        }
        return null;
      }

      if (method === 'textDocument/didClose') {
        const td = params.textDocument as { uri: string } | undefined;
        if (td) {
          documents.delete(td.uri);
          notify('textDocument/publishDiagnostics', { uri: td.uri, diagnostics: [] });
        }
        return null;
      }

      if (method === 'textDocument/completion') {
        const td = params.textDocument as { uri: string } | undefined;
        const pos = params.position as { line: number; character: number } | undefined;
        const text = td ? documents.get(td.uri) ?? '' : '';
        return {
          result: pos ? getLspCompletions(text, pos.line, pos.character) : [],
        };
      }

      if (method === 'textDocument/hover') {
        const td = params.textDocument as { uri: string } | undefined;
        const pos = params.position as { line: number; character: number } | undefined;
        const text = td ? documents.get(td.uri) ?? '' : '';
        return {
          result: pos ? getLspHover(text, pos.line, pos.character) : null,
        };
      }

      if (method === 'textDocument/signatureHelp') {
        const td = params.textDocument as { uri: string } | undefined;
        const pos = params.position as { line: number; character: number } | undefined;
        const text = td ? documents.get(td.uri) ?? '' : '';
        return {
          result: pos ? getLspSignatureHelp(text, pos.line, pos.character) : null,
        };
      }

      if (method === 'textDocument/codeAction') {
        const td = params.textDocument as { uri: string } | undefined;
        if (!td) return { result: [] };
        const text = documents.get(td.uri) ?? '';
        return {
          result: getLspCodeActions(td.uri, text),
        };
      }

      if (id !== undefined) {
        return {
          error: {
            code: shuttingDown ? -32600 : -32601,
            message: `Method not found: ${method}`,
          },
        };
      }

      return null;
    },
  };
}

export function startStdioServer(): void {
  function sendPacket(payload: unknown): void {
    const json = JSON.stringify(payload);
    const bytes = Buffer.byteLength(json, 'utf8');
    process.stdout.write(`Content-Length: ${bytes}\r\n\r\n${json}`);
  }

  const dispatcher = createLspDispatcher((method, params) => {
    sendPacket({ jsonrpc: '2.0', method, params });
  });

  let buffer = Buffer.alloc(0);

  process.stdin.on('data', (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk]);

    while (true) {
      const headerEnd = buffer.indexOf('\r\n\r\n');
      if (headerEnd === -1) break;

      const headerStr = buffer.subarray(0, headerEnd).toString('ascii');
      const lenMatch = headerStr.match(/Content-Length:\s*(\d+)/i);
      if (!lenMatch) {
        buffer = buffer.subarray(headerEnd + 4);
        continue;
      }

      const contentLength = Number(lenMatch[1]);
      const totalLen = headerEnd + 4 + contentLength;
      if (buffer.length < totalLen) break;

      const body = buffer.subarray(headerEnd + 4, totalLen).toString('utf8');
      buffer = buffer.subarray(totalLen);

      try {
        const req = JSON.parse(body) as JsonRpcRequest;
        const res = dispatcher.handleMessage(req);
        if (res?.exit) {
          process.exit(0);
        }
        if (req.id !== undefined && res) {
          sendPacket(
            res.error
              ? { jsonrpc: '2.0', id: req.id, error: res.error }
              : { jsonrpc: '2.0', id: req.id, result: res.result ?? null }
          );
        }
      } catch (err) {
        sendPacket({
          jsonrpc: '2.0',
          id: null,
          error: {
            code: -32700,
            message: err instanceof Error ? err.message : 'Parse error',
          },
        });
      }
    }
  });
}

// Start automatically when launched as CLI entrypoint
const entryUrl = typeof process !== 'undefined' && process.argv[1];
if (entryUrl && /server\.(?:js|cjs|mjs|ts)$/.test(entryUrl)) {
  startStdioServer();
}
