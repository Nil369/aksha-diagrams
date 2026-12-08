<p align="center">
  <img src="./assets/aksha-diagrams-banner.svg" alt="aksha-diagrams banner" width="100%" />
</p>

# aksha-diagrams

Zero-config TypeScript library generating publication-quality vector SVG diagrams across **Physics, Chemistry, Mathematics, Biology (PCMB)**, **Data Visualization**, **Geology**, and **Software Engineering** using short ```` ```ad ```` Markdown fences or a fluent TypeScript API.

Designed for seamless integration into React Markdown editors (like [Aksha MD Editor](https://aksha-md-editor-docs.akashhalder.in/)), static docs (Astro, MDX, Docusaurus), standalone browser scripts, and HTML-to-PDF engines.

## Features

- **5 Entry Points**:
  - `aksha-diagrams` — Core programmatic (`new AkshaDiagram()`) & DSL-to-SVG compiler (`renderAd`, `renderAdSync`)
  - `aksha-diagrams/remark` — Unified / Remark plugin (`remarkAkshaDiagrams`)
  - `aksha-diagrams/markdown-it` — Markdown-it plugin (`markdownItAkshaDiagrams`)
  - `aksha-diagrams/auto` — Standalone browser CDN IIFE (`dist/auto.global.js`) auto-rendering `<code class="language-ad">`
  - `aksha-diagrams/styles.css` — Print-safe, responsive text-wrapping layout & Light/Dark theme CSS
- **Isomorphic SVG DOM**: Uses native `window.document` in the browser and dynamically loads `svgdom` in Node.js.
- **PDF-Safe Output**: Pure inline SVG `<path>` equations via MathJax (no `<foreignObject>`), deterministic FNV-1a hashed `<defs>` IDs, responsive `viewBox`, and `break-inside: avoid` print rules.
- **Text-Wrapping Fence Syntax**:
  - ```` ```ad right width="45%" caption="Fig 1: Harmonic Oscillator" ````
  - ```` ```ad left width="280px" ````
  - ```` ```ad center theme="blueprint" ````

## Installation

```bash
npm install aksha-diagrams
```

## Diagram Examples Across Domains

### Physics, Math, Chemistry, Biology & Software Architecture

````bash
```ad right width="45%" caption="Fig 1: Harmonic Oscillator"
domain physics
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx$", color="#ef4444")
```
````

### Data Visualization, Charts & Explanatory Diagrams (`domain data`)

````bash
```ad center width="85%" caption="Fig 2: Grouped Quarterly Bar Chart"
domain data
size 600 340
series("Product A", [50, 45, 62, 45])
series("Product B", [65, 37, 53, 53])
series("Product C", [74, 31, 51, 70])
barChart(categories=["Q1", "Q2", "Q3", "Q4"], title="Grouped Bar Chart", yLabel="Sales (units)")
```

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

Also includes `histogram(...)`, `lineChart(...)`, `flowSteps(...)`, `perspective(...)`, and `textureSphere(...)`.

### Geological & Earth Science Diagrams (`domain geo`)

````markdown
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

Also supports `fault(type="reverse" | "strike-slip")`, `geoBlock(..., intrusion=true)`, and `contourMap(...)`.

## Programmatic Usage & Integrations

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

```html
<link rel="stylesheet" href="node_modules/aksha-diagrams/dist/styles.css" />
<script src="node_modules/aksha-diagrams/dist/auto.global.js"></script>
```

## Contributing & Community

Contributions are warmly welcome! Whether you want to add new scientific primitives (e.g. thermodynamics, crystallography, UML, astrophysics), improve layout algorithms, or report bugs:

1. Fork the repository and create your feature branch (`git checkout -b feat/new-primitive`)
2. Add tests in `test/` and run `npm test && npm run typecheck`
3. Open a Pull Request describing your additions

If `aksha-diagrams` helps your docs, papers, or Markdown editor, **please give the repository a star** to support continued development!

## License

Released under the [MIT License](./LICENSE).
