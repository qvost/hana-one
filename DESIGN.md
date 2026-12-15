# Hana One

Hana One is a fictional speaker from Chiba. Visitors can play its five-petal grille before they reach the product details. The price and local demo bag sit at the end of the page.

Instrument Serif sets the large titles. Manrope sets the wordmark and DM Sans sets the instructions and controls. Sakura pairs a cream background with pink ceramic and plum type. Chalk and Dusk change the page, speaker materials and effects palette together. The two painted branches use smaller WebP files on narrow screens.

## Playable speaker

`src/sculpture.ts` builds the speaker geometry and batches repeated parts. `src/viewer.ts` projects three points on the speaker face into an SVG transform. The five interactive SVG petals follow the moving mesh and retain their keyboard focus indicators. Turning the speaker away hides those targets. A number key brings the front back.

`src/product.ts` requests a viewer only when its section is visible and WebGL 2 is available. The viewer skips unchanged frames. The second view separates four parts along the speaker axis. The SVG fallback supports notes, tilt and a closer view.

## Music and motion

`src/melody.ts` maps eight vertical range inputs to pitches in the active track. `src/audio.ts` schedules the instruments with Web Audio. The speaker and listening room share playback state.

`src/garden.ts` draws petals on the shared Sakuga effects canvas. A spring cursor responds to controls, then steps aside for touch, keyboard focus, dialogs and reduced motion. The scroll blur near the footer is a TypeScript adaptation inspired by the [Scroll Blur Footer](https://ui.aryank.space/components/scroll-blur-footer) preview. It clears at rest and on keyboard focus. Reduced motion suppresses decorative effects and settles springs immediately.

## Flower studio

The studio loads within 400 pixels of the viewport. Each of its four tool groups remembers the last selected control. Switching tools removes the previous control and its effects layer. The flower keeps its state in memory.

The flower uses a curved petal mesh with a split tip. Three groups of petals, the filaments and the anthers each draw in one instanced call. Only changes to the shape require new petal transforms. Offscreen rendering stops. Without WebGL 2, the flower uses a canvas illustration with the same controls.
