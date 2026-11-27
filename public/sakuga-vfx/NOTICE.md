# Sakuga VFX vendor notes

Source: https://github.com/finktheartist/sakuga-vfx
Commit: c3dabb173928a3ad2372183103caf2e6f50953d0
License: MIT, included in LICENSE.

The project uses real standalone button, slider, tabs, checkbox, toast, and progress elements. Each ships its upstream embedded core; the first shared core loaded defines window.SakugaFX. Load core.js before the controls.

Local changes:

- The shared core exposes scene(draw), requestRender(), and setReducedMotion(value).
- The host scene paints first on the existing canvas. It shares the clock and effects palette with all controls.
- Hidden tabs stop the clock. Reduced motion settles springs immediately, drops effects, and renders on input, scroll, and resize instead of running continuously.
- Sliders cache their dimensions with ResizeObserver, account for the themed thumb width, and skip idle transform writes.
- Tab indicator widths update only while changing. Settled button transforms skip repeated writes.
- Progress accepts compact, which retains its actual progressbar and accessible value while omitting the oversized cloud drawing. Hana uses it for audio playback position.
- Primary button decorations are skipped under reduced motion. Toasts dismiss using a wall-clock timer when the shared animation clock is stopped, including when reduced motion changes while a toast is open.
- Hollow and dotted lettering, screentone fill, and slider slashes read the shared effect palette so every finish also themes those effects.
- Host CSS and src/sakuga.ts theme and size the actual controls using --sk-* properties, exported parts, and shadow styles. The authored Sakuga effect geometry is preserved.

The shared core is stamped into every component with scripts/vendor-sakuga.mjs. Keep these host integrations when replacing upstream files.
