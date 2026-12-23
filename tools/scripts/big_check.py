"""48 megapixel: what the readout promises and what the file is; past the canvas limit; time and peak."""
import sys, os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
from h import *
from PIL import Image
import numpy as np
serve()
with sync_playwright() as pw:
    a=App(pw); t=time.time(); a.load('big_48mp.jpg'); print('open s',round(time.time()-t,1)); t=time.time(); sh,note,f=a.save('saved_48.jpg'); im=Image.open(f); print('save s',round(time.time()-t,1)); ok('48 MP: the size shown before saving is the size of the file',f'{im.size[0]} × {im.size[1]}' in sh,[sh,note,im.size,round(im.size[0]*im.size[1]/1e6,1)])
    r=Image.open(PH+'big_48mp.jpg').resize(im.size,Image.LANCZOS); d=np.abs(np.asarray(im).astype(int)-np.asarray(r).astype(int)); ok('48 MP: colours and place',d.mean()<4,[round(float(d.mean()),2)])
    sh,note,f=a.save('saved_48_post.jpg','post'); im=Image.open(f); ok('48 MP post: shown = file',f'{im.size[0]} × {im.size[1]}' in sh,[sh,note,im.size]); a.sec('layers'); 
    sh,note,f=a.save('saved_48_ig.jpg','story','instagram'); im=Image.open(f); ok('instagram story is 1080x1920',im.size==(1080,1920),[sh,note,im.size])
    a.sec('layers'); a.p.click('#save'); a.w(); print('dest kept, readout',a.val()); print('errs',a.errs); a.close()
    # a small photo to instagram: upscaled silently? and the two encoders side by side
    a=App(pw); a.load('tiny.jpg'); sh,note,f=a.save('tiny_ig.jpg','post','instagram'); print('24x16 to instagram post:',sh,note,Image.open(f).size); a.close()
    a=App(pw); a.load('p3_patches.jpg'); r=a.js("async()=>{const W=900,H=1200,t=await HXA.Compositor.stackFull(W,H),p=HXA.Compositor.readOut(t,[0,0,1,1],W,H);HXA.Compositor.free(t);const o=HXA_JPEG.encode({data:p,width:W,height:H},95);const b=new Blob([o.data],{type:'image/jpeg'});const i=await createImageBitmap(b),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(i,0,0);const q=g.getImageData(0,0,W,H).data;let m=0;for(let k=0;k<q.length;k+=4)for(let j=0;j<3;j++)m+=Math.abs(q[k+j]-p[k+j]);return [m/(W*H*3),b.size]}"); ok('the bundled encoder gives the same colours',r[0]<2,r); a.close()
done('t7_big')
