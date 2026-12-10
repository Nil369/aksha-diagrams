# Changelog

## 1.0.4

- Fixed theme selector dropdown option contrast in dark VS Code themes (`--vscode-dropdown-background` / `--vscode-dropdown-foreground` / `body.vscode-light` rules).
- Added **Export PNG** toolbar action and `Aksha Diagrams: Export as PNG` (`aksha.exportPng`) command using 2x high-DPI canvas rasterization.
- Expanded `README.md` with `.ad` syntax examples and a developer `test.md` Markdown Preview verification guide.
- Aligned extension version with `aksha-diagrams` `1.0.4`.

## 1.0.3

- Initial Marketplace-ready release of the **Aksha Diagrams** VS Code extension.
- Added `.ad` language registration, TextMate grammar (`source.ad`), Markdown fenced-block injection, and domain-organized snippets.
- Added context-aware completions, signature help, hover docs, live diagnostics, and quick-fix code actions powered by `aksha-diagrams/language`.
- Added live interactive SVG preview with zoom, pan, fit-to-screen, theme selector, clickable diagnostics, and SVG export.
- Added VS Code Markdown Preview integration via `aksha-diagrams/markdown-it`.
- Added HTML document preview command for `<pre class="language-ad">` and `<code class="language-ad">` blocks.
- Added `.ad` custom SVG file icon and **Aksha Diagrams Icons** File Icon Theme.
