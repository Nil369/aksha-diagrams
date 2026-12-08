---
title: Data Visualization & Explanatory Charts
description: Grouped/stacked bar charts, correlation heatmaps, stacked area plots, histograms, workflow pipelines, comparison cards, perspective, and 3D texture spheres.
---

Use `domain data` inside ```` ```ad ```` fences or `domain: 'data'` in `AkshaDiagram` to generate publication-grade charts and visual study-guide illustrations.

## Grouped & Stacked Bar Charts

````markdown {1, 4-7} title="grouped-bar-chart.md"
```ad center width="85%" caption="Fig 1: Quarterly Product Sales"
domain data
size 600 340
series("Product A", [50, 45, 62, 45])
series("Product B", [65, 37, 53, 53])
series("Product C", [74, 31, 51, 70])
barChart(categories=["Q1", "Q2", "Q3", "Q4"], title="Grouped Bar Chart", yLabel="Sales (units)")
```
````

Add `stacked=true` to `barChart(...)` for stacked vertical bars.

## Correlation & Sequential Heatmaps

````markdown {1, 4} title="correlation-heatmap.md"
```ad center width="85%" caption="Fig 2: Correlation Heatmap"
domain data
size 580 380
heatmap(matrix=[[1.0,0.6,0.4,0.5,-0.2],[0.6,1.0,0.8,0.7,-0.5],[0.4,0.8,1.0,0.2,0.1],[0.5,0.7,0.2,1.0,-0.6],[-0.2,-0.5,0.1,-0.6,1.0]], rows=["Age","Income","Spend","Savings","Debt"], cols=["Age","Income","Spend","Savings","Debt"], title="Correlation Heatmap", scaleLabel="Correlation")
```
````

- `palette`: `"diverging"` (default, blue–cream–crimson) or `"sequential"` (light–navy blue)
- `values`: `true | false` to toggle numeric annotations inside cells
- `min`, `max`: optional scale clamp values

## Line, Area & Stacked Area Charts

````markdown {1, 7} title="stacked-area.md"
```ad center width="85%" caption="Fig 3: Stacked Area Chart"
domain data
size 600 320
series("Product A", [18, 24, 16, 22, 11, 20, 16, 23])
series("Product B", [17, 11, 21, 20, 11, 12, 15, 20])
series("Product C", [20, 10, 14, 24, 21, 10, 20, 22])
stackedArea(x=[1,2,3,4,5,6,7,8], title="Stacked area: top edge = total", xLabel="Quarter", yLabel="Revenue")
```
````

Use `lineChart(x=[...], area=false)` for multi-series KPI trend lines, or `histogram(counts=[...], title="...")` for bin distributions.

## Explanatory Diagrams (`flowSteps`, `compareCards`, `perspective`, `textureSphere`)

````markdown {4, 11} title="explanatory-diagrams.md"
```ad center width="88%" caption="Fig 4: Exploratory Data Analysis Pipeline"
domain data
size 640 160
flowSteps(["Load & inspect data", "Plot distributions", "Spot outliers", "Form hypotheses"])
```

```ad center width="88%" caption="Fig 5: SVG vs HTML5 Canvas"
domain data
size 620 240
compareCards(leftTitle="SVG", leftSub="DOM elements (retained mode)", leftBullets=["+ Scales cleanly", "+ CSS / events per shape", "- Slow with 10k+ shapes"], rightTitle="Canvas", rightSub="Pixels by script (immediate mode)", rightBullets=["+ Very fast for big data", "+ Good for animation", "- No per-shape events"])
```
````

```ad {2-3} title="3d-illustration.ad"
domain data
perspective(horizonY=68, count=3, label="Vanishing point")
textureSphere(label="3-D textured sphere", showSourceGrid=true)
```
