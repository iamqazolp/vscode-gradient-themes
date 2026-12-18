import { describe, expect, it, mock } from "bun:test";
import { mkdtempSync, readFileSync, existsSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const tmpDataDir = mkdtempSync(join(tmpdir(), "oa-gradient-themes-test-"));
const emitted: Array<{ panel: string; event: string; payload: unknown }> = [];

mock.module("openagentd", () => ({
  defineTool: (t: unknown) => t,
  bundle: {
    name: "gradient-themes",
    root: resolve(import.meta.dir, ".."),
    dataDir: tmpDataDir,
  },
  fs: {
    readText: (p: string) => (existsSync(p) ? readFileSync(p, "utf8") : null),
    writeText: (p: string, text: string) => writeFileSync(p, text, "utf8"),
    exists: (p: string) => existsSync(p),
    remove: (p: string) => {
      if (!existsSync(p)) return false;
      rmSync(p);
      return true;
    },
    mkdir: (p: string) => mkdirSync(p, { recursive: true }),
  },
  log: { debug() {}, info() {}, warn() {}, error() {} },
  ui: {
    emit: (panel: string, event: string, payload: unknown) => {
      emitted.push({ panel, event, payload });
    },
    setStatus: () => {},
  },
}));

const { CURATED_PALETTES, parseFourHexStops, rgbToHex, generateProceduralPalette } = await import(
  "../dev.openagentd/palettes.ts"
);
const {
  BUILTIN_THEMES,
  PUBLIC_OPENAGENTD_TOKENS,
  buildAllShippedThemeFiles,
  compositeWashOverBg,
  contrastRatio,
} = await import("../dev.openagentd/themes.ts");
const { default: plugin, COMPONENT_DEFS } = await import("../dev.openagentd/plugin.ts");

function toolByName(name: string) {
  const found = (plugin.tools ?? []).find((t: any) => t.name === name);
  if (!found) throw new Error(`Missing tool ${name}`);
  return found;
}

const dummyCtx: any = {
  sessionId: "test-session",
  agentName: "test",
  workspace: null,
  callId: "call-1",
  files: {},
  signal: { aborted: false, reason: null, addEventListener() {}, removeEventListener() {}, throwIfAborted() {} },
};

const COLOR_RE = /^(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\))$/;

