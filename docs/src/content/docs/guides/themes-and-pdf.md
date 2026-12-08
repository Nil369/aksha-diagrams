---
title: Themes & Print / PDF Export
description: Automatic Light/Dark theming, blueprint/paper presets, deterministic IDs, and PDF print safety.
---

`aksha-diagrams` is engineered so diagrams look identical in live dark/light editors and exported PDFs.

## Automatic Light & Dark Themes

By default (`theme="default"`), SVGs use `currentColor` and CSS custom property fallbacks:

| CSS Variable | Light Default | Dark Default | Role |
| --- | --- | --- | --- |
| `--ad-fg` | `#0f172a` | `#f1f5f9` | Primary strokes, arrows, and text |
| `--ad-bg` | `transparent` | `transparent` | Diagram canvas background |
| `--ad-accent` | `#2563eb` | `#60a5fa` | Primary highlights, plots, vectors |
| `--ad-accent-2` | `#7c3aed` | `#a78bfa` | Secondary accents, DNA strand B |
| `--ad-muted` | `#64748b` | `#94a3b8` | Axis ticks, captions, hatch lines |
| `--ad-surface` | `rgba(148,163,184,0.12)` | `rgba(148,163,184,0.14)` | Node/mass fills |
| `--ad-border` | `rgba(148,163,184,0.45)` | `rgba(148,163,184,0.35)` | Subtle borders |
| `--ad-grid` | `rgba(148,163,184,0.25)` | `rgba(148,163,184,0.18)` | Coordinate & blueprint grid |

Dark mode activates automatically via:
1. `@media (prefers-color-scheme: dark)` (unless `:root[data-theme='light']` is set)
2. `.dark`, `[data-theme='dark']`, or `[data-color-mode='dark']` ancestor selectors

## Built-in Named Themes

Specify `theme="..."` in the fence header or `theme <name>` inside the DSL script:
- `default` — Transparent background with `currentColor` / CSS variable fallbacks
- `light` — Explicit crisp light palette on `#ffffff`
- `dark` — Deep slate `#0f172a` background with luminous strokes
- `blueprint` — Technical `#0c2d57` background with cyan `#38bdf8` accents and a 24px grid pattern
- `paper` — Warm archival `#fffbeb` background with serif typography and `#b45309` ink

## Why PDF Engines Never Break

1. **No `<foreignObject>`**: LaTeX expressions (`math(...)` or `$...$`) are compiled synchronously by `mathjax-full` (`fontCache: 'none'`) directly into inline `<path>` vectors.
2. **Inline Presentation Attributes**: Every shape includes explicit `stroke`, `fill`, `stroke-width`, and `font-family` attributes directly on SVG nodes, so standalone SVGs render cleanly even without external CSS.
3. **Deterministic Hashed `<defs>` IDs**: Marker and pattern IDs use an FNV-1a hash of the diagram script & options (`ad-<7-char-hash>-<name>`), ensuring zero ID collisions when multiple diagrams appear on the same page.
4. **Print Media Safety**: `@media print` sets `break-inside: avoid` / `page-break-inside: avoid` on `.ad-figure`, `break-after: avoid` on headings, and preserves `.ad-align-left` / `.ad-align-right` floats.
