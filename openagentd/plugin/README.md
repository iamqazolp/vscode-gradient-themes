# Gradient Themes for OpenAgentd

Soft 4-color gradients, **35 native OpenAgentd 4.1+ Light/Dark themes with Gradient Wash**, **30 curated palettes**, a live **Gradient Studio**, and custom **OpenAgentd Theme JSON export** for [OpenAgentd](https://github.com/lthoangg/OpenAgentd).

## Features

- **35 Native OpenAgentd 4.1+ Themes (`contributes.themes`)**:
  - Pick any theme directly in **Settings → Appearance** (independent Light & Dark selectors) and toggle **Gradient wash** on for the translucent 4-color aurora wash across the chat shell, stage, and sidebar.
  - **6 Core VSCode Gradient Pairs (12 themes)**:
    - `Gradient — Classic` (Gradient Light / Dark)
    - `Gradient — Glacier` (Glacier Light / Dark)
    - `Gradient — Matcha & Pine` (Matcha Light / Pine Dark)
    - `Gradient — Rose & Berry` (Rose Light / Berry Dark)
    - `Gradient — Cream & Espresso` (Cream Light / Espresso Dark)
    - `Gradient — Iris & Plum` (Iris Light / Plum Dark)
  - **29 Curated 4-Color Aurora Wash Themes**:
    - `Borealis`, `Sakura`, `Matcha Yuzu`, `Iris Dusk`, `Sunset Lagoon`, `Fjord`, `Peach Sorbet`, `Kyoto Autumn`, `Coral Reef`, `Rose Champagne`, `Glacier Aurora`, `Cafe Matcha`, `Neon Pastel`, `Desert Sun`, `Orchid`, `Tokyo Neon`, `Amalfi Citrus`, `Taro Milk Tea`, `Emerald`, `Sangria`, `Sunbeam`, plus all 8 monochrome `Pure` washes (`Pure Cyan`, `Pure Peach`, `Pure Indigo`, `Pure Rose`, `Pure Blue`, `Pure Matcha`, `Pure Honey`, `Pure Violet`).
- **Interactive Gradient Studio + Custom 4-Stop Builder**:
  - Live interactive preview with **Breathing Aurora** (Full Wave, Pulse, Shimmer, Auto-Morph, Speed), **Seamless / Per-Panel** (7 components), **Semantic / Palette** syntax modes, favorites, favorites-only rolling, procedural harmonious randomizer, 30-step undo history, and corner color swapping.
  - One-click **Export OpenAgentd 4.1+ Theme JSON** (`schema_version: 1`) ready to drop into `~/.config/openagentd/themes/<name>.json`, plus standalone CSS export.
- **Status Bar Chips, Command Palette, Native Keybindings & Agent Skill**:
  - Workspace status chips: **`↻ Roll`**, **`Breathe`**, and **`Studio`**.
  - 12 Command Palette actions + 10 native `contributes.keybindings` shortcuts (rebindable in OpenAgentd Settings).
  - Ask OpenAgentd directly in chat (e.g. *"Craft a cozy autumn 4-color gradient and export the OpenAgentd theme JSON"*).
- **Zero Extra Permissions**:
  - Sandboxed Plugin API v2 bundle (`engines.openagentd: ">=4.1.0"`) requesting no network, subprocess, environment, or workspace permissions.

## Install

Requires **OpenAgentd 4.1.0+**.

```bash
agentd plugin add gradient-themes
```

Or from a local checkout:

```bash
agentd plugin add ./openagentd/plugin
```

Then open **Settings → Appearance** in OpenAgentd, choose any **Gradient — …** theme for Light and/or Dark mode, and enable **Gradient wash**.

## Keyboard Shortcuts

All shortcuts are declared via `contributes.keybindings` and can be rebound in OpenAgentd's keybinding settings (`Mod` = `⌘` on macOS, `Ctrl` on Linux/Windows):

| Action | Default Shortcut |
| :--- | :--- |
| **Open Gradient Studio** | `Mod + Alt + Shift + P` |
| **Roll Random Palette** | `Mod + Alt + Shift + G` |
| **Previous Palette (Undo)** | `Mod + Alt + Shift + Z` |
| **Toggle Breathing Aurora** | `Mod + Alt + Shift + B` |
| **Seamless / Per-Panel** | `Mod + Alt + Shift + S` |
| **Code Syntax Mode** | `Mod + Alt + Shift + C` |
| **Swap Corner Colors** | `Mod + Alt + Shift + R` |
| **Intensity ±15%** | `Mod + Alt + Shift + Up / Down` |
| **Toggle Overlay On / Off** | `Mod + Alt + Shift + 0` |
