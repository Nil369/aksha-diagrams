---
title: DSL Syntax & Parser
description: How parseAdScript tokenizes directives, positional/keyword arguments, points, and nested groups.
---

`parseAdScript(script)` is a forgiving, line-based DSL parser designed for humans writing diagrams inside Markdown fences.

## Flexible Calling Styles

Every command supports **function-call**, **space-separated**, and **mixed positional + keyword** syntax:

```ad {2-4} title="calling-styles.ad"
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
