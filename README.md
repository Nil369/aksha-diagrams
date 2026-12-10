<p align="center">
  <img src="./assets/aksha-diagrams-banner.svg" alt="aksha-diagrams banner" width="100%" />
</p>

<h1 align="center">aksha-diagrams</h1>

<p align="center">
  <b>Publication-quality SVG diagrams from a few lines of Markdown.</b><br/>
  Physics · Chemistry · Math · Biology · Data Viz · Geology · Software Engineering
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/aksha-diagrams"><img src="https://img.shields.io/npm/v/aksha-diagrams?style=flat-square&logo=npm&color=CB3837" alt="npm version" /></a>
  <a href="https://aksha-diagrams.akashhalder.in/"><img src="https://img.shields.io/badge/docs-online-blue?style=flat-square&logo=readthedocs&logoColor=white" alt="docs" /></a>
  <a href="https://akashhalder.in/portfolio"><img src="https://img.shields.io/badge/portfolio-akashhalder.in-purple?style=flat-square&logo=googlechrome&logoColor=white" alt="Portfolio" /></a>
</p>

<p align="center">
  <a href="#-installation">Installation</a> ·
  <a href="#-quick-start">Quick Start</a> ·
  <a href="#-diagram-gallery">Gallery</a> ·
  <a href="#-integrations">Integrations</a>
</p>

<br/>

## ✨ Overview

**aksha-diagrams** is a zero-config JavaScript / TypeScript library that turns short ` ```ad ` Markdown fences, or a fluent TypeScript API, into clean, print-ready vector SVG.

It is designed to drop into React Markdown editors (like [Aksha MD Editor](https://aksha-md-editor-docs.akashhalder.in/)), static docs (Astro, MDX, Docusaurus), plain browser pages, and HTML-to-PDF pipelines.

## 🚀 Features

- 🧩 **5 entry points:** compiler, Remark plugin, markdown-it plugin, CDN auto-renderer, stylesheet

- 🔬 **7 domains:** physics, chemistry, math, biology, data viz, geology, software engineering

- 🌐 **Works everywhere:** native DOM in browsers, `svgdom` in Node.js

- 🖨️ **PDF-safe output:** inline SVG paths, no `<foreignObject>`, print-friendly CSS

- 📐 **Flexible layout:** float diagrams left, right, or center with custom width, caption, and theme

- 🌗 **Light / Dark themes:** responsive and print-safe

---

<br/>

## 📦 Installation

```bash
> npm install aksha-diagrams
```

```bash
# or
> pnpm add aksha-diagrams
> yarn add aksha-diagrams
```

## ⚡ Quick Start

Write an `ad` fence in any Markdown file:

````bash
```ad right width="45%" caption="Fig 1: Harmonic Oscillator"
domain physics
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx$", color="#ef4444")
```
````

### Fence options

The info string after ` ```ad ` controls placement and styling:

