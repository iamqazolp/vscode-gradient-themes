/**
 * All 12 built-in Gradient Themes from `build_themes.py`, mapped cleanly onto
 * OpenAgentd's design tokens (`web/src/styles/tokens.css`), plus "native"
 * (keeps OpenAgentd's warm Paper theme underneath the soft gradient wash).
 */

import { hexToRgb, rgbToHex, type RgbTuple } from "./palettes.ts";

export interface BuiltinThemeSpec {
  id: string;
  label: string;
  appearance: "light" | "dark" | null;
  description: string;
  /** Preview swatch hexes [perimeter, mid, canvas, accent] */
  preview: [string, string, string, string];
  /** OpenAgentd CSS custom property overrides (empty for "native"). */
  tokens: Record<string, string>;
}

interface RawThemePalette {
  pureWhiteCanvas?: boolean;
  gradientStops: string[];
  fg: string;
  fgMuted: string;
  fgDim: string;
  comment: string;
  badgeFg: string;
  redStar: string;
  orangeBlend: string;
  yellowStar: string;
  greenStar: string;
  tealBlend: string;
  blueStar: string;
  blueAccent: string;
  propBlue: string;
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

function buildOpenAgentdTokens(type: "light" | "dark", p: RawThemePalette): Record<string, string> {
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
  const fillKeyHover = isLight ? lerpHex(key, p.blueAccent, 0.14) : lerpHex(key, p.blueAccent, 0.2);

  return {
    "--bg-stage": stage,
    "--bg-page": page,
    "--bg-sidebar": sidebar,
    "--bg-card": card,
    "--bg-input": page,
    "--bg-key": key,
    "--bg-send": p.blueAccent,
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
    "--color-overlay": isLight ? "rgba(18, 34, 56, 0.34)" : "rgba(7, 11, 18, 0.62)",
    "--color-fill-selected": fillSelected,
    "--color-text-on-selected": p.fg,
    "--color-thumb": isLight ? "#FFFFFF" : fillSelected,
    "--color-thumb-edge": isLight ? "rgba(20, 32, 46, 0.12)" : "rgba(230, 237, 245, 0.14)",
    "--color-fill-highlight": fillHighlight,
    "--color-text-on-highlight": p.fg,
    "--color-fill-key-hover": fillKeyHover,
    "--color-fill-danger": isLight ? "#FBE4E4" : "#5F2225",
    "--color-text-on-danger": isLight ? "#991B1B" : "#FEE2E2",
    "--bg-tooltip": card,
    "--color-tooltip-text": p.fg,
    "--color-tooltip-border": border,
    "--accent-blue": p.blueAccent,
    "--accent-green": isLight ? "#16A34A" : "#4ADE80",
    "--accent-green-soft": isLight ? "#E2F7EA" : "#183324",
    "--accent-green-text": isLight ? "#166534" : "#86EFAC",
    "--accent-orange": isLight ? "#D97706" : "#FBBF24",
    "--accent-orange-soft": isLight ? "#FEF3C7" : "#3B2A12",
    "--accent-orange-text": isLight ? "#92400E" : "#FDE68A",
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
    "--logo-signal": p.blueStar,
  };
}

function makeTheme(
  id: string,
  label: string,
  type: "light" | "dark",
  description: string,
  p: RawThemePalette
): BuiltinThemeSpec {
  const tokens = buildOpenAgentdTokens(type, p);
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
    orangeBlend: "#8F4F1A",
    yellowStar: "#7D5914",
    greenStar: "#1D683B",
    tealBlend: "#1A6473",
    blueStar: "#1B5299",
    blueAccent: "#2563EB",
    propBlue: "#2B4F78",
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
    orangeBlend: "#E09F67",
    yellowStar: "#DEC16E",
    greenStar: "#6BC48D",
    tealBlend: "#68BFC4",
    blueStar: "#78ADE8",
    blueAccent: "#3B82F6",
    propBlue: "#94BBE3",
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
    orangeBlend: "#3A5E85",
    yellowStar: "#265278",
    greenStar: "#206678",
    tealBlend: "#2E6FB0",
    blueStar: "#185A9E",
    blueAccent: "#2563EB",
    propBlue: "#304F73",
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
    orangeBlend: "#94B8D8",
    yellowStar: "#A8C7FA",
    greenStar: "#7AC7D4",
    tealBlend: "#88B8E6",
    blueStar: "#9CD2FC",
    blueAccent: "#3B82F6",
    propBlue: "#B0CBE8",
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
    orangeBlend: "#38664A",
    yellowStar: "#23533D",
    greenStar: "#1F6642",
    tealBlend: "#266B5A",
    blueStar: "#14634C",
    blueAccent: "#16A34A",
    propBlue: "#2D523E",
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
    orangeBlend: "#98C9AA",
    yellowStar: "#A6E3BD",
    greenStar: "#74C796",
    tealBlend: "#7EC9B8",
    blueStar: "#94E0B2",
    blueAccent: "#22C55E",
    propBlue: "#B0D9C0",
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
    orangeBlend: "#6B3B52",
    yellowStar: "#752946",
    greenStar: "#6E3550",
    tealBlend: "#7D3C5A",
    blueStar: "#8C2D56",
    blueAccent: "#DB2777",
    propBlue: "#5C3246",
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
    orangeBlend: "#D49AB5",
    yellowStar: "#F2B6D2",
    greenStar: "#D996B8",
    tealBlend: "#CFA0C4",
    blueStar: "#F0A8C8",
    blueAccent: "#DB2777",
    propBlue: "#E0B8CB",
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
    orangeBlend: "#664C22",
    yellowStar: "#754A0E",
    greenStar: "#5E4B24",
    tealBlend: "#6B532A",
    blueStar: "#7A5211",
    blueAccent: "#D97706",
    propBlue: "#544326",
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
    orangeBlend: "#C9AE74",
    yellowStar: "#EDD28E",
    greenStar: "#D4B475",
    tealBlend: "#C7B083",
    blueStar: "#E8C87D",
    blueAccent: "#D97706",
    propBlue: "#DBC8A0",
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
    orangeBlend: "#543D7A",
    yellowStar: "#592E8A",
    greenStar: "#3E3875",
    tealBlend: "#4C3F7D",
    blueStar: "#52328C",
    blueAccent: "#7C3AED",
    propBlue: "#433466",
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
    orangeBlend: "#B5A0DC",
    yellowStar: "#CBB6F8",
    greenStar: "#A599E8",
    tealBlend: "#ACA3DE",
    blueStar: "#C3ADEF",
    blueAccent: "#7C3AED",
    propBlue: "#C6B8E8",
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
