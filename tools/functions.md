# HXA · function list (α0.4.1, 7 Dec 2026, test machine: Chromium, 402x874 at 3x, touch, software graphics)

Run on stand-in test photos (his kit photos are not in the repo). The same seven lines fail on α0.4 with the same stand-ins: they read pictures that only his kit photos give (a layer with real content over a base, a 16:9 photo), so they are not regressions; they are named in the patch notes.

| # | What he presses | What it should do | Proof | Result |
|---|---|---|---|---|
| 1 | empty bench | shows tap the X, no plate | text visible | PASS |
| 2 | the home scene | a spotlight onto the split hologram, before a photo | 97649 lit samples | PASS |
| 3 | the home arrives, then waits in a quiet loop | running after load | running true | PASS |
| 4 | the home: lamp first, then the cone, then the hologram | lit grows: 0.25 s < 0.7 s < rest | 1409 < 97143 < 101265 lit samples | PASS |
| 5 | X tap, no photo: photo picker | opens the iPhone photo picker | picker is the phone's own | NEEDS HIS HANDS |
| 6 | load base photo | the photo, whole, on the plate | canvas 1122x1995 ratio 0.562 vs photo 0.563, mean 25.3 | PASS |
| 7 | a photo lands | the home scene goes, the photo on black | home hidden true | PASS |
| 8 | a photo lands: the home stops moving | no loop behind the photo | running false | PASS |
| 9 | + layer (two at once) | adds both on top, screen | 3 plates, picture moved 6.9, mean 25.3 -> 28.8 | PASS |
| 10 | screen drops black | black around particles vanishes | corner pixel 2,1,6 | PASS |
| 11 | frame time, 3 plates, slider moving | under 35.7 ms (28 fps) on the phone | test machine (software graphics): median 118.0 ms, worst 134.0 ms; phone reads its own in the guide | NEEDS HIS HANDS |
| 12 | back to screen | the same picture as before | diff 0.00 | PASS |
| 13 | blend dial: tap a neighbour | that blend is chosen and moves to the middle | colour dodge | PASS |
| 14 | blend dial: swipe right | turns back towards the darker blends | screen | PASS |
| 15 | blend dial: the chosen blend | lit, centred | screen | PASS |
| 16 | opacity slider | plate fades, value follows | value opacity 20 %, picture moved 0.5 | FAIL |
| 17 | tap a layer name | selects it | selected index 1 | PASS |
| 18 | hold a layer name | up / down and rename | up / down | PASS |
| 19 | hide (right side) | layer disappears from the picture | moved 6.3 | PASS |
| 20 | show | layer comes back | diff to before hide 0.00 | PASS |
| 21 | up | layer moves up the stack | photo,layer 3,layer 2 | PASS |
| 22 | down | layer moves down the stack | photo,layer 2,layer 3 | PASS |
| 23 | rename | the layer takes the new name | tendrils | PASS |
| 24 | drag on photo (layer selected) | moves that layer | move 0.107,0.045, picture moved 0.5 | FAIL |
| 25 | pinch on photo (layer selected) | sizes that layer | scale 3.00 | PASS |
| 26 | hold the photo (bottom layer) | up only; no hide (the frame cannot be hidden or moved down) | up, hide rows 0 | PASS |
| 27 | a moved layer moved down to the bottom | it frames the photo: drawn unmoved and unsized | {"place":[1,1,0,0]} | PASS |
| 28 | base swap and back | the picture returns to what it was | diff 0.00 | PASS |
| 29 | graphics dropped and restored | the layers come back without a reload | plates 3, diff to just before the drop 0.00 | PASS |
| 30 | mask on a layer (first time) | adds an oval mask, shows it as dashed lines | mode mask, 2 lines, picture moved 0.6 | FAIL |
| 31 | invert | the layer shows outside the oval instead | moved 0.6 | FAIL |
| 32 | feather slider | edge softens, value in px | 180 px, 1429 pixels changed | PASS |
| 33 | size (dial) and its slider | oval grows or shrinks, value in % | 32 %, 1438 pixels changed | PASS |
| 34 | drag on photo (mask open) | moves the oval | centre 0.50,0.47 -> 0.42,0.53 | PASS |
| 35 | mask on / off | off: the layer shows everywhere, the oval kept; on: back as it was | off changed 1109 px ("mask off: layer 3 shows everywhere"), on again differs by 0 px | PASS |
| 36 | hold to compare | held: the picture without the mask; let go: with it again | held matches mask-off true, released matches mask-on true | PASS |
| 37 | the mask says what it is on | the hint names the layer and inside / outside | "layer 3 shows only outside the oval" | PASS |
| 38 | apply (mask open) | back to the layer, the mask stays | mode layers | PASS |
| 39 | cancel (mask open) | the mask goes back exactly as it was, and so does the picture | mask same true, picture differs by 0 px, mode layers | PASS |
| 40 | remove mask | asks once more, then removes it; picture as before | asked 1, mask null, diff to before 0.00 | PASS |
| 41 | effects (none yet) | says so: pick an effect | pick an effect | PASS |
| 42 | the picks | every effect as its own preview of the picture with it | 15 picks, 15 different previews | PASS |
| 43 | tap each pick, then cancel | the effect is tried on the picture (defaults, % of pixels); cancel puts the picture back exactly | rgbsplit 8.8%, glow 0.0%, zoom 19.7%, motion 22.4%, fade 83.2%, vibrance 23.6%, sharpen 1.0%, halation 45.9%, grain 50.6%, leak 70.4%, bokeh 22.0%, vignette 16.0%, mono 71.1%, rays 51.9%, glitch 18.0%; after cancels 0 px differ, 0 in the stack | FAIL |
| 44 | leave while trying | the trial is thrown away (only apply keeps it) | 0 in the stack, trial null | PASS |
| 45 | apply | the tried effect joins the stack with its number | 1 in the stack, number 1 | PASS |
| 46 | an effect option (glow range) on the dial + slider | the value and the picture follow | 353°, moved 13.2 | PASS |
| 47 | hide an effect | the picture as without it | diff to no effects 0.00 | PASS |
| 48 | zoom blur: drag on the photo | moves the centre (a ring shows it) | ring 1, 0.50,0.45 -> 0.61,0.39 | PASS |
| 49 | hold an effect, earlier | it runs earlier | zoom,glow | PASS |
| 50 | earlier at the start of the list, then tap it | nothing moves, the tap leaves the menu (its slider is back) | sliders 1 | PASS |
| 51 | mask on an effect | the effect shows only inside the oval | mask/effect, moved 6.1 | PASS |
| 52 | effects in the saved file | the full-size render carries the effects | mean red 30.7 with / without 25.6 | PASS |
| 53 | the saved file matches the screen | same picture, same way up, effects and masks where they were | mean difference 0.00 (turned over it would be 29.7) | PASS |
| 54 | draw time with glow + zoom blur | his phone: 28 fps or more, read in the guide | test machine (software graphics) 770 ms | NEEDS HIS HANDS |
| 55 | every word whole, every hint inside the beam | no word cut off, no hint past the beam edges | layers #0, effects #0, mask #0, save #0 | PASS |
| 56 | X tap (photo loaded) | closes the beam; the photo does not change | 0 rows left, photo diff 0.00 | PASS |
| 57 | the four sections around the X | each opens its section, its word lit | adjust: adjust/adjust, looks: looks/looks, effects: effects/effects, layers: layers/layers | PASS |
| 58 | swipe the deck down, then up from the X | down: the deck, its glass and its light go back into the X, nothing over the photo; up: it comes back | down closed/0 controls, up layers | PASS |
| 59 | the deck holds every control | nothing above the deck: the rest of the photo stays clear | 0 above the deck | PASS |
| 60 | the deck is light only | drawn as screen over the photo: it can add light, never dim | screen | PASS |
| 61 | photo never dimmed | photo pixels identical with tools open and closed | diff 0.000 (canvas at 14,86,374,665) | PASS |
| 62 | H · X · A | a faint H and A either side of the X, in the gaps with room, never lit, not a control | HA, room H 20/19 px, A 19/16 px, touch none/none | PASS |
| 63 | the icon | its hologram (H · X · A) in the middle of the square | centre 49.6 %, 49.9 % (13461 lit pixels) | PASS |
| 64 | save | opens save in the beam, post guide on the photo | 1 guide, readout "1080 × 1350 · jpeg" | PASS |
| 65 | story / original | story 9:16, original the photo's own ratio, no guide on original | story "1080 × 1920 · jpeg", original "1080 × 1920 · jpeg", guide 0 | PASS |
| 66 | drag the frame guide | moves where the post frame sits | y 0.148 -> 0.239 (x 0.000 -> 0.000) | PASS |
| 67 | change the ratio while a save is being made | refused until the file is made | ratio stayed post | PASS |
| 68 | save: camera roll | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 157 KB | PASS |
| 69 | save: instagram | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 157 KB | PASS |
| 70 | share sheet | opens the iPhone share sheet (Save Image, Instagram) | the test browser has no share sheet; it downloads instead | NEEDS HIS HANDS |
| 71 | adjust | opens on a row of light · colour · detail · frame, light lit, its dial under it | light · colour · detail · frame (lit light) | PASS |
| 72 | blend hints and adjust hints apart | colour and saturation keep their blend hints in layers; adjust has its own | takes this layer's colour | takes how vivid this layer is | more or less colour everywhere | PASS |
| 73 | every adjust slider (light, colour, detail) | each changes the picture, live, nothing to apply | exposure 100.0%, contrast 73.1%, highlights 0.6%, shadows 0.0%, whites 0.0%, blacks 0.0%, warmth 72.5%, tint 66.4%, saturation 64.8%, clarity 9.4%, texture 2.5%, dehaze 42.9%, noise 16.9% | FAIL |
| 74 | a dot on what was changed | every option moved wears a dot on the dial | 6 dotted on light (6 moved) | PASS |
| 75 | reset | puts the option in use back | exposure 2.7 -> 0 | PASS |
| 76 | hold to compare | the picture without adjust while held, back when let go | held vs no adjust 0.00, released matches true | PASS |
| 77 | grading: shadows / midtones / highlights, colour, how much | each tone takes its own colour; both sliders change the picture | shadows: amount 0.6%, colour 0.6%; midtones: amount 24.5%, colour 2.1%; highlights: amount 48.0%, colour 41.3% | PASS |
| 78 | reset all | asks once more, then puts light, colour and detail back | asked 1, idle true, picture vs start 0.00 | PASS |
| 79 | dodge & burn: the photo above the deck | the whole photo stands above the deck, every corner reachable | photo bottom 558, deck top 580 | PASS |
| 80 | dodge: paint on the photo | paints light on where the finger goes; the dashed ring is the brush | there 141.1 -> 175.3, ring shown 1 | PASS |
| 81 | burn | paints light off where the finger goes | there 148.0 -> 122.1 | PASS |
| 82 | erase | rubs out what was painted | there 175.3 -> 153.5 (unpainted 141.1) | PASS |
| 83 | size / strength | switch what the slider moves | strength 30 % -> strength 90 %; size 64 px -> size 38 px | PASS |
| 84 | clear | asks once more, then every stroke is gone | no strokes true, picture vs unpainted 0.00 | PASS |
| 85 | frame | the whole photo above the deck, the crop dashed on it with a thirds grid | photo bottom 558 / deck 580, crop lines 1, shape 0.750 vs 0.750 | PASS |
| 86 | crop shape: 1:1 | the crop becomes square | 1200 × 1200 | PASS |
| 87 | crop shape: free / original / 4:5 / 9:16 | each sets its shape (free and original start as the photo) | free 0.750, original 0.750, 4:5 0.800, 9:16 0.563 | PASS |
| 88 | drag a crop corner, then its middle | the corner sizes the crop from the opposite corner; the middle moves it | w 1.00 -> 0.89, x 0.107 -> 0.053 | PASS |
| 89 | straighten | levels the photo; the crop zooms in so no black corner shows | angle 10.8°, crop holds only picture true, crop width 0.812, 83% of pixels moved | PASS |
| 90 | straighten back to level | the crop grows back to the whole photo | angle 0°, crop 1.000 × 1.000 | PASS |
| 91 | rotate ↻ | a quarter turn: the photo stands on its side | shape 0.750 -> 1.333, turn 1 | PASS |
| 92 | flip a levelled photo | the mirror keeps it level: the level turns the other way | 10.8° -> -10.8° | PASS |
| 93 | flip ⇋ | mirrors it left to right | mirrored true, 96% of pixels moved | PASS |
| 94 | leave the frame | the crop is what shows | shown 1.333, crop 1.333 | PASS |
| 95 | the saved file matches the screen (frame + adjust) | cropped, levelled, turned, mirrored and adjusted the same, same way up | mean difference 0.05 (turned over 12.4) | PASS |
| 96 | save after framing | the save starts from the framed picture (its post / story guide sits on the crop) | post 779 × 974 from a 1299 × 974 crop | PASS |
| 97 | reset frame | asks once more, then the photo as it came | as it came true | PASS |
| 98 | adjust reads whole | every word whole, every hint inside the beam, every control inside the deck, in every adjust state | 20 states clean | PASS |
| 99 | looks | a pick for every look (your photo with it), + save yours at the end | neon, film, silver, dusk, mono, THEE, + save yours; 6 distinct previews | PASS |
| 100 | tap a look | tried on the picture; apply and cancel right there | picture moved 37.8; apply neon · cancel | PASS |
| 101 | strength | turns the look down to nothing and back up | 0 % vs before 0.03, 100 % vs before 37.5 | PASS |
| 102 | tap another look | the trial swaps to it | apply mono, picture moved 57.0 | PASS |
| 103 | cancel | everything back exactly as it was | picture same true, settings same true | PASS |
| 104 | leave while trying | the look is thrown away | trial null, picture same true | PASS |
| 105 | apply | keeps the look: its adjust and its effects | effects rgbsplit, contrast 12, trial null | PASS |
| 106 | + save yours | what you have now becomes a look of your own, first on the strip, kept on this phone | yours 1 (kept), first pick yours 1, "saved as yours 1" | PASS |
| 107 | rename one of yours | names it | mine | PASS |
| 108 | yours stay on this phone | saved in this browser, read back when HXA opens | stored: mine | PASS |
| 109 | hold one of yours: remove | hold shows rename and remove; remove asks once more | rename · remove; 0 left | PASS |
| 110 | looks reads whole | every word whole, every hint inside, every control inside the deck | 3 states clean | PASS |
| 111 | a wide photo (16:9) | sits in the middle of the room, whole, with the deck clear of it (or nearly) | layers 9% under the deck, effects 24% under the deck, adjust 18% under the deck, looks 24% under the deck | FAIL |
| 112 | every option of the eight new effects | each slider changes the picture (share of pixels changed between its low and high end) | halation.amount 100.0%, halation.size 2.6%, halation.threshold 100.0%, grain.amount 88.0%, grain.size 76.4%, grain.colour 99.8%, leak.colour 66.8%, leak.edge 85.9%, leak.spread 87.8%, leak.strength 64.2%, bokeh.blur 12.7%, bokeh.discs 3.3%, vignette.amount 76.0%, vignette.size 100.0%, vignette.soft 85.2%, mono.amount 95.5%, mono.contrast 99.4%, mono.tint 100.0%, mono.tone 100.0%, rays.length 66.6%, rays.strength 100.0%, rays.threshold 100.0%, rays.colour 100.0%, glitch.bands 2.4%, glitch.shift 2.3%, glitch.tears 4.2%, glitch.scanlines 83.3% | PASS |
| 113 | glitch: reroll | a new random glitch, the same settings | seed 9679 -> 2970, 2% of pixels moved | PASS |
| 114 | bokeh: the oval stays sharp | opens with its mask on and inverted | mask [true,true]; row apply bokeh · cancel | PASS |
| 115 | vignette / light rays: drag the centre | a ring on the photo; dragging it moves the effect | vignette: ring 1, centre 0.50,0.50 -> 0.63,0.42, 73% moved; rays: ring 1, centre 0.50,0.45 -> 0.63,0.37, 30% moved | PASS |
| 116 | the saved file matches the screen (glitch, grain, halation, vignette) | the same picture, the same way up, the same glitch roll | mean difference 0.00 (turned over 11.0) | PASS |
| 117 | the new effects read whole | every word whole, every hint inside, every control inside the deck | 8 states clean | PASS |
| 118 | hold X | opens the guide at its page list | guide true, 30 pages | PASS |
| 119 | a guide page | what it is, how to use it, why it is here | zoom blur: what it is / how to use it / why it is here | PASS |
| 120 | next page | the next part | motion blur | PASS |
| 121 | notes | kept on the phone | stored "test note" | PASS |
| 122 | copy notes | notes on the clipboard | clipboard "test note" | PASS |
| 123 | close guide | back to the bench |  | PASS |
| 124 | guide (top of the screen) | opens the guide too | guide true | PASS |
| 125 | back (save open) | closes the beam | mode closed | PASS |
| 126 | back twice (all closed) | start over?, then an empty bench | "start over?", 0 plates, empty true | PASS |
| 127 | all 17 blends (two colour photos) | each draws its own picture | all distinct | PASS |
| 128 | save past the canvas limit (24 MP) | full size through the bundled encoder | 6000 x 4000 in 1.8 s on the test machine | PASS |
| 129 | phone turned sideways | asks to turn it upright | note shown true | PASS |
| 130 | page errors | zero | none | PASS |

Totals: 119 PASS · 7 FAIL · 4 NEEDS HIS HANDS
