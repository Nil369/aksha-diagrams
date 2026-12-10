# Aksha Diagrams (`.ad`) Language Specification

This directory is the **single source of truth** for the `.ad` diagramming language across the Aksha Diagrams developer ecosystem (VS Code extension, TextMate grammar, Monaco, CodeMirror, Prism.js, Highlight.js, Language Server, and documentation).

## Structure

- `specification/`
  - `syntax.md` — Official `.ad` language reference and grammar rules.
  - `domains.json` — Supported domains (`core`, `physics`, `math`, `chem`, `bio`, `arch`, `data`, `geo`) and aliases.
  - `keywords.json` — Directives, block keywords, literals, themes, directions, and Markdown fence metadata.
  - `types.json` — Primitive value types and domain enum definitions.
  - `parameters.json` — Shared common parameter schemas.
  - `primitives.json` — Complete catalog of all DSL commands, aliases, positional/named parameters, types, and examples derived directly from `src/core/renderer.ts`.
- `grammar/`
  - `aksha-diagrams.tmLanguage.json` — Production TextMate grammar (`source.ad`) generated/synced from `specification/`.
- `snippets/`
  - `aksha-diagrams.json` — Domain-organized editor snippets derived from real DSL primitives.

## Regenerating / Verifying Artifacts

Run the sync script from the repository root after updating `language/specification/*.json`:

```bash
node scripts/sync-language.mjs
```
