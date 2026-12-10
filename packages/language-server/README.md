# `@aksha-diagrams/language-server`

Reusable Language Server Protocol (LSP) stdio server for `.ad` (Aksha Diagrams), powered by `aksha-diagrams/language`.

## Capabilities

- Live diagnostics (`textDocument/publishDiagnostics`)
- Context-aware completion (`textDocument/completion`)
- Markdown hover documentation (`textDocument/hover`)
- Signature help (`textDocument/signatureHelp`)
- Quick-fix code actions (`textDocument/codeAction`)
- Full document sync (`textDocument/didOpen`, `didChange`, `didClose`)

## Usage with Neovim (`nvim-lspconfig`)

```lua
local configs = require('lspconfig.configs')
if not configs.aksha then
  configs.aksha = {
    default_config = {
      cmd = { 'aksha-language-server' },
      filetypes = { 'aksha' },
      root_dir = function(fname)
        return vim.fs.dirname(fname)
      end,
    },
  }
end
require('lspconfig').aksha.setup({})
```

## Usage with JetBrains IDEs (LSP4IJ / External Language Server)

Configure an external LSP server pointing to `node /path/to/packages/language-server/dist/server.js` for the `*.ad` file pattern.
