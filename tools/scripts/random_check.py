"""Undo and redo under random work: 60 steps, back to the start and forward again, every picture compared."""
import sys, os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from h import *
import random
serve(); seed=int(sys.argv[1]) if len(sys.argv)>1 else 11; N=int(sys.argv[2]) if len(sys.argv)>2 else 60; rnd=random.Random(seed)
with sync_playwright() as pw:
    a=App(pw); a.load('portrait_3x4.jpg','square.jpg'); S=a.js; a.snap('s0'); n=0; names=[]
    fx=S("HXA.DB.effectOrder"); looks=['none','neon','film','silver','dusk','mono','THEE']
    def step():
        k=rnd.choice(['fx','fx','fx','adj','adj','stroke','retouch','retouch','look','frame','undo','trialdrop'])
        if k in('fx','trialdrop'):
            a.sec('effects') if a.mode()!='effects' else None; i=rnd.choice(fx); a.pick(i)
            for _ in range(rnd.randint(0,2)): a.slide(rnd.uniform(.05,.95))
            if rnd.random()<.3: a.tap('mask'); a.slide(rnd.uniform(.1,.9)); a.tap('apply',True)
            if k=='trialdrop': a.tap('cancel'); return 'cancelled '+i
            a.tap('apply'); return i
        if k=='adj':
            a.sec('adjust') if a.mode()!='adjust' else None; g=rnd.choice(['light','colour','detail']); a.tap(g)
            o=rnd.choice({'light':['exposure','contrast','shadows','blacks'],'colour':['warmth','tint','saturation'],'detail':['clarity','texture','dehaze','noise']}[g]); a.dial(o); a.slide(rnd.choice([rnd.uniform(.1,.4),rnd.uniform(.6,.9)])); a.tap('apply',True); return o
        if k=='stroke':
            a.sec('adjust') if a.mode()!='adjust' else None; a.tap('light'); a.dial('dodge & burn'); a.tap(rnd.choice(['dodge','burn']),True); B=a.box(); x=B['x']+B['width']*rnd.uniform(.2,.7); y=B['y']+B['height']*rnd.uniform(.2,.7); a.drag(x,y,x+60,y+30); a.tap('apply',True); return 'strokes'
        if k=='retouch':
            a.sec('adjust') if a.mode()!='adjust' else None; a.tap('retouch'); t=rnd.choice(['blemish fix','smooth','reshape','stamp']); a.dial(t); a.w(60); B=a.box(); n=rnd.randint(1,3)
            for _ in range(n+(t=='stamp')): x=B['x']+B['width']*rnd.uniform(.2,.7); y=B['y']+B['height']*rnd.uniform(.2,.7); a.drag(x,y,x+rnd.uniform(-40,40),y+rnd.uniform(-40,40))
            if S("document.querySelector('.groups').lastChild.disabled"): return 'retouch nothing'
            a.tap('apply',True); return 'retouch '+t
        if k=='look':
            a.sec('looks') if a.mode()!='looks' else None; i=rnd.choice(looks); a.pick(i)
            if i!='none': a.slide(rnd.uniform(.2,.95))
            a.tap('apply'); return 'look '+i
        if k=='frame':
            a.sec('adjust') if a.mode()!='adjust' else None; a.tap('frame'); c=rnd.choice(['rot','flip','ang','ratio','tip'])
            if c=='rot': a.tap('rotate ↻')
            elif c=='flip': a.tap('flip ⇋')
            elif c=='ang': a.dial('straighten'); a.slide(rnd.uniform(.3,.7))
            elif c=='tip': a.dial(rnd.choice(['vertical','horizontal'])); a.slide(rnd.uniform(.2,.8))
            else: a.tap(rnd.choice(['1:1','4:5','9:16','original']),True)
            if S("document.querySelector('.groups').lastChild.disabled"): return 'frame nothing'
            a.tap('apply',True); return 'frame '+c
        if S("HXA.Plates.state.at"): a.undo(); return 'UNDO'
        return '-'
    t0=time.time()
    while S("HXA.Plates.state.at")<N and time.time()-t0<330 and len(names)<N*3:
        try: names.append(step())
        except Exception as e: names.append('EXC '+str(e)[:120]); print(names[-1]); a.shot('random_exc'); break
    print('steps',len(names),names)
    a.sec('layers'); L=S("HXA.Plates.state.at"); lines=S("HXA.Plates.state.lines.length"); 
    if S("HXA.History.canRedo()"): pass
    a.snap('p%d'%L); t1=time.time()
    bad=[]
    for i in range(L-1,-1,-1): a.undo(); a.snap('p%d'%i)
    d=a.diff('s0','p0'); ok('undo all the way back = the start',d['max']==0,[L,d]); ok('undo stops at 0',S("undo.disabled"))
    for i in range(1,L+1):
        a.redo(); a.snap('q'); d=a.diff('q','p%d'%i)
        if d['max']>0: bad.append([i,d,S("(i=>{const l=HXA.Plates.state.lines[i-1];return l.kind+(l.e?.id||l.section||l.name||'')})("+str(i)+")")])
    ok('redo all the way: every picture the same',not bad,[L,bad[:6]])
    print('walk took',round(time.time()-t1,1),'s for',2*L,'steps'); ok('no page errors',not a.errs,a.errs[:3]); a.close()
done('t3_random_%d'%seed)
