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
    adjust: ['adjust', 'light, colour, detail, frame · in α0.3'],
    layers: ['layers', 'pictures stacked on your photo'],
    effects: ['effects', 'what the light does to the whole stack'],
    looks: ['looks', 'your saved mixes, one tap: lands in α0.3'],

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
    'mask.invert': ['invert', 'shows it only outside the oval instead'],

    // the effects and their options
    rgbsplit: ['rgb split', 'red and blue slide apart'],
    'rgbsplit.distance': ['distance', 'how far red and blue slide'],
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

    // save
    original: ['original', 'the whole photo, its own shape'],
    post: ['4:5 post', 'the Instagram post shape'],
    story: ['9:16 story', 'the Instagram story shape']
  };

  const name = id => (W[id] ? W[id][0] : id);
  const hint = id => (W[id] ? W[id][1] : '');
  // a shown name back to its id (the dial hands back the word it settled on)
  const idOf = (shown, ids) => ids.find(id => name(id) === shown) || shown;

  HXA.Terms = { name, hint, idOf, all: W };
})();
