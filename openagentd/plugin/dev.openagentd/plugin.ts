/**
 * OpenAgentd Marketplace Plugin — Gradient Themes
 *
 * Brings the complete VSCode Gradient Themes experience to OpenAgentd:
 *  - 12 built-in Gradient themes + Native OpenAgentd Paper blend mode
 *  - 30 curated 4-color palettes + custom palette builder + procedural generator
 *  - Live Gradient Studio dock/page panel & custom Settings page
 *  - Breathing Aurora (Full Wave, Pulse, Shimmer, Auto-Morph, Speed)
 *  - Seamless unified wash & Per-Panel split controls (7 components)
 *  - Gradient Code Syntax Highlighting (Semantic / Palette)
 *  - Favorites, Roll History (Undo), Swap Corners, Intensity (20%–300%)
 *  - Status bar chips, Command Palette actions, Keyboard Shortcuts & Agent Tools
 */

import { bundle, defineTool, fs, log, ui, type CommandContext, type Json, type Plugin } from "openagentd";
import {
  CURATED_PALETTES,
  DEFAULT_ANGLES,
  DEFAULT_PALETTE_NAME,
  generateProceduralPalette,
  normalizePaletteName,
  normalizeStops,
  parseFourHexStops,
  randInt,
  rgbToHex,
  type GradientAngles,
  type PaletteDef,
  type RgbTuple,
} from "./palettes.ts";
import { BUILTIN_THEMES, findThemeByIdOrLabel } from "./themes.ts";
import { exportOpenAgentdCss } from "./css-export.ts";

export type ComponentKey =
  | "chat"
  | "sidebar"
  | "review"
  | "terminal"
  | "bars"
  | "selection"
  | "syntax";

export const COMPONENT_DEFS: ReadonlyArray<{ key: ComponentKey; label: string; tip: string }> = [
  { key: "chat", label: "Chat", tip: "Main chat conversation & workspace canvas" },
  { key: "sidebar", label: "Sidebar", tip: "Left sessions & workspace explorer rail" },
  { key: "review", label: "Review", tip: "Right review dock, file viewer & diffs" },
  { key: "terminal", label: "Terminal", tip: "Integrated terminal panel" },
  { key: "bars", label: "Bars", tip: "Title bar, tab strip, composer & status chips" },
  { key: "selection", label: "Select", tip: "Text selection & match highlights" },
  { key: "syntax", label: "Syntax", tip: "Code fence & file viewer syntax colors" },
];

export interface ComponentConfig {
  enabled: boolean;
  customPalette: { name: string; stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple] } | null;
}

export interface BreatheConfig {
  enabled: boolean;
  wave: boolean;
  pulse: boolean;
  shimmer: boolean;
  morph: boolean;
  speedPct: number;
}

export interface HistoryEntry {
  name: string;
  stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
  angles: GradientAngles;
  overlayEnabled: boolean;
}

export interface GradientState {
  themeId: string;
  overlayEnabled: boolean;
  paletteName: string;
  stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
  angles: GradientAngles;
  intensity: number;
  seamless: boolean;
  syntaxMode: "semantic" | "palette";
  autoOnStartup: boolean;
  favOnly: boolean;
  favorites: string[];
  removedPalettes: string[];
  customPalettes: Array<{ name: string; stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple] }>;
  breathe: BreatheConfig;
  components: Record<ComponentKey, ComponentConfig>;
  history: HistoryEntry[];
}

const DEFAULT_SHORTCUTS: Record<string, string> = {
  "Alt+Shift+P": "open-studio",
  "Alt+Shift+G": "roll-palette",
  "Alt+Shift+Z": "undo-palette",
  "Alt+Shift+R": "rotate-corners",
  "Alt+Shift+0": "toggle-overlay",
  "Alt+Shift+B": "toggle-breathe",
  "Alt+Shift+S": "toggle-seamless",
  "Alt+Shift+C": "toggle-syntax",
  "Alt+Shift+ArrowUp": "intensity-up",
  "Alt+Shift+ArrowDown": "intensity-down",
};

function defaultComponents(): Record<ComponentKey, ComponentConfig> {
  return {
    chat: { enabled: true, customPalette: null },
    sidebar: { enabled: true, customPalette: null },
    review: { enabled: true, customPalette: null },
    terminal: { enabled: true, customPalette: null },
    bars: { enabled: true, customPalette: null },
    selection: { enabled: true, customPalette: null },
    syntax: { enabled: true, customPalette: null },
  };
}

