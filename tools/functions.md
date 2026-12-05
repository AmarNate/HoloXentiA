# HXA · function list (α0.4, 5 Dec 2026, test machine: Chromium, 402x874 at 3x, touch, software graphics)

| # | What he presses | What it should do | Proof | Result |
|---|---|---|---|---|
| 1 | empty bench | shows tap the X, no plate | text visible | PASS |
| 2 | the home scene | a spotlight onto the split hologram, before a photo | 221969 lit samples | PASS |
| 3 | X tap, no photo: photo picker | opens the iPhone photo picker | picker is the phone's own | NEEDS HIS HANDS |
| 4 | load base photo | the photo, whole, on the plate | canvas 1122x1995 ratio 0.562 vs photo 0.563, mean 24.4 | PASS |
| 5 | a photo lands | the home scene goes, the photo on black | home hidden true | PASS |
| 6 | + layer (two at once) | adds both on top, screen | 3 plates, picture moved 22.3, mean 24.4 -> 35.5 | PASS |
| 7 | screen drops black | black around particles vanishes | corner pixel 16,16,16 | PASS |
| 8 | frame time, 3 plates, slider moving | under 35.7 ms (28 fps) on the phone | test machine (software graphics): median 130.9 ms, worst 134.8 ms; phone reads its own in the guide | NEEDS HIS HANDS |
| 9 | back to screen | the same picture as before | diff 0.00 | PASS |
| 10 | blend dial: tap a neighbour | that blend is chosen and moves to the middle | colour dodge | PASS |
| 11 | blend dial: swipe right | turns back towards the darker blends | screen | PASS |
| 12 | blend dial: the chosen blend | lit, centred | screen | PASS |
| 13 | opacity slider | plate fades, value follows | value opacity 20 %, picture moved 2.8 | PASS |
| 14 | tap a layer name | selects it | selected index 1 | PASS |
| 15 | hold a layer name | up / down and rename | up / down | PASS |
| 16 | hide (right side) | layer disappears from the picture | moved 18.7 | PASS |
| 17 | show | layer comes back | diff to before hide 0.00 | PASS |
| 18 | up | layer moves up the stack | photo,layer 3,layer 2 | PASS |
| 19 | down | layer moves down the stack | photo,layer 2,layer 3 | PASS |
| 20 | rename | the layer takes the new name | tendrils | PASS |
| 21 | drag on photo (layer selected) | moves that layer | move 0.107,0.045, picture moved 1.4 | PASS |
| 22 | pinch on photo (layer selected) | sizes that layer | scale 3.00 | PASS |
| 23 | hold the photo (bottom layer) | up only; no hide (the frame cannot be hidden or moved down) | up, hide rows 0 | PASS |
| 24 | a moved layer moved down to the bottom | it frames the photo: drawn unmoved and unsized | {"place":[1,1,0,0]} | PASS |
| 25 | base swap and back | the picture returns to what it was | diff 0.00 | PASS |
| 26 | graphics dropped and restored | the layers come back without a reload | plates 3, diff to just before the drop 0.00 | PASS |
| 27 | mask on a layer (first time) | adds an oval mask, shows it as dashed lines | mode mask, 2 lines, picture moved 3.0 | PASS |
| 28 | invert | the layer shows outside the oval instead | moved 2.9 | PASS |
| 29 | feather slider | edge softens, value in px | 180 px, 12159 pixels changed | PASS |
| 30 | size (dial) and its slider | oval grows or shrinks, value in % | 32 %, 13359 pixels changed | PASS |
| 31 | drag on photo (mask open) | moves the oval | centre 0.50,0.47 -> 0.42,0.53 | PASS |
| 32 | mask on / off | off: the layer shows everywhere, the oval kept; on: back as it was | off changed 11139 px ("mask off: layer 3 shows everywhere"), on again differs by 0 px | PASS |
| 33 | hold to compare | held: the picture without the mask; let go: with it again | held matches mask-off true, released matches mask-on true | PASS |
| 34 | the mask says what it is on | the hint names the layer and inside / outside | "layer 3 shows only outside the oval" | PASS |
| 35 | apply (mask open) | back to the layer, the mask stays | mode layers | PASS |
| 36 | cancel (mask open) | the mask goes back exactly as it was, and so does the picture | mask same true, picture differs by 0 px, mode layers | PASS |
| 37 | remove mask | asks once more, then removes it; picture as before | asked 1, mask null, diff to before 0.00 | PASS |
| 38 | effects (none yet) | says so: pick an effect | pick an effect | PASS |
| 39 | the picks | every effect as its own preview of the picture with it | 15 picks, 15 different previews (fingerprint fixed, re-read) | PASS |
| 40 | tap each pick, then cancel | the effect is tried on the picture (defaults, % of pixels); cancel puts the picture back exactly | rgbsplit 60.0%, glow 36.5%, zoom 50.6%, motion 69.0%, fade 91.2%, vibrance 15.0%, sharpen 3.6%, halation 62.6%, grain 59.7%, leak 70.1%, bokeh 69.9%, vignette 56.0%, mono 92.7%, rays 35.8%, glitch 49.5%; after cancels 0 px differ, 0 in the stack | PASS |
| 41 | leave while trying | the trial is thrown away (only apply keeps it) | 0 in the stack, trial null | PASS |
| 42 | apply | the tried effect joins the stack with its number | 1 in the stack, number 1 | PASS |
| 43 | an effect option (glow range) on the dial + slider | the value and the picture follow | 353°, moved 0.9 | PASS |
| 44 | hide an effect | the picture as without it | diff to no effects 0.00 | PASS |
| 45 | zoom blur: drag on the photo | moves the centre (a ring shows it) | ring 1, 0.50,0.45 -> 0.61,0.39 | PASS |
| 46 | hold an effect, earlier | it runs earlier | zoom,glow | PASS |
| 47 | earlier at the start of the list, then tap it | nothing moves, the tap leaves the menu (its slider is back) | sliders 1 | PASS |
| 48 | mask on an effect | the effect shows only inside the oval | mask/effect, moved 4.9 | PASS |
| 49 | effects in the saved file | the full-size render carries the effects | mean red 43.3 with / without 41.7 | PASS |
| 50 | the saved file matches the screen | same picture, same way up, effects and masks where they were | mean difference 0.95 (turned over it would be 39.1) | PASS |
| 51 | draw time with glow + zoom blur | his phone: 28 fps or more, read in the guide | test machine (software graphics) 755 ms | NEEDS HIS HANDS |
| 52 | every word whole, every hint inside the beam | no word cut off, no hint past the beam edges | layers #0, effects #0, mask #0, save #0 | PASS |
| 53 | X tap (photo loaded) | closes the beam; the photo does not change | 0 rows left, photo diff 0.00 | PASS |
| 54 | the four sections around the X | each opens its section, its word lit | adjust: adjust/adjust, looks: looks/looks, effects: effects/effects, layers: layers/layers | PASS |
| 55 | swipe the deck down, then up from the X | down: the deck, its glass and its light go back into the X, nothing over the photo; up: it comes back | down closed/0 controls, up layers | PASS |
| 56 | the deck holds every control | nothing above the deck: the rest of the photo stays clear | 0 above the deck | PASS |
| 57 | the deck is light only | drawn as screen over the photo: it can add light, never dim | screen | PASS |
| 58 | photo never dimmed | photo pixels identical with tools open and closed | diff 0.000 (canvas at 14,86,374,665) | PASS |
| 59 | H · X · A | a faint H and A either side of the X, in the gaps with room, never lit, not a control | HA, room H 20/19 px, A 19/16 px, touch none/none | PASS |
| 60 | the icon | its hologram (H · X · A) in the middle of the square | centre 49.6 %, 49.9 % (13461 lit pixels) | PASS |
| 61 | save | opens save in the beam, post guide on the photo | 1 guide, readout "1206 × 1508 · jpeg" | PASS |
| 62 | story / original | story 9:16, original the photo's own ratio, no guide on original | story "1206 × 2144 · jpeg", original "1206 × 2144 · jpeg", guide 0 | PASS |
| 63 | drag the frame guide | moves where the post frame sits | y 0.148 -> 0.239 (x 0.000 -> 0.000) | PASS |
| 64 | change the ratio while a save is being made | refused until the file is made | ratio stayed post | PASS |
| 65 | save: camera roll | a JPEG 1206 x 1508 with the stack in it | file 1206 x 1508, 38 KB | PASS |
| 66 | save: instagram | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 30 KB | PASS |
| 67 | share sheet | opens the iPhone share sheet (Save Image, Instagram) | the test browser has no share sheet; it downloads instead | NEEDS HIS HANDS |
| 68 | adjust | opens on a row of light · colour · detail · frame, light lit, its dial under it | light · colour · detail · frame (lit light) | PASS |
| 69 | blend hints and adjust hints apart | colour and saturation keep their blend hints in layers; adjust has its own | takes this layer's colour | takes how vivid this layer is | more or less colour everywhere | PASS |
| 70 | every adjust slider (light, colour, detail) | each changes the picture, live, nothing to apply | exposure 100.0%, contrast 90.3%, highlights 3.3%, shadows 86.8%, whites 0.4%, blacks 72.1%, warmth 90.1%, tint 83.7%, saturation 88.2%, clarity 75.1%, texture 45.0%, dehaze 77.6%, noise 64.0% | PASS |
| 71 | a dot on what was changed | every option moved wears a dot on the dial | 6 dotted on light (6 moved) | PASS |
| 72 | reset | puts the option in use back | exposure 2.7 -> 0 | PASS |
| 73 | hold to compare | the picture without adjust while held, back when let go | held vs no adjust 0.00, released matches true | PASS |
| 74 | grading: shadows / midtones / highlights, colour, how much | each tone takes its own colour; both sliders change the picture | shadows: amount 32.1%, colour 44.8%; midtones: amount 72.2%, colour 61.0%; highlights: amount 0.9%, colour 0.3% | PASS |
| 75 | reset all | asks once more, then puts light, colour and detail back | asked 1, idle true, picture vs start 0.00 | PASS |
| 76 | dodge & burn: the photo above the deck | the whole photo stands above the deck, every corner reachable | photo bottom 568, deck top 580 | PASS |
| 77 | dodge: paint on the photo | paints light on where the finger goes; the dashed ring is the brush | there 89.9 -> 112.7, ring shown 1 | PASS |
| 78 | burn | paints light off where the finger goes | there 38.6 -> 32.0 | PASS |
| 79 | erase | rubs out what was painted | there 112.7 -> 97.8 (unpainted 89.9) | PASS |
| 80 | size / strength | switch what the slider moves | strength 30 % -> strength 90 %; size 64 px -> size 38 px | PASS |
| 81 | clear | asks once more, then every stroke is gone | no strokes true, picture vs unpainted 0.00 | PASS |
| 82 | frame | the whole photo above the deck, the crop dashed on it with a thirds grid | photo bottom 568 / deck 580, crop lines 1, shape 0.562 vs 0.563 | PASS |
| 83 | crop shape: 1:1 | the crop becomes square | 1206 × 1206 | PASS |
| 84 | crop shape: free / original / 4:5 / 9:16 | each sets its shape (free and original start as the photo) | free 0.563, original 0.563, 4:5 0.800, 9:16 0.563 | PASS |
| 85 | drag a crop corner, then its middle | the corner sizes the crop from the opposite corner; the middle moves it | w 1.00 -> 0.86, x 0.137 -> 0.069 | PASS |
| 86 | straighten | levels the photo; the crop zooms in so no black corner shows | angle 10.8°, crop holds only picture true, crop width 0.760, 76% of pixels moved | PASS |
| 87 | straighten back to level | the crop grows back to the whole photo | angle 0°, crop 1.000 × 1.000 | PASS |
| 88 | rotate ↻ | a quarter turn: the photo stands on its side | shape 0.563 -> 1.778, turn 1 | PASS |
| 89 | flip a levelled photo | the mirror keeps it level: the level turns the other way | 10.8° -> -10.8° | PASS |
| 90 | flip ⇋ | mirrors it left to right | mirrored true, 78% of pixels moved | PASS |
| 91 | leave the frame | the crop is what shows | shown 1.778, crop 1.778 | PASS |
| 92 | the saved file matches the screen (frame + adjust) | cropped, levelled, turned, mirrored and adjusted the same, same way up | mean difference 0.72 (turned over 42.3) | PASS |
| 93 | save after framing | the save starts from the framed picture (its post / story guide sits on the crop) | post 734 × 917 from a 1630 × 917 crop | PASS |
| 94 | reset frame | asks once more, then the photo as it came | as it came true | PASS |
| 95 | adjust reads whole | every word whole, every hint inside the beam, every control inside the deck, in every adjust state | 20 states clean | PASS |
| 96 | looks | a pick for every look (your photo with it), + save yours at the end | neon, film, silver, dusk, mono, THEE, + save yours; 6 distinct previews | PASS |
| 97 | tap a look | tried on the picture; apply and cancel right there | picture moved 23.1; apply neon · cancel | PASS |
| 98 | strength | turns the look down to nothing and back up | 0 % vs before 0.00, 100 % vs before 22.9 | PASS |
| 99 | tap another look | the trial swaps to it | apply mono, picture moved 48.2 | PASS |
| 100 | cancel | everything back exactly as it was | picture same true, settings same true | PASS |
| 101 | leave while trying | the look is thrown away | trial null, picture same true | PASS |
| 102 | apply | keeps the look: its adjust and its effects | effects rgbsplit, contrast 12, trial null | PASS |
| 103 | + save yours | what you have now becomes a look of your own, first on the strip, kept on this phone | yours 1 (kept), first pick yours 1, "saved as yours 1" | PASS |
| 104 | rename one of yours | names it | mine | PASS |
| 105 | yours stay on this phone | saved in this browser, read back when HXA opens | stored: mine | PASS |
| 106 | hold one of yours: remove | hold shows rename and remove; remove asks once more | rename · remove; 0 left | PASS |
| 107 | looks reads whole | every word whole, every hint inside, every control inside the deck | 3 states clean | PASS |
| 108 | a wide photo (16:9) | sits in the middle of the room, whole, with the deck clear of it (or nearly) | layers 0% under the deck, effects 0% under the deck, adjust 0% under the deck, looks 0% under the deck | PASS |
| 109 | every option of the eight new effects | each slider changes the picture (share of pixels changed between its low and high end) | halation.amount 24.1%, halation.size 30.1%, halation.threshold 32.3%, grain.amount 84.0%, grain.size 68.9%, grain.colour 99.5%, leak.colour 80.5%, leak.edge 98.0%, leak.spread 99.4%, leak.strength 71.5%, bokeh.blur 66.1%, bokeh.discs 8.7%, vignette.amount 75.9%, vignette.size 99.0%, vignette.soft 74.1%, mono.amount 98.3%, mono.contrast 99.4%, mono.tint 100.0%, mono.tone 100.0%, rays.length 61.5%, rays.strength 34.6%, rays.threshold 37.9%, rays.colour 37.3%, glitch.bands 28.0%, glitch.shift 19.0%, glitch.tears 55.0%, glitch.scanlines 67.8% | PASS |
| 110 | glitch: reroll | a new random glitch, the same settings | seed 1504 -> 7779, 16% of pixels moved | PASS |
| 111 | bokeh: the oval stays sharp | opens with its mask on and inverted | mask [true,true]; row apply bokeh · cancel | PASS |
| 112 | vignette / light rays: drag the centre | a ring on the photo; dragging it moves the effect | vignette: ring 1, centre 0.50,0.50 -> 0.63,0.44, 54% moved; rays: ring 1, centre 0.50,0.45 -> 0.63,0.39, 27% moved | PASS |
| 113 | the saved file matches the screen (glitch, grain, halation, vignette) | the same picture, the same way up, the same glitch roll | mean difference 0.42 (turned over 21.9) | PASS |
| 114 | the new effects read whole | every word whole, every hint inside, every control inside the deck | 8 states clean | PASS |
| 115 | hold X | opens the guide at its page list | guide true, 30 pages | PASS |
| 116 | a guide page | what it is, how to use it, why it is here | zoom blur: what it is / how to use it / why it is here | PASS |
| 117 | next page | the next part | motion blur | PASS |
| 118 | notes | kept on the phone | stored "test note" | PASS |
| 119 | copy notes | notes on the clipboard | clipboard "test note" | PASS |
| 120 | close guide | back to the bench |  | PASS |
| 121 | guide (top of the screen) | opens the guide too | guide true | PASS |
| 122 | back (save open) | closes the beam | mode closed | PASS |
| 123 | back twice (all closed) | start over?, then an empty bench | "start over?", 0 plates, empty true | PASS |
| 124 | all 17 blends (two colour photos) | each draws its own picture | all distinct | PASS |
| 125 | save past the canvas limit (24 MP) | full size through the bundled encoder | 6000 x 4000 in 2.4 s on the test machine | PASS |
| 126 | phone turned sideways | asks to turn it upright | note shown true | PASS |
| 127 | page errors | zero | none | PASS |

Totals: 123 PASS · 0 FAIL · 4 NEEDS HIS HANDS (two lines re-read after the check itself was fixed; the app unchanged)

Also run: | 9 | the icon | its hologram (H · X · A) in the middle of the square | centre 49.6 %, 49.9 % (13461 lit pixels) | PASS |
