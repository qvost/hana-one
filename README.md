# Hana One

**[Live Demo → hana-one-blossom.vercel.app](https://hana-one-blossom.vercel.app/)**

A product concept website for **Hana One** — a ceramic wireless speaker with a sakura-patterned grille, built to push smooth, tactile web motion without cluttering the page.

Every button, tab, slider, checkbox, progress bar, and toast is powered by [Sakuga VFX](https://github.com/finktheartist/sakuga-vfx), wired into a shared animation clock alongside custom spring physics, an interactive SVG speaker, and Web Audio synthesis.

## Getting Started

```sh
npm install
npm run dev
```

To check types and build for production:

```sh
npm run build
npm run preview
```

Everything (fonts, SVG artwork, and Sakuga controls) is bundled locally — no API keys or external services needed.

## What's Inside

- **Three Themes, One Transition:** Switch between *Sakura*, *Chalk*, and *Dusk* finishes. The speaker artwork, page palette, and Sakuga `--sk-*` effect colors interpolate together smoothly, even mid-transition.
- **Tactile Product Views:** Hover over the speaker to tilt it and nudge the individual grille petals, or click (and use arrow keys when focused) to rotate it. The ceramic close-up also supports pointer parallax and click/keyboard zoom.
- **Custom Spring Cursor:** Stretches with velocity, blooms into a five-petal flower over artwork, and adapts to context (turn, zoom, play/pause, volume). Automatically steps aside for touch, keyboard navigation, dialogs, and reduced motion.
- **Synthesized Listening Sketches:** Three original Web Audio tracks with working play/pause, volume, track switching, and progress.
- **Local Demo Bag:** Add different finishes, tweak quantities, and persist state in `localStorage` (with an in-memory fallback).
- **Accessible Motion:** Respects `prefers-reduced-motion` and includes toggles in the footer for reduced motion and optional UI chimes.

## Project Layout

- `index.html` — Page structure and copy
- `src/main.ts` — App wiring, playback, bag state, and lifecycle
- `src/theme.ts` — Palette interpolation and `--sk-*` CSS variables
- `src/product.ts` & `src/art/speaker.svg` — Interactive speaker SVG, tilt/turn, and petal springs
- `src/scene.ts` — Ambient hero petals and listening visuals
- `src/audio.ts` — Web Audio note scheduler and UI chimes
- `src/cursor.ts`, `src/hover.ts`, `src/footer.ts` — Spring cursor, magnetic controls, and footer scroll blur
- `src/sakuga.ts` & `public/sakuga-vfx/` — Vendored Sakuga VFX components and typed helpers

> Note: Hana is a fictional audio studio concept — pricing, specs, and the shopping bag are just for the interactive demo.
