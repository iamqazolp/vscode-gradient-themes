/**
 * Builds standalone CSS snippets and OpenAgentd token blocks from any
 * Gradient Themes state — used both for CSS export and Studio previews.
 */

import {
  DEFAULT_ANGLES,
  rgba,
  rgbToHex,
  toReadableSyntaxRgb,
  type GradientAngles,
  type RgbTuple,
} from "./palettes.ts";
import { BUILTIN_THEMES, type BuiltinThemeSpec } from "./themes.ts";

export interface ExportableGradientState {
  themeId: string;
  overlayEnabled: boolean;
  paletteName: string;
  stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple];
  angles: GradientAngles;
  intensity: number;
  seamless: boolean;
  syntaxMode: "semantic" | "palette";
}

export function buildMeshCss(
  stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
  angles: GradientAngles,
  intensity: number
): string {
  const k = Math.max(0.2, Math.min(3.0, intensity));
  const a = angles || DEFAULT_ANGLES;
  const [c1, c2, c3, c4] = stops;
  const base = `linear-gradient(${a.base}deg, ${rgba(c1, 0.14 * k)} 0%, ${rgba(c2, 0.11 * k)} 33%, ${rgba(c3, 0.11 * k)} 66%, ${rgba(c4, 0.16 * k)} 100%)`;
  return [
    `radial-gradient(ellipse 75% 55% at 15% 15%, ${rgba(c1, 0.18 * k)} 0%, transparent 70%)`,
    `radial-gradient(ellipse 65% 75% at 85% 25%, ${rgba(c2, 0.18 * k)} 0%, transparent 72%)`,
    `radial-gradient(ellipse 75% 60% at 25% 85%, ${rgba(c3, 0.18 * k)} 0%, transparent 72%)`,
    `radial-gradient(ellipse 70% 70% at 85% 85%, ${rgba(c4, 0.22 * k)} 0%, transparent 75%)`,
    base,
  ].join(", ");
}

export function buildBarCss(
  stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
  angles: GradientAngles,
  intensity: number
): string {
  const k = Math.max(0.2, Math.min(3.0, intensity));
  const [c1, c2, c3, c4] = stops;
  return `linear-gradient(${(angles || DEFAULT_ANGLES).bar}deg, ${rgba(c1, 0.2 * k)} 0%, ${rgba(c2, 0.15 * k)} 33%, ${rgba(c3, 0.15 * k)} 66%, ${rgba(c4, 0.22 * k)} 100%)`;
}

export function buildSelectionCss(
  stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple],
  intensity: number
): string {
  const k = Math.max(0.2, Math.min(3.0, intensity));
  const [c1, c2, c3, c4] = stops;
  return `linear-gradient(90deg, ${rgba(c1, 0.3 * k)} 0%, ${rgba(c2, 0.25 * k)} 33%, ${rgba(c3, 0.25 * k)} 66%, ${rgba(c4, 0.32 * k)} 100%)`;
}

export function buildBorderCss(stops: [RgbTuple, RgbTuple, RgbTuple, RgbTuple]): string {
  return `linear-gradient(90deg, ${stops.map(rgbToHex).join(", ")})`;
}

export function exportOpenAgentdCss(state: ExportableGradientState): string {
  const theme: BuiltinThemeSpec =
    BUILTIN_THEMES.find((t) => t.id === state.themeId) ?? BUILTIN_THEMES[0];
  const isDark = theme.appearance === "dark";
  const syn = state.stops.map((s) => rgbToHex(toReadableSyntaxRgb(s, isDark)));
  const lines: string[] = [
    `/* OpenAgentd Gradient Themes — ${theme.label} + ${state.paletteName} */`,
    `:root {`,
  ];

  for (const [key, val] of Object.entries(theme.tokens)) {
    lines.push(`  ${key}: ${val};`);
  }

  if (state.overlayEnabled) {
    lines.push(`  --g-workbench-mesh: ${buildMeshCss(state.stops, state.angles, state.intensity)};`);
    lines.push(`  --g-bar: ${buildBarCss(state.stops, state.angles, state.intensity)};`);
    lines.push(`  --g-selection: ${buildSelectionCss(state.stops, state.intensity)};`);
    lines.push(`  --g-border: ${buildBorderCss(state.stops)};`);
    if (state.syntaxMode === "palette") {
      lines.push(`  --color-syn-keyword: ${syn[0]};`);
      lines.push(`  --color-syn-type: ${syn[1]};`);
      lines.push(`  --color-syn-string: ${syn[2]};`);
      lines.push(`  --color-syn-function: ${syn[3]};`);
      lines.push(`  --color-syn-number: ${syn[0]};`);
      lines.push(`  --color-syn-operator: ${syn[1]};`);
    }
  }
  lines.push(`}`);
  return lines.join("\n");
}
