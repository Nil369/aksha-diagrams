---
title: Programmatic TypeScript API
description: Build diagrams fluently in TypeScript using AkshaDiagram or functional domain helpers.
---

In addition to compiling Markdown/DSL strings, you can construct diagrams programmatically with full TypeScript autocomplete via `AkshaDiagram`.

## Creating a Diagram

### Async (Recommended — Browser & Node.js + ELK Layout)

```ts {3, 16-22} title="fluent-math.ts"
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
    caption: 'Fig 2: Tangent slope at x = 1',
  },
});

diagram
  .axes({ x: [-3, 3], y: [-1, 6], grid: true, xLabel: 'x', yLabel: 'y' })
  .area('x^2', 0, 2, { color: '#3b82f6', opacity: 0.2 })
  .plot('x^2', { label: '$f(x) = x^2$', color: '#2563eb' })
  .tangent('x^2', 1, { label: 'Slope = 2' });

const result = await diagram.render();
```

### Synchronous (`new AkshaDiagram()` + `renderSync()`)

In browser contexts or Node.js (with `svgdom` loaded), you can construct synchronously:

```ts {3, 16-22} title="fluent-math.ts"
import { AkshaDiagram } from 'aksha-diagrams';

const diagram = new AkshaDiagram({ width: 480, height: 240, domain: 'physics' });
diagram.wall(30, 40, 140).spring([30, 110], [180, 110], 8).mass(180, 86, 60, 48, { label: '$m$' });

const { svg, html } = diagram.renderSync();
```

## Available Fluent Methods on `AkshaDiagram`

- **Core**: `.rect()`, `.circle()`, `.ellipse()`, `.line()`, `.path()`, `.polygon()`, `.arrow()`, `.text()`, `.math()`, `.smartText()`, `.group()`, `.pushGroup()`, `.popGroup()`
- **Physics & Semiconductors**: `.wall()`, `.spring()`, `.mass()`, `.box()`, `.pulley()`, `.incline()`, `.vector()`, `.resistor()`, `.capacitor()`, `.battery()`, `.inductor()`, `.diode()`, `.transistor()`, `.logicGate()`, `.lens()`, `.pendulum()`
- **Mathematics**: `.axes()`, `.plot()`, `.area()`, `.tangent()`, `.triangle()`, `.angleArc()`, `.venn()`, `.numberLine()`, `.conic()`
- **Chemistry**: `.molecule()`, `.reactionArrow()`, `.electronArrow()`, `.orbital()`, `.energyDiagram()`, `.titrationCurve()`
- **Biology**: `.bilayer()`, `.dna()`, `.pathwayNode()`, `.pathwayEdge()`, `.heart()`, `.respiratory()`, `.digestive()`, `.brain()`, `.reproductive()`, `.skeletal()`, `.muscular()`, `.lymphatic()`, `.plant()`
- **Data Visualization**: `.barChart()`, `.lineChart()`, `.histogram()`, `.heatmap()`, `.pieChart()`, `.bubblePlot()`, `.flowSteps()`, `.compareCards()`, `.perspective()`, `.textureSphere()`
- **Geology**: `.strata()`, `.fault()`, `.earthLayers()`, `.geoBlock()`, `.contourMap()`
- **Architecture**: `.direction()`, `.node()`, `.edge()`
- **Output**: `.toSvg()`, `.render()`, `.renderSync()`, `.toResult()`

## Exporting Standalone Helpers

Every domain function is also exported standalone (e.g. `drawSpring`, `drawAxes`, `drawMolecule`, `drawBilayer`, `registerArchNode`) for tree-shakable functional composition.
