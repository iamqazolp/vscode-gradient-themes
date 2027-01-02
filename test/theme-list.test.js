"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { listThemes } = require("../lib/theme-list");

const ROOT = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

test("every built-in theme is listed under the name VS Code stores, with its own colors", async () => {
  const ext = { id: "iamqazolp.vscode-gradient-themes", extensionPath: ROOT, packageJSON: manifest };
  const themes = await listThemes([ext], () => true);
  assert.deepEqual(themes.map((t) => t.id), manifest.contributes.themes.map((t) => t.label));
  manifest.contributes.themes.forEach((entry, i) => {
    const { colors } = JSON.parse(fs.readFileSync(path.join(ROOT, entry.path), "utf8"));
    assert.equal(themes[i].bg, colors["editor.background"].toUpperCase(), entry.label);
    assert.equal(themes[i].fg, colors["editor.foreground"].toUpperCase(), entry.label);
    assert.equal(themes[i].accents.length, 4, entry.label);
  });
});

test("other extensions' themes: ids, comments, includes and missing files", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gradient-themes-"));
  fs.writeFileSync(
    path.join(dir, "base.json"),
    `{ "colors": { "editor.background": "#111111", "editor.foreground": "#eeeeee", },
       "tokenColors": [{ "settings": { "foreground": "#ff0000" } }] }`
  );
  fs.writeFileSync(
    path.join(dir, "child.json"),
    `{ // comment\n "include": "./base.json", "colors": { "editor.background": "#222222" } }`
  );
  const ext = {
    id: "someone.theme",
    extensionPath: dir,
    packageJSON: {
      contributes: {
        themes: [
          { label: "Missing", uiTheme: "vs", path: "./gone.json" },
          { id: "Child", label: "A Child", uiTheme: "vs-dark", path: "./child.json" },
        ],
      },
    },
  };
  const themes = await listThemes([{ id: "x.y", extensionPath: dir, packageJSON: {} }, ext], () => false);
  assert.deepEqual(themes, [
    { id: "Child", label: "A Child", dark: true, ours: false, bg: "#222222", fg: "#EEEEEE", accents: ["#FF0000"] },
    { id: "Missing", label: "Missing", dark: false, ours: false, bg: "#FFFFFF", fg: "#333333", accents: [] },
  ]);
});
