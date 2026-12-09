---
title: Domain API & AI Generation Reference
description: Complete command reference, parameter signatures, and AI prompt specification across Physics, Mathematics, Chemistry, Biology, Data Visualization, Geology, Software Architecture, and Core Primitives.
---

This reference documents every **DSL (Domain-Specific Language)** command and corresponding TypeScript method across all `aksha-diagrams` domains—formatted for both **developers** writing technical docs and **AI coding/writing tools** generating accurate Markdown diagrams.

---

## Quick Rules for AI Tools & Technical Writers

When generating a diagram inside Markdown (or an NCERT-style / technical article):

1. **Wrap inside fenced ```` ```ad ```` info strings** with editorial placement:
   - Side-by-side wrapping: ```` ```ad left width="48%" caption="Figure 1: ..." ```` or ```` ```ad right width="48%" caption="Figure 1: ..." ````
   - Wide full-width plots / architectures: ```` ```ad center width="90%" caption="Figure 2: ..." ````
2. **Always declare `domain <name>` and `size <w> <h>` first**:
   - Valid domains: `physics` (also `semiconductors` / `electronics`), `math`, `chem`, `bio`, `data`, `geo`, `arch`, `core`.
   - Default size is `600 380`. Keep related labels inside `[24, width-24] × [24, height-24]`.
