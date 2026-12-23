"""Test photos for the HXA check: every shape, every EXIF turn, odd files. Nothing of Nate's is used."""
import os, struct, io, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageCms
H=os.path.dirname(os.path.abspath(__file__)); O=H+'/../out/photos/'; PL=H+'/../out/plates/'
for d in(O,PL): os.makedirs(d,exist_ok=True)
rng=np.random.default_rng(7)
def scene(w,h,seed=1,dark=False):
    y,x=np.mgrid[0:h,0:w].astype(np.float32); u=x/w; v=y/h
    r=60+150*u; g=70+110*(1-v)*(0.4+0.6*u); b=170-120*u+60*v
    a=np.stack([r,g,b],-1)
    # skin-like disc, bright lamp, dark corner, fine texture
    s=min(w,h)
    d=np.hypot(x-w*.5,y-h*.45)/s
    a=np.where((d<.22)[...,None],np.array([214,164,132],np.float32)*(1.1-d[...,None]),a)
    d2=np.hypot(x-w*.78,y-h*.2)/s
    a=np.where((d2<.05)[...,None],np.array([255,250,225],np.float32),a)
    d3=np.hypot(x-w*.15,y-h*.85)/s
    a*=np.clip(.12+d3*2.2,0,1)[...,None]
    tex=(np.sin(x/3.1)*np.sin(y/2.7)*10)[...,None]*(u>.7)[...,None]
    a=a+tex+np.random.default_rng(seed).normal(0,3,(h,w,1))
    if dark: a*=.35
    return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def save(im,n,**k):
    k.setdefault('quality',92); im.save(O+n,**k)
shapes={'portrait_3x4':(1500,2000),'tall_9x16':(1080,1920),'landscape_4x3':(2000,1500),'wide_16x9':(1920,1080),'square':(1200,1200),'panorama':(6000,1000),'tall_panorama':(900,5400),'tiny':(24,16),'one_px':(1,1)}
for n,(w,h) in shapes.items(): save(scene(w,h),n+'.jpg')
# 48 MP like the iPhone 16 Pro (portrait 6048x8064)
im=scene(1512,2016).resize((6048,8064),Image.BICUBIC); d=ImageDraw.Draw(im)
for i in range(0,6048,504): d.line([(i,0),(i,8063)],fill=(255,255,255),width=2)
save(im,'big_48mp.jpg',quality=88)
# transparent PNG
im=scene(1200,1500).convert('RGBA'); a=Image.new('L',im.size,0); ImageDraw.Draw(a).ellipse([200,250,1000,1250],fill=255); a=a.filter(ImageFilter.GaussianBlur(30)); im.putalpha(a); im.save(O+'transparent.png')
# EXIF 1..8: the upright picture is 600x800 with TL red, TR green, BL blue, BR yellow
def quad():
    q=Image.new('RGB',(600,800)); d=ImageDraw.Draw(q)
    d.rectangle([0,0,299,399],fill=(220,30,30)); d.rectangle([300,0,599,399],fill=(30,200,40)); d.rectangle([0,400,299,799],fill=(30,60,220)); d.rectangle([300,400,599,799],fill=(230,210,30)); return q
T=Image.Transpose
inv={1:None,2:T.FLIP_LEFT_RIGHT,3:T.ROTATE_180,4:T.FLIP_TOP_BOTTOM,5:T.TRANSPOSE,6:T.ROTATE_90,7:T.TRANSVERSE,8:T.ROTATE_270}
for o,t in inv.items():
    q=quad(); q=q if t is None else q.transpose(t)
    e=Image.Exif(); e[0x0112]=o
    save(q,f'exif_{o}.jpg',exif=e.tobytes(),quality=95)
# GPS + camera + date
im=scene(1500,2000); e=Image.Exif(); e[0x010F]='TestMake'; e[0x0110]='TestPhone 9'; e[0x0132]='2020:01:02 03:04:05'
g=e.get_ifd(0x8825); g[1]='N'; g[2]=(10.0,20.0,30.0); g[3]='E'; g[4]=(40.0,50.0,6.0)
x=e.get_ifd(0x8769); x[0x9003]='2020:01:02 03:04:05'
save(im,'gps.jpg',exif=e.tobytes())
# Display P3: a small v2 matrix profile, written by hand
def s15(v): return struct.pack('>i',int(round(v*65536)))
def xyz(a): return b'XYZ '+b'\0'*4+b''.join(s15(v) for v in a)
def para(): # sRGB curve as a 1024 table
    t=np.linspace(0,1,1024); c=np.where(t<=.04045,t/12.92,((t+.055)/1.055)**2.4)
    return b'curv'+b'\0'*4+struct.pack('>I',1024)+(np.round(c*65535).astype('>u2')).tobytes()