````bash
```ad right width="45%" caption="Fig 1: Harmonic Oscillator"
```ad left width="280px"
```ad center theme="blueprint"
````

| Option | Values | Description |
|---|---|---|
| alignment | `left` · `right` · `center` | Text-wrapping float position |
| `width` | `"45%"`, `"280px"`, … | Diagram width |
| `caption` | any string | Figure caption |
| `theme` | e.g. `"blueprint"` | Visual theme |

---


## 📖 Documentation & Quick API Reference

Full interactive documentation, textbook examples, and the live Markdown playground are hosted at **[https://aksha-diagrams.akashhalder.in/](https://aksha-diagrams.akashhalder.in/)**

| Domain / API | Key DSL Commands | TypeScript Methods | Docs Link |
|---|---|---|---|
| **DSL & Core** | `group`, `rect`, `circle`, `ellipse`, `line`, `arrow`, `path`, `text`, `math` | `.rect()`, `.circle()`, `.arrow()`, `.math()`, `.group()` | [DSL Syntax](https://aksha-diagrams.akashhalder.in/api/dsl-syntax/) · [Core Primitives](https://aksha-diagrams.akashhalder.in/api/core-primitives/) |
| **Physics & Semiconductors** | `wall`, `spring`, `mass`, `pulley`, `incline`, `vector`, `resistor`, `capacitor`, `battery`, `inductor`, `diode`, `transistor`, `logicGate`, `lens`, `pendulum` | `.spring()`, `.resistor()`, `.diode()`, `.transistor()`, `.logicGate()`, `.lens()` | [Physics Docs](https://aksha-diagrams.akashhalder.in/domains/physics/) · [API Ref](https://aksha-diagrams.akashhalder.in/api/domains-reference/#2-physics--semiconductors-domain-physics--domain-semiconductors) |
| **Mathematics** | `axes`, `plot`, `area`, `tangent`, `triangle`, `angleArc`, `venn`, `numberLine`, `conic` | `.axes()`, `.plot()`, `.area()`, `.venn()`, `.numberLine()`, `.conic()` | [Math Docs](https://aksha-diagrams.akashhalder.in/domains/math/) · [API Ref](https://aksha-diagrams.akashhalder.in/api/domains-reference/#3-mathematics-domain-math) |
| **Chemistry** | `molecule` (SMILES), `reactionArrow`, `electronArrow`, `orbital`, `energyDiagram`, `titrationCurve` | `.molecule()`, `.orbital()`, `.energyDiagram()`, `.titrationCurve()` | [Chemistry Docs](https://aksha-diagrams.akashhalder.in/domains/chemistry/) · [API Ref](https://aksha-diagrams.akashhalder.in/api/domains-reference/#4-chemistry-domain-chem) |
| **Biology** | `bilayer`, `dna`, `pathwayNode`, `pathwayEdge`, `heart`, `respiratory`, `digestive`, `brain`, `reproductive`, `skeletal`, `muscular`, `lymphatic`, `plant` | `.bilayer()`, `.dna()`, `.heart()`, `.brain()`, `.reproductive()`, `.plant()` | [Biology Docs](https://aksha-diagrams.akashhalder.in/domains/biology/) · [API Ref](https://aksha-diagrams.akashhalder.in/api/domains-reference/#5-biology-domain-bio) |
| **Charts & Data Viz** | `series`, `barChart`, `lineChart`, `stackedArea`, `histogram`, `heatmap`, `pieChart`, `donutChart`, `bubblePlot`, `flowSteps`, `compareCards`, `perspective`, `textureSphere` | `.barChart()`, `.lineChart()`, `.heatmap()`, `.pieChart()`, `.bubblePlot()` | [Charts Docs](https://aksha-diagrams.akashhalder.in/charts/bar-charts/) · [API Ref](https://aksha-diagrams.akashhalder.in/api/domains-reference/#6-data-visualization--charts-domain-data) |
| **Geology** | `layer`, `strata`, `fault`, `earthLayers`, `geoBlock`, `contourMap` | `.strata()`, `.fault()`, `.earthLayers()`, `.geoBlock()` | [Geology Docs](https://aksha-diagrams.akashhalder.in/domains/geology/) · [API Ref](https://aksha-diagrams.akashhalder.in/api/domains-reference/#7-geology--earth-sciences-domain-geo) |
| **Architecture** | `direction`, `node`, `edge` (ELK orthogonal auto-layout) | `.direction()`, `.node()`, `.edge()` | [Architecture Docs](https://aksha-diagrams.akashhalder.in/domains/architecture/) · [API Ref](https://aksha-diagrams.akashhalder.in/api/domains-reference/#8-software-engineering--architecture-domain-arch) |
| **Programmatic TS** | Fluent builder & `renderAd` / `renderAdSync` | `AkshaDiagram.create(...)`, `.render()`, `.toSvg()` | [Programmatic API](https://aksha-diagrams.akashhalder.in/api/programmatic-api/) · [Complete Domain API](https://aksha-diagrams.akashhalder.in/api/domains-reference/) |

---

## 🖼️ Diagram Gallery

### 🧪 Physics, Chemistry, Math & Biology

Use `domain physics` (and siblings) for science primitives such as `wall`, `spring`, `mass` and `vector`, with LaTeX labels rendered to inline SVG paths.

````bash
```ad right width="45%" caption="Fig 1: Harmonic Oscillator"
domain physics
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx$", color="#ef4444")
```
````

### 📊 Data Visualization (`domain data`)

Charts, heatmaps, comparison cards and workflow pipelines.

````bash
```ad center width="85%" caption="Fig 2: Grouped Quarterly Bar Chart"
domain data
size 600 340
series("Product A", [50, 45, 62, 45])
series("Product B", [65, 37, 53, 53])
series("Product C", [74, 31, 51, 70])
barChart(categories=["Q1", "Q2", "Q3", "Q4"], title="Grouped Bar Chart", yLabel="Sales (units)")
```
````

<details>
<summary><b>More data examples: heatmap, stacked area, comparison cards</b></summary>

````bash
```ad center width="85%" caption="Fig 3: Correlation Matrix Heatmap"
domain data
size 580 380
heatmap(matrix=[[1.0,0.6,0.4,0.5,-0.2],[0.6,1.0,0.8,0.7,-0.5],[0.4,0.8,1.0,0.2,0.1],[0.5,0.7,0.2,1.0,-0.6],[-0.2,-0.5,0.1,-0.6,1.0]], rows=["Age","Income","Spend","Savings","Debt"], cols=["Age","Income","Spend","Savings","Debt"], title="Correlation Heatmap", scaleLabel="Correlation")
```

```ad center width="85%" caption="Fig 4: Stacked Area & Workflow Pipeline"
domain data
size 600 320
series("Product A", [18, 24, 16, 22, 11, 20, 16, 23])
series("Product B", [17, 11, 21, 20, 11, 12, 15, 20])
series("Product C", [20, 10, 14, 24, 21, 10, 20, 22])
stackedArea(x=[1,2,3,4,5,6,7,8], title="Stacked Area: Top Edge = Total", xLabel="Quarter", yLabel="Revenue")
```

```ad center width="88%" caption="Fig 5: SVG vs Canvas Comparison & Pipeline"
domain data
size 620 260
compareCards(leftTitle="SVG", leftSub="DOM elements (retained mode)", leftBullets=["+ Scales cleanly", "+ CSS / events per shape", "- Slow with 10k+ shapes"], rightTitle="Canvas", rightSub="Pixels by script (immediate mode)", rightBullets=["+ Very fast for big data", "+ Good for animation", "- No per-shape events"])
```
````

</details>

Also available: `histogram(...)`, `lineChart(...)`, `flowSteps(...)`, `perspective(...)` and `textureSphere(...)`.

### 🌍 Geology & Earth Science (`domain geo`)

Stratigraphic cross-sections, faults, Earth interior and 3D blocks.

````bash
```ad center width="85%" caption="Fig 6: Folded Stratigraphic Cross-Section"
domain geo
size 620 320
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.3)
layer("Limestone", lithology="limestone", thickness=1.4)
layer("Shale", lithology="shale", thickness=1.2)
layer("Conglomerate", lithology="conglomerate", thickness=1.2)
strata(foldAmplitude=16, foldFrequency=1.8, title="Folded Sedimentary Strata")
```
````

<details>
<summary><b>More geology examples: faults and Earth interior</b></summary>

````bash
```ad right width="48%" caption="Fig 7: Normal Fault Block"
domain geo
size 540 320
fault(type="normal", throw=28, label="Normal Faulting")
```

```ad center width="80%" caption="Fig 8: Earth Interior & 3D Intrusion Block"
domain geo
size 600 320
earthLayers(title="Earth Cross-Section")
```
````

</details>

Also supports `fault(type="reverse" | "strike-slip")`, `geoBlock(..., intrusion=true)` and `contourMap(...)`.

## 🔌 Integrations

### Markdown-it

```ts
import MarkdownIt from 'markdown-it';
import { markdownItAkshaDiagrams } from 'aksha-diagrams/markdown-it';
import 'aksha-diagrams/styles.css';

