---
title: DSL Syntax & Parser
description: What DSL (Domain-Specific Language) means in aksha-diagrams and how parseAdScript tokenizes directives, arguments, points, and nested groups.
---

## What Does "DSL" Stand For?

**DSL** stands for **Domain-Specific Language**—a compact, readable mini-language tailored specifically to one problem domain rather than general-purpose programming.

In `aksha-diagrams`, the **Aksha Diagram DSL** lets you describe complex Physics, Chemistry, Math, Biology, Data Visualization, Geology, and Architecture illustrations in a few plain-text lines inside ```` ```ad ```` Markdown code blocks instead of hand-writing hundreds of lines of verbose `<svg>`, `<path>`, `<defs>`, and coordinate math:

| Approach | Example | Best For |
| --- | --- | --- |
| **Raw SVG XML** | `<path d="M40 120 L55 108..." marker-end="url(#arrow)" />` | Low-level vector graphics tools |
| **Aksha DSL** *(Domain-Specific Language)* | `spring(from=[40, 120], to=[210, 120], coils=9, label="$k$")` | Markdown docs, notes, AI/LLM generation, quick editing |
| **Programmatic TypeScript API** | `diagram.spring([40, 120], [210, 120], 9, { label: '$k$' })` | Dynamic app state, React components, custom build scripts |

`parseAdScript(script)` is a forgiving, line-based DSL parser designed for humans (and LLMs) writing diagrams inside Markdown fences. Want to experiment interactively? Try the [Interactive Mini Playground & PDF Export](/examples/playground/).

## Flexible Calling Styles

Every command supports **function-call**, **space-separated**, and **mixed positional + keyword** syntax:

```ad title="calling-styles.ad"
# All three forms are equivalent:
spring(from=[40, 120], to=[180, 120], coils=8, label="$k$")
spring([40, 120], [180, 120], 8, label="$k$")
spring 40,120 180,120 8 label="$k$"
```

## Directives

Top-level directives configure the canvas before rendering commands:

| Directive | Examples | Default |
| --- | --- | --- |
| `domain` | `domain physics`, `domain="chem"` | Auto-inferred from commands |
| `size` / `canvas` | `size 600 380`, `canvas 520, 300` | `600 380` |
| `viewBox` | `viewBox 0 0 640 360` | `0 0 600 380` |
| `theme` | `theme blueprint`, `theme="dark"` | `default` |
| `padding` | `padding 32` | `24` |
| `title` | `title "Harmonic Oscillator"` | omitted |
| `direction` | `direction RIGHT`, `direction DOWN` | `RIGHT` (used by `arch`) |

## Comments & Value Types

- **Comments**: `# ...` or `// ...` (when preceded by whitespace or at start of line; safe inside `"#ef4444"` hex colors!)
- **Strings**: Double `"..."` or single `'...'` quotes (supports `\"`, `\'`, `\\`, `\n`)
- **Points & Ranges**: `[x, y]`, `(x, y)`, or shorthand `x,y` (e.g. `40,120`)
- **Numbers & Booleans**: `42`, `-0.25`, `1e-3`, `true`, `false`
- **Inline Math**: Any label wrapped in `$...$` (e.g., `label="$F = ma$"`) is automatically routed through MathJax SVG `<path>` rendering.

## Nested Groups

Use `group(...) { ... }` or `group ...` terminated by `end` or `}`:

```ad {1} title="nested-group.ad"
group(x=120, y=80, rotate=15) {
  rect(0, 0, 100, 50, label="Rotated")
  circle(50, 25, 8)
}
```

## Programmatic Parsing

```ts {3} title="parse.ts"
import { parseAdScript } from 'aksha-diagrams';

const ast = parseAdScript(`
  domain math
  axes(x=[-4, 4], y=[-2, 2])
  plot("sin(x)")
`);
```
