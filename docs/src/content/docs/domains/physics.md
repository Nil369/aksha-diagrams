---
title: Physics Domain
description: Mechanics, oscillations, circuits, and geometric optics primitives.
---

Use `domain physics` inside ```` ```ad ```` fences or `domain: 'physics'` in `AkshaDiagram`.

## Example: Harmonic Oscillator & Circuits

````markdown {1} title="physics-example.md"
```ad right width="45%" caption="Fig 1: Harmonic Oscillator"
domain physics
size 500 260
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
vector([296, 130], [420, 130], label="$F = -kx$", color="#ef4444")
```
````

```ad {1, 4-5} title="circuits-and-optics.ad"
domain physics
resistor(from=[40, 80], to=[180, 80], label="$R = 10\\,\\Omega$")
capacitor(from=[180, 80], to=[320, 80], label="$C = 22\\,\\mu F$")
lens(240, 200, type="convex", height=120, focalLength=90, label="Convex Lens")
```

## Primitives Reference

### `wall(x, y, length, opts?)`
Draws a structural boundary with 45° hatching ticks.
- `orientation`: `"vertical"` (default) or `"horizontal"`
- `hatchSide`: `"left" | "right" | "top" | "bottom"`

### `spring(from, to, coils=8, opts?)`
Draws a helical/zigzag spring along any arbitrary angle with straight lead segments.
- `amplitude` (default `10`), `lead` (default `14`), `label`, `stroke`, `strokeWidth`

### `mass(x, y, w=64, h=48, opts?)` / `box(...)`
Draws a shaded mass block with optional centered label (`$...$` math supported) and `rotate` angle in degrees.

### `pulley(cx, cy, r=24, opts?)`
Draws a grooved pulley wheel, axle pin, and mounting bracket (`anchor="top|bottom|left|right|none"`).

### `incline(angle=30, opts?)`
Draws a right-triangle inclined plane with base hatching and interior angle arc.
- `x`, `y` (bottom-left vertex), `width`, `showAngle` (default `true`), `hatch` (default `true`), `label`

### `vector(from, to, label?, color?, opts?)`
Draws a force/velocity/field vector arrow and **automatically offsets the label perpendicular to the shaft** using the unit normal vector so labels never collide with the arrow line.
- `labelOffset` (default `16`), `headSize` (default `8`), `strokeWidth` (default `2.4`), `dash`

### `resistor(from, to, opts?)` & `capacitor(from, to, opts?)`
Draws IEEE zigzag resistors (`peaks=6`, `amplitude=8`, `label`) and parallel-plate capacitors (`plateGap=10`, `plateLength=30`, `label`) along any segment.

### `lens(x, y, opts?)`
Draws a thin optical lens (`type="convex"` or `type="concave"`) with glass fill, dashed optical axis (`opticalAxis=true`), vertical principal plane, and optional `focalLength` (`F` and `F'` ticks).