export function createDefaultState(): GradientState {
  const classic = CURATED_PALETTES[0];
  return {
    themeId: "native",
    overlayEnabled: true,
    paletteName: classic.name,
    stops: classic.stops.map((s) => [...s] as RgbTuple) as [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
    angles: { ...DEFAULT_ANGLES },
    intensity: 1.0,
    seamless: true,
    syntaxMode: "semantic",
    autoOnStartup: false,
    favOnly: false,
    favorites: [],
    removedPalettes: [],
    customPalettes: [],
    breathe: {
      enabled: false,
      wave: true,
      pulse: true,
      shimmer: true,
      morph: false,
      speedPct: 100,
    },
    components: defaultComponents(),
    history: [],
  };
}

function clampIntensity(val: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 1.0;
  return Math.max(0.2, Math.min(3.0, Math.round(n * 20) / 20));
}

function clampSpeed(val: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 100;
  return Math.max(20, Math.min(300, Math.round(n)));
}

function stateFilePath(): string | null {
  if (!bundle?.dataDir) return null;
  return `${bundle.dataDir}/state.json`;
}

function mergeLoadedState(raw: unknown): GradientState {
  const base = createDefaultState();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const r = raw as Record<string, unknown>;

  if (typeof r.themeId === "string" && BUILTIN_THEMES.some((t) => t.id === r.themeId)) {
    base.themeId = r.themeId;
  }
  if (typeof r.overlayEnabled === "boolean") base.overlayEnabled = r.overlayEnabled;
  if (typeof r.paletteName === "string" && r.paletteName.trim()) {
    base.paletteName = normalizePaletteName(r.paletteName.trim());
  }
  const stops = normalizeStops(r.stops);
  if (stops) base.stops = stops;

  if (r.angles && typeof r.angles === "object" && !Array.isArray(r.angles)) {
    const a = r.angles as Record<string, unknown>;
    base.angles = {
      base: Number.isFinite(Number(a.base)) ? Number(a.base) : DEFAULT_ANGLES.base,
      bar: Number.isFinite(Number(a.bar)) ? Number(a.bar) : DEFAULT_ANGLES.bar,
      side: Number.isFinite(Number(a.side)) ? Number(a.side) : DEFAULT_ANGLES.side,
      panel: Number.isFinite(Number(a.panel)) ? Number(a.panel) : DEFAULT_ANGLES.panel,
    };
  }
  if (r.intensity !== undefined) base.intensity = clampIntensity(Number(r.intensity));
  if (typeof r.seamless === "boolean") base.seamless = r.seamless;
  if (r.syntaxMode === "semantic" || r.syntaxMode === "palette") base.syntaxMode = r.syntaxMode;
  if (typeof r.autoOnStartup === "boolean") base.autoOnStartup = r.autoOnStartup;
  if (typeof r.favOnly === "boolean") base.favOnly = r.favOnly;

  if (Array.isArray(r.favorites)) {
    base.favorites = Array.from(
      new Set(r.favorites.filter((x): x is string => typeof x === "string" && x.trim() !== "").map(normalizePaletteName))
    );
  }
  if (Array.isArray(r.removedPalettes)) {
    base.removedPalettes = Array.from(
      new Set(r.removedPalettes.filter((x): x is string => typeof x === "string" && x.trim() !== "").map(normalizePaletteName))
    );
  }
  if (Array.isArray(r.customPalettes)) {
    const customs: GradientState["customPalettes"] = [];
    for (const item of r.customPalettes) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const s = normalizeStops(obj.stops);
      if (typeof obj.name === "string" && obj.name.trim() && s) {
        customs.push({ name: obj.name.trim(), stops: s });
      }
    }
    base.customPalettes = customs;
  }

  if (r.breathe && typeof r.breathe === "object" && !Array.isArray(r.breathe)) {
    const b = r.breathe as Record<string, unknown>;
    base.breathe = {
      enabled: Boolean(b.enabled),
      wave: b.wave !== false,
      pulse: b.pulse !== false,
      shimmer: b.shimmer !== false,
      morph: Boolean(b.morph),
      speedPct: clampSpeed(Number(b.speedPct ?? 100)),
    };
  }

  if (r.components && typeof r.components === "object" && !Array.isArray(r.components)) {
    const comps = r.components as Record<string, unknown>;
    for (const def of COMPONENT_DEFS) {
      const entry = comps[def.key];
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const enabled = obj.enabled !== false;
      let customPalette: ComponentConfig["customPalette"] = null;
      if (obj.customPalette && typeof obj.customPalette === "object") {
        const cp = obj.customPalette as Record<string, unknown>;
        const s = normalizeStops(cp.stops);
        if (s) {
          customPalette = {
            name: typeof cp.name === "string" && cp.name.trim() ? cp.name.trim() : "Custom",
            stops: s,
          };
        }
      }
      base.components[def.key] = { enabled, customPalette };
    }
  }

  if (Array.isArray(r.history)) {
    const hist: HistoryEntry[] = [];
    for (const item of r.history.slice(-30)) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const s = normalizeStops(obj.stops);
      if (typeof obj.name === "string" && s) {
        const a = (obj.angles && typeof obj.angles === "object" ? obj.angles : DEFAULT_ANGLES) as Record<string, unknown>;
        hist.push({
          name: obj.name,
          stops: s,
          angles: {
            base: Number(a.base) || DEFAULT_ANGLES.base,
            bar: Number(a.bar) || DEFAULT_ANGLES.bar,
            side: Number(a.side) || DEFAULT_ANGLES.side,
            panel: Number(a.panel) || DEFAULT_ANGLES.panel,
          },
          overlayEnabled: obj.overlayEnabled !== false,
        });
      }
    }
    base.history = hist;
  }

  return base;
}

