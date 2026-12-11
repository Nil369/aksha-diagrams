import { LANGUAGE_SPEC } from 'aksha-diagrams/language';

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const sortLongestFirst = (arr: string[]) => [...new Set(arr)].sort((a, b) => b.length - a.length);

const directives = sortLongestFirst(
  [
    ...LANGUAGE_SPEC.directives.flatMap((d) => [d.name, ...d.aliases]),
    ...LANGUAGE_SPEC.blockKeywords.map((b) => b.name),
  ]
);
const primitives = sortLongestFirst(
  LANGUAGE_SPEC.primitives.flatMap((p) =>
    p.name === 'group' ? p.aliases : [p.name, ...p.aliases]
  )
);
const domains = sortLongestFirst(LANGUAGE_SPEC.domains.flatMap((d) => [d.id, ...d.aliases]));
const enumLiterals = sortLongestFirst(
  [
    ...LANGUAGE_SPEC.literals.themes,
    ...LANGUAGE_SPEC.literals.directions,
    ...Object.values(LANGUAGE_SPEC.enums).flat(),
  ].filter((v) => /^[a-zA-Z_][\w-]*$/.test(v))
);

/**
 * Prism.js language grammar definition for `.ad` (`ad` / `aksha`).
 */
export const akshaPrismGrammar = {
  comment: [
    {
      pattern: /(^|\s)(?:#|\/\/).*$/m,
      lookbehind: true,
      greedy: true,
    },
  ],
  'divider-hr': {
    pattern: /^\s*---+\s*$/m,
    alias: 'punctuation',
  },
  string: {
    pattern: /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/,
    greedy: true,
    inside: {
      'latex-math': {
        pattern: /\$[^$]+\$/,
        alias: 'italic',
      },
      'hex-color': {
        pattern: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/,
        alias: 'number',
      },
      escape: /\\./,
    },
  },
  keyword: new RegExp(`\\b(?:${directives.map(escapeRegex).join('|')})\\b`, 'i'),
  function: new RegExp(`\\b(?:${primitives.map(escapeRegex).join('|')})\\b`, 'i'),
  property: /\b[a-zA-Z_][\w-]*(?=\s*=)/,
  boolean: /\b(?:true|false)\b/,
  null: /\bnull\b/,
  'class-name': new RegExp(`\\b(?:${domains.map(escapeRegex).join('|')})\\b`, 'i'),
  constant: new RegExp(`\\b(?:${enumLiterals.map(escapeRegex).join('|')})\\b`),
  number: /(?<![a-zA-Z_])[+-]?(?:\d+\.\d+|\d+|\.\d+)(?:[eE][+-]?\d+)?\b/,
  operator: /=/,
  punctuation: /[{}[\](),]/,
};

export interface PrismLike {
  languages: Record<string, unknown>;
}

/**
 * Registers `Prism.languages.ad` and `Prism.languages.aksha`.
 */
export function registerAkshaPrism(Prism: PrismLike): void {
  Prism.languages.aksha = akshaPrismGrammar;
  Prism.languages.ad = akshaPrismGrammar;
}
