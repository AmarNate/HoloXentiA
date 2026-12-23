"""Every test photo in, the saved file opened and compared with the original (numbers)."""
import sys, os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from h import *
from PIL import Image, ImageOps, ImageCms
import numpy as np
serve()
SKIP_SAVE={'big_48mp.jpg'}
def ref(f):
    im=Image.open(PH+f); icc=im.info.get('icc_profile'); im=ImageOps.exif_transpose(im)
    if im.mode=='RGBA': b=Image.new('RGB',im.size); b.paste(im,mask=im.split()[3]); return b
    if im.mode.startswith('I'): im=Image.fromarray((np.asarray(im)/257).astype('uint8'))
    if icc and im.mode=='RGB': im=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(icc)),ImageCms.createProfile('sRGB'))
    return im.convert('RGB')
good=['portrait_3x4.jpg','tall_9x16.jpg','landscape_4x3.jpg','wide_16x9.jpg','square.jpg','panorama.jpg','tall_panorama.jpg','tiny.jpg','one_px.jpg','transparent.png','grey.jpg','grey16.png','cmyk.jpg','p3_patches.jpg','srgb_patches.jpg','gps.jpg','anim.gif','pic.webp','jpeg_named.heic','truncated.jpg']+[f'exif_{i}.jpg' for i in range(1,9)]
bad=['corrupt.jpg','text_renamed.jpg','empty.jpg','photo.heic','clip.mp4']
with sync_playwright() as pw:
    a=App(pw)
    for f in good:
        try:
            if a.js("HXA.Plates.state.plates.length"): a.js("HXA.App.startOver()")
            a.load(f); st=a.js("(()=>{const p=HXA.Plates.state.plates[0];return p?[p.W,p.H,HXA.Light.L.plate]:null})()")
            if not st: ok(f,False,'did not open: '+a.js("busy.textContent")); a.shot('file_'+f.split('.')[0]); continue
            sh,note,o=a.save('saved_'+f.split('.')[0]+'.jpg')
            if not o: ok(f,False,note); a.shot('file_'+f.split('.')[0]); continue
            s=Image.open(o); 
            if f=='truncated.jpg': ok(f,True,f'opens {st[:2]}, saved {s.size}, note {note}'); a.shot('file_truncated'); continue
            r=ref(f); d=np.abs(np.asarray(s.convert('RGB')).astype(int)-np.asarray(r).astype(int)) if s.size==r.size else None
            info=[k for k in s.info if k not in('jfif','jfif_version','jfif_unit','jfif_density')]
            ok(f,s.size==r.size and d.mean()<4,f'size {s.size} vs {r.size}, mean diff {None if d is None else round(float(d.mean()),2)}, max {None if d is None else int(d.max())}; shown "{sh}"; exif {len(s.getexif())} tags, info {info}')
            if f in('p3_patches.jpg','srgb_patches.jpg'):
                A=np.asarray(s); Rr=np.asarray(r); print('  patches saved',[A[i*200+100,450].tolist() for i in range(6)],'expected',[Rr[i*200+100,450].tolist() for i in range(6)])
        except Exception as e: ok(f,False,'EXC '+str(e)[:200]); a.shot('file_exc_'+f.split('.')[0])
    ok('page errors over all good files',not a.errs,a.errs[:3]); a.close()
    for f in bad:
        a=App(pw); a.load(f); a.shot('bad_'+f.replace('.','_'))
        print('BADFILE',f,a.js("[busy.textContent,busy.className,HXA.Plates.state.mode,HXA.Plates.state.plates.length,empty.hidden]"),a.errs)
        # is the message still there 6 s later, and does the X still open the picker?
        a.w(1500); print('  later',a.js("busy.textContent")); 
        try:
            with a.p.expect_file_chooser(timeout=2000): a.p.click('#x')
            print('  X still opens the picker')
        except Exception as e: print('  X does not open the picker',str(e)[:80])
        a.load('portrait_3x4.jpg'); print('  then a good one:',a.js("[busy.textContent,HXA.Plates.state.plates.length,HXA.Plates.state.mode]"),a.errs); a.close()
    # a good one and a bad one picked together
    a=App(pw); a.load('portrait_3x4.jpg','corrupt.jpg','square.jpg'); print('GOOD+BAD+GOOD',a.js("[busy.textContent,HXA.Plates.state.plates.length]"),a.errs); a.shot('bad_mixed'); a.close()
done('t1_files')
