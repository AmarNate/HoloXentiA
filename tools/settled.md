# HXA · settled list

Every correction Nate gave, in his words, and what proves it holds. Every pass re-runs the whole list. Lines 1-12 restored word for word from the 26 Nov chat on 4 Dec 2026.

| # | What he said | What proves it |
|---|---|---|
| 1 | "opening settings shouldn't dim the picture, how am I gonna see the changes properly" | pixel diff of the photo with tools open vs closed: zero change outside the tool elements' own boxes |
| 2 | "pics should scale to the editor screen regardless of their ratio ... the photo should fit whole" | the drawn photo rect holds the full image at its own ratio, tested on landscape, portrait and square photos |
| 3 | "the default ratio in which they'll end up are story and post options" | ratio control offers original, post 4:5, story 9:16; the crop shows as a guide on the whole photo |
| 4 | "make the X bloom lower, smaller so the picture lifts and I can see all changes" | photo sits above every tool; no tool box intersects the photo box, in every state |
| 5 | "the ui takes too much space ... the picture should definitely be the one in focus because that's what we're editing" | HUD coverage measured per state (frames-and-hud, HUD check 8); photo is the largest element on every board |
| 6 | "artsy stuff are effects (presets that have their own options) while general settings like brightness and stuff is under one umbrella" | tool tree: Adjust (light, colour, detail, frame) / Effects (each with its own options) / Looks |
| 7 | "effects do absolutely nothing" | every slider that is drawn changes the photo: function check proves a pixel change for each |
| 8 | "Load photo does nothing because it's iphone preview. Would need an artifact to test" | load tested in a published page; the iPhone photo picker is NEEDS HIS HANDS |
| 9 | tools always bloom from the X, fixed at bottom centre; "Straight line" slider; "Diagonal split" compare | X position from the db; slider is a straight line; compare splits on the diagonal |
| 10 | "don't ask me to sketch haha" | sketches arrive without asking first |
| 11 | "standards, books, academy = good for knowledge of how things work ... not for translating those things into most basic literal UI" | every board traces back to the bench device, not to a stock editor layout |
| 12 | "were are the skills named and checked at the beginning of every message?" | every build message opens with the status line |
| 13 | (4 Dec) layers left of the X, effects right; a mask on an effect or a layer | the section words: layers centre x < X centre x < effects centre x (db sections); every effect and every layer can carry a mask (check lines) |
| 14 | (4 Dec) "I need this one to be top notch, because it's the tool I'm gonna use constantly" | full path on every build; independent reviewer agent before every sheet |
| 15 | (4 Dec) layers board: "Yes i like that" | layers listed top-down on the left beam edge, blend dial, opacity slider; '+ layer' and 'mask' on the right edge (renamed α0.2, see 24) |
| 16 | (4 Dec) shutter board: "Siii mamaaaa" | the mask (was shutter) drawn as thin dashed lines only (inner full strength, dotted outer = feather end, centre handle); zero dimming of the photo (pixel diff); row size/feather/invert |
| 17 | (4 Dec) export board: "Yasss work Ux" | save opens export in the beam; original/post/story; dashed crop guide on the whole photo + size readout; camera roll and instagram through the share sheet |
| 18 | (4 Dec) "is the ui gonna be black and white like that and so acute or are we doing some wild shit?" | the look pass gives HXA its own look; the bones boards are never shipped as the skin |
| 19 | (4 Dec) look v1: "it don't have depth, maybe some backlight, a bit of shine around the triangle" | shine falls OUTSIDE the beam triangle only (inside stays dark behind the sliders, settled 26 Nov); backlight spills round the plate's edges; photo pixels identical with and without (pixel diff = 0) |
| 20 | (4 Dec) "change font to be digi/holo, make the letters be lights so they shine when used and dark when not, but like lights turned off, not black or white. Kind of what we did in AyVee" | every word is the dot-light font (Doto 900); lit = pale core + bloom in the beam colour; unlit = the beam colour at low value, no glow, never black/white/grey; unlit text contrast >= 4.5:1 |
| 21 | (4 Dec) "can the font be in colors tho?" → "Follow the photo" | letters lit and off take the beam colour read from each photo; off lamps lifted per colour to >= 4.5:1 contrast (measured on every kit photo) |
| 22 | (4 Dec) α0.1 sheets (plates, shutter, save): "Otherwise yes all" | plates rows, shutter as lines, save guide + real-size readout as on HXA_a01_*.png |
| 23 | (4 Dec) "can you make the options for layering like overlay, screen, darken, etc.?" | 17 blends (normal, darken, multiply, colour burn, lighten, screen, colour dodge, add, overlay, soft light, hard light, difference, exclusion, hue, saturation, colour, luminosity) on a dial; all 17 draw distinct pictures on two colour photos (check line) |
| 24 | (4 Dec, on α0.1 live) "ui is very unclear as to what is what" · "I don't know what plates mean, to you, i don't usually meet plates in working with photos" | no invented names: layers, mask, effects, the standard tool names (terms.js); every open section shows a hint line saying what the thing in use does (check: every word whole, every hint inside the beam) |
| 25 | (4 Dec) "are we making user guides as agreed" (ruling 28 Nov: an interactive manual inside every app plus a notes spot) | the guide word sits at the top on every screen; the manual has a page per part with what it is / how to use it / why it is here, next/back, your notes (check lines) |
| 26 | (4 Dec) "you don't have to rename everything for me, I know what a zoom blur is" | standard names only, no second naming set or switch |
| 27 | (4 Dec) "it's important to me that there are lights and depth and it's friendly for me to use both vision and understanding" | the light (beam, shine outside, backlight, lamps) unchanged; guide body text a size up in lit lamps; hints on every control |
