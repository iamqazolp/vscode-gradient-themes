"use strict";

/** The installed color themes, with enough color from each for the Studio to draw a small preview. */

const fs = require("fs");
const path = require("path");

const DARK_TYPES = ["vs-dark", "hc-black"];
const MAX_INCLUDES = 5;

// Theme files may contain comments and trailing commas, so look for colors instead of parsing
const HEX = "(#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4}))";
const findColor = (text, key) => {
  const match = new RegExp(`"${key.replace(".", "\\.")}"\\s*:\\s*"${HEX}"`, "i").exec(text);
  return match ? match[1].toUpperCase() : undefined;
};

/** Code colors, most used first. */
function findAccents(text) {
  const counts = new Map();
  for (const [, hex] of text.matchAll(new RegExp(`"foreground"\\s*:\\s*"${HEX}"`, "gi"))) {
    const color = hex.toUpperCase();
    counts.set(color, (counts.get(color) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).map(([color]) => color);
}

/** `{ bg, fg, accents }` for a theme file, following `include` for whatever it does not set itself. */
async function readThemeColors(file, dark) {
  let bg;
  let fg;
  let accents = [];
  for (let i = 0; file && i < MAX_INCLUDES; i++) {
    let text;
    try {
      text = await fs.promises.readFile(file, "utf8");
    } catch (_) {
      break;
    }
    bg = bg || findColor(text, "editor.background");
    fg = fg || findColor(text, "editor.foreground") || findColor(text, "foreground");
    accents = [...new Set([...accents, ...findAccents(text)])];
    const include = /"include"\s*:\s*"([^"]+)"/.exec(text);
    file = include && path.join(path.dirname(file), include[1]);
  }
  fg = fg || (dark ? "#CCCCCC" : "#333333");
  return {
    bg: bg || (dark ? "#1E1E1E" : "#FFFFFF"),
    fg,
    accents: accents.filter((color) => color !== fg).slice(0, 4),
  };
}

/**
 * @param extensions `vscode.extensions.all`
 * @param isOurs tells whether an extension id belongs to us
 * `id` is the value VS Code stores in `workbench.colorTheme`.
 */
async function listThemes(extensions, isOurs) {
  const found = [];
  for (const ext of extensions) {
    const contributes = ext.packageJSON.contributes || {};
    for (const theme of Array.isArray(contributes.themes) ? contributes.themes : []) {
      if (!theme || typeof theme.path !== "string") continue;
      const label = typeof theme.label === "string" && !theme.label.startsWith("%") ? theme.label : "";
      const id = theme.id || label;
      if (!id) continue;
      const dark = DARK_TYPES.includes(theme.uiTheme);
      found.push({
        id,
        label: label || id,
        dark,
        ours: isOurs(ext.id.toLowerCase()),
        file: path.join(ext.extensionPath, theme.path),
      });
    }
  }
  const themes = await Promise.all(
    found.map(async ({ file, ...theme }) => ({ ...theme, ...(await readThemeColors(file, theme.dark)) }))
  );
  // Ours keep the order of the manifest, which puts light and dark partners side by side
  return [
    ...themes.filter((t) => t.ours),
    ...themes.filter((t) => !t.ours).sort((a, b) => a.label.localeCompare(b.label)),
  ];
}

module.exports = { listThemes, readThemeColors };
