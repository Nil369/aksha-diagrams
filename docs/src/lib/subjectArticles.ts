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
    category: 'Physics (Textbook)',
    label: 'Physics: Circuits, Oscillations, Optics & Waves (5 Diagrams)',
    meta: 'right width="48%" caption="Fig 1.1: Series RC Charging Network"',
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
    markdown: `# Chapter 1: Classical Mechanics, Circuits & Ray Optics

## 1.1 Transient Response of a Series RC Network

\`\`\`ad right width="48%" caption="Figure 1.1: Series Resistor-Capacitor Loop"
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

When a constant DC potential $V_{\\text{in}}$ is applied across a resistor $R$ and an uncharged capacitor $C$ connected in series, Kirchhoff's voltage law requires that the sum of resistive and capacitive voltage drops equals the source voltage at every instant:

\`V_in = I(t) * R + Q(t) / C = R * (dQ/dt) + Q / C\`

Solving this first-order linear differential equation with initial condition \`Q(0) = 0\` yields an exponential charging law governed by the **RC time constant** \`tau = R * C\`:

- At \`t = tau\`, the capacitor reaches **63.2%** of its final steady-state charge \`Q_max = C * V_in\`.
- At \`t = 3 * tau\`, charging is **95.0%** complete, while current \`I(t) = (V_in / R) * exp(-t / tau)\` decays correspondingly.
- After \`t >= 5 * tau\` (**99.3%**), the capacitor acts effectively as an open circuit for steady DC signals while still passing high-frequency AC components.

For the circuit values shown in **Figure 1.1** (\`R = 10 Ohm\`, \`C = 470 uF\`), the characteristic time constant is \`tau = 4.7 ms\`.

---

## 1.2 Simple Harmonic Motion & Restoring Dynamics

\`\`\`ad left width="48%" caption="Figure 1.2: Hooke's Law Spring-Mass Oscillator"
domain physics
size 500 230
wall(40, 40, 150, orientation="vertical")
spring(from=[40, 115], to=[200, 115], coils=9, label="$k$")
mass(200, 81, 82, 68, label="$m$")
vector([282, 115], [415, 115], label="$F = -kx$", color="#ef4444")
math(241, 192, "\\\\omega_0 = \\\\sqrt{\\\\frac{k}{m}}", size=16)
\`\`\`

According to **Hooke's Law**, displacing an elastic block of mass \`m\` by distance \`x\` from its static equilibrium position produces a linear restoring force \`F = -kx\` directed opposite to the displacement vector. Applying Newton's second law gives the canonical harmonic equation:

\`m * (d^2x / dt^2) + k * x = 0\`

Its general solution \`x(t) = A * cos(omega_0 * t + phi)\` oscillates with natural angular frequency \`omega_0 = sqrt(k/m)\` and period \`T = 2 * pi * sqrt(m/k)\`—remarkably independent of oscillation amplitude \`A\` in the linear elastic regime.

| Mechanical Quantity | Symbol | Expression | Physical Meaning |
| --- | --- | --- | --- |
| Angular frequency | \`omega_0\` | \`sqrt(k / m)\` | Radians swept per second |
| Total mechanical energy | \`E\` | \`0.5 * k * A^2\` | Sum of kinetic + elastic potential |
| Maximum velocity | \`v_max\` | \`omega_0 * A\` | Attained at equilibrium \`x = 0\` |
| Maximum acceleration | \`a_max\` | \`omega_0^2 * A\` | Attained at turning points \`x = ±A\` |

---

## 1.3 Underdamped Envelope & Viscous Dissipation

\`\`\`ad center width="86%" caption="Figure 1.3: Underdamped Harmonic Decay with Exponential Envelope"
domain physics
size 580 250
waveform(type="damped", cycles=4, damping=0.42, title="Underdamped Oscillation (zeta < 1)")
\`\`\`

Real mechanical and electrical resonators lose energy through viscous drag or ohmic resistance \`b\`, modifying the equation of motion to \`m x'' + b x' + k x = 0\`. Depending on the dimensionless damping ratio \`zeta = b / (2 * sqrt(m * k))\`, three regimes emerge:

1. **Underdamped (\`zeta < 1\`)**: Oscillatory motion decays within the exponential envelope \`±A * exp(-gamma * t)\` at slightly shifted frequency \`omega_d = omega_0 * sqrt(1 - zeta^2)\`.
2. **Critically damped (\`zeta = 1\`)**: The system returns to equilibrium in minimum time without overshoot—ideal for analog meter needles and door closers.
3. **Overdamped (\`zeta > 1\`)**: Viscous drag dominates, producing slow monotonic relaxation.

---

## 1.4 Ray Tracing Through a Converging Thin Lens

\`\`\`ad right width="48%" caption="Figure 1.4: Principal Ray Convergence in a Convex Lens"
domain physics
size 540 245
rayOptics(element="convex-lens", focalLength=90, objectDist=155, title="Convex Lens Image Formation")
\`\`\`

In geometric optics, paraxial rays from an object placed beyond the focal length \`f\` refract through a converging lens according to three principal construction rules:

- **Parallel ray**: Enters parallel to the principal optical axis and emerges through the far focal point \`F'\`.
- **Central ray**: Passes through the optical centre \`O\` with negligible lateral shift.
- **Focal ray**: Passes through the near focal point \`F\` and exits parallel to the optical axis.

The object distance \`u\`, image distance \`v\`, and focal length \`f\` satisfy the **Gaussian thin-lens equation** \`1/f = 1/v - 1/u\`, producing an inverted real image when \`|u| > f\` and an upright magnified virtual image when \`|u| < f\`.

---

## 1.5 Free-Body Decomposition on an Inclined Plane

\`\`\`ad center width="82%" caption="Figure 1.5: Normal, Gravitational & Frictional Forces on a Ramp"
domain physics
size 540 265
freeBody(type="incline", angle=30, massLabel="$m$", friction=true, title="Inclined Plane Free-Body Analysis")
\`\`\`

Resolving gravity \`mg\` parallel and perpendicular to an incline of angle \`theta = 30°\` decouples motion along the ramp from normal contact equilibrium: \`N = mg * cos(theta)\` balances the perpendicular component, while net down-slope acceleration \`a = g * (sin(theta) - mu_k * cos(theta))\` governs sliding once static friction is overcome.`,
  },
  {
    id: 'biology-3up',
    category: 'Biology (Textbook)',
    label: 'Biology: Human Heart, Membranes, Pathways, DNA & Neuron (5 Diagrams)',
    meta: 'center width="86%" caption="Figure 2.1: Interactive cardiovascular plate — hover structures in Preview or toggle quiz labels."',
    code: `domain biology
size 820 560
theme light
title "Human Heart — Anterior Frontal View"
caption "Figure 2.1: Interactive cardiovascular plate — hover structures in Preview or toggle quiz labels."

heart(
  view="anterior",
  labels=true,
  highlight=["left-ventricle", "aortic-arch"]
)`,
    markdown: `# Chapter 2: Human Anatomy, Cellular Membranes & Organ Physiology

## 2.1 Anterior Cardiovascular Anatomy & Systemic Outflow

\`\`\`ad center width="86%" caption="Figure 2.1: Interactive cardiovascular plate — hover structures in Preview or toggle quiz labels."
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
\`\`\`

Deoxygenated venous blood enters the **right atrium**, passes through the tricuspid valve into the **right ventricle**, and pumps via the pulmonary trunk to alveolar capillaries. Oxygenated blood returns to the **left atrium** and enters the thick-walled **left ventricle**, which generates high systolic pressure (\`~120 mmHg\`) to propel blood through the **aortic arch** to systemic tissues.

---

## 2.2 Fluid Mosaic Architecture of the Plasma Membrane

\`\`\`ad left width="48%" caption="Figure 2.2: Amphipathic Phospholipid Bilayer"
domain bio
size 500 185
bilayer(from=[30, 92], to=[470, 92], spacing=16, wave=6, proteins=true)
\`\`\`

Proposed by **Singer and Nicolson (1972)**, the plasma membrane is a selectively permeable, quasi-fluid **phospholipid bilayer** roughly 7–10 nm thick. Each phospholipid molecule is **amphipathic**:

- **Hydrophilic phosphate heads** carry polar charges that form hydrogen bonds with both extracellular fluid and intracellular cytosol.
- **Hydrophobic fatty-acyl tails** aggregate inward away from water, establishing an apolar barrier that blocks free diffusion of ions and large polar solutes.
- **Integral and peripheral proteins** span or associate with the bilayer to mediate facilitated transport, enzymatic catalysis, and transmembrane signal transduction.

Unsaturated \`cis\`-double bonds introduce kinks in fatty-acid tails that prevent tight crystalline packing, maintaining optimal membrane fluidity across physiological temperatures.

---

## 2.2 Allosteric Feedback Control in Glycolysis

\`\`\`ad right width="48%" caption="Figure 2.2: Hexokinase Inhibition by Glucose-6-Phosphate"
domain bio
size 540 205
pathwayNode("glu", "Glucose", shape="metabolite", x=95, y=102)
pathwayNode("hk", "Hexokinase", shape="enzyme", x=270, y=102)
pathwayNode("g6p", "G6P", shape="metabolite", x=445, y=102)
pathwayEdge("glu", "hk", type="activate", label="substrate")
pathwayEdge("hk", "g6p", type="activate", label="ATP -> ADP")
pathwayEdge("g6p", "hk", type="inhibit", bend=-60, label="allosteric inhibition")
\`\`\`

Cellular metabolism conserves ATP by coupling irreversible committed steps to downstream product feedback. In the opening reaction of glycolysis, **Hexokinase** transfers a terminal phosphoryl group from ATP onto glucose to trap **Glucose-6-phosphate (G6P)** inside the cytosol.

When downstream glycolytic flux slows, accumulated G6P binds an allosteric regulatory pocket on Hexokinase, inducing a conformational shift that **inhibits** further phosphorylation until energy demand rises again.

---

## 2.3 Nucleic Acid Complementarity & RTK-MAPK Signaling

\`\`\`ad center width="88%" caption="Figure 2.3: Antiparallel DNA Duplex & Receptor Tyrosine Kinase Cascade"
domain bio
size 600 220
dna(x=165, y=62, length=270, turns=3)
pathwayNode("rtk", "RTK Receptor", shape="receptor", x=145, y=170)
pathwayNode("mapk", "MAPK Kinase", shape="enzyme", x=350, y=170)
pathwayNode("gene", "Gene Target", shape="metabolite", x=515, y=170)
pathwayEdge("rtk", "mapk", type="activate", label="phosphorylate")
pathwayEdge("mapk", "gene", type="activate", label="transcribe")
\`\`\`

Extracellular growth factors dimerize transmembrane **Receptor Tyrosine Kinases (RTKs)**, triggering sequential **MAPK** serine/threonine phosphorylation cascades that enter the nucleus and modulate transcription factors bound to specific grooves of the antiparallel **DNA double helix** (\`A=T\`, \`G=C\`).

---

## 2.4 Neuronal Excitation & Hodgkin–Huxley Conductances

\`\`\`ad left width="48%" caption="Figure 2.4: Action Potential Depolarization & Repolarization"
domain bio
size 540 270
actionPotential(title="Neuronal Action Potential")
\`\`\`

At rest (\`-70 mV\`), the neuronal membrane is maintained by the electrogenic \`Na+/K+-ATPase\` pump and open leak \`K+\` channels. Once graded synaptic currents depolarize the axon hillock past threshold (\`-55 mV\`), voltage-gated **Na+ channels** open regeneratively, driving membrane potential toward \`+35 mV\`.

Rapid Na+ channel inactivation paired with delayed **K+ channel** activation restores negative resting potential and briefly hyperpolarizes the membrane (\`refractory period\`), ensuring **unidirectional action potential propagation** along myelinated axons.

| Phase | Dominant Channel State | Membrane Potential | Key Physiological Event |
| --- | --- | --- | --- |
| Resting state | \`K+\` leak open | \`-70 mV\` | Maintained by \`Na+/K+\` pump |
| Depolarization | Voltage-gated \`Na+\` open | \`-55 mV -> +35 mV\` | All-or-nothing regenerative spike |
| Repolarization | \`Na+\` inactivated, \`K+\` open | \`+35 mV -> -80 mV\` | Rapid potassium efflux |
| Recovery | Gates reset | Returns to \`-70 mV\` | Absolute/relative refractory period |

---
`,
  },
  {
    id: 'math-3up',
    category: 'Mathematics (Textbook)',
    label: 'Mathematics: Integrals, Riemann Sums, Unit Circle & Geometry (5 Diagrams)',
    meta: 'center width="86%" caption="Fig 3.1: Definite Integral & Maclaurin Approximation"',
    code: `domain math
size 540 260
axes(x=[-4, 4], y=[-1.5, 1.5], grid=true, xLabel="x", yLabel="f(x)")
area("sin(x)", from=0, to=3.14159, color="#10b981", opacity=0.22)
plot("sin(x)", label="$\\\\sin(x)$", color="#2563eb")
plot("x - (x^3)/6", label="$x - x^3/6$", color="#f59e0b", dash="6 4")
tangent("sin(x)", at=1.0, label="Tangent (x=1)", color="#ef4444")`,
    markdown: `# Chapter 3: Calculus, Trigonometry & Analytic Geometry

## 3.1 Definite Integrals & Maclaurin Series Expansion

\`\`\`ad center width="84%" caption="Figure 3.1: Definite Integral of sin(x) over [0, pi] & Cubic Taylor Approximation"
domain math
size 560 250
axes(x=[-4, 4], y=[-1.5, 1.5], grid=true, xLabel="x", yLabel="f(x)")
area("sin(x)", from=0, to=3.14159, color="#10b981", opacity=0.22)
plot("sin(x)", label="$\\\\sin(x)$", color="#2563eb")
plot("x - (x^3)/6", label="$x - x^3/6$", color="#f59e0b", dash="6 4")
tangent("sin(x)", at=1.0, label="Tangent", color="#ef4444")
\`\`\`

Evaluating the definite integral of \`sin(x)\` over \`[0, pi]\` by the **Fundamental Theorem of Calculus** yields:

\`integral_0^pi sin(x) dx = [-cos(x)]_0^pi = -(-1) - (-1) = 2 sq. units\`

Near \`x = 0\`, expanding \`sin(x)\` into its 3rd-order Maclaurin polynomial \`P_3(x) = x - x^3 / 6\` matches both slope and curvature at the origin, staying accurate within **1%** for \`|x| <= 1.0\` before diverging rapidly outside the interval of local convergence.

---

## 3.2 Riemann Sum Numerical Quadrature

\`\`\`ad left width="48%" caption="Figure 3.2: Midpoint Riemann Partition (n = 8)"
domain math
size 520 265
riemannSum(fn="0.22*x^2 + 0.5", from=0.4, to=3.6, n=8, method="midpoint", title="Midpoint Riemann Sum")
\`\`\`

When closed-form antiderivatives are unavailable, partitioning \`[a, b]\` into \`n\` uniform subintervals of width \`dx = (b - a) / n\` approximates the area as \`sum f(x_i*) * dx\`. Using the **midpoint rule** cancels linear slope error on each subinterval, achieving second-order \`O(1/n^2)\` convergence compared to \`O(1/n)\` for left- or right-endpoint rectangles.

---

## 3.3 Right Triangle Trigonometry & Coordinate Constructions

\`\`\`ad right width="46%" caption="Figure 3.3: 3-4-5 Right Triangle with Right-Angle Marker"
domain math
size 460 250
axes(x=[-1, 6], y=[-1, 4.2], grid=true)
triangle(A=[0, 0], B=[4, 0], C=[0, 3], labels=["A", "B", "C"], coords="math", angles=true)
angleArc(vertex=[0, 0], p1=[4, 0], p2=[0, 3], rightAngle=true, coords="math")
\`\`\`

In right triangle \`ABC\` with \`angle A = 90°\`, the Pythagorean identity \`a^2 + b^2 = c^2\` holds identically for side triple \`(3, 4, 5)\`, directly giving trigonometric ratios \`sin B = 3/5 = 0.6\`, \`cos B = 4/5 = 0.8\`, and \`tan B = 3/4 = 0.75\`.

| Angle \`theta\` | \`sin(theta)\` | \`cos(theta)\` | \`tan(theta)\` |
| --- | --- | --- | --- |
| \`0° (0)\` | \`0\` | \`1\` | \`0\` |
| \`30° (pi/6)\` | \`1/2\` | \`sqrt(3)/2\` | \`1/sqrt(3)\` |
| \`45° (pi/4)\` | \`sqrt(2)/2\` | \`sqrt(2)/2\` | \`1\` |
| \`60° (pi/3)\` | \`sqrt(3)/2\` | \`1/2\` | \`sqrt(3)\` |

---

## 3.4 Trigonometric Unit Circle & Projections

\`\`\`ad left width="48%" caption="Figure 3.4: Unit Circle Sine, Cosine & Tangent at 60°"
domain math
size 480 310
unitCircle(angle=60, specialAngles=true, sinCos=true, tan=true, title="Unit Circle (60°)")
\`\`\`

On the unit circle \`x^2 + y^2 = 1\`, any central angle \`theta\` measured counterclockwise from the positive x-axis maps directly to point \`(cos theta, sin theta)\`. The vertical segment inside the circle gives \`sin theta\`, the horizontal projection gives \`cos theta\`, and the intercept along the vertical tangent line \`x = 1\` gives \`tan theta\`.

---

## 3.5 Normal Probability Distribution & Confidence Intervals

\`\`\`ad center width="84%" caption="Figure 3.5: Standard Normal Density Shaded Across +/-1 Sigma"
domain math
size 560 255
distribution(type="normal", mu=0, sigma=1, shadeFrom=-1, shadeTo=1, title="Standard Normal N(0, 1)")
\`\`\`

The Gaussian probability density \`f(x) = (1 / sqrt(2*pi*sigma^2)) * exp(-(x - mu)^2 / (2*sigma^2))\` concentrates **68.27%** of total probability within one standard deviation \`[mu - sigma, mu + sigma]\`, **95.45%** within \`±2*sigma\`, and **99.73%** within \`±3*sigma\`.`,
  },
  {
    id: 'chemistry-3up',
    category: 'Chemistry (Textbook)',
    label: 'Chemistry: SMILES Reactions, Mechanisms, Energetics & Titration (5 Diagrams)',
    meta: 'right width="48%" caption="Fig 4.1: Aspirin Synthesis via SMILES"',
    code: `domain chem
size 540 215
molecule("O=C(O)c1ccccc1O", x=115, y=105, scale=0.8, label="Salicylic Acid")
reactionArrow([195, 105], [335, 105], top="Ac2O", bottom="H3PO4")
molecule("CC(=O)Oc1ccccc1C(=O)O", x=435, y=105, scale=0.75, label="Aspirin")`,
    markdown: `# Chapter 4: Organic Synthesis, Kinetics & Electrochemistry

## 4.1 Acetylation of Salicylic Acid (Aspirin Synthesis)

\`\`\`ad right width="48%" caption="Figure 4.1: Synthesis of Acetylsalicylic Acid"
domain chem
size 540 210
molecule("O=C(O)c1ccccc1O", x=115, y=102, scale=0.8, label="Salicylic Acid")
reactionArrow([195, 102], [335, 102], top="Ac2O", bottom="H3PO4")
molecule("CC(=O)Oc1ccccc1C(=O)O", x=435, y=102, scale=0.75, label="Aspirin")
\`\`\`

Treating **salicylic acid** with excess **acetic anhydride** (\`Ac2O\`) in the presence of catalytic phosphoric acid (\`H3PO4\`) acetylates the phenolic \`-OH\` group to yield **acetylsalicylic acid (Aspirin)** and acetic acid as a soluble byproduct.

- Acid catalysis protonates the anhydride carbonyl oxygen, increasing electrophilicity for nucleophilic attack by the phenolic lone pair.
- Because the reaction proceeds rapidly at \`85 °C\` and precipitates cleanly upon cooling in water, recrystallization achieves >98% purity.

---

## 4.2 Reversible Fischer Esterification & Equilibrium Shift

\`\`\`ad left width="48%" caption="Figure 4.2: Acid-Catalysed Equilibrium Esterification"
domain chem
size 520 205
molecule("CC(=O)O", x=100, y=100, scale=0.85, label="Acetic Acid")
reactionArrow([175, 100], [330, 100], top="EtOH, H+", bottom="reflux", reversible=true)
molecule("CC(=O)OCC", x=420, y=100, scale=0.85, label="Ethyl Acetate")
\`\`\`

Carboxylic acids undergo reversible condensation with primary alcohols under mineral acid catalysis (\`K_eq ~ 4\`). By **Le Chatelier's principle**, employing excess ethanol or azeotropically removing water shifts equilibrium strongly rightward toward **Ethyl Acetate**.

---

## 4.3 Reaction Coordinate Energetics & Catalysis

\`\`\`ad right width="48%" caption="Figure 4.3: Exothermic Energy Profile With & Without Catalyst"
domain chem
size 540 265
energyDiagram(type="exothermic", catalyst=true, title="Catalyzed vs. Uncatalyzed Pathway")
\`\`\`

In an exothermic transformation (\`Delta H < 0\`), products reside at lower enthalpy than reactants, yet the rate depends strictly on the activation barrier \`E_a\` separating reactants from the transition state. Adding a catalyst provides an alternative mechanistic pathway with lower activation energy \`E_a(cat) < E_a\`, accelerating both forward and reverse rates exponentially via the Arrhenius factor \`exp(-E_a / RT)\` without altering thermodynamic \`Delta H\`.

---

## 4.4 Polar Carbonyl Addition & Curved Electron Flow

\`\`\`ad center width="86%" caption="Figure 4.4: Nucleophilic Attack Along the Burgi-Dunitz Trajectory"
domain chem
size 580 215
molecule("CC=O", x=125, y=110, scale=0.9, label="Acetaldehyde")
electronArrow([165, 60], [132, 90], bend=-24, color="#ef4444")
reactionArrow([225, 110], [360, 110], top="1. Nu-", bottom="2. H3O+")
molecule("CC(O)CCO", x=465, y=110, scale=0.82, label="Aldol Adduct")
\`\`\`

Because electronegative oxygen withdraws electron density from the carbonyl carbon (\`C=O\`), nucleophiles approach at the ~107° **Burgi-Dunitz angle**, pushing the pi-bonding electron pair onto oxygen to form a tetrahedral alkoxide intermediate prior to acidic protonation.

---

## 4.5 Acid–Base Titration Curve & Equivalence Point

\`\`\`ad center width="82%" caption="Figure 4.5: Strong Acid vs. Strong Base Equivalence at pH 7.0"
domain chem
size 560 260
titrationCurve(eqVolume=25, eqPh=7.0, initialPh=1.3, finalPh=12.7, title="25 mL 0.1 M HCl Titrated with 0.1 M NaOH")
\`\`\`

| Titration Region | Dominant Species | Approximate pH | Analytical Significance |
| --- | --- | --- | --- |
| Initial (\`V = 0 mL\`) | Strong acid (\`H3O+\`) | \`1.0 - 1.5\` | Controlled by initial acid molarity |
| Pre-equivalence | Excess \`H+\` | \`1.5 - 4.0\` | Gradual rise as acid neutralizes |
| Equivalence (\`V = 25 mL\`) | Neutral \`NaCl\` | \`7.00\` | Steepest vertical inflection (\`dpH/dV\` max) |
| Post-equivalence | Excess \`OH-\` | \`10.5 - 12.8\` | Asymptotes toward titrant base pH |`,
  },
  {
    id: 'dataviz-3up',
    category: 'Data Viz (Textbook)',
    label: 'Data Viz: Donut, Bubble, Bars, Heatmap & ROC (5 Diagrams)',
    meta: 'left width="48%" caption="Fig 5.1: Developer Acquisition Channels"',
    code: `domain data
size 520 270
slice("Organic", 46, "#2563eb")
slice("GitHub", 26, "#7c3aed")
slice("Docs", 18, "#059669")
slice("Social", 10, "#f59e0b")
donutChart(title="Acquisition Channels")`,
    markdown: `# Chapter 5: Quantitative Data Visualization & Exploratory Telemetry

## 5.1 Part-to-Whole Acquisition Share Analysis

\`\`\`ad left width="48%" caption="Figure 5.1: Developer Acquisition Mix by Channel"
domain data
size 520 260
slice("Organic", 46, "#2563eb")
slice("GitHub", 26, "#7c3aed")
slice("Docs", 18, "#059669")
slice("Social", 10, "#f59e0b")
donutChart(title="Developer Acquisition")
\`\`\`

Evaluating composition proportions starts by ordering categories by share and keeping slice counts focused (<= 5 slices). In our developer telemetry cohort, **Organic Search (46%)** and **GitHub Discovery (26%)** together drive **72%** of incoming adoption, confirming that searchable technical examples and executable README snippets compound steadily over time.

---

## 5.2 Multivariate Effort–Impact–Reach Mapping

\`\`\`ad right width="48%" caption="Figure 5.2: Feature Impact vs. Engineering Effort & Adoption"
domain data
size 540 270
bubble(1.4, 32, 16, "CLI")
bubble(2.3, 64, 32, "Playground")
bubble(3.6, 52, 24, "Remark")
bubble(4.4, 84, 42, "Charts")
bubblePlot(title="Impact vs Engineering Effort", xLabel="Effort (Weeks)", yLabel="Impact")
\`\`\`

A **bubble plot** encodes three quantitative dimensions simultaneously: horizontal position (\`Effort\`), vertical outcome (\`Impact\`), and proportional marker area (\`Adoption Reach\`). Mapping area rather than radius linearly to value prevents visually exaggerating large bubbles by a quadratic factor.

---

## 5.3 Multi-Series Quarterly Revenue Comparison

\`\`\`ad center width="86%" caption="Figure 5.3: Grouped Quarterly ARR Across Subscription Plans"
domain data
size 580 265
series("Starter", [28, 34, 42, 51])
series("Pro", [46, 55, 68, 82])
series("Enterprise", [19, 29, 41, 64])
barChart(categories=["Q1", "Q2", "Q3", "Q4"], title="Quarterly ARR ($k)", yLabel="USD ($k)")
\`\`\`

Grouped bar charts align series baselines cleanly along a shared zero axis so readers can judge both within-quarter plan ratios and quarter-over-quarter growth trajectories—highlighting **Enterprise** expanding **3.4x** from Q1 to Q4.

---

## 5.4 Correlation Matrix & Diverging Heatmap

\`\`\`ad left width="48%" caption="Figure 5.4: Feature Correlation Matrix (Diverging Palette)"
domain data
size 520 290
heatmap(matrix=[[1.0,0.6,0.4,-0.2],[0.6,1.0,0.8,-0.5],[0.4,0.8,1.0,-0.6],[-0.2,-0.5,-0.6,1.0]], rows=["Age","Income","Spend","Debt"], cols=["Age","Income","Spend","Debt"], title="Correlation Heatmap", palette="diverging")
\`\`\`

When matrix values span positive and negative polarity around zero, a **diverging color palette** centers neutral correlations cleanly near white/gray while saturating positive correlations toward warm red and inverse relationships toward cool blue.

---

## 5.5 Classifier Discrimination via ROC & AUC

\`\`\`ad center width="82%" caption="Figure 5.5: Receiver Operating Characteristic (ROC) Comparison"
domain data
size 560 270
rocSeries("Gradient Boosted", [[0,0],[0.06,0.68],[0.15,0.87],[0.35,0.96],[1,1]])
rocSeries("Logistic Baseline", [[0,0],[0.18,0.58],[0.40,0.78],[0.70,0.91],[1,1]])
rocCurve(title="Model Discrimination (ROC / AUC)", fillAuc=true)
\`\`\`

The **ROC curve** sweeps decision thresholds from strict to permissive, plotting True Positive Rate against False Positive Rate. Models hugging the top-left corner maximize trapezoidal **Area Under Curve (AUC)** cleanly above the random-chance diagonal.`,
  },
  {
    id: 'software-engineering-3up',
    category: 'Software Engineering (RFC)',
    label: 'Software Eng: ELK Mesh, Sequence, FSM & Pipeline (5 Diagrams)',
    meta: 'center width="90%" theme="blueprint" caption="Fig 6.1: Edge-to-Postgres Architecture"',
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
    markdown: `# RFC-014: Event-Driven Cloud Ingestion & Diagram Architecture

## 6.1 Distributed Edge-to-Storage Service Topology

\`\`\`ad center width="90%" theme="blueprint" caption="Figure 6.1: Orthogonal ELK Auto-Routed Service Architecture"
domain arch
direction RIGHT
size 640 230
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

Incoming requests terminate TLS at **Edge CDN** before entering the stateless **API Gateway**. Read-mostly configuration keys resolve from **Redis** in sub-millisecond time, whereas durable state mutations append to **Kafka** partitions so asynchronous workers commit cleanly into **PostgreSQL** without overloading transactional connection pools.

---

## 6.2 Request–Response Sequence Protocol

\`\`\`ad left width="48%" caption="Figure 6.2: Authenticated Diagram Render Flow"
domain arch
size 520 265
seqMsg("Client", "Gateway", "POST /render (JWT)")
seqMsg("Gateway", "Redis", "GET rate_limit", style="dashed")
seqMsg("Redis", "Gateway", "OK (remaining: 58)")
seqMsg("Gateway", "Worker", "compile(.ad)")
seqMsg("Worker", "Client", "200 OK (SVG + Meta)")
sequenceDiagram(participants=["Client", "Gateway", "Redis", "Worker"], title="Render Sequence")
\`\`\`

Explicit sequence diagrams clarify synchronous blocking boundaries versus dashed cache lookups. Every external request enforces token validation and rate-limit accounting prior to invoking CPU-bound SVG compilation.

---

## 6.3 Architectural Trade-Off Evaluation

\`\`\`ad right width="48%" caption="Figure 6.3: Monolith vs. Event-Driven Pipeline"
domain data
size 520 235
compareCards(leftTitle="Monolith", leftSub="Single Deployable", leftBullets=["+ Zero network hops", "+ Simple ACID txns", "- Shared blast radius"], leftColor="#64748b", rightTitle="Event Mesh", rightSub="Decoupled Queues", rightBullets=["+ Backpressure safety", "+ Isolated scaling", "- Needs idempotency"], rightColor="#2563eb")
\`\`\`

Choosing between a modular monolith and a decoupled event mesh hinges on burst variance and failure isolation. When PDF rendering jobs spike 10x, bounded queues protect interactive editor latency via backpressure.

---

## 6.4 Deterministic Compiler State Machine

\`\`\`ad center width="82%" caption="Figure 6.4: Job Lifecycle Finite State Automaton"
domain arch
size 560 235
fsmState("queued", "Queued", initial=true)
fsmState("running", "Running")
fsmState("done", "Done", accepting=true)
fsmEdge("queued", "running", "claim")
fsmEdge("running", "done", "emit SVG")
fsmEdge("running", "queued", "retry")
automaton(title="Worker Job State Machine")
\`\`\`

---

## 6.5 Zero-DOM Compilation Stages

\`\`\`ad center width="86%" caption="Figure 6.5: End-to-End DSL Compilation Pipeline"
domain data
size 580 165
flowSteps(steps=[".ad / Markdown", "parseAdScript", "ELK / MathJax", "Vector SVG / PDF"], direction="horizontal")
\`\`\`

Every stage executes deterministically across Node.js SSR, VS Code Webviews, and browsers—guaranteeing identical vector layouts across live editors and A4 print exports.`,
  },
  {
    id: 'geology-3up',
    category: 'Geology (Textbook)',
    label: 'Geology: Faults, Earth Interior, Strata, 3D Block & Contours (5 Diagrams)',
    meta: 'right width="48%" caption="Fig 7.1: Compressional Reverse Fault"',
    code: `domain geo
size 520 260
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.2)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Shale", lithology="shale", thickness=1.1)
fault("reverse", throw=28, title="Reverse Fault")`,
    markdown: `# Chapter 7: Structural Geology, Earth Interior & Stratigraphy

## 7.1 Compressional Reverse & Thrust Faulting

\`\`\`ad right width="48%" caption="Figure 7.1: Hanging Wall Uplift Along a Reverse Fault"
domain geo
size 520 250
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.2)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Shale", lithology="shale", thickness=1.1)
fault("reverse", throw=28, title="Reverse Fault")
\`\`\`

When horizontal compressional stress exceeds brittle rock shear strength along convergent plate margins, fractures develop as **reverse faults** (dip > 45°) or low-angle **thrust faults** (dip < 45°).

In a reverse fault, the **hanging wall** block moves **upward** relative to the **footwall**, stacking older **Shale** and **Limestone** horizons directly atop younger **Sandstone** and **Alluvium**—creating classic stratigraphic repetition in mountain belts such as the Himalayas and Alps.

---

## 7.2 Concentric Compositional Shells of Earth's Interior

\`\`\`ad left width="48%" caption="Figure 7.2: Earth Crust, Mantle & Core Cross-Section"
domain geo
size 500 260
earthLayers(250, 140, 105, title="Earth Interior")
\`\`\`

Seismic body waves constrain Earth's radial density and phase transitions:

- **Crust (5–70 km)**: Brittle silicate lithosphere (oceanic basalt vs. continental granite).
- **Mantle (to 2,890 km)**: Magnesium-iron silicate rocks undergoing slow solid-state convection.
- **Outer Core (2,890–5,150 km)**: Liquid iron-nickel alloy whose convective dynamo sustains Earth's magnetic field and blocks shear **S-waves**.
- **Inner Core (5,150–6,371 km)**: Solid crystalline iron-nickel stabilized by extreme hydrostatic pressure (~360 GPa).

---

## 7.3 Folded Sedimentary Anticlines & Synclines

\`\`\`ad center width="86%" caption="Figure 7.3: Standardized Lithology Patterns Across Folded Beds"
domain geo
size 580 245
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.2)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Shale", lithology="shale", thickness=1.1)
strata(foldAmplitude=14, foldFrequency=1.8, title="Folded Anticline & Syncline")
\`\`\`

Under ductile deep-crustal temperatures and confining pressures, originally horizontal sedimentary strata deform smoothly into upward-arching **anticlines** (oldest rocks at core) and downward-troughing **synclines** (youngest rocks at core).

---

## 7.4 Three-Dimensional Crustal Block & Igneous Intrusion

\`\`\`ad right width="48%" caption="Figure 7.4: 3D Block Model with Cross-Cutting Pluton"
domain geo
size 520 260
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Sandstone", lithology="sandstone", thickness=1.4)
layer("Basalt", lithology="basalt", thickness=1.2)
geoBlock(intrusion=true, title="3D Block & Magma Intrusion")
\`\`\`

By **Steno's Principle of Cross-Cutting Relationships**, any igneous intrusion or fault cutting across layered strata must be geologically **younger** than the host rock formations it disrupts.

---

## 7.5 Topographic Elevation Contour Mapping

\`\`\`ad left width="48%" caption="Figure 7.5: Closed Concentric Elevation Contours (Interval = 50 m)"
domain geo
size 500 250
contourMap(rings=6, interval=50, baseElevation=100, title="Topographic Ridge Contours")
\`\`\`

| Contour Feature | Map Spacing | Terrain Interpretation |
| --- | --- | --- |
| Closely packed lines | Narrow horizontal gap | Steep escarpment or cliff slope |
| Widely spaced lines | Broad horizontal gap | Gentle alluvial plain or plateau |
| Concentric closed loops | Rising inward | Isolated hill or volcanic dome |
| V-shaped stream bends | Pointing uphill | River valley incision |`,
  },
];
