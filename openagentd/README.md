# Gradient Themes for OpenAgentd (Marketplace Plugin + Host Theme API)

This folder brings the full **VSCode Gradient Themes** experience to [**OpenAgentd**](https://github.com/lthoangg/OpenAgentd) and its [**Plugin Marketplace**](https://marketplace.openagentd.dev) (`github.com/openagentd/plugins`).

## Architecture & What's Included

Upstream OpenAgentd (as of `main`) supports Plugin API v2 (`commands`, `panels`, `statusItems`, custom HTML `settings`, tools, and skills) inside a strict sandbox (`sandbox="allow-scripts allow-forms"` without `allow-same-origin`), and its built-in appearance switcher currently supports only `system | light | dark`.

To keep **100% of the features from VSCode Gradient Themes** while staying completely faithful to OpenAgentd's security model (zero sandbox bypasses, zero extra permissions), this directory ships three cleanly separated deliverables:

| Path | Purpose |
| :--- | :--- |
| [`plugin/`](./plugin/) | Complete, sandboxed OpenAgentd Plugin API v2 bundle (`gradient-themes`) with **zero extra permissions**. Works on stock OpenAgentd 4.0+ (Gradient Studio panel, status chips, commands, tools, agent skill, CSS export) and activates live full-window theming automatically when the Host Theme API is present. |
| [`marketplace/gradient-themes.json`](./marketplace/gradient-themes.json) | Ready-to-submit marketplace entry for [`openagentd/plugins`](https://github.com/openagentd/plugins) (`marketplace/plugins/gradient-themes.json`), pre-validated against OpenAgentd's marketplace rules. |
| [`host-patch/openagentd-plugin-theme-api.patch`](./host-patch/openagentd-plugin-theme-api.patch) | Clean, minimal, sandbox-safe upstream PR patch for [`lthoangg/OpenAgentd`](https://github.com/lthoangg/OpenAgentd) adding declarative `ui.setTheme(...)` (allowlisted CSS tokens + structured 4-color gradient mesh + 10 FPS Breathing Aurora engine + shortcut dispatch). |

---

## Full Feature Parity Checklist

- **12 Built-in Gradient Themes + Native OpenAgentd Paper Blend**:
  - `Gradient — Light`, `Gradient — Dark`
  - `Gradient — Glacier Light`, `Gradient — Glacier Dark`
  - `Gradient — Matcha Light`, `Gradient — Pine Dark`
  - `Gradient — Rose Light`, `Gradient — Berry Dark`
  - `Gradient — Cream Light`, `Gradient — Espresso Dark`
  - `Gradient — Iris Light`, `Gradient — Plum Dark`
  - `Native OpenAgentd Paper` (drapes the translucent gradient wash over OpenAgentd's built-in Light/Dark theme)
- **30 Curated 4-Color Palettes + Custom Builder**:
  - All 30 palettes (`Gradient Classic`, `Borealis`, `Sakura`, `Matcha Yuzu`, `Iris Dusk`, `Sunset Lagoon`, `Fjord`, `Peach Sorbet`, `Kyoto Autumn`, `Coral Reef`, `Rose Champagne`, `Glacier`, `Cafe Matcha`, `Neon Pastel`, `Desert Sun`, `Orchid`, `Tokyo Neon`, `Amalfi Citrus`, `Taro Milk Tea`, `Emerald`, `Sangria`, `Sunbeam`, plus all 8 monochrome `Pure` washes).
  - 4-stop color pickers, 4-hex quick-paste, save custom palettes, remove/restore built-in palettes, favorites, favorites-only roll, procedural harmonious palette generator, 30-step undo history, swap corner colors, and randomize-on-startup.
- **Breathing Aurora Engine**:
  - Master toggle + **Full Wave**, **Pulse**, **Shimmer**, **Auto-Morph**, and **Speed** (`20%–300%`), auto-pausing when unfocused or hidden.
- **Seamless & Per-Panel Controls (7 Components)**:
  - Unified GPU-composited backdrop (`#oa-plugin-aurora-backdrop`) or Split Per-Panel mode, with independent toggles and per-component custom palettes for **Chat**, **Sidebar**, **Review**, **Terminal**, **Bars**, **Selection**, and **Syntax**.
- **Code Syntax Modes**:
  - Switch between **Semantic** (built-in theme syntax tokens) and **Palette** (active 4-stop gradient mapped to readable high-contrast `.th-*` syntax tokens).
- **Status Bar Chips, Command Palette, Shortcuts & Agent Skill**:
  - Live status chips (`↻ Roll`, `Breathe`, `Studio`), 12 Command Palette commands, `Alt+Shift+P/G/Z/B/S/C/R/Up/Down/0` shortcuts, 12 MCP tools, and the `gradient-themes` Agent Skill.

---

## Local Testing & Verification

### 1. Run the plugin's unit tests

```bash
bun test openagentd/plugin/test/plugin.test.ts
```

### 2. Validate & install in OpenAgentd

```bash
agentd plugin check ./openagentd/plugin
agentd plugin add ./openagentd/plugin
```

### 3. Enable live full-window theming in OpenAgentd (Host Theme API Patch)

```bash
git clone https://github.com/lthoangg/OpenAgentd.git
cd OpenAgentd
git apply /path/to/vscode-gradient-themes/openagentd/host-patch/openagentd-plugin-theme-api.patch

# Verify backend + web
cd appv3 && cargo test -p appv3-api --test integration plugin_ui
cd ../web && bun install && bun run build && bun test src/__tests__/lib/plugin-theme.test.ts src/__tests__/api/sse-contract.test.ts
```

---

## Publishing to the OpenAgentd Marketplace

1. Commit and push `openagentd/plugin/` to `main` on `https://github.com/iamqazolp/vscode-gradient-themes`.
2. Recompute the pinned commit SHA and plugin tree fingerprint:
   ```bash
   git rev-parse HEAD
   agentd plugin check ./openagentd/plugin   # copy the "sha256 (marketplace)" value
   ```
3. Update `rev` and `sha256` in [`marketplace/gradient-themes.json`](./marketplace/gradient-themes.json).
4. Fork [`openagentd/plugins`](https://github.com/openagentd/plugins), copy `gradient-themes.json` to `marketplace/plugins/gradient-themes.json`, run:
   ```bash
   make marketplace-check
   make marketplace-plugins
   ```
   and open a Pull Request.
5. (Optional) Open a Pull Request on [`lthoangg/OpenAgentd`](https://github.com/lthoangg/OpenAgentd) with [`host-patch/openagentd-plugin-theme-api.patch`](./host-patch/openagentd-plugin-theme-api.patch) to enable live `ui.setTheme` support for all OpenAgentd users.
