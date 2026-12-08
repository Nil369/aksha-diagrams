import MarkdownIt from 'markdown-it';
import '../src/styles.css';
import { renderAd } from '../src/core/renderer.js';
import { markdownItAkshaDiagrams } from '../src/integrations/markdown-it.js';

const PRESETS: Record<string, string> = {
  all: `# Aksha Diagrams — Publication-Quality Scientific Markdown

Write clean, zero-config vector diagrams directly inside fenced \`\`\`ad\`\`\` blocks with **newspaper-style text wrapping** for live editors and PDF export.

\`\`\`ad right width="46%" caption="Fig 1: Damped Harmonic Oscillator (Physics)"
domain physics
size 500 260
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx - b\\\\dot{x}$", color="#ef4444")
math(253, 215, "\\\\omega_0 = \\\\sqrt{\\\\frac{k}{m}}", size=18)
\`\`\`

In classical mechanics, a **damped harmonic oscillator** experiences both a restoring force proportional to displacement and a viscous drag force opposing velocity. Notice how this paragraph smoothly wraps around the right-floated vector diagram above, while preserving \`break-inside: avoid\` and exact float geometry during **Print / Export PDF**.

When the damping ratio $\\zeta < 1$, the system exhibits underdamped oscillations whose amplitude decays exponentially over time, as plotted on the left.

\`\`\`ad left width="48%" caption="Fig 2: Underdamped Response & Tangent (Math)"
domain math
size 520 300
axes(x=[0, 10], y=[-1.2, 1.2], grid=true, xLabel="t", yLabel="x(t)")
area("exp(-0.22*x) * cos(2.2*x)", from=0, to=4.3, color="#3b82f6")
plot("exp(-0.22*x) * cos(2.2*x)", label="$x(t) = e^{-0.22t}\\\\cos(2.2t)$", color="#2563eb")
tangent("exp(-0.22*x) * cos(2.2*x)", at=1.4, label="Slope")
\`\`\`

Because every curve is evaluated cleanly with \`mathjs\` and mapped through \`d3-scale\`, and every LaTeX formula is compiled directly into inline SVG \`<path>\` vectors (with zero \`<foreignObject>\`), exported PDFs remain razor-sharp at any zoom level.

## Chemistry: SMILES to Vector Structures

\`\`\`ad right width="44%" caption="Fig 3: Fischer Esterification (Chemistry)"
domain chem
size 520 230
molecule("CC(=O)O", x=105, y=105, scale=0.85, label="Acetic Acid")
reactionArrow([175, 105], [325, 105], top="EtOH, H+", bottom="reflux", reversible=true)
molecule("CC(=O)OCC", x=415, y=105, scale=0.85, label="Ethyl Acetate")
\`\`\`

Using \`openchemlib\`, SMILES strings like \`CC(=O)OCC\` compile directly into crisp 2D chemical structures with theme-aware bond strokes and clean stereochemical wedges, paired with reversible equilibrium arrows and curved electron-pushing arrows.

## Biology: Membranes, DNA & Signaling Pathways

\`\`\`ad center width="92%" caption="Fig 4: Phospholipid Bilayer & Signaling Cascade (Biology)"
domain bio
size 640 240
bilayer(from=[30, 62], to=[290, 62], spacing=15, wave=5)
dna(x=340, y=62, length=260, turns=3)
pathwayNode("ligand", "Growth Factor", shape="metabolite", x=105, y=180)
pathwayNode("rtk", "RTK Receptor", shape="receptor", x=290, y=180)
pathwayNode("mapk", "MAPK Kinase", shape="enzyme", x=485, y=180)
pathwayEdge("ligand", "rtk", type="activate", label="bind")
pathwayEdge("rtk", "mapk", type="activate", label="phosphorylate")
\`\`\`

## Software Engineering: ELK Auto-Layout Architecture

\`\`\`ad center width="92%" theme="blueprint" caption="Fig 5: Event-Driven Microservice Pipeline (Blueprint Theme)"
domain arch
direction RIGHT
size 680 280
node("web", "Web App", type="client", sublabel="React + MD")
node("gw", "API Gateway", type="service", sublabel="Auth & Rate Limit")
node("redis", "Redis Cache", type="cache", sublabel="TTL 60s")
node("mq", "Kafka Queue", type="queue", sublabel="events.diagram")
node("pg", "PostgreSQL", type="db", sublabel="Primary Store")
edge("web", "gw", weight=2, label="HTTPS")
edge("gw", "redis", weight=1, label="Cache Lookup", style="dashed")
edge("gw", "mq", weight=3, label="Publish")
edge("mq", "pg", weight=2, label="Persist")
\`\`\`
`,

  physics: `# Physics Diagrams

\`\`\`ad right width="48%" caption="Fig 1: Inclined Plane & Force Decomposition"
domain physics
size 480 300
incline(30, x=70, y=245, width=300)
mass(175, 128, 64, 44, label="$m$", rotate=-30)
vector([207, 150], [207, 230], label="$mg$", color="#dc2626")
vector([207, 150], [167, 82], label="$N$", color="#2563eb")
vector([207, 150], [265, 117], label="$f_s$", color="#059669")
\`\`\`

\`\`\`ad left width="48%" caption="Fig 2: RC Circuit & Converging Lens"
domain physics
size 480 280
resistor(from=[50, 75], to=[210, 75], label="$R = 10\\\\,\\\\Omega$")
capacitor(from=[210, 75], to=[370, 75], label="$C = 22\\\\,\\\\mu F$")
lens(240, 195, type="convex", height=120, focalLength=95, label="Convex Lens")
\`\`\`
`,

  math: `# Mathematics & Geometry

\`\`\`ad center width="85%" caption="Fig 1: Integral Area & Triangle Geometry"
domain math
size 640 320
axes(x=[-1, 5], y=[-1, 4], grid=true, xLabel="x", yLabel="y")
area("0.35 * x^2 + 0.4", from=0.5, to=3.5, color="#10b981", label="$\\\\int_{0.5}^{3.5} f(x)\\,dx$")
plot("0.35 * x^2 + 0.4", label="$f(x) = 0.35x^2 + 0.4$", color="#2563eb")
tangent("0.35 * x^2 + 0.4", at=2.2, label="Tangent")
\`\`\`

\`\`\`ad center width="70%" caption="Fig 2: Triangle Interior Angle Arcs"
domain math
size 480 280
triangle([70, 230], [390, 230], [210, 60], angles=true, coords="canvas", labels=["A", "B", "C"])
\`\`\`
`,

  chem: `# Organic Chemistry & Mechanisms

\`\`\`ad center width="90%" caption="Fig 1: Aspirin Synthesis & Mechanism"
domain chem
size 640 280
molecule("OC(=O)c1ccccc1O", x=120, y=135, scale=0.85, label="Salicylic Acid")
reactionArrow([215, 135], [385, 135], top="Ac2O / H3PO4", bottom="85 °C")
molecule("CC(=O)Oc1ccccc1C(=O)O", x=505, y=135, scale=0.85, label="Aspirin")
electronArrow([250, 85], [340, 85], bend=0.45, color="#dc2626")
\`\`\`
`,

  bio: `# Molecular & Cellular Biology

\`\`\`ad center width="92%" caption="Fig 1: Membrane Bilayer, DNA & Regulatory Pathway"
domain bio
size 640 300
bilayer(from=[40, 75], to=[300, 75], spacing=15, wave=6)
dna(x=345, y=75, length=260, turns=3)
pathwayNode("a", "Glucose", shape="metabolite", x=100, y=215)
pathwayNode("b", "Hexokinase", shape="enzyme", x=300, y=215)
pathwayNode("c", "G6P", shape="metabolite", x=500, y=215)
pathwayEdge("a", "b", type="activate")
pathwayEdge("b", "c", type="activate")
pathwayEdge("c", "b", type="inhibit", bend=-0.35, label="feedback")
\`\`\`
`,

  arch: `# Software Architecture (ELK Auto-Layout)

\`\`\`ad center width="95%" theme="blueprint" caption="Fig 1: Distributed Microservices Topology"
domain arch
direction RIGHT
size 680 300
node("client", "Mobile & Web", type="client")
node("edge", "Edge Proxy", type="service")
node("auth", "Auth Service", type="service")
node("cache", "Session Cache", type="cache")
node("queue", "Event Bus", type="queue")
node("db", "Analytics DB", type="db")
edge("client", "edge", weight=3, label="TLS 1.3")
edge("edge", "auth", weight=2, label="JWT")
edge("auth", "cache", weight=2, label="Lookup", style="dashed")
edge("edge", "queue", weight=2, label="Async Events")
edge("queue", "db", weight=1, label="Batch Insert")
\`\`\`
`,

  data: `# Data Visualization & Study Guide Illustrations

\`\`\`ad right width="48%" caption="Fig 1: Grouped Bar Chart"
domain data
size 520 320
series("Product A", [50, 45, 62, 45])
series("Product B", [65, 37, 53, 53])
series("Product C", [74, 31, 51, 70])
barChart(categories=["Q1", "Q2", "Q3", "Q4"], title="Grouped Bar Chart", yLabel="Sales (units)")
\`\`\`

Grouped bar charts place series side-by-side so readers can compare both individual product performance and quarterly totals at a glance.

\`\`\`ad left width="48%" caption="Fig 2: Correlation Matrix Heatmap"
domain data
size 540 360
heatmap(matrix=[[1.0,0.6,0.4,0.5,-0.2],[0.6,1.0,0.8,0.7,-0.5],[0.4,0.8,1.0,0.2,0.1],[0.5,0.7,0.2,1.0,-0.6],[-0.2,-0.5,0.1,-0.6,1.0]], rows=["Age","Income","Spend","Savings","Debt"], cols=["Age","Income","Spend","Savings","Debt"], title="Correlation Heatmap", scaleLabel="Correlation")
\`\`\`

A diverging color scale separates positive correlations (red) from negative correlations (blue), while the diagonal remains \`+1.0\`.

\`\`\`ad center width="92%" caption="Fig 3: SVG vs Canvas Comparison & Stacked Area"
domain data
size 620 250
compareCards(leftTitle="SVG", leftSub="DOM elements (retained mode)", leftBullets=["+ Scales cleanly", "+ CSS / events per shape", "- Slow with 10k+ shapes"], rightTitle="Canvas", rightSub="Pixels by script (immediate mode)", rightBullets=["+ Very fast for big data", "+ Good for animation", "- No per-shape events"])
\`\`\`

\`\`\`ad center width="92%" caption="Fig 4: 2-D Texture Mapping onto 3-D Sphere"
domain data
size 600 260
textureSphere(label="3-D textured sphere")
\`\`\`
`,

  geo: `# Geological & Earth Science Diagrams

\`\`\`ad right width="48%" caption="Fig 1: Normal Fault Cross-Section"
domain geo
size 520 320
fault(type="normal", throw=28, label="Normal Faulting")
\`\`\`

In a **normal fault**, tensional tectonic stress causes the hanging wall block to slide downward relative to the footwall along an inclined fault plane.

\`\`\`ad left width="48%" caption="Fig 2: Earth Interior Cross-Section"
domain geo
size 540 320
earthLayers(title="Earth Cross-Section")
\`\`\`

Seismic wave refraction reveals Earth's concentric compositional shells: Crust, Upper Mantle, Lower Mantle, liquid Outer Core, and solid Inner Core.

\`\`\`ad center width="92%" caption="Fig 3: Folded Sedimentary Strata with Lithology Patterns"
domain geo
size 640 320
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.3)
layer("Limestone", lithology="limestone", thickness=1.4)
layer("Shale", lithology="shale", thickness=1.2)
layer("Conglomerate", lithology="conglomerate", thickness=1.2)
strata(foldAmplitude=16, foldFrequency=1.8, title="Folded Anticline & Syncline")
\`\`\`

\`\`\`ad center width="90%" caption="Fig 4: 3D Block with Igneous Intrusion & Elevation Contours"
domain geo
size 620 300
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Sandstone", lithology="sandstone", thickness=1.4)
layer("Basalt", lithology="basalt", thickness=1.2)
geoBlock(intrusion=true, title="3D Geological Block & Magma Intrusion")
\`\`\`
`,
};

