# HXA · next

- **α0.6, retouch:** reshape, smooth, blemish fix, stamp. Its own handoff exists. A painted step is a path now, so many of them cost nothing to keep.
- **α0.7:** effect groups, looks, then REAL LUX (written out below). **α0.8:** video.
- **The address for reports:** put it in `tell` in js/db.js; send to Nate appears by itself on the notes page.
- **Opening with no network:** a small helper file (a service worker) would keep HXA itself on the phone. Its own pass: it changes how a new version reaches the phone.
- **Undo does not cover layers** (adding, moving, blending, removing). The guide says so.
- **Centres and ovals by keyboard:** they move by finger or mouse only.
- **Undo works the list out again:** 0.6 to 0.8 s at 40 steps on the test machine. An apply no longer does.
- **Finer numbers through the chain:** 256 levels a colour are enough so far (within 1 of 255 after two stops down and up). Look again if a sky shows bands.

## REAL LUX: the bench's own finish (α0.7, last in that version)

**What it is.** REAL LUX is the finish of the whole app: the atmosphere, not minimalism and not one spark on a still
page. Every app has its own version, never another app's skin. Five things make it:

1. **Depth in the field.** The background runs in a gradient with a direction. Never one flat fill, never neutral.
2. **Lines that flow.** A line changes colour along its length. Never one flat stroke.
3. **Shiny but matte.** A matte body with fine grain and one satin catch on the edge that faces the light.
4. **Type that sits right.** Few sizes, used the same way everywhere, even spacing, numbers that line up.
5. **Alive as a whole, even when still.** The surface does it. Nothing new moves at rest.

It is earned: the app does what it says first, so this comes last in its version and one finish covers everything new.

**HXA's version: smoked glass, lit by the photo.** The room is dark and close, and the photo is its only light.

- **Where it may live:** the deck and its glass, the X row, the top bar, the guide, the save screen. Never on the photo,
  never round it.
- **Depth:** the glass deepens from its lit top edge down to the X. The bench under the X row holds a pool of the photo's
  colour that fades into black.
- **Lines:** read two colours from each photo, its light and its deep tone, where today there is one. Every line runs from
  one to the other: the beam's two edges, the slider track, the picks' edges, the crop and mask dashes.
- **Shiny but matte:** matte smoked glass, fine grain, one satin sheen along the top edge where the photo's light lands.
  The slider's knob is a small lit bead with a matte cap.
- **Type:** Doto stays. Three sizes used the same way everywhere, even spacing, numbers that line up.
- **Alive:** the whole bench changes with every photo. The home stays the only place that moves by itself.

**Holds:** the photo's pixels identical with the deck up or down; pitch black round the photo; the glass at its settled
darkness (38 to 74 %); unlit letters read at 4.5 to 1 against both colours on every kit photo.

**What proves it.** A still of every screen next to the version before, at real size on PC and phone. Turned to greyscale,
every plate and the field still show depth. No structural line of one flat colour is left (counted in the stylesheet and
the drawing code). Nothing new runs at rest. The app's own contrast, light and layout checks still pass. Put beside the
other apps, nobody would call it the same skin. The rules that come out of it go into DESIGN.md, each with its check.
