---
title: Developer Ecosystem (.ad, VS Code & Web Editors)
description: Complete guide to the official .ad language specification, VS Code extension, live diagram previews, Markdown/HTML rendering, Monaco, CodeMirror, diagnostics, and Language Server.
---

## 1. Introduction to `.ad`

**`.ad`** is the official file format and Domain-Specific Language (DSL) for **Aksha Diagrams**. Instead of hand-authoring raw `<svg>` XML, `.ad` scripts describe scientific and technical diagrams declaratively across 8 domains: `core`, `physics`, `math`, `chem`, `bio`, `arch`, `data`, and `geo`.

## 2. Official Language Syntax

The canonical specification lives in [`language/specification/`](https://github.com/Nil369/aksha-diagram/tree/main/language/specification) (`syntax.md`, `keywords.json`, `domains.json`, `primitives.json`, `parameters.json`, and `types.json`).

Every `.ad` script supports:
- Top-level directives (`domain`, `size`, `canvas`, `viewBox`, `theme`, `padding`, `title`, `direction`)
- Function-call, space-separated, and mixed positional + keyword syntax (`spring(from=[40, 120], to=[210, 120], coils=9)`)
- Nested `group(...) { ... }` / `end` blocks
- `#` and `//` comments (safe inside `"#ef4444"` hex colors)
- Inline `$...$` LaTeX labels and `math(...)` equations rendered to SVG `<path>` elements

## 3. Available Keywords & Primitives

All 132 primitives (plus aliases) in `src/core/renderer.ts` are cataloged in `language/specification/primitives.json`. See the [Domain API & AI Reference](/api/domains-reference/) and [DSL Syntax & Parser](/api/dsl-syntax/) pages for per-domain command tables.

## 4. Syntax Highlighting

A single shared specification drives highlighting everywhere:
- **TextMate Grammar (`source.ad`)**: `language/grammar/aksha-diagrams.tmLanguage.json` (also powers this documentation site via Shiki/Expressive Code)
- **Highlight.js**: `@aksha-diagrams/web-editor/highlightjs`
- **Prism.js**: `@aksha-diagrams/web-editor/prism`

```ts
import hljs from 'highlight.js/lib/core';
import { registerAkshaHighlightJs } from '@aksha-diagrams/web-editor/highlightjs';

registerAkshaHighlightJs(hljs);
```

```ts
import Prism from 'prismjs';
import { registerAkshaPrism } from '@aksha-diagrams/web-editor/prism';

registerAkshaPrism(Prism);
```

## 5. VS Code Extension

The extension lives in `packages/vscode/` (`aksha-diagrams-studio`) and is available on the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=AkashHalderTechnologia.aksha-diagrams-studio) (`v1.0.1` / `aksha-diagrams-studio-1.0.1.vsix`):

```bash
code --install-extension AkashHalderTechnologia.aksha-diagrams-studio
```

Or install from VSIX (`Install from VSIX...`), then activate custom `.ad` + multi-language icons via **Preferences: File Icon Theme → Aksha Studio Icons**.

## 6. VS Code Live Preview & Commands

Open any `.ad` file and run:
- **Aksha Diagrams: Open Preview** (`aksha-diagrams.openPreview`)
- **Aksha Diagrams: Open Preview to the Side** (`aksha-diagrams.openPreviewToSide`)
- **Aksha Diagrams: Refresh Preview** (`aksha-diagrams.refreshPreview`)
- **Aksha Diagrams: Export as SVG** (`aksha-diagrams.exportSvg`)
- **Aksha Diagrams: Export as PNG** (`aksha-diagrams.exportPng`)
- **Aksha Diagrams: Export Document as PDF** (`aksha-diagrams.exportPdf`) *(exclusive to the VS Code extension — exports whole multi-diagram `.ad` notebooks with `h1()`..`h4()`, `p()`, titles, and captions as paginated A4 PDF)*
- **Aksha Diagrams: Validate Document** (`aksha-diagrams.validate`)
- **Aksha Diagrams: Insert Diagram Template** (`aksha-diagrams.insertTemplate`)
- **Aksha Diagrams: Preview HTML Document** (`aksha-diagrams.previewHtml`)

