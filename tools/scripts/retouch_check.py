"""Retouch (α0.6), used with real fingers and proven on the picture. python3 retouch_check.py [name ...]; FACE=photo.jpg uses that photo beside the stand-ins."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from h import *
from PIL import Image
import numpy as np, base64
C = {}
def t(f): C[f.__name__] = f; return f
S = "HXA.Plates.state.retouch"
FULL = """async()=>{const z=HXA.Frame.size(false),w=Math.round(z.w),h=Math.round(z.h),t=await HXA.Compositor.stackFull(w,h),p=HXA.Compositor.readOut(t,[0,0,1,1],w,h);HXA.Compositor.free(t);
const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.buffer),w,h),0,0);return c.toDataURL('image/png')}"""
def full(a): return np.asarray(Image.open(io.BytesIO(base64.b64decode(a.js(FULL).split(',')[1]))).convert('RGB')).astype(int)
def far(p, q): return int(np.abs(p - q).max())
def open_(a, tool=None):
    if a.mode() != 'adjust': a.sec('adjust')
    a.tap('retouch'); a.w(150)
    if tool: a.dial(tool); a.w(100)
def size(a, tool, v, s=None): a.js("([t,v,s])=>{const b=HXA.Plates.state.retouch.set[t];b.size=v;if(s)b.strength=s;HXA.App.changed('rows')}", [tool, v, s])
def finger(a, pts, ms=0, up=True):
    """one finger on the photo; pts as shares of the photo on the screen"""
    c = a.touch(); B = a.box(); q = [{'x': B['x'] + B['width'] * x, 'y': B['y'] + B['height'] * y, 'id': 1} for x, y in pts]
    c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [q[0]]})
    for p in q[1:]: c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [p]})
    if ms: a.w(ms)
    if up: c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); a.w(120)
def along(xy, xx, yy):
    """how far each changed pixel is from the finger's path"""
    best = np.full(max(1, len(xx)), 1e9 if len(xx) else 0.)
    for (ax, ay), (bx, by) in zip(xy, list(xy[1:]) + [xy[-1]]):
        dx, dy = bx - ax, by - ay; k = np.clip(((xx - ax) * dx + (yy - ay) * dy) / max(dx * dx + dy * dy, 1e-9), 0, 1)
        if len(xx): best = np.minimum(best, np.hypot(xx - ax - k * dx, yy - ay - k * dy))
    return best
def two(a, how, x=.5, y=.5, hold=60, stroke=None):
    """one finger, then a second: 'tap' it stands still, 'pinch' they spread"""
    c = a.touch(); B = a.box(); P = lambda q, i: {'x': B['x'] + B['width'] * q[0], 'y': B['y'] + B['height'] * q[1], 'id': i}
    pts = stroke or [(x, y)]; c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [P(pts[0], 1)]})
    for q in pts[1:]: c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [P(q, 1)]}); a.w(30)
    a.w(hold); q = pts[-1]
    for i, d in enumerate((0, .1, .2, .3) if how == 'pinch' else (0,)): c.send('Input.dispatchTouchEvent', {'type': 'touchStart' if i == 0 else 'touchMove', 'touchPoints': [P((q[0] - d / 2, q[1]), 1), P((q[0] + .15 + d, q[1]), 2)]})
    c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); a.w(200)
def whole(a): a.p.click('#zoomBtn') if not a.js("zoomBtn.hidden") else None; a.w(120)
def top(a): return a.js("undo.textContent+' '+redo.textContent")
def line(x0, y0, x1, y1, n=8): return [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n + 1)]
def ops(a): return a.js(S + ".ops")
def hists(a): return a.js("[HXA.Plates.state.lines.length,HXA.Plates.state.at,document.getElementById('undo').textContent,document.getElementById('redo').textContent]")

