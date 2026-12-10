export interface MonacoThemeDefinition {
  base: 'vs' | 'vs-dark' | 'hc-black' | 'hc-light';
  inherit: boolean;
  rules: Array<{ token: string; foreground?: string; fontStyle?: string }>;
  colors: Record<string, string>;
}

export const AKSHA_MONACO_LIGHT_THEME = 'aksha-light';
export const AKSHA_MONACO_DARK_THEME = 'aksha-dark';

export const akshaLightTheme: MonacoThemeDefinition = {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: '7c3aed', fontStyle: 'bold' },
    { token: 'support.function', foreground: '2563eb', fontStyle: 'bold' },
    { token: 'variable.parameter', foreground: '0f766e' },
    { token: 'type.identifier', foreground: '9333ea', fontStyle: 'bold' },
    { token: 'constant.language', foreground: 'b45309' },
    { token: 'constant.language.enum', foreground: '0369a1' },
    { token: 'number', foreground: 'd97706' },
    { token: 'number.hex', foreground: 'db2777', fontStyle: 'bold' },
    { token: 'string', foreground: '059669' },
    { token: 'string.math', foreground: '4f46e5', fontStyle: 'italic' },
    { token: 'string.escape', foreground: 'b45309' },
    { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
  ],
  colors: {
    'editor.background': '#ffffff',
    'editor.foreground': '#0f172a',
    'editorLineNumber.foreground': '#94a3b8',
    'editorCursor.foreground': '#7c3aed',
  },
};

export const akshaDarkTheme: MonacoThemeDefinition = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'keyword', foreground: 'c084fc', fontStyle: 'bold' },
    { token: 'support.function', foreground: '38bdf8', fontStyle: 'bold' },
    { token: 'variable.parameter', foreground: '5eead4' },
    { token: 'type.identifier', foreground: 'a78bfa', fontStyle: 'bold' },
    { token: 'constant.language', foreground: 'fbbf24' },
    { token: 'constant.language.enum', foreground: '7dd3fc' },
    { token: 'number', foreground: 'fcd34d' },
    { token: 'number.hex', foreground: 'f472b6', fontStyle: 'bold' },
    { token: 'string', foreground: '34d399' },
    { token: 'string.math', foreground: '818cf8', fontStyle: 'italic' },
    { token: 'string.escape', foreground: 'fbbf24' },
    { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
  ],
  colors: {
    'editor.background': '#0f172a',
    'editor.foreground': '#f1f5f9',
    'editorLineNumber.foreground': '#475569',
    'editorCursor.foreground': '#c084fc',
  },
};
