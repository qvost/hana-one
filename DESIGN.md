# Hana One

Hana is a fictional audio studio in Chiba. Its first product is a compact ceramic wireless speaker with a five-petal acoustic grille. The page introduces the object, lets visitors choose a finish and play an original sound sketch, and saves a local shopping bag.

Base palette: petal #f7f1f2, porcelain #fffcfc, plum #35252e, rose #a84f68, dust #78676e, blossom #e8cbd3. Chalk makes the page cooler and lighter. Dusk changes the same system to plum and pink. CSS custom properties also theme every Sakuga component and all artwork.

Manrope carries the wordmark and headings. DM Sans carries the reading and controls. Large type is left aligned, with normal sentence case and short lines. The product's perforated flower silhouette is the main visual gesture.

```text
brand          design / listening / details              bag

Sound, in              large ceramic product
full bloom.            with a petal grille
copy + add to bag       three finish choices

short statement              material explanation

large material closeup        quiet product story

listening room                play / tracks / volume

physical specifications       final purchase action

brand / Chiba                 sound / reduced motion
qvost                         GitHub / Portfolio
```

The initial plan put the speaker in several identical cards. That repeated a generic product template, so the final composition uses one large hero object, one cropped material view, and a full-width listening section. There are no weather readings, simulation controls, decorative counters, repeated label strips, or automatic section reveals.

Motion follows actions. Product tilt and grille petals use separate Sakuga springs. Changing finishes sends a short slash and a small petal gust through the shared effects canvas. Adding to the bag gets the primary Sakuga impact. Audio playback drives a restrained graphic and real elapsed progress. Ambient petals are sparse and scoped to the hero and listening section. Reduced motion settles poses immediately and removes decorative motion. Native scrolling remains intact.

Hover keeps hit regions stationary while inner button visuals follow by a few pixels. Brand flowers turn one petal on a spring. The ceramic image pans and catches light under the pointer, with a separate persistent inspection zoom on click or keyboard activation. The cursor uses the same spring clock: a small ring stretches with velocity, opens into a five-petal outline over artwork, and changes its cue for turn, inspection, playback, and volume. Its short, bounded petal trail stays within the product views. Motion returns from its current value on leave or interruption.

The footer pairs a compact Hana signature with a larger qvost credit and verified GitHub and portfolio links. It uses the current finish's existing palette. Scroll blur is a vanilla TypeScript adaptation inspired by the live [Scroll Blur Footer](https://ui.aryank.space/components/scroll-blur-footer) preview (`reg_scroll-blur-footer`): six progressively masked backdrop layers activate near the footer during scroll and clear at rest. The original registry source was gated and was not imported. Sakuga owns the spring and frame loop; no React or Motion dependency was added. The overlay never captures input, disappears on keyboard focus, and is disabled under reduced motion.
