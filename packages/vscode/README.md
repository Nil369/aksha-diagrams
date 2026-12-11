<img src="https://ik.imagekit.io/AkashPortfolioAssets/aksha-diagrams-banner.png" alt="aksha-diagrams banner" width="100%" />

<br/>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=AkashHalderTechnologia.aksha-diagrams-studio"><img src="https://img.shields.io/visual-studio-marketplace/v/AkashHalderTechnologia.aksha-diagrams-studio?label=VS%20Code%20Marketplace&logo=visualstudiocode&color=007ACC" alt="VS Code Marketplace" /></a>
  <a href="https://www.npmjs.com/package/aksha-diagrams"><img src="https://img.shields.io/npm/v/aksha-diagrams?logo=npm&label=npm&color=CB3837" alt="npm version" /></a>
  <a href="https://aksha-diagrams.akashhalder.in/"><img src="https://img.shields.io/badge/docs-online-blue?style=flat-square&logo=readthedocs&logoColor=white" alt="Aksha Diagrams website" /></a>
  <a href="https://akashhalder.in/portfolio"><img src="https://img.shields.io/badge/Portfolio-Akash%20Halder-7c3aed?logo=googlechrome&logoColor=white" alt="Akash's Portfolio" /></a>
</p>
<br/>

# Aksha Diagrams Studio for VS Code

Create, edit, validate, and live-preview publication-quality scientific, anatomical, statistical, and technical diagrams (`.ad`) directly inside Visual Studio Code, Markdown, and HTML.


## ✨ Features

- 📚 **Multi-Diagram `.ad` Notebooks ("Markdown on Steroids"):** Author full scientific documents inside a single `.ad` file with **`h1()`..`h4()` headings**, **`p()` body paragraphs**, `note()`, `title`, `caption`, and `---` or automatic `domain` splitting.
- 📑 **Whole-Document PDF Export *(VS Code Exclusive)*:** Export single diagrams or complete multi-diagram `.ad` notebooks (with `h1()`..`h4()`, `p()`, titles, and captions) into crisp paginated A4 PDFs via **Export PDF** (`Aksha Diagrams: Export Document as PDF`).
- 🖼️ **Per-Canvas Individual Export & Inspect Modal:** Every figure card in Live Preview includes individual **`SVG ↓`**, **`PNG ↓`** (2x high-DPI), **`Copy`**, and interactive pan/zoom **`Inspect`** controls.
- 🧬 **Human Anatomy & Biology Atlas:** Render all 12 human body systems (Skeletal, Muscular, Digestive, Urinary, Reproductive, Nervous, Cardiovascular, Respiratory, Endocrine, Lymphatic/Immune, Integumentary, Sensory) with hover/click structure inspection and self-study `Labels: On/Off` toggle.
- 📊 **Statistical & Publication Charts:** Line/area/stacked charts, KDE violin/box/ridge plots, `jointPlot`, `pairPlot`, `clusterMap`, `contourPlot`, `rocCurve`, `forestPlot`, and 3D plots across Seaborn-inspired themes.
- 🧠 **Intelligent Authoring:** Python-style function snippet completions with tabstops, auto-triggered signature help, hover docs, live diagnostics, and quick-fix code actions.
- 📄 **Markdown & HTML Integration:** Render fenced ```` ```ad ```` blocks in VS Code's Markdown Preview via `aksha-diagrams/markdown-it` with print-safe CSS, or preview `.html` files using `Aksha Diagrams: Preview HTML Document`.
- 🎨 **Aksha Studio Icons Theme:** Powered by official vector icons from [techicons.dev](https://techicons.dev/) across 40+ languages (`GitHub`, `Python`, `Node.js`, `Go`, `C/C++/C#`, `Java`, `Rust`, `TypeScript`, `React`, `JavaScript`, `HTML5`, `CSS3`, `Docker`, `SQL`, `GraphQL`, `Markdown`, `README`, `YAML`, `JSON`, `.env`, `node_modules`, Python `env`/`venv` folders) while giving `.ad` files Aksha's custom hexagonal vector icon.

---
<br/>

## 📦 Installation

Install directly from the **[VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=AkashHalderTechnologia.aksha-diagrams-studio)** or via CLI / Quick Open (`Ctrl+P`):

```bash
code --install-extension AkashHalderTechnologia.aksha-diagrams-studio
```

```text
ext install AkashHalderTechnologia.aksha-diagrams-studio
```

### Enable Custom `.ad` Icon + Full Material Language & Folder Icons

To display Material-style icons across **all project languages & folders** (`src`, `dist`, `test`, `docs`, `packages`, `components`, `assets`, Python, TypeScript/React, C/C++/C#, Java, Go, Rust, PHP, Ruby, Swift, Kotlin, Dart, SQL, Docker, HTML/CSS, Markdown, etc.) **while overriding `.ad` with Aksha's custom hexagonal vector icon**:

1. Open Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)
2. Run **Preferences: File Icon Theme**
3. Select **Aksha Studio Icons**

