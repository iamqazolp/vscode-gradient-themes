/**
 * Official OpenAgentd 4.1.0 theme definitions (`schema_version: 1`) derived from
 * all 12 built-in VSCode Gradient Themes (`build_themes.py`) plus all 30 curated
 * 4-color aurora washes (`palettes.ts`).
 *
 * Every token key is strictly within `appv3_core::theme::TOKENS` (42 public tokens)
 * so OpenAgentd loads every theme file with zero warnings.
 */

import {
  CURATED_PALETTES,
  hexToRgb,
  rgbToHex,
  toReadableSyntaxRgb,
  type PaletteDef,
  type RgbTuple,
} from "./palettes.ts";

export interface BuiltinThemeSpec {
  id: string;
  label: string;
  appearance: "light" | "dark" | null;
  description: string;
  /** Preview swatch hexes [perimeter, mid, canvas, accent] */
  preview: [string, string, string, string];
  /** Official OpenAgentd 4.1.0 CSS custom property overrides (empty for "native"). */
  tokens: Record<string, string>;
}

export interface OpenAgentdThemeFileJson {
  schema_version: 1;
  name: string;
  light: Record<string, string>;
  dark: Record<string, string>;
  effects?: {
    wash: {
      stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
      strength: number;
    };
  };
}

export const PUBLIC_OPENAGENTD_TOKENS: ReadonlySet<string> = new Set([
  "--bg-stage",
  "--bg-page",
  "--bg-sidebar",
  "--bg-card",
  "--bg-input",
  "--bg-key",
  "--bg-send",
  "--bg-tooltip",
  "--color-surface",
  "--color-surface-2",
  "--color-border-subtle",
  "--color-border",
  "--color-border-strong",
  "--color-text",
  "--color-text-2",
  "--color-text-muted",
  "--color-text-subtle",
  "--color-text-on-accent",
  "--color-accent",
  "--color-fill-selected",
  "--color-text-on-selected",
  "--color-thumb",
  "--color-thumb-edge",
  "--color-fill-highlight",
  "--color-text-on-highlight",
  "--color-tooltip-text",
  "--color-tooltip-border",
  "--color-error",
  "--accent-blue",
  "--accent-green",
  "--accent-orange",
  "--accent-pink",
  "--accent-purple",
  "--accent-red",
  "--color-syn-comment",
  "--color-syn-keyword",
  "--color-syn-function",
  "--color-syn-string",
  "--color-syn-number",
  "--color-syn-type",
  "--color-syn-operator",
  "--focus-outline",
]);

interface RawThemePalette {
  pureWhiteCanvas?: boolean;
  gradientStops: string[];
  fg: string;
  fgMuted: string;
  fgDim: string;
  comment: string;
  badgeFg: string;
  redStar: string;
  yellowStar: string;
  greenStar: string;
  tealBlend: string;
  blueStar: string;
  blueAccent: string;
  purpleBlend: string;
}

function lerpHex(c1: string, c2: string, t: number): string {
  const a = hexToRgb(c1) ?? ([0, 0, 0] as RgbTuple);
  const b = hexToRgb(c2) ?? ([0, 0, 0] as RgbTuple);
  return rgbToHex([
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]);
}

