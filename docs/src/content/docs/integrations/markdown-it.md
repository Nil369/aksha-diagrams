---
title: Markdown-it Plugin
description: Synchronous fence plugin for live Markdown editors and md-to-pdf pipelines.
---

Import from `aksha-diagrams/markdown-it`:

```ts {2-5} title="editor.ts"
import MarkdownIt from 'markdown-it';
import { markdownItAkshaDiagrams } from 'aksha-diagrams/markdown-it';
import 'aksha-diagrams/styles.css';

const md = new MarkdownIt({ html: true }).use(markdownItAkshaDiagrams);
const html = md.render(markdownSource);
```

## How It Works

`markdownItAkshaDiagrams` wraps `md.renderer.rules.fence`:
- Any code fence starting with ```` ```ad ```` (including optional fence attributes like ```` ```ad right width="45%" caption="..." ````) is compiled synchronously via `renderAdSync()`.
- All other fenced code blocks (e.g., ```` ```ts ````, ```` ```python ````) delegate cleanly to the existing `fence` renderer rule.
- Errors during live typing render an inline `<figure class="ad-figure ad-error">...</figure>` by default (set `{ throwOnError: true }` to throw instead).

## Passing Default Options

```ts
const md = new MarkdownIt().use(markdownItAkshaDiagrams, {
  theme: 'light',
  width: 560,
  height: 340,
});
```
