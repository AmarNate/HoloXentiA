# HoloXentiA (HXA)

Nate's own photo editor: a hologram bench, phone-first, built for him alone.

**Designed and directed by Nate. Built by Claude. Nate wrote no code.**

- Open it on the iPhone in Chrome, or add it to the home screen (Share → Add to Home Screen) to run it as an app.
- Hold the X for the guide.

## The folder

| File | What it is |
|---|---|
| `index.html` | the page |
| `css/hxa.css` | the look: lamps, bench, beam rows |
| `js/db.js` | the locked numbers the build reads |
| `js/gl.js` | the graphics chip: shaders, textures |
| `js/plates.js` | the plates, loading photos, the colour read from the photo |
| `js/compositor.js` | stacking the plates: blends, opacity, shutter |
| `js/export.js` | save: the frame, the file, the share sheet |
| `js/light.js` | the layout and the light: beam, backlight, the X |
| `js/beam.js` | the rows in the beam |
| `js/touch.js` | hands on the photo; the shutter and frame lines |
| `js/guide.js` | the guide and the notes spot |
| `js/app.js` | what happens when he presses something |
| `js/vendor/jpeg-encoder.js` | saves photos bigger than the iPhone canvas limit (BSD licence) |
| `fonts/` | Doto, the dot-light letters (open licence) |
| `db.json` | the full locked record, with rulings and dates |
| `DESIGN.md` | the rules of the look |
| `CHANGELOG.md` | what changed in each build |
| `tools/` | the checks, the settled list, the function list |
