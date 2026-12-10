# Aksha Diagrams (`.ad`) Official Language Specification

**Version:** `1.0.3`  
**File Extension:** `.ad`  
**Language ID:** `aksha` (Markdown fence tags: ```` ```ad ````, ```` ```aksha ````)

---

## 1. Overview

The **Aksha Diagram Language (`.ad`)** is a declarative, line-oriented Domain-Specific Language (DSL) for authoring publication-quality vector SVG diagrams across **Core Primitives**, **Physics & Semiconductors**, **Mathematics**, **Chemistry**, **Biology**, **Software Architecture**, **Data Visualization**, and **Geology**.

`.ad` scripts can live in standalone `.ad` files or inside fenced ```` ```ad ```` blocks in Markdown and HTML documents.

---

## 2. Lexical Structure & Whitespace

- **Line-Oriented Execution:** `.ad` is parsed line by line (`\r\n` and `\r` are normalized to `\n`). Each directive or primitive statement occupies one line, except block containers (`group`) which span multiple lines.
- **Whitespace:** Leading and trailing whitespace on each line is ignored. Spaces or commas separate top-level arguments inside a command. Spaces around `=` in `key = value` pairs are preserved as part of the key-value binding.
- **Case Sensitivity:** Command names and directive names are matched case-insensitively by the compiler (canonical `camelCase` such as `barChart` or `reactionArrow` is recommended). Parameter names are case-sensitive (`xLabel`, `strokeWidth`, etc.). Enum string values and domain aliases are matched according to each command.

### Comments

Line comments start with `#` or `//`, **either at the start of a line or preceded by whitespace**:

```ad
# Full-line hash comment
// Full-line double-slash comment
spring(from=[40, 120], to=[210, 120], color="#ef4444") # Inline comment after whitespace
```

Because a comment delimiter must appear at column 0 or after whitespace, `#` inside hex colors (`"#ef4444"`) and `//` inside URLs or strings are never stripped as comments.

---

## 3. Top-Level Directives (Canvas & Domain)

Top-level directives configure diagram metadata before commands execute:

| Directive | Aliases | Syntax | Default |
| --- | --- | --- | --- |
| `domain` | — | `domain physics` / `domain="chem"` | Auto-inferred from commands, else `core` |
| `size` | `canvas` | `size 600 380` / `canvas(width=520, height=300)` | `600` × `380` |
| `viewBox` | — | `viewBox 0 0 640 360` | Derived from `size` |
| `theme` | — | `theme blueprint` / `theme="dark"` | `default` |
| `padding` | — | `padding 24` / `padding=32` | `24` |
| `title` | — | `title "Harmonic Oscillator"` | Omitted |
| `direction` | — | `direction RIGHT` (`RIGHT` \| `DOWN` \| `LEFT` \| `UP`) | `RIGHT` |

### Supported Domains

Canonical domain identifiers: `core`, `physics`, `math`, `chem`, `bio`, `arch`, `data`, `geo`.

Supported domain aliases (resolved automatically by `parseAdScript`):
- `semiconductors`, `semiconductor`, `electronics` → `physics`
- `mathematics`, `maths` → `math`
- `chemistry` → `chem`
- `biology` → `bio`
- `architecture` → `arch`
- `dataviz` → `data`
- `geology` → `geo`

### Supported Themes

`default` (CSS variable-driven light/dark adaptive), `light`, `dark`, `blueprint` (blueprint grid + cyan/yellow accents), and `paper` (warm serif textbook palette).

---

## 4. Statements & Calling Conventions

Every diagram primitive supports three equivalent calling forms and mixes positional and named (`key=value`) arguments freely:

1. **Function-call style:**
   ```ad
   spring(from=[40, 120], to=[210, 120], coils=9, label="$k$")
   ```
2. **Mixed positional + keyword style:**
   ```ad
   spring([40, 120], [210, 120], 9, label="$k$")
   ```
3. **Space-separated command style:**
   ```ad
   mass 210 96 86 68 label="$m$"
   ```
4. **Top-level key=value directive style:**
   ```ad
   domain="physics"
   theme="blueprint"
   ```

When both a keyword argument (`k.coils`) and a positional argument (`a[2]`) exist for a parameter, the keyword argument takes precedence.

---

## 5. Value Types & Literals