---
<br/>

## Quick `.ad` File Snippets

Create a file such as `notebook.ad` and open **Aksha Diagrams: Open Preview to the Side**. Multiple diagrams inside the same `.ad` file render cleanly as independent cards with captions and individual **SVG ↓ / PNG ↓** export buttons.

### Multi-Diagram `.ad` Notebook with Captions & Notes

```ad
h1("Classical Physics & Circuits")
p("Author complete notebooks using h1()-h4() headings and p() paragraphs alongside multiple independent diagrams—then export any single figure as SVG/PNG or the entire document as a multi-page PDF.")
h2("1.1 Series RC Circuit")

# Diagram 1 — Series RC Circuit
domain physics
size 600 210
theme light
title "Series RC Network"
caption "Figure 1.1: DC source driving a series resistor-capacitor network."

voltageSource([80, 150], [80, 50], type="dc", label="$V_{in}$")
resistor([80, 50], [320, 50], label="$R = 10\\,\\Omega$")
line([320, 50], [480, 50])
line([480, 50], [480, 150])
capacitor([480, 150], [260, 150], label="$C = 470\\,\\mu F$")
line([260, 150], [80, 150])

---

# Diagram 2 — Harmonic Oscillator
domain physics
size 520 260
theme blueprint
title "Simple Harmonic Oscillator"
caption "Figure 1.2: Mass-spring oscillator obeying Hooke's law $F = -kx$."

wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx$", color="#ef4444")
math(253, 215, "\\omega_0 = \\sqrt{\\frac{k}{m}}", size=18)
```

### Biology — Interactive Human Heart Atlas

```ad
domain biology
size 820 560
theme light
title "Human Heart — Anterior Frontal View"
caption "Figure 2.1: Interactive cardiovascular plate — hover structures in Preview or toggle quiz labels."

heart(
  view="anterior",
  labels=true,
  highlight=["left-ventricle", "aortic-arch"]
)
```

### Data Visualization — Distribution & Violin Plot

```ad
domain data
size 640 340
theme paper
title "Experimental Latency by Cohort"
caption "Figure 3.1: Violin distribution comparing control and optimized pipelines."

violinPlot(
  title="Latency Distribution (ms)",
  groups=[
    ["Control", [42, 48, 51, 55, 59, 64, 71]],
    ["Optimized", [21, 24, 26, 29, 31, 35, 39]]
  ],
  palette="pastel"
)
```

### Mathematics — Function Plot & Definite Integral

```ad
domain math
size 540 300
axes(x=[-1, 5], y=[-1, 4], grid=true, xLabel="x", yLabel="y")
area("0.35 * x^2 + 0.4", from=0.5, to=3.5, color="#10b981")
plot("0.35 * x^2 + 0.4", label="$f(x) = 0.35x^2 + 0.4$", color="#2563eb")
tangent("0.35 * x^2 + 0.4", at=2.2, label="Slope")
```

### Chemistry — SMILES Reaction Scheme

```ad
domain chem
size 560 230
molecule("CC(=O)O", x=110, y=110, scale=0.85, label="Acetic Acid")
reactionArrow([190, 110], [340, 110], top="EtOH, H+", bottom="reflux", reversible=true)
molecule("CC(=O)OCC", x=440, y=110, scale=0.85, label="Ethyl Acetate")
```

### Software Architecture — ELK Auto-Layout

```ad
domain arch
theme blueprint
direction RIGHT
size 680 280
node("web", "Web App", type="client", sublabel="Browser")
node("gw", "API Gateway", type="gateway", sublabel="Auth & Rate Limit")
node("cache", "Redis Cache", type="cache", sublabel="TTL 60s")
node("db", "PostgreSQL", type="db", sublabel="Primary Store")
edge("web", "gw", weight=2, label="HTTPS")
edge("gw", "cache", weight=1, label="Lookup", style="dashed")
edge("gw", "db", weight=2, label="Persist")
```

---
<br/>

## Example file for VS Code Markdown Preview

Save the following as `test.md` and press `Ctrl+Shift+V` (`Cmd+Shift+V` on macOS) to verify Markdown integration inside VS Code:

````markdown
# Aksha Diagrams — Markdown Preview Test (`test.md`)

This document verifies fenced `ad` blocks, figure alignments, captions, themes, and surrounding Markdown tables.

```ad right width="46%" caption="Fig 1: Damped Harmonic Oscillator"
domain physics
size 500 260
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx$", color="#ef4444")
```

