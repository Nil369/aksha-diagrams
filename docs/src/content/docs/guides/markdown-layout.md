---
title: Markdown Fences & Text Wrapping
description: Float diagrams left, right, or center with captions and newspaper-style text wrapping.
---

Every ```` ```ad ```` code block accepts layout attributes directly in the opening fence header so diagrams behave like floated figures with smooth text wrapping in both live preview and PDF export.

## Fence Header Syntax

````markdown {1} title="right-float.md"
```ad right width="45%" caption="Fig 1: Harmonic Oscillator"
domain physics
spring(from=[40, 120], to=[180, 120], coils=8)
mass(180, 95, 64, 50, label="$m$")
```
````

````markdown {1} title="left-float.md"
```ad left width="280px"
domain chem
molecule("CCO", 150, 120, 1.1, "Ethanol")
```
````

````markdown {1} title="blueprint-center.md"
```ad center theme="blueprint"
domain arch
node("api", "API Gateway", type="service")
node("db", "PostgreSQL", type="db")
edge("api", "db", weight=2, label="SQL")
```
````

## Supported Fence Attributes

| Attribute | Values | Default | Description |
| --- | --- | --- | --- |
| `left` / `right` / `center` or `align="..."` | `left`, `right`, `center` | `center` | Controls float direction via `.ad-align-{left\|right\|center}` |
| `width="..."` | Any valid CSS length (`"45%"`, `"280px"`, `"24rem"`) | omitted | Applied inline to `<figure style="width: ...">` |
| `caption="..."` | Quoted text string | omitted | Rendered inside `<figcaption class="ad-caption">` (HTML-escaped) |
| `theme="..."` | `default`, `light`, `dark`, `blueprint`, `paper` | `default` | Applies theme tokens and `ad-theme-{name}` / `data-ad-theme` |
| `domain="..."` | `core`, `physics`, `math`, `chem`, `bio`, `arch` | auto-inferred | Sets domain class `ad-domain-{domain}` |
| `class="..."` | CSS class name(s) | omitted | Appended to `<figure class="...">` |
| `title="..."` | Quoted string | omitted | Sets SVG `<title>` and `aria-label` |

## Generated HTML Structure

```html
<figure class="ad-figure ad-align-right" data-ad-theme="default" style="width: 45%">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 380" width="100%" ...>
    ...
  </svg>
  <figcaption class="ad-caption">Fig 1: Harmonic Oscillator</figcaption>
</figure>
```

## Layout & Responsive Rules (`styles.css`)

- `.ad-align-left`: `float: left; margin: 0.25rem 1.5rem 1rem 0;`
- `.ad-align-right`: `float: right; margin: 0.25rem 0 1rem 1.5rem;`
- `.ad-align-center`: `float: none; clear: both; margin: 1.25rem auto; text-align: center;`
- **Heading clearance**: `:where(h1, h2, h3, h4, h5, h6) { clear: both; }` prevents subsequent headings from colliding with floated figures while keeping CSS specificity at zero.
- **Mobile stacking**: Below `640px` (`@media screen and (max-width: 640px)`), left and right floats stack cleanly to `width: 100%` with `float: none`.
