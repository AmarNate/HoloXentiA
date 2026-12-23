"""Kept work: what is on the bench after a reload, a killed app, a full or refused store, in two tabs. python3 keep_check.py [name ...]"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from h import *
C = {}
def t(f): C[f.__name__] = f; return f
ST = "(()=>{const s=HXA.Plates.state;return {plates:s.plates.map(p=>[p.name,p.blend,p.opacity,p.scale,p.move,p.hidden,p.mask]),lines:s.lines.length,at:s.at,sel:s.sel,mode:s.mode,adj:s.adj,frame:s.frame,trial:s.trial&&s.trial.kind,look:s.look&&s.look.strength,painted:HXA.Adjust.painted()}})()"
def back(a, ms=1500):
    a.p.reload(); a.p.wait_for_function("()=>window.HXA&&HXA.Keep&&!HXA.Keep.waking()", timeout=30000); a.w(ms); a.js(JS)

@t
def whole_bench(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.load('square.jpg', 'transparent.png', add=True); a.js("()=>{const p=HXA.Plates.state.plates;Object.assign(p[1],{opacity:.6,scale:1.4,name:'dust',move:{x:.1,y:-.05}});HXA.App.setBlend('overlay')}")
    a.tap('mask'); a.tap('apply'); a.sec('effects'); a.pick('glow'); a.tap('mask'); a.tap('apply'); a.tap('apply glow'); a.sec('adjust'); a.dial('dodge & burn'); a.w(200); a.drag(150, 250, 260, 300); a.tap('apply', True); a.tap('frame'); a.dial('straighten'); a.slide(.6); a.tap('apply', True); a.sec('looks'); a.w(300); a.pick('film'); a.slide(.7); a.tap('apply'); a.sec('effects'); a.pick('grain'); a.tap('apply'); a.undo(); a.sec('layers'); a.w(400); a.snap('b'); s0 = a.js(ST); r = a.js("T.s.b.dim"); px = a.js("()=>{let h=0;const p=T.s.b;for(let i=0;i<p.length;i++)h=(h*31+p[i])|0;return h}")
    back(a); s1 = a.js(ST); a.snap('c'); q = a.js("()=>{let h=0;const p=T.s.c;for(let i=0;i<p.length;i++)h=(h*31+p[i])|0;return h}")
    ok('three layers, five steps, one undone: the same bench after a reload', s0 == s1, {k: [s0[k], s1[k]] for k in s0 if s0[k] != s1[k]}); ok('and the same picture, every pixel', px == q, [px, q, r, a.js("T.s.c.dim")])
    a.redo(); ok('the undone step is still there to redo', a.js("HXA.Plates.state.at") == s0['at'] + 1); ok('no page errors', not a.errs, a.errs)
    n, note, f = a.save('kept.jpg'); ok('the full-size save works from the photo that came back', f is not None, [n, note]); a.close()

@t
def being_tried(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.sec('effects'); a.pick('fade'); a.slide(.9); a.w(500); v = a.js("HXA.Plates.state.effects[0].v.amount"); back(a); ok('an effect being tried comes back being tried', a.mode() == 'effects' and a.js(ST)['trial'] == 'effect' and abs(a.js("HXA.Plates.state.effects[0].v.amount") - v) < .01, [a.mode(), v]); a.tap('cancel'); ok('and cancel throws it away', a.js(ST)['trial'] is None and a.js("HXA.Plates.state.effects.length") == 0)
    a.sec('adjust'); a.dial('contrast'); a.slide(.8); a.dial('dodge & burn'); a.w(200); a.drag(150, 250, 260, 300); a.w(500); a.snap('b'); h = "n=>{let h=0;const p=T.s[n];for(let i=0;i<p.length;i++)h=(h*31+p[i])|0;return h}"; x = a.js(h, 'b'); back(a); a.snap('c'); y = a.js(h, 'c'); s = a.js(ST); ok("adjust's waiting changes and strokes come back waiting", a.mode() == 'adjust' and s['adj']['contrast'] > 0 and s['painted'] and x == y, [a.mode(), s['adj']['contrast'], s['painted'], x == y])
    a.p.click('#back'); a.w(); a.sec('looks'); a.w(400); a.pick('neon'); a.slide(.5); a.w(500); back(a); s = a.js(ST); ok('a look being tried comes back being tried', a.mode() == 'looks' and s['look'] and abs(s['look'] - .5) < .03, [a.mode(), s['look']]); a.tap('cancel')
    a.sec('layers'); a.load('square.jpg', add=True); a.tap('mask'); a.dial('size'); a.slide(.9); a.w(500); back(a); s = a.js(ST); ok('a mask not applied yet is not there after a reload, its layer is', s['plates'][1][6] is None and a.mode() in ('layers', 'closed'), [s['plates'][1][6], a.mode()]); a.close()

@t
def at_once(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.w(900); a.sec('effects'); a.pick('mono'); a.tap('apply'); n = []
    for i in range(3): a.pick('grain'); a.p.locator('#beam button').filter(has_text='apply').first.click(); back(a, 200); n.append(a.js("HXA.Plates.state.lines.length")); a.sec('effects') if a.mode() != 'effects' else None
    ok('reloaded the moment after apply, three times: nothing lost', n == [2, 3, 4], n); a.close()

@t
def full_store(pw):
    a = App(pw); a.w(500); d = a.touch(); o = a.p.url.rstrip('/'); d.send('Storage.overrideQuotaForOrigin', {'origin': o, 'quotaSize': 20000}); a.load('portrait_3x4.jpg'); a.w(1200); s = a.js("busy.textContent"); a.shot('full_store'); ok('no room: it says so where he looks, and names the way out', 'no room' in s and 'save it' in s, s)
    d.send('Storage.overrideQuotaForOrigin', {'origin': o, 'quotaSize': 900000000}); a.w(200); a.sec('effects'); a.pick('mono'); a.tap('apply'); a.w(6000); back(a); ok('room again: it is kept after all', a.js(ST)['lines'] == 1, a.js(ST)['lines']); a.close()

@t
def refused_store(pw):
    a = App(pw); a.p.add_init_script("Object.defineProperty(window,'indexedDB',{get(){throw new Error('refused')}})"); a.p.reload(); a.w(600); a.js(JS); a.load('portrait_3x4.jpg'); a.w(800); s = a.js("busy.textContent"); ok('a browser that keeps nothing: said once a photo is on the bench', 'keeps nothing' in s and not a.errs, [s, a.errs]); a.sec('effects'); a.pick('mono'); a.tap('apply'); ok('and everything else still works', a.js(ST)['lines'] == 1); a.close()

@t
def two_tabs(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.w(700); q = a.c.new_page(); q.goto(a.p.url); q.wait_for_timeout(1500); ok('a second tab opens an empty bench, not a copy of the first', q.evaluate("HXA.Plates.state.plates.length") == 0)
    q.set_input_files('#pick', PH + 'square.jpg'); q.wait_for_timeout(1200); a.sec('effects'); a.pick('mono'); a.tap('apply'); a.w(700); back(a); q.reload(); q.wait_for_timeout(2500)
    r = [a.js("[HXA.Plates.state.plates[0].W,HXA.Plates.state.lines.length]"), q.evaluate("[HXA.Plates.state.plates[0].W,HXA.Plates.state.lines.length]")]; ok('each tab gets its own bench back', r == [[1500, 1], [1200, 0]], r)
    q.close(); a.p.close(); z = a.c.new_page(); z.goto('http://127.0.0.1:%d/' % PORT); z.wait_for_timeout(2000); ok('both closed: the newest bench opens', z.evaluate("HXA.Plates.state.plates.length") == 1, z.evaluate("HXA.Plates.state.plates[0]&&HXA.Plates.state.plates[0].W")); a.close()

@t
def cannot_be_read(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.w(900); a.js("()=>new Promise(r=>{const o=indexedDB.open('hxa',1);o.onsuccess=()=>{const t=o.result.transaction('photo','readwrite'),s=t.objectStore('photo'),k=s.getAllKeys();k.onsuccess=()=>s.put({buf:new ArrayBuffer(9),type:'image/jpeg',name:'x'},k.result[0]);t.oncomplete=()=>{o.result.close();r()}}})"); back(a); s = a.js("busy.textContent"); ok('a kept photo that cannot be read: said, and the bench is empty', 'could not' in s and a.js("HXA.Plates.state.plates.length") == 0, s)
    a.load('square.jpg'); a.w(900); n = a.js("()=>new Promise(r=>{const o=indexedDB.open('hxa',1);o.onsuccess=()=>{const g=o.result.transaction('bench').objectStore('bench').getAll();g.onsuccess=()=>r(g.result.length)}})"); ok('the unreadable one is set aside, not written over', n == 2, n); back(a); ok('and the new photo is the one that comes back', a.js("HXA.Plates.state.plates[0].W") == 1200); a.close()

@t
def start_over(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.w(900); a.p.click('#x'); a.w(); a.p.click('#back'); a.p.click('#back'); a.w(900); n = a.js("()=>new Promise(r=>{const o=indexedDB.open('hxa',1);o.onsuccess=()=>{const g=o.result.transaction('photo').objectStore('photo').count();g.onsuccess=()=>r(g.result)}})"); back(a); ok('start over: the photo is off the device too, and the bench opens empty', n == 0 and a.js("HXA.Plates.state.plates.length") == 0 and a.js("busy.textContent") == '', n); a.close()

@t
def how_big(pw):
    a = App(pw); a.load('big_48mp.jpg'); a.w(2500); t0 = time.time(); back(a, 0); ok('a 48 megapixel photo comes back', a.js("HXA.Plates.state.plates[0].W") == 6048, '%.1f s' % (time.time() - t0)); a.close()

@t
def names_refused(pw):
    a = App(pw); a.p.add_init_script("navigator.locks.request=()=>Promise.reject(new DOMException('no','SecurityError'));Object.defineProperty(window,'indexedDB',{get(){throw new Error('refused')}})"); a.p.reload(); a.w(700); a.js(JS)
    ok('a browser that refuses everything: the X still opens the picker', not a.js("HXA.Keep.waking()")); a.load('portrait_3x4.jpg'); ok('and a photo loads', a.js("HXA.Plates.state.plates.length") == 1); a.close()
    a = App(pw); a.p.add_init_script("indexedDB.open=()=>({})"); a.p.reload(); a.w(5000); ok('a store that never answers: HXA starts without it', not a.js("HXA.Keep.waking()")); a.close()

@t
def second_reload(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.w(900); a.sec('effects'); n = []
    for i in range(2):
        a.pick('grain'); a.p.locator('#beam button').filter(has_text='apply').first.click(); back(a, 0); a.p.reload(); a.p.wait_for_function("()=>window.HXA&&HXA.Keep&&!HXA.Keep.waking()"); a.w(700); a.js(JS); n.append(a.js("HXA.Plates.state.lines.length")); a.sec('effects') if a.mode() != 'effects' else None
    ok('reloaded at once, then again untouched: the newest step is still there', n == [1, 2], n); a.close()

@t
def too_heavy(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.w(900); i = a.js("sessionStorage.getItem('hxa.bench')"); a.p.add_init_script("if(!sessionStorage.once){sessionStorage.once=1;localStorage.setItem('hxa.waking','%s:2')}" % i); back(a); ok('a photo that closed HXA twice while opening is set aside, and HXA opens', 'set aside' in a.js("busy.textContent") and a.js("HXA.Plates.state.plates.length") == 0, a.js("busy.textContent"))
    a.load('square.jpg'); a.w(2200); back(a); ok('the next photo is kept as ever', a.js("HXA.Plates.state.plates[0].W") == 1200); a.close()

@t
def over_at_once(pw):
    a = App(pw); a.load('portrait_3x4.jpg'); a.w(900); a.p.click('#x'); a.w(); a.p.click('#back'); a.p.click('#back'); back(a); ok('start over, reloaded the same moment: the photo does not return', a.js("HXA.Plates.state.plates.length") == 0); a.close()

if __name__ == '__main__':
    serve()
    with sync_playwright() as pw:
        for n in sys.argv[1:] or C:
            print('##', n, flush=True)
            try: C[n](pw)
            except Exception as e: ok(n + ' ran to its end', False, str(e)[:300])
    done('keep_check')