function multiStopLerp(stops: string[], t: number): string {
  if (t <= 0) return stops[0];
  if (t >= 1) return stops[stops.length - 1];
  const scaled = t * (stops.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  return lerpHex(stops[idx], stops[Math.min(idx + 1, stops.length - 1)], frac);
}

function buildPublicTokens(type: "light" | "dark", p: RawThemePalette): Record<string, string> {
  const stops = p.gradientStops;
  const stage = p.pureWhiteCanvas ? "#EEF2F7" : multiStopLerp(stops, 0.0);
  const sidebar = p.pureWhiteCanvas ? "#F8FAFC" : multiStopLerp(stops, 0.22);
  const key = p.pureWhiteCanvas ? "#EEF3F8" : multiStopLerp(stops, 0.35);
  const page = p.pureWhiteCanvas ? "#FFFFFF" : multiStopLerp(stops, 0.85);
  const card = p.pureWhiteCanvas ? "#FFFFFF" : multiStopLerp(stops, 0.96);
  const surface2 = p.pureWhiteCanvas ? "#F1F5F9" : multiStopLerp(stops, 0.45);

  const isLight = type === "light";
  const borderSubtle = isLight ? lerpHex(page, p.fgDim, 0.18) : lerpHex(page, p.fgDim, 0.24);
  const border = isLight ? lerpHex(page, p.fgDim, 0.28) : lerpHex(page, p.fgDim, 0.36);
  const borderStrong = isLight ? lerpHex(page, p.fgMuted, 0.48) : lerpHex(page, p.fgMuted, 0.52);

  const fillSelected = isLight ? lerpHex(sidebar, p.blueAccent, 0.2) : lerpHex(card, p.blueAccent, 0.28);
  const fillHighlight = isLight ? lerpHex(page, p.blueAccent, 0.1) : lerpHex(card, p.blueAccent, 0.16);

  return {
    "--bg-stage": stage,
    "--bg-page": page,
    "--bg-sidebar": sidebar,
    "--bg-card": card,
    "--bg-input": page,
    "--bg-key": key,
    "--bg-send": p.blueAccent,
    "--bg-tooltip": card,
    "--color-surface": card,
    "--color-surface-2": surface2,
    "--color-border-subtle": borderSubtle,
    "--color-border": border,
    "--color-border-strong": borderStrong,
    "--color-text": p.fg,
    "--color-text-2": p.fgMuted,
    "--color-text-muted": p.fgMuted,
    "--color-text-subtle": p.fgDim,
    "--color-text-on-accent": p.badgeFg,
    "--color-accent": p.blueAccent,
    "--color-fill-selected": fillSelected,
    "--color-text-on-selected": p.fg,
    "--color-thumb": isLight ? "#FFFFFF" : fillSelected,
    "--color-thumb-edge": isLight ? "rgba(20, 32, 46, 0.12)" : "rgba(230, 237, 245, 0.14)",
    "--color-fill-highlight": fillHighlight,
    "--color-text-on-highlight": p.fg,
    "--color-tooltip-text": p.fg,
    "--color-tooltip-border": border,
    "--color-error": isLight ? "#B91C1C" : "#F87171",
    "--accent-blue": p.blueAccent,
    "--accent-green": isLight ? "#16A34A" : "#4ADE80",
    "--accent-orange": isLight ? "#D97706" : "#FBBF24",
    "--accent-pink": isLight ? "#DB2777" : "#F472B6",
    "--accent-purple": p.purpleBlend,
    "--accent-red": isLight ? "#DC2626" : "#F87171",
    "--color-syn-comment": p.comment,
    "--color-syn-keyword": p.redStar,
    "--color-syn-function": p.blueStar,
    "--color-syn-string": p.greenStar,
    "--color-syn-number": p.purpleBlend,
    "--color-syn-type": p.yellowStar,
    "--color-syn-operator": p.tealBlend,
    "--focus-outline": p.blueAccent,
  };
}

function makeTheme(
  id: string,
  label: string,
  type: "light" | "dark",
  description: string,
  p: RawThemePalette
): BuiltinThemeSpec {
  const tokens = buildPublicTokens(type, p);
  return {
    id,
    label,
    appearance: type,
    description,
    preview: [tokens["--bg-stage"], tokens["--bg-sidebar"], tokens["--bg-page"], p.blueAccent],
    tokens,
  };
}

/**
 * All 12 built-in themes + "native" (keep OpenAgentd's built-in warm Paper theme).
 */
export const BUILTIN_THEMES: readonly BuiltinThemeSpec[] = [
  {
    id: "native",
    label: "Native OpenAgentd Paper",
    appearance: null,
    description: "Keep OpenAgentd's built-in light/dark paper theme and drape the gradient wash softly on top.",
    preview: ["#E7E2D9", "#F5F2EC", "#FBF9F5", "#5AA8E2"],
    tokens: {},
  },
  makeTheme("gradient-light", "Gradient — Light", "light", "Crisp snow canvas with soft 4-color prism accents.", {
    pureWhiteCanvas: true,
    gradientStops: ["#F9F3DF", "#EAF7EE", "#EBF6F8", "#ECF3FC", "#FAF0EE"],
    fg: "#14202E",
    fgMuted: "#3F556B",
    fgDim: "#6E859C",
    comment: "#6E859C",
    badgeFg: "#FFFFFF",
    redStar: "#A8322B",
    yellowStar: "#7D5914",
    greenStar: "#1D683B",
    tealBlend: "#1A6473",
    blueStar: "#1B5299",
    blueAccent: "#2563EB",
    purpleBlend: "#5E358C",
  }),
  makeTheme("gradient-dark", "Gradient — Dark", "dark", "Deep subtle aurora slate with calm prism syntax.", {
    gradientStops: ["#0E131D", "#0D1618", "#0F1714", "#151410", "#161116"],
    fg: "#E6EDF5",
    fgMuted: "#9EB2C7",
    fgDim: "#637A91",
    comment: "#637A91",
    badgeFg: "#FFFFFF",
    redStar: "#E57368",
    yellowStar: "#DEC16E",
    greenStar: "#6BC48D",
    tealBlend: "#68BFC4",
    blueStar: "#78ADE8",
    blueAccent: "#3B82F6",
    purpleBlend: "#B094E0",
  }),
  makeTheme("glacier-light", "Gradient — Glacier Light", "light", "Antarctic glacier ice frost melting into crisp snow.", {
    gradientStops: ["#D8ECFD", "#E6F3FE", "#F2F8FF", "#FAFDFF"],
    fg: "#122238",
    fgMuted: "#3B5575",
    fgDim: "#6B87A8",
    comment: "#6B87A8",
    badgeFg: "#FFFFFF",
    redStar: "#1D4E8F",
    yellowStar: "#265278",
    greenStar: "#206678",
    tealBlend: "#2E6FB0",
    blueStar: "#185A9E",
    blueAccent: "#2563EB",
    purpleBlend: "#2C5080",
  }),
  makeTheme("glacier-dark", "Gradient — Glacier Dark", "dark", "Antarctic polar night with calm frosted blue syntax.", {
    gradientStops: ["#090E16", "#0D1522", "#121E30", "#162438"],
    fg: "#E2ECF7",
    fgMuted: "#94B0CE",
    fgDim: "#5A7696",
    comment: "#5A7696",
    badgeFg: "#FFFFFF",
    redStar: "#7CC0F8",
    yellowStar: "#A8C7FA",
    greenStar: "#7AC7D4",
    tealBlend: "#88B8E6",
    blueStar: "#9CD2FC",
    blueAccent: "#3B82F6",
    purpleBlend: "#8CA8E8",
  }),
  makeTheme("matcha-light", "Gradient — Matcha Light", "light", "Glacial mint ice & botanical snow tones.", {
    gradientStops: ["#D6F3E0", "#E5F8EC", "#F2FCF6", "#FAFEFC"],
    fg: "#102419",
    fgMuted: "#355944",
    fgDim: "#638A73",
    comment: "#638A73",
    badgeFg: "#FFFFFF",
    redStar: "#185936",
    yellowStar: "#23533D",
    greenStar: "#1F6642",
    tealBlend: "#266B5A",
    blueStar: "#14634C",
    blueAccent: "#16A34A",
    purpleBlend: "#1F5C4B",
  }),
  makeTheme("pine-dark", "Gradient — Pine Dark", "dark", "Nordic pine night with muted celadon & sage syntax.", {
    gradientStops: ["#08100C", "#0C1812", "#112219", "#152A1F"],
    fg: "#E2F2E8",
    fgMuted: "#96C4A8",
    fgDim: "#588268",
    comment: "#588268",
    badgeFg: "#FFFFFF",
    redStar: "#7AD99E",
    yellowStar: "#A6E3BD",
    greenStar: "#74C796",
    tealBlend: "#7EC9B8",
    blueStar: "#94E0B2",
    blueAccent: "#22C55E",
    purpleBlend: "#85CCB1",
  }),
  makeTheme("rose-light", "Gradient — Rose Light", "light", "Frosted sakura ice & porcelain blush.", {
    gradientStops: ["#FADCEB", "#FCE8F2", "#FEF3F8", "#FFFBFE"],
    fg: "#26111B",
    fgMuted: "#5E384A",
    fgDim: "#8F6579",
    comment: "#8F6579",
    badgeFg: "#FFFFFF",
    redStar: "#7A244B",
    yellowStar: "#752946",
    greenStar: "#6E3550",
    tealBlend: "#7D3C5A",
    blueStar: "#8C2D56",
    blueAccent: "#DB2777",
    purpleBlend: "#823059",
  }),
  makeTheme("berry-dark", "Gradient — Berry Dark", "dark", "Muted velvet rosewood & dark plum charcoal.", {
    gradientStops: ["#11090E", "#1A0F16", "#23141E", "#2B1925"],
    fg: "#F7E8F0",
    fgMuted: "#CFA0B7",
    fgDim: "#8C6277",
    comment: "#8C6277",
    badgeFg: "#FFFFFF",
    redStar: "#E89BBF",
    yellowStar: "#F2B6D2",
    greenStar: "#D996B8",
    tealBlend: "#CFA0C4",
    blueStar: "#F0A8C8",
    blueAccent: "#DB2777",
    purpleBlend: "#DE92B8",
  }),
  makeTheme("cream-light", "Gradient — Cream Light", "light", "Sunlit champagne ice & warm ivory cream.", {
    gradientStops: ["#FBECC0", "#FDF3D6", "#FEF9EA", "#FFFEFA"],
    fg: "#241C0E",
    fgMuted: "#59482B",
    fgDim: "#877352",
    comment: "#877352",
    badgeFg: "#FFFFFF",
    redStar: "#6E470B",
    yellowStar: "#754A0E",
    greenStar: "#5E4B24",
    tealBlend: "#6B532A",
    blueStar: "#7A5211",
    blueAccent: "#D97706",
    purpleBlend: "#7D4E14",
  }),
  makeTheme("espresso-dark", "Gradient — Espresso Dark", "dark", "Warm espresso bronze & champagne gold syntax.", {
    gradientStops: ["#110E08", "#19150D", "#221C12", "#2A2317"],
    fg: "#F7F0E2",
    fgMuted: "#C9B792",
    fgDim: "#877758",
    comment: "#877758",
    badgeFg: "#110E08",
    redStar: "#E0BE6E",
    yellowStar: "#EDD28E",
    greenStar: "#D4B475",
    tealBlend: "#C7B083",
    blueStar: "#E8C87D",
    blueAccent: "#D97706",
    purpleBlend: "#D9B262",
  }),
  makeTheme("iris-light", "Gradient — Iris Light", "light", "Frosted lavender & wisteria snow tones.", {
    gradientStops: ["#E4D9FC", "#EDE6FD", "#F5F2FE", "#FCFBFF"],
    fg: "#1A122B",
    fgMuted: "#4A3B69",
    fgDim: "#78689A",
    comment: "#78689A",
    badgeFg: "#FFFFFF",
    redStar: "#482882",
    yellowStar: "#592E8A",
    greenStar: "#3E3875",
    tealBlend: "#4C3F7D",
    blueStar: "#52328C",
    blueAccent: "#7C3AED",
    purpleBlend: "#5E3594",
  }),
  makeTheme("plum-dark", "Gradient — Plum Dark", "dark", "Deep cosmic amethyst slate with frosted lilac syntax.", {
    gradientStops: ["#0D0A14", "#141020", "#1C162D", "#231C38"],
    fg: "#EFEBF9",
    fgMuted: "#B6A6D9",
    fgDim: "#756599",
    comment: "#756599",
    badgeFg: "#FFFFFF",
    redStar: "#B99EF0",
    yellowStar: "#CBB6F8",
    greenStar: "#A599E8",
    tealBlend: "#ACA3DE",
    blueStar: "#C3ADEF",
    blueAccent: "#7C3AED",
    purpleBlend: "#B898ED",
  }),
];

export function findThemeByIdOrLabel(query: string): BuiltinThemeSpec | null {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return null;
  const exact = BUILTIN_THEMES.find(
    (t) => t.id.toLowerCase() === q || t.label.toLowerCase() === q
  );
  if (exact) return exact;
  return (
    BUILTIN_THEMES.find(
      (t) => t.id.toLowerCase().includes(q) || t.label.toLowerCase().includes(q)
    ) ?? null
  );
}

/**
 * Build a complete, zero-warning OpenAgentd 4.1.0 theme file JSON (`schema_version: 1`)
 * from any base light/dark pair plus 4 RGB gradient wash stops and intensity.
 */
export function buildOpenAgentdThemeFile(opts: {
  name: string;
  lightBaseId?: string;
  darkBaseId?: string;
  stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
  intensity?: number;
  overlayEnabled?: boolean;
  syntaxMode?: "semantic" | "palette";
}): OpenAgentdThemeFileJson {
  const lightSpec =
    BUILTIN_THEMES.find((t) => t.id === (opts.lightBaseId ?? "gradient-light")) ??
    BUILTIN_THEMES[1];
  const darkSpec =
    BUILTIN_THEMES.find((t) => t.id === (opts.darkBaseId ?? "gradient-dark")) ??
    BUILTIN_THEMES[2];

  const light: Record<string, string> = { ...lightSpec.tokens };
  const dark: Record<string, string> = { ...darkSpec.tokens };

  if (opts.syntaxMode === "palette") {
    const lSyn = opts.stops.map((s) => rgbToHex(toReadableSyntaxRgb(s, false)));
    const dSyn = opts.stops.map((s) => rgbToHex(toReadableSyntaxRgb(s, true)));
    light["--color-syn-keyword"] = lSyn[0];
    light["--color-syn-type"] = lSyn[1];
    light["--color-syn-string"] = lSyn[2];
    light["--color-syn-function"] = lSyn[3];
    light["--color-syn-number"] = lSyn[0];
    light["--color-syn-operator"] = lSyn[1];

    dark["--color-syn-keyword"] = dSyn[0];
    dark["--color-syn-type"] = dSyn[1];
    dark["--color-syn-string"] = dSyn[2];
    dark["--color-syn-function"] = dSyn[3];
    dark["--color-syn-number"] = dSyn[0];
    dark["--color-syn-operator"] = dSyn[1];
  }

  const file: OpenAgentdThemeFileJson = {
    schema_version: 1,
    name: opts.name.trim().slice(0, 60) || "Gradient Theme",
    light,
    dark,
  };

  if (opts.overlayEnabled !== false) {
    // Map Studio intensity (0.2..3.0, default 1.0) onto OpenAgentd 4.1.0 wash strength (0.05..1.0)
    const rawStrength = (opts.intensity ?? 1.0) * 0.8;
    const strength = Math.round(Math.max(0.05, Math.min(1.0, rawStrength)) * 100) / 100;
    file.effects = {
      wash: {
        stops: opts.stops,
        strength,
      },
    };
  }

  return file;
}

/** Build a tinted OpenAgentd 4.1.0 theme file tailored to any curated 4-color palette. */
export function buildPaletteThemeFile(palette: PaletteDef): OpenAgentdThemeFileJson {
  const accentHex = rgbToHex(palette.stops[0]);
  const accentLight = rgbToHex(toReadableSyntaxRgb(palette.stops[0], false));
  const accentDark = rgbToHex(toReadableSyntaxRgb(palette.stops[0], true));
  const lSyn = palette.stops.map((s) => rgbToHex(toReadableSyntaxRgb(s, false)));
  const dSyn = palette.stops.map((s) => rgbToHex(toReadableSyntaxRgb(s, true)));

  const light = buildPublicTokens("light", {
    gradientStops: [
      lerpHex("#FFFFFF", accentHex, 0.14),
      lerpHex("#FFFFFF", rgbToHex(palette.stops[1]), 0.09),
      lerpHex("#FFFFFF", rgbToHex(palette.stops[2]), 0.05),
      "#FDFEFF",
    ],
    fg: "#14202E",
    fgMuted: "#3F556B",
    fgDim: "#6E859C",
    comment: "#6E859C",
    badgeFg: "#FFFFFF",
    redStar: lSyn[0],
    yellowStar: lSyn[1],
    greenStar: lSyn[2],
    tealBlend: lSyn[3],
    blueStar: lSyn[3],
    blueAccent: accentLight,
    purpleBlend: lSyn[0],
  });

  const dark = buildPublicTokens("dark", {
    gradientStops: [
      lerpHex("#0B0D14", accentHex, 0.1),
      lerpHex("#0E121B", rgbToHex(palette.stops[1]), 0.09),
      lerpHex("#131824", rgbToHex(palette.stops[2]), 0.08),
      lerpHex("#181E2D", rgbToHex(palette.stops[3]), 0.07),
    ],
    fg: "#EAF0F7",
    fgMuted: "#A5B5C9",
    fgDim: "#687C94",
    comment: "#687C94",
    badgeFg: "#0B0D14",
    redStar: dSyn[0],
    yellowStar: dSyn[1],
    greenStar: dSyn[2],
    tealBlend: dSyn[3],
    blueStar: dSyn[3],
    blueAccent: accentDark,
    purpleBlend: dSyn[0],
  });

  return {
    schema_version: 1,
    name: `Gradient — ${palette.name}`,
    light,
    dark,
    effects: {
      wash: {
        stops: palette.stops,
        strength: 0.85,
      },
    },
  };
}

export function slugifyThemeId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/--+/g, "-");
}

