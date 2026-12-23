"""What the health check of 22 Dec 2026 found in α0.5, each played again. python3 found_check.py [name ...]; every line says PASS or FAIL."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from h import *
from PIL import Image
import numpy as np
C = {}
def t(f): C[f.__name__] = f; return f
def lum(c): c = np.asarray(c, float) / 255; c = np.where(c <= .03928, c / 12.92, ((c + .055) / 1.055) ** 2.4); return float(c @ [.2126, .7152, .0722])

@t
def no_webgl2(pw):
    a = App(pw); a.p.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...r){return t==='webgl2'?null:g.call(this,t,...r)}"); a.p.reload(); a.w(800); a.shot('no_webgl2')
    m = Image.open(EV + 'no_webgl2.png').convert('L').getextrema()[1]; w = a.js("empty.innerText.replace(/\\s+/g,' ')"); ok('a browser without WebGL2 says so, readable, without the retired word', m > 120 and 'WebGL2' in w and 'plate' not in w, w); a.close()

@t
def keyboard(pw):
    a = App(pw, mobile=False, w=460, h=900); a.load('portrait_3x4.jpg'); a.sec('effects'); a.pick('fade'); k = a.p.keyboard; seen = set()
    a.p.focus('#back')
    for _ in range(50): k.press('Tab'); seen.add(a.js("(document.activeElement.getAttribute('role')||document.activeElement.id||'')"))
    ok('Tab reaches the dial and the slider', {'slider', 'listbox'} <= seen, sorted(seen))
    a.p.focus('.dial'); k.press('ArrowRight'); a.w(); ok('the arrows turn the dial, and the keyboard stays on it', a.js("HXA.Plates.state.effects[0].param") == 'grey' and a.js("document.activeElement.className") == 'dial', a.js("HXA.Plates.state.effects[0].param"))
    a.p.focus('.track'); v0 = a.js("HXA.Plates.state.effects[0].v.grey"); [k.press('ArrowRight') for _ in range(5)]; v1 = a.js("HXA.Plates.state.effects[0].v.grey"); a.w(); ok('the arrows move the slider', v1 > v0, [v0, v1])
    s = a.js("(()=>{const e=document.querySelector('.track');return [e.getAttribute('aria-valuetext'),valueLine.textContent]})()"); ok('a screen reader hears what is shown', s[0] == s[1], s)
    a.p.click('#guideBtn'); a.w(); f = a.js("!!document.activeElement.closest('#guide')"); k.press('Tab'); i = a.js("!!document.activeElement.closest('#guide')"); k.press('Escape'); a.w(); ok('the guide takes the keyboard and Escape closes it', f and i and a.js("guide.hidden"), [f, i])
    k.press('Escape'); a.w(); ok('Escape steps back like back', a.js("!HXA.Plates.state.trial"), a.mode()); a.close()

@t
def failed_picture(pw):
    OV = """()=>{const r=e=>{const q=document.createRange();q.selectNodeContents(e);return q.getBoundingClientRect()},b=r(busy),o=[];for(const e of document.querySelectorAll('.empty p,#beam .word,#hintLine,#valueLine,.top')){if(!e.offsetParent)continue;const q=r(e);if(q.width&&Math.min(q.right,b.right)-Math.max(q.left,b.left)>2&&Math.min(q.bottom,b.bottom)-Math.max(q.top,b.top)>2)o.push(e.textContent.slice(0,30))}return o}"""
    a = App(pw, dpr=2); a.load('text_renamed.jpg'); o = a.js(OV); a.shot('failed_empty'); ok('a file that is no picture is named, in a place of its own', 'text_renamed' in a.js("busy.textContent") and not o and a.mode() == 'closed', [a.js("busy.textContent"), o]); a.close()
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg', 'corrupt.jpg', 'square.jpg'); o = a.js(OV); a.shot('failed_deck'); n = a.js("HXA.Plates.state.plates.length"); w = a.js("busy.textContent"); a.w(7600)
    ok('one bad file among good ones: the good ones land', n == 2 and 'corrupt' in w and not o, [n, w, o]); ok('the message leaves by itself', a.js("busy.textContent") == ''); a.close()
    a = App(pw); a.load('transparent.png'); ok('a see-through picture at the bottom says what happens', 'see-through' in a.js("busy.textContent"), a.js("busy.textContent")); a.close()

@t
def says_saved(pw):
    for how in ('full', 'refused'):
        a = App(pw)
        if how == 'full': a.js("()=>{for(const n of[1048576,10000,100,1])try{const s='x'.repeat(n);for(let i=0;;i++)localStorage['g'+n+'_'+i]=s}catch{}}")
        else: a.p.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})"); a.p.reload(); a.w(300); a.js(JS)
        a.load('portrait_3x4.jpg'); a.sec('looks'); a.w(300); a.pick('+ save yours'); z = a.val(); a.sec('effects'); a.pick('fade'); a.tap('apply'); a.sec('looks'); a.w(300); a.pick('+ save yours'); a.w(200); s = a.val()
        ok(f'yours, storage {how}: it says it was not kept', 'not kept' in s and a.js("HXA.Plates.state.yours.length") == 1, s); ok('yours with nothing done: nothing to save', z == 'nothing to save yet', z); a.close()

@t
def yours_two_tabs(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); q = a.c.new_page(); q.goto(a.p.url); q.set_input_files('#pick', PH + 'square.jpg'); q.wait_for_timeout(600)
    a.sec('effects'); a.pick('fade'); a.tap('apply'); a.sec('looks'); a.w(300); a.pick('+ save yours'); a.w(200)
    q.click('#sec-effects'); q.wait_for_timeout(300); q.locator('.pick[data-id="mono"]').click(); q.wait_for_timeout(200); q.locator('#beam button').filter(has_text='apply').first.click(); q.click('#sec-looks'); q.wait_for_timeout(400); q.locator('.pick[data-id="+ save yours"]').click(); q.wait_for_timeout(300)
    n = a.js("JSON.parse(localStorage['hxa.yours']).map(y=>y.name)"); ok('two tabs: both looks are kept, and each tab sees both', len(n) == 2 and a.js("HXA.Plates.state.yours.length") == 2, n); a.close()

@t
def damaged_look(pw):
    a = App(pw); a.js("localStorage['hxa.yours']=JSON.stringify([{name:'a',recipe:{steps:[{kind:'adjust',adj:{exposure:1,grade:{}}}]}},{name:'b'},null,{name:'c',recipe:{adj:null,effects:[]}}])"); a.p.reload(); a.w(400); a.js(JS); a.load('portrait_3x4.jpg'); a.sec('looks'); a.w(400); n = a.js("document.querySelectorAll('.pick').length"); ok('a damaged look: the rest of the looks still show', n == 9 and not a.errs, [n, a.errs]); a.close()
    a = App(pw); a.js("localStorage['hxa.yours']='{half'"); a.p.reload(); a.w(400); ok('a store that cannot be read is set aside', a.js("localStorage['hxa.yours.damaged']") == '{half' and not a.errs, a.errs); a.close()

@t
def strokes(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.sec('adjust'); a.dial('dodge & burn'); a.w(200); a.snap('0'); a.drag(150, 300, 280, 340); a.dial('exposure'); a.slide(.8); a.tap('reset all'); a.tap('sure?'); a.dial('dodge & burn'); a.w(200); a.snap('1')
    ok('reset all takes the painted light too', not a.js("HXA.Adjust.painted()") and a.diff('0', '1')['max'] == 0, a.diff('0', '1'))
    a.drag(200, 300, 230, 310); a.tap('erase'); a.js("HXA.Plates.state.brush.strength=100;HXA.Plates.state.brush.size=160"); [a.drag(160, 280, 280, 330, n=10) for _ in range(30)]; a.snap('2'); ok('everything rubbed out is nothing waiting', a.js("HXA.App.pendingName()") == '' and a.diff('0', '2')['max'] == 0, [a.js("HXA.App.pendingName()"), a.diff('0', '2')])
    a.js("HXA.Plates.state.brush={mode:'dodge',param:'size',size:64,strength:60}"); n = 8
    for i in range(n):
        a.js("m=>{HXA.Plates.state.brush.mode=m}", 'burn' if i % 3 == 2 else 'dodge'); a.drag(110 + i * 20, 200 + i * 12, 210 + i * 10, 330, n=6)
        if i == 4: a.js("HXA.Plates.state.brush.mode='erase'"); a.drag(200, 240, 230, 300, n=4)
        a.snap('w%d' % i); a.tap('apply', True); a.w(80); a.snap('a%d' % i)
    d = [a.diff('w%d' % i, 'a%d' % i)['max'] for i in range(n)]; ok('eight painted steps applied: each the picture he painted', max(d) == 0, d)
    b = []
    for i in range(n - 2, -1, -1): a.undo(); a.snap('u'); b.append(a.diff('u', 'a%d' % i)['max'])
    ok('undo through them: every picture exact', max(b) == 0, b); b = []
    for i in range(1, n): a.redo(); a.snap('u'); b.append(a.diff('u', 'a%d' % i)['max'])
    ok('redo through them: every picture exact', max(b) == 0, b)
    m = a.js("[HXA.Plates.state.lines.map(l=>JSON.stringify(l.strokes).length),HXA.Adjust.heldLines()]"); ok('a painted step costs kilobytes, and no more than sixteen stay on the chip', max(m[0]) < 20000 and m[1] <= 16, m); a.close()

@t
def yours_old_and_full(pw):
    a = App(pw); a.js("localStorage['hxa.yours']=JSON.stringify([{name:'old one',recipe:{steps:[{kind:'adjust',adj:{exposure:1}}]}}])"); a.p.reload(); a.w(500); a.js(JS); a.load('portrait_3x4.jpg'); a.sec('looks'); a.w(300); a.hold(a.p.locator('.pick[data-id="old one"]')); a.tap('remove'); a.tap('sure?'); ok('a look from before looks had marks: remove works the first time', a.js("HXA.Plates.state.yours.length") == 0 and a.js("localStorage['hxa.yours']") == '[]', a.js("localStorage['hxa.yours']"))
    a.js("localStorage['hxa.yours']=JSON.stringify([...Array(12)].map((_,i)=>({name:'y'+i,uid:'u'+i,recipe:{steps:[{kind:'adjust',adj:{exposure:1}}]}})))"); a.p.reload(); a.w(900); a.js(JS); a.sec('looks') if a.mode() != 'looks' else None; a.w(400); a.pick('neon'); a.pick('+ save yours'); ok('twelve of yours: it says so, and the look being tried is still being tried', '12' in a.js("busy.textContent") and a.js("!!HXA.Plates.state.look") and a.js("HXA.Plates.state.lines.length") == 0, a.js("busy.textContent")); a.close()

@t
def strip_cost(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.sec('adjust'); a.dial('dodge & burn'); a.w(200)
    for i in range(18): a.drag(120 + i * 8, 250, 150 + i * 8, 300, n=2); a.tap('apply', True)
    n = a.js("()=>{const p=CanvasRenderingContext2D.prototype,o=p.createRadialGradient;let n=0;p.createRadialGradient=function(...x){n++;return o.apply(this,x)};HXA.Compositor.previews(HXA.DB.effectOrder.map(i=>HXA.FX.make(i)),108,144);p.createRadialGradient=o;return n}"); d = a.js("HXA.Plates.state.lines.reduce((t,l)=>t+l.strokes.paths.reduce((q,s)=>q+s.p.length/2,0),0)"); ok('eighteen painted steps: the effects strip paints them once, not once a pick', n < d * 12, [n, 'dabs for', d, 'points']); a.close()

@t
def turn_and_back(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); g = "[+HXA.Light.L.s.toFixed(2),Math.round(plate.getBoundingClientRect().width),Math.round(plate.getBoundingClientRect().top)]"; v0 = a.js(g); a.p.set_viewport_size({'width': 874, 'height': 402}); a.w(500); u = a.js("turn.innerText"); a.p.set_viewport_size({'width': 402, 'height': 874}); a.w(900); v = a.js(g); ok('sideways and back: everything is the size it was', v == v0 and 'upright' in u, [v0, v, u]); a.close()
    a = App(pw, mobile=False, w=1400, h=800); a.w(300); a.shot('computer'); ok('a wide window on a computer says what to do', 'narrow' in a.js("turn.innerText"), a.js("turn.innerText")); a.close()

@t
def bright_photo(pw):
    Image.new('RGB', (1080, 1920), (250, 250, 250)).save(PH + 'white_tall.jpg', quality=95); Image.new('RGB', (1080, 1920), (128, 128, 128)).save(PH + 'grey_tall.jpg', quality=95)
    for f in ('white_tall.jpg', 'grey_tall.jpg', 'tall_9x16.jpg'):
        a = App(pw, dpr=3); a.load(f); a.w(600); out = {}
        for sec, act, sels in (('effects', lambda: a.pick('sharpen'), {'hint': '#hintLine', 'option': '.dial .word.off', 'mask': '.deckRow .word.off', 'cancel': '.actions .word.off', 'pick': '.pick .name.off', 'value': '#valueLine'}), ('layers', lambda: 0, {'layers hint': '#hintLine', 'actions': '.actions .word.off'}), ('looks', lambda: 0, {'looks hint': '#hintLine'})):
            a.sec(sec); act(); a.w(600); a.shot('bright'); im = np.asarray(Image.open(EV + 'bright.png').convert('RGB'))
            for n, s in sels.items():
                b = a.js("s=>{const e=document.querySelector(s);if(!e)return null;const r=document.createRange();r.selectNodeContents(e);const q=r.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom,getComputedStyle(e).color]}", s)
                if not b: continue
                ink = [int(v) for v in re.findall(r'\d+', b[4])[:3]]; x0, y0, x1, y1 = [int(v * 3) for v in b[:4]]; bg = np.median(im[y0:y1, max(0, x0 - 24):max(3, x0 - 6)].reshape(-1, 3), 0); L = sorted([lum(ink), lum(bg)]); out[n] = round((L[1] + .05) / (L[0] + .05), 2)
        a.shot('bright_' + f[:5]); ok(f'every word of the deck reads at 4.5 to 1 over {f}', min(out.values()) >= 4.5, out); a.close()

@t
def rotate_crop(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); a.sec('adjust'); a.tap('frame'); B = a.box(); a.drag(B['x'] + 2, B['y'] + 2, B['x'] + 90, B['y'] + 110); F = "(()=>{const c=HXA.Plates.state.frame.crop;return [c.x,c.y,c.w,c.h].map(v=>+v.toFixed(4))})()"; c0 = a.js(F); a.tap('rotate ↻'); c1 = a.js(F); want = [round(1 - c0[1] - c0[3], 4), c0[0], c0[3], c0[2]]
    ok('rotate: the crop turns with the photo', all(abs(x - y) < .001 for x, y in zip(c1, want)), [c0, c1]); [a.tap('rotate ↻') for _ in range(3)]; ok('four quarter turns: the crop he drew', all(abs(x - y) < .001 for x, y in zip(a.js(F), c0)), a.js(F)); a.tap('apply', True); [a.tap('rotate ↻') for _ in range(4)]; ok('and nothing is waiting after it', a.js('HXA.App.pendingName()') == '')
    P0 = a.js("(a=>[a.w,a.h])(HXA.Frame.size(false))"); a.tap('9:16'); P1 = a.js("(a=>[Math.round(a.w),Math.round(a.h)])(HXA.Frame.size(false))"); [a.tap('rotate ↻') for _ in range(2)]; P2 = a.js("(a=>[Math.round(a.w),Math.round(a.h)])(HXA.Frame.size(false))"); ok('9:16 turned twice is as big as it was', P1 == P2, [P1, P2])
    a.tap('4:5'); a.tap('rotate ↻'); r = a.js("HXA.Frame.aspect(false)"); ok('a chosen shape stays that shape when turned', abs(r - .8) < .002 and a.js("HXA.Frame.fits(HXA.Plates.state.frame.crop)"), r); a.close()

@t
def save_words(pw):
    a = App(pw); a.load('big_48mp.jpg'); sh, note, f = a.save('big.jpg'); s = Image.open(f).size; ok('48 megapixels: the size shown is the size of the file', f'{s[0]} × {s[1]}' in sh, [sh, note, s]); a.close()
    a = App(pw); a.load(R + 'plates/colour_top.jpg', 'square.jpg', ms=400); a.p.click('#save'); a.w(); a.dial('original')
    r = a.js("""async()=>{const E=HXA.Export,o=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(...x){o.apply(this,x);HXA.App.setMode('layers');HXA.App.setBlend('difference');HXA.App.setMode('save')};await HXA.App.saveTo('roll');HTMLCanvasElement.prototype.toBlob=o;return [E.isReady(),valueLine.textContent]}""")
    ok('the picture changed while the file was made: the old file is thrown away', not r[0] and 'ready' not in r[1], r); a.close()

@t
def sixth_layer(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); a.load('square.jpg', 'landscape_4x3.jpg', 'grey.jpg', 'wide_16x9.jpg', 'tall_9x16.jpg', add=True, ms=500)
    r = a.js("(()=>{const w=document.querySelector('.deckRow .word.lit'),b=w.getBoundingClientRect(),d=w.parentElement.getBoundingClientRect();return [w.textContent,b.left>=d.left-1&&b.right<=d.right+1]})()"); ok('the sixth layer is chosen in view', r == ['layer 6', True], r); a.close()

@t
def fresh_files(pw):
    a = App(pw); v = a.js("HXA.DB.version.slice(1)"); f = a.js("[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e=>e.getAttribute('src')||e.getAttribute('href'))"); ok('every file is asked for by this version, so a phone never mixes two builds', all(x.endswith('?v=' + v) for x in f), [v, len(f)]); a.close()

@t
def guide(pw):
    a = App(pw); g = a.js("HXA.Guide.pages.map(p=>p.join(' '))"); w = ' '.join(g); a.p.click('#guideBtn'); a.w(); v = a.js("guide.innerText"); a.shot('guide_list'); a.p.locator('#guide button').filter(has_text='what changed').click(); a.w(); c = a.js("guide.innerText"); a.shot('guide_changes'); V = a.js("HXA.DB.version")
    ok('the guide fits the app: mask, zoom, perspective, where the photo is, the version and its patches', 'nothing to apply' not in w and '800 %' in w and 'vertical tips' in w and 'nowhere else' in w and V in v and c.count('HXA α') >= 5 and c.split('\n')[2 if not c.split('\n')[1] else 1].strip() == 'HXA ' + V, c[:120]); a.close()

if __name__ == '__main__':
    serve()
    with sync_playwright() as pw:
        for n in sys.argv[1:] or C:
            print('##', n, flush=True)
            try: C[n](pw)
            except Exception as e: ok(n + ' ran to its end', False, str(e)[:300])
    done('found_check')