describe("gradient-themes OpenAgentd 4.1+ plugin", () => {
  it("ships 31 curated palettes (including Pure Gray), 12 built-in themes + native, and 36 native theme JSON files", () => {
    expect(CURATED_PALETTES.length).toBe(31);
    expect(CURATED_PALETTES.some((p) => p.name === "Pure Gray" && p.category === "pure")).toBe(true);
    expect(BUILTIN_THEMES.length).toBe(13); // native + 12 built-in
    const lightCount = BUILTIN_THEMES.filter((t) => t.appearance === "light").length;
    const darkCount = BUILTIN_THEMES.filter((t) => t.appearance === "dark").length;
    expect(lightCount).toBe(6);
    expect(darkCount).toBe(6);
    expect(BUILTIN_THEMES[0].id).toBe("native");
    expect(buildAllShippedThemeFiles().length).toBe(36);
  });

  it("matches plugin.json manifest declarations and passes WCAG AA >=4.5:1 contrast across all 72 variants", () => {
    const root = resolve(import.meta.dir, "..");
    const manifest = JSON.parse(readFileSync(join(root, "plugin.json"), "utf8"));
    expect(manifest.name).toBe("gradient-themes");
    const oa = manifest.extensions["dev.openagentd"];
    expect(oa.api).toBe(2);
    expect(oa.engines).toEqual({ openagentd: ">=4.1.0" });
    expect(oa.permissions).toEqual({});

    const contributes = oa.contributes;
    // Only Studio-opening command & shortcut (no dead global shortcuts or status chips)
    expect(contributes.statusItems).toBeUndefined();
    expect(contributes.commands).toHaveLength(1);
    expect(contributes.commands[0].id).toBe("open-studio");
    expect(contributes.keybindings).toEqual([
      { command: "open-studio", key: "Mod+Alt+Shift+P" },
    ]);

    const exportedCmds = Object.keys(plugin.commands ?? {});
    expect(exportedCmds).toEqual(["openStudio"]);
    for (const cmd of contributes.commands) {
      expect(exportedCmds).toContain(cmd.run);
    }

    for (const panel of contributes.panels) {
      expect(existsSync(join(root, "dev.openagentd", panel.entry))).toBe(true);
    }
    expect(existsSync(join(root, "dev.openagentd", contributes.settings.entry))).toBe(true);

    // Validate all 36 native 4.1.0 theme JSON files (72 light/dark variants)
    expect(contributes.themes.length).toBe(36);
    expect(contributes.themes.some((t: any) => t.id === "pure-gray")).toBe(true);
    const seenThemeIds = new Set<string>();
    for (const entry of contributes.themes) {
      expect(seenThemeIds.has(entry.id)).toBe(false);
      seenThemeIds.add(entry.id);
      const filePath = join(root, "dev.openagentd", entry.path);
      expect(existsSync(filePath)).toBe(true);
      const parsed = JSON.parse(readFileSync(filePath, "utf8"));
      expect(parsed.schema_version).toBe(1);
      expect(typeof parsed.name).toBe("string");
      expect(parsed.name.length).toBeGreaterThan(0);
      expect(parsed.name.length).toBeLessThanOrEqual(60);

      const wash = parsed.effects?.wash;
      expect(wash).toBeTruthy();
      expect(Array.isArray(wash.stops)).toBe(true);
      expect(wash.stops.length).toBe(4);
      for (const rgb of wash.stops) {
        expect(rgb.length).toBe(3);
        for (const ch of rgb) {
          expect(ch).toBeGreaterThanOrEqual(0);
          expect(ch).toBeLessThanOrEqual(255);
        }
      }
      expect(wash.strength).toBeGreaterThanOrEqual(0.05);
      expect(wash.strength).toBeLessThanOrEqual(1.0);

      for (const polarity of ["light", "dark"] as const) {
        const tokens = parsed[polarity] as Record<string, string>;
        expect(Object.keys(tokens).length).toBe(PUBLIC_OPENAGENTD_TOKENS.size);
        for (const [key, val] of Object.entries(tokens)) {
          expect(PUBLIC_OPENAGENTD_TOKENS.has(key)).toBe(true);
          expect(typeof val).toBe("string");
          expect(COLOR_RE.test(val)).toBe(true);
        }

        // Strict WCAG AA contrast checks both raw and under every composited wash stop
        const bgPage = tokens["--bg-page"];
        const washBgs = wash.stops.map((stop: [number, number, number]) =>
          compositeWashOverBg(bgPage, stop, wash.strength)
        );
        const surfaces = [bgPage, tokens["--bg-card"], tokens["--bg-sidebar"], ...washBgs];

        for (const bg of surfaces) {
          expect(contrastRatio(tokens["--color-text"], bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(tokens["--color-text-2"], bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(tokens["--color-text-muted"], bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(tokens["--color-text-subtle"], bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(tokens["--color-accent"], bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrastRatio(tokens["--color-error"], bg)).toBeGreaterThanOrEqual(4.5);
        }
        expect(contrastRatio(tokens["--color-text-on-accent"], tokens["--color-accent"])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens["--color-text-on-selected"], tokens["--color-fill-selected"])).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tokens["--color-text-on-highlight"], tokens["--color-fill-highlight"])).toBeGreaterThanOrEqual(4.5);

        for (const syn of [
          "--color-syn-comment",
          "--color-syn-keyword",
          "--color-syn-function",
          "--color-syn-string",
          "--color-syn-number",
          "--color-syn-type",
          "--color-syn-operator",
        ]) {
          expect(contrastRatio(tokens[syn], bgPage)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it("uses only official OpenAgentd APIs (no ui.setTheme or ui.setStatus calls)", () => {
    const pluginSrc = readFileSync(resolve(import.meta.dir, "../dev.openagentd/plugin.ts"), "utf8");
    expect(pluginSrc).not.toContain("setTheme");
    expect(pluginSrc).not.toContain("setStatus");
  });

  it("initializes state persistence on load", () => {
    expect(existsSync(join(tmpDataDir, "state.json"))).toBe(true);
  });

  it("supports setting palettes (including Pure Gray), rolling, undo, and corner rotation", async () => {
    const gray = JSON.parse(
      (await toolByName("set_palette").run({ name: "Pure Gray" }, dummyCtx)) as string
    );
    expect(gray.state.paletteName).toBe("Pure Gray");
    expect(gray.shippedThemeCount).toBe(36);

    const snap1 = JSON.parse(
      (await toolByName("set_palette").run({ name: "Sakura" }, dummyCtx)) as string
    );
    expect(snap1.state.paletteName).toBe("Sakura");
    expect(snap1.state.overlayEnabled).toBe(true);

    const beforeStops = snap1.state.stops;
    const rotated = JSON.parse((await toolByName("rotate_corners").run({}, dummyCtx)) as string);
    expect(rotated.state.stops[0]).toEqual(beforeStops[1]);
    expect(rotated.state.stops[3]).toEqual(beforeStops[0]);

    const undone = JSON.parse((await toolByName("undo_palette").run({}, dummyCtx)) as string);
    expect(undone.state.stops).toEqual(beforeStops);

    const hexApplied = JSON.parse(
      (await toolByName("set_palette").run(
        { name: "Neon Test", colors: "#112233 #445566 #778899 #AABBCC" },
        dummyCtx
      )) as string
    );
    expect(hexApplied.state.paletteName).toBe("Neon Test");
    expect(hexApplied.state.stops.map(rgbToHex)).toEqual([
      "#112233",
      "#445566",
      "#778899",
      "#AABBCC",
    ]);

    const rolled = JSON.parse(
      (await toolByName("roll_palette").run({ mode: "procedural" }, dummyCtx)) as string
    );
    expect(rolled.state.paletteName).toMatch(/^Gradient #\d+°$/);
  });

  it("supports all 12 built-in themes, intensity clamping, overlay toggle, breathe modes, and layout", async () => {
    const t = JSON.parse(
      (await toolByName("set_theme").run({ theme: "glacier-dark" }, dummyCtx)) as string
    );
    expect(t.state.themeId).toBe("glacier-dark");
    expect(t.activeTheme.appearance).toBe("dark");
    expect(t.activeTheme.tokens["--bg-page"]).toBeTruthy();

    const intense = JSON.parse(
      (await toolByName("set_intensity").run({ intensity: 9.5 }, dummyCtx)) as string
    );
    expect(intense.state.intensity).toBe(1.0);
    const maxExported = JSON.parse(
      (await toolByName("export_theme_json").run({ name: "Full Wash" }, dummyCtx)) as string
    );
    expect(maxExported.effects.wash.strength).toBe(1.0);

    const half = JSON.parse(
      (await toolByName("set_intensity").run({ intensity: 0.5 }, dummyCtx)) as string
    );
    expect(half.state.intensity).toBe(0.5);
    const halfExported = JSON.parse(
      (await toolByName("export_theme_json").run({ name: "Half Wash" }, dummyCtx)) as string
    );
    expect(halfExported.effects.wash.strength).toBe(0.5);

    const floor = JSON.parse(
      (await toolByName("set_intensity").run({ intensity: 0.01 }, dummyCtx)) as string
    );
    expect(floor.state.intensity).toBe(0.05);

    const breathe = JSON.parse(
      (await toolByName("set_breathe").run(
        { enabled: true, wave: true, pulse: false, shimmer: true, morph: true, speedPct: 160 },
        dummyCtx
      )) as string
    );
    expect(breathe.state.breathe).toEqual({
      enabled: true,
      wave: true,
      pulse: false,
      shimmer: true,
      morph: true,
      speedPct: 160,
    });

    const layout = JSON.parse(
      (await toolByName("set_layout").run(
        { seamless: false, syntaxMode: "palette", component: "terminal", componentEnabled: false },
        dummyCtx
      )) as string
    );
    expect(layout.state.seamless).toBe(false);
    expect(layout.state.syntaxMode).toBe("palette");
    expect(layout.state.components.terminal.enabled).toBe(false);
    expect(COMPONENT_DEFS.length).toBe(7);

    const compPal = JSON.parse(
      (await toolByName("set_palette").run({ name: "Borealis", component: "sidebar" }, dummyCtx)) as string
    );
    expect(compPal.state.components.sidebar.customPalette.name).toBe("Borealis");

    const resetComps = JSON.parse(
      (await toolByName("set_layout").run({ resetAllComponents: true }, dummyCtx)) as string
    );
    expect(resetComps.state.components.terminal.enabled).toBe(true);
    expect(resetComps.state.components.sidebar.customPalette).toBeNull();
  });

  it("supports custom palettes, favorites, hide/restore, OpenAgentd 4.1+ theme JSON export, CSS export, and openStudio command", async () => {
    const saved = JSON.parse(
      (await toolByName("manage_palettes").run(
        { action: "save_custom", name: "Aurora Test", colors: "#FF0055 #FFAA00 #00CC88 #0088FF" },
        dummyCtx
      )) as string
    );
    expect(saved.state.customPalettes.some((p: any) => p.name === "Aurora Test")).toBe(true);

    const fav = JSON.parse(
      (await toolByName("manage_palettes").run(
        { action: "toggle_favorite", name: "Sakura" },
        dummyCtx
      )) as string
    );
    expect(fav.state.favorites).toContain("Sakura");

    const removed = JSON.parse(
      (await toolByName("manage_palettes").run({ action: "remove", name: "Fjord" }, dummyCtx)) as string
    );
    expect(removed.state.removedPalettes).toContain("Fjord");

    const restored = JSON.parse(
      (await toolByName("manage_palettes").run({ action: "restore_all" }, dummyCtx)) as string
    );
    expect(restored.state.removedPalettes).toEqual([]);

    const exportedTheme = JSON.parse(
      (await toolByName("export_theme_json").run({ name: "My Custom Aurora" }, dummyCtx)) as string
    );
    expect(exportedTheme.schema_version).toBe(1);
    expect(exportedTheme.name).toBe("My Custom Aurora");
    expect(Object.keys(exportedTheme.light).every((k) => PUBLIC_OPENAGENTD_TOKENS.has(k))).toBe(true);
    expect(Object.keys(exportedTheme.dark).every((k) => PUBLIC_OPENAGENTD_TOKENS.has(k))).toBe(true);
    expect(exportedTheme.effects.wash.stops.length).toBe(4);
    expect(exportedTheme.effects.wash.strength).toBeGreaterThanOrEqual(0.05);
    expect(exportedTheme.effects.wash.strength).toBeLessThanOrEqual(1.0);
    // Exported custom theme JSON also meets WCAG AA contrast
    expect(contrastRatio(exportedTheme.light["--color-text-subtle"], exportedTheme.light["--bg-page"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(exportedTheme.light["--color-accent"], exportedTheme.light["--bg-page"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(exportedTheme.dark["--color-text-subtle"], exportedTheme.dark["--bg-page"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(exportedTheme.dark["--color-accent"], exportedTheme.dark["--bg-page"])).toBeGreaterThanOrEqual(4.5);

    const css = (await toolByName("export_css").run({}, dummyCtx)) as string;
    expect(css).toContain(":root {");
    expect(css).toContain("--g-workbench-mesh:");

    const openedPanels: string[] = [];
    const cmdCtx: any = {
      settings: {},
      workspace: null,
      sessionId: null,
      toast() {},
      openPanel: (id: string) => openedPanels.push(id),
      composeMessage() {},
    };
    plugin.commands!.openStudio(cmdCtx);
    expect(openedPanels).toEqual(["studio"]);
    expect(emitted.length).toBeGreaterThan(0);

    expect(parseFourHexStops("#EA4335 #FBBC04 #34A853 #4285F4")?.length).toBe(4);
    expect(generateProceduralPalette().stops.length).toBe(4);

    await plugin.dispose?.();
  });
});