@t
def every_tool(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a); a.snap('0'); o = full(a); h, w = o.shape[:2]
    ok('retouch: the whole photo above the deck', a.js("HXA.Light.L.plate.y+HXA.Light.L.plate.h<=HXA.Light.L.deckTop"))
    for tool, how, pts, ms in [('stamp', None, line(.6, .6, .7, .62), 0), ('blemish fix', None, [(.45, .4)], 0), ('smooth', None, line(.3, .3, .6, .4), 0), ('reshape', 'push', line(.4, .5, .55, .5), 0),
                               ('reshape', 'enlarge', [(.5, .4)], 700), ('reshape', 'reduce', [(.5, .4)], 700)]:
        a.dial(tool); key = 'blemish' if tool == 'blemish fix' else tool; size(a, key, 60, 100)
        if how: a.tap(how, True)
        if tool == 'stamp': ok('stamp asks for its source first', 'copy from' in a.hint(), a.hint()); finger(a, [(.3, .3)]); ok('the first tap picks the source, paints nothing, and a cross shows it', not ops(a) and a.js(S + ".src") and a.js("document.querySelectorAll('#over .from').length") == 1)
        n = len(ops(a)); finger(a, pts, ms); a.snap('1'); d = a.diff('0', '1'); p = ops(a)
        ok(f'{how or tool}: changes the picture under the finger', len(p) == n + 1 and d['max'] > 3, [d, len(p)])
        r = p[-1]['r'] * min(w, h) + 3; xy = np.array(p[-1]['p']).reshape(-1, 2) * [w, h]; f = full(a); ch = np.abs(f - o).max(2) > 0
        yy, xx = np.nonzero(ch); near = along(xy, xx, yy)
        ok(f'{how or tool}: outside the brush not one pixel changes (full size)', near.max() <= r, [round(float(near.max()), 1), 'brush', round(r, 1), int(ch.sum())])
        a.undo(); a.snap('2'); ok(f'{how or tool}: undo at the top takes the stroke back, exactly', a.diff('0', '2')['max'] == 0 and far(full(a), o) == 0, a.diff('0', '2'))
        a.redo(); a.snap('3'); ok(f'{how or tool}: redo brings it back, exactly', a.diff('1', '3')['max'] == 0, a.diff('1', '3')); a.undo()
    ok('no page errors', not a.errs, a.errs); a.close()

@t
def restore(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a, 'reshape'); a.snap('0'); size(a, 'reshape', 80, 60); finger(a, line(.4, .4, .5, .42)); a.snap('1'); size(a, 'reshape', 200, 100); a.tap('restore'); [finger(a, [(.46, .41)], 1500) for _ in range(2)]; a.snap('2')
    d = [a.diff('0', '1'), a.diff('0', '2')]; ok('restore puts a reshaped part back', d[0]['max'] > 20 and d[1]['max'] <= 6, d); a.close()

@t
def fix_lands_on_lift(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a, 'blemish fix'); finger(a, line(.3, .3, .5, .5), up=False); a.w(100); n = len(ops(a)); ring = a.js("document.querySelectorAll('#over .brushRing circle').length")
    a.touch().send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); a.w(150); p = ops(a); ok('blemish fix lands where the finger lifts, the ring shows while aiming', n == 0 and ring == 2 and len(p) == 1 and abs(p[0]['p'][0] - .5) < .02, [n, ring, p]); a.close()

@t
def pinch_leaves_nothing(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a)
    for tool in ('blemish fix', 'smooth', 'reshape', 'stamp'):
        a.dial(tool); a.p.click('#zoomBtn') if not a.js("zoomBtn.hidden") else None; a.w(100); B = a.box(); c = a.touch(); x, y = B['x'] + B['width'] / 2, B['y'] + B['height'] / 2
        one = {'x': x - 30, 'y': y, 'id': 1}; c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [one]}); a.w(60)
        for d in (30, 60, 90): c.send('Input.dispatchTouchEvent', {'type': 'touchStart' if d == 30 else 'touchMove', 'touchPoints': [{'x': x - d, 'y': y, 'id': 1}, {'x': x + 30 + d, 'y': y, 'id': 2}]})
        c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); a.w(150)
        ok(f'{tool}: a pinch zooms and leaves no mark', len(ops(a)) == 0 and a.js("HXA.Plates.state.view.z") > 1.5, [len(ops(a)), a.js("HXA.Plates.state.view.z")])
    ok('no page errors', not a.errs, a.errs); a.close()

