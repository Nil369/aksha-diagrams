import {
  DIRECTIVE_BY_NAME,
  DOMAIN_ALIAS_MAP,
  LANGUAGE_SPEC,
  PRIMITIVE_BY_NAME,
} from 'aksha-diagrams/language';

export interface AkshaStreamState {
  inString: '"' | "'" | null;
  braceDepth: number;
}

export interface StringStreamLike {
  sol(): boolean;
  eol(): boolean;
  peek(): string | undefined;
  next(): string | undefined;
  eatSpace(): boolean;
  match(pattern: string | RegExp, consume?: boolean): boolean | RegExpMatchArray | null;
  skipToEnd(): void;
  current(): string;
}

const BLOCK_KEYWORDS = new Set(LANGUAGE_SPEC.blockKeywords.map((b) => b.name.toLowerCase()));
const ENUM_VALUES = new Set(
  [
    ...LANGUAGE_SPEC.literals.themes,
    ...LANGUAGE_SPEC.literals.directions,
    ...Object.values(LANGUAGE_SPEC.enums).flat(),
  ].map((v) => v.toLowerCase())
);

/**
 * CodeMirror 6 `StreamParser` for `.ad` (pass directly to `StreamLanguage.define(akshaStreamParser)`).
 */
export const akshaStreamParser = {
  name: 'aksha',

  startState(): AkshaStreamState {
    return { inString: null, braceDepth: 0 };
  },

  copyState(state: AkshaStreamState): AkshaStreamState {
    return { ...state };
  },

  token(stream: StringStreamLike, state: AkshaStreamState): string | null {
    // Continue string literal across tokens
    if (state.inString) {
      const q = state.inString;
      if (stream.match(/\\./)) {
        return 'string.special';
      }
      if (stream.match(/\$[^$]+\$/)) {
        return 'emphasis';
      }
      if (stream.match(/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/)) {
        return 'atom';
      }
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '\\') {
          stream.next();
          continue;
        }
        if (ch === q) {
          state.inString = null;
          break;
        }
        const next = stream.peek();
        if (next === '$' || next === '#') {
          break;
        }
      }
      return 'string';
    }

    if (stream.eatSpace()) {
      return null;
    }

    // Comments at line start or preceded by whitespace
    if (stream.match(/^(?:#|\/\/).*$/)) {
      return 'lineComment';
    }

    const ch = stream.peek();
    if (ch === '"' || ch === "'") {
      state.inString = ch;
      stream.next();
      return 'string';
    }

    if (ch === '{') {
      stream.next();
      state.braceDepth++;
      return 'brace';
    }
    if (ch === '}') {
      stream.next();
      state.braceDepth = Math.max(0, state.braceDepth - 1);
      return 'brace';
    }
    if (ch === '[' || ch === ']') {
      stream.next();
      return 'squareBracket';
    }
    if (ch === '(' || ch === ')') {
      stream.next();
      return 'paren';
    }
    if (ch === '=') {
      stream.next();
      return 'operator';
    }
    if (ch === ',') {
      stream.next();
      return 'punctuation';
    }

    // Numbers
    if (stream.match(/^[+-]?(?:\d+\.\d+|\d+|\.\d+)(?:[eE][+-]?\\d+)?/)) {
      return 'number';
    }

    // Parameter names (`key = ...`)
    if (stream.match(/^[a-zA-Z_][\w-]*(?=\s*=)/)) {
      return 'propertyName';
    }

    // Identifiers
    const idMatch = stream.match(/^[a-zA-Z_][\w-]*/);
    if (idMatch && Array.isArray(idMatch)) {
      const word = idMatch[0];
      const lower = word.toLowerCase();
      if (lower === 'true' || lower === 'false') return 'bool';
      if (lower === 'null') return 'null';
      if (BLOCK_KEYWORDS.has(lower) || DIRECTIVE_BY_NAME.has(lower)) return 'keyword';
      if (PRIMITIVE_BY_NAME.has(lower)) return 'function(variableName)';
      if (DOMAIN_ALIAS_MAP.has(lower)) return 'typeName';
      if (ENUM_VALUES.has(lower)) return 'atom';
      return 'variableName';
    }

    stream.next();
    return null;
  },

  languageData: {
    commentTokens: { line: '#' },
    closeBrackets: { brackets: ['(', '[', '{', '"', "'"] },
  },
};
