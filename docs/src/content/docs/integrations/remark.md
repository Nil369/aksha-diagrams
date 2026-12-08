---
title: Unified / Remark Plugin
description: Integrate aksha-diagrams with react-markdown, Astro, MDX, Docusaurus, and unified pipelines.
---

Import the plugin from `aksha-diagrams/remark`:

```ts
import { remarkAkshaDiagrams } from 'aksha-diagrams/remark';
import 'aksha-diagrams/styles.css';
```

## With `react-markdown`

Because `remarkAkshaDiagrams` defaults to `mode: 'hast'`, it attaches HAST `data.hName`, `data.hProperties`, and `data.hChildren` directly—so `react-markdown` renders `<figure>` and `<svg>` natively **without** requiring `rehype-raw`:

```tsx {2, 7} title="DocumentPreview.tsx"
import ReactMarkdown from 'react-markdown';
import { remarkAkshaDiagrams } from 'aksha-diagrams/remark';
import 'aksha-diagrams/styles.css';

export function DocumentPreview({ markdown }: { markdown: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkAkshaDiagrams]}>
      {markdown}
    </ReactMarkdown>
  );
}
```

## With `unified` + `remark-rehype` + `rehype-stringify`

```ts
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { remarkAkshaDiagrams } from 'aksha-diagrams/remark';

const file = await unified()
  .use(remarkParse)
  .use(remarkAkshaDiagrams)
  .use(remarkRehype)
  .use(rehypeStringify)
  .process(markdownSource);

console.log(String(file));
```

## With Astro / MDX

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import { remarkAkshaDiagrams } from 'aksha-diagrams/remark';

export default defineConfig({
  markdown: {
    remarkPlugins: [remarkAkshaDiagrams],
  },
});
```

## Plugin Options (`RemarkAkshaOptions`)

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `lang` | `string` | `'ad'` | Fenced code block language tag to transform |
| `mode` | `'hast' \| 'html'` | `'hast'` | `'hast'` emits native HAST elements; `'html'` emits raw mdast `html` nodes |
| `throwOnError` | `boolean` | `false` | Throw instead of rendering a fallback `.ad-error` figure |
| `theme` / `width` / `height` | `RenderOptions` | — | Default diagram render options |