@t
def under_the_finger(pw):
    a = App(pw, dpr=2)
    for name, prep in [('zoomed in', "HXA.Frame.setZoom(5,.35,.4)"), ('turned, mirrored, cropped and levelled', "HXA.Frame.turn();HXA.Frame.flip();HXA.Frame.setAngle(8);HXA.Frame.tryCrop({x:.3,y:.3,w:.4,h:.4})"), ('tipped by perspective', "HXA.Frame.setTip('vertical',60)")]:
        a.load('portrait_3x4.jpg') if a.js("HXA.Plates.state.plates.length") == 0 else (a.js("HXA.App.startOver()"), a.load('portrait_3x4.jpg'))
        open_(a, 'smooth'); a.js("()=>{" + prep + ";HXA.App.changed('layout')}"); a.w(200); a.dial('stamp'); size(a, 'stamp', 40, 100); a.snap('0'); finger(a, [(.3, .7)]); finger(a, [(.6, .3)]); a.snap('1')
        m = a.js("""()=>{const x=T.s['0'],y=T.s['1'],c=document.getElementById('plate'),w=c.width,h=c.height;let n=0,sx=0,sy=0;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])>4){n++;sx+=(i/4)%w;sy+=Math.floor(i/4/w)}return [n,sx/n/w,1-sy/n/h]}""")
        ok(f'{name}: the brush paints where the finger is', m[0] > 20 and abs(m[1] - .6) < .04 and abs(m[2] - .3) < .04, m)
    a.close()

@t
def after_a_reshape(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a, 'reshape'); size(a, 'reshape', 160, 100); finger(a, line(.35, .5, .6, .5)); a.dial('stamp'); size(a, 'stamp', 30, 100); a.snap('0'); finger(a, [(.2, .15)]); finger(a, [(.62, .5)]); a.snap('1')
    m = a.js("""()=>{const x=T.s['0'],y=T.s['1'],c=document.getElementById('plate'),w=c.width,h=c.height;let n=0,sx=0,sy=0;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])>4){n++;sx+=(i/4)%w;sy+=Math.floor(i/4/w)}return [n,sx/n/w,1-sy/n/h]}""")
    ok('painting on a reshaped part lands under the finger', m[0] > 20 and abs(m[1] - .62) < .03 and abs(m[2] - .5) < .03, m); a.close()

def spot(a, x, y): return a.js("([x,y])=>{const p=T.px(),c=document.getElementById('plate'),w=c.width,h=c.height;let s=0,n=0;const r=6,cx=Math.round(x*w),cy=Math.round((1-y)*h);for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const k=((cy+j)*w+cx+i)*4;s+=p[k]+p[k+1]+p[k+2];n++}return s/n/3}", [x, y])

@t
def painted_light_follows(pw):
    """dodge painted, then reshaped; and the other way round; applied out of order: the light stays on what it was painted on
    (without the carrying it is 75 levels off)"""
    a = App(pw, dpr=2)
    for first in ('light first', 'reshape first'):
        a.js("HXA.App.startOver()") if a.js("HXA.Plates.state.plates.length") else None; a.load('grey.jpg'); a.sec('adjust')
        def light(x):
            a.tap('light'); a.dial('dodge & burn'); a.js("HXA.Plates.state.brush={mode:'dodge',param:'size',size:40,strength:100}"); [finger(a, line(x, .5, x + .02, .5, 3)) for _ in range(3)]
        def push(): open_(a, 'reshape'); size(a, 'reshape', 240, 100); finger(a, line(.4, .5, .55, .5, 12))
        light(.4) if first == 'light first' else push(); push() if first == 'light first' else light(.55); a.snap('seen')
        a.js("HXA.App.applyAdjust('%s')" % ('retouch' if first == 'light first' else 'light')); a.w(100); a.snap('one'); a.js("['light','retouch'].forEach(g=>HXA.App.groupWaiting(g)&&HXA.App.applyAdjust(g))"); a.w(100); a.snap('both')
        d = [a.diff('seen', 'one'), a.diff('seen', 'both')]; ok(f'{first}, applied out of order: the painted light stays where he saw it', d[0]['max'] < 30 and d[1]['max'] < 30, d)
    a.close()

