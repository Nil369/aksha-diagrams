---
title: Core Primitives
description: Fundamental vector primitives available across all diagram domains.
---

All core primitives work inside every ```` ```ad ```` block regardless of `domain`, as well as directly on `AkshaDiagram`.

## `rect`

Draws a rectangle with optional rounded corners and centered label.

- **DSL**: `rect(x, y, width, height, label?, rx?, ry?, fill?, stroke?, strokeWidth?, dash?, opacity?)`
- **Example**: `rect(40, 40, 140, 64, rx=8, label="Buffer")`

## `circle` & `ellipse`

- **DSL**: `circle(cx, cy, r, label?, fill?, stroke?, strokeWidth?, dash?, opacity?)`
- **DSL**: `ellipse(cx, cy, rx, ry, label?, fill?, stroke?, strokeWidth?, dash?, opacity?)`

## `line` & `arrow`

- **DSL (`line`)**: `line(x1, y1, x2, y2, stroke?, strokeWidth?, dash?, opacity?)` or `line(from=[x1,y1], to=[x2,y2])`
- **DSL (`arrow`)**: `arrow(from=[x1,y1], to=[x2,y2], label?, double=false, headSize=7, labelOffset=14, stroke?, dash?)`

```ad title="arrows.ad"
arrow([40, 100], [240, 100], label="$v_0$", stroke="#2563eb")
arrow([40, 160], [240, 160], label="Bidirectional", double=true)
```

## `path`

Draws an arbitrary SVG path `d` string:

- **DSL**: `path("M 20 80 Q 120 10 220 80", stroke="#7c3aed", strokeWidth=2.5)`

## `text`

Draws crisp SVG `<text>`—or automatically upgrades `$...$` strings into MathJax vector `<path>`s:

- **DSL**: `text(x, y, text, size?, anchor="start|middle|end", color?, weight?, italic=false, mono=false, rotate?)`

## `math`

Compiles LaTeX expressions directly to inline SVG `<path>` elements via `mathjax-full` (`fontCache: 'none'`), avoiding `<foreignObject>` so HTML-to-PDF engines render equations crisply.

- **DSL**: `math(x, y, tex, size=16, scale=1, color?, anchor="middle", display=false)`
- **Example**: `math(300, 80, "\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}", size=20)`

## `group`

Wraps child commands in a `<g transform="...">` container:

- **DSL**: `group(id?, x?, y?, rotate?, scale?, opacity?, transform?, class?) { ... }`

## Fallback & Custom SVG Pipeline

When specialized illustrations are absent or custom vector artwork is required, `AkshaDiagram` provides three resilient helpers:

- **`customSvg`**
  - **DSL**: `customSvg("<svg>...</svg>", remapTheme=true, grid=false, frame=false, title?)`
  - **TS**: `diagram.customSvg(svgMarkup, opts?)`
- **`embedPath`**
  - **DSL**: `embedPath("M 0 0 L 100 100", fill?, stroke?, grid=false, title?)`
  - **TS**: `diagram.embedPath(pathOrLayers, opts?)`
- **`schematicFallback`**
  - **DSL**: `schematicFallback("Sub-structure Name", direction="RIGHT", title?)`
  - **TS**: `diagram.schematicFallback({ topic, nodes, edges, direction })` (routed via `elkjs`)
