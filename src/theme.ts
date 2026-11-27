import type { AppState, Edition } from "./state";
import { editions } from "./state";
import type { SakugaFX } from "./sakuga";
type RGB = [number, number, number];
const palettes = {
  sakura: {
    bg: "#f7f1f2",
    card: "#fffcfc",
    ink: "#35252e",
    muted: "#78676e",
    line: "#e5d8dc",
    accent: "#a84f68",
    pink: "#d28b9e",
    soft: "#efdee3",
    stage: "#edd8df",
  },
  chalk: {
    bg: "#f5f5f3",
    card: "#ffffff",
    ink: "#333333",
    muted: "#6e6d6b",
    line: "#deded9",
    accent: "#945469",
    pink: "#c991a5",
    soft: "#eae5e6",
    stage: "#e5e5df",
  },
  dusk: {
    bg: "#302630",
    card: "#3b303b",
    ink: "#f8edf1",
    muted: "#c1aeb9",
    line: "#574552",
    accent: "#edb1c5",
    pink: "#d38da9",
    soft: "#503b4a",
    stage: "#493544",
  },
} satisfies Record<Edition, Record<string, string>>;
type Key = keyof typeof palettes.sakura;
const keys: Key[] = [
  "bg",
  "card",
  "ink",
  "muted",
  "line",
  "accent",
  "pink",
  "soft",
  "stage",
];
const rgb = (hex: string): RGB => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
const css = (value: RGB) => `rgb(${value.map(Math.round).join(" ")})`;
export function createTheme(state: AppState, fx: SakugaFX) {
  let last: Edition | null = null,
    blending = true;
  const current: Record<Key, RGB> = {
    bg: rgb(palettes.sakura.bg),
    card: rgb(palettes.sakura.card),
    ink: rgb(palettes.sakura.ink),
    muted: rgb(palettes.sakura.muted),
    line: rgb(palettes.sakura.line),
    accent: rgb(palettes.sakura.accent),
    pink: rgb(palettes.sakura.pink),
    soft: rgb(palettes.sakura.soft),
    stage: rgb(palettes.sakura.stage),
  };
  function update(dt: number) {
    if (state.edition !== last) {
      last = state.edition;
      blending = true;
      document.body.dataset.edition = last;
      const finish = editions[last];
      for (const key of [
        "light",
        "body",
        "shade",
        "grille",
        "led",
      ] satisfies (keyof typeof finish)[])
        document.documentElement.style.setProperty(
          `--ceramic-${key}`,
          finish[key],
        );
    }
    if (!blending) return;
    let distance = 0;
    const amount = state.reduced ? 1 : 1 - Math.exp(-dt * 9);
    for (const key of keys) {
      const target = rgb(palettes[state.edition][key]);
      for (let i = 0; i < 3; i++) {
        current[key][i] += (target[i] - current[key][i]) * amount;
        distance += Math.abs(target[i] - current[key][i]);
      }
      document.documentElement.style.setProperty(`--${key}`, css(current[key]));
    }
    fx.P.fill = css(current.card);
    fx.P.shade = css(current.soft);
    fx.P.line = css(current.accent);
    fx.P.accent = css(current.pink);
    fx.P.ink = css(current.ink);
    fx.P.sfx = [css(current.ink), css(current.card)];
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", css(current.bg));
    if (distance < 0.2) blending = false;
  }
  return { update };
}
