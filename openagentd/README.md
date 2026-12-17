# Gradient Themes for OpenAgentd 4.1+

This folder brings the **VSCode Gradient Themes** experience to [**OpenAgentd 4.1.0+**](https://github.com/lthoangg/OpenAgentd) and its [**Plugin Marketplace**](https://marketplace.openagentd.dev) (`github.com/openagentd/plugins`) using OpenAgentd's official declarative theme & keybinding APIs (`contributes.themes`, `contributes.keybindings`, `engines.openagentd: ">=4.1.0"`, zero extra permissions).

## What's Included

| Path | Purpose |
| :--- | :--- |
| [`plugin/`](./plugin/) | Complete, sandboxed OpenAgentd Plugin API v2 bundle (`gradient-themes`) with **zero extra permissions**, shipping **35 zero-warning `schema_version: 1` theme JSON files** (`dev.openagentd/themes/*.json`), **10 native keybindings**, **Gradient Studio** dock/page/settings panel, status chips, 12 commands, 13 MCP tools, and the `gradient-themes` Agent Skill. |
| [`marketplace/gradient-themes.json`](./marketplace/gradient-themes.json) | Ready-to-submit marketplace entry for [`openagentd/plugins`](https://github.com/openagentd/plugins) (`marketplace/plugins/gradient-themes.json`), targeting `min_app: "4.1.0"`. |

---

## Feature Parity Highlights

- **35 Native OpenAgentd 4.1+ Themes in Settings → Appearance**:
  - **6 Core VSCode Gradient Light/Dark Pairs (12 themes)**: `Gradient — Classic` (Light/Dark), `Gradient — Glacier` (Light/Dark), `Gradient — Matcha & Pine`, `Gradient — Rose & Berry`, `Gradient — Cream & Espresso`, `Gradient — Iris & Plum`.
  - **29 Curated 4-Color Aurora Wash Themes**: All remaining curated & monochrome `Pure` palettes (`Borealis`, `Sakura`, `Matcha Yuzu`, `Iris Dusk`, `Sunset Lagoon`, `Fjord`, `Peach Sorbet`, `Kyoto Autumn`, `Coral Reef`, `Rose Champagne`, `Glacier Aurora`, `Cafe Matcha`, `Neon Pastel`, `Desert Sun`, `Orchid`, `Tokyo Neon`, `Amalfi Citrus`, `Taro Milk Tea`, `Emerald`, `Sangria`, `Sunbeam`, `Pure Cyan`, `Pure Peach`, `Pure Indigo`, `Pure Rose`, `Pure Blue`, `Pure Matcha`, `Pure Honey`, `Pure Violet`).
  - Every theme JSON defines **all 42 public OpenAgentd tokens** for both `light` and `dark` plus `effects.wash` (4 RGB stops + wash strength) with **zero parser warnings**.
- **Interactive Gradient Studio + Export**:
  - Live interactive preview with **Breathing Aurora** (Full Wave, Pulse, Shimmer, Auto-Morph, Speed `20%–300%`), **Seamless / Per-Panel** (7 components), **Semantic / Palette** code syntax, 4-stop color pickers, 4-hex quick-paste, custom palette saving, favorites, favorites-only rolling, procedural harmonious randomizer, 30-step undo history, and swap corners.
  - Export any custom Studio configuration as a valid **OpenAgentd 4.1+ Theme JSON** (`export_theme_json`) ready for `~/.config/openagentd/themes/<name>.json`, or as standalone CSS (`export_css`).
- **Status Bar Chips, Commands, Keybindings & Agent Skill**:
  - Live status chips (`↻ Roll`, `Breathe`, `Studio`), 12 Command Palette commands, 10 native `Mod+Alt+Shift+...` keybindings, 13 MCP tools, and the `gradient-themes` Agent Skill.

---

## Local Testing & Verification

### 1. Run unit tests

```bash
bun test openagentd/plugin/test/plugin.test.ts
```

### 2. Validate & install in OpenAgentd 4.1+

```bash
agentd plugin check ./openagentd/plugin
agentd plugin add ./openagentd/plugin
```

Then open **Settings → Appearance** in OpenAgentd 4.1.0+, select any **Gradient — …** theme for Light and/or Dark mode, and enable **Gradient wash**.

---

## Publishing to the OpenAgentd Marketplace

1. Commit and push `openagentd/` to `main` on `https://github.com/iamqazolp/vscode-gradient-themes`.
2. Recompute the pinned commit SHA and plugin tree fingerprint:
   ```bash
   git rev-parse HEAD
   agentd plugin check ./openagentd/plugin   # copy the "sha256 (marketplace)" value
   ```
3. Update `rev` and `sha256` in [`marketplace/gradient-themes.json`](./marketplace/gradient-themes.json) (with `"min_app": "4.1.0"`).
4. Fork [`openagentd/plugins`](https://github.com/openagentd/plugins), copy `gradient-themes.json` to `marketplace/plugins/gradient-themes.json`, run:
   ```bash
   make marketplace-check
   make marketplace-plugins
   ```
   and open a Pull Request.