@t
def lines(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a, 'smooth'); a.snap('0'); size(a, 'smooth', 100, 100); finger(a, line(.3, .3, .6, .4)); a.dial('blemish fix'); finger(a, [(.5, .5)]); a.dial('reshape'); finger(a, line(.4, .6, .5, .6)); a.snap('w'); h0 = hists(a)
    ok('undo counts the strokes while retouching', h0[2] == 'undo 3', h0); w = a.js("[...document.querySelectorAll('.dial .word')].filter(x=>x.textContent.includes('•')).length"); ok('a dot on every tool used', w == 3, w)
    a.shot('retouch_waiting'); a.tap('apply', True); a.snap('a'); h1 = hists(a); ok('apply: one line, the same picture, the pass empty', h1[0] == 1 and a.diff('w', 'a')['max'] == 0 and not ops(a), [h1, a.diff('w', 'a')])
    a.undo(); a.snap('u'); ok('undo takes the whole pass back, exactly', a.diff('0', 'u')['max'] == 0, a.diff('0', 'u')); a.redo(); a.snap('r'); ok('redo: the same picture', a.diff('a', 'r')['max'] == 0)
    a.sec('effects'); a.pick('mono'); a.tap('apply'); a.undo(); a.snap('r2'); ok('effects on top come and go over it', a.diff('a', 'r2')['max'] == 0)
    open_(a, 'smooth'); finger(a, line(.2, .2, .4, .2)); a.sec('effects'); a.snap('l'); m = a.js("busy.textContent"); ok('leaving adjust drops the pass, and says how to get it back', a.diff('a', 'l')['max'] == 0 and 'redo' in m, m); a.shot('retouch_dropped')
    open_(a); a.redo(); ok('redo in retouch brings it back', len(ops(a)) == 1); a.tap('clear'); a.tap('sure?'); ok('clear asks, then takes every stroke', not ops(a)); a.redo(); ok('and one redo brings them all back', len(ops(a)) == 1)
    a.p.click('#save'); a.w(); ok('save asks about it', 'apply and save' in a.js("beam.textContent")); a.tap('apply and save'); ok('apply and save keeps it', a.mode() == 'save' and a.js("HXA.Plates.state.lines.at(-1).kind") == 'retouch')
    a.sec('looks'); a.w(300); a.sec('adjust'); a.tap('retouch'); finger(a, line(.3, .7, .5, .7)); a.snap('c0'); b = a.p.locator('#beam button').filter(has_text='hold to compare').bounding_box(); a.p.mouse.move(b['x'] + 20, b['y'] + 10); a.p.mouse.down(); a.w(200); a.snap('c1'); a.p.mouse.up(); a.w(200); a.snap('c2')
    ok('hold to compare: without the strokes, then back', a.diff('c0', 'c1')['max'] > 0 and a.diff('c0', 'c2')['max'] == 0, [a.diff('c0', 'c1'), a.diff('c0', 'c2')]); ok('no page errors', not a.errs, a.errs); a.close()

@t
def save_is_the_screen(pw):
    """each tool alone, read only inside its own stroke: the save has to be near the screen there, and far nearer than a save without the stroke"""
    a = App(pw, dpr=3); f = os.environ.get('FACE'); rng = np.random.default_rng(4); u = rng.normal(150, 26, (1500, 1200, 3)).clip(0, 255); im = Image.fromarray(u.astype('uint8')).resize((300, 375), Image.LANCZOS).resize((1200, 1500), Image.BICUBIC); im.save(PH + 'uneven.png')
    for ph in [x for x in (PH + 'uneven.png', 'landscape_4x3.jpg', 'tall_9x16.jpg', 'wide_16x9.jpg', f) if x]:
        a.js("HXA.App.startOver()") if a.js("HXA.Plates.state.plates.length") else None; a.load(ph); open_(a, 'stamp'); size(a, 'stamp', 60, 100); finger(a, [(.25, .25)]); bare = full(a); r = []
        for tool, pts in (('stamp', line(.6, .3, .7, .32)), ('blemish fix', [(.45, .55)]), ('smooth', line(.35, .5, .6, .55)), ('reshape', line(.4, .5, .5, .5))):
            a.dial(tool); size(a, 'blemish' if tool == 'blemish fix' else tool, 70, 100); finger(a, pts); fu = full(a); A, B, N = small(a, fu), screen(a), small(a, bare); m = np.abs(A - N).max(2) > 1.5
            good, without = (float(np.abs(A - B)[m].mean()), float(np.abs(N - B)[m].mean())) if m.any() else (0, 0); r.append([tool, round(good, 2), round(without, 2), int(m.sum())]); a.undo()
        if ph.endswith('uneven.png') or ph == f: ok(f'{os.path.basename(ph)}: every tool is in the save as on the screen', all(x[3] > 100 and x[1] < x[2] * .6 for x in r), r)
        else: ok(f'{ph}: the save is as near to the screen inside a stroke as a save can be', all(x[1] < max(2.5, x[2] * .8) for x in r), r)
    a.close()