3. **Render inline math safely**: Any string wrapped in `$...$` (e.g. `label="$F = -kx$"`) compiles via MathJax directly into inline vector `<path>` nodes (no `<foreignObject>`).
4. **Do NOT stack two full-canvas charts on one canvas**: Commands like `barChart`, `lineChart`, `stackedArea`, `histogram`, `heatmap`, `pieChart`, `donutChart`, `bubblePlot`, `compareCards`, `flowSteps`, `perspective`, `textureSphere`, `strata`, `fault`, `earthLayers`, `geoBlock`, `contourMap`, `energyDiagram`, `titrationCurve`, `venn`, `numberLine`, `conic`, and anatomical systems (`heart`, `respiratory`, `digestive`, `brain`, `reproductive`, `skeletal`, `muscular`, `lymphatic`, `plant`) are full-figure canvases—place multiple diagrams in separate ```` ```ad ```` fences.
5. **Dual syntax & Layout Tips**: Every command works with keyword args (`spring(from=[40,120], to=[210,120], coils=9)`) or positional args (`spring([40,120], [210,120], 9)`). When combining circuits (`battery`, `resistor`, `capacitor`, `inductor`, `diode`, `transistor`, `logicGate`), space horizontal leads cleanly in `[35..580]` and keep `y` coordinates separated by at least `110px` across circuit rows.

---

## 1. Core Directives & Primitives (`domain core`)

| DSL Command | Signature & Key Parameters | TS Method |
| --- | --- | --- |
| `domain` | `domain physics\|math\|chem\|bio\|data\|geo\|arch\|core` | `AkshaDiagram.create({ domain })` |
| `size` / `canvas` | `size 600 380` | `create({ width, height })` |
| `theme` | `theme default\|light\|dark\|blueprint\|paper` | `create({ theme })` |
| `padding` | `padding 24` | `create({ padding })` |
| `group` | `group(x=0, y=0, rotate=0, scale=1, opacity=1) { ... }` | `.group(opts, fn)` |
| `rect` | `rect(x, y, w, h, rx?, fill?, stroke?, dash?, label?)` | `.rect(x, y, w, h, opts)` |
| `circle` | `circle(cx, cy, r, fill?, stroke?, dash?, label?)` | `.circle(cx, cy, r, opts)` |
| `ellipse` | `ellipse(cx, cy, rx, ry, fill?, stroke?, label?)` | `.ellipse(cx, cy, rx, ry, opts)` |
| `line` | `line([x1, y1], [x2, y2], stroke?, strokeWidth?, dash?)` | `.line(x1, y1, x2, y2, opts)` |
| `arrow` | `arrow([x1, y1], [x2, y2], label?, double?, color?)` | `.arrow(from, to, opts)` |
| `path` | `path(d="M...", fill?, stroke?, dash?)` | `.path(d, opts)` |
| `text` | `text(x, y, "Text", fontSize?, anchor?, weight?, rotate?)` | `.smartText(x, y, text, opts)` |
| `math` | `math(x, y, "E = mc^2", size?, scale?, color?)` | `.math(x, y, tex, opts)` |
| `customSvg` | `customSvg("<svg>...</svg>", remapTheme=true, grid=false, frame=false, title?)` | `.customSvg(svgMarkup, opts)` |
| `embedPath` | `embedPath("M ...", fill?, stroke?, grid=false, title?)` | `.embedPath(pathOrLayers, opts)` |
| `schematicFallback` | `schematicFallback("Topic", direction="RIGHT", title?)` | `.schematicFallback(opts)` |

---

## 2. Physics & Semiconductors (`domain physics` / `domain semiconductors`)

| Command | Parameters | Example |
| --- | --- | --- |
| `wall` | `x, y, length, orientation="vertical"\|"horizontal", hatchSide?` | `wall(40, 40, 160, orientation="vertical")` |
| `spring` | `from=[x1,y1], to=[x2,y2], coils=8, amplitude?, label?` | `spring(from=[40,120], to=[210,120], coils=9, label="$k$")` |
| `mass` / `box` | `x, y, w, h, label?, rotate?, fill?, stroke?, rx?` | `mass(210, 86, 86, 68, label="$m$")` |
| `pulley` | `cx, cy, r=24, anchor="top"\|"bottom"\|"left"\|"right"\|"none", label?` | `pulley(260, 74, 28, anchor="top", label="Pulley")` |
| `incline` | `angle=30, x?, y?, width?, label?, showAngle=true, hatch=true` | `incline(28, x=90, y=240, width=330, label="28°")` |
| `vector` | `from=[x1,y1], to=[x2,y2], label?, color?, dash?` | `vector([246,133], [246,218], label="$mg$", color="#ef4444")` |
| `resistor` | `from=[x1,y1], to=[x2,y2], label?, peaks?, amplitude?` | `resistor([140,75], [310,75], label="$R_1 = 4.7\\,\\text{k}\\Omega$")` |
| `capacitor` | `from=[x1,y1], to=[x2,y2], label?, plateGap?, plateLength?` | `capacitor([355,75], [355,175], label="$C = 100\\,\\mu F$")` |
| `battery` | `from=[x1,y1], to=[x2,y2], cells=2, voltage?, label?` | `battery([35,75], [135,75], voltage="5 V")` |
| `inductor` | `from=[x1,y1], to=[x2,y2], loops=4, core=false, label?` | `inductor([285,75], [405,75], core=true, label="L")` |
| `diode` | `from=[x1,y1], to=[x2,y2], type="pn"\|"zener"\|"led"\|"photodiode", label?` | `diode([150,75], [270,75], type="led", label="LED")` |
| `transistor` | `x, y, type="npn"\|"pnp"\|"nmos"\|"pmos", label?, showPins=true` | `transistor(145, 225, type="npn", label="Q1")` |
| `logicGate` | `x, y, type="AND"\|"OR"\|"NOT"\|"NAND"\|"NOR"\|"XOR"\|"XNOR", inputs?, output?` | `logicGate(510, 225, type="NAND", inputs=["A","B"], output="Y")` |
| `lens` | `x, y, type="convex"\|"concave", height?, focalLength?, label?` | `lens(280, 120, type="convex", height=150, focalLength=110)` |
| `pendulum` | `pivotX?, pivotY?, length=150, angle=24, bobRadius=16, label?, showArc=true` | `pendulum(240, 40, length=165, angle=26, label="$m$")` |
| `feynman` | `type="qed"\|"compton"\|"pair"\|"beta"\|"higgs", title?, subtitle?` | `feynman(type="higgs")` |
| `quantumWell` | `type="infinite"\|"harmonic"\|"barrier", levels=3, probability=false, title?` | `quantumWell(type="harmonic", levels=3)` |
| `bandDiagram` | `type="pn"\|"mos"\|"hetero"\|"bulk", bias="equilibrium"\|"forward"\|"reverse", title?` | `bandDiagram(type="pn", bias="equilibrium")` |
| `pnJunction` | `bias="equilibrium"\|"forward"\|"reverse", title?` | `pnJunction(bias="reverse")` |
| `bjt` | `type="npn"\|"pnp", bias="active"\|"saturation"\|"cutoff", title?` | `bjt(type="npn", bias="active")` |
| `mosfet` | `type="nmos"\|"pmos", bias="cutoff"\|"linear"\|"saturation", title?` | `mosfet(type="nmos", bias="saturation")` |
| `cmosInverter` | `vin="low"\|"high", title?` | `cmosInverter(vin="low")` |
| `logicCircuit` | `preset="half-adder"\|"sr-latch"\|"mux2to1", title?` | `logicCircuit(preset="half-adder")` |
| `freeBody` | `preset="incline"\|"block"\|"hanging"\|"pulley", angle=30, title?` | `freeBody(preset="incline", angle=30)` |
| `rayOptics` | `element="convex-lens"\|"concave-lens"\|"concave-mirror"\|"convex-mirror"\|"prism", title?` | `rayOptics(element="convex-lens")` |
| `waveform` | `mode="harmonic"\|"damped"\|"standing"\|"superposition", title?` | `waveform(mode="damped")` |
| `fieldLines` | `mode="dipole"\|"parallel-plates"\|"bar-magnet"\|"point-charge", title?` | `fieldLines(mode="dipole")` |
| `voltageSource` | `from, to, label?, color?` | `voltageSource([80, 120], [80, 220], label="$V_s$")` |
| `currentSource` | `from, to, label?, color?` | `currentSource([80, 120], [80, 220], label="$I_s$")` |
| `ground` | `x, y, label?` | `ground(160, 240)` |
| `spacetime` | `beta=0.48, title?` | `spacetime(beta=0.52)` |

---

## 3. Mathematics (`domain math`)

| Command | Parameters | Example |
| --- | --- | --- |
| `axes` | `x=[-5,5], y=[-4,4], grid=true, ticks?, xLabel?, yLabel?` | `axes(x=[-4,4], y=[-2,2], grid=true, xLabel="x", yLabel="y")` |
| `plot` | `fn="sin(x)", label?, color?, from?, to?, samples?, dash?` | `plot("sin(x) * exp(-0.2*x)", label="$e^{-0.2x}\\sin x$")` |
| `area` | `fn, from, to, fn2?, color?, opacity?, label?` | `area("sin(x)", from=0, to=3.14159, color="#10b981")` |
| `tangent` | `fn, at, length?, color?, label?, showPoint=true` | `tangent("x^2", at=1.0, label="Slope")` |
| `triangle` | `A=[x,y], B=[x,y], C=[x,y], angles=true, labels?, coords="math"\|"canvas"` | `triangle(A=[0,0], B=[4,0], C=[0,3], coords="math")` |
| `angleArc` | `vertex=[x,y], p1=[x,y], p2=[x,y], radius?, label?, rightAngle=false, coords?` | `angleArc(vertex=[0,0], p1=[4,0], p2=[0,3], rightAngle=true, coords="math")` |
| `venn` | `sets=2\|3, labels?, items?, intersection?, universal?, title?` | `venn(sets=3, labels=["P","C","M"], intersection="PCM")` |
| `numberLine` | `min=-5, max=5, step=1, closed=[...], open=[...], highlight=[a,b], title?` | `numberLine(min=-5, max=5, closed=[-2], open=[3], highlight=[-2,3])` |
| `conic` | `type="ellipse"\|"parabola"\|"hyperbola", a?, b?, showFoci=true, title?` | `conic(type="hyperbola", title="Hyperbola")` |
| `vectorField` | `P, Q, x=[-3,3], y=[-3,3], density=12, streamlines=true, title?` | `vectorField("-y", "x - 0.3*y", density=12)` |
| `surface3d` | `fn, x=[-5,5], y=[-5,5], grid=18, title?` | `surface3d("sin(sqrt(x^2 + y^2))", grid=18)` |
| `complexPlane` | `roots=5, contourRadius=1.0, title?` | `complexPlane(roots=5)` |
| `distribution` | `type="normal"\|"student-t"\|"chi2", mu=0, sigma=1, df=4, title?` | `distribution(type="normal", mu=0, sigma=1)` |
| `commDiagram` | `objects?, title?` | `commDiagram()` |
| `unitCircle` | `angle=60, specialAngles=true, sinCos=true, tan=true, title?` | `unitCircle(angle=60, sinCos=true)` |
| `riemannSum` | `fn, from=0, to=4, n=6, method="left"\|"right"\|"midpoint"\|"trapezoid", title?` | `riemannSum(fn="0.25*x^2+0.5", from=0, to=4, n=8)` |
| `circleGeometry` | `type="inscribed-angle"\|"tangent-radius"\|"chord-bisector"\|"secant-tangent", radius=110, title?` | `circleGeometry(type="inscribed-angle")` |
| `axes3d` | `extent=3, grid=true, title?` | `axes3d(extent=3, grid=true)` |

---

## 4. Chemistry (`domain chem`)

| Command | Parameters | Example |
| --- | --- | --- |
| `molecule` | `smiles, x, y, scale=1, label?, atomColors=true` | `molecule("CC(=O)Oc1ccccc1C(=O)O", x=450, y=120, scale=0.85, label="Aspirin")` |
| `reactionArrow` | `from=[x1,y1], to=[x2,y2], top?, bottom?, reversible=false` | `reactionArrow([215,115], [365,115], top="Ac2O", bottom="H3PO4")` |
| `electronArrow` | `from=[x1,y1], to=[x2,y2], bend?, doubleHead=true, color?` | `electronArrow([170,76], [135,108], bend=-24, color="#ef4444")` |
| `orbital` | `x, y, type="s"\|"p"\|"px"\|"py"\|"d"\|"sp3", scale=1, label?` | `orbital(290, 125, type="p", label="2p")` |
| `energyDiagram` | `type="exothermic"\|"endothermic", catalyst=false, eaLabel?, dhLabel?, title?` | `energyDiagram(type="exothermic", catalyst=true, title="Reaction Profile")` |
| `titrationCurve` | `eqVolume=25, eqPh=7.0, initialPh=1.5, finalPh=12.8, title?` | `titrationCurve(eqVolume=25, eqPh=7, title="HCl vs NaOH")` |
| `moDiagram` | `molecule="O2"\|"N2"\|"F2"\|"CO"\|"NO"\|"H2", title?` | `moDiagram(molecule="O2")` |
| `jablonski` | `title?` | `jablonski()` |
| `phaseDiagram` | `substance="CO2"\|"H2O", title?` | `phaseDiagram(substance="H2O")` |
| `crystalLattice` | `type="sc"\|"bcc"\|"fcc", title?` | `crystalLattice(type="fcc")` |
| `bohr` | `element="C", atomicNumber?, title?` | `bohr(element="O")` |
| `hybridization` | `type="sp"\|"sp2"\|"sp3", title?` | `hybridization(type="sp2")` |
| `galvanicCell` | `anode="Zn", cathode="Cu", eCell=1.10, title?` | `galvanicCell(anode="Zn", cathode="Cu", eCell=1.10)` |
| `glassware` | `setup="titration"\|"distillation"\|"beaker"\|"erlenmeyer"\|"round-bottom", title?` | `glassware(setup="titration")` |

---

## 5. Biology (`domain bio`)

| Command | Parameters | Example |
| --- | --- | --- |
| `bilayer` | `from=[x1,y1], to=[x2,y2], spacing?, headRadius?, tailLength?, wave?` | `bilayer(from=[24,65], to=[255,65], spacing=15, wave=5)` |
| `dna` | `x, y, length, turns=3, amplitude?, orientation="horizontal"\|"vertical", basePairs=true` | `dna(x=290, y=65, length=240, turns=3)` |
| `pathwayNode` | `id, label, shape="enzyme"\|"receptor"\|"metabolite", x?, y?, color?` | `pathwayNode("hk", "Hexokinase", shape="enzyme", x=275, y=120)` |
| `pathwayEdge` | `from, to, type="activate"\|"inhibit", label?, bend?, color?` | `pathwayEdge("g6p", "hk", type="inhibit", bend=-62, label="feedback")` |
| `heart` | `cx?, cy?, scale?, labels=true, title?` | `heart(title="Human Heart")` |
| `respiratory` | `cx?, cy?, scale?, labels=true, title?` | `respiratory(title="Human Respiratory System")` |
| `digestive` | `cx?, cy?, scale?, labels=true, title?` | `digestive(title="Human Digestive System")` |
| `brain` | `cx?, cy?, scale?, labels=true, title?` | `brain(title="Human Brain")` |
| `reproductive` | `type="female"\|"male", cx?, cy?, scale?, labels=true, title?` | `reproductive(type="female", title="Female Reproductive System")` |
| `skeletal` | `cx?, cy?, scale?, labels=true, title?` | `skeletal(title="Human Skeletal System")` |
| `muscular` | `cx?, cy?, scale?, labels=true, title?` | `muscular(title="Human Muscular System")` |
| `lymphatic` | `cx?, cy?, scale?, labels=true, title?` | `lymphatic(title="Human Lymphatic System")` |
| `plant` | `type="cell"\|"flower"\|"photosynthesis", cx?, cy?, scale?, labels=true, title?` | `plant(type="photosynthesis", title="Photosynthesis")` |
| `neuron` | `cx?, cy?, scale?, labels=true, synapse=true, title?` | `neuron(title="Motor Neuron & Synapse")` |
| `sarcomere` | `cx?, cy?, scale?, labels=true, title?` | `sarcomere(title="Sarcomere Ultrastructure")` |
| `actionPotential` | `labels=true, title?` | `actionPotential(title="Action Potential")` |
| `nephron` | `cx?, cy?, scale?, labels=true, title?` | `nephron(title="Renal Nephron")` |
| `anatomy` | `system="heart"\|"respiratory"\|..., view?, chambers?, highlight=["..."], title?` | `anatomy("heart", chambers=true, highlight=["aorta"])` |
| `anatomogram` | `organ="kidney"\|"brain"\|"heart"\|"liver"\|"lung", highlight=["..."], title?` | `anatomogram("kidney", title="Human Kidney")` |

---

## 6. Data Visualization & Charts (`domain data`)

| Command | Parameters | Notes |
| --- | --- | --- |
| `series` | `name, values=[...], color?` | Queues series for `barChart`, `lineChart`, or `stackedArea` |
| `barChart` | `categories=[...], title?, yLabel?, stacked=false, colors?, legend=true` | Grouped or stacked vertical bars |
| `lineChart` | `x=[...], title?, xLabel?, yLabel?, area=false, stacked=false, points=true` | Multi-series line or area trend |
| `stackedArea` | `x=[...], title?, xLabel?, yLabel?, legend=true` | Shorthand for stacked area |
| `histogram` | `counts=[...], labels=[...], title?, xLabel?, yLabel?, color?` | Frequency bucket bars |
| `heatmap` | `matrix=[[...]], rows=[...], cols=[...], palette="diverging"\|"sequential"\|"viridis"\|"plasma", title?, subtitle?, scaleLabel?, values=true` | Correlation & cohort heatmaps |
| `violinPlot` / `boxPlot` | `title?, subtitle?, yLabel?, box=true, points=true, half=false` | Gaussian KDE violin + IQR box + swarm plot (uses `series`) |
| `rocSeries` / `rocCurve` | `rocSeries(name, points), rocCurve(title?, subtitle?, diagonal=true, fillAuc=true)` | Multi-model ROC curves with trapezoidal AUC |
| `study` / `forestPlot` | `study(name, est, lo, hi, weight?), forestPlot(title?, xLabel?, summary=[est,lo,hi])` | Meta-analysis effect size & 95% CI forest plot |
| `ridgePlot` | `title?, subtitle?, xLabel?, overlap=1.45` | Overlapping ridgeline KDE density plot (uses `series`) |
| `radarChart` | `axes=[...], title?, subtitle?, max?, levels=4` | Multivariate spider/radar comparison chart (uses `series`) |
| `slice` | `label, value, color?` | Queues wedge data for `pieChart` / `donutChart` |
| `pieChart` / `donutChart` | `title?, slices=[[label,val,color?]], percentages=true, legend=true` | Part-to-whole pie or donut |
| `bubble` | `x, y, size, label?, color?` | Queues points for `bubblePlot` / `scatterPlot` |
| `bubblePlot` / `scatterPlot` | `title?, xLabel?, yLabel?, points=[[x,y,size,label?]], minRadius?, maxRadius?` | 3-dimensional `(x, y, size)` plot |
| `flowSteps` | `steps=[...], direction="horizontal"\|"vertical", colors?` | Sequential workflow chevrons |
| `compareCards` | `leftTitle, leftSub?, leftBullets?, leftColor?, rightTitle, rightSub?, rightBullets?, rightColor?` | Side-by-side comparison cards |
| `perspective` | `horizonY?, vpX?, count=3, color?, label?` | 1-point vanishing perspective |
| `textureSphere` | `cx?, cy?, r?, label?, showSourceGrid=true, fill?, gridColor?` | 2-D UV grid to 3-D sphere |

---

## 7. Geology & Earth Sciences (`domain geo`)

| Command | Parameters | Example |
| --- | --- | --- |
| `layer` | `name, lithology="alluvium"\|"sandstone"\|"limestone"\|"shale"\|"conglomerate"\|"granite"\|"basalt"\|"coal", thickness=1` | `layer("Sandstone", lithology="sandstone", thickness=1.2)` |
| `strata` | `foldAmplitude?, foldFrequency?, dip?, showLegend=true, title?` | `strata(foldAmplitude=14, foldFrequency=1.8, title="Anticline")` |
| `fault` | `type="normal"\|"reverse"\|"strike-slip", throw?, label?` | `fault("reverse", throw=28, title="Reverse Fault")` |
| `earthLayers` | `cx?, cy?, r?, title?, showLabels=true` | `earthLayers(270, 175, 130, title="Earth Interior")` |
| `geoBlock` | `depth?, intrusion=false, title?` | `geoBlock(depth=60, intrusion=true, title="3D Crustal Block")` |
| `contourMap` | `cx?, cy?, rings?, interval?, baseElevation?, title?` | `contourMap(270, 165, rings=6, interval=50, baseElevation=100)` |

---

## 8. Software Engineering & Architecture (`domain arch`)

| Command | Parameters | Example |
| --- | --- | --- |
| `direction` | `RIGHT\|DOWN\|LEFT\|UP` | `direction RIGHT` |
| `node` | `id, label, type="client"\|"service"\|"cache"\|"queue"\|"db"\|"gateway"\|"lb"\|"lambda"\|"storage", sublabel?, color?` | `node("api", "API Gateway", type="gateway", sublabel="REST")` |
| `edge` | `from, to, weight=1, label?, style="solid"\|"dashed", bidirectional=false` | `edge("api", "cache", weight=1, label="Lookup", style="dashed")` |
| `seqMsg` / `sequenceDiagram` | `seqMsg(from, to, label, style?), sequenceDiagram(participants, title?)` | `sequenceDiagram(["Client", "API", "DB"])` |
| `fsmState` / `fsmEdge` / `automaton` | `automaton(title?)` with `fsmState` & `fsmEdge` | `automaton(title="DFA")` |
| `neuralNet` | `type="mlp"\|"transformer", layers=[...], labels=[...], title?` | `neuralNet(type="transformer")` |
