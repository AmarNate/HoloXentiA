"""The save against the screen: the full-size file brought down to the screen's size, each effect and each adjust slider, portrait and landscape (3x phone)."""
import sys, os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from h import *
serve()
CMP="""async()=>{const C=HXA.Compositor,cv=document.getElementById('plate'),w=cv.width,h=cv.height,s=T.px(),z=HXA.Frame.size(false),W=Math.round(z.w),H=Math.round(z.h);
const t=await C.stackFull(W,H),p=C.readOut(t,[0,0,1,1],W,H);C.free(t);const a=document.createElement('canvas');a.width=W;a.height=H;a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.buffer),W,H),0,0);
const b=document.createElement('canvas');b.width=w;b.height=h;const g=b.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(a,0,0,w,h);const q=g.getImageData(0,0,w,h).data;
let sum=0,big=0,n=0,vs=0,vq=0;for(let y=1;y<h-1;y+=2)for(let x=1;x<w-1;x+=2){const i=((h-1-y)*w+x)*4,j=(y*w+x)*4;let d=0;for(let c=0;c<3;c++)d+=Math.abs(s[i+c]-q[j+c]);d/=3;sum+=d;if(d>12)big++;n++;vs+=Math.abs(s[i+1]-s[i+5]);vq+=Math.abs(q[j+1]-q[j+5])}
return {mean:+(sum/n).toFixed(2),far:+(100*big/n).toFixed(1),fineScreen:+(vs/n).toFixed(2),fineSave:+(vq/n).toFixed(2),scr:w+'x'+h}}"""
rows=[]
with sync_playwright() as pw:
    for f in sys.argv[1:] or ['landscape_4x3.jpg','portrait_3x4.jpg']:
        a=App(pw,dpr=3); a.load(f); a.sec('layers'); r=a.js(CMP); rows.append([f,'nothing',r]); print(f,'nothing',r,flush=True)
        for i in a.js("HXA.DB.effectOrder"):
            a.js("i=>{const e=HXA.FX.make(i);HXA.Plates.state.effects=[e];HXA.Plates.state.fxSel=0}",i); r=a.js(CMP); rows.append([f,i,r]); print(f,i,r,flush=True)
        a.js("HXA.Plates.state.effects=[]")
        for k,v in [('contrast',60),('shadows',80),('clarity',80),('texture',80),('texture',-80),('dehaze',60),('noise',80)]:
            a.js("([k,v])=>{HXA.Plates.state.adj=HXA.Plates.freshAdjust();HXA.Plates.state.adj[k]=v}",[k,v]); r=a.js(CMP); rows.append([f,f'{k} {v}',r]); print(f,k,v,r,flush=True)
        a.close()
json.dump(rows,open(EV+'t6_match.json','w'),indent=1)
