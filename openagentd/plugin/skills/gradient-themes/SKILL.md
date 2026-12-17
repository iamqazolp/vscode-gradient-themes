---
name: gradient-themes
description: Customize OpenAgentd's Gradient Themes, 35 native OpenAgentd 4.1+ light/dark themes with 4-color Gradient Wash, 30 curated palettes, Gradient Studio, Breathing Aurora preview, and OpenAgentd theme JSON export. Use when the user asks to change themes, roll a gradient, craft a custom 4-color theme JSON, or tweak Studio settings.
---

# Gradient Themes for OpenAgentd

This plugin ships **35 native OpenAgentd 4.1+ themes** directly in **Settings → Appearance** (all 6 built-in VSCode Gradient Light/Dark theme pairs + 29 curated 4-color aurora wash themes, each with `light`, `dark`, and `effects.wash`). Remind the user they can pick any of them in **Settings → Appearance** and enable **Gradient wash** there.

Control **Gradient Studio** through the `mcp` tool with `server: "gradient-themes"`:

- `get_state` — inspect the active Studio theme, current 4-color palette, intensity, Breathing Aurora preview settings, per-component overrides, favorites, and all 30 curated palettes.
- `set_theme` — preview any of the 12 built-in themes (`gradient-light`, `gradient-dark`, `glacier-light`, `glacier-dark`, `matcha-light`, `pine-dark`, `rose-light`, `berry-dark`, `cream-light`, `espresso-dark`, `iris-light`, `plum-dark`), `"native"`, or `"random"`.
- `set_palette` — apply a named palette (e.g. `Sakura`, `Borealis`, `Matcha Yuzu`, `Iris Dusk`, `Gradient Classic`, `Pure Blue`, etc.) or pass 4 custom hex colors via `colors: "#EA4335 #FBBC04 #34A853 #4285F4"`, globally or for a single `component` (`chat`, `sidebar`, `review`, `terminal`, `bars`, `selection`, `syntax`).
- `roll_palette` — roll a fresh random palette (`mode`: `"auto"`, `"curated"`, or `"procedural"`).
- `undo_palette` — restore the previous palette from roll history.
- `rotate_corners` — rotate the 4 gradient corners clockwise (or `reverse: true` for counter-clockwise).
- `set_overlay_enabled` — turn the soft gradient wash on or off in Studio and exported theme JSON.
- `set_intensity` — set `intensity` (`0.2` to `3.0`, where `1.0` is `100%`) or pass a `delta` (`0.15` / `-0.15`).
- `set_breathe` — configure Breathing Aurora preview (`wave`, `pulse`, `shimmer`, `morph`, `speedPct` `20`–`300`).
- `set_layout` — toggle `seamless` vs. split per-panel mode, switch `syntaxMode` (`"semantic"` or `"palette"`), toggle individual components, or `resetAllComponents: true`.
- `manage_palettes` — save custom palettes (`save_custom`), star/unstar favorites (`toggle_favorite`), toggle favorites-only rolling (`toggle_fav_only`), remove/restore palettes, toggle `autoOnStartup`, or `reset_classic`.
- `export_theme_json` — generate a valid OpenAgentd 4.1+ `schema_version: 1` theme file JSON (with `light`, `dark`, and `effects.wash`) for the active Studio configuration, ready to drop into `~/.config/openagentd/themes/<name>.json`.
- `export_css` — return the standalone OpenAgentd CSS custom properties block for the active configuration.

When the user asks for a custom mood (for example "something cozy warm", "cyberpunk neon", or "soft matcha"), either suggest one of the 35 built-in themes in **Settings → Appearance** or craft 4 harmonious hex stops with `set_palette` and call `export_theme_json` so they have a ready-to-install OpenAgentd 4.1+ theme file.
