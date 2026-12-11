# Changelog

All notable features and fixes for **Aksha Diagrams Studio** (`aksha-diagrams-studio`) are documented below.

## [1.0.1] - 2026-12-11

### Fixes & Studio Upgrades

- **Multi-Diagram `.ad` Document Engine ("Markdown on Steroids")**:
  - Added full multi-diagram `.ad` document parsing (`parseAdDocument`, `renderAdDocument`, `renderAdDocumentHtml`): author complete documents in a single `.ad` file with **`h1()`**, **`h2()`**, **`h3()`**, **`h4()`** headings, **`p()`** paragraphs, **`divider()`** / `---` horizontal rule lines, `section`/`note` callouts, `caption`, and automatic splits at new `domain` headers.
  - Updated semantic diagnostics and autocomplete so each diagram block in a multi-diagram `.ad` file is validated independently with accurate line jumps.
- **Exclusive Whole-Document PDF Export**:
  - Added **Export PDF** (`aksha-diagrams.exportPdf`) directly in Preview and Command Palette to paginate and export single figures or complete multi-diagram `.ad` documents (including `h1()`..`h4()`, `p()`, titles, captions, and theme backgrounds) as crisp A4 PDFs.
- **Figure Titles & Captions (`figcaption`)**:
  - Fixed `title "..."` and `caption "..."` rendering in both single-diagram and multi-diagram `.ad` previews (`<figcaption>`) as well as `renderAd()` HTML output.
- **Per-Canvas Individual Export & Inspect Modal**:
  - Every diagram card in the multi-diagram preview now exposes its own **`SVG ↓`**, **`PNG ↓`**, **`Copy`**, and **`Inspect`** buttons right on the canvas card to export individual high-DPI PNGs (`<name>-figN.png`) or standalone SVGs (`<name>-figN.svg`) cleanly.
  - Upgraded Command Palette `Export SVG` / `Export PNG` with a quick picker (plus one-click **Export all figures as separate SVGs**) on multi-diagram files.
- **Python-Style Function IntelliSense & Expanded `.ad` Snippets**:
  - Upgraded completions in `.ad` files to insert `vscode.SnippetString` tabstops (`${1:placeholder}` + enum choices) and automatically trigger live parameter signature help when completing any primitive function (`heart`, `spring`, `resistor`, `violinPlot`, etc.).
  - Added `h1`..`h4`, `p`, `ad-notebook`, `ad-bio-heart`, `ad-bio-anatomy`, and `ad-data-violin` templates (`165` snippets in [aksha-diagrams.json](snippets/aksha-diagrams.json)).
- **Aksha Studio Icons Theme & Compact Bundle (`~9.9 MB`)**:
  - Renamed icon theme to **Aksha Studio Icons**, powered by official SVGs from [techicons.dev](https://techicons.dev/) across 40+ programming languages & tools (GitHub, Python, Node.js, Go, TypeScript, React, JavaScript, HTML5, CSS3, Sass, C/C++/C#, Java, Rust, PHP, Ruby, Swift, Kotlin, Dart, Scala, R, Lua, GraphQL, Docker, Vue/Svelte/Astro, Markdown, `README.md`, YAML, JSON, XML, Bash, VS Code, PostgreSQL/SQL), plus dedicated `.env`, `node_modules`, `.github`, and Python `env`/`venv` folder icons while keeping `.ad` / `.aksha` mapped to Aksha's custom vector icon (`aksha-ad.svg`).
  - Reduced the minified extension bundle size from `19.38 MB` to `~9.9 MB` via lossless lazy RFC-1951 anatomy pack compression & production minification.

## [1.0.0] - 2026-12-11

### Initial Release Highlights

- **`.ad` Language Support & Grammars**:
  - Full `.ad` language registration (`aksha`), TextMate syntax highlighting (`source.ad`), bracket/quote auto-closing, indentation rules, and code folding.
  - Fenced ```` ```ad ```` Markdown syntax injection (`markdown.ad.codeblock`).
  - **Aksha Diagrams Icons** file icon theme featuring dedicated light/dark vector `.ad` file icons.

- **IntelliSense, Diagnostics & Authoring**:
  - Context-aware autocomplete across directives (`domain`, `size`, `canvas`, `viewBox`, `theme`, `padding`, `title`, `direction`), enum values, and all domain primitives & named parameters.
  - Live hover documentation, parameter signature help, semantic validation diagnostics (`UNKNOWN_COMMAND`, `UNKNOWN_PARAMETER`, `INVALID_ENUM_VALUE`, `MULTIPLE_FULL_CANVAS`), and fuzzy quick-fix code actions.
  - Ready-to-use snippets across Physics, Chemistry, Mathematics, Biology & Human Anatomy, Data Visualization, Geology, and Software Architecture (`aksha-diagrams.insertTemplate`).

- **Live Interactive Preview & Exporting**:
  - Dedicated preview & side-by-side preview (`aksha-diagrams.openPreview`, `aksha-diagrams.openPreviewToSide`, `aksha-diagrams.refreshPreview`).
  - Zoom in/out, mouse-wheel zoom, drag-to-pan, fit-to-screen, `100%` reset, fullscreen toggle, and instant theme switching (`default`, `light`, `dark`, `blueprint`, `paper`).
  - Clickable diagnostic line links synced directly to editor lines.
  - High-DPI **PNG export** (`aksha-diagrams.exportPng`) and clean standalone **SVG export** (`aksha-diagrams.exportSvg`).

- **Human Anatomy & Biology Atlas Interactivity**:
  - Supports all 12 human body systems (Skeletal, Muscular, Digestive, Urinary, Reproductive, Nervous, Cardiovascular, Respiratory, Endocrine, Lymphatic/Immune, Integumentary, Sensory Organs), plus botany, cytology, and EMBL-EBI organ anatomograms.
  - Interactive structure inspector HUD (click/hover structure names, Latin *Terminologia Anatomica*, layers, and descriptions) plus **Labels: On/Off** self-study quiz toggle inside the Webview.

- **Statistical Charts, Scientific Domains & Software Architecture**:
  - **Data Visualization**: Bar/grouped/stacked charts, smooth/area/stacked area line charts, histograms + Gaussian KDE, ridgelines, violin/box/swarm plots, scatter + OLS regression, bubble plots, heatmaps (`diverging`, `sequential`, `viridis`, `plasma`), pie/donut, polar radar, ROC/AUC, forest plots, stem, stairs, fill-between ribbons, error-bar point plots, ECDF, hexbin/hist2d, event raster, jointplot, contour/contourf, unstructured triplot, and isometric 3D plots.
  - **PCMB + Geo + Arch**: Physics mechanics/circuits/optics/quantum/spacetime; Chemistry SMILES & reactions; Mathematics plots/integrals/vectors/surfaces; Geology strata/faults/contours; ELK-routed Software Architecture & Sequence/Automata diagrams.

- **Markdown & HTML Preview Integration**:
  - Built-in VS Code Markdown Preview plugin (`aksha-diagrams/markdown-it` + print-safe CSS floats & captions).
  - Standalone `.html` preview command (`aksha-diagrams.previewHtml`) transforming `<pre class="language-ad">` and `<code class="language-ad">` blocks.
