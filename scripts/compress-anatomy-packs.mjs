import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const packsDir = resolve(__dirname, '../src/domains/anatomy/packs');

const files = readdirSync(packsDir).filter((f) => f.endsWith('.ts') && f !== 'index.ts');
let totalBefore = 0;
let totalAfter = 0;

for (const file of files) {
  const fullPath = join(packsDir, file);
  const src = readFileSync(fullPath, 'utf8');
  if (src.includes('defineCompressedAnatomyPack(')) {
    console.log(`Skipping already-compressed ${file}`);
    continue;
  }

  const exportMatch = src.match(/export const ([A-Z0-9_]+)\s*:\s*Record<string,\s*RawAnatomySvgAsset>\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
  if (!exportMatch) {
    throw new Error(`Could not match pack export in ${file}`);
  }

  const exportName = exportMatch[1];
  const obj = JSON.parse(exportMatch[2]);
  const minifiedJson = JSON.stringify(obj);
  const compressedB64 = deflateRawSync(Buffer.from(minifiedJson, 'utf8'), { level: 9 }).toString('base64');

  const nextSrc = `// Auto-generated compressed pure-vector anatomical SVG pack.\n// Decompressed lazily at runtime via pure-TS RFC-1951 inflate.\n\nimport { defineCompressedAnatomyPack } from '../inflate.js';\nimport type { RawAnatomySvgAsset } from '../types.js';\n\nexport const ${exportName}: Record<string, RawAnatomySvgAsset> = /* @__PURE__ */ defineCompressedAnatomyPack(\n  '${compressedB64}'\n);\n`;

  totalBefore += src.length;
  totalAfter += nextSrc.length;
  writeFileSync(fullPath, nextSrc, 'utf8');
  console.log(`${file}: ${(src.length / 1024).toFixed(1)} KB -> ${(nextSrc.length / 1024).toFixed(1)} KB`);
}

if (totalBefore > 0) {
  console.log(`Total packs: ${(totalBefore / 1048576).toFixed(2)} MB -> ${(totalAfter / 1048576).toFixed(2)} MB`);
}
