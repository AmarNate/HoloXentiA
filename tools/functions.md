# HXA · function list (α0.2a, run 4 Dec 2026 on the test machine: Chromium, 402x874 at 3x, touch, software graphics)

| # | What he presses | What it should do | Proof | Result |
|---|---|---|---|---|
| 1 | empty bench | shows tap the X, no plate | text visible | PASS |
| 2 | X tap, no photo: photo picker | opens the iPhone photo picker | picker is the phone's own | NEEDS HIS HANDS |
| 3 | load base photo | the photo, whole, on the plate | canvas 1122x1995 ratio 0.562 vs photo 0.563, mean 24.4 | PASS |
| 4 | + layer (two at once) | adds both on top, screen | 3 plates, picture moved 22.3, mean 24.4 -> 35.5 | PASS |
| 5 | screen drops black | black around particles vanishes | corner pixel 16,16,16 | PASS |
| 6 | frame time, 3 plates, slider moving | under 35.7 ms (28 fps) on the phone | test machine (software graphics): median 136.1 ms, worst 137.5 ms; phone reads its own in the guide | NEEDS HIS HANDS |
| 7 | back to screen | the same picture as before | diff 0.00 | PASS |
| 8 | blend dial: tap a neighbour | that blend is chosen and moves to the middle | colour dodge | PASS |
| 9 | blend dial: swipe right | turns back towards the darker blends | screen | PASS |
| 10 | blend dial: the chosen blend | lit, centred | screen | PASS |
| 11 | opacity slider | plate fades, value follows | value opacity 20 %, picture moved 2.8 | PASS |
| 12 | tap a layer name | selects it | selected index 1 | PASS |
| 13 | hold a layer name | up / down and rename | up / down | PASS |
| 14 | hide (right side) | layer disappears from the picture | moved 18.7 | PASS |
| 15 | show | layer comes back | diff to before hide 0.00 | PASS |
| 16 | up | layer moves up the stack | photo,layer 3,layer 2 | PASS |
| 17 | down | layer moves down the stack | photo,layer 2,layer 3 | PASS |
| 18 | rename | the layer takes the new name | tendrils | PASS |
| 19 | drag on photo (layer selected) | moves that layer | move 0.107,0.045, picture moved 1.4 | PASS |
| 20 | pinch on photo (layer selected) | sizes that layer | scale 3.00 | PASS |
| 21 | hold the photo (bottom layer) | up only; no hide (the frame cannot be hidden or moved down) | up, hide rows 0 | PASS |
| 22 | a moved layer moved down to the bottom | it frames the photo: drawn unmoved and unsized | {"place":[1,1,0,0]} | PASS |
| 23 | base swap and back | the picture returns to what it was | diff 0.00 | PASS |
| 24 | graphics dropped and restored | the layers come back without a reload | plates 3, diff to just before the drop 0.00 | PASS |
| 25 | mask on a layer (first time) | adds an oval mask, shows it as dashed lines | mode mask, 2 lines, picture moved 3.0 | PASS |
| 26 | invert | the layer shows outside the oval instead | moved 2.9 | PASS |
| 27 | feather slider | edge softens, value in px | 180 px, 12159 pixels changed | PASS |
| 28 | size (dial) and its slider | oval grows or shrinks, value in % | 32 %, 13359 pixels changed | PASS |
| 29 | drag on photo (mask open) | moves the oval | centre 0.50,0.47 -> 0.42,0.53 | PASS |
| 30 | ‹ back (mask open) | back to the layer | mode layers | PASS |
| 31 | tap a layer with no mask (mask open) | selects it, back to the layers | mode layers | PASS |
| 32 | remove mask | asks once more, then removes it; picture as before | asked 1, mask null, diff to before 0.00 | PASS |
| 33 | effects (none yet) | says so, offers + effect | no effects yet | PASS |
| 34 | + effect | the picker: every effect on a dial | 7 on the dial | PASS |
| 35 | picker dial: tap a neighbour | it moves to the middle, its hint shows | zoom: "streaks from a centre you drag" | PASS |
| 36 | add each effect | every effect changes the picture (defaults, % of pixels), and remove takes it off | rgbsplit 55.4%, glow 36.5%, zoom 50.6%, motion 69.0%, fade 91.2%, vibrance 15.0%, sharpen 3.6% | PASS |
| 37 | an effect option (glow range) on the dial + slider | the value and the picture follow | 353°, moved 0.9 | PASS |
| 38 | hide an effect | the picture as without it | diff to no effects 0.00 | PASS |
| 39 | zoom blur: drag on the photo | moves the centre (a ring shows it) | ring 1, 0.50,0.45 -> 0.61,0.39 | PASS |
| 40 | hold an effect, earlier | it runs earlier | zoom,glow | PASS |
| 41 | earlier at the start of the list, then tap it | nothing moves, the tap leaves the menu (its slider is back) | sliders 1 | PASS |
| 42 | mask on an effect | the effect shows only inside the oval | mask/effect, moved 4.9 | PASS |
| 43 | effects in the saved file | the full-size render carries the effects | mean red 43.3 with / without 41.7 | PASS |
| 44 | the saved file matches the screen | same picture, same way up, effects and masks where they were | mean difference 0.95 (turned over it would be 39.1) | PASS |
| 45 | draw time with glow + zoom blur | his phone: 28 fps or more, read in the guide | test machine (software graphics) 846 ms | NEEDS HIS HANDS |
| 46 | every word whole, every hint inside the beam | no word cut off, no hint past the beam edges | layers #0, effects #0, picker #0, mask #0, save #0 | PASS |
| 47 | X tap (photo loaded) | closes the beam; the photo does not change | 0 rows left, photo diff 0.00 | PASS |
| 48 | the four sections around the X | each opens its section, its word lit | adjust: adjust/adjust, looks: looks/looks, effects: effects/effects, layers: layers/layers | PASS |
| 49 | swipe the deck down, then up from the X | down: the deck goes back into the X, the photo is clear; up: it comes back | down closed/0 controls, up layers | PASS |
| 50 | the deck holds every control | nothing above the deck: the rest of the photo stays clear | 0 above the deck | PASS |
| 51 | the deck is light only | drawn as screen over the photo: it can add light, never dim | screen | PASS |
| 52 | photo never dimmed | photo pixels identical with tools open and closed | diff 0.000 (canvas at 14,121,374,665) | PASS |
| 53 | save | opens save in the beam, post guide on the photo | 1 guide, readout "1206 × 1508 · jpeg" | PASS |
| 54 | story / original | story 9:16, original the photo's own ratio, no guide on original | story "1206 × 2144 · jpeg", original "1206 × 2144 · jpeg", guide 0 | PASS |
| 55 | drag the frame guide | moves where the post frame sits | y 0.148 -> 0.239 (x 0.000 -> 0.000) | PASS |
| 56 | change the ratio while a save is being made | refused until the file is made | ratio stayed post | PASS |
| 57 | save: camera roll | a JPEG 1206 x 1508 with the stack in it | file 1206 x 1508, 38 KB | PASS |
| 58 | save: instagram | a JPEG 1080 x 1350 with the stack in it | file 1080 x 1350, 30 KB | PASS |
| 59 | share sheet | opens the iPhone share sheet (Save Image, Instagram) | the test browser has no share sheet; it downloads instead | NEEDS HIS HANDS |
| 60 | hold X | opens the guide at its page list | guide true, 16 pages | PASS |
| 61 | a guide page | what it is, how to use it, why it is here | zoom blur: what it is / how to use it / why it is here | PASS |
| 62 | next page | the next part | motion blur | PASS |
| 63 | notes | kept on the phone | stored "test note" | PASS |
| 64 | copy notes | notes on the clipboard | clipboard "test note" | PASS |
| 65 | close guide | back to the bench |  | PASS |
| 66 | guide (top of the screen) | opens the guide too | guide true | PASS |
| 67 | back (save open) | closes the beam | mode closed | PASS |
| 68 | back twice (all closed) | start over?, then an empty bench | "start over?", 0 plates, empty true | PASS |
| 69 | all 17 blends (two colour photos) | each draws its own picture | all distinct | PASS |
| 70 | save past the canvas limit (24 MP) | full size through the bundled encoder | 6000 x 4000 in 2.2 s on the test machine | PASS |
| 71 | phone turned sideways | asks to turn it upright | note shown true | PASS |
| 72 | page errors | zero | none | PASS |

Totals: 68 PASS · 0 FAIL · 4 NEEDS HIS HANDS
