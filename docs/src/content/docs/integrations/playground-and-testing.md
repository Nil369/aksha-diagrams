---
title: Playground & Testing
description: Run the interactive Vite playground, Vitest test suite, and production tsup build.
---

## Interactive Vite Playground

The repository includes an interactive side-by-side Markdown playground in `playground/` featuring:
- Live Markdown + ```` ```ad ```` editing with instant SVG preview
- Domain presets across **Physics**, **Mathematics**, **Chemistry**, **Biology**, and **Software Architecture**
- **Light / Dark Mode** toggle testing CSS custom properties (`--ad-fg`, `--ad-bg`, `--ad-accent`)
- **Print / Export PDF** button verifying `break-inside: avoid` and float preservation

Launch it from the repository root:

```bash
npm run dev
```

## Automated Test Suite (Vitest)

All unit and integration tests live in `test/`:
- `test/parser.test.ts` — Fence metadata parsing, `wrapFigure` HTML escaping, `parseAdScript` tokenization, nested groups, domain auto-inference
- `test/core.test.ts` — Responsive `viewBox`, deterministic FNV-1a `<defs>` IDs, MathJax SVG path rendering (zero `<foreignObject>`), fluent `AkshaDiagram`, `renderAdSync`
- `test/domains.test.ts` — Physics, Mathematics, Chemistry (`openchemlib`), Biology, and Software Architecture (`elkjs` async + sync fallback)
- `test/integrations.test.ts` — `remarkAkshaDiagrams` (`hast` & `html` modes), `markdownItAkshaDiagrams`, and `styles.css` layout/print rules

Run the suite:

```bash
npm test
```

## Typechecking & Building

```bash
npm run typecheck
npm run build
```

This emits ESM, CJS, `.d.ts`, `dist/auto.global.js`, and `dist/styles.css`.
