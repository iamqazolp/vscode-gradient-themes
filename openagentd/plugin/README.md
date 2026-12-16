# Gradient Themes for OpenAgentd

Soft 4-color gradient washes, 12 built-in themes, 30 curated palettes, a live **Gradient Studio**, and **Breathing Aurora** animations for [OpenAgentd](https://github.com/lthoangg/OpenAgentd).

## Features (Full Parity with VSCode Gradient Themes)

- **12 Built-in Gradient Themes + Native OpenAgentd Paper Blend**:
  - `Gradient — Light`, `Gradient — Dark`
  - `Gradient — Glacier Light`, `Gradient — Glacier Dark`
  - `Gradient — Matcha Light`, `Gradient — Pine Dark`
  - `Gradient — Rose Light`, `Gradient — Berry Dark`
  - `Gradient — Cream Light`, `Gradient — Espresso Dark`
  - `Gradient — Iris Light`, `Gradient — Plum Dark`
  - `Native OpenAgentd Paper` (drapes the translucent wash gently over OpenAgentd's built-in Light/Dark theme)
- **30 Curated 4-Color Palettes + Custom Builder**:
  - Includes `Gradient Classic`, `Borealis`, `Sakura`, `Matcha Yuzu`, `Iris Dusk`, `Sunset Lagoon`, `Fjord`, `Peach Sorbet`, `Kyoto Autumn`, `Coral Reef`, `Rose Champagne`, `Glacier`, `Cafe Matcha`, `Neon Pastel`, `Desert Sun`, `Orchid`, `Tokyo Neon`, `Amalfi Citrus`, `Taro Milk Tea`, `Emerald`, `Sangria`, `Sunbeam`, plus 8 monochrome `Pure` washes.
  - Inline 4-stop color builder, 4-hex quick-paste, custom palette saving, favorites, favorites-only rolling, hide/restore, procedural harmonious randomizer, undo history, and corner rotation.
- **Breathing Aurora Engine**:
  - Toggle **Full Wave**, **Pulse**, **Shimmer**, and **Auto-Morph**, with **Speed** (`20%–300%`) and automatic pause when unfocused.
- **Seamless & Per-Panel Controls (7 Components)**:
  - Keep one unified aurora wash across the whole window, or toggle/customize **Chat**, **Sidebar**, **Review**, **Terminal**, **Bars**, **Selection**, and **Syntax** independently.
- **Status Bar Chips, Command Palette & Agent Skill**:
  - Workspace status chips: **`↻ Roll`**, **`Breathe`**, and **`Studio`**.
  - 12 Command Palette actions + global keyboard shortcuts (`Alt+Shift+P/G/Z/B/S/C/R/Up/Down/0`).
  - Ask OpenAgentd directly in chat (e.g. *"Switch to Glacier Dark with a Sakura gradient and turn on Breathing Aurora"*).
- **Zero Extra Permissions**:
  - Sandboxed Plugin API v2 bundle requesting no network, subprocess, environment, or workspace permissions.

## Install

```bash
agentd plugin add gradient-themes
```

Or from a local checkout:

```bash
agentd plugin add ./openagentd/plugin
```

## Keyboard Shortcuts

| Action | Shortcut |
| :--- | :--- |
| **Open Gradient Studio** | `Alt / Option + Shift + P` |
| **Roll Random Palette** | `Alt / Option + Shift + G` |
| **Previous Palette (Undo)** | `Alt / Option + Shift + Z` |
| **Toggle Breathing Aurora** | `Alt / Option + Shift + B` |
| **Seamless / Per-Panel** | `Alt / Option + Shift + S` |
| **Code Syntax Mode** | `Alt / Option + Shift + C` |
| **Swap Corner Colors** | `Alt / Option + Shift + R` |
| **Intensity ±15%** | `Alt / Option + Shift + Up / Down` |
| **Toggle Overlay On / Off** | `Alt / Option + Shift + 0` |
