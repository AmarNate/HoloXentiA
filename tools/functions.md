# HXA · function list (α0.2c, run 5 Dec 2026 on the test machine: Chromium, 402x874 at 3x, touch, software graphics)

| # | What he presses | What it should do | Proof | Result |
|---|---|---|---|---|
| 1 | empty bench | shows tap the X, no plate | text visible | PASS |
| 2 | the home scene | a spotlight onto the split hologram, before a photo | 230570 lit samples | PASS |
| 3 | X tap, no photo: photo picker | opens the iPhone photo picker | picker is the phone's own | NEEDS HIS HANDS |
| 4 | load base photo | the photo, whole, on the plate | canvas 1122x1995 ratio 0.562 vs photo 0.563, mean 24.4 | PASS |
| 5 | a photo lands | the home scene goes, the photo on black | home hidden true | PASS |
| 6 | + layer (two at once) | adds both on top, screen | 3 plates, picture moved 22.3, mean 24.4 -> 35.5 | PASS |
| 7 | screen drops black | black around particles vanishes | corner pixel 16,16,16 | PASS |
| 8 | frame time, 3 plates, slider moving | under 35.7 ms (28 fps) on the phone | test machine (software graphics): median 138.4 ms, worst 145.7 ms; phone reads its own in the guide | NEEDS HIS HANDS |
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
| 39 | the picks | every effect as its own preview of the picture with it | 7 picks, 7 different previews | PASS |
| 40 | tap each pick, then cancel | the effect is tried on the picture (defaults, % of pixels); cancel puts the picture back exactly | rgbsplit 60.0%, glow 36.5%, zoom 50.6%, motion 69.0%, fade 91.2%, vibrance 15.0%, sharpen 3.6%; after cancels 0 px differ, 0 in the stack | PASS |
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
| 51 | draw time with glow + zoom blur | his phone: 28 fps or more, read in the guide | test machine (software graphics) 853 ms | NEEDS HIS HANDS |
| 52 | every word whole, every hint inside the beam | no word cut off, no hint past the beam edges | layers #0, effects #0, mask #0, save #0 | PASS |
| 53 | X tap (photo loaded) | closes the beam; the photo does not change | 0 rows left, photo diff 0.00 | PASS |
| 54 | the four sections around the X | each opens its section, its word lit | adjust: adjust/adjust, looks: looks/looks, effects: effects/effects, layers: layers/layers | PASS |
| 55 | swipe the deck down, then up from the X | down: the deck, its glass and its light go back into the X, nothing over the photo; up: it comes back | down closed/0 controls, up layers | PASS |
| 56 | the deck holds every control | nothing above the deck: the rest of the photo stays clear | 0 above the deck | PASS |
| 57 | the deck is light only | drawn as screen over the photo: it can add light, never dim | screen | PASS |
| 58 | photo never dimmed | photo pixels identical with tools open and closed | diff 0.000 (canvas at 14,121,374,665) | PASS |
| 59 | save | opens save in the beam, post guide on the photo | 1 guide, readout "1206 × 1508 · jpeg" | PASS |
| 60 | story / original | story 9:16, original the photo's own ratio, no guide on original | story "1206 × 2144 · jpeg", original "1206 × 2144 · jpeg", guide 0 | PASS |
| 61 | drag the frame guide | moves where the post frame sits | y 0.148 -> 0.239 (x 0.000 -> 0.000) | PASS |
| 62 | change the ratio while a save is being made | refused until the file is made | ratio stayed post | PASS |
| 63 | save: camera roll | a JPEG 1206 x 1508 with the stack in it | file 1206 x 1508, 38 KB | PASS |
| 64 | save: instagram | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 30 KB | PASS |
| 65 | share sheet | opens the iPhone share sheet (Save Image, Instagram) | the test browser has no share sheet; it downloads instead | NEEDS HIS HANDS |
| 66 | hold X | opens the guide at its page list | guide true, 16 pages | PASS |
| 67 | a guide page | what it is, how to use it, why it is here | zoom blur: what it is / how to use it / why it is here | PASS |
| 68 | next page | the next part | motion blur | PASS |
| 69 | notes | kept on the phone | stored "test note" | PASS |
| 70 | copy notes | notes on the clipboard | clipboard "test note" | PASS |
| 71 | close guide | back to the bench |  | PASS |
| 72 | guide (top of the screen) | opens the guide too | guide true | PASS |
| 73 | back (save open) | closes the beam | mode closed | PASS |
| 74 | back twice (all closed) | start over?, then an empty bench | "start over?", 0 plates, empty true | PASS |
| 75 | all 17 blends (two colour photos) | each draws its own picture | all distinct | PASS |
| 76 | save past the canvas limit (24 MP) | full size through the bundled encoder | 6000 x 4000 in 2.4 s on the test machine | PASS |
| 77 | phone turned sideways | asks to turn it upright | note shown true | PASS |
| 78 | page errors | zero | none | PASS |

Totals: 74 PASS · 0 FAIL · 4 NEEDS HIS HANDS
