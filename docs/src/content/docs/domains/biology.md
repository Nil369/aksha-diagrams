---
title: Biology Domain
description: Procedural phospholipid bilayers, DNA double helices, and metabolic/signaling pathways.
---

Use `domain bio` to render cellular membranes, nucleic acids, and signaling cascades.

## Example: Membrane & Signaling Cascade

````markdown {1} title="signaling.md"
```ad center width="92%" caption="Fig 4: Lipid Bilayer, DNA & Signaling Pathway"
domain bio
size 640 240
bilayer(from=[30, 62], to=[290, 62], spacing=15, wave=5)
dna(x=340, y=62, length=260, turns=3)
pathwayNode("ligand", "Growth Factor", shape="metabolite", x=105, y=180)
pathwayNode("rtk", "RTK Receptor", shape="receptor", x=290, y=180)
pathwayNode("mapk", "MAPK Kinase", shape="enzyme", x=485, y=180)
pathwayEdge("ligand", "rtk", type="activate", label="bind")
pathwayEdge("rtk", "mapk", type="activate", label="phosphorylate")
```
````

## Primitives Reference

### `bilayer(from, to, opts?)`
Procedurally renders dual leaflets of hydrophilic polar heads and inward-facing wavy hydrophobic acyl tails along a straight or sinusoidal segment.
- `spacing` (default `16`), `headRadius` (default `5.5`), `tailLength` (default `17`), `wave` (sinusoidal curvature amplitude, default `0`), `headColor`, `tailColor`

### `dna(x, y, length=260, turns=3, opts?)`
Procedurally draws two anti-phase sinusoidal sugar-phosphate backbones with colored complementary base-pair rungs.
- `amplitude` (default `22`), `orientation="horizontal|vertical"`, `basePairs=true`, `colorA`, `colorB`

### `pathwayNode(id, label, opts?)`
Registers and draws a biological node (auto-assigns grid coordinates if `x`/`y` are omitted):
- `shape="enzyme"` — stadium/pill-shaped catalyst box
- `shape="receptor"` — notched cupped receptor silhouette
- `shape="metabolite"` — crisp elliptical metabolite capsule

### `pathwayEdge(from, to, opts?)`
Connects two `pathwayNode` IDs (or `[x, y]` coordinates) clipped cleanly to node boundaries:
- `type="activate"` — sharp arrowhead (`->`)
- `type="inhibit"` — blunt perpendicular T-bar (`-|`)
- `bend`: optional quadratic Bezier curvature for feedback loops
- `label`, `color`