def screen(a): return np.asarray(Image.open(io.BytesIO(base64.b64decode(a.js("()=>{HXA.Compositor.draw();return document.getElementById('plate').toDataURL('image/png')}").split(',')[1]))).convert('RGB')).astype(float)
def small(a, f): w, h = a.js("[plate.width,plate.height]"); return np.asarray(Image.fromarray(f.astype('uint8')).resize((w, h), Image.LANCZOS)).astype(float)

@t
def nothing_is_lost(pw):
    """what the cold review of α0.6 found, each played again"""
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a, 'smooth'); [finger(a, line(.3, y, .6, y)) for y in (.3, .5, .7)]; a.undo(); a.undo(); t0 = top(a)
    for tool in ('smooth', 'reshape', 'blemish fix'): a.dial(tool); two(a, 'pinch'); whole(a); two(a, 'tap')
    ok('a pinch or a second finger keeps what waits for redo', top(a) == t0 == 'undo 1 redo 2', [t0, top(a)])
    a.sec('layers'); a.w(100); open_(a); two(a, 'pinch'); whole(a); ok('a pass set aside survives a pinch', a.js(S + ".gone.length") > 0, top(a)); a.sec('layers'); a.sec('effects'); a.pick('mono'); a.tap('apply'); a.undo(); open_(a); a.redo(); ok('and an undo in the history', len(ops(a)) >= 1, top(a)); a.tap('clear'); a.tap('sure?')
    a.dial('reshape'); a.tap('enlarge', True); a.snap('0'); two(a, 'tap', hold=120); a.snap('1'); ok('a stroke taken back is gone from the picture too, and no ring stays', a.diff('0', '1')['max'] == 0 and not a.js("document.querySelectorAll('#over circle').length"), a.diff('0', '1'))
    two(a, 'tap', hold=900); n = len(ops(a)); a.w(300); p = len(ops(a)[-1]['p']) if n else 0; a.w(300); ok('a long hold stays when a second finger lands, and stops there', n == 1 and len(ops(a)[-1]['p']) == p and top(a).startswith('undo 1'), [n, p, top(a)]); a.tap('clear'); a.tap('sure?')
    a.dial('smooth'); two(a, 'tap', stroke=line(.2, .3, .7, .3, 12), hold=100); ok('a long stroke stays, and the top counts it', len(ops(a)) == 1 and top(a).startswith('undo 1'), top(a))
    a.dial('stamp'); finger(a, [(.2, .2)]); s0 = a.js(S + ".src"); a.tap('source'); two(a, 'pinch', .6, .6); whole(a); ok('a pinch does not move the source', a.js(S + ".src") == s0, [s0, a.js(S + ".src")]); a.tap('source') if a.js(S + ".picking") else None
    a.p.click('#x'); a.w(); a.undo(); r = top(a); a.redo(); ok('with the deck hidden undo and redo still go both ways', len(ops(a)) == 1, [r, top(a)]); a.p.click('#x'); a.w()
    a.dial('blemish fix'); n = len(ops(a)); finger(a, [(.5, .5)], up=False); a.touch().send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []}); a.w(200); ok('a touch the phone takes back leaves no mark', len(ops(a)) == n, [n, len(ops(a))])
    n = len(ops(a)); B = a.box(); a.p.mouse.move(B['x'] + 90, B['y'] + 90); a.p.mouse.down(); a.p.keyboard.press('Escape'); a.w(100); a.p.mouse.up(); a.w(200); open_(a); a.redo(); ok('Escape in the middle of an aim: the pass is set aside whole, nothing lands', len(ops(a)) == n, [n, len(ops(a)), a.mode()]); ok('no page errors', not a.errs, a.errs); a.close()