| Type | Syntax & Rules | Examples |
| --- | --- | --- |
| **Number** | Optional `+`/`-`, integer or decimal, optional scientific exponent `e`/`E` | `42`, `-0.25`, `1e-3`, `+12.5` |
| **Boolean** | Lowercase `true` or `false` | `grid=true`, `reversible=false` |
| **Null** | Lowercase `null` | `null` |
| **String** | Double quotes `"..."` or single quotes `'...'` supporting `\"`, `\'`, `\\`, `\n`. Unquoted non-numeric tokens also parse as strings. | `"Aspirin"`, `'CCO'`, `physics` |
| **Point** | Bracketed `[x, y]`, parenthesized `(x, y)`, or unbracketed `x,y` shorthand | `[40, 120]`, `(40, 120)`, `40,120` |
| **Array / Matrix** | `[item1, item2, ...]` or `(item1, item2, ...)` with arbitrary nesting | `["Q1", "Q2"]`, `[[1, 0.6], [0.6, 1]]` |
| **Color** | Hex, `rgb(...)`, CSS named color, `"none"`, or `"currentColor"` | `"#2563eb"`, `"#ef4444"` |
| **Math Expression** | String expression evaluated by `mathjs` (`x`, or `x, y` in 3D/vector fields) | `"exp(-0.22*x) * cos(2.2*x)"` |
| **LaTeX Label** | Inline `$...$` inside any `label` / `text`, or raw TeX in `math(...)` | `label="$F = -kx$"`, `math(250, 210, "\\omega_0 = \\sqrt{k/m}")` |
| **SMILES** | Standard SMILES notation compiled via OpenChemLib | `"CC(=O)Oc1ccccc1C(=O)O"` |

---

## 6. Nested Blocks (`group`)

`group` opens an SVG `<g>` container supporting `id`, `x`, `y`, `rotate`, `scale`, `opacity`, `transform`, and `class` / `className`. Blocks close with `}` or `end`:

```ad
group(x=120, y=80, rotate=15) {
  rect(0, 0, 100, 50, label="Inner")
  circle(50, 25, 10)
}
```

Or using `end`:

```ad
group x=120 y=80
  rect 0 0 100 50 label="Inner"
end
```

---

## 7. Markdown Fence Metadata

Inside Markdown files, fenced ```` ```ad ```` blocks accept an optional metadata header after `ad`:

````markdown
```ad right width="45%" caption="Fig 1: Harmonic Oscillator" theme="blueprint"
domain physics
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
```
````

Supported fence metadata options: `left`, `right`, `center` (or `align="..."`), `width="..."`, `caption="..."`, `theme="..."`, `domain="..."`, `title="..."`, `class="..."`.

---

## 8. Error Handling Philosophy

`parseAdScript` and `renderAd` / `renderAdSync` are intentionally forgiving at runtime: blank lines are skipped, unknown command names are ignored cleanly, and missing optional parameters fall back to sensible defaults so live previews never crash mid-keystroke.

Editor tooling (`validateDiagram` in `aksha-diagrams`, VS Code diagnostics, Monaco/CodeMirror linters, and the Language Server) layers strict static validation on top of the same parser—flagging unclosed quotes/brackets/groups, unknown directives or primitives, invalid parameter names, type mismatches, and invalid numeric values with exact line and column ranges.

---

## 9. Complete Real-World Examples

### Physics: Damped Harmonic Oscillator

```ad
domain physics
size 500 260
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx - b\\dot{x}$", color="#ef4444")
math(253, 215, "\\omega_0 = \\sqrt{\\frac{k}{m}}", size=18)
```

### Mathematics: Definite Integral & Tangent

```ad
domain math
size 520 300
axes(x=[0, 10], y=[-1.2, 1.2], grid=true, xLabel="t", yLabel="x(t)")
area("exp(-0.22*x) * cos(2.2*x)", from=0, to=4.3, color="#3b82f6")
plot("exp(-0.22*x) * cos(2.2*x)", label="$x(t) = e^{-0.22t}\\cos(2.2t)$", color="#2563eb")
tangent("exp(-0.22*x) * cos(2.2*x)", at=1.4, label="Slope")
```

### Chemistry: Fischer Esterification

```ad
domain chem
size 520 230
molecule("CC(=O)O", x=105, y=105, scale=0.85, label="Acetic Acid")
reactionArrow([175, 105], [325, 105], top="EtOH, H+", bottom="reflux", reversible=true)
molecule("CC(=O)OCC", x=415, y=105, scale=0.85, label="Ethyl Acetate")
```

### Software Architecture: ELK Auto-Layout

```ad
domain arch
theme blueprint
direction RIGHT
size 680 280
node("web", "Web App", type="client", sublabel="React + MD")
node("gw", "API Gateway", type="gateway", sublabel="Auth & Rate Limit")
node("redis", "Redis Cache", type="cache", sublabel="TTL 60s")
node("pg", "PostgreSQL", type="db", sublabel="Primary Store")
edge("web", "gw", weight=2, label="HTTPS")
edge("gw", "redis", weight=1, label="Cache Lookup", style="dashed")
edge("gw", "pg", weight=2, label="Persist")
```