const md = new MarkdownIt({ html: true, linkify: true }).use(markdownItAkshaDiagrams);

const editor = document.getElementById('mdEditor') as HTMLTextAreaElement;
const preview = document.getElementById('mdPreview') as HTMLElement;
const presetSelect = document.getElementById('presetSelect') as HTMLSelectElement;
const themeToggle = document.getElementById('themeToggle') as HTMLButtonElement;
const printBtn = document.getElementById('printBtn') as HTMLButtonElement;
const renderStatus = document.getElementById('renderStatus') as HTMLElement;

let renderNonce = 0;

/**
 * Renders Markdown immediately via markdown-it (sync), then upgrades any `arch` blocks
 * with async ELK layout for maximum visual fidelity in the browser playground.
 */
async function renderMarkdown() {
  const nonce = ++renderNonce;
  const src = editor.value;
  const start = performance.now();

  // Render initial Markdown + sync diagrams immediately
  preview.innerHTML = md.render(src);

  // Upgrade fenced `arch` blocks via async ELK layout
  const archBlocks: Array<{ meta: string; code: string }> = [];
  const fenceRe = /```ad([^\n]*)\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = fenceRe.exec(src)) !== null) {
    if (/\bdomain\s*=?\s*arch\b|\bnode\s*\(/.test(m[2]) || /\barch\b/.test(m[1])) {
      archBlocks.push({ meta: m[1].trim(), code: m[2] });
    }
  }

  if (archBlocks.length > 0) {
    const figures = Array.from(preview.querySelectorAll('figure.ad-figure'));
    const archFigures = figures.filter((f) => f.querySelector('svg.ad-domain-arch'));
    for (let i = 0; i < Math.min(archBlocks.length, archFigures.length); i++) {
      const upgraded = await renderAd(archBlocks[i].code, {}, archBlocks[i].meta);
      if (nonce !== renderNonce) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = upgraded.html;
      if (tmp.firstElementChild) {
        archFigures[i].replaceWith(tmp.firstElementChild);
      }
    }
  }

  const elapsed = Math.round(performance.now() - start);
  renderStatus.textContent = `Rendered in ${elapsed} ms`;
}

let debounceTimer: number | undefined;
editor.addEventListener('input', () => {
  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    void renderMarkdown();
  }, 120);
});

presetSelect.addEventListener('change', () => {
  const key = presetSelect.value;
  editor.value = PRESETS[key] ?? PRESETS.all;
  void renderMarkdown();
});

themeToggle.addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  themeToggle.textContent = next === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
});

printBtn.addEventListener('click', () => {
  window.print();
});

editor.value = PRESETS.all;
void renderMarkdown();
