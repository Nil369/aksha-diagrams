import { LANGUAGE_SPEC } from 'aksha-diagrams/language';

export const AKSHA_LANGUAGE_ID = 'aksha';

const directives = LANGUAGE_SPEC.directives.flatMap((d) => [d.name, ...d.aliases]);
const blockKeywords = LANGUAGE_SPEC.blockKeywords.map((b) => b.name);
const primitives = LANGUAGE_SPEC.primitives.flatMap((p) =>
  p.name === 'group' ? p.aliases : [p.name, ...p.aliases]
);
const domains = LANGUAGE_SPEC.domains.flatMap((d) => [d.id, ...d.aliases]);
const enumConstants = Array.from(
  new Set([
    ...LANGUAGE_SPEC.literals.themes,
    ...LANGUAGE_SPEC.literals.directions,
    ...Object.values(LANGUAGE_SPEC.enums).flat(),
  ])
).filter((v) => /^[a-zA-Z_][\w-]*$/.test(v));

export interface MonacoMonarchLanguage {
  defaultToken: string;
  ignoreCase: boolean;
  keywords: string[];
  primitives: string[];
  domains: string[];
  constants: string[];
  brackets: Array<{ open: string; close: string; token: string }>;
  tokenizer: Record<string, unknown[]>;
}

/**
 * Monaco Monarch tokenizer for `.ad` generated from the shared Aksha language specification.
 */
export const akshaMonarchLanguage: MonacoMonarchLanguage = {
  defaultToken: '',
  ignoreCase: true,
  keywords: Array.from(new Set([...directives, ...blockKeywords])),
  primitives: Array.from(new Set(primitives)),
  domains: Array.from(new Set(domains)),
  constants: enumConstants,
  brackets: [
    { open: '{', close: '}', token: 'delimiter.curly' },
    { open: '[', close: ']', token: 'delimiter.square' },
    { open: '(', close: ')', token: 'delimiter.parenthesis' },
  ],
  tokenizer: {
    root: [
      { include: '@whitespace' },
      // Line comments at start or after whitespace
      [/^\s*(?:#|\/\/).*$/, 'comment'],
      [/\s(?:#|\/\/).*$/, 'comment'],

      // Strings (double and single quoted)
      [/"([^"\\]|\\.)*$/, 'string.invalid'],
      [/'([^'\\]|\\.)*$/, 'string.invalid'],
      [/"/, 'string', '@string_double'],
      [/'/, 'string', '@string_single'],

      // Parameter names followed by '='
      [/[a-zA-Z_][\w-]*(?=\s*=)/, 'variable.parameter'],

      // Numbers (scientific, decimal, integer)
      [/[+-]?(?:\d+\.\d+|\d+|\.\d+)(?:[eE][+-]?\d+)?/, 'number'],

      // Identifiers: directives, primitives, domains, booleans, enums
      [
        /[a-zA-Z_][\w-]*/,
        {
          cases: {
            'true|false|null': 'constant.language',
            '@keywords': 'keyword',
            '@primitives': 'support.function',
            '@domains': 'type.identifier',
            '@constants': 'constant.language.enum',
            '@default': 'identifier',
          },
        },
      ],

      // Delimiters & operators
      [/[{}()[\]]/, '@brackets'],
      [/=/, 'operator'],
      [/,/, 'delimiter'],
    ],

    whitespace: [[/[ \t\r\n]+/, 'white']],

    string_double: [
      [/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/, 'number.hex'],
      [/\$[^$]+\$/, 'string.math'],
      [/\\(?:["'\\n]|.)/, 'string.escape'],
      [/[^\\"$#]+/, 'string'],
      [/[$#]/, 'string'],
      [/"/, 'string', '@pop'],
    ],

    string_single: [
      [/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/, 'number.hex'],
      [/\$[^$]+\$/, 'string.math'],
      [/\\(?:["'\\n]|.)/, 'string.escape'],
      [/[^\\'$#]+/, 'string'],
      [/[$#]/, 'string'],
      [/'/, 'string', '@pop'],
    ],
  },
};
