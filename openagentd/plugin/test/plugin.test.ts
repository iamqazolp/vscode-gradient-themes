import { describe, expect, it, mock } from "bun:test";
import { mkdtempSync, readFileSync, existsSync, rmSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const tmpDataDir = mkdtempSync(join(tmpdir(), "oa-gradient-themes-test-"));
const emitted: Array<{ panel: string; event: string; payload: unknown }> = [];
const statuses: Record<string, unknown> = {};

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
    setStatus: (id: string, opts: unknown) => {
      statuses[id] = opts;
    },
  },
}));

const { CURATED_PALETTES, parseFourHexStops, rgbToHex, generateProceduralPalette } = await import(
  "../dev.openagentd/palettes.ts"
);
const { BUILTIN_THEMES, PUBLIC_OPENAGENTD_TOKENS, buildAllShippedThemeFiles } = await import(
  "../dev.openagentd/themes.ts"
);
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
  it("ships all 30 curated palettes, 12 built-in themes + native, and 35 native theme JSON files", () => {
    expect(CURATED_PALETTES.length).toBe(30);
    expect(BUILTIN_THEMES.length).toBe(13); // native + 12 built-in
    const lightCount = BUILTIN_THEMES.filter((t) => t.appearance === "light").length;
    const darkCount = BUILTIN_THEMES.filter((t) => t.appearance === "dark").length;
    expect(lightCount).toBe(6);
    expect(darkCount).toBe(6);
    expect(BUILTIN_THEMES[0].id).toBe("native");
    expect(buildAllShippedThemeFiles().length).toBe(35);
  });

  it("matches plugin.json manifest declarations for engines, themes, keybindings, commands, panels, and statusItems", () => {
    const root = resolve(import.meta.dir, "..");
    const manifest = JSON.parse(readFileSync(join(root, "plugin.json"), "utf8"));
    expect(manifest.name).toBe("gradient-themes");
    const oa = manifest.extensions["dev.openagentd"];
    expect(oa.api).toBe(2);
    expect(oa.engines).toEqual({ openagentd: ">=4.1.0" });
    expect(oa.permissions).toEqual({});

    const contributes = oa.contributes;
    const exportedCmds = Object.keys(plugin.commands ?? {});
    for (const cmd of contributes.commands) {
      expect(exportedCmds).toContain(cmd.run);
    }

    const panelIds = new Set(contributes.panels.map((p: any) => p.id));
    for (const panel of contributes.panels) {
      expect(existsSync(join(root, "dev.openagentd", panel.entry))).toBe(true);
    }
    expect(existsSync(join(root, "dev.openagentd", contributes.settings.entry))).toBe(true);

    const cmdIds = new Set(contributes.commands.map((c: any) => c.id));
    for (const item of contributes.statusItems) {
      if (item.command) expect(cmdIds.has(item.command)).toBe(true);
      if (item.panel) expect(panelIds.has(item.panel)).toBe(true);
    }

    // Validate native 4.1.0 keybindings
    expect(contributes.keybindings.length).toBe(10);
    const seenKbCmds = new Set<string>();
    for (const kb of contributes.keybindings) {
      expect(cmdIds.has(kb.command)).toBe(true);
      expect(seenKbCmds.has(kb.command)).toBe(false);
      seenKbCmds.add(kb.command);
      expect(kb.key.startsWith("Mod+")).toBe(true);
    }

    // Validate all 35 native 4.1.0 theme JSON files strictly against the 42 public tokens
    expect(contributes.themes.length).toBe(35);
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

      for (const polarity of ["light", "dark"] as const) {
        const tokens = parsed[polarity];
        expect(Object.keys(tokens).length).toBe(PUBLIC_OPENAGENTD_TOKENS.size);
        for (const [key, val] of Object.entries(tokens)) {
          expect(PUBLIC_OPENAGENTD_TOKENS.has(key)).toBe(true);
          expect(typeof val).toBe("string");
          expect(COLOR_RE.test(val as string)).toBe(true);
        }
      }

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
    }
  });

  it("uses only official OpenAgentd APIs (no ui.setTheme references)", () => {
    const pluginSrc = readFileSync(resolve(import.meta.dir, "../dev.openagentd/plugin.ts"), "utf8");
    expect(pluginSrc).not.toContain("setTheme");
  });

  it("initializes status chips and state persistence on load", () => {
    expect(statuses.roll).toBeTruthy();
    expect(statuses.breathe).toBeTruthy();
    expect(statuses.studio).toBeTruthy();
    expect(existsSync(join(tmpDataDir, "state.json"))).toBe(true);
  });

  it("supports setting palettes by name or 4 hexes, rolling, undo, and corner rotation", async () => {
    const snap1 = JSON.parse(
      (await toolByName("set_palette").run({ name: "Sakura" }, dummyCtx)) as string
    );
    expect(snap1.state.paletteName).toBe("Sakura");
    expect(snap1.state.overlayEnabled).toBe(true);
    expect(snap1.shippedThemeCount).toBe(35);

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
    expect(intense.state.intensity).toBe(3.0);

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
    expect((statuses.breathe as any).tone).toBe("ok");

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

  it("supports custom palettes, favorites, hide/restore, OpenAgentd 4.1+ theme JSON export, CSS export, and commands", async () => {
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
    plugin.commands!.rollPalette(cmdCtx);
    plugin.commands!.toggleBreathe(cmdCtx);
    plugin.commands!.toggleSeamless(cmdCtx);
    plugin.commands!.toggleSyntax(cmdCtx);
    plugin.commands!.rotateCorners(cmdCtx);
    plugin.commands!.toggleOverlay(cmdCtx);
    plugin.commands!.intensityUp(cmdCtx);
    plugin.commands!.intensityDown(cmdCtx);
    plugin.commands!.rollTheme(cmdCtx);
    plugin.commands!.resetClassic(cmdCtx);
    expect(openedPanels).toEqual(["studio"]);
    expect(emitted.length).toBeGreaterThan(0);

    expect(parseFourHexStops("#EA4335 #FBBC04 #34A853 #4285F4")?.length).toBe(4);
    expect(generateProceduralPalette().stops.length).toBe(4);

    await plugin.dispose?.();
  });
});
