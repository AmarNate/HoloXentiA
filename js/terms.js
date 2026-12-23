/* HXA · terms
 * Every name in the app with its one-line hint (what it does). The names are the standard ones (his ruling, 4 Dec 2026:
 * he knows the usual editor words); the hint line under the slider says what each one does.
 */
window.HXA = window.HXA || {};

(function () {
  'use strict';

  // id: [name, hint]
  const W = {
    // sections
    adjust: ['adjust', 'light, colour, detail and frame, live'],
    layers: ['layers', 'pictures stacked on your photo'],
    effects: ['effects', 'what the light does to the whole stack'],
    looks: ['looks', 'whole recipes: light, colour and effects'],

    // the blends
    normal: ['normal', 'covers what is under it'],
    darken: ['darken', 'keeps whichever is darker'],
    multiply: ['multiply', 'adds its dark; white disappears'],
    'colour burn': ['colour burn', 'deep, contrasty dark'],
    lighten: ['lighten', 'keeps whichever is lighter'],
    screen: ['screen', 'adds its light; black disappears'],
    'colour dodge': ['colour dodge', 'hot, blown-out light'],
    add: ['add', 'piles the light on, brightest of all'],
    overlay: ['overlay', 'pushes contrast from the layer under'],
    'soft light': ['soft light', 'gentle contrast and tint'],
    'hard light': ['hard light', 'strong contrast from this layer'],
    difference: ['difference', 'inverts where they differ'],
    exclusion: ['exclusion', 'a softer invert'],
    hue: ['hue', "takes this layer's hue only"],
    saturation: ['saturation', 'takes how vivid this layer is'],
    colour: ['colour', "takes this layer's colour"],
    luminosity: ['luminosity', "takes this layer's light only"],
    opacity: ['opacity', 'how strongly this layer shows'],

    // the mask
    mask: ['mask', 'only inside the oval · drag the ring'],
    'mask.size': ['size', 'how big the oval is'],
    'mask.feather': ['feather', 'how soft the oval edge is'],

    // the effects and their options
    rgbsplit: ['rgb split', 'red and cyan slide apart'],
    'rgbsplit.distance': ['distance', 'how far red and cyan slide'],
    'rgbsplit.direction': ['angle', 'which way they slide'],
    glow: ['glow', 'makes the colour you pick shine'],
    'glow.colour': ['hue', 'the colour that shines'],
    'glow.range': ['range', 'nearby colours shine too · full = all'],
    'glow.strength': ['strength', 'how bright the shine is'],
    'glow.size': ['radius', 'how far the shine reaches'],
    zoom: ['zoom blur', 'streaks from a centre you drag'],
    'zoom.strength': ['amount', 'how long the streaks are'],
    'zoom.clear': ['clear', 'how much around the centre stays sharp'],
    motion: ['motion blur', 'blur along a direction, with echoes'],
    'motion.length': ['length', 'how far the blur runs'],
    'motion.direction': ['angle', 'which way it moves'],
    'motion.echoes': ['echoes', 'copies trailing behind'],
    'motion.trail': ['decay', 'how fast the echoes fade'],
    fade: ['fade', 'lifts the dark to grey, like old film'],
    'fade.amount': ['amount', 'how strong the wash is'],
    'fade.grey': ['tone', 'how light the grey is'],
    'fade.warmth': ['warmth', 'warm grey or cool grey'],
    'fade.colour': ['desat', 'how much colour it takes out'],
    vibrance: ['vibrance', 'lifts dull colours, leaves vivid ones'],
    'vibrance.amount': ['amount', 'more or less colour in the dull parts'],
    sharpen: ['sharpen', 'sharper edges, without halos'],
    'sharpen.amount': ['amount', 'how crisp'],
    'sharpen.radius': ['radius', 'fine detail or bigger edges'],

    // adjust: the groups
    light: ['light', 'how bright, how much contrast'],
    'adj.colour': ['colour', 'warmth, tint, saturation, grading'],
    detail: ['detail', 'local contrast, texture, haze, grain'],
    frame: ['frame', 'crop, straighten, rotate, flip'],
    // light
    exposure: ['exposure', 'the whole photo brighter or darker'],
    contrast: ['contrast', 'darker darks, lighter lights, or flatter'],
    highlights: ['highlights', 'the bright parts only'],
    shadows: ['shadows', 'the dark parts only'],
    whites: ['whites', 'where the brightest white sits'],
    blacks: ['blacks', 'where the deepest black sits'],
    dodge: ['dodge & burn', 'paint light on or off with your finger'],
    'dodge.dodge': ['dodge', 'paint light on with your finger'],
    'dodge.burn': ['burn', 'paint light off with your finger'],
    'dodge.erase': ['erase', 'rub out what you painted'],
    // colour
    warmth: ['warmth', 'cooler blue or warmer orange'],
    tint: ['tint', 'greener or more magenta'],
    'adj.saturation': ['saturation', 'more or less colour everywhere'],
    grading: ['grading', 'colour into the darks, mids or lights'],
    'grading.shadows': ['shadows', 'colour into the dark parts only'],
    'grading.midtones': ['midtones', 'colour into the middle tones only'],
    'grading.highlights': ['highlights', 'colour into the bright parts only'],
    // detail
    clarity: ['clarity', 'punch in the middle tones'],
    texture: ['texture', 'fine detail: skin, fabric, grain'],
    dehaze: ['dehaze', 'cuts through haze, or adds it'],
    noise: ['noise', 'smooths grain without losing edges'],
    // frame
    crop: ['crop', 'drag the corners or the middle'],
    straighten: ['straighten', 'level it; the crop zooms in to fill'],
    vertical: ['vertical', 'tips the picture forward or back'],
    horizontal: ['horizontal', 'turns the picture left or right'],
    rotate: ['rotate', 'a quarter turn at a time'],
    flip: ['flip', 'mirror it left to right'],
    free: ['free', 'any shape you drag'],
    // retouch (α0.6)
    retouch: ['retouch', 'stamp, blemish fix, smooth, reshape'],
    stamp: ['stamp', 'paint: it copies from the cross'],
    'stamp.pick': ['source', 'tap the spot to copy from'],
    blemish: ['blemish fix', 'tap a spot: the skin round it fills it in'],
    smooth: ['smooth', 'paint over skin: pores and edges stay'],
    reshape: ['reshape', 'push, enlarge or reduce what is under the finger'],
    'reshape.push': ['push', 'drag a part over; lines near it bend too'],
    'reshape.enlarge': ['enlarge', 'bigger while you hold; lines bend too'],
    'reshape.reduce': ['reduce', 'smaller while you hold; lines bend too'],
    'reshape.restore': ['restore', 'paint a part back to how it was'],
    // looks
    'look.none': ['none', 'no look on top: your picture as you made it'],
    'look.neon': ['neon', 'cold shadows, magenta light, a glow'],
    'look.film': ['film', 'faded, warm, a little less colour'],
    'look.silver': ['silver', 'almost no colour, cold and crisp'],
    'look.dusk': ['dusk', 'warm light, lifted darks'],
    'look.mono': ['mono', 'black and white with punch'],
    'look.THEE': ['THEE', 'your red against cyan split'],

    // α0.4 effects
    halation: ['halation', 'film red glow round bright edges'],
    'halation.amount': ['amount', 'how strong the glow is'],
    'halation.size': ['size', 'how far it spreads'],
    'halation.threshold': ['threshold', 'how bright an edge must be to glow'],
    grain: ['grain', 'film grain over the picture'],
    'grain.amount': ['amount', 'how much grain'],
    'grain.size': ['size', 'fine or coarse'],
    'grain.colour': ['colour', 'grey grain or coloured grain'],
    leak: ['light leak', 'light spilling in from an edge'],
    'leak.colour': ['colour', 'the colour of the leak'],
    'leak.edge': ['edge', 'where round the frame it comes in'],
    'leak.spread': ['spread', 'how far into the picture'],
    'leak.strength': ['strength', 'how bright it burns'],
    bokeh: ['bokeh', 'lens blur; the oval stays sharp'],
    'bokeh.blur': ['blur', 'how far out of focus'],
    'bokeh.discs': ['discs', 'lights bloom into round discs'],
    vignette: ['vignette', 'darker edges round a centre you drag'],
    'vignette.amount': ['amount', 'darker edges, or lighter below zero'],
    'vignette.size': ['size', 'how big the clear middle is'],
    'vignette.soft': ['soft', 'a hard edge or a long fade'],
    mono: ['mono', 'black and white, tinted if you like'],
    'mono.amount': ['amount', 'how much of the colour goes'],
    'mono.contrast': ['contrast', 'flatter or punchier grey'],
    'mono.tint': ['tint', 'the colour washed through it'],
    'mono.tone': ['tone', 'how much of that colour'],
    rays: ['light rays', 'rays from a point you drag'],
    'rays.length': ['length', 'how far the rays run'],
    'rays.strength': ['strength', 'how bright they are'],
    'rays.threshold': ['threshold', 'how bright a part must be to shine'],
    'rays.colour': ['colour', 'the colour of the light'],
    glitch: ['glitch', 'sliced bands, colour tears, scanlines'],
    'glitch.bands': ['bands', 'how many slices break'],
    'glitch.shift': ['shift', 'how far the slices slide'],
    'glitch.tears': ['tears', 'red and cyan rip apart'],
    'glitch.scanlines': ['scanlines', 'fine screen lines over it'],
    reroll: ['reroll', 'a new random glitch'],

    // save
    original: ['original', 'the whole photo, its own shape'],
    post: ['4:5 post', 'the Instagram post shape'],
    story: ['9:16 story', 'the Instagram story shape']
  };

  const name = id => (W[id] ? W[id][0] : id);
  const hint = id => (W[id] ? W[id][1] : '');
  // adjust shares two words with the blends (colour, saturation): its own entries win inside adjust only
  const adjName = id => (W['adj.' + id] ? W['adj.' + id][0] : name(id));
  const adjHint = id => (W['adj.' + id] ? W['adj.' + id][1] : hint(id));
  HXA.Terms = { name, hint, adjName, adjHint };
})();
