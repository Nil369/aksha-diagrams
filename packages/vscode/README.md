# Aksha Diagrams for VS Code

Create, edit, validate, and live-preview publication-quality scientific and technical vector diagrams (`.ad`) directly inside Visual Studio Code, Markdown, and HTML.

## Features

- **`.ad` Language Support:** Syntax highlighting, bracket matching, auto-closing quotes/brackets, folding, and 130+ domain snippets across Physics, Chemistry, Mathematics, Biology, Software Architecture, Data Visualization, and Geology.
- **Intelligent Authoring:** Context-aware autocomplete, signature help, hover documentation, live syntax/semantic diagnostics, and quick-fix code actions.
- **Live Interactive Diagram Preview:** Open side-by-side previews (`Aksha Diagrams: Open Preview to the Side`) with live auto-refresh, zoom, pan, fit-to-screen, theme switching (`default`, `light`, `dark`, `blueprint`, `paper`), clickable diagnostic jumps, **Export SVG**, and **Export PNG** (2x high-DPI).
- **Markdown Preview Integration:** Renders fenced ```` ```ad ```` blocks directly inside VS Code's built-in Markdown Preview using `aksha-diagrams/markdown-it` and print-safe CSS.
- **HTML Preview Integration:** Preview `.html` files containing `<pre class="language-ad">` or `<code class="language-ad">` blocks (`Aksha Diagrams: Preview HTML Document`).
- **Custom `.ad` File Icons:** Includes the **Aksha Diagrams Icons** file icon theme and `.ad` language icon.

---

## Quick `.ad` File Syntax Examples

Create a file such as `circuit.ad` and open **Aksha Diagrams: Open Preview to the Side**.

### Physics — Series RC Circuit

```ad
domain physics
size 600 210
theme paper

voltageSource([80, 150], [80, 50], type="dc", label="$V_{in}$")
resistor([80, 50], [320, 50], label="$R = 10\\,\\Omega$")
line([320, 50], [480, 50])
line([480, 50], [480, 150])
capacitor([480, 150], [260, 150], label="$C = 470\\,\\mu F$")
line([260, 150], [80, 150])
```

### Physics — Harmonic Oscillator

```ad
domain physics
size 520 260
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx$", color="#ef4444")
math(253, 215, "\\omega_0 = \\sqrt{\\frac{k}{m}}", size=18)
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

## Developer `test.md` Example (VS Code Markdown Preview)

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

## Commands

- `Aksha Diagrams: Open Preview`
- `Aksha Diagrams: Open Preview to the Side`
- `Aksha Diagrams: Export as SVG`
- `Aksha Diagrams: Export as PNG`
- `Aksha Diagrams: Validate Document`
- `Aksha Diagrams: Refresh Preview`
- `Aksha Diagrams: Insert Diagram Template`
- `Aksha Diagrams: Preview HTML Document`

## Installing Local VSIX

```bash
code --install-extension packages/vscode/aksha-diagrams-1.0.4.vsix
```

## Publishing Note

Set your VS Code Marketplace publisher ID in `package.json` (`"publisher": "<your-publisher-id>"`) or pass `--publisher <your-publisher-id>` when running `vsce package` / `vsce publish`.
