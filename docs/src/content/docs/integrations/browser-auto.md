---
title: Browser CDN Auto-Renderer
description: Zero-build IIFE bundle that automatically transforms <code class="language-ad"> blocks on DOMContentLoaded.
---

For static HTML sites, CMS templates, or CDN scripts without a bundler, include `dist/styles.css` and `dist/auto.global.js`:

```html {5-6, 9} title="index.html"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="https://unpkg.com/aksha-diagrams/dist/styles.css" />
  <script defer src="https://unpkg.com/aksha-diagrams/dist/auto.global.js"></script>
</head>
<body>
  <pre><code class="language-ad" data-align="right" data-width="45%" data-caption="Fig 1: Ethanol">
    domain chem
    molecule("CCO", 150, 120, 1.1, "Ethanol")
  </code></pre>

  <p>
    Surrounding prose wraps around the rendered vector molecule automatically.
  </p>
</body>
</html>
```

## Data Attributes

When `<code class="language-ad">` is rendered by Markdown highlighters or written in HTML, you can pass layout metadata via:
- `data-ad-meta="right width=\"45%\" caption=\"Fig 1\""` (full fence metadata string), or
- Individual attributes: `data-align`, `data-width`, `data-caption`, `data-theme`, `data-domain`.

If the `<code>` element sits inside a `<pre>`, `renderAll()` replaces the outer `<pre>` with the `<figure class="ad-figure">...</figure>`.

## Programmatic Browser Helpers (`window.AkshaDiagrams`)

The IIFE bundle exposes `window.AkshaDiagrams` (also importable via `aksha-diagrams/auto`):
- `renderAll(options?)`: Scans and renders matching blocks (`selector` defaults to `'code.language-ad'`)
- `observeAdBlocks(options?)`: Attaches a `MutationObserver` to auto-render dynamically injected blocks
- `renderAd`, `renderAdSync`, `AkshaDiagram`, `parseAdScript`, `parseFenceMeta`
