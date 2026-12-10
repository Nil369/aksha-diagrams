# Changelog

All notable features in the initial **v1.0.0** release of the **Aksha Diagrams** VS Code extension are documented below.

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
