import { parseAdDocument, parseAdScript } from '../core/parser.js';
import { renderAd, renderAdSync } from '../core/renderer.js';
import type { DslCommand, DslValue, ParsedAdScript, RenderOptions, RenderResult } from '../types.js';
import {
  DIRECTIVE_BY_NAME,
  DOMAIN_ALIAS_MAP,
  LANGUAGE_SPEC,
  PRIMITIVE_BY_NAME,
  type ParamSpec,
  type PrimitiveSpec,
} from './spec.js';

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  line: number; // 1-based
  startCol: number; // 0-based
  endCol: number; // 0-based
  severity: DiagnosticSeverity;
  code: string;
  message: string;
  suggestions?: string[];
}

export type CompletionKind =
  | 'keyword'
  | 'function'
  | 'property'
  | 'enum'
  | 'value'
  | 'snippet'
  | 'type';

export interface CompletionItem {
  label: string;
  kind: CompletionKind;
  detail?: string;
  documentation?: string;
  insertText?: string;
  snippetText?: string;
  triggerSignatureHelp?: boolean;
  sortPriority?: string;
}

export interface HoverInfo {
  contents: string; // Markdown
  range?: {
    line: number;
    startCol: number;
    endCol: number;
  };
}

export interface SignatureHelpInfo {
  label: string;
  documentation?: string;
  activeParameter: number;
  parameters: Array<{
    label: string;
    documentation?: string;
  }>;
}

export interface CodeActionItem {
  title: string;
  diagnosticCode: string;
  line: number;
  startCol: number;
  endCol: number;
  replacement: string;
}

export function parseDiagram(source: string): ParsedAdScript {
  return parseAdScript(source);
}

export async function renderDiagram(
  source: string,
  options: RenderOptions = {},
  fenceMeta?: string
): Promise<RenderResult> {
  return renderAd(source, options, fenceMeta);
}