In classical mechanics, a spring-mass oscillator obeys Hooke's law $F = -kx$. Notice how this paragraph wraps cleanly around the right-floated SVG figure above.

| Quantity | Symbol | Unit |
| --- | --- | --- |
| Spring stiffness | $k$ | $\text{N/m}$ |
| Mass | $m$ | $\text{kg}$ |

```ad center width="88%" theme="blueprint" caption="Fig 2: Microservice Architecture (Blueprint Theme)"
domain arch
direction RIGHT
size 640 250
node("client", "Client", type="client")
node("api", "API Gateway", type="gateway")
node("db", "Database", type="db")
edge("client", "api", label="HTTPS")
edge("api", "db", label="SQL")
```

```ad left width="48%" caption="Fig 3: Definite Integral Area"
domain math
size 520 300
axes(x=[0, 5], y=[-0.5, 4], grid=true, xLabel="x", yLabel="y")
area("0.25*x^2 + 0.5", from=0.5, to=3.5, color="#10b981")
plot("0.25*x^2 + 0.5", label="$f(x) = 0.25x^2 + 0.5$", color="#2563eb")
```

Both Markdown tables and multiple diagrams in the same `.md` file render independently with deterministic SVG IDs.
````

---
<br/>

## 💡 Function IntelliSense & Code Snippets

Editing `.ad` files in **Aksha Diagrams Studio** works just like writing Python with Pylance in VS Code:

- **Function Call Snippets with Tabstops:** Start typing any primitive (`heart`, `spring`, `resistor`, `violinPlot`, `axes`, `molecule`, `node`, `anatomy`) and press `Enter` / `Tab` — VS Code inserts the function signature with interactive `${1:placeholder}` tabstops and **automatically opens live parameter signature help**.
- **Keyword Parameter & Enum Suggestions:** Inside `(...)`, typing or pressing `Ctrl+Space` suggests valid parameter names (`view=`, `highlight=`, `labels=`, `palette=`, `color=`) with enum dropdown choices (e.g. `"anterior" | "posterior" | "cross-section"`) and hex color presets.
- **Ready-Made `.ad` Block Snippets:** Type any prefix below and press `Tab`:

| Snippet Prefix | Domain | Inserts |
| :--- | :--- | :--- |
| `ad-notebook` | Multi-Diagram | Full `.ad` document with `h1()`/`h2()`, `p()`, figure titles, captions & `---` divider |
| `h1`..`h4`, `p` | Document Prose | Insert `h1("...")`..`h4("...")` headings or `p("...")` paragraph blocks cleanly |
| `divider` | Divider Rule | Insert `divider()` horizontal line rule (equivalent to `---`) in Preview & PDF |
| `ad-bio-heart` | Biology | Interactive `heart(view="anterior", labels=true, highlight=[...])` plate with caption |
| `ad-bio-anatomy` | Biology | Any of the 12 human body systems via `anatomy(...)` with view, detail & legend controls |
| `ad-bio-pathway` | Biology | Biochemical signaling pathway with `pathwayNode` and `pathwayEdge` |
| `ad-physics-circuit` | Physics | Series RC circuit with `voltageSource`, `resistor`, `capacitor`, and `ground` |
| `ad-physics-oscillator` | Physics | Spring-mass harmonic oscillator (`wall`, `spring`, `mass`, `vector`) |
| `ad-physics-incline` | Physics | Inclined plane with rotated mass and normal/gravity force vectors |
| `ad-data-violin` | Data Viz | Distribution `violinPlot(...)` with Seaborn-inspired palettes (`pastel`, `viridis`, `deep`) |
| `ad-data-barchart` | Data Viz | Multi-series grouped `barChart(...)` template |
| `ad-math-plot` | Math | Cartesian `axes`, `area` definite integral, `plot`, and `tangent` |
| `ad-chem-reaction` | Chemistry | SMILES `molecule(...)` structures + reversible `reactionArrow(...)` |
| `ad-arch-system` | Architecture | ELK auto-routed `node` & `edge` microservice diagram |
| `ad-geo-strata` | Geology | Sedimentary cross-section with `layer(...)` lithologies and `strata(...)` |
| *Any primitive name* | All Domains | All 146+ commands (`resistor`, `heart`, `jointPlot`, `clusterMap`, `dna`, `axes3d`, ...) |

---
<br/>

## Commands

- `Aksha Diagrams: Open Preview`
- `Aksha Diagrams: Open Preview to the Side`
- `Aksha Diagrams: Export as SVG`
- `Aksha Diagrams: Export as PNG`
- `Aksha Diagrams: Export Document as PDF`
- `Aksha Diagrams: Validate Document`
- `Aksha Diagrams: Refresh Preview`
- `Aksha Diagrams: Insert Diagram Template`
- `Aksha Diagrams: Preview HTML Document`

---