const md = new MarkdownIt().use(markdownItAkshaDiagrams);
const html = md.render(markdownSource);
```

### Unified / Remark (`react-markdown`, Astro, MDX)

```ts
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { remarkAkshaDiagrams } from 'aksha-diagrams/remark';

const file = await unified()
  .use(remarkParse)
  .use(remarkAkshaDiagrams)
  .use(remarkRehype)
  .use(rehypeStringify)
  .process(markdownSource);
```

### Programmatic TypeScript API

```ts
import { AkshaDiagram } from 'aksha-diagrams';

const diagram = await AkshaDiagram.create({ width: 520, height: 260, domain: 'physics' });

diagram
  .wall(40, 50, 160)
  .spring([40, 130], [200, 130], 8, { label: '$k$' })
  .mass(200, 100, 72, 60, { label: '$m$' })
  .vector([272, 130], [380, 130], '$F = -kx$');

const { svg, html } = await diagram.render();
```

### Browser CDN Auto-Renderer

Drop-in for plain HTML pages. It auto-renders `<code class="language-ad">` and `<pre class="language-ad">` blocks.

```html
<!-- jsDelivr (recommended) -->
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/aksha-diagrams/dist/styles.css" />
<script src="https://cdn.jsdelivr.net/npm/aksha-diagrams/dist/auto.global.js"></script>
```

```html
<link rel="stylesheet" href="https://unpkg.com/aksha-diagrams/dist/styles.css" />
<script src="https://unpkg.com/aksha-diagrams/dist/auto.global.js"></script>
```

## 🛠️ Developer Ecosystem & `.ad` Language Tooling

Aksha Diagrams includes a complete tooling ecosystem built on a single language specification (`language/specification/`):

- **Official `.ad` Specification & TextMate Grammar:** [`language/`](./language/README.md) (`syntax.md`, JSON schemas, `aksha-diagrams.tmLanguage.json`, and domain snippets).
- **Shared Language Intelligence (`aksha-diagrams/language`):** `parseDiagram`, `validateDiagram`, `renderDiagram`, context-aware completions, hover docs, signature help, and quick-fix code actions.
- **VS Code Extension (`packages/vscode/`):** `.ad` syntax highlighting, custom `.ad` file icons, live zoom/pan SVG preview, SVG export, Markdown preview integration, HTML preview, and VSIX packaging.
- **Browser Editor Integrations (`packages/web-editor/`):** Monaco Editor (Monarch + light/dark themes + completions + diagnostics), CodeMirror 6, Highlight.js, and Prism.js.
- **Language Server (`packages/language-server/`):** Stdio LSP server (`aksha-language-server`) for Neovim, JetBrains IDEs, and other LSP-compatible editors.

## 🤝 Contributing

Contributions are warmly welcome. Whether you want to add new scientific primitives (thermodynamics, crystallography, UML, astrophysics), improve layout algorithms, or report bugs:

1. Fork the repository and create your feature branch: `git checkout -b feat/new-primitive`
2. Add tests in `test/` and run `npm test && npm run typecheck`
3. Open a Pull Request describing your additions

## ⭐ Support

If **aksha-diagrams** helps your docs, papers or Markdown editor, please **give the repository a star**. It supports continued development.

## 📄 License

Released under the [MIT License](./LICENSE).

---

<p align="center">
  Made with ❤️ by <a href="https://akashhalder.in/portfolio">Akash Halder</a>
</p>