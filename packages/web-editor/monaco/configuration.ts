export interface MonacoLanguageConfiguration {
  comments: {
    lineComment: string;
  };
  brackets: Array<[string, string]>;
  autoClosingPairs: Array<{ open: string; close: string; notIn?: string[] }>;
  surroundingPairs: Array<{ open: string; close: string }>;
  folding: {
    markers: {
      start: RegExp;
      end: RegExp;
    };
  };
  indentationRules: {
    increaseIndentPattern: RegExp;
    decreaseIndentPattern: RegExp;
  };
  wordPattern: RegExp;
}

export const akshaLanguageConfiguration: MonacoLanguageConfiguration = {
  comments: {
    lineComment: '#',
  },
  brackets: [
    ['{', '}'],
    ['[', ']'],
    ['(', ')'],
  ],
  autoClosingPairs: [
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"', notIn: ['string'] },
    { open: "'", close: "'", notIn: ['string'] },
  ],
  surroundingPairs: [
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"' },
    { open: "'", close: "'" },
  ],
  folding: {
    markers: {
      start: /^\s*(?:group\b.*|\{)\s*$/i,
      end: /^\s*(?:\}|end\b)\s*$/i,
    },
  },
  indentationRules: {
    increaseIndentPattern: /\{\s*$|^\s*group\b(?!.*(\}|end\b))/i,
    decreaseIndentPattern: /^\s*(?:\}|end\b)/i,
  },
  wordPattern: /[a-zA-Z_][\w-]*/,
};
