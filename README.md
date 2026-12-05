# HoloXentiA (HXA)

Nate's own photo editor: a hologram bench, phone-first, built for him alone.

**Designed and directed by Nate. Built by Claude. Nate wrote no code.**

- Open it on the iPhone in Chrome, or add it to the home screen (Share → Add to Home Screen) to run it as an app.
- Tap guide at the top (or hold the X) for the manual: a page per part, and a spot for your notes.

## The folder

| File | What it is |
|---|---|
| `index.html` | the page |
| `css/hxa.css` | the look: lamps, bench, beam rows |
| `js/db.js` | the locked numbers the build reads, the effects and their options |
| `js/terms.js` | every name in the app with its one-line hint |
| `js/gl.js` | the graphics chip: the layer shader, textures |
| `js/fx.js` | the effects: one shader each, run on the finished layers |
| `js/plates.js` | the layers and effects state, loading photos, the colour read from the photo |
| `js/frame.js` | the frame: rotate, flip, straighten, the crop kept inside the picture, the maps between screen and photo |
| `js/adjust.js` | adjust: light and colour, grading, detail, dodge & burn strokes; runs after the layers, before the effects |
| `js/compositor.js` | stacking the layers (blends, opacity, masks), then the effects; the full-size save |
| `js/export.js` | save: the frame, the file, the share sheet |
| `js/light.js` | the layout and the light: beam, backlight, the X |
| `js/beam.js` | the rows in the beam: dials, sliders, hints, lists |
| `js/touch.js` | hands on the photo; the mask, zoom centre and frame lines |
| `js/guide.js` | the manual and the notes spot |
| `js/home.js` | the home scene: the spotlight and the split hologram before a photo |
| `js/app.js` | what happens when he presses something |
| `js/vendor/jpeg-encoder.js` | saves photos bigger than the iPhone canvas limit (BSD licence) |
| `fonts/` | Doto, the dot-light letters (open licence) |
| `db.json` | the full locked record, with rulings and dates |
| `DESIGN.md` | the rules of the look |
| `CHANGELOG.md` | what changed in each build |
| `tools/` | the checks, the settled list, the function list |
