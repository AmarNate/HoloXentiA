"""Shared hands for the HXA checks: serves the repo itself (HXA_DIR checks another folder), opens it at phone size, presses real controls, reads the picture."""
import threading, http.server, functools, re, os, sys, json, time, io
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); DIR=os.path.abspath(os.environ.get('HXA_DIR',os.path.join(HERE,'..')))
R=HERE+'/out/'; PH=R+'photos/'; EV=R+'evidence/'; PORT=int(os.environ.get('HXA_PORT',8102))
for d in(PH,R+'plates/',EV): os.makedirs(d,exist_ok=True)
ARGS=["--use-angle=swiftshader","--enable-unsafe-swiftshader"]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def serve(root=DIR,port=PORT):
    http.server.ThreadingHTTPServer.allow_reuse_address=True
    s=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Q,directory=root))
    threading.Thread(target=s.serve_forever,daemon=True).start(); return s
JS="""
window.T={s:{},
 px(){HXA.Compositor.draw();const c=document.getElementById('plate'),g=c.getContext('webgl2'),p=new Uint8Array(c.width*c.height*4);g.bindFramebuffer(g.FRAMEBUFFER,null);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,p);return p},
 snap(n){T.s[n]=T.px();const c=document.getElementById('plate');T.s[n].dim=c.width+'x'+c.height;return T.s[n].dim},
 diff(a,b){a=T.s[a];b=T.s[b];if(a.length!==b.length||a.dim!==b.dim)return {size:a.dim+' vs '+b.dim,max:999,mean:999,pct:100};let m=0,t=0,n=0;for(let i=0;i<a.length;i+=4){let d=0;for(let c=0;c<3;c++){const e=Math.abs(a[i+c]-b[i+c]);t+=e;if(e>d)d=e}if(d>m)m=d;if(d>2)n++}return {max:m,mean:t/(a.length*.75),pct:400*n/a.length}},
 mean(n){const a=T.s[n];const m=[0,0,0];for(let i=0;i<a.length;i+=4){m[0]+=a[i];m[1]+=a[i+1];m[2]+=a[i+2]}return m.map(v=>v*4/a.length)}
};"""
class App:
    def __init__(s,pw,dpr=1,url='http://127.0.0.1:%d/'%PORT,w=402,h=874,mobile=True,args=(),**k):
        s.b=pw.chromium.launch(channel='chrome',args=ARGS+list(args))
        s.c=s.b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,is_mobile=mobile,has_touch=mobile,accept_downloads=True,**k)
        s.p=s.c.new_page(); s.errs=[]; s.warn=[]; s.req=[]
        s.p.on('pageerror',lambda e:s.errs.append(str(e))); s.p.on('console',lambda m:(s.warn.append(m.type+': '+m.text) if m.type in('error','warning') else None)); s.p.on('request',lambda r:s.req.append(r.url))
        s.p.goto(url); s.p.wait_for_timeout(300); s.js(JS)
    def js(s,e,a=None): return s.p.evaluate(e,a) if a is not None else s.p.evaluate(e)
    def w(s,ms=120): s.p.wait_for_timeout(ms)
    def load(s,*f,add=False,ms=None):
        s.js("document.getElementById('pick').value='';document.getElementById('add').value=''")
        s.p.set_input_files('#add' if add else '#pick',[x if '/' in x else PH+x for x in f])
        s.p.wait_for_function("()=>document.getElementById('busy').textContent!=='loading'",timeout=60000); s.w(ms or 200)
    def sec(s,i): s.p.click('#sec-'+i); s.w()
    def mode(s): return s.js("HXA.Plates.state.mode")
    def tap(s,t,exact=False):
        rx=re.compile(r'^\s*'+re.escape(t)+(r'\s*$' if exact else ''))
        s.p.locator('#beam button').filter(has_text=rx).first.click(timeout=5000); s.w()
    def pick(s,i): s.p.locator(f'.pick[data-id="{i}"]').first.click(timeout=5000); s.w()
    def dial(s,n):
        for _ in range(20):
            a=s.js("n=>{const w=[...document.querySelectorAll('.dial .word')];return [w.findIndex(x=>x.classList.contains('lit')),w.findIndex(x=>x.textContent.replace(' •','')===n)]}",n)
            if a[1]<0: raise Exception('no dial word '+n)
            if a[0]==a[1]: return
            b=s.p.locator('.dial .word').nth(a[0]+(1 if a[1]>a[0] else -1)).bounding_box(); s.p.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2); s.w(60)
        raise Exception('dial stuck '+n)
    def slide(s,f,i=0):
        b=s.p.locator('#beam .track').nth(i).bounding_box(); s.p.mouse.click(b['x']+b['width']*f,b['y']+b['height']/2); s.w(80)
    def val(s): return s.js("(document.getElementById('valueLine')||{}).textContent")
    def hint(s): return s.js("(document.getElementById('hintLine')||{}).textContent")
    def hold(s,loc,ms=650):
        b=loc.bounding_box(); s.p.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2); s.p.mouse.down(); s.w(ms); s.p.mouse.up(); s.w()
    def drag(s,x0,y0,x1,y1,n=8,up=True):
        s.p.mouse.move(x0,y0); s.p.mouse.down()
        for i in range(1,n+1): s.p.mouse.move(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n)
        if up: s.p.mouse.up(); s.w()
    def box(s): return s.p.locator('#touch').bounding_box()
    def touch(s):
        s.cdp=getattr(s,'cdp',None) or s.c.new_cdp_session(s.p); return s.cdp
    def pinch(s,cx,cy,d0,d1,n=6):
        c=s.touch(); P=lambda d:[{'x':cx-d,'y':cy,'id':1},{'x':cx+d,'y':cy,'id':2}]
        c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':P(d0)})
        for i in range(1,n+1): c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':P(d0+(d1-d0)*i/n)})
        c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); s.w(150)
    def snap(s,n): return s.js("n=>T.snap(n)",n)
    def diff(s,a,b): return s.js("([a,b])=>T.diff(a,b)",[a,b])
    def undo(s): s.p.click('#undo'); s.w(60)
    def redo(s): s.p.click('#redo'); s.w(60)
    def shot(s,n): s.p.screenshot(path=EV+n+'.png')
    def save(s,name,ratio='original',dest='camera roll',timeout=120000):
        if s.mode()!='save': s.p.click('#save'); s.w()
        s.dial({'original':'original','post':'4:5 post','story':'9:16 story'}[ratio]); shown=s.val(); s.tap(dest)
        s.p.wait_for_function("()=>HXA.Export.isReady()||/could not/.test((document.getElementById('valueLine')||{}).textContent)",timeout=timeout)
        note=s.val()
        if 'could not' in note: return shown,note,None
        with s.p.expect_download() as d: s.tap(dest)
        f=EV+name; d.value.save_as(f); s.w(); return shown,note,f
    def close(s): s.b.close()
OUT=[]
def ok(n,c,proof=''):
    OUT.append([n,bool(c),str(proof)]); print(('PASS ' if c else 'FAIL ')+n+' | '+str(proof)[:400],flush=True)
def done(name):
    json.dump(OUT,open(EV+name+'.json','w'),ensure_ascii=False,indent=1); print(name,'PASS',sum(x[1] for x in OUT),'FAIL',sum(not x[1] for x in OUT))
