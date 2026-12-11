import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'tsup';

export default defineConfig([
  // 1. Isomorphic Node + Browser ESM/CJS library entry points
  {
    entry: {
      index: 'src/index.ts',
      language: 'src/language/index.ts',
      remark: 'src/integrations/remark.ts',
      'markdown-it': 'src/integrations/markdown-it.ts',
      auto: 'src/integrations/auto.ts',
    },
    format: ['esm', 'cjs'],
    dts: true,
    minify: true,
    sourcemap: false,
    clean: true,
    splitting: true,
    treeshake: true,
    external: ['svgdom', 'markdown-it', 'unified'],
    async onSuccess() {
      mkdirSync(resolve('dist'), { recursive: true });
      copyFileSync(resolve('src/styles.css'), resolve('dist/styles.css'));
    },
  },
  // 2. Standalone browser CDN IIFE bundle -> dist/auto.global.js
  {
    entry: {
      auto: 'src/integrations/auto.ts',
    },
    format: ['iife'],
    globalName: 'AkshaDiagrams',
    platform: 'browser',
    minify: true,
    sourcemap: false,
    clean: false,
    dts: false,
    external: ['svgdom'],
    noExternal: ['d3-scale', 'elkjs', 'mathjax-full', 'mathjs', 'openchemlib'],
  },
]);
