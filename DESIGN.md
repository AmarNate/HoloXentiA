# HXA · DESIGN.md

The rules of HoloXentiA's look, born from what HXA is, not from a stock editor. Traditional techniques were used as tools to make these rules, never as the rules themselves.

## What HXA is

A hologram bench. The X at the bottom is an emitter; it throws a beam up, and the beam lifts the photo as a plate of light. Every tool lives in the beam, between the X and the photo. The wild part of the look is how the light behaves, never decoration piled round the photo.

## The photo owns the screen

- **Whole, always.** Any ratio, contained, never cropped. It stands on the plate's bottom edge.
- **Never dimmed, never covered.** No tool box, no fill, no glow sits on the photo. Overlays on it are lines only: the shutter's dashes, the save frame's dashes.
- **About 65% of the height**, the beam and the X in the rest.

## Measured from the X

Everything hangs off the X, so the layout holds on both iPhone renderings (Chrome and the home-screen app):

| What | Where |
|---|---|
| the X | 58 px up from the bottom (more if the phone's safe area asks) |
| the plate's bottom edge | 260 px above the X |
| the params row | 22 px under the plate (its centre) |
| the slider | 56 px under the plate |
| the value line | 68 px under the plate |
| the side rows | 62, 106, 150, 194 px under the plate; each row's node sits on the beam edge at its centre |
| the plates glyph | 71 px left of the X |

## The light

- **The beam is two thin edge lines only.** Brightest at the X, fading as it climbs, bright again where it meets the plate. Its shine falls *outside* the triangle; inside stays dark, so nothing glows behind the sliders.
- **The plate floats on its own light.** A backlight spills round its edges and a lit seam runs along its bottom, brightest where the beam lands. The photo's pixels are never touched.
- **The X is the squint-frame emitter:** four tapered funnels of light from one white root, fine strings bending between the arms, seated in a socket with a pool of light on the bench.
- **One idle spark** climbs the left edge from the X to the plate.
- **The beam flickers into place** when the tools bloom.
- The field is blue-black, with a soft lash-shadow vignette at the screen's edges (never over the photo).

## The colour follows the photo

The beam, its shine and every letter take their colour from the brightest tenth of the base photo. A colourless photo gives the cool baby-blue beam (143, 214, 255).

## Letters are lights

- **The face is Doto 900**, a dot-matrix letter made of little lamps (open licence, bundled, works offline).
- **Lit** (in use): a pale core in the photo's colour with a bloom around it.
- **Off** (not in use): the same lamps switched off. They keep the colour, just dark, with no glow. Never black, white or grey. Every off colour is lifted until it reads at 4.5:1 or more against the field (checked on every kit photo by `tools/colour_check.js`).
- Sentence case, no labels added for decoration. A plate's blend word sits under its name in smaller lamps.

## Touch

- A control that looks touchable is touchable; anything not touchable is plain lamp text.
- Hold (450 ms) is the second action: hold the X for the guide, hold a plate for up/down/hide/remove, hold the shutter to remove it.
- Drag on the photo moves what is selected; pinch sizes a plate.

## What each rule is checked by

| Rule | Check |
|---|---|
| photo never dimmed | `tools/check.js`: photo pixels identical with the tools open and closed |
| nothing covers the photo | `tools/check.js`: no control box intersects the photo |
| off lamps read | `tools/colour_check.js`: 4.5:1 or more on all 40 kit photos |
| every control works | `tools/check.js`: the function list, each result proven |
