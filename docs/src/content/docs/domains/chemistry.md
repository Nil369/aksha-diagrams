---
title: Chemistry Domain
description: SMILES-to-SVG molecular structures via OpenChemLib, reaction arrows, and electron-pushing mechanisms.
---

Use `domain chem`. Powered by `openchemlib` (`Molecule.fromSmiles`), turning SMILES strings directly into crisp 2D vector structures with theme-aware carbon/bond strokes.

## Example: Esterification Reaction

````markdown {1} title="esterification.md"
```ad center width="90%" caption="Fig 3: Fischer Esterification"
domain chem
size 540 240
molecule("CC(=O)O", x=105, y=110, scale=0.85, label="Acetic Acid")
reactionArrow([180, 110], [335, 110], top="EtOH, H+", bottom="reflux", reversible=true)
molecule("CC(=O)OCC", x=430, y=110, scale=0.85, label="Ethyl Acetate")
```
````

```ad {3} title="mechanism.ad"
domain chem
molecule("OC(=O)c1ccccc1O", x=120, y=135, scale=0.85, label="Salicylic Acid")
electronArrow([240, 85], [330, 85], bend=0.45, color="#dc2626")
```

## Primitives Reference

### `molecule(smiles, x?, y?, scale=1, label?, opts?)`
Parses any valid SMILES string via OpenChemLib (`Molecule.fromSmiles`), crops to bounding box, normalizes black bond strokes to `currentColor` (so dark & blueprint themes remain readable), adjusts heteroatom contrast on dark backgrounds, and centers at `(x, y)`.
- `width` / `height`: bounding box size passed to OpenChemLib (default `220 × 160`)
- `atomColors`: `true | false` (default `true`)
- `label`: optional chemical name or formula placed cleanly beneath the structure

### `reactionArrow(from, to, opts?)`
Draws a forward reaction arrow (`reversible=false`) or double-harpoon equilibrium arrow (`reversible=true`).
- `top`: reagents/catalyst text or `$...$` math above arrow
- `bottom`: temperature/solvent conditions below arrow
- `color`, `headSize`

### `electronArrow(from, to, opts?)`
Draws a curved quadratic Bezier organic mechanism arrow.
- `bend`: curvature magnitude & side (default `0.35`; negative flips side)
- `doubleHead`: `true` for 2e⁻ pair arrow (default), `false` for 1e⁻ radical fishhook half-arrow
- `color`
