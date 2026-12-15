# Hana One

[Play Hana One](https://hana-one-blossom.vercel.app/)

Hana One is a fictional ceramic speaker you can play in the browser. Tap or slide across its five petals, or press 1 through 5. Use **Hold to bloom** for a five-note run and a burst of cherry blossoms.

- Drag the speaker to rotate it. With the speaker focused, use the left and right arrow keys to turn it and Home to face forward. Try the Sakura, Chalk and Dusk finishes.
- In the listening room, drag the eight blossoms up or down to edit your melody. Each track keeps its own edits until you reload. Adjust the tempo and volume or reset the notes.
- Choose **Take it apart** to separate the ceramic face, driver, copper coil and shell. Drag the speaker to see how they fit.
- In the flower studio, try the 21 tools under Shape, Motion, Color and Play. Rotate the blossom, fold the petals, change the light or enter four digits to grow another flower. Wishes stay on the page. File colors use only the file name.

Sound starts after an interaction. The footer has settings for interface sounds and reduced motion. The demo bag saves quantities locally and has no checkout.

## Development

```sh
npm ci
npm run dev
```

Run `npm run build` for the TypeScript check and production build, then `npm run preview` to serve the result. The site uses Vite, TypeScript, Web Audio and Three.js. Fonts, artwork and [Sakuga VFX controls](public/sakuga-vfx/NOTICE.md) ship with the site.

See [DESIGN.md](DESIGN.md) for the rendering and interaction details.