The preview webview updates live while typing and provides zoom in/out, fit-to-screen, mouse-wheel zoom, drag-to-pan, theme switching (`default`, `light`, `dark`, `blueprint`, `paper`), clickable diagnostic line links, and direct SVG/PNG export.

## 7. Markdown Integration

The VS Code extension hooks into VS Code's official Markdown Preview (`contributes.markdown.markdownItPlugins`) using `aksha-diagrams/markdown-it` and `aksha-diagrams/styles.css`. Any fenced ```` ```ad ```` block in a `.md` file renders live in VS Code Markdown Preview—including aligned floats (`left`, `right`, `center`), captions, tables, and inline math.

## 8. HTML Integration

Both the browser auto-renderer (`aksha-diagrams/auto`) and VS Code's **Preview HTML Document** command recognize `<pre class="language-ad">` and `<code class="language-ad">` blocks:

```html
<pre class="language-ad" data-align="right" data-width="45%" data-caption="Fig 1: Oscillator">
domain physics
spring(from=[40, 120], to=[210, 120], coils=9, label="$k$")
mass(210, 86, 86, 68, label="$m$")
</pre>
```

## 9. Monaco Editor Integration

```ts
import * as monaco from 'monaco-editor';
import {
  AKSHA_LANGUAGE_ID,
  AKSHA_MONACO_DARK_THEME,
  attachAkshaDiagnostics,
  registerAkshaMonaco,
} from '@aksha-diagrams/web-editor/monaco';

registerAkshaMonaco(monaco);
const model = monaco.editor.createModel('domain physics\nspring([40, 120], [210, 120])', AKSHA_LANGUAGE_ID);
const diagSub = attachAkshaDiagnostics(monaco, model);
monaco.editor.create(document.getElementById('editor')!, {
  model,
  theme: AKSHA_MONACO_DARK_THEME,
});
```

## 10. CodeMirror 6 Integration

```ts
import { StreamLanguage, bracketMatching } from '@codemirror/language';
import { autocompletion, closeBrackets } from '@codemirror/autocomplete';
import { linter } from '@codemirror/lint';
import { hoverTooltip } from '@codemirror/view';
import { akshaCodeMirrorExtension } from '@aksha-diagrams/web-editor/codemirror';

const extensions = akshaCodeMirrorExtension({
  StreamLanguage,
  autocompletion,
  linter,
  hoverTooltip,
  bracketMatching,
  closeBrackets,
});
```

## 11. Validation, Diagnostics & Language Server

Use `aksha-diagrams/language` (or `parseDiagram`, `validateDiagram`, `renderDiagram` from `aksha-diagrams`) programmatically:

```ts
import { parseDiagram, validateDiagram, renderDiagram } from 'aksha-diagrams';
import { getCompletions, getHoverInfo } from 'aksha-diagrams/language';

const source = 'domain physics\nspring(from=[40, 120], to=[210, 120])';
const ast = parseDiagram(source);
const diagnostics = validateDiagram(source);
const { svg } = await renderDiagram(source);
```

For Neovim, JetBrains IDEs, and other LSP clients, use `@aksha-diagrams/language-server` (`aksha-language-server` stdio binary).

## 12. Exporting Diagrams

- **SVG**: Use **Aksha Diagrams: Export as SVG** in VS Code or `renderDiagram(source).svg` in Node/browser.
- **PNG & A4 PDF**: Use the Interactive Playground or `aksha-diagrams/styles.css` print rules (`break-inside: avoid`, inline SVG MathJax paths with zero `<foreignObject>`).

## 13. Troubleshooting

- **Unknown command or parameter warning**: Check the Problems panel (`aksha.validate`)—Aksha provides fuzzy quick-fix suggestions for typos.
- **Preview doesn't show `arch` ELK layout**: Ensure `renderDiagram` / `renderAd` (async) is used where ELK layout is expected; synchronous `markdown-it` uses the deterministic layered layout fallback.
- **`.ad` file icons not visible in VS Code**: Select **Preferences: File Icon Theme → Aksha Studio Icons**.

## 14. Contributing to Language Tooling

1. Update the single source of truth in `language/specification/*.json`.
2. Run `node scripts/sync-language.mjs` to regenerate TextMate grammars and snippets.
3. Run `npm run typecheck && npm run build && npm test`.
