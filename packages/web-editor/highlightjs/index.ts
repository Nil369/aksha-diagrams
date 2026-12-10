import { LANGUAGE_SPEC } from 'aksha-diagrams/language';

const directives = LANGUAGE_SPEC.directives.flatMap((d) => [d.name, ...d.aliases]);
const blockKeywords = LANGUAGE_SPEC.blockKeywords.map((b) => b.name);
const primitives = LANGUAGE_SPEC.primitives.flatMap((p) =>
  p.name === 'group' ? p.aliases : [p.name, ...p.aliases]
);
const domains = LANGUAGE_SPEC.domains.flatMap((d) => [d.id, ...d.aliases]);
const enumLiterals = Array.from(
  new Set([
    ...LANGUAGE_SPEC.literals.themes,
    ...LANGUAGE_SPEC.literals.directions,
    ...Object.values(LANGUAGE_SPEC.enums).flat(),
  ])
).filter((v) => /^[a-zA-Z_][\w-]*$/.test(v));

/**
 * Highlight.js language definition factory for `.ad` (`aksha`).
 *
 * Usage:
 * ```ts
 * import hljs from 'highlight.js/lib/core';
 * import { registerAkshaHighlightJs } from '@aksha-diagrams/web-editor/highlightjs';
 * registerAkshaHighlightJs(hljs);
 * ```
 */
export function hljsDefineAksha() {
  return {
    name: 'Aksha Diagrams',
    aliases: ['ad', 'aksha'],
    case_insensitive: true,
    keywords: {
      keyword: Array.from(new Set([...directives, ...blockKeywords])),
      built_in: Array.from(new Set(primitives)),
      type: Array.from(new Set(domains)),
      literal: ['true', 'false', 'null', ...enumLiterals],
    },
    contains: [
      {
        className: 'comment',
        begin: /(?:^|(?<=\s))(?:#|\/\/)/,
        end: /$/,
      },
      {
        className: 'string',
        begin: '"',
        end: '"',
        contains: [
          { className: 'subst', begin: /\\./ },
          { className: 'formula', begin: /\$[^$]+\$/ },
          { className: 'number', begin: /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/ },
        ],
      },
      {
        className: 'string',
        begin: "'",
        end: "'",
        contains: [
          { className: 'subst', begin: /\\./ },
          { className: 'formula', begin: /\$[^$]+\$/ },
        ],
      },
      {
        className: 'attr',
        begin: /\b[a-zA-Z_][\w-]*(?=\s*=)/,
      },
      {
        className: 'number',
        begin: /(?<![a-zA-Z_])[+-]?(?:\d+\.\d+|\d+|\.\d+)(?:[eE][+-]?\d+)?\b/,
      },
    ],
  };
}

export interface HighlightJsLike {
  registerLanguage(name: string, definition: () => unknown): void;
}

export function registerAkshaHighlightJs(hljs: HighlightJsLike): void {
  hljs.registerLanguage('aksha', hljsDefineAksha);
  hljs.registerLanguage('ad', hljsDefineAksha);
}
