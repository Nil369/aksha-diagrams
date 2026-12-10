import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'index.ts',
    'monaco/index': 'monaco/index.ts',
    'codemirror/index': 'codemirror/index.ts',
    'highlightjs/index': 'highlightjs/index.ts',
    'prism/index': 'prism/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  external: ['aksha-diagrams', 'aksha-diagrams/language'],
});
