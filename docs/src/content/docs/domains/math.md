---
title: Mathematics Domain
description: Function plotting with mathjs + d3-scale, definite integrals, tangents, and Euclidean geometry.
---

Use `domain math`. Powered by `mathjs` for expression compilation/symbolic differentiation and `d3-scale` (`scaleLinear`) for coordinate mapping.

## Example: Damped Oscillation, Area & Tangent

````markdown {1} title="damped-sine.md"
```ad center width="85%" caption="Fig 2: Damped Sine & Integral Area"
domain math
size 560 320
axes(x=[0, 10], y=[-1.2, 1.2], grid=true, xLabel="t", yLabel="x(t)")
area("sin(x) * exp(-0.2*x)", from=0, to=3.14159, color="#2563eb")
plot("sin(x) * exp(-0.2*x)", label="$x(t) = e^{-0.2t}\\sin(t)$", color="#2563eb")
tangent("sin(x) * exp(-0.2*x)", at=1.2, label="Slope")
```
````

```ad {2-3} title="geometry.ad"
domain math
triangle([70, 230], [390, 230], [210, 60], angles=true, coords="canvas", labels=["A", "B", "C"])
angleArc([70, 230], [390, 230], [210, 60], coords="canvas", label="$\\theta$")
```

## Primitives Reference

### `axes(opts?)`
Initializes the `d3-scale` linear coordinate context for all subsequent math commands.
- `x`: `[min, max]` (default `[-5, 5]`)
- `y`: `[min, max]` (default `[-4, 4]`)
- `grid`: `true | false` (default `true`)
- `ticks`: approximate tick count (default `6`)
- `xLabel`, `yLabel`: axis end labels

### `plot(fnExpr, opts?)`
Compiles `fnExpr` with `mathjs`, samples across `[from, to]`, safely breaks discontinuities (`NaN` / `Infinity`), and draws the curve.
- `label`, `color`, `from`, `to`, `samples` (default `220`), `strokeWidth`, `dash`

### `area(fnExpr, from?, to?, opts?)`
Shades the definite integral region between `y = f(x)` and `y = 0` (or between `f(x)` and `opts.fn2`).
- `color`, `opacity` (default `0.22`), `fn2`, `label`

### `tangent(fnExpr, at, opts?)`
Computes exact symbolic derivative via `mathjs.derivative` (with central-difference fallback) and draws the tangent line and tangency marker at `x = at`.
- `length`, `color`, `label`, `showPoint` (default `true`), `dash`

### `triangle(A, B, C, opts?)` & `angleArc(vertex, p1, p2, opts?)`
Draws geometric triangles and interior angle arcs (with automatic 90° square right-angle indicator when `rightAngle=true` or angle ≈ 90°).
- Uses math coordinates when `axes()` is active, or canvas pixel coordinates with `coords="canvas"`.
