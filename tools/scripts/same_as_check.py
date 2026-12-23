"""The same steps on the build before (HXA_OLD, a folder) and on this one: is every picture the same, pixel for pixel?"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from h import *
H = "()=>{const p=T.px();let h=0;for(let i=0;i<p.length;i++)h=(h*31+p[i])|0;return h}"
def walk(a):
    out = {}; S = lambda n: out.__setitem__(n, a.js(H))
    a.js("()=>{Math.random=()=>0.5}"); a.load('portrait_3x4.jpg', 'square.jpg'); a.w(300); S('two layers')
    for b in a.js("HXA.DB.blends"): a.js("b=>HXA.App.setBlend(b)", b); a.w(30); S('blend ' + b)
    a.js("HXA.App.setBlend('screen')"); a.sec('effects')
    for e in a.js("HXA.DB.effectOrder"): a.pick(e); S('trying ' + e); a.tap('mask'); S(e + ' with a mask'); a.tap('apply'); a.tap('apply'); S('applied ' + e)
    a.sec('adjust')
    for g in ('light', 'colour', 'detail'):
        a.tap(g)
        for o in a.js("g=>HXA.DB.adjust[g].filter(q=>q[4]=='x'||q[4]=='ev').map(q=>q[0])", g): a.js("k=>{const q=[...HXA.DB.adjust.light,...HXA.DB.adjust.colour,...HXA.DB.adjust.detail].find(r=>r[0]===k);HXA.App.setAdjValue(k,q[1]+(q[2]-q[1])*.8)}", o); S(o)
        a.js("HXA.App.changed('rows')"); a.tap('apply', True); S(g + ' applied')
    a.tap('light'); a.dial('dodge & burn'); a.w(200)
    for m in ('dodge', 'burn', 'erase'): a.js("m=>{HXA.Plates.state.brush.mode=m}", m); a.drag(130, 220, 270, 330, n=8); S(m)
    a.tap('apply', True); S('strokes applied'); a.tap('frame'); a.dial('straighten'); a.slide(.62); a.dial('vertical'); a.slide(.8); S('frame'); a.tap('apply', True); a.sec('looks'); a.w(400)
    for l in ('neon', 'film', 'silver', 'dusk', 'mono', 'THEE'): a.pick(l); S('look ' + l)
    a.tap('apply'); a.sec('layers'); S('the end')
    out['saved'] = a.js("async()=>{const C=HXA.Compositor,t=await C.stackFull(600,Math.round(600/HXA.Frame.aspect(false))),p=C.readOut(t,[0,0,1,1],t.w,t.h);C.free(t);let h=0;for(let i=0;i<p.length;i++)h=(h*31+p[i])|0;return h}")
    for i in range(6): a.undo(); a.w(80); S('undo %d' % i)
    return out
if __name__ == '__main__':
    old = os.environ.get('HXA_OLD')
    if not old: sys.exit('set HXA_OLD to the folder of the build before')
    serve(); serve(old, PORT + 1)
    with sync_playwright() as pw:
        a = App(pw); n = walk(a); a.close(); a = App(pw, url='http://127.0.0.1:%d/' % (PORT + 1)); o = walk(a); a.close()
    d = [k for k in n if n[k] != o.get(k)]; ok('%d pictures, the same steps on both builds: every pixel the same' % len(n), not d, d or 'none differs')
    done('same_as_check')
