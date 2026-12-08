---
title: Package Entry Points
description: Overview of all 5 entry points exported by aksha-diagrams.
---

`aksha-diagrams` exports five focused entry points via `package.json` `exports`, supporting both ESM (`import`) and CJS (`require`) alongside full TypeScript `.d.ts` declarations:

| Entry Point | Purpose | Primary Exports |
| --- | --- | --- |
| `aksha-diagrams` | Core isomorphic compiler, DSL parser, fluent builder, and domain helpers | `AkshaDiagram`, `renderAd`, `renderAdSync`, `parseAdScript`, `parseFenceMeta`, `wrapFigure` |
| `aksha-diagrams/remark` | Unified / Remark plugin for `react-markdown`, Astro, MDX, Docusaurus | `remarkAkshaDiagrams` (default & named) |
| `aksha-diagrams/markdown-it` | Synchronous Markdown-it plugin for live editors and `md-to-pdf` | `markdownItAkshaDiagrams` (default & named) |
| `aksha-diagrams/auto` | Standalone browser CDN bundle (`dist/auto.global.js`) and DOM scanner | `renderAll`, `observeAdBlocks`, `window.AkshaDiagrams` |
| `aksha-diagrams/styles.css` | Print-safe, responsive text-wrapping layout & theme CSS variables | CSS stylesheet |

## Isomorphic SVG DOM Architecture

To keep browser bundles lightweight while remaining zero-config in Node.js:

- **In the browser (`typeof window !== 'undefined'`)**: Uses native `window.document.createElementNS('http://www.w3.org/2000/svg', ...)` and `XMLSerializer`.
- **In Node.js (`typeof window === 'undefined'`)**: Dynamically loads `svgdom` (`await import('svgdom')` in async `renderAd()`, or dynamic Node `createRequire` / `require` in `renderAdSync()`).
- **`svgdom` exclusion**: In `tsup.config.ts`, `svgdom` is marked external so browser builds and `dist/auto.global.js` never bundle `svgdom`.
