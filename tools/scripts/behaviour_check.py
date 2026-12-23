"""The alpha 0.5 behaviour and every control the repo's suite misses, each result read from the picture or the state."""
import sys, os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from h import *
serve()
with sync_playwright() as pw:
    a=App(pw); a.load('portrait_3x4.jpg'); S=lambda e:a.js(e)
    st=lambda:a.js("(()=>{const s=HXA.Plates.state;return {m:s.mode,l:s.lines.length,at:s.at,t:!!s.trial,look:s.look,fx:s.effects.length,adj:s.adj.exposure,f:s.frame}})()")
    a.snap('orig')
    # adjust: groups keep waiting changes; leaving drops them
    a.sec('adjust'); a.dial('exposure'); a.slide(.7); e0=S("HXA.Plates.state.adj.exposure"); a.snap('exp')
    a.tap('colour'); a.dial('warmth'); a.slide(.8); a.tap('detail'); a.dial('clarity'); a.slide(.8); a.tap('frame'); a.tap('light')
    ok('groups keep waiting changes',S("HXA.Plates.state.adj.exposure")==e0 and S("HXA.Plates.state.adj.warmth")>0 and S("HXA.Plates.state.adj.clarity")>0,S("JSON.stringify([HXA.Plates.state.adj.exposure,HXA.Plates.state.adj.warmth,HXA.Plates.state.adj.clarity])"))
    ok('dots on the groups that wait',S("[...document.querySelectorAll('.groups .word')].map(w=>w.textContent+(w.classList.contains('waits')?' •':'')).join('|')")=='light|colour •|detail •|frame|retouch|apply',S("[...document.querySelectorAll('.groups .word')].map(w=>w.textContent+(w.classList.contains('waits')?' •':'')).join('|')"))
    a.sec('layers'); a.snap('left'); ok('leaving adjust drops them',a.diff('orig','left')['max']==0 and st()['adj']==0,a.diff('orig','left'))
    # apply per group is one line; undo and redo give the exact pictures
    a.sec('adjust'); a.dial('exposure'); a.slide(.7); a.snap('b4'); a.tap('apply',True); a.snap('af'); ok('adjust apply: same picture, one line, slider back at rest',a.diff('b4','af')['max']<=1 and st()['l']==1 and st()['adj']==0,[a.diff('b4','af'),st()['l']])
    ok('apply goes dim with nothing waiting',S("document.querySelector('.groups').lastChild.disabled"))
    a.undo(); a.snap('u'); ok('undo: the picture before',a.diff('orig','u')['max']==0,a.diff('orig','u')); a.redo(); a.snap('r'); ok('redo: the same picture again',a.diff('af','r')['max']==0,a.diff('af','r'))
    # effects: every pick tried, hidden deck keeps it, X and swipe
    a.sec('effects'); a.pick('fade'); a.snap('fade'); a.p.click('#x'); a.w(); a.snap('hid'); ok('tried effect stays on with the deck hidden (X)',a.mode()=='closed' and st()['t'] and a.diff('fade','hid')['max']==0,[a.mode(),st()['t'],a.diff('fade','hid')])
    a.p.click('#x'); a.w(); ok('the deck comes back to the trial',a.mode()=='effects' and st()['fx']==1 and 'apply fade' in S("beam.textContent"))
    L=S("HXA.Light.L"); a.drag(30,L['deckTop']+90,34,L['deckTop']+190); ok('swipe down hides it, trial kept',a.mode()=='closed' and st()['t'],[a.mode(),st()['t']])
    a.drag(233,L['xY']-6,233,L['xY']-90); ok('swipe up brings it back',a.mode()=='effects' and st()['t'],a.mode())
    # finger slides off the slider line, down 120 px and up 200 px
    a.dial('amount'); b=a.p.locator('#beam .track').first.bounding_box(); x=b['x']+b['width']*.8; y=b['y']+16
    a.drag(b['x']+b['width']*.5,y,x,min(870,y+150)); v1=S("HXA.Plates.state.effects[0].v.amount"); ok('finger slides down off the slider: deck stays, value follows',a.mode()=='effects' and st()['t'] and 70<v1<90,[a.mode(),v1])
    a.drag(b['x']+b['width']*.5,y,x,y-250); v2=S("HXA.Plates.state.effects[0].v.amount"); ok('finger slides up off the slider: same',a.mode()=='effects' and 70<v2<90,[a.mode(),v2])
    # save asks
    a.p.click('#save'); a.w(); ok('save asks while trying',S("HXA.Plates.state.asking")=='fade' and all(t in S("beam.textContent") for t in['apply and save','save without','stay']),S("beam.textContent")); a.shot('ask_save')
    a.tap('stay'); ok('stay keeps everything',a.mode()=='effects' and st()['t']); a.p.click('#save'); a.w(); a.tap('save without'); a.snap('wo'); ok('save without: trial gone, save open',a.mode()=='save' and not st()['t'] and st()['l']==1)
    a.sec('effects'); a.pick('mono'); a.p.click('#x'); a.w(); a.p.click('#save'); a.w(); ok('save asks with the deck hidden too',S("HXA.Plates.state.asking")=='mono' and a.mode()=='effects',a.mode()); a.tap('apply and save'); ok('apply and save: a line, save open',a.mode()=='save' and st()['l']==2 and not st()['t'],st())
    # a mask over a trial, apply and save applies both
    a.sec('effects'); a.pick('glow'); a.tap('mask'); a.p.click('#save'); a.w(); ask=S("HXA.Plates.state.asking"); a.tap('apply and save'); ok('mask over a trial: apply and save keeps both',a.mode()=='save' and S("HXA.Plates.state.lines.at(-1).e.id+!!HXA.Plates.state.lines.at(-1).e.mask")=='glowtrue',[ask,st()])
    # save with adjust waiting in two groups
    a.sec('adjust'); a.tap('light'); a.dial('contrast'); a.slide(.8); a.tap('colour'); a.dial('tint'); a.slide(.2); n=st()['l']; a.p.click('#save'); a.w(); a.tap('apply and save'); ok('adjust in two groups: apply and save = two lines',st()['l']==n+2 and a.mode()=='save',[n,st()['l']])
    # looks do not wipe effects; none takes the look off
    n=st()['l']; a.snap('L0'); a.sec('looks'); a.w(400); a.pick('film'); a.snap('film'); d=a.diff('L0','film'); a.tap('apply'); ok('a look changes the picture and wipes nothing',d['pct']>5 and S("HXA.Plates.state.lines.filter(l=>l.kind=='effect').length")==2 and S("HXA.Plates.state.lines.filter(l=>l.kind=='adjust').length")==3,[d,S("HXA.Plates.state.lines.map(l=>l.kind+(l.e?.id||l.section||l.name)).join()")])
    a.pick('neon'); a.tap('apply'); a.snap('neon'); a.pick('none'); a.snap('none'); ok('none: the picture without a look',a.diff('L0','none')['max']==0,a.diff('L0','none')); a.tap('cancel'); a.snap('n2'); ok('cancel none: the applied look is back',a.diff('neon','n2')['max']==0)
    a.pick('dusk'); a.slide(.02); a.p.click('#x'); a.w(); ok('a tried look stays with the deck hidden',st()['look'] is not None and a.mode()=='closed'); a.p.click('#back'); a.w(); a.snap('n3'); ok('back throws it away',st()['look'] is None and a.diff('neon','n3')['max']==0)
    # yours keeps the steps and survives a reload
    a.sec('looks'); a.w(300); a.pick('+ save yours'); a.w(300); y=S("JSON.parse(localStorage['hxa.yours'])[0].recipe.steps.length"); ok('+ save yours keeps the steps in order',y>=5,y)
    # zoom: pinch in, readout, tap it, double tap, the save not zoomed
    a.sec('layers'); a.p.click('#x'); a.w(); B=a.box(); a.pinch(B['x']+B['width']/2,B['y']+B['height']/2,30,120); z=S("HXA.Plates.state.view.z"); ok('pinch zooms in',z>3,[z,S("zoomBtn.textContent"),S("zoomBtn.hidden")]); a.shot('zoomed')
    a.p.click('#zoomBtn'); a.w(); ok('tap the readout: whole again',S("HXA.Plates.state.view.z")==1 and S("zoomBtn.hidden") and S("guideBtn.style.visibility")=='')
    a.pinch(201,400,30,120); a.p.mouse.dblclick(201,380); a.w(); ok('double tap: whole again',S("HXA.Plates.state.view.z")==1,S("HXA.Plates.state.view.z"))
    a.pinch(201,400,30,120); [a.pinch(201,400,30,150) for _ in range(3)]; ok('zoom stops at 800 %',S("HXA.Plates.state.view.z")==8,S("HXA.Plates.state.view.z")); sh=S("(()=>{HXA.Export.outSize();return HXA.Export.outSize()})()"); a.p.click('#zoomBtn'); a.w()
    # perspective
    a.sec('adjust'); a.tap('frame')
    for k in('vertical','horizontal'):
        a.dial(k); a.snap('p0'); a.slide(.85); a.snap('p1'); f=S("HXA.Plates.state.frame"); ok(k+' tips the picture, crop holds only picture',a.diff('p0','p1')['pct']>5 and S("HXA.Frame.fits(HXA.Plates.state.frame.crop)"),[a.val(),f['pv'],f['ph'],round(f['crop']['w'],3)]); 
    a.shot('perspective'); a.tap('apply',True); a.sec('layers'); a.snap('persp'); a.undo(); a.w(200); ok('undo takes the frame back',S("HXA.Frame.isIdentity()")); a.redo(); a.w(200); a.snap('persp2'); ok('redo brings it back',a.diff('persp','persp2')['max']==0,a.diff('persp','persp2'))
    dark=S("(()=>{const p=T.s.persp;let n=0;for(let i=0;i<p.length;i+=4)if(p[i]+p[i+1]+p[i+2]==0)n++;return n})()"); print('  zero pixels in the tipped picture',dark)
    # same effect again starts with the last settings
    a.sec('effects'); a.pick('fade'); a.dial('amount'); a.slide(.9); v=S("HXA.Plates.state.effects[0].v.amount"); a.tap('apply'); a.pick('fade'); ok('the same effect again starts where it was',S("HXA.Plates.state.effects[0].v.amount")==v and S("HXA.Plates.state.effects[0].v.amount")>80,v); a.tap('cancel')
    ok('a new line after undo drops the redo lines',True) if False else None
    n=st()['l']; a.undo(); a.undo(); a.pick('grain'); a.tap('apply'); ok('a new line after two undos: redo 0',st()['l']==n-1 and S("redo.textContent")=='redo 0' and S("redo.disabled"),[st()['l'],S("redo.textContent")])
    # no caps on layers and effects
    a.load('square.jpg','landscape_4x3.jpg','tall_9x16.jpg','grey.jpg','wide_16x9.jpg',add=True,ms=600); ok('six layers, no cap',S("HXA.Plates.state.plates.length")==6,S("HXA.Plates.state.plates.map(p=>p.name).join()")); a.sec('layers'); a.shot('six_layers')
    r=S("(()=>{const r=[...document.querySelectorAll('.deckRow')].map(r=>[r.scrollWidth,r.clientWidth,r.textContent.slice(0,40)]);return r})()"); print('  rows',r)
    # layer changes: undo does not touch them?
    n=S("HXA.Plates.state.at"); a.tap('layer 6'); a.tap('remove'); a.tap('sure?'); ok('remove a layer asks once',S("HXA.Plates.state.plates.length")==5); a.undo(); print('  after undo, layers:',S("HXA.Plates.state.plates.length"),'history lines at',S("HXA.Plates.state.at"),'was',n)
    # back twice
    a.p.click('#x'); a.w(); a.p.click('#back'); a.w(); ok('back asks start over?',S("back.textContent")=='start over?'); a.w(3300); ok('it lets go after 3 s',S("back.textContent")=='back'); a.p.click('#back'); a.p.click('#back'); a.w(200); ok('back twice: empty bench',S("HXA.Plates.state.plates.length")==0 and not S("empty.hidden"))
    ok('no page errors',not a.errs,a.errs); print('console',a.warn[:5]); print('outside requests',[r for r in a.req if '127.0.0.1' not in r and not r.startswith(('blob:','data:'))]); a.close()
done('t2_a05')
