export interface SubjectArticlePreset {
  id: string;
  category: string;
  label: string;
  meta: string;
  code: string;
  markdown: string;
}

export const subjectArticlePresets: SubjectArticlePreset[] = [
  {
    id: 'physics-3up',
    category: 'Physics (NCERT)',
    label: 'Physics: RC Circuit, Harmonic Motion & Optics (3 Diagrams)',
    meta: 'right width="48%" caption="Fig 1: Series RC Network"',
    code: `domain physics
size 520 220
line([80, 65], [150, 65], strokeWidth=2)
resistor([150, 65], [300, 65], label="$R = 10\\,\\Omega$")
line([300, 65], [430, 65], strokeWidth=2)
line([430, 65], [430, 155], strokeWidth=2)
capacitor([430, 155], [260, 155], label="$C = 470\\,\\mu F$")
line([260, 155], [80, 155], strokeWidth=2)
line([80, 155], [80, 65], strokeWidth=2)
text(115, 110, "$V_{in}$", fontSize=13)`,
    markdown: `# Classical Mechanics, Circuits & Ray Optics

## Transient Response of a Series RC Network

\`\`\`ad right width="48%" caption="Figure 1: Series Resistor-Capacitor Loop"
domain physics
size 520 210
line([80, 60], [150, 60], strokeWidth=2)
resistor([150, 60], [300, 60], label="$R = 10\\,\\Omega$")
line([300, 60], [430, 60], strokeWidth=2)
line([430, 60], [430, 150], strokeWidth=2)
capacitor([430, 150], [260, 150], label="$C = 470\\,\\mu F$")
line([260, 150], [80, 150], strokeWidth=2)
line([80, 150], [80, 60], strokeWidth=2)
text(115, 105, "$V_{in}$", fontSize=13)
\`\`\`

Charging a capacitor \`C = 470 uF\` through series resistor \`R = 10 Ohm\` follows an exponential voltage curve governed by time constant \`tau = R * C\`. At \`t = tau\`, capacitor potential reaches **63.2%** of applied source \`V_in\`, cleanly separating transient charging from steady-state open-circuit behavior.

---

## Simple Harmonic Motion: Mass-Spring Oscillator

\`\`\`ad left width="48%" caption="Figure 2: Hooke's Law Restoring Force"
domain physics
size 500 220
wall(40, 40, 140, orientation="vertical")
spring(from=[40, 110], to=[200, 110], coils=9, label="$k$")
mass(200, 76, 82, 68, label="$m$")
vector([282, 110], [415, 110], label="$F = -kx$", color="#ef4444")
\`\`\`

According to Hooke's Law, displacing mass \`m\` by \`x\` produces a restoring force \`F = -kx\` opposite to displacement. Solving \`m x'' = -kx\` yields angular frequency \`omega_0 = sqrt(k/m)\` and period \`T = 2 pi sqrt(m/k)\`, independent of amplitude for ideal elastic springs.

---

## Refraction Through a Thin Convex Lens

\`\`\`ad center width="82%" caption="Figure 3: Principal Focus & Ray Convergence"
domain physics
size 540 205
lens(270, 102, type="convex", height=130, focalLength=105, label="Convex Lens")
arrow([85, 62], [268, 62], color="#ef4444", label="Parallel Ray")
arrow([272, 62], [455, 142], color="#ef4444")
arrow([85, 142], [455, 62], color="#2563eb", label="Optical Axis")
\`\`\`

Paraxial rays entering parallel to the principal axis converge through the second principal focus \`F\`, while rays passing through the optical centre remain undeviated, obeying the thin-lens formula \`1/f = 1/v - 1/u\`.`,
  },
  {
    id: 'biology-3up',
    category: 'Biology (NCERT)',
    label: 'Biology: Membrane, Glycolysis Feedback & DNA (3 Diagrams)',
    meta: 'left width="48%" caption="Figure 8.4 Fluid Mosaic Lipid Bilayer"',
    code: `domain bio
size 520 200
bilayer(from=[30, 100], to=[490, 100], spacing=16, wave=6)`,
    markdown: `# 8.4 Plasma Membrane, Signaling & Nucleic Acids

## 8.4.1 Fluid Mosaic Model of the Plasma Membrane

\`\`\`ad left width="48%" caption="Figure 8.4 Amphipathic phospholipid bilayer"
domain bio
size 500 185
bilayer(from=[30, 92], to=[470, 92], spacing=16, wave=6)
\`\`\`

Proposed by **Singer and Nicolson (1972)**, the plasma membrane is a quasi-fluid phospholipid bilayer where hydrophilic polar phosphate heads face outward toward aqueous environments and hydrophobic fatty-acid tails shield the interior—permitting lateral protein diffusion and selective transport.

---

## 10.2.1 Allosteric Feedback Control in Glycolysis

\`\`\`ad right width="48%" caption="Figure 10.2 Hexokinase inhibition by G6P"
domain bio
size 540 205
pathwayNode("glu", "Glucose", shape="metabolite", x=95, y=102)
pathwayNode("hk", "Hexokinase", shape="enzyme", x=270, y=102)
pathwayNode("g6p", "G6P", shape="metabolite", x=445, y=102)
pathwayEdge("glu", "hk", type="activate", label="substrate")
pathwayEdge("hk", "g6p", type="activate", label="ATP -> ADP")
pathwayEdge("g6p", "hk", type="inhibit", bend=-60, label="allosteric inhibition")
\`\`\`

During the first committed step of glycolysis, **Hexokinase** phosphorylates glucose into **Glucose-6-phosphate (G6P)**. When cellular G6P rises, it binds an allosteric regulatory site on Hexokinase to **inhibit** excess phosphorylation and conserve ATP.

---

## 6.1.1 DNA Double Helix & Receptor Transcription Cascade

\`\`\`ad center width="86%" caption="Figure 6.1 Antiparallel DNA duplex & RTK-MAPK signal transduction"
domain bio
size 600 220
dna(x=165, y=62, length=270, turns=3)
pathwayNode("rtk", "RTK Receptor", shape="receptor", x=145, y=170)
pathwayNode("mapk", "MAPK Kinase", shape="enzyme", x=350, y=170)
pathwayNode("gene", "Gene Target", shape="metabolite", x=515, y=170)
pathwayEdge("rtk", "mapk", type="activate", label="phosphorylate")
pathwayEdge("mapk", "gene", type="activate", label="transcribe")
\`\`\`

Extracellular ligands activate transmembrane **RTK** receptors, triggering phosphorylation cascades (**MAPK**) that regulate transcription along antiparallel \`A=T\` and \`G=C\` base pairs inside the **DNA double helix**.`,
  },
  {
    id: 'math-3up',
    category: 'Mathematics (NCERT)',
    label: 'Mathematics: Taylor Series, Triangle & Integrals (3 Diagrams)',
    meta: 'center width="86%" caption="Figure 8.3 Area bounded by sin(x) & Maclaurin Curve"',
    code: `domain math
size 540 260
axes(x=[-4, 4], y=[-1.5, 1.5], grid=true, xLabel="x", yLabel="f(x)")
area("sin(x)", from=0, to=3.14159, color="#10b981", opacity=0.22)
plot("sin(x)", label="$\\\\sin(x)$", color="#2563eb")
plot("x - (x^3)/6", label="$x - x^3/6$", color="#f59e0b", dash="6 4")
tangent("sin(x)", at=1.0, label="Tangent (x=1)", color="#ef4444")`,
    markdown: `# Calculus, Geometry & Series Approximations

## 8.2 Definite Integral & Maclaurin Linearisation

\`\`\`ad center width="84%" caption="Figure 8.3 Definite integral of sin(x) over [0, pi] & tangent at x=1"
domain math
size 560 240
axes(x=[-4, 4], y=[-1.5, 1.5], grid=true, xLabel="x", yLabel="f(x)")
area("sin(x)", from=0, to=3.14159, color="#10b981", opacity=0.22)
plot("sin(x)", label="$\\\\sin(x)$", color="#2563eb")
plot("x - (x^3)/6", label="$x - x^3/6$", color="#f59e0b", dash="6 4")
tangent("sin(x)", at=1.0, label="Tangent", color="#ef4444")
\`\`\`

Integrating \`sin(x)\` over \`[0, pi]\` gives exact area **2 sq. units**, while the 3rd-order polynomial \`x - x^3/6\` closely hugs \`sin(x)\` near the origin before diverging past \`|x| > 2.4\`.

---

## 10.1 Right Triangle Trigonometry

\`\`\`ad right width="46%" caption="Figure 10.1 3-4-5 right triangle with right-angle marker"
domain math
size 460 250
axes(x=[-1, 6], y=[-1, 4.2], grid=true)
triangle(A=[0, 0], B=[4, 0], C=[0, 3], labels=["A", "B", "C"], coords="math", angles=true)
angleArc(vertex=[0, 0], p1=[4, 0], p2=[0, 3], rightAngle=true, coords="math")
\`\`\`

For right triangle \`ABC\` with \`angle A = 90°\`, side lengths \`(3, 4, 5)\` satisfy \`3^2 + 4^2 = 5^2\`, giving trigonometric ratios \`sin B = 3/5\` and \`cos B = 4/5\`.

---

## 6.3 Exponential Relaxation & Slope

\`\`\`ad left width="48%" caption="Figure 6.3 First-order exponential decay envelope"
domain math
size 500 240
axes(x=[0, 5], y=[0, 4.5], grid=true, xLabel="t", yLabel="y(t)")
area("4 * exp(-0.6 * x)", from=0, to=4.2, color="#0ea5e9", opacity=0.22)
plot("4 * exp(-0.6 * x)", label="$4e^{-0.6t}$", color="#0ea5e9")
tangent("4 * exp(-0.6 * x)", at=1.2, label="Slope", color="#ef4444")
\`\`\`

First-order decay \`y(t) = 4e^(-0.6t)\` falls smoothly with instantaneous rate \`dy/dt = -0.6 y(t)\`, yielding a constant half-life \`t_{1/2} = ln(2)/0.6\`.`,
  },
  {
    id: 'chemistry-3up',
    category: 'Chemistry (NCERT)',
    label: 'Chemistry: Aspirin, Esterification & Mechanism (3 Diagrams)',
    meta: 'right width="48%" caption="Figure 12.6 Aspirin Synthesis via SMILES"',
    code: `domain chem
size 540 215
molecule("O=C(O)c1ccccc1O", x=115, y=105, scale=0.8, label="Salicylic Acid")
reactionArrow([195, 105], [335, 105], top="Ac2O", bottom="H3PO4")
molecule("CC(=O)Oc1ccccc1C(=O)O", x=435, y=105, scale=0.75, label="Aspirin")`,
    markdown: `# 12.7 Organic Reactions, Alkaloids & Mechanisms

## 12.7.1 Acetylation of Salicylic Acid (Aspirin Synthesis)

\`\`\`ad right width="48%" caption="Figure 12.6 Synthesis of Acetylsalicylic Acid"
domain chem
size 540 210
molecule("O=C(O)c1ccccc1O", x=115, y=102, scale=0.8, label="Salicylic Acid")
reactionArrow([195, 102], [335, 102], top="Ac2O", bottom="H3PO4")
molecule("CC(=O)Oc1ccccc1C(=O)O", x=435, y=102, scale=0.75, label="Aspirin")
\`\`\`

Treating **salicylic acid** with acetic anhydride (\`Ac2O\`) under catalytic \`H3PO4\` converts the phenolic hydroxyl group into an ester linkage, yielding **acetylsalicylic acid (Aspirin)** and acetic acid.

---

## 12.7.2 Reversible Fischer Esterification

\`\`\`ad left width="48%" caption="Figure 12.7 Acid-catalysed equilibrium esterification"
domain chem
size 520 205
molecule("CC(=O)O", x=100, y=100, scale=0.85, label="Acetic Acid")
reactionArrow([175, 100], [330, 100], top="EtOH, H+", bottom="reflux", reversible=true)
molecule("CC(=O)OCC", x=420, y=100, scale=0.85, label="Ethyl Acetate")
\`\`\`

Carboxylic acids react reversibly with alcohols in mineral acid catalyst; continuously distilling water shifts equilibrium rightward toward **Ethyl Acetate** via Le Chatelier's principle.

---

## 12.7.3 Nucleophilic Carbonyl Attack & Curved Arrows

\`\`\`ad center width="86%" caption="Figure 12.8 Polarised C=O addition with curved electron-pushing arrow"
domain chem
size 580 215
molecule("CC=O", x=125, y=110, scale=0.9, label="Acetaldehyde")
electronArrow([165, 60], [132, 90], bend=-24, color="#ef4444")
reactionArrow([225, 110], [360, 110], top="1. Nu-", bottom="2. H3O+")
molecule("CC(O)CCO", x=465, y=110, scale=0.82, label="Aldol Adduct")
\`\`\`

Electronegative oxygen polarises the carbonyl bond, inviting nucleophilic attack perpendicular to the trigonal \`sp2\` plane while shifting pi electrons onto oxygen.`,
  },
  {
    id: 'dataviz-3up',
    category: 'Data Viz & Charts',
    label: 'Data Viz: Donut, Bubble Plot & Grouped Bars (3 Diagrams)',
    meta: 'left width="48%" caption="Figure 1: Developer Acquisition Channels"',
    code: `domain data
size 520 270
slice("Organic", 46, "#2563eb")
slice("GitHub", 26, "#7c3aed")
slice("Docs", 18, "#059669")
slice("Social", 10, "#f59e0b")
donutChart(title="Acquisition Channels")`,
    markdown: `# Product Telemetry, Portfolio & Revenue Report

## 1. Acquisition Channels & Organic Discovery

\`\`\`ad left width="48%" caption="Figure 1: Developer acquisition mix by channel"
domain data
size 520 260
slice("Organic", 46, "#2563eb")
slice("GitHub", 26, "#7c3aed")
slice("Docs", 18, "#059669")
slice("Social", 10, "#f59e0b")
donutChart(title="Developer Acquisition")
\`\`\`

Organic search and GitHub repository discovery account for **72% of total adoption**, confirming that reproducible Markdown documentation examples and rich OpenGraph metadata directly compound developer onboarding.

---

## 2. Three-Dimensional Feature Prioritisation Matrix

\`\`\`ad right width="48%" caption="Figure 2: Feature Impact vs Effort vs Reach"
domain data
size 540 270
bubble(1.4, 32, 16, "CLI")
bubble(2.3, 64, 32, "Playground")
bubble(3.6, 52, 24, "Remark")
bubble(4.4, 84, 42, "Charts")
bubblePlot(title="Impact vs Engineering Effort", xLabel="Effort (Weeks)", yLabel="Impact")
\`\`\`

Encoding effort (\`X\`), user impact (\`Y\`), and adoption reach (\`size\`) surfaces high-ROI deliverables—identifying **Playground** and **Charts** as standout product multipliers.

---

## 3. Quarterly Recurring Revenue Growth

\`\`\`ad center width="86%" caption="Figure 3: Grouped quarterly ARR across subscription plans"
domain data
size 580 265
series("Starter", [28, 34, 42, 51])
series("Pro", [46, 55, 68, 82])
series("Enterprise", [19, 29, 41, 64])
barChart(categories=["Q1", "Q2", "Q3", "Q4"], title="Quarterly ARR ($k)", yLabel="USD ($k)")
\`\`\`

All three plan tiers expanded consecutively across Q1–Q4, led by **Enterprise** adoption rising **3.4x** after shipping automated HTML-to-PDF and architecture diagram workflows.`,
  },
  {
    id: 'software-engineering-3up',
    category: 'Software Engineering',
    label: 'Software Eng: ELK Mesh, Trade-Offs & Pipeline (3 Diagrams)',
    meta: 'center width="90%" theme="blueprint" caption="Figure 1: Edge-to-Postgres Architecture"',
    code: `domain arch
direction RIGHT
size 640 235
node("cdn", "Edge CDN", type="client", sublabel="Cloudflare")
node("api", "API Gateway", type="service", sublabel="REST")
node("cache", "Redis", type="cache", sublabel="Hot Keys")
node("mq", "Kafka", type="queue", sublabel="Events")
node("db", "Postgres", type="db", sublabel="Primary")
edge("cdn", "api", weight=2, label="TLS")
edge("api", "cache", weight=1, label="Lookup", style="dashed")
edge("api", "mq", weight=3, label="Emit")
edge("mq", "db", weight=2, label="Commit")`,
    markdown: `# RFC-014: Event-Driven Cloud Ingestion & Rendering

## 1. Distributed Edge-to-Storage Topology

\`\`\`ad center width="90%" theme="blueprint" caption="Figure 1: Orthogonal ELK auto-routed service architecture"
domain arch
direction RIGHT
size 640 225
node("cdn", "Edge CDN", type="client", sublabel="Cloudflare")
node("api", "API Gateway", type="service", sublabel="REST")
node("cache", "Redis", type="cache", sublabel="Hot Keys")
node("mq", "Kafka", type="queue", sublabel="Events")
node("db", "Postgres", type="db", sublabel="Primary")
edge("cdn", "api", weight=2, label="TLS")
edge("api", "cache", weight=1, label="Lookup", style="dashed")
edge("api", "mq", weight=3, label="Emit")
edge("mq", "db", weight=2, label="Commit")
\`\`\`

Incoming traffic terminates TLS at **Edge CDN** before routing through the **API Gateway**. Read-heavy metadata hits **Redis**, while asynchronous state transitions flow durably via **Kafka** into **PostgreSQL**.

---

## 2. Architectural Trade-Off Evaluation

\`\`\`ad left width="48%" caption="Figure 2: Monolith vs Event-Driven Pipeline"
domain data
size 540 230
compareCards(leftTitle="Monolith", leftSub="Single Deployable", leftBullets=["+ Zero network hops", "+ Simple ACID txns", "- Shared blast radius"], leftColor="#64748b", rightTitle="Event Mesh", rightSub="Decoupled Queues", rightBullets=["+ Backpressure safety", "+ Isolated scaling", "- Needs idempotency"], rightColor="#2563eb")
\`\`\`

Decoupling ingestion workers isolates bursty rendering spikes behind bounded Kafka queues, preventing slow PDF export jobs from starving latency-sensitive API endpoints.

---

## 3. Zero-DOM Diagram Compilation Stages

\`\`\`ad right width="48%" caption="Figure 3: Markdown DSL Compiler Pipeline"
domain data
size 540 165
flowSteps(steps=["Markdown", "Parser", "ELK / Math", "SVG / PDF"], direction="horizontal")
\`\`\`

Every pipeline step executes deterministically in Node.js and browsers so engineering RFCs, PR docs, and A4 technical specs render identically everywhere.`,
  },
  {
    id: 'geology-3up',
    category: 'Geology',
    label: 'Geology: Faults, Earth Interior & Folded Strata (3 Diagrams)',
    meta: 'right width="48%" caption="Figure 1: Compressional Reverse Fault"',
    code: `domain geo
size 520 260
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.2)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Shale", lithology="shale", thickness=1.1)
fault("reverse", throw=28, title="Reverse Fault")`,
    markdown: `# Structural Geology, Crustal Shells & Stratigraphy

## 1. Reverse Thrust Faulting

\`\`\`ad right width="48%" caption="Figure 1: Hanging wall uplift along a reverse fault"
domain geo
size 520 250
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.2)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Shale", lithology="shale", thickness=1.1)
fault("reverse", throw=28, title="Reverse Fault")
\`\`\`

Under compressional tectonic stress, the hanging wall block displaces upward relative to the footwall along an inclined fault plane, thrusting older **Shale** and **Limestone** over younger units.

---

## 2. Concentric Shells of Earth's Interior

\`\`\`ad left width="48%" caption="Figure 2: Earth Core, Mantle & Crust Cross-Section"
domain geo
size 500 260
earthLayers(250, 140, 105, title="Earth Interior")
\`\`\`

Seismic P-wave and S-wave shadow zones constrain the boundary depths separating solid **Crust**, convecting **Mantle**, molten **Outer Core**, and crystalline iron-nickel **Inner Core**.

---

## 3. Folded Sedimentary Anticline & Syncline

\`\`\`ad center width="86%" caption="Figure 3: Lithologic patterns across folded sedimentary horizons"
domain geo
size 580 245
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.2)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Shale", lithology="shale", thickness=1.1)
strata(foldAmplitude=14, foldFrequency=1.8, title="Folded Anticline & Syncline")
\`\`\`

Ductile compression warps horizontal sedimentary beds into alternating **anticline** crests and **syncline** troughs with standardised USGS-inspired hatch fills.`,
  },
];
