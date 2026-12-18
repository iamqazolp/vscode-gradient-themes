---
name: gradient-themes
description: Customize OpenAgentd's Gradient Themes, 36 native OpenAgentd 4.1+ light/dark themes with 4-color Gradient Wash (6 core pairs + 30 curated & single-color washes including Pure Gray), Gradient Studio, and OpenAgentd theme JSON export. Use when the user asks to browse or craft a custom 4-color theme JSON.
---

# Gradient Themes for OpenAgentd

This plugin ships **36 native OpenAgentd 4.1+ themes** directly in **Settings → Appearance** (6 core VSCode Gradient light/dark pairs + 30 curated & single-color washes, including **Pure Gray**, each with WCAG AA `light` and `dark` tokens plus `effects.wash`). Remind the user they can pick any of them in **Settings → Appearance** and enable **Gradient wash** there.

Open **Gradient Studio** (`Gradient Themes: Open Gradient Studio` / `Mod+Alt+Shift+P`) or drive it through the `mcp` tool with `server: "gradient-themes"`:

- `get_state` — inspect the active Studio theme, current 4-color palette, intensity, Breathing Aurora preview settings, per-component overrides, favorites, and all 31 curated palettes (including `Pure Gray`).
- `set_theme` — preview any of the 12 built-in themes (`gradient-light`, `gradient-dark`, `glacier-light`, `glacier-dark`, `matcha-light`, `pine-dark`, `rose-light`, `berry-dark`, `cream-light`, `espresso-dark`, `iris-light`, `plum-dark`), `"native"`, or `"random"` in Studio.
- `set_palette` — apply a named palette (e.g. `Pure Gray`, `Sakura`, `Borealis`, `Matcha Yuzu`, `Iris Dusk`, `Gradient Classic`, `Pure Blue`, etc.) or pass 4 custom hex colors via `colors: "#52525B #71717A #A1A1AA #D4D4D8"` in Studio.
- `roll_palette` — roll a fresh random palette (`mode`: `"auto"`, `"curated"`, or `"procedural"`) in Studio.
- `undo_palette` — restore the previous palette from Studio roll history.
- `rotate_corners` — rotate the 4 gradient corners clockwise (or `reverse: true` for counter-clockwise) in Studio.
- `set_overlay_enabled` — turn the soft gradient wash on or off in Studio and exported theme JSON.
- `set_intensity` — set OpenAgentd wash strength from `0.05` (`5%`) to `1.0` (`100%`, host maximum) or pass a `delta` (`0.1` / `-0.1`). Maps 1:1 to `effects.wash.strength` in exported theme JSON.
- `set_breathe` — configure Breathing Aurora preview (`wave`, `pulse`, `shimmer`, `morph`, `speedPct` `20`–`300`) inside Studio.
- `set_layout` — toggle `seamless` vs. split per-panel mode, switch `syntaxMode` (`"semantic"` or `"palette"`), toggle individual components, or `resetAllComponents: true`.
- `manage_palettes` — save custom palettes (`save_custom`), star/unstar favorites (`toggle_favorite`), toggle favorites-only rolling (`toggle_fav_only`), remove/restore palettes, toggle `autoOnStartup`, or `reset_classic`.
- `export_theme_json` — generate a valid, WCAG AA OpenAgentd 4.1+ `schema_version: 1` theme file JSON (with `light`, `dark`, and `effects.wash`) for the active Studio configuration. Save it to `~/.config/openagentd/themes/<slug>.json`, then select it in **Settings → Appearance** (restart OpenAgentd if the file was just created).
- `export_css` — return the standalone OpenAgentd CSS custom properties block for the active configuration.

When the user asks for a custom mood (for example "minimal monochrome gray", "cozy warm", or "soft matcha"), either suggest one of the 36 built-in themes in **Settings → Appearance** (like `Gradient — Pure Gray`) or craft 4 harmonious hex stops with `set_palette` and call `export_theme_json` so they have a ready-to-install OpenAgentd 4.1+ theme file.
