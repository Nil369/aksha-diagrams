import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    extension: 'src/extension.ts',
  },
  format: ['cjs'],
  platform: 'node',
  target: 'node18',
  shims: true,
  dts: false,
  sourcemap: false,
  clean: true,
  minify: true,
  treeshake: true,
  external: ['vscode'],
  noExternal: [/^(?!vscode$).*$/],
  async onSuccess() {
    const srcFonts = resolve(__dirname, '../../node_modules/svgdom/fonts');
    const destFonts = resolve(__dirname, 'media/fonts');
    if (existsSync(srcFonts)) {
      mkdirSync(destFonts, { recursive: true });
      cpSync(srcFonts, destFonts, { recursive: true });
    }
  },
});