@t
def light_over_a_bend(pw):
    a = App(pw, dpr=2)
    for over in (True, False):
        a.js("HXA.App.startOver()") if a.js("HXA.Plates.state.plates.length") else None; a.load('grey.jpg'); a.sec('adjust'); a.tap('light'); a.js("HXA.App.setAdjValue('exposure',.4)") if over else None
        open_(a, 'reshape'); size(a, 'reshape', 240, 100); finger(a, line(.4, .5, .6, .5, 12)); a.tap('light'); a.dial('dodge & burn'); a.js("HXA.Plates.state.brush={mode:'dodge',param:'size',size:36,strength:100}"); a.snap('0'); [finger(a, [(.6, .5), (.605, .5)]) for _ in range(5)]; a.snap('1')
        m = a.js("""()=>{const x=T.s['0'],y=T.s['1'],c=document.getElementById('plate'),w=c.width;let n=0,s=0;for(let i=0;i<x.length;i+=4){const d=y[i]-x[i];if(d>6){n+=d;s+=d*((i/4)%w)}}return [n,s/n/w]}"""); ok('light painted over a waiting reshape lands under the finger' + (', exposure waiting too' if over else ''), m[0] > 100 and abs(m[1] - .6) < .025, m)
        open_(a); a.undo(); a.redo(); a.snap('2'); ok('undo and redo of the reshape under it: the same picture', a.diff('1', '2')['max'] == 0, a.diff('1', '2'))
    a.close()

@t
def damaged_pass(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); open_(a, 'smooth'); finger(a, line(.3, .3, .6, .4)); a.tap('apply', True); finger(a, line(.3, .5, .6, .5)); a.w(600)
    a.js("""()=>new Promise(r=>{const o=indexedDB.open('hxa',1);o.onsuccess=()=>{const t=o.result.transaction('bench','readwrite'),s=t.objectStore('bench'),g=s.getAll();g.onsuccess=()=>{for(const b of g.result){b.retouch.ops=[null,{t:'later',r:1,a:1,p:[.5,.5]},{t:'smooth',r:.1,a:1,p:[.5,'x']}].concat(b.retouch.ops);b.retouch.gone=null;b.retouch.set={stamp:{size:'big'}};b.lines[0].ops.push({t:'reshape',m:'melt',r:.1,a:1,p:[.5,.5]});b.time+=9999;s.put(b)}};t.oncomplete=()=>r()}})"""); a.p.add_init_script("for(const k of Object.keys(localStorage))if(k.startsWith('hxa.last.'))localStorage.removeItem(k)")
    a.p.reload(); a.p.wait_for_function("()=>window.HXA&&HXA.Keep&&!HXA.Keep.waking()", timeout=30000); a.w(900); ok('a damaged or newer pass: what can be read comes back, the rest is left out', len(ops(a)) == 1 and a.js("HXA.Plates.state.lines[0].ops.length") == 1 and a.js(S + ".set.stamp.size") == 44 and not a.errs, [ops(a), a.errs[:2]]); a.close()

@t
def comes_back(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a, 'smooth'); size(a, 'smooth', 100, 100); finger(a, line(.3, .3, .6, .4)); a.tap('apply', True); a.dial('reshape'); finger(a, line(.4, .6, .5, .6)); a.dial('blemish fix'); finger(a, [(.5, .5)]); a.dial('stamp'); finger(a, [(.2, .2)]); a.snap('b'); H = "n=>{let h=0;const p=T.s[n];for(let i=0;i<p.length;i++)h=(h*31+p[i])|0;return h}"; h0 = a.js(H, 'b'); s0 = a.js("JSON.stringify([%s.ops,%s.src,HXA.Plates.state.lines.length])" % (S, S)); a.w(500)
    a.p.reload(); a.p.wait_for_function("()=>window.HXA&&HXA.Keep&&!HXA.Keep.waking()", timeout=30000); a.w(1200); a.js(JS); a.snap('c'); ok('a reload in the middle of a pass: the pass, the source and the line come back, every pixel', a.js("JSON.stringify([%s.ops,%s.src,HXA.Plates.state.lines.length])" % (S, S)) == s0 and a.js(H, 'c') == h0 and a.js("HXA.Plates.state.adjGroup") == 'retouch', a.mode())
    a.undo(); ok('and undo still goes stroke by stroke', len(ops(a)) == 1); a.js("()=>{const e=document.getElementById('plate').getContext('webgl2').getExtension('WEBGL_lose_context');e.loseContext();setTimeout(()=>e.restoreContext(),100)}"); a.w(900); a.snap('g'); a.redo(); a.snap('g2'); ok('the graphics chip dropped and back: the same picture', a.js(H, 'g2') == h0); ok('no page errors', not a.errs, a.errs); a.close()

