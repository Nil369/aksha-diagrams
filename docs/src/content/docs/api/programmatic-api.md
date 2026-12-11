---
title: Programmatic API & Developer Guide
description: Complete TypeScript API, rendering architecture, theme tokens, integrations, custom SVG injection, fallback pipeline, and contributor guide.
---

`aksha-diagrams` provides both a declarative Markdown/DSL syntax and a strongly typed, fluent TypeScript API built around `AkshaDiagram`. Every diagram compiles down to self-contained, XML-valid, `<foreignObject>`-free inline `<svg>` that runs identically in Node.js SSR (`svgdom`) and the browser.

## Architecture & Rendering Pipeline

```text
  DSL String (```ad) ──▶ parseAdScript() ──▶ executeCommand() ──┐
                                                                 ├──▶ Layout / Domain Primitives + elkjs
  Fluent API (diagram.biology / .physics / .semiconductors) ─────┘             │
                                                                               ▼
                                                           Theme Tokens (resolveTheme + FNV-1a <defs> IDs)
                                                                               │
                                                                               ▼
                                                           Pure Inline XML <svg> + Figure <figure> HTML
```

1. **Deterministic DOM & SSR**: In Node.js, `AkshaDiagram.create()` / `renderAd()` initializes `svgdom` automatically (`ensureSvgDocument()`). Sync paths use `new AkshaDiagram()` / `renderAdSync()` once initialized.
2. **Zero `<foreignObject>` Output**: Inline LaTeX (`$...$`) is rendered via `mathjax-full` straight into crisp SVG `<path>` glyphs, making every SVG safe for PDF export, HTML email, and static docs.
3. **Deterministic Scoped IDs**: Gradients, markers, patterns, and embedded `<svg>` defs use `createIdFactory()` (FNV-1a hash) and `scopeSvgIds()` so multiple diagrams on the same page never collide on `url(#...)` references.
4. **Domain Normalization**: `semiconductors` / `electronics` route to `physics`, `biology` routes to `bio`, `chemistry` routes to `chem`, and `maths` / `mathematics` route to `math`.

---

## Creating & Rendering Diagrams

### Async (Recommended — Supports `elkjs` + Node SSR)

```ts
import { AkshaDiagram } from 'aksha-diagrams';

const diagram = await AkshaDiagram.create({
  width: 600,
  height: 360,
  padding: 24,
  domain: 'math',
  theme: 'light',
  title: 'Quadratic Derivative',
  meta: {
    align: 'right',
    width: '48%',
    caption: 'Fig 1: Tangent slope at x = 1',
  },
});

diagram.mathematics
  .axes({ x: [-3, 3], y: [-1, 6], grid: true, xLabel: 'x', yLabel: 'y' })
  .area('x^2', 0, 2, { color: '#3b82f6', opacity: 0.2 })
  .plot('x^2', { label: '$f(x) = x^2$' })
  .tangent('x^2', 1, { label: 'Slope = 2' });

const { svg, html, domain, theme, warnings } = await diagram.render();
```

### Multi-Diagram `.ad` Notebooks (`parseAdDocument`, `renderAdDocument`, `renderAdDocumentHtml`)

```ts
import {
  parseAdDocument,
  renderAdDocument,
  renderAdDocumentSync,
  renderAdDocumentHtml,
  renderAdDocumentHtmlSync,
} from 'aksha-diagrams';

// Splits automatically on `---`, `===`, `h1()`..`h4()`, `p()`, `note()`, or new `domain` headers:
const blocks = parseAdDocument(notebookSource);

// Renders all diagram blocks + prose blocks in document order:
const items = await renderAdDocument(notebookSource);
const { html } = await renderAdDocumentHtml(notebookSource);
```

### Synchronous & Raw DSL Compiler

```ts
import { AkshaDiagram, renderAd, renderAdSync } from 'aksha-diagrams';

// Fluent synchronous build (requires browser DOM or svgdom loaded)
const d = new AkshaDiagram({ width: 520, height: 320, theme: 'blueprint' });
d.semiconductors.mosfet({ type: 'nmos', bias: 'saturation' });
const { svg } = d.renderSync();

// Compile DSL string directly
const res = await renderAd(`
domain bio
size 560 400
heart(chambers=true, highlight=["left-ventricle", "aorta"])
`, { theme: 'paper' });
```

### Configuration Options (`RenderOptions`)

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `width` | `number` | `560` | Canvas width in SVG user units (`px`). |
| `height` | `number` | `360` | Canvas height in SVG user units (`px`). |
| `padding` | `number` | `20` | Inner canvas padding in SVG user units. |
| `domain` | `DiagramDomain` | `'core'` | `'core' \| 'physics' \| 'semiconductors' \| 'math' \| 'chem' \| 'bio' \| 'arch' \| 'data' \| 'geo'` |
| `theme` | `ThemeName \| Partial<ThemeTokens>` | `'default'` | `'default' \| 'light' \| 'dark' \| 'blueprint' \| 'paper'` or partial custom token overrides. |
| `title` | `string` | `undefined` | Accessible `<title>` inside the root `<svg>`. |
| `meta` | `FenceMeta` | `{}` | Figure layout metadata (`align`, `width`, `caption`, `className`). |

---

## Namespaced Domain API (`diagram.<domain>`)

Every new domain primitive is exposed both as a top-level fluent method and inside semantic domain namespaces on `AkshaDiagram`:

### `diagram.biology` (alias `diagram.bio`)
- `.anatomy(system, opts?: AnatomyOptions)` — Unified dispatcher (`'heart'`, `'respiratory'`, `'digestive'`, `'brain'`, `'reproductive'`, `'skeletal'`, `'muscular'`, `'lymphatic'`, `'plant'`, `'cell'`, `'animal-cell'`, `'cell-comparison'`, `'leaf'`, `'flower'`, `'root'`, `'photosynthesis'`, `'neuron'`, `'sarcomere'`, `'action-potential'`, `'nephron'`, EBI organ names like `'kidney'`, or any unknown structure which cleanly falls back to an `elkjs` schematic flow).
- `.anatomogram(organ: AnatomogramOrgan, opts?: AnatomogramOptions)` — Renders EBI anatomogram silhouettes with theme-mapped tokens and region highlights.
- `.heart(opts?: AnatomyOptions)` — `chambers?: boolean`, `view?: 'cross-section' | 'external'`, `highlight?: string[]`, `labels?: AnatomyLabelSpec[]`.
- `.respiratory(opts?)`, `.digestive(opts?)`, `.brain(opts?)` (`view?: 'sagittal' | 'lobes'`), `.reproductive(opts?: ReproductiveOptions)`, `.skeletal(opts?)`, `.muscular(opts?)` (`view?: 'anterior' | 'posterior'`), `.lymphatic(opts?)`
- `.plant(typeOrOpts?, opts?: PlantDiagramOptions)` — Supports `'cell'`, `'animal-cell'`, `'cell-comparison'`, `'leaf'`, `'flower'`, `'root'`, `'photosynthesis'`.
- `.neuron(opts?)`, `.sarcomere(opts?)`, `.actionPotential(opts?)`, `.nephron(opts?)`, `.bilayer(from, to, opts?)`, `.dna(x, y, length, turns, opts?)`, `.pathwayNode(id, label, opts?)`, `.pathwayEdge(from, to, opts?)`.

```ts
diagram.biology.anatomy('heart', {
  chambers: true,
  highlight: ['left-ventricle', 'aorta'],
  labels: [{ target: [260, 118], text: 'Aortic Arch', side: 'right' }],
});
```

### `diagram.semiconductors` (alias `diagram.semi`)
- `.pnJunction(opts?: PnJunctionOptions)` — `{ bias?: 'equilibrium' | 'forward' | 'reverse', title?: string }`
- `.bjt(opts?: BjtCrossSectionOptions)` — `{ type?: 'npn' | 'pnp', bias?: 'active' | 'saturation' | 'cutoff', title?: string }`
- `.mosfet(opts?: MosfetOptions)` — `{ type?: 'nmos' | 'pmos', bias?: 'cutoff' | 'linear' | 'saturation', title?: string }`
- `.cmosInverter(opts?: CmosInverterOptions)` — `{ vin?: 'low' | 'high', title?: string }`
- `.bandDiagram(opts?: BandDiagramOptions)` — `{ type?: 'pn' | 'mos' | 'hetero' | 'bulk', bias?: 'equilibrium' | 'forward' | 'reverse', title?: string }`
- `.diode(from, to, opts?)`, `.transistor(x, y, opts?)`, `.logicGate(x, y, opts?)`
- `.logicCircuit(opts?: LogicCircuitOptions)` — Builds `elkjs`-routed multi-gate digital circuits (`await diagram.render()`).

### `diagram.physics`
- `.freeBody(opts?: FreeBodyOptions)` — `{ preset?: 'incline' | 'block' | 'hanging' | 'pulley', angleDeg?: number, title?: string }`
- `.rayOptics(opts?: RayOpticsOptions)` — `{ element?: 'convex-lens' | 'concave-lens' | 'concave-mirror' | 'convex-mirror' | 'prism', focalLength?: number, objectDistance?: number, title?: string }`
- `.waveform(opts?: WaveformOptions)` — `{ mode?: 'harmonic' | 'damped' | 'standing' | 'superposition', amplitude?: number, wavelength?: number, title?: string }`
- `.fieldLines(opts?: FieldLinesOptions)` — `{ mode?: 'dipole' | 'parallel-plates' | 'bar-magnet' | 'point-charge', title?: string }`
- `.voltageSource(from, to, opts?)`, `.currentSource(from, to, opts?)`, `.ground(x, y, opts?)`
- `.wall(...)`, `.spring(...)`, `.mass(...)`, `.pulley(...)`, `.incline(...)`, `.vector(...)`, `.resistor(...)`, `.capacitor(...)`, `.battery(...)`, `.inductor(...)`, `.lens(...)`, `.pendulum(...)`, `.feynman(...)`, `.quantumWell(...)`, `.spacetime(...)`.

### `diagram.chemistry` (alias `diagram.chem`)
- `.bohr(opts?: BohrOptions)` — `{ element?: string, atomicNumber?: number, shells?: number[], title?: string }`
- `.hybridization(opts?: HybridizationOptions)` — `{ type?: 'sp' | 'sp2' | 'sp3', molecule?: string, title?: string }`
- `.galvanicCell(opts?: GalvanicCellOptions)` — `{ anodeMetal?: string, cathodeMetal?: string, eCell?: number, title?: string }`
- `.glassware(opts?: GlasswareOptions)` — `{ setup?: 'titration' | 'distillation' | 'beaker' | 'erlenmeyer' | 'round-bottom', title?: string }`
- `.molecule(smiles, x?, y?, scale?, label?, opts?)` — Programmatic 2D structure via `openchemlib` with automatic schematic fallback on invalid SMILES.
- `.orbital(x, y, opts?)`, `.reactionArrow(...)`, `.electronArrow(...)`, `.energyDiagram(...)`, `.titrationCurve(...)`, `.moDiagram(...)`, `.jablonski(...)`, `.phaseDiagram(...)`, `.crystalLattice(...)`.

### `diagram.mathematics` (alias `diagram.maths`)
> Note: `diagram.math(x, y, tex)` remains the top-level LaTeX math glyph primitive for full backward compatibility.
- `.unitCircle(opts?: UnitCircleOptions)` — `{ angleDeg?: number, angleRad?: number, showSpecialAngles?: boolean, showSinCos?: boolean, showTan?: boolean, title?: string }`
- `.riemannSum(fnExpr, from, to, opts?: RiemannSumOptions)` — `{ n?: number, method?: 'left' | 'right' | 'midpoint' | 'trapezoid', showCurve?: boolean, title?: string }`
- `.circleGeometry(opts?: CircleGeometryOptions)` — `{ type?: 'inscribed-angle' | 'tangent-radius' | 'chord-bisector' | 'secant-tangent', radius?: number, title?: string }`
- `.axes3d(opts?: Axes3DOptions)` — `{ extent?: number, grid?: boolean, vectors?: Axes3DVector[], title?: string }`
- `.axes(...)`, `.plot(...)`, `.area(...)`, `.tangent(...)`, `.triangle(...)`, `.angleArc(...)`, `.venn(...)`, `.numberLine(...)`, `.conic(...)`, `.vectorField(...)`, `.surface3d(...)`, `.complexPlane(...)`, `.distribution(...)`, `.commDiagram(...)`.

---

## Theme Tokens & Customization

All built-in themes live in `THEMES` (`'default' | 'light' | 'dark' | 'blueprint' | 'paper'`) and can be inspected or customized via `resolveTheme()`.

```ts
import { THEMES, resolveTheme, renderAd } from 'aksha-diagrams';

const customTheme = resolveTheme({
  ...THEMES.paper,
  accent: '#0f766e',
  secondary: '#b45309',
});

const result = await renderAd(dslSource, { theme: customTheme });
```

Generated `<figure>` wrappers bind `--ad-bg`, `--ad-fg`, `--ad-surface`, `--ad-accent`, `--ad-grid`, and `--ad-muted` CSS variables from `aksha-diagrams/styles.css` so diagrams adapt smoothly to documentation themes.

---

## Markdown, React, Astro & VitePress Integrations

### Remark Plugin (Astro, MDX, Next.js, Docusaurus)

```js
// astro.config.mjs / mdx config
import { remarkAkshaDiagrams } from 'aksha-diagrams/remark';

export default {
  markdown: {
    remarkPlugins: [[remarkAkshaDiagrams, { theme: 'light' }]],
  },
};
```

### Markdown-it Plugin (VitePress, Eleventy, Express)

```ts
import MarkdownIt from 'markdown-it';
import { markdownItAkshaDiagrams } from 'aksha-diagrams/markdown-it';

const md = new MarkdownIt();
md.use(markdownItAkshaDiagrams, { theme: 'light' });
```

### Client Auto-Hydration & React Integration

```ts
// Browser hydration for <code class="language-ad"> blocks
import { renderAll, observeAdBlocks } from 'aksha-diagrams/auto';

await renderAll({ theme: 'light' });
observeAdBlocks({ theme: 'light' });
```

In React/Next.js SSR components, render with `renderAd()` inside a Server Component (or `useEffect` on the client) and inject `result.html` cleanly.

---

## Custom SVG Injection & Graceful Fallback Pipeline

Diagrams never fail silently when a specialized asset is absent or custom vector artwork is needed:

### 1. `.customSvg()` — Wrap External SVGs with Themes, Grid & Callouts

```ts
diagram.customSvg(externalSvgString, {
  remapTheme: true,
  grid: true,
  frame: true,
  title: 'Custom Bio-Sensor Probe',
  labels: [
    { target: [0.5, 0.35], normalized: true, text: 'Sensing Tip ($\\text{Ag/AgCl}$)', side: 'right' },
  ],
});
```

### 2. `.embedPath()` — Theme-Mapped Raw `<path>` Layers

```ts
diagram.embedPath(
  [
    { d: 'M 40 20 L 180 20 L 180 140 Z', regionId: 'prism', label: 'Optical Prism' },
    { d: 'M 20 80 L 110 80', strokeWidth: 3 },
  ],
  {
    highlight: ['prism'],
    grid: true,
    title: 'Custom Vector Layers',
  }
);
```

### 3. `.schematicFallback()` — `elkjs` Node-Edge Fallback

When `diagram.biology.anatomy('pancreatic-islet')` encounters an unknown structure name—or when you call `diagram.schematicFallback()` explicitly—`aksha-diagrams` generates an `elkjs`-routed schematic flow diagram:

```ts
diagram.schematicFallback({
  topic: 'Signal Transduction Cascade',
  direction: 'RIGHT',
  nodes: [
    { id: 'ligand', label: 'Ligand Binding', type: 'client' },
    { id: 'kinase', label: 'MAPK Cascade', type: 'service' },
    { id: 'nucleus', label: 'Gene Transcription', type: 'db' },
  ],
  edges: [
    { from: 'ligand', to: 'kinase', label: 'Phosphorylation' },
    { from: 'kinase', to: 'nucleus', label: 'Translocation' },
  ],
});
await diagram.render();
```

---

## Contributor Guide: Adding New Primitives & Domains

1. **Theme Tokens First**: Never hardcode hex fills/strokes inside domain renderers (`#000`, `#fff`, etc.). Read colors from `d.theme` (`fg`, `bg`, `surface`, `accent`, `secondary`, `danger`, `warning`, `grid`, `muted`) or domain palette helpers such as `getBioPalette(d)` in `src/domains/bioTheme.ts`.
2. **Scoped IDs**: Allocate `<defs>` IDs via `d.nextId('prefix')` or wrap external SVG strings via `scopeSvgIds(markup, (p) => d.nextId(p))` so multiple diagrams on one page have collision-free `url(#...)` references.
3. **Register in 4 Places**:
   - **Renderer implementation**: Export `drawMyPrimitive(d: AkshaDiagram, opts)` and its TypeScript interfaces from `src/domains/<domain>.ts`.
   - **Parser/DSL**: Add the command token to `DOMAIN_HINTS` in `src/core/parser.ts` and handle its DSL arguments in `executeCommand()` inside `src/core/renderer.ts`.
   - **Fluent & Namespace API**: Expose `.myPrimitive()` and its JSDoc inside `src/diagram.ts` and the appropriate namespace interface (`BiologyNamespace`, `PhysicsNamespace`, `ChemistryNamespace`, `MathematicsNamespace`, `SemiconductorsNamespace`).
   - **Verification**: Add unit tests in `test/` checking XML validity, zero `<foreignObject>`, all 4 core themes (`light`, `dark`, `blueprint`, `paper`), `renderAd` async & `renderAdSync` SSR parity, and valid `<defs>` ID references. Run `npm test`, `npm run typecheck`, `npm run build`, and `npm run docs:build`.