def desc(s):
    s=s.encode()+b'\0'; return b'desc'+b'\0'*4+struct.pack('>I',len(s))+s+b'\0'*(4+4+2+1+67)
tags={b'desc':desc('Display P3'),b'cprt':b'text'+b'\0'*4+b'test\0',b'wtpt':xyz((.9505,1,1.0891)),b'rXYZ':xyz((.51512,.2412,-.00105)),b'gXYZ':xyz((.29198,.69225,.04189)),b'bXYZ':xyz((.1571,.06657,.78407)),b'rTRC':para(),b'gTRC':para(),b'bTRC':para()}
off=128+4+12*len(tags); body=b''; tab=struct.pack('>I',len(tags))
for k,v in tags.items():
    v+=b'\0'*(-len(v)%4); tab+=k+struct.pack('>II',off+len(body),len(v)); body+=v
hd=struct.pack('>I',128+len(tab)+len(body))+b'\0'*4+struct.pack('>I',0x02100000)+b'mntrRGB XYZ '+struct.pack('>6H',2020,1,1,0,0,0)+b'acsp'+b'\0'*28+s15(.9642)+s15(1)+s15(.8249)
hd+=b'\0'*(128-len(hd)); icc=hd+tab+body
ImageCms.ImageCmsProfile(io.BytesIO(icc)); open(O+'p3.icc','wb').write(icc)
p=Image.new('RGB',(900,1200),(128,128,128)); d=ImageDraw.Draw(p)
for i,c in enumerate([(255,0,0),(0,255,0),(0,0,255),(200,120,90),(90,160,200),(128,128,128)]): d.rectangle([0,i*200,899,i*200+199],fill=c)
save(p,'p3_patches.jpg',icc_profile=icc,quality=98,subsampling=0); save(p,'srgb_patches.jpg',quality=98,subsampling=0)
save(scene(1200,1600).convert('L'),'grey.jpg')
save(scene(1200,1600).convert('CMYK'),'cmyk.jpg')
b=open(O+'portrait_3x4.jpg','rb').read(); open(O+'truncated.jpg','wb').write(b[:len(b)//3]); open(O+'corrupt.jpg','wb').write(b[:200]+os.urandom(5000))
open(O+'text_renamed.jpg','wb').write(b'this is not a picture\n'*50); open(O+'empty.jpg','wb').write(b'')
open(O+'photo.heic','wb').write(b'\0\0\0\x18ftypheic\0\0\0\0mif1heic'+os.urandom(4000)); open(O+'jpeg_named.heic','wb').write(b)
open(O+'clip.mp4','wb').write(b'\0\0\0\x18ftypmp42'+os.urandom(3000))
im=scene(800,600); im.save(O+'anim.gif',save_all=True,append_images=[scene(800,600,2)]); im.save(O+'pic.webp')
Image.fromarray((np.asarray(scene(800,1000).convert('L')).astype(np.uint16)*257)).save(O+'grey16.png')
gr=np.tile(np.linspace(0,255,1600)[None,:,None],(1200,1,3)); save(Image.fromarray(gr.round().astype(np.uint8)),'gradient.png')
# stand-ins for the repo suite's plates
scene(1080,1920,dark=True).save(PL+'base_lurker.jpg',quality=92)
def dots(w,h,n,s,seed):
    r=np.random.default_rng(seed); im=Image.new('RGB',(w,h)); d=ImageDraw.Draw(im)
    for _ in range(n):
        x,y,q=r.uniform(0,w),r.uniform(0,h),r.uniform(s/3,s); d.ellipse([x-q,y-q,x+q,y+q],fill=tuple(int(v) for v in r.uniform(110,255,3)))
    return im
im=dots(1080,1920,500,34,3).filter(ImageFilter.GaussianBlur(3)); ImageDraw.Draw(im).rectangle([0,1700,260,1919],fill=(0,0,0)); im.save(PL+'particles_on_black.png')
t=Image.new('RGB',(1080,1920)); d=ImageDraw.Draw(t); r=np.random.default_rng(5)
for i in range(60):
    x=np.linspace(80,1000,120); y=300+i*22+90*np.sin(x/90+i); d.line(list(zip(x,y)),fill=(120+i*2,70,200),width=9)
ImageDraw.Draw(t).rectangle([0,1700,260,1919],fill=(0,0,0)); t.filter(ImageFilter.GaussianBlur(2)).save(PL+'tendrils_on_black.png')
scene(1200,1600,3).save(PL+'colour_top.jpg',quality=93)
i2=scene(1920,1080,4); a=np.asarray(i2)[...,[2,0,1]]; Image.fromarray(a.copy()).save(PL+'colour_base.jpg',quality=93)
scene(6000,4000).save(PL+'big_6000x4000.jpg',quality=88)