@t
def new_photo_under(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.load('square.jpg', add=True); open_(a, 'blemish fix'); finger(a, [(.5, .5)]); a.tap('apply', True); finger(a, [(.4, .4)]); a.sec('layers'); a.js("HXA.App.plateAction(0,'up')"); a.w(200)
    ok('another photo at the bottom: retouch made on the old one goes', not ops(a) and a.js("HXA.Plates.state.lines.length") == 0 and not a.errs, a.errs); a.js("HXA.App.startOver()"); a.load('square.jpg'); ok('start over: a clean pass', not ops(a) and a.js(S + ".src") is None); a.close()

@t
def edges_and_extremes(pw):
    a = App(pw, dpr=2); a.load('portrait_3x4.jpg'); open_(a, 'reshape'); size(a, 'reshape', 200, 100); finger(a, line(.02, .5, .4, .5)); finger(a, line(.5, .02, .5, .3)); f = full(a); a.js("HXA.Brush.setAside()"); o = full(a); e = max(far(f[0], o[0]), far(f[-1], o[-1]), far(f[:, 0], o[:, 0]), far(f[:, -1], o[:, -1])); ok('the photo\'s own edges stay where they are under a push', e <= 12, e)
    a.dial('blemish fix')
    for s, at in ((120, (.02, .02)), (120, (.99, .99)), (8, (.5, .5))): size(a, 'blemish', s, 100); finger(a, [at])
    ok('blemish fix in the corners and at both sizes', len(ops(a)) == 3 and not a.errs, [ops(a), a.errs]); a.close()
    for ph in ('one_px.jpg', 'tiny.jpg', 'panorama.jpg', 'tall_panorama.jpg', 'transparent.png', 'grey16.png'):
        a = App(pw); a.load(ph); open_(a, 'blemish fix'); finger(a, [(.5, .5)]); a.dial('smooth'); finger(a, line(.3, .5, .6, .5)); a.dial('reshape'); finger(a, line(.3, .5, .6, .5)); full(a); ok(f'{ph}: nothing breaks', not a.errs, a.errs); a.close()

@t
def light_and_dark(pw):
    for name, v in (('black', 3), ('white', 252)):
        im = Image.fromarray(np.full((1200, 900, 3), v, 'uint8')); f = PH + name + '_flat.png'; im.save(f); a = App(pw, dpr=2); a.load(f); open_(a, 'blemish fix'); o = full(a); finger(a, [(.5, .5)]); a.dial('smooth'); finger(a, line(.2, .5, .8, .5)); a.dial('reshape'); finger(a, line(.3, .5, .6, .5)); a.dial('stamp'); finger(a, [(.2, .2)]); finger(a, [(.7, .7)]); d = far(full(a), o); ok(f'a {name} photo: retouch adds no light and no stain', d <= 1, d); a.close()

@t
def fits(pw):
    """words whole and apart in every retouch state, on the three heights of the phone; and a height that changes in the middle of a stroke"""
    Q = """()=>{const r=e=>{const q=document.createRange();q.selectNodeContents(e);return q.getBoundingClientRect()},o=[],k=HXA.Light.L.s;const w=[...document.querySelectorAll('.deckRow .word,#valueLine,#hintLine')].filter(e=>e.textContent);
    for(const x of document.querySelectorAll('.deckRow'))if(x.scrollWidth>x.clientWidth+1)o.push(['long',x.textContent,x.scrollWidth,x.clientWidth]);for(let i=0;i<w.length;i++)for(let j=i+1;j<w.length;j++){const a=r(w[i]),b=r(w[j]);if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>0&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)o.push(['over',w[i].textContent,w[j].textContent])}
    const h=document.getElementById('hintLine');if(h&&h.scrollHeight>h.clientHeight+1)o.push(['hint cut',h.textContent]);const L=HXA.Light.L;if(L.plate.y+L.plate.h>L.deckTop)o.push('photo under deck');return o}"""
    for nm, h in (('home screen', 874), ('chrome, no row', 790), ('chrome with its row', 708)):
        a = App(pw, dpr=2, h=h); a.load('portrait_3x4.jpg'); a.sec('adjust'); a.js("()=>{const s=HXA.Plates.state;s.adj.exposure=1;s.adj.warmth=20;s.adj.clarity=20;HXA.Frame.setAngle(5);HXA.App.changed('layout')}"); open_(a, 'blemish fix'); finger(a, [(.5, .5)]); bad = []
        for tool in ('stamp', 'blemish fix', 'smooth', 'reshape'):
            a.dial(tool)
            for m in (('push', 'enlarge', 'reduce', 'restore') if tool == 'reshape' else ('',)):
                if m: a.tap(m, True)
                for p in ('strength', 'size'): a.tap(p, True); bad += [[tool, m] + x if isinstance(x, list) else x for x in a.js(Q)]
            if tool == 'stamp': finger(a, [(.3, .3)]); bad += a.js(Q)
            a.tap('clear'); bad += a.js(Q); a.w(3300); a.shot('fit_%d_%s' % (h, tool.split()[0]))
        ok(f'{nm} ({h}): every word whole, nothing over anything', not bad, bad[:5])
        a.dial('smooth'); finger(a, line(.3, .3, .5, .3), up=False); a.p.set_viewport_size({'width': 402, 'height': h - 60}); a.w(200); a.touch().send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); a.w(200); ok(f'{nm}: the height changes in the middle of a stroke: the stroke stays, nothing breaks', a.js(S + ".ops.at(-1).t") == 'smooth' and not a.errs and not a.js(Q), a.errs); a.close()