/** Canonical list of all 35 theme files shipped in `dev.openagentd/themes/`. */
export function buildAllShippedThemeFiles(): Array<{ id: string; file: OpenAgentdThemeFileJson }> {
  const corePairs: Array<{
    id: string;
    name: string;
    lightBaseId: string;
    darkBaseId: string;
    stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
  }> = [
    {
      id: "gradient-classic",
      name: "Gradient — Classic",
      lightBaseId: "gradient-light",
      darkBaseId: "gradient-dark",
      stops: CURATED_PALETTES[0].stops,
    },
    {
      id: "glacier",
      name: "Gradient — Glacier",
      lightBaseId: "glacier-light",
      darkBaseId: "glacier-dark",
      stops: CURATED_PALETTES.find((p) => p.name === "Pure Blue")!.stops,
    },
    {
      id: "matcha-pine",
      name: "Gradient — Matcha & Pine",
      lightBaseId: "matcha-light",
      darkBaseId: "pine-dark",
      stops: CURATED_PALETTES.find((p) => p.name === "Pure Matcha")!.stops,
    },
    {
      id: "rose-berry",
      name: "Gradient — Rose & Berry",
      lightBaseId: "rose-light",
      darkBaseId: "berry-dark",
      stops: CURATED_PALETTES.find((p) => p.name === "Pure Rose")!.stops,
    },
    {
      id: "cream-espresso",
      name: "Gradient — Cream & Espresso",
      lightBaseId: "cream-light",
      darkBaseId: "espresso-dark",
      stops: CURATED_PALETTES.find((p) => p.name === "Pure Honey")!.stops,
    },
    {
      id: "iris-plum",
      name: "Gradient — Iris & Plum",
      lightBaseId: "iris-light",
      darkBaseId: "plum-dark",
      stops: CURATED_PALETTES.find((p) => p.name === "Pure Violet")!.stops,
    },
  ];

  const out: Array<{ id: string; file: OpenAgentdThemeFileJson }> = corePairs.map((pair) => ({
    id: pair.id,
    file: buildOpenAgentdThemeFile({
      name: pair.name,
      lightBaseId: pair.lightBaseId,
      darkBaseId: pair.darkBaseId,
      stops: pair.stops,
      intensity: 1.05,
      overlayEnabled: true,
    }),
  }));

  const usedIds = new Set(out.map((e) => e.id));
  for (const palette of CURATED_PALETTES) {
    if (palette.isDefault) continue; // already shipped as gradient-classic
    let id = slugifyThemeId(palette.name);
    if (usedIds.has(id)) id = `${id}-aurora`;
    usedIds.add(id);
    out.push({
      id,
      file: buildPaletteThemeFile(palette),
    });
  }

  return out;
}
