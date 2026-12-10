# `@aksha-diagrams/web-editor`

Browser editor integrations for the Aksha Diagrams (`.ad`) DSL, powered by the shared `aksha-diagrams/language` specification and parser.

## Included Integrations

- **Monaco Editor** (`@aksha-diagrams/web-editor/monaco`): Monarch syntax highlighting, bracket matching, light & dark themes (`aksha-light`, `aksha-dark`), context-aware completion, hover docs, signature help, and live validation markers.
- **CodeMirror 6** (`@aksha-diagrams/web-editor/codemirror`): `StreamLanguage` tokenizer, completion source, linter diagnostics with quick fixes, and hover tooltips.
- **Highlight.js** (`@aksha-diagrams/web-editor/highlightjs`): `hljsDefineAksha` and `registerAkshaHighlightJs`.
- **Prism.js** (`@aksha-diagrams/web-editor/prism`): `akshaPrismGrammar` and `registerAkshaPrism`.