@t
def many(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); open_(a)
    a.js("""()=>{let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647,T=['blemish','smooth','stamp','reshape'];for(let i=0;i<40;i++){const o=[];for(let k=0;k<3;k++){const t=T[(i+k)%4],x=.2+r()*.6,y=.2+r()*.6;o.push({t,r:t==='reshape'?.2:.05,a:.6,p:t==='blemish'?[x,y]:[x,y,x+.05,y+.02,x+.1,y+.03],dx:.08,dy:.05,m:'push'})}HXA.History.add({kind:'retouch',ops:o})}HXA.App.changed('layout')}"""); a.w(500)
    r = a.js("async()=>{const o=[];for(let i=0;i<4;i++){const t=performance.now();HXA.App.undoRedo('undo');HXA.Compositor.draw();document.getElementById('plate').getContext('webgl2').readPixels(0,0,1,1,6408,5121,new Uint8Array(4));o.push(Math.round(performance.now()-t))}return o}"); ok('undo at 40 retouch steps of three strokes: under a second on the test machine', max(r) < 1000, r)
    k = a.js("JSON.stringify(HXA.Plates.state.lines).length"); ok('forty steps keep a few kilobytes', k < 60000, k); ok('the grids kept never pass sixteen', a.js("HXA.Reshape.kept()") <= 16); a.close()
    a = App(pw); a.load('portrait_3x4.jpg'); open_(a, 'smooth'); size(a, 'smooth', 140, 60); r = a.js("""()=>{const g=document.getElementById('plate').getContext('webgl2'),b=HXA.Plates.state.plates[0],at=(x,y)=>({x,y,sx:0,sy:0,sr:70,r:.19}),o=[];HXA.Compositor.draw();HXA.Brush.down(at(.2,.3));for(let i=1;i<=30;i++){HXA.Brush.move(at(.2+.6*((i%10)/10),.3+.4*i/30));const t=performance.now();HXA.Compositor.draw();g.readPixels(0,0,1,1,6408,5121,new Uint8Array(4));o.push(Math.round(performance.now()-t))}HXA.Brush.up();HXA.Compositor.draw();return o}"""); a.snap('s'); a.js("HXA.Brush.touched();HXA.Adjust.clearStrokes();HXA.Frame.setZoom(2,.5,.5);HXA.Compositor.draw();HXA.Frame.setZoom(1,.5,.5);HXA.Compositor.draw()"); a.snap('w'); print('  a wide smooth stroke, ms a move (software):', r); ok('smooth under a moving finger: the last move costs no more than the first ones, and the picture is the one worked out whole', max(r[-5:]) < max(r[:5]) * 2.5 + 60 and a.diff('s', 'w')['max'] <= 1, [r[:5], r[-5:], a.diff('s', 'w')]); a.close()

if __name__ == '__main__':
    serve(); want = sys.argv[1:] or list(C)
    with sync_playwright() as pw:
        for n in want:
            print('--', n, flush=True)
            try: C[n](pw)
            except Exception as e: ok(n + ' ran to its end', False, repr(e)[:300])
    done('retouch_check')
