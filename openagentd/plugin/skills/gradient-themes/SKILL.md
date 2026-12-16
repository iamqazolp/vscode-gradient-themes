---
name: gradient-themes
description: Customize OpenAgentd's Gradient Themes, 30 curated 4-color palettes, 12 built-in themes, Breathing Aurora animations, per-panel controls, and code syntax colors. Use when the user asks to change the theme, roll a gradient, tweak colors, toggle breathing, or export theme CSS.
---

# Gradient Themes for OpenAgentd

Control the `gradient-themes` plugin through the `mcp` tool with `server: "gradient-themes"`:

- `get_state` — inspect the active built-in theme, current 4-color palette, intensity, Breathing Aurora settings, per-component overrides, favorites, and all 30 curated palettes.
- `set_theme` — switch to any of the 12 built-in themes (`gradient-light`, `gradient-dark`, `glacier-light`, `glacier-dark`, `matcha-light`, `pine-dark`, `rose-light`, `berry-dark`, `cream-light`, `espresso-dark`, `iris-light`, `plum-dark`), `"native"` (keep OpenAgentd Paper underneath the gradient wash), or `"random"`.
- `set_palette` — apply a named palette (e.g. `Sakura`, `Borealis`, `Matcha Yuzu`, `Iris Dusk`, `Gradient Classic`, `Pure Blue`, etc.) or pass 4 custom hex colors via `colors: "#EA4335 #FBBC04 #34A853 #4285F4"`, either globally or for a single `component` (`chat`, `sidebar`, `review`, `terminal`, `bars`, `selection`, `syntax`).
- `roll_palette` — roll a fresh random palette (`mode`: `"auto"`, `"curated"`, or `"procedural"`).
- `undo_palette` — restore the previous palette from roll history.
- `rotate_corners` — rotate the 4 gradient corners clockwise (or `reverse: true` for counter-clockwise).
- `set_overlay_enabled` — turn the soft gradient wash on or off.
- `set_intensity` — set `intensity` (`0.2` to `3.0`, where `1.0` is `100%`) or pass a `delta` (`0.15` / `-0.15`).
- `set_breathe` — turn Breathing Aurora on/off and configure `wave`, `pulse`, `shimmer`, `morph`, and `speedPct` (`20`–`300`).
- `set_layout` — toggle `seamless` vs. split per-panel mode, switch `syntaxMode` (`"semantic"` or `"palette"`), toggle individual components, or `resetAllComponents: true`.
- `manage_palettes` — save custom palettes (`save_custom`), star/unstar favorites (`toggle_favorite`), toggle favorites-only rolling (`toggle_fav_only`), remove/restore palettes, toggle `autoOnStartup`, or `reset_classic`.
- `export_css` — return the complete standalone OpenAgentd CSS custom properties block for the active configuration.

When the user asks for a mood (for example "something cozy warm", "cyberpunk neon", or "soft matcha"), either pick a matching curated palette or craft 4 harmonious hex stops and apply them with `set_palette`, then briefly mention the palette name and hex colors you applied.