export function renderDiagramSync(
  source: string,
  options: RenderOptions = {},
  fenceMeta?: string
): RenderResult {
  return renderAdSync(source, options, fenceMeta);
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function closestMatches(input: string, candidates: string[], maxDist = 3, limit = 3): string[] {
  const lower = input.toLowerCase();
  return candidates
    .map((c) => ({ c, d: levenshtein(lower, c.toLowerCase()) }))
    .filter((item) => item.d <= maxDist)
    .sort((x, y) => x.d - y.d || x.c.localeCompare(y.c))
    .slice(0, limit)
    .map((item) => item.c);
}

function stripCommentPreservingLength(line: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote && line[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
    if (ch === '/' && line[i + 1] === '/' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function resolveParamSpec(
  prim: PrimitiveSpec,
  key: string
): { canonical: string; spec: ParamSpec } | null {
  if (prim.params[key]) {
    return { canonical: key, spec: prim.params[key] };
  }
  const lowerKey = key.toLowerCase();
  for (const [paramName, spec] of Object.entries(prim.params)) {
    if (paramName.toLowerCase() === lowerKey) {
      return { canonical: paramName, spec };
    }
    if (spec.aliases?.some((a) => a.toLowerCase() === lowerKey)) {
      return { canonical: paramName, spec };
    }
  }
  return null;
}

function isPointValue(val: DslValue): boolean {
  return (
    Array.isArray(val) &&
    val.length >= 2 &&
    typeof val[0] === 'number' &&
    Number.isFinite(val[0]) &&
    typeof val[1] === 'number' &&
    Number.isFinite(val[1])
  );
}

function checkValueType(
  val: DslValue,
  spec: ParamSpec
): { ok: boolean; expected?: string; suggestions?: string[] } {
  switch (spec.type) {
    case 'number':
      if (typeof val === 'number' && Number.isFinite(val)) return { ok: true };
      return { ok: false, expected: 'number (e.g. 10, 0.5)' };
    case 'boolean':
      if (typeof val === 'boolean') return { ok: true };
      return { ok: false, expected: 'boolean (true or false)', suggestions: ['true', 'false'] };
    case 'point':
      if (isPointValue(val)) return { ok: true };
      return { ok: false, expected: '2D point [x, y]' };
    case 'range':
      if (isPointValue(val)) return { ok: true };
      return { ok: false, expected: 'numeric range [min, max]' };
    case 'array':
      if (Array.isArray(val)) return { ok: true };
      return { ok: false, expected: 'array [...]' };
    case 'enum': {
      const enumVals = spec.enum ? LANGUAGE_SPEC.enums[spec.enum] : undefined;
      if (!enumVals) return { ok: true };
      const strVal = String(val);
      if (enumVals.includes(strVal)) return { ok: true };
      const ci = enumVals.find((v) => v.toLowerCase() === strVal.toLowerCase());
      if (ci) return { ok: true };
      return {
        ok: false,
        expected: `one of: ${enumVals.join(', ')}`,
        suggestions: closestMatches(strVal, enumVals, 4, 3),
      };
    }
    case 'color':
      if (typeof val === 'string' && val.trim().length > 0) return { ok: true };
      return { ok: false, expected: 'non-empty color string' };
    default:
      return { ok: true };
  }
}

function findTokenColumn(line: string, token: string, fromIdx = 0): { start: number; end: number } {
  const idx = line.indexOf(token, fromIdx);
  if (idx >= 0) return { start: idx, end: idx + token.length };
  const trimmedStart = line.search(/\S/);
  const start = trimmedStart >= 0 ? trimmedStart : 0;
  return { start, end: Math.max(start + 1, line.length) };
}

function findTokenInRange(
  lines: string[],
  startLine: number,
  endLine: number,
  token: string
): { line: number; start: number; end: number; lineText: string } {
  const lo = Math.max(1, startLine);
  const hi = Math.min(lines.length, Math.max(lo, endLine));
  for (let ln = lo; ln <= hi; ln++) {
    const raw = lines[ln - 1] ?? '';
    const code = stripCommentPreservingLength(raw);
    const idx = code.indexOf(token);
    if (idx >= 0) {
      return { line: ln, start: idx, end: idx + token.length, lineText: raw };
    }
  }
  const fallbackRaw = lines[lo - 1] ?? '';
  const span = findTokenColumn(fallbackRaw, token);
  return { line: lo, start: span.start, end: span.end, lineText: fallbackRaw };
}

function findEnclosingCall(
  lines: string[],
  line: number,
  character: number
): { cmdName: string; argsText: string } | null {
  // Build text from document start up to cursor `(line, character)`
  const prefixLines = lines.slice(0, line);
  prefixLines.push((lines[line] ?? '').slice(0, character));
  const prefix = prefixLines.join('\n');

  // Scan backwards for the nearest unclosed '(' outside strings
  let parenBalance = 0;
  let openParenIdx = -1;

  for (let i = prefix.length - 1; i >= 0; i--) {
    const ch = prefix[i];
    if (ch === '"' || ch === "'") {
      const q = ch;
      i--;
      while (i >= 0) {
        if (prefix[i] === q && prefix[i - 1] !== '\\') break;
        i--;
      }
      continue;
    }
    if (ch === ')') {
      parenBalance++;
    } else if (ch === '(') {
      if (parenBalance === 0) {
        openParenIdx = i;
        break;
      }
      parenBalance--;
    }
  }

  if (openParenIdx < 0) return null;

  const beforeParen = prefix.slice(0, openParenIdx);
  const cmdMatch = beforeParen.match(/(?:^|\n)\s*([a-zA-Z_][\w-]*)\s*$/);
  if (!cmdMatch) return null;

  return {
    cmdName: cmdMatch[1],
    argsText: prefix.slice(openParenIdx + 1),
  };
}

function flattenCommands(commands: DslCommand[]): DslCommand[] {
  const flat: DslCommand[] = [];
  for (const c of commands) {
    flat.push(c);
    if (c.children) {
      flat.push(...flattenCommands(c.children));
    }
  }
  return flat;
}

/**
 * Validates an `.ad` script using the existing `parseAdScript` parser plus lexical and schema checks.
 */
export function validateDiagram(source: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const openBlocks: Array<{ line: number; startCol: number; endCol: number }> = [];
  const parenStack: Array<{ line: number; col: number }> = [];
  const bracketStack: Array<{ line: number; col: number }> = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const rawLine = lines[i];
    const codePart = stripCommentPreservingLength(rawLine);
    const trimmed = codePart.trim();
    if (!trimmed) continue;

    const wasInsideCallOrArray = parenStack.length > 0 || bracketStack.length > 0;

    // 1. Lexical checks: quotes (single-line) and brackets/parens (multiline-aware)
    let quote: '"' | "'" | null = null;
    let quoteStart = -1;

    for (let c = 0; c < codePart.length; c++) {
      const ch = codePart[c];
      if (quote) {
        if (ch === quote && codePart[c - 1] !== '\\') {
          quote = null;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        quoteStart = c;
        continue;
      }
      if (ch === '[') {
        bracketStack.push({ line: lineNo, col: c });
      } else if (ch === ']') {
        if (bracketStack.length === 0) {
          diagnostics.push({
            line: lineNo,
            startCol: c,
            endCol: c + 1,
            severity: 'error',
            code: 'UNBALANCED_BRACKETS',
            message: 'Unexpected closing bracket `]`.',
          });
        } else {
          bracketStack.pop();
        }
      } else if (ch === '(') {
        parenStack.push({ line: lineNo, col: c });
      } else if (ch === ')') {
        if (parenStack.length === 0) {
          diagnostics.push({
            line: lineNo,
            startCol: c,
            endCol: c + 1,
            severity: 'error',
            code: 'UNBALANCED_PARENS',
            message: 'Unexpected closing parenthesis `)`.',
          });
        } else {
          parenStack.pop();
        }
      }
    }

    if (quote) {
      diagnostics.push({
        line: lineNo,
        startCol: quoteStart,
        endCol: codePart.length,
        severity: 'error',
        code: 'UNCLOSED_STRING',
        message: `Unclosed string literal (${quote}).`,
      });
    }

    // Track group / brace blocks
    if (trimmed === '}' || trimmed.toLowerCase() === 'end') {
      if (openBlocks.length === 0) {
        const span = findTokenColumn(rawLine, trimmed);
        diagnostics.push({
          line: lineNo,
          startCol: span.start,
          endCol: span.end,
          severity: 'error',
          code: 'UNEXPECTED_BLOCK_END',
          message: `Unexpected \`${trimmed}\` without an open \`group\` block.`,
        });
      } else {
        openBlocks.pop();
      }
      continue;
    }

    const opensGroup = trimmed.endsWith('{') || /^group(?:\s|\(|$)/i.test(trimmed);
    if (opensGroup) {
      const span = findTokenColumn(rawLine, 'group');
      openBlocks.push({ line: lineNo, startCol: span.start, endCol: span.end });
    }

    // Validate malformed arrays with trailing/empty comma like `[1, , 2]`
    if (/\[[^\]]*,\s*,[^\]]*\]|\[\s*,|,\s*\]/.test(trimmed)) {
      const idx = trimmed.indexOf('[');
      const col = rawLine.indexOf('[', idx >= 0 ? 0 : 0);
      diagnostics.push({
        line: lineNo,
        startCol: Math.max(0, col),
        endCol: Math.max(1, rawLine.indexOf(']', Math.max(0, col)) + 1),
        severity: 'error',
        code: 'MALFORMED_ARRAY',
        message: 'Malformed array literal with empty element.',
      });
    }

    // Top-level directive validation when outside blocks and outside multiline calls/arrays
    if (!wasInsideCallOrArray && (openBlocks.length === 0 || (opensGroup && !/^group/i.test(trimmed)))) {
      if (/^(-{3,}|={3,})$/.test(trimmed)) {
        continue;
      }
      const match = trimmed.match(/^([a-zA-Z_][\w-]*)(?:\s*=\s*|\s+|\s*\()([\s\S]*)$/);
      if (match) {
        const dirName = match[1].toLowerCase();
        const rest = match[2].replace(/\)$/, '').trim();
        if (dirName === 'domain') {
          const val = rest.replace(/^domain\s*=\s*/i, '').replace(/^["']|["']$/g, '').trim();
          if (!val || !DOMAIN_ALIAS_MAP.has(val.toLowerCase())) {
            const candidates = LANGUAGE_SPEC.domains.flatMap((d) => [d.id, ...d.aliases]);
            const sugg = val ? closestMatches(val, candidates, 4, 3) : ['physics', 'math', 'chem'];
            const span = findTokenColumn(rawLine, val || match[1]);
            diagnostics.push({
              line: lineNo,
              startCol: span.start,
              endCol: span.end,
              severity: 'error',
              code: 'INVALID_DOMAIN',
              message: val
                ? `Unknown domain \`${val}\`. Valid domains: ${LANGUAGE_SPEC.domains.map((d) => d.id).join(', ')}.`
                : 'Missing domain name after `domain`.',
              suggestions: sugg,
            });
          }
        } else if (dirName === 'theme') {
          const val = rest.replace(/^theme\s*=\s*/i, '').replace(/^["']|["']$/g, '').trim();
          const validThemes = LANGUAGE_SPEC.literals.themes;
          if (!val) {
            const span = findTokenColumn(rawLine, match[1]);
            diagnostics.push({
              line: lineNo,
              startCol: span.start,
              endCol: span.end,
              severity: 'error',
              code: 'INVALID_THEME',
              message: 'Missing theme name after `theme`.',
              suggestions: validThemes,
            });
          } else if (!validThemes.includes(val.toLowerCase())) {
            const span = findTokenColumn(rawLine, val);
            diagnostics.push({
              line: lineNo,
              startCol: span.start,
              endCol: span.end,
              severity: 'warning',
              code: 'UNKNOWN_THEME',
              message: `Unknown built-in theme \`${val}\`. Built-in themes: ${validThemes.join(', ')}.`,
              suggestions: closestMatches(val, validThemes, 4, 3),
            });
          }
        } else if (dirName === 'direction') {
          const val = rest.replace(/^direction\s*=\s*/i, '').replace(/^["']|["']$/g, '').trim();
          const dirs = LANGUAGE_SPEC.literals.directions;
          if (!dirs.includes(val.toUpperCase())) {
            const span = findTokenColumn(rawLine, val || match[1]);
            diagnostics.push({
              line: lineNo,
              startCol: span.start,
              endCol: span.end,
              severity: 'error',
              code: 'INVALID_DIRECTION',
              message: `Invalid direction \`${val}\`. Expected one of: ${dirs.join(', ')}.`,
              suggestions: dirs,
            });
          }
        } else if (dirName === 'padding') {
          const val = rest.replace(/^padding\s*=\s*/i, '').trim();
          const n = Number(val);
          if (!val || !Number.isFinite(n) || n < 0) {
            const span = findTokenColumn(rawLine, val || match[1]);
            diagnostics.push({
              line: lineNo,
              startCol: span.start,
              endCol: span.end,
              severity: 'error',
              code: 'INVALID_PADDING',
              message: 'Padding must be a non-negative number.',
            });
          }
        } else if (dirName === 'size' || dirName === 'canvas') {
          const nums = rest
            .replace(/width\s*=|w\s*=|height\s*=|h\s*=/gi, '')
            .split(/[\s,]+/)
            .filter(Boolean)
            .map(Number);
          if (nums.length < 2 || !Number.isFinite(nums[0]) || !Number.isFinite(nums[1]) || nums[0] <= 0 || nums[1] <= 0) {
            const span = findTokenColumn(rawLine, match[1]);
            diagnostics.push({
              line: lineNo,
              startCol: span.start,
              endCol: rawLine.trimEnd().length,
              severity: 'error',
              code: 'INVALID_SIZE',
              message: '`size` requires two positive numbers: `size <width> <height>`.',
            });
          }
        } else if (dirName === 'align') {
          const val = rest.replace(/^align\s*=\s*/i, '').replace(/^["']|["']$/g, '').trim().toLowerCase();
          if (val && !['left', 'right', 'center'].includes(val)) {
            const span = findTokenColumn(rawLine, val);
            diagnostics.push({
              line: lineNo,
              startCol: span.start,
              endCol: span.end,
              severity: 'warning',
              code: 'INVALID_VALUE_TYPE',
              message: `Unknown alignment \`${val}\`. Expected \`left\`, \`right\`, or \`center\`.`,
              suggestions: ['center', 'left', 'right'],
            });
          }
        } else if (
          dirName === 'caption' ||
          dirName === 'width' ||
          dirName === 'h1' ||
          dirName === 'h2' ||
          dirName === 'h3' ||
          dirName === 'h4' ||
          dirName === 'p' ||
          dirName === 'divider' ||
          dirName === 'hr' ||
          dirName === 'section' ||
          dirName === 'heading' ||
          dirName === 'note' ||
          dirName === 'prose'
        ) {
          // Document-level metadata & prose directives are handled by parseAdDocument
        } else if (dirName === 'viewbox') {
          const nums = rest.split(/[\s,]+/).filter(Boolean).map(Number);
          if (nums.length < 2 || nums.some((n) => !Number.isFinite(n))) {
            const span = findTokenColumn(rawLine, match[1]);
            diagnostics.push({
              line: lineNo,
              startCol: span.start,
              endCol: rawLine.trimEnd().length,
              severity: 'error',
              code: 'INVALID_VIEWBOX',
              message: '`viewBox` requires numeric bounds (e.g. `viewBox 0 0 640 360`).',
            });
          }
        }
      }
    }
  }

  for (const unclosed of bracketStack) {
    const rawLine = lines[unclosed.line - 1] ?? '';
    diagnostics.push({
      line: unclosed.line,
      startCol: unclosed.col,
      endCol: Math.max(unclosed.col + 1, rawLine.trimEnd().length),
      severity: 'error',
      code: 'UNBALANCED_BRACKETS',
      message: 'Unclosed array/point bracket `[`.',
    });
  }

  for (const unclosed of parenStack) {
    const rawLine = lines[unclosed.line - 1] ?? '';
    diagnostics.push({
      line: unclosed.line,
      startCol: unclosed.col,
      endCol: Math.max(unclosed.col + 1, rawLine.trimEnd().length),
      severity: 'error',
      code: 'UNCLOSED_CALL',
      message: 'Unclosed parenthesis `(`.',
    });
  }

  for (const unclosed of openBlocks) {
    diagnostics.push({
      line: unclosed.line,
      startCol: unclosed.startCol,
      endCol: unclosed.endCol,
      severity: 'error',
      code: 'UNCLOSED_BLOCK',
      message: 'Unclosed `group` block: missing closing `}` or `end`.',
    });
  }

  // 2. Semantic validation using parseAdDocument (supports multi-diagram .ad documents)
  const docItems = parseAdDocument(source);
  const knownNames = LANGUAGE_SPEC.primitives.flatMap((p) => [p.name, ...(p.aliases ?? [])]);

  for (const item of docItems) {
    if (item.kind !== 'diagram') continue;
    const allCommands = flattenCommands(item.parsed.commands);
    const fullCanvasCommands: DslCommand[] = [];

    for (let cmdIdx = 0; cmdIdx < allCommands.length; cmdIdx++) {
      const cmd = allCommands[cmdIdx];
      const nextCmdLine =
        cmdIdx + 1 < allCommands.length ? allCommands[cmdIdx + 1].line - 1 : item.endLine;
      const rawLine = lines[cmd.line - 1] ?? '';
      const prim = PRIMITIVE_BY_NAME.get(cmd.name.toLowerCase());

      if (!prim) {
        const span = findTokenColumn(rawLine, cmd.name);
        const suggestions = closestMatches(cmd.name, knownNames, 3, 3);
        diagnostics.push({
          line: cmd.line,
          startCol: span.start,
          endCol: span.end,
          severity: 'warning',
          code: 'UNKNOWN_COMMAND',
          message: `Unknown Aksha command \`${cmd.name}\`.${suggestions.length ? ` Did you mean ${suggestions.map((s) => `\`${s}\``).join(', ')}?` : ''}`,
          suggestions,
        });
        continue;
      }

      if (prim.isFullCanvas) {
        fullCanvasCommands.push(cmd);
      }

      // Validate kwargs names and value types
      const allParamKeys = Object.entries(prim.params).flatMap(([k, v]) => [k, ...(v.aliases ?? [])]);
      const providedCanonical = new Set<string>();

      for (let idx = 0; idx < cmd.args.length && idx < prim.args.length; idx++) {
        const argName = prim.args[idx];
        providedCanonical.add(argName);
        const spec = prim.params[argName];
        if (spec) {
          const res = checkValueType(cmd.args[idx], spec);
          if (!res.ok) {
            const span = findTokenColumn(rawLine, cmd.name);
            diagnostics.push({
              line: cmd.line,
              startCol: span.start,
              endCol: rawLine.trimEnd().length,
              severity: 'error',
              code: res.suggestions ? 'INVALID_ENUM_VALUE' : 'INVALID_VALUE_TYPE',
              message: `Invalid value for positional argument \`${argName}\` in \`${prim.name}\`: expected ${res.expected}.`,
              suggestions: res.suggestions,
            });
          }
        }
      }

      for (const [kwKey, kwVal] of Object.entries(cmd.kwargs)) {
        const resolved = resolveParamSpec(prim, kwKey);
        if (!resolved) {
          const loc = findTokenInRange(lines, cmd.line, nextCmdLine, kwKey);
          const sugg = closestMatches(kwKey, allParamKeys, 3, 3);
          diagnostics.push({
            line: loc.line,
            startCol: loc.start,
            endCol: loc.end,
            severity: 'warning',
            code: 'UNKNOWN_PARAMETER',
            message: `Unknown parameter \`${kwKey}\` for \`${prim.name}\`.${sugg.length ? ` Did you mean ${sugg.map((s) => `\`${s}\``).join(', ')}?` : ''}`,
            suggestions: sugg,
          });
          continue;
        }

        providedCanonical.add(resolved.canonical);
        const res = checkValueType(kwVal, resolved.spec);
        if (!res.ok) {
          const loc = findTokenInRange(lines, cmd.line, nextCmdLine, kwKey);
          diagnostics.push({
            line: loc.line,
            startCol: loc.start,
            endCol: loc.lineText.trimEnd().length,
            severity: 'error',
            code: res.suggestions ? 'INVALID_ENUM_VALUE' : 'INVALID_VALUE_TYPE',
            message: `Invalid value for parameter \`${kwKey}\` in \`${prim.name}\`: expected ${res.expected}.`,
            suggestions: res.suggestions,
          });
        }
      }

      // Check required params
      for (const [paramName, spec] of Object.entries(prim.params)) {
        if (spec.required && !providedCanonical.has(paramName)) {
          const span = findTokenColumn(rawLine, cmd.name);
          diagnostics.push({
            line: cmd.line,
            startCol: span.start,
            endCol: span.end,
            severity: 'warning',
            code: 'MISSING_REQUIRED_PARAM',
            message: `Command \`${prim.name}\` expects parameter \`${paramName}\`.`,
          });
        }
      }
    }

    if (fullCanvasCommands.length > 1) {
      for (let idx = 1; idx < fullCanvasCommands.length; idx++) {
        const cmd = fullCanvasCommands[idx];
        const rawLine = lines[cmd.line - 1] ?? '';
        const span = findTokenColumn(rawLine, cmd.name);
        diagnostics.push({
          line: cmd.line,
          startCol: span.start,
          endCol: span.end,
          severity: 'info',
          code: 'MULTIPLE_FULL_CANVAS',
          message: `\`${cmd.name}\` renders a full-canvas figure; separate diagrams with \`---\` or a new \`domain\` directive.`,
        });
      }
    }
  }

  return diagnostics;
}

/**
 * Provides context-aware autocomplete suggestions at `(line, character)` (0-based).
 */
export function getCompletions(
  source: string,
  line: number,
  character: number
): CompletionItem[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const currentLine = lines[line] ?? '';
  const beforeCursor = currentLine.slice(0, character);
  const oneBased = line + 1;
  const activeBlock = parseAdDocument(source).find(
    (item) => item.kind === 'diagram' && oneBased >= item.startLine && oneBased <= item.endLine
  );
  const parsed = activeBlock && activeBlock.kind === 'diagram' ? activeBlock.parsed : parseAdScript(source);
  const activeDomain = parsed.domain;

  // 1. After `domain ` or `domain=`
  if (/^\s*domain(?:\s+|\s*=\s*["']?)[a-zA-Z_-]*$/i.test(beforeCursor)) {
    return LANGUAGE_SPEC.domains.map((d) => ({
      label: d.id,
      kind: 'enum',
      detail: d.name,
      documentation: d.description,
      insertText: d.id,
    }));
  }

  // 2. After `theme ` or `theme=`
  if (/^\s*theme(?:\s+|\s*=\s*["']?)[a-zA-Z_-]*$/i.test(beforeCursor)) {
    return LANGUAGE_SPEC.literals.themes.map((t) => ({
      label: t,
      kind: 'enum',
      detail: 'Aksha built-in theme',
      insertText: t,
    }));
  }

  // 3. After `direction ` or `direction=`
  if (/^\s*direction(?:\s+|\s*=\s*["']?)[a-zA-Z_-]*$/i.test(beforeCursor)) {
    return LANGUAGE_SPEC.literals.directions.map((dir) => ({
      label: dir,
      kind: 'enum',
      detail: 'ELK layout direction',
      insertText: dir,
    }));
  }

  // 4. Inside a primitive call: `cmd(...` (single-line or multiline) or `cmd ...`
  const singleLineMatch = beforeCursor.match(/^\s*([a-zA-Z_][\w-]*)\s*(?:\(|(?:\s+))([\s\S]*)$/);
  const enclosingCall = !singleLineMatch ? findEnclosingCall(lines, line, character) : null;
  const activeCall = singleLineMatch
    ? { cmdName: singleLineMatch[1], argsText: singleLineMatch[2] }
    : enclosingCall;

  if (activeCall) {
    const cmdName = activeCall.cmdName;
    const argsText = activeCall.argsText;
    const prim = PRIMITIVE_BY_NAME.get(cmdName.toLowerCase());

    if (prim) {
      // 4a. Value suggestion after `param=`
      const paramAssignMatch = argsText.match(/([a-zA-Z_][\w-]*)\s*=\s*([^,\s()[\]]*)$/);
      if (paramAssignMatch) {
        const paramKey = paramAssignMatch[1];
        const resolved = resolveParamSpec(prim, paramKey);
        if (resolved) {
          const { spec } = resolved;
          if (spec.type === 'enum' && spec.enum && LANGUAGE_SPEC.enums[spec.enum]) {
            return LANGUAGE_SPEC.enums[spec.enum].map((val) => ({
              label: `"${val}"`,
              kind: 'enum',
              detail: `${prim.name}.${resolved.canonical}`,
              insertText: `"${val}"`,
            }));
          }
          if (spec.type === 'boolean') {
            return ['true', 'false'].map((b) => ({
              label: b,
              kind: 'value',
              detail: `${prim.name}.${resolved.canonical}`,
              insertText: b,
            }));
          }
          if (spec.type === 'point') {
            return [
              {
                label: '[x, y]',
                kind: 'value',
                detail: '2D coordinate point',
                insertText: '[100, 100]',
              },
            ];
          }
          if (spec.type === 'range') {
            return [
              {
                label: '[min, max]',
                kind: 'value',
                detail: 'Numeric range',
                insertText: '[-5, 5]',
              },
            ];
          }
          if (spec.type === 'color') {
            return ['#2563eb', '#ef4444', '#059669', '#7c3aed', '#0f172a'].map((c) => ({
              label: `"${c}"`,
              kind: 'value',
              detail: 'Color hex',
              insertText: `"${c}"`,
            }));
          }
        }
      }

      // 4b. Suggest parameters of this primitive
      const items: CompletionItem[] = [];
      for (const [paramName, spec] of Object.entries(prim.params)) {
        const defaultSuffix =
          spec.default !== undefined ? ` (default: ${JSON.stringify(spec.default)})` : '';
        const enumHint =
          spec.enum && LANGUAGE_SPEC.enums[spec.enum]
            ? ` [${LANGUAGE_SPEC.enums[spec.enum].join(' | ')}]`
            : '';
        let insertVal = `${paramName}=`;
        let snippetVal = `${paramName}=\${1}`;
        if (spec.type === 'point') {
          insertVal = `${paramName}=[0, 0]`;
          snippetVal = `${paramName}=[\${1:0}, \${2:0}]`;
        } else if (spec.type === 'range') {
          insertVal = `${paramName}=[-5, 5]`;
          snippetVal = `${paramName}=[\${1:-5}, \${2:5}]`;
        } else if (spec.type === 'boolean') {
          insertVal = `${paramName}=true`;
          snippetVal = `${paramName}=\${1|true,false|}`;
        } else if (spec.type === 'enum' && spec.enum && LANGUAGE_SPEC.enums[spec.enum]) {
          const choices = LANGUAGE_SPEC.enums[spec.enum].slice(0, 12).join(',');
          insertVal = `${paramName}=""`;
          snippetVal = `${paramName}="\${1|${choices}|}"`;
        } else if (spec.type === 'array') {
          insertVal = `${paramName}=[]`;
          snippetVal = `${paramName}=[\${1}]`;
        } else if (spec.type === 'number') {
          const defVal = spec.default !== undefined ? String(spec.default) : '0';
          insertVal = `${paramName}=${defVal}`;
          snippetVal = `${paramName}=\${1:${defVal}}`;
        } else if (spec.type === 'color') {
          insertVal = `${paramName}=""`;
          snippetVal = `${paramName}="\${1:#2563eb}"`;
        } else if (spec.type === 'string' || spec.type === 'latex' || spec.type === 'mathExpr' || spec.type === 'smiles') {
          const defStr = typeof spec.default === 'string' ? spec.default : '';
          insertVal = `${paramName}=""`;
          snippetVal = `${paramName}="\${1:${defStr}}"`;
        }

        items.push({
          label: paramName,
          kind: 'property',
          detail: `${spec.type}${enumHint}${defaultSuffix}`,
          documentation: spec.description,
          insertText: insertVal,
          snippetText: snippetVal,
        });
      }
      return items;
    }
  }

  // 5. Top-level / statement-start completions: directives + primitives
  const items: CompletionItem[] = [];

  for (const dir of LANGUAGE_SPEC.directives) {
    let dirSnippet = `${dir.name} \${1}`;
    const lowerDir = dir.name.toLowerCase();
    if (lowerDir === 'domain') dirSnippet = `domain \${1|${LANGUAGE_SPEC.domains.map((d) => d.id).join(',')}|}`;
    else if (lowerDir === 'theme') dirSnippet = `theme \${1|${LANGUAGE_SPEC.literals.themes.join(',')}|}`;
    else if (lowerDir === 'direction') dirSnippet = `direction \${1|${LANGUAGE_SPEC.literals.directions.join(',')}|}`;
    else if (lowerDir === 'size') dirSnippet = 'size ${1:800} ${2:520}';
    else if (lowerDir === 'padding') dirSnippet = 'padding ${1:24}';
    else if (lowerDir === 'viewbox') dirSnippet = 'viewBox ${1:0} ${2:0} ${3:800} ${4:520}';
    else if (lowerDir === 'align') dirSnippet = 'align ${1|center,left,right|}';
    else if (lowerDir === 'width') dirSnippet = 'width "${1:80%}"';
    else if (lowerDir === 'h1' || lowerDir === 'h2' || lowerDir === 'h3' || lowerDir === 'h4') {
      dirSnippet = `${dir.name}("\${1:Heading}")`;
    } else if (lowerDir === 'p') {
      dirSnippet = 'p("${1:Paragraph text.}")';
    } else if (lowerDir === 'divider' || lowerDir === 'hr') {
      dirSnippet = 'divider()';
    } else if (lowerDir === 'title' || lowerDir === 'caption' || lowerDir === 'section' || lowerDir === 'note') {
      dirSnippet = `${dir.name} "\${1:${dir.name}}"`;
    }

    items.push({
      label: dir.name,
      kind: 'keyword',
      detail: `Directive (${dir.syntax})`,
      documentation: `${dir.description}\n\nExamples: ${dir.examples.join(', ')}`,
      insertText: `${dir.name} `,
      snippetText: dirSnippet,
      sortPriority: `0_${dir.name}`,
    });
  }

  for (const blk of LANGUAGE_SPEC.blockKeywords) {
    items.push({
      label: blk.name,
      kind: 'keyword',
      detail: 'Block keyword',
      documentation: blk.description,
      insertText: blk.name === 'group' ? 'group(x=0, y=0) {\n  \n}' : blk.name,
      snippetText: blk.name === 'group' ? 'group(x=${1:0}, y=${2:0}) {\n\t$0\n}' : blk.name,
      sortPriority: `0_${blk.name}`,
    });
  }

  for (const prim of LANGUAGE_SPEC.primitives) {
    const isActiveDomain = activeDomain && prim.domain === activeDomain;
    const priorityPrefix = isActiveDomain ? '1_' : '2_';
    let primSnippet: string;
    if (prim.isBlock) {
      primSnippet = `${prim.name}(x=\${1:0}, y=\${2:0}) {\n\t$0\n}`;
    } else if (prim.args.length > 0) {
      let tabIdx = 1;
      const snippetArgs = prim.args.slice(0, 4).map((argName) => {
        const p = prim.params[argName];
        const idx = tabIdx++;
        if (!p) return `\${${idx}:${argName}}`;
        if (p.type === 'point') return `[$\{${idx}:100}, $\{${tabIdx++}:100}]`;
        if (p.type === 'range') return `[$\{${idx}:-5}, $\{${tabIdx++}:5}]`;
        if (p.type === 'boolean') return `\${${idx}|true,false|}`;
        if (p.type === 'enum' && p.enum && LANGUAGE_SPEC.enums[p.enum]) {
          return `"\${${idx}|${LANGUAGE_SPEC.enums[p.enum].slice(0, 8).join(',')}|}"`;
        }
        if (p.type === 'number') return `\${${idx}:${p.default ?? 0}}`;
        if (p.type === 'array') return `[$\{${idx}}]`;
        return `"\${${idx}:${typeof p.default === 'string' ? p.default : argName}}"`;
      });
      primSnippet = `${prim.name}(${snippetArgs.join(', ')})\$0`;
    } else {
      const topParamEntries = Object.entries(prim.params).slice(0, 2);
      if (topParamEntries.length > 0) {
        let tabIdx = 1;
        const kwSnippets = topParamEntries.map(([k, p]) => {
          const idx = tabIdx++;
          if (p.type === 'enum' && p.enum && LANGUAGE_SPEC.enums[p.enum]) {
            return `${k}="\${${idx}|${LANGUAGE_SPEC.enums[p.enum].slice(0, 6).join(',')}|}"`;
          }
          if (p.type === 'boolean') return `${k}=\${${idx}|true,false|}`;
          if (p.type === 'array') return `${k}=[$\{${idx}}]`;
          return `${k}=\${${idx}:${JSON.stringify(p.default ?? '')}}`;
        });
        primSnippet = `${prim.name}(${kwSnippets.join(', ')})\$0`;
      } else {
        primSnippet = `${prim.name}(\$0)`;
      }
    }

    items.push({
      label: prim.name,
      kind: 'function',
      detail: `[${prim.domain}] (${prim.args.join(', ')})`,
      documentation: `${prim.description}\n\nExample:\n\`\`\`ad\n${prim.example}\n\`\`\``,
      insertText: prim.isBlock ? `${prim.name}(x=0, y=0) {\n  \n}` : `${prim.name}()`,
      snippetText: primSnippet,
      triggerSignatureHelp: true,
      sortPriority: `${priorityPrefix}${prim.name}`,
    });
  }

  return items;
}

function getWordRangeAt(line: string, character: number): { word: string; startCol: number; endCol: number } | null {
  if (!line) return null;
  let start = character;
  let end = character;
  const isIdent = (ch: string) => /[a-zA-Z0-9_-]/.test(ch);
  while (start > 0 && isIdent(line[start - 1])) start--;
  while (end < line.length && isIdent(line[end])) end++;
  const word = line.slice(start, end);
  if (!word) return null;
  return { word, startCol: start, endCol: end };
}

/**
 * Provides Markdown hover documentation for directives, domains, primitives, and parameters.
 */
export function getHoverInfo(
  source: string,
  line: number,
  character: number
): HoverInfo | null {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const currentLine = lines[line] ?? '';
  const token = getWordRangeAt(currentLine, character);
  if (!token) return null;

  const { word, startCol, endCol } = token;
  const lower = word.toLowerCase();

  // Check if hovering a parameter name followed by `=` (single-line or multiline call)
  const afterToken = currentLine.slice(endCol);
  if (/^\s*=/.test(afterToken)) {
    const lineCmdMatch = currentLine.match(/^\s*([a-zA-Z_][\w-]*)\s*(?:\(|\s)/);
    const enclosing = !lineCmdMatch ? findEnclosingCall(lines, line, startCol) : null;
    const targetCmdName = lineCmdMatch?.[1] ?? enclosing?.cmdName;
    if (targetCmdName) {
      const prim = PRIMITIVE_BY_NAME.get(targetCmdName.toLowerCase());
      if (prim) {
        const resolved = resolveParamSpec(prim, word);
        if (resolved) {
          const { canonical, spec } = resolved;
          const enumVals = spec.enum ? LANGUAGE_SPEC.enums[spec.enum] : undefined;
          const linesOut = [
            `**\`${prim.name}.${canonical}\`** — \`${spec.type}\``,
            spec.description ?? '',
            enumVals ? `Allowed values: ${enumVals.map((v) => `\`${v}\``).join(', ')}` : '',
            spec.default !== undefined ? `Default: \`${JSON.stringify(spec.default)}\`` : '',
            spec.aliases?.length ? `Aliases: ${spec.aliases.map((a) => `\`${a}\``).join(', ')}` : '',
          ].filter(Boolean);
          return {
            contents: linesOut.join('\n\n'),
            range: { line, startCol, endCol },
          };
        }
      }
    }
  }

  // Check directive
  const dir = DIRECTIVE_BY_NAME.get(lower);
  if (dir) {
    return {
      contents: [
        `### Directive \`${dir.name}\``,
        dir.description,
        `**Syntax:** \`${dir.syntax}\``,
        `**Examples:** ${dir.examples.map((e) => `\`${e}\``).join(' · ')}`,
      ].join('\n\n'),
      range: { line, startCol, endCol },
    };
  }

  // Check primitive
  const prim = PRIMITIVE_BY_NAME.get(lower);
  if (prim) {
    const paramRows = Object.entries(prim.params)
      .slice(0, 12)
      .map(([name, spec]) => {
        const enumHint = spec.enum && LANGUAGE_SPEC.enums[spec.enum]
          ? ` (${LANGUAGE_SPEC.enums[spec.enum].slice(0, 5).join(' | ')}${LANGUAGE_SPEC.enums[spec.enum].length > 5 ? ' | ...' : ''})`
          : '';
        return `- \`${name}\`: \`${spec.type}\`${enumHint}${spec.required ? ' *(required)*' : ''}${spec.description ? ` — ${spec.description}` : ''}`;
      });

    return {
      contents: [
        `### \`${prim.name}(${prim.args.join(', ')})\` *(${prim.domain})*`,
        prim.description,
        paramRows.length ? `**Parameters:**\n${paramRows.join('\n')}` : '',
        `**Example:**\n\`\`\`ad\n${prim.example}\n\`\`\``,
      ]
        .filter(Boolean)
        .join('\n\n'),
      range: { line, startCol, endCol },
    };
  }

  // Check domain name
  const domId = DOMAIN_ALIAS_MAP.get(lower);
  if (domId) {
    const dom = LANGUAGE_SPEC.domains.find((d) => d.id === domId);
    if (dom) {
      return {
        contents: `### Domain \`${dom.id}\` — ${dom.name}\n\n${dom.description}`,
        range: { line, startCol, endCol },
      };
    }
  }

  return null;
}

/**
 * Provides signature help for the command call enclosing `(line, character)`.
 */
export function getSignatureHelp(
  source: string,
  line: number,
  character: number
): SignatureHelpInfo | null {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const currentLine = lines[line] ?? '';
  const before = currentLine.slice(0, character);
  const singleCall = before.match(/^\s*([a-zA-Z_][\w-]*)\s*\(([\s\S]*)$/);
  const callInfo = singleCall
    ? { cmdName: singleCall[1], argsText: singleCall[2] }
    : findEnclosingCall(lines, line, character);
  if (!callInfo) return null;

  const prim = PRIMITIVE_BY_NAME.get(callInfo.cmdName.toLowerCase());
  if (!prim) return null;

  // Count top-level commas before cursor
  const argsSlice = callInfo.argsText;
  let commaCount = 0;
  let quote: '"' | "'" | null = null;
  let depth = 0;
  for (let i = 0; i < argsSlice.length; i++) {
    const ch = argsSlice[i];
    if (quote) {
      if (ch === quote && argsSlice[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) commaCount++;
  }

  const parameters = prim.args.map((argName) => {
    const spec = prim.params[argName];
    return {
      label: `${argName}: ${spec?.type ?? 'any'}`,
      documentation: spec?.description,
    };
  });

  return {
    label: `${prim.name}(${parameters.map((p) => p.label).join(', ')})`,
    documentation: prim.description,
    activeParameter: Math.min(commaCount, Math.max(0, parameters.length - 1)),
    parameters,
  };
}

/**
 * Builds code action quick fixes from `validateDiagram` diagnostics.
 */
export function getCodeActions(source: string, diagnostics: Diagnostic[]): CodeActionItem[] {
  const actions: CodeActionItem[] = [];
  const lines = source.replace(/\r\n?/g, '\n').split('\n');

  for (const diag of diagnostics) {
    if (diag.suggestions && diag.suggestions.length > 0) {
      for (const suggestion of diag.suggestions) {
        const replacement =
          diag.code === 'INVALID_ENUM_VALUE' ? `"${suggestion}"` : suggestion;
        actions.push({
          title: `Replace with \`${suggestion}\``,
          diagnosticCode: diag.code,
          line: diag.line,
          startCol: diag.startCol,
          endCol: diag.endCol,
          replacement,
        });
      }
    } else if (diag.code === 'UNCLOSED_BLOCK') {
      const lastLine = lines.length;
      const lastLen = (lines[lastLine - 1] ?? '').length;
      actions.push({
        title: 'Insert closing `}` at end of document',
        diagnosticCode: diag.code,
        line: lastLine,
        startCol: lastLen,
        endCol: lastLen,
        replacement: '\n}',
      });
    }
  }

  return actions;
}
