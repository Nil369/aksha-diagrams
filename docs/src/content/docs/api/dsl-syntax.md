---
title: DSL Syntax, .ad Format & Web Highlighters
description: Authoritative guide to the .ad Domain-Specific Language syntax, lexical grammar, directives, groups, AST validation, and syntax highlighters for Monaco, CodeMirror 6, Highlight.js, and Prism.js.
---

## What Does "DSL" Stand For?

**DSL** stands for **Domain-Specific Language**—a compact, readable notation tailored to describing diagrams rather than general-purpose control flow.

In `aksha-diagrams`, `.ad` files (standalone scripts or ```` ```ad ```` Markdown fences) describe Physics, Chemistry, Mathematics, Human Anatomy & Biology, Data Visualization Charts, Geology, and Software Architecture diagrams in plain text instead of verbose raw `<svg>` XML:

| Approach | Example | Best For |
| :--- | :--- | :--- |
| **Raw SVG XML** | `<path d="M40 120 L55 108..." marker-end="url(#arrow)" />` | Low-level vector design tools |
| **Aksha `.ad` DSL** *(Domain-Specific Language)* | `spring(from=[40, 120], to=[210, 120], coils=9, label="$k$")` | `.ad` files, Markdown docs, textbook articles, AI/LLM generation |
| **Programmatic TypeScript API** | `diagram.spring([40, 120], [210, 120], 9, { label: '$k$' })` | Dynamic browser apps, React components, custom build pipelines |

Want to test `.ad` syntax interactively? Open the [Interactive Mini Playground & PDF Export](/examples/playground/).

---

## Anatomy of an `.ad` File

An `.ad` script is evaluated sequentially from top to bottom inside a deterministic canvas (`AkshaDiagram`):

```ad title="complete-example.ad"
# ─── 1. Header Directives ───────────────────────────────────────────────
domain physics
size 640 360
theme blueprint
padding 24
title "Projectile Motion"

# ─── 2. Canvas Commands (positional, keyword, or mixed) ─────────────────
axes(x=[0, 10], y=[0, 6], xLabel="$x$ (m)", yLabel="$y$ (m)", grid=true)
plot("0.8 * x - 0.08 * x^2", color="#38bdf8", label="$y(x)$")

# ─── 3. Scoped Coordinate Group ─────────────────────────────────────────
group(x=0, y=0, opacity=0.95) {
  point(5, 2.0, label="Apex")
  vector([0, 0], [2.4, 1.9], label="$\\vec{v}_0$", color="#f59e0b")
}
```

> **Stateful Queues & Deferred Layout**: Commands like `series(...)` / `slice(...)` / `bubble(...)` / `study(...)` push items into diagram state that the subsequent chart command (`barChart()`, `pieChart()`, `forestPlot()`) consumes. In `arch` diagrams, `node(...)` and `edge(...)` register a graph that automatically runs ELK orthogonal routing when compilation finishes.

---

## Directives Reference

Top-level directives configure canvas dimensions, coordinate viewBox, theme tokens, and active domain before primitives execute. Both `directive value` and `directive=value` forms are accepted:

| Directive | Aliases | Examples | Default Behavior |
| :--- | :--- | :--- | :--- |
| `domain` | — | `domain physics`, `domain biology`, `domain="data"` | Auto-inferred from command names (defaults to `core`) |
| `size` | `canvas` | `size 800 500`, `canvas 640, 400` | `600 380` (`820 560` for `bio` anatomy plates) |
| `viewBox` | — | `viewBox 0 0 800 500` | Matches `0 0 width height` |
| `theme` | — | `theme light`, `theme dark`, `theme blueprint`, `theme paper` | `default` (CSS variable adaptive) |
| `padding` | — | `padding 32` | `24` (`18` for anatomy plates) |
| `title` | — | `title "Reaction Coordinate"` | Omitted unless specified on figure |
| `caption` | — | `caption "Figure 1.1: Activation barrier"` | Renders `<figcaption>` below `<figure>` |
| `align` / `width` | — | `align center`, `width "85%"` | `center` / natural width |
| `h1()`..`h4()` | `section`, `heading` | `h1("Title")`, `h2("Section")`, `h3("Sub")`, `h4("Minor")` | Multi-diagram `.ad` document headings |
| `p()` | `prose` | `p("Explanatory body text between figures.")` | Multi-diagram `.ad` body paragraph |
| `note()` | — | `note("Important: units are in SI.")` | Highlighted callout note block |
| `---` / `===` / `divider()` | `hr()` | `---`, `divider()` | Splits independent diagram blocks AND renders a horizontal rule line (`<hr>`) in preview, HTML & PDF |
| `direction` | — | `direction RIGHT`, `direction DOWN`, `direction LEFT`, `direction UP` | `RIGHT` (used by ELK `arch` graphs) |

---

## Multi-Diagram `.ad` Documents (`h1()`..`h4()`, `p()`, `note()`, `---`)

Standalone `.ad` files act as structured technical documents ("Markdown on steroids"): you can interleave **headings (`h1`..`h4`)**, **plain body paragraphs (`p`)**, **callout notes (`note`)**, and **multiple independent diagram canvases** in one `.ad` script:

```ad title="study-guide.ad"
h1("Chapter 2: Cardiac Anatomy & Circuits")
p("Use h1(), h2(), h3(), and h4() for document hierarchy, and p() for explanatory prose between figures.")
h2("2.1 Cardiovascular Atlas Plate")
h3("Anterior Frontal Orientation")
h4("Highlighted Ventricular Outflow")

domain biology
size 820 560
theme light
title "Human Heart — Anterior Frontal View"
caption "Figure 2.1: Interactive cardiovascular plate highlighting left ventricle & aortic arch."
heart(view="anterior", labels=true, highlight=["left-ventricle", "aortic-arch"])

---

h2("2.2 RC Circuit Analog of Arterial Compliance")
p("Vascular resistance and arterial compliance can be modeled directly using a Windkessel RC loop:")
note("Notice each block keeps its own domain, size, theme, title, and caption without interfering with prior diagrams.")

domain physics
size 600 210
theme paper
title "Windkessel RC Model"
caption "Figure 2.2: Series RC equivalent circuit."
voltageSource([80, 150], [80, 50], type="dc", label="$P_{a}$")
resistor([80, 50], [320, 50], label="$R_{p}$")
capacitor([480, 150], [260, 150], label="$C_{a}$")
```

Render all blocks cleanly in JS/TS via [`renderAdDocument()`](/api/programmatic-api/) or [`renderAdDocumentHtml()`](/api/programmatic-api/), or export the entire notebook directly as an A4 **PDF** in the **Aksha Diagrams Studio** VS Code extension.

---

## Calling Syntax & Multiline Statements

Every primitive command in `.ad` supports **three equivalent calling styles** as well as multiline parameter lists:

```ad title="calling-styles.ad"
# Style A: Named keyword arguments (most self-documenting)
spring(from=[40, 120], to=[180, 120], coils=8, label="$k$")

# Style B: Positional arguments (matched against primitives.json arg order)
spring([40, 120], [180, 120], 8, label="$k$")

# Style C: Shell/space-separated shorthand without parentheses
spring 40,120 180,120 8 label="$k$"

# Style D: Multiline call (automatically buffered until matching ')')
anatomy(
  "human-heart",
  view="cross-section",
  labels=true,
  highlight=["left-ventricle", "aorta"]
)
```

---

## Lexical Grammar & Value Types

The tokenizer (`parseAdScript`) parses the following literals and syntactic constructs deterministically:

| Construct | Grammar / Accepted Syntax | Examples |
| :--- | :--- | :--- |
| **Comments** | `# ...` or `// ...` at start of line or after whitespace. `#` inside `"..."` quotes is preserved cleanly as hex color text! | `# Layer 1`, `fill="#ef4444" // red stroke` |
| **Strings** | Double-quoted `"..."` or single-quoted `'...'` with `\"`, `\'`, `\\`, `\n` escapes | `"$F = -kx$"`, `'CCO'` |
| **Numbers** | Signed integers, decimals, or scientific notation | `42`, `-0.25`, `1e-3`, `+12.5` |
| **Booleans & Null** | Case-exact literals `true`, `false`, `null` | `grid=true`, `stacked=false` |
| **2D Points** | Bracketed `[x, y]`, parenthesized `(x, y)`, or bare `x,y` shorthand | `[40, 120]`, `(40, 120)`, `40,120` |
| **Ranges** | Two-element numeric interval `[min, max]` | `x=[-5, 5]`, `y=[0, 10]` |
| **Arrays & Matrices** | Nested bracket lists `[...]` / `(...)` of values or rows | `["Q1", "Q2"]`, `[[1, 0.6], [0.6, 1]]` |
| **Inline Math (LaTeX)** | Wrap inline TeX in `$...$` inside strings (for `math(...)`, pass raw TeX) | `label="$\\omega_0 = \\sqrt{k/m}$"` |
| **Unquoted Identifiers** | Single-word bare values parse as strings automatically | `type=normal`, `theme blueprint` |

---

## Scoped Nested Groups

Wrap child commands inside `group(...) { ... }` (brace-delimited) or `group ...` closed by `end` (keyword-delimited) to translate, rotate, scale, or adjust opacity on a sub-assembly:

```ad {1,5} title="nested-group.ad"
group(x=120, y=80, rotate=15, opacity=0.92) {
  rect(0, 0, 100, 50, label="Rotated Frame")
  circle(50, 25, 8, fill="#7c3aed")
}

group x=320 y=80 scale=1.25
  circle(0, 0, 28, label="Scaled Sub-node")
end
```

---

## Programmatic Parsing, Validation & AST Intelligence

Beyond rendering, `aksha-diagrams` and `aksha-diagrams/language` expose a full parser, static validator, and editor intelligence engine powered by [`language/specification/`](https://github.com/Nil369/aksha-diagram/tree/main/language/specification):

```ts title="validate-and-render.ts"
import { parseAdScript, parseDiagram, validateDiagram, renderDiagram } from 'aksha-diagrams';
import { getCompletions, getHoverInfo, getSignatureHelp } from 'aksha-diagrams/language';

const source = `
  domain math
  size 640 360
  axes(x=[-4, 4], y=[-2, 2], grid=true)
  plot("sin(x)", color="#2563eb")
`;

const ast = parseDiagram(source);          // alias for parseAdScript(source)
const diagnostics = validateDiagram(source); // checks UNKNOWN_COMMAND, UNKNOWN_PARAMETER, INVALID_ENUM_VALUE, MULTIPLE_FULL_CANVAS
const { svg } = await renderDiagram(source);

// Context-aware LSP intelligence (0-indexed line & column):
const completions = getCompletions(source, 3, 2);
const hover = getHoverInfo(source, 4, 3);
const sig = getSignatureHelp(source, 4, 8);
```

---

## Web Editor Syntax Highlighters (`@aksha-diagrams/web-editor`)

The [`@aksha-diagrams/web-editor`](https://github.com/Nil369/aksha-diagram/tree/main/packages/web-editor) package exports ready-to-use syntax highlighters, tokenizers, and language services for all major web code editors—generated dynamically from `LANGUAGE_SPEC` so newly added domain primitives (like `urinary`, `endocrine`, `violinPlot`, or `heatmap`) highlight immediately without manual regex patching.

### 1. Highlight.js (`@aksha-diagrams/web-editor/highlightjs`)

Ideal for static blogs, chat UIs, AI code responses, and lightweight `<pre><code class="language-ad">` viewers. Registers both `ad` and `aksha` aliases, with sub-highlighting for `$...$` math (`formula`), hex colors (`number`), escape sequences (`subst`), keywords, built-in primitives, domains, and named `attr=` parameters:

```ts title="setup-highlightjs.ts"
import hljs from 'highlight.js/lib/core';
import { hljsDefineAksha, registerAkshaHighlightJs } from '@aksha-diagrams/web-editor/highlightjs';

// Registers both `ad` and `aksha` language aliases cleanly
registerAkshaHighlightJs(hljs);

const result = hljs.highlight(
  `domain physics\nspring(from=[40, 120], to=[210, 120], color="#ef4444", label="$F=-kx$")`,
  { language: 'ad' }
);
document.querySelector('#code-preview')!.innerHTML = result.value;
```

### 2. Monaco Editor (`@aksha-diagrams/web-editor/monaco`)

Provides Monarch syntax highlighting, bracket/quote auto-closing configuration, matching light & dark themes, live autocomplete, hover documentation cards, signature help, and inline red/yellow squiggle markers:

```ts title="setup-monaco.ts"
import * as monaco from 'monaco-editor';
import {
  AKSHA_LANGUAGE_ID,
  AKSHA_MONACO_DARK_THEME,
  AKSHA_MONACO_LIGHT_THEME,
  akshaMonarchLanguage,
  attachAkshaDiagnostics,
  registerAkshaMonaco,
} from '@aksha-diagrams/web-editor/monaco';

// Registers language '.ad', Monarch tokenizer, themes, completions, hover & signature help
registerAkshaMonaco(monaco, {
  registerThemes: true,
  enableCompletions: true,
  enableHover: true,
  enableSignatureHelp: true,
});

const model = monaco.editor.createModel(
  'domain biology\nanatomy("human-heart", view="cross-section", labels=true)',
  AKSHA_LANGUAGE_ID
);

// Attaches debounced validation markers cleanly to the editor model
const diagHandle = attachAkshaDiagnostics(monaco, model, 200);

monaco.editor.create(document.getElementById('monaco-container')!, {
  model,
  theme: AKSHA_MONACO_DARK_THEME, // or AKSHA_MONACO_LIGHT_THEME
  automaticLayout: true,
});
```

### 3. CodeMirror 6 (`@aksha-diagrams/web-editor/codemirror`)

Provides a modular `StreamLanguage` tokenizer plus optional autocompletion, lint markers, hover tooltips, bracket matching, and auto-closing brackets via caller-supplied CodeMirror 6 modules (zero version lock-in):

```ts title="setup-codemirror.ts"
import { EditorState } from '@codemirror/state';
import { EditorView, hoverTooltip } from '@codemirror/view';
import { StreamLanguage, bracketMatching } from '@codemirror/language';
import { autocompletion, closeBrackets } from '@codemirror/autocomplete';
import { linter } from '@codemirror/lint';
import { akshaCodeMirrorExtension } from '@aksha-diagrams/web-editor/codemirror';

const extensions = akshaCodeMirrorExtension({
  StreamLanguage,
  autocompletion,
  linter,
  hoverTooltip,
  bracketMatching,
  closeBrackets,
});

new EditorView({
  state: EditorState.create({
    doc: 'domain data\nseries("A", [12, 18, 25])\nviolinPlot(title="Cohort Distribution")',
    extensions,
  }),
  parent: document.getElementById('cm-container')!,
});
```

### 4. Prism.js (`@aksha-diagrams/web-editor/prism`)

Lightweight regex-based grammar supporting `$...$` `latex-math` tokens, `hex-color` spans, escapes, directives, primitives, attributes, numbers, and domains:

```ts title="setup-prism.ts"
import Prism from 'prismjs';
import { registerAkshaPrism } from '@aksha-diagrams/web-editor/prism';

registerAkshaPrism(Prism);
const html = Prism.highlight('domain chem\nmolecule("CCO", label="Ethanol")', Prism.languages.ad, 'ad');
```

### 5. TextMate / Shiki (`source.ad`)

For VS Code, Astro Starlight, Expressive Code, and Shiki highlighters, load [`language/grammar/aksha-diagrams.tmLanguage.json`](https://github.com/Nil369/aksha-diagram/blob/main/language/grammar/aksha-diagrams.tmLanguage.json) directly as `source.ad`.