function loadState(): GradientState {
  const file = stateFilePath();
  if (!file) return createDefaultState();
  try {
    const text = fs.readText(file);
    if (!text) return createDefaultState();
    return mergeLoadedState(JSON.parse(text));
  } catch (err) {
    log.warn("gradient-themes: failed to read state.json, using defaults", String(err));
    return createDefaultState();
  }
}

function saveState(state: GradientState): void {
  const file = stateFilePath();
  if (!file) return;
  try {
    if (bundle?.dataDir) fs.mkdir(bundle.dataDir);
    fs.writeText(file, JSON.stringify(state, null, 2));
  } catch (err) {
    log.warn("gradient-themes: failed to persist state.json", String(err));
  }
}

export function getAllAvailablePalettes(state: GradientState): PaletteDef[] {
  const removed = new Set(state.removedPalettes);
  const curated = CURATED_PALETTES.filter((p) => !removed.has(p.name)).map((p) => ({
    ...p,
    stops: p.stops.map((s) => [...s] as RgbTuple) as [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
  }));
  const customs: PaletteDef[] = state.customPalettes
    .filter((p) => !removed.has(p.name))
    .map((p) => ({
      name: p.name,
      stops: p.stops.map((s) => [...s] as RgbTuple) as [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
      isCustom: true,
      category: "custom" as const,
    }));
  return [...curated, ...customs];
}

function pushHistory(state: GradientState): void {
  const entry: HistoryEntry = {
    name: state.paletteName,
    stops: state.stops.map((s) => [...s] as RgbTuple) as [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
    angles: { ...state.angles },
    overlayEnabled: state.overlayEnabled,
  };
  const prev = state.history[state.history.length - 1];
  if (
    prev &&
    prev.name === entry.name &&
    prev.overlayEnabled === entry.overlayEnabled &&
    JSON.stringify(prev.stops) === JSON.stringify(entry.stops)
  ) {
    return;
  }
  state.history.push(entry);
  if (state.history.length > 30) state.history.shift();
}

export function buildHostThemePayload(state: GradientState): Json {
  const theme = BUILTIN_THEMES.find((t) => t.id === state.themeId) ?? BUILTIN_THEMES[0];
  const pool = getAllAvailablePalettes(state);
  const favSet = new Set(state.favorites);
  const morphSource = state.favOnly && favSet.size > 0
    ? pool.filter((p) => favSet.has(p.name))
    : pool;

  const componentsPayload: Record<string, Json> = {};
  for (const def of COMPONENT_DEFS) {
    const c = state.components[def.key];
    componentsPayload[def.key] = {
      enabled: c.enabled,
      customStops: c.customPalette ? (c.customPalette.stops as unknown as Json) : null,
      customName: c.customPalette ? c.customPalette.name : null,
    };
  }

  return {
    appearance: theme.appearance,
    themeId: theme.id,
    themeLabel: theme.label,
    tokens: theme.tokens as unknown as Json,
    gradient: {
      enabled: state.overlayEnabled,
      paletteName: state.paletteName,
      stops: state.stops as unknown as Json,
      angles: state.angles as unknown as Json,
      intensity: state.intensity,
      seamless: state.seamless,
      syntaxMode: state.syntaxMode,
      breathe: {
        enabled: state.breathe.enabled,
        wave: state.breathe.wave,
        pulse: state.breathe.pulse,
        shimmer: state.breathe.shimmer,
        morph: state.breathe.morph,
        speedPct: state.breathe.speedPct,
        morphPool: morphSource.map((p) => ({
          name: p.name,
          stops: p.stops as unknown as Json,
        })),
      },
      components: componentsPayload,
    },
    shortcuts: DEFAULT_SHORTCUTS,
  };
}

export function buildSnapshot(state: GradientState): Json {
  const hostThemeSupported = typeof (ui as Record<string, unknown>)?.setTheme === "function";
  const allPalettes = getAllAvailablePalettes(state);
  const activeTheme = BUILTIN_THEMES.find((t) => t.id === state.themeId) ?? BUILTIN_THEMES[0];
  return {
    hostThemeSupported,
    state: state as unknown as Json,
    activeTheme: {
      id: activeTheme.id,
      label: activeTheme.label,
      appearance: activeTheme.appearance,
      description: activeTheme.description,
      preview: activeTheme.preview,
      tokens: activeTheme.tokens,
    },
    themes: BUILTIN_THEMES.map((t) => ({
      id: t.id,
      label: t.label,
      appearance: t.appearance,
      description: t.description,
      preview: t.preview,
    })),
    palettes: allPalettes.map((p) => ({
      name: p.name,
      stops: p.stops,
      hexes: p.stops.map(rgbToHex),
      category: p.category ?? (p.isCustom ? "custom" : "curated"),
      isDefault: Boolean(p.isDefault),
      isCustom: Boolean(p.isCustom),
      isFavorite: state.favorites.includes(p.name),
    })),
    components: COMPONENT_DEFS as unknown as Json,
    shortcuts: [
      { keys: "Alt+Shift+P", label: "Open Gradient Studio" },
      { keys: "Alt+Shift+G", label: "Roll Random Palette" },
      { keys: "Alt+Shift+Z", label: "Previous Palette (Undo)" },
      { keys: "Alt+Shift+B", label: "Toggle Breathing Aurora" },
      { keys: "Alt+Shift+S", label: "Seamless / Per-Panel" },
      { keys: "Alt+Shift+C", label: "Code Syntax Mode" },
      { keys: "Alt+Shift+R", label: "Swap Corner Colors" },
      { keys: "Alt+Shift+Up / Down", label: "Intensity ±15%" },
      { keys: "Alt+Shift+0", label: "Toggle Overlay On / Off" },
    ],
  };
}

let currentState: GradientState = loadState();
const recentNames: string[] = [];

function syncAllUi(state: GradientState): void {
  saveState(state);

  const activeTheme = BUILTIN_THEMES.find((t) => t.id === state.themeId) ?? BUILTIN_THEMES[0];
  const hexSummary = state.stops.map(rgbToHex).join(" · ");
  const rollLabel = state.overlayEnabled ? `↻ ${state.paletteName}` : "↻ Off";
  const rollTip = state.overlayEnabled
    ? `${activeTheme.label} · ${state.paletteName} (${hexSummary}) — Click to roll`
    : `${activeTheme.label} · Gradient overlay off — Click to roll`;

  try {
    ui.setStatus("roll", {
      label: rollLabel,
      tone: state.overlayEnabled ? "info" : null,
      tooltip: rollTip,
    });
    ui.setStatus("breathe", {
      label: "Breathe",
      tone: state.breathe.enabled && state.overlayEnabled ? "ok" : null,
      tooltip: state.breathe.enabled
        ? `Breathing Aurora active (${state.breathe.speedPct}% speed)`
        : "Toggle Breathing Aurora animation",
    });
    ui.setStatus("studio", {
      label: "Studio",
      tone: null,
      tooltip: `Open Gradient Studio (${activeTheme.label})`,
    });
  } catch (err) {
    log.debug("gradient-themes: setStatus skipped", String(err));
  }

  // Push declarative host theme state when OpenAgentd supports `ui.setTheme`.
  const uiAny = ui as unknown as { setTheme?: (spec: Json | null) => void };
  if (typeof uiAny?.setTheme === "function") {
    try {
      uiAny.setTheme(buildHostThemePayload(state));
    } catch (err) {
      log.warn("gradient-themes: ui.setTheme failed", String(err));
    }
  }

  // Live-update any open Gradient Studio dock/page/settings frames.
  const snapshot = buildSnapshot(state);
  try {
    ui.emit("studio", "state", snapshot);
    ui.emit("studio-page", "state", snapshot);
  } catch (err) {
    log.debug("gradient-themes: ui.emit skipped", String(err));
  }
}

function rollNextPalette(state: GradientState, mode?: "auto" | "curated" | "procedural"): PaletteDef {
  const all = getAllAvailablePalettes(state);
  const favSet = new Set(state.favorites);

  if (state.favOnly && favSet.size > 0 && mode !== "procedural") {
    const favPool = all.filter((p) => favSet.has(p.name) && p.name !== state.paletteName);
    const pool = favPool.length > 0 ? favPool : all.filter((p) => favSet.has(p.name));
    if (pool.length > 0) {
      const picked = pool[randInt(0, pool.length - 1)];
      return {
        ...picked,
        angles: {
          base: randInt(115, 160),
          bar: randInt(82, 102),
          side: randInt(150, 185),
          panel: randInt(95, 130),
        },
      };
    }
  }

  const useCurated =
    mode === "curated"
      ? true
      : mode === "procedural"
      ? false
      : Math.random() < 0.72;

  if (useCurated && all.length > 0) {
    let candidates = all.filter(
      (p) => p.name !== state.paletteName && !recentNames.includes(p.name)
    );
    if (candidates.length === 0) {
      candidates = all.filter((p) => p.name !== state.paletteName);
    }
    if (candidates.length === 0) candidates = all;
    const picked = candidates[randInt(0, candidates.length - 1)];
    recentNames.push(picked.name);
    if (recentNames.length > 8) recentNames.shift();
    return {
      ...picked,
      angles: {
        base: randInt(115, 160),
        bar: randInt(82, 102),
        side: randInt(150, 185),
        panel: randInt(95, 130),
      },
    };
  }

  return generateProceduralPalette();
}

function applyPalette(
  state: GradientState,
  palette: { name: string; stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple]; angles?: GradientAngles },
  opts?: { skipHistory?: boolean; component?: ComponentKey }
): void {
  if (opts?.component) {
    state.components[opts.component].enabled = true;
    state.components[opts.component].customPalette = {
      name: palette.name,
      stops: palette.stops.map((s) => [...s] as RgbTuple) as [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
    };
    return;
  }
  if (!opts?.skipHistory) pushHistory(state);
  state.overlayEnabled = true;
  state.paletteName = normalizePaletteName(palette.name);
  state.stops = palette.stops.map((s) => [...s] as RgbTuple) as [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
  state.angles = palette.angles ? { ...palette.angles } : { ...DEFAULT_ANGLES };
}

function isValidComponentKey(key: unknown): key is ComponentKey {
  return typeof key === "string" && COMPONENT_DEFS.some((c) => c.key === key);
}

// Startup hook: honor autoOnStartup and push initial status + theme to host.
if (currentState.autoOnStartup && currentState.overlayEnabled) {
  const rolled = rollNextPalette(currentState, "auto");
  applyPalette(currentState, rolled, { skipHistory: true });
}
syncAllUi(currentState);

function jsonResult(data: unknown): string {
  return JSON.stringify(data);
}

const plugin: Plugin = {
  tools: [
    defineTool({
      name: "get_state",
      description: "Read the current Gradient Themes state, active theme, 30 curated palettes, custom palettes, breathe settings, component config, and shortcuts.",
      readOnly: true,
      input: { type: "object", properties: {} },
      run() {
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "set_palette",
      description: "Apply a curated, custom, or custom 4-color palette globally or to a specific UI component.",
      input: {
        type: "object",
        properties: {
          name: { type: "string", description: "Palette name (e.g. 'Sakura', 'Borealis', 'Gradient Classic') or label for a custom 4-color mix." },
          colors: { type: "string", description: "Optional 4 hex colors separated by spaces or commas, e.g. '#EA4335 #FBBC04 #34A853 #4285F4'." },
          stops: { type: "array", description: "Optional array of 4 RGB tuples [[r,g,b], ...] or 4 hex strings." },
          component: { type: "string", description: "Optional UI component target: 'all', 'chat', 'sidebar', 'review', 'terminal', 'bars', 'selection', or 'syntax'." },
          angles: { type: "object", description: "Optional gradient angles { base, bar, side, panel }." },
        },
      },
      run(args: Record<string, unknown>) {
        const comp = isValidComponentKey(args.component) ? args.component : undefined;
        let stops = normalizeStops(args.stops);
        if (!stops && typeof args.colors === "string") {
          stops = parseFourHexStops(args.colors);
        }
        let name = typeof args.name === "string" ? normalizePaletteName(args.name.trim()) : "";

        if (!stops) {
          if (!name) throw new Error("Provide a palette 'name', 4 hex 'colors', or 4 'stops'.");
          const all = getAllAvailablePalettes(currentState);
          const found =
            all.find((p) => p.name.toLowerCase() === name.toLowerCase()) ??
            all.find((p) => p.name.toLowerCase().includes(name.toLowerCase()));
          if (!found) {
            throw new Error(`Unknown palette "${name}". Call get_state to see available palettes.`);
          }
          name = found.name;
          stops = found.stops;
        } else if (!name) {
          name = "Custom Mix";
        }

        const angles =
          args.angles && typeof args.angles === "object"
            ? {
                base: Number((args.angles as Record<string, unknown>).base) || DEFAULT_ANGLES.base,
                bar: Number((args.angles as Record<string, unknown>).bar) || DEFAULT_ANGLES.bar,
                side: Number((args.angles as Record<string, unknown>).side) || DEFAULT_ANGLES.side,
                panel: Number((args.angles as Record<string, unknown>).panel) || DEFAULT_ANGLES.panel,
              }
            : undefined;

        applyPalette(currentState, { name, stops, angles }, { component: comp });
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "roll_palette",
      description: "Roll a fresh random 4-color gradient palette (curated, procedural harmonious, or favorites-only when enabled).",
      input: {
        type: "object",
        properties: {
          mode: {
            type: "string",
            description: "Roll mode: 'auto' (72% curated / 28% procedural), 'curated', or 'procedural'.",
            enum: ["auto", "curated", "procedural"],
          },
          component: {
            type: "string",
            description: "Optional UI component target ('all' or one of chat/sidebar/review/terminal/bars/selection/syntax).",
          },
        },
      },
      run(args: Record<string, unknown>) {
        const mode = args.mode === "curated" || args.mode === "procedural" ? args.mode : "auto";
        const comp = isValidComponentKey(args.component) ? args.component : undefined;
        const next = rollNextPalette(currentState, mode);
        applyPalette(currentState, next, { component: comp });
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "undo_palette",
      description: "Revert to the previous palette from the roll history stack.",
      input: { type: "object", properties: {} },
      run() {
        const prev = currentState.history.pop();
        if (prev) {
          currentState.paletteName = prev.name;
          currentState.stops = prev.stops;
          currentState.angles = prev.angles;
          currentState.overlayEnabled = prev.overlayEnabled;
          syncAllUi(currentState);
        }
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "rotate_corners",
      description: "Swap / rotate the 4 gradient corner color stops clockwise or counter-clockwise.",
      input: {
        type: "object",
        properties: {
          reverse: { type: "boolean", description: "Set true to rotate counter-clockwise instead of clockwise." },
          component: { type: "string", description: "Optional component key to rotate its custom palette." },
        },
      },
      run(args: Record<string, unknown>) {
        const reverse = Boolean(args.reverse);
        const comp = isValidComponentKey(args.component) ? args.component : undefined;
        const rotate = (s: [RgbTuple, RgbTuple, RgbTuple, RgbTuple]): [RgbTuple, RgbTuple, RgbTuple, RgbTuple] =>
          reverse ? [s[3], s[0], s[1], s[2]] : [s[1], s[2], s[3], s[0]];

        if (comp && currentState.components[comp].customPalette) {
          currentState.components[comp].customPalette!.stops = rotate(
            currentState.components[comp].customPalette!.stops
          );
        } else {
          pushHistory(currentState);
          currentState.stops = rotate(currentState.stops);
        }
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "set_theme",
      description: "Switch between the 12 built-in Gradient themes or 'native' (keep OpenAgentd Paper theme underneath the gradient wash).",
      input: {
        type: "object",
        properties: {
          theme: {
            type: "string",
            description: "Theme id or name (e.g. 'native', 'gradient-light', 'gradient-dark', 'glacier-light', 'glacier-dark', 'matcha-light', 'pine-dark', 'rose-light', 'berry-dark', 'cream-light', 'espresso-dark', 'iris-light', 'plum-dark', or 'random').",
          },
        },
        required: ["theme"],
      },
      run(args: Record<string, unknown>) {
        const query = String(args.theme || "").trim();
        if (query.toLowerCase() === "random") {
          const builtIns = BUILTIN_THEMES.filter((t) => t.id !== "native" && t.id !== currentState.themeId);
          const picked = builtIns[randInt(0, builtIns.length - 1)] ?? BUILTIN_THEMES[1];
          currentState.themeId = picked.id;
        } else {
          const found = findThemeByIdOrLabel(query);
          if (!found) {
            throw new Error(`Unknown theme "${query}". Valid themes: ${BUILTIN_THEMES.map((t) => t.id).join(", ")}`);
          }
          currentState.themeId = found.id;
        }
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "set_overlay_enabled",
      description: "Turn the translucent 4-color gradient wash on or off (or toggle it).",
      input: {
        type: "object",
        properties: {
          enabled: { type: "boolean", description: "True to enable overlay, false to turn off; omit to toggle." },
        },
      },
      run(args: Record<string, unknown>) {
        pushHistory(currentState);
        currentState.overlayEnabled =
          typeof args.enabled === "boolean" ? args.enabled : !currentState.overlayEnabled;
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "set_intensity",
      description: "Set gradient overlay strength / brightness from 0.2 (20%) to 3.0 (300%), or adjust by a delta.",
      input: {
        type: "object",
        properties: {
          intensity: { type: "number", description: "Absolute intensity multiplier between 0.2 and 3.0 (1.0 = 100%)." },
          delta: { type: "number", description: "Relative adjustment, e.g. 0.15 or -0.15." },
        },
      },
      run(args: Record<string, unknown>) {
        if (typeof args.intensity === "number") {
          currentState.intensity = clampIntensity(args.intensity);
        } else if (typeof args.delta === "number") {
          currentState.intensity = clampIntensity(currentState.intensity + args.delta);
        } else {
          throw new Error("Provide 'intensity' (0.2..3.0) or 'delta'.");
        }
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "set_breathe",
      description: "Configure Breathing Aurora animation: master toggle, Full Wave, Pulse, Shimmer, Auto-Morph, and speed (20%–300%).",
      input: {
        type: "object",
        properties: {
          enabled: { type: "boolean", description: "Turn Breathing Aurora on or off." },
          toggle: { type: "boolean", description: "Toggle Breathing Aurora on/off." },
          wave: { type: "boolean", description: "Enable/disable Full-Window Wave focal drift." },
          pulse: { type: "boolean", description: "Enable/disable Inhale/Exhale opacity pulse." },
          shimmer: { type: "boolean", description: "Enable/disable smooth 4-stop color shimmer flow." },
          morph: { type: "boolean", description: "Enable/disable Auto-Morph smooth palette crossfading." },
          speedPct: { type: "number", description: "Animation speed percentage between 20 and 300 (100 = normal)." },
        },
      },
      run(args: Record<string, unknown>) {
        if (args.toggle === true) {
          currentState.breathe.enabled = !currentState.breathe.enabled;
        } else if (typeof args.enabled === "boolean") {
          currentState.breathe.enabled = args.enabled;
        }
        if (typeof args.wave === "boolean") currentState.breathe.wave = args.wave;
        if (typeof args.pulse === "boolean") currentState.breathe.pulse = args.pulse;
        if (typeof args.shimmer === "boolean") currentState.breathe.shimmer = args.shimmer;
        if (typeof args.morph === "boolean") currentState.breathe.morph = args.morph;
        if (typeof args.speedPct === "number") currentState.breathe.speedPct = clampSpeed(args.speedPct);
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "set_layout",
      description: "Control Seamless vs. Per-Panel (Split) mode, Code Syntax mode ('semantic' | 'palette'), or per-component visibility and overrides.",
      input: {
        type: "object",
        properties: {
          seamless: { type: "boolean", description: "True for unified seamless wash across all panels; false for split per-panel gradients." },
          syntaxMode: { type: "string", description: "Code syntax coloring mode: 'semantic' or 'palette'.", enum: ["semantic", "palette"] },
          component: { type: "string", description: "Component key to update: chat, sidebar, review, terminal, bars, selection, syntax." },
          componentEnabled: { type: "boolean", description: "Enable or disable gradient styling for the named component." },
          clearComponentPalette: { type: "boolean", description: "Clear the custom palette override on the named component." },
          resetAllComponents: { type: "boolean", description: "Reset all 7 components to enabled with unified palette." },
        },
      },
      run(args: Record<string, unknown>) {
        if (typeof args.seamless === "boolean") currentState.seamless = args.seamless;
        if (args.syntaxMode === "semantic" || args.syntaxMode === "palette") {
          currentState.syntaxMode = args.syntaxMode;
        }
        if (args.resetAllComponents === true) {
          currentState.components = defaultComponents();
        } else if (isValidComponentKey(args.component)) {
          const target = currentState.components[args.component];
          if (typeof args.componentEnabled === "boolean") target.enabled = args.componentEnabled;
          if (args.clearComponentPalette === true) target.customPalette = null;
        }
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "manage_palettes",
      description: "Save a custom 4-color palette, toggle favorites, toggle favorites-only rolling, remove/restore palettes, or toggle randomize-on-startup.",
      input: {
        type: "object",
        properties: {
          action: {
            type: "string",
            description: "Operation: 'toggle_favorite', 'toggle_fav_only', 'save_custom', 'remove', 'restore_all', 'toggle_auto_startup', or 'reset_classic'.",
            enum: [
              "toggle_favorite",
              "toggle_fav_only",
              "save_custom",
              "remove",
              "restore_all",
              "toggle_auto_startup",
              "reset_classic",
            ],
          },
          name: { type: "string", description: "Palette name for toggle_favorite, save_custom, or remove." },
          colors: { type: "string", description: "4 hex colors when saving a custom palette." },
          stops: { type: "array", description: "4 RGB tuples or hex strings when saving a custom palette." },
          value: { type: "boolean", description: "Optional explicit boolean for toggle_fav_only or toggle_auto_startup." },
        },
        required: ["action"],
      },
      run(args: Record<string, unknown>) {
        const action = String(args.action || "");
        if (action === "toggle_favorite") {
          const name = normalizePaletteName(String(args.name || currentState.paletteName).trim());
          const idx = currentState.favorites.indexOf(name);
          if (idx >= 0) currentState.favorites.splice(idx, 1);
          else if (name) currentState.favorites.push(name);
        } else if (action === "toggle_fav_only") {
          currentState.favOnly = typeof args.value === "boolean" ? args.value : !currentState.favOnly;
        } else if (action === "toggle_auto_startup") {
          currentState.autoOnStartup =
            typeof args.value === "boolean" ? args.value : !currentState.autoOnStartup;
        } else if (action === "save_custom") {
          const name = String(args.name || "").trim() || `Custom #${currentState.customPalettes.length + 1}`;
          const stops =
            normalizeStops(args.stops) ??
            (typeof args.colors === "string" ? parseFourHexStops(args.colors) : null) ??
            currentState.stops;
          const cleanStops = stops.map((s) => [...s] as RgbTuple) as [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
          const existingIdx = currentState.customPalettes.findIndex(
            (p) => p.name.toLowerCase() === name.toLowerCase()
          );
          if (existingIdx >= 0) currentState.customPalettes[existingIdx] = { name, stops: cleanStops };
          else currentState.customPalettes.push({ name, stops: cleanStops });
          currentState.removedPalettes = currentState.removedPalettes.filter((n) => n !== name);
          applyPalette(currentState, { name, stops: cleanStops });
        } else if (action === "remove") {
          const name = normalizePaletteName(String(args.name || "").trim());
          if (!name || name === DEFAULT_PALETTE_NAME) {
            throw new Error(`Cannot remove "${DEFAULT_PALETTE_NAME}".`);
          }
          currentState.customPalettes = currentState.customPalettes.filter((p) => p.name !== name);
          if (CURATED_PALETTES.some((p) => p.name === name) && !currentState.removedPalettes.includes(name)) {
            currentState.removedPalettes.push(name);
          }
          currentState.favorites = currentState.favorites.filter((n) => n !== name);
        } else if (action === "restore_all") {
          currentState.removedPalettes = [];
        } else if (action === "reset_classic") {
          const classic = CURATED_PALETTES[0];
          applyPalette(currentState, { name: classic.name, stops: classic.stops, angles: DEFAULT_ANGLES });
        } else {
          throw new Error(`Unknown manage_palettes action "${action}".`);
        }
        syncAllUi(currentState);
        return jsonResult(buildSnapshot(currentState));
      },
    }),

    defineTool({
      name: "export_css",
      description: "Export the current Gradient Theme and 4-color wash as standalone OpenAgentd CSS custom properties.",
      readOnly: true,
      input: { type: "object", properties: {} },
      run() {
        return exportOpenAgentdCss(currentState);
      },
    }),
  ],

  commands: {
    openStudio(ctx: CommandContext) {
      ctx.openPanel("studio");
    },
    rollPalette() {
      const next = rollNextPalette(currentState, "auto");
      applyPalette(currentState, next);
      syncAllUi(currentState);
    },
    undoPalette() {
      const prev = currentState.history.pop();
      if (!prev) return;
      currentState.paletteName = prev.name;
      currentState.stops = prev.stops;
      currentState.angles = prev.angles;
      currentState.overlayEnabled = prev.overlayEnabled;
      syncAllUi(currentState);
    },
    rollTheme() {
      const pool = BUILTIN_THEMES.filter((t) => t.id !== "native" && t.id !== currentState.themeId);
      const picked = pool[randInt(0, pool.length - 1)] ?? BUILTIN_THEMES[1];
      currentState.themeId = picked.id;
      syncAllUi(currentState);
    },
    toggleBreathe() {
      currentState.breathe.enabled = !currentState.breathe.enabled;
      syncAllUi(currentState);
    },
    toggleSeamless() {
      currentState.seamless = !currentState.seamless;
      syncAllUi(currentState);
    },
    toggleSyntax() {
      currentState.syntaxMode = currentState.syntaxMode === "semantic" ? "palette" : "semantic";
      syncAllUi(currentState);
    },
    rotateCorners() {
      pushHistory(currentState);
      const [a, b, c, d] = currentState.stops;
      currentState.stops = [b, c, d, a];
      syncAllUi(currentState);
    },
    toggleOverlay() {
      pushHistory(currentState);
      currentState.overlayEnabled = !currentState.overlayEnabled;
      syncAllUi(currentState);
    },
    intensityUp() {
      currentState.intensity = clampIntensity(currentState.intensity + 0.15);
      syncAllUi(currentState);
    },
    intensityDown() {
      currentState.intensity = clampIntensity(currentState.intensity - 0.15);
      syncAllUi(currentState);
    },
    resetClassic() {
      const classic = CURATED_PALETTES[0];
      applyPalette(currentState, { name: classic.name, stops: classic.stops, angles: DEFAULT_ANGLES });
      syncAllUi(currentState);
    },
  },

  dispose() {
    const uiAny = ui as unknown as { setTheme?: (spec: Json | null) => void };
    if (typeof uiAny?.setTheme === "function") {
      try {
        uiAny.setTheme(null);
      } catch (_) {}
    }
  },
};

export default plugin;
