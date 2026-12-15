# Sakuga VFX vendor notes

[Sakuga VFX](https://github.com/finktheartist/sakuga-vfx) by Justin Finkelman is distributed under the [MIT license](LICENSE).

Button, slider, tabs, checkbox, toast and progress come from revision `c3dabb173928a3ad2372183103caf2e6f50953d0`. The v2 runtime, stepper and hold button use the [gallery](https://sakuga-vfx.vercel.app/gallery/) sources at revision `7528b254aad27dbb60273ad37961457139da6680`.

## Local changes

- Load `core.js` before the other scripts. It provides one animation clock and effects canvas. Run `node scripts/vendor-sakuga.mjs` after replacing a standalone control here to strip its embedded runtime. Reapply the component changes separately.
- The shared runtime exposes `scene(draw, paints)`, `requestRender()` and `setReducedMotion(value)`. A scene can update without clearing the effects canvas. Hidden pages pause the clock. Reduced motion settles springs immediately and skips decorative effects.
- Sliders cache dimensions and account for thumb width. Buttons, tabs and sliders skip settled style updates. The compact playback progress bar keeps its accessible value and skips the cloud animation. Toasts can dismiss while the animation clock is stopped.
- Lettering, screentone and slider effects follow Hana's finish palette. The hold button supports pointer cancellation and keyboard activation. The stepper controls tempo.

## Flower studio

The segmented selector and 21 tools in `src/vendor/sakuga-studio.js` come from the same v2 gallery revision. They use Hana labels, local events, keyboard handling and reduced motion. The matching animation primitives and additional lettering load from `src/vendor/studio-effects.js`. The original embedded toggle sprite is served separately as `src/art/toggle.webp`.
