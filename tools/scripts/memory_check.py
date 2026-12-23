"""Graphics memory (counted at the chip's own calls), history cost per step, precision through the chain, time per undo."""
import sys, os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from h import *
serve()
GLM="""(()=>{const P=WebGL2RenderingContext.prototype,M=window.GLM={live:new Map(),unit:0,b:{},progs:0,fbs:0,peak:0,cv:0,cvpx:0};
const w=(n,f)=>{const o=P[n];P[n]=function(...a){const r=o.apply(this,a);f.call(this,a,r);return r}};
w('createTexture',(a,r)=>M.live.set(r,0));w('deleteTexture',a=>M.live.delete(a[0]));w('activeTexture',a=>M.unit=a[0]);w('bindTexture',a=>M.b[M.unit]=a[1]);
w('texImage2D',a=>{const s=a.length>6?[a[3],a[4]]:[a[5].width,a[5].height];const t=M.b[M.unit];if(M.live.has(t))M.live.set(t,s[0]*s[1]*4);M.peak=Math.max(M.peak,M.mb())});
w('createFramebuffer',()=>M.fbs++);w('deleteFramebuffer',a=>{if(a[0])M.fbs--});w('createProgram',()=>M.progs++);
M.mb=()=>[...M.live.values()].reduce((x,y)=>x+y,0)/1048576;M.now=()=>({mb:+M.mb().toFixed(2),tex:M.live.size,fbs:M.fbs,progs:M.progs,peak:+M.peak.toFixed(1)});})()"""
with sync_playwright() as pw:
    a=App(pw,dpr=3); a.p.add_init_script(GLM); a.p.reload(); a.w(400); a.js(JS); G=lambda t:print('MEM',t,a.js("GLM.now()"),flush=True)
    a.load('portrait_3x4.jpg'); a.w(300); G('photo in'); a.sec('effects'); a.w(300); G('effects open')
    for i in range(6):
        a.pick(['glow','bokeh','halation','grain','zoom','glitch'][i]); a.tap('apply')
    G('6 effects applied'); m0=a.js("GLM.mb()")
    for i in range(6): a.undo()
    for i in range(6): a.redo()
    for i in range(3): a.sec('looks'); a.w(100); a.sec('effects'); a.w(100)
    G('after undo/redo x6, looks/effects x3'); ok('graphics memory does not creep over undo, redo and opening sections',abs(a.js("GLM.mb()")-m0)<1,[m0,a.js("GLM.mb()")])
    # one dodge & burn step
    a.sec('adjust'); a.dial('dodge & burn'); B=a.box(); base=a.js("GLM.mb()")
    for i in range(10):
        a.drag(B['x']+40+i*20,B['y']+80,B['x']+80+i*20,B['y']+140,n=3); a.tap('apply',True)
    a.w(200); n=a.js("GLM.mb()"); cv=a.js("HXA.Plates.state.lines.filter(l=>l.strokes&&l.strokes.painted).map(l=>JSON.stringify(l.strokes).length/1048576)"); print('STROKE STEPS',len(cv),'graphics MB per step',round((n-base)/10,2),'canvas MB per step',round(cv[0],4)); G('10 stroke steps')
    print('  => 50 painted steps would hold',round(50*((n-base)/10+cv[0])),'MB')
    a.js("(()=>{for(let i=0;i<200&&HXA.History.canUndo();i++)HXA.App.undoRedo('undo')})()"); a.w(200); G('all undone'); a.sec('effects'); a.pick('fade'); a.tap('apply'); a.w(200); G('new line (redo lines let go)'); ok('strokes of dropped lines leave the chip (6 MB of live masks stay)',a.js("GLM.mb()")<base+7,[base,a.js("GLM.mb()")])
    # retouch (α0.6): strokes, zoom, closing it, saving: what it held is let go
    a.sec('adjust'); a.tap('retouch'); m=a.js("GLM.mb()")
    for t in ('smooth','blemish fix','reshape'):
        a.dial(t)
        for i in range(4): a.drag(B['x']+60+i*30,B['y']+90,B['x']+120+i*30,B['y']+130,n=4)
    G('retouch, 12 strokes'); a.tap('apply',True); a.sec('layers'); a.w(200); r1=a.js("GLM.mb()"); a.sec('adjust'); a.tap('retouch'); a.drag(B['x']+60,B['y']+90,B['x']+120,B['y']+130,n=4); a.tap('apply',True); a.sec('layers'); a.w(200); r2=a.js("GLM.mb()"); G('retouch closed'); ok('retouch closed: nothing piles up on the chip',r2<=r1+.5,[m,r1,r2])
    # start over ten times
    r=[]
    for i in range(6):
        a.js("HXA.App.startOver()"); r.append(a.js("GLM.mb()")); a.load('portrait_3x4.jpg','square.jpg'); a.sec('effects'); a.w(50)
    print('START OVER',r); ok('starting over does not pile up graphics memory',r[-1]<=r[1]+.5,r)
    m=a.js("GLM.mb()")
    for i in range(3): a.save('mem.jpg')
    ok('three saves leave nothing behind',abs(a.js("GLM.mb()")-m)<1,[m,a.js("GLM.mb()"),'peak',a.js("GLM.peak")]); 
    # layers cost
    m=a.js("GLM.mb()"); a.load(*['landscape_4x3.jpg']*4,add=True,ms=500); print('LAYER COST graphics MB each',round((a.js("GLM.mb()")-m)/4,2),'canvas MB each',a.js("(p=>p.work.width*p.work.height*4/1048576)(HXA.Plates.state.plates.at(-1))"))
    print('errs',a.errs); a.close()
    # precision: a smooth ramp through a chain that should cancel out
    a=App(pw); a.load('gradient.png'); S=a.js; lv="n=>{const p=T.s[n],c=document.getElementById('plate'),w=c.width,y=(c.height>>1)*w*4,v=[];for(let x=0;x<w;x++)v.push(p[y+x*4+1]);let j=0;for(let x=1;x<w;x++)j=Math.max(j,Math.abs(v[x]-v[x-1]));return {levels:new Set(v).size,jump:j,width:w}}"
    a.snap('g0'); print('RAMP start',S(lv,'g0'))
    for k in range(1,7):
        for f in (.9,.1):
            a.sec('adjust') if a.mode()!='adjust' else None; a.tap('light'); a.dial('exposure'); a.js("f=>HXA.App.setAdjValue('exposure',f)",-2 if f==.9 else 2); a.js("HXA.App.applyAdjust('light')")
        a.snap('g%d'%k); print('RAMP after',2*k,'steps (-2 then +2 stops)',S(lv,'g%d'%k),'vs start',a.diff('g0','g%d'%k))
    d=a.diff('g0','g3'); ok('-2 and +2 stops three times gives the ramp back within 3 of 255',d['max']<=3,d)
    # undo time with many lines
    a.js("()=>{for(let i=0;i<30;i++){const e=HXA.FX.make(HXA.DB.effectOrder[i%15]);HXA.History.add({kind:'effect',e})}HXA.App.changed('layout')}"); a.w(300)
    t=S("async()=>{const o=[];for(let i=0;i<4;i++){const t=performance.now();HXA.App.undoRedo('undo');HXA.Compositor.draw();document.getElementById('plate').getContext('webgl2').readPixels(0,0,1,1,6408,5121,new Uint8Array(4));o.push(Math.round(performance.now()-t))}return o}"); print('UNDO ms with ~40 lines at 1x (test machine)',t); a.close()
done('t5_memory')
