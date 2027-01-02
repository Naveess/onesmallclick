# 3D render -> pixel art: one shared palette, ordered dithering, crisp edges
import sys, numpy as np
from PIL import Image
PAL='''02040b 05091a 081128 0e1a40 1b2a55 25407c 3c5a8e 5f7fb4 7fb0e6 1a427c 25599f 3474c4 4a8fe0 8ccfff b9e2ff eef3ff
1a1f30 2b3148 3c4560 5a6480 7a8094 9aa3b8 bac3d6 d8dfee
1f0d24 34183c 4f2a5c 6b3a72 92568f c58bd0 2a1f6a 4636a0 6a5ad0
1f0f08 3a1e10 5a2c12 8a4620 a8582a c8743e e8894a ffb37a ffd9a8 ffe9cf
3a0f0c 62190f 8f2a16 b5401e d95a28 f07c40
4b2c00 6b3d01 915302 b87a05 dba11c f7c727 fef548
0f3a2a 1f6a3c 3d9a4a 8ab85a c9e08a 0c5a70 1f9ab0 6fe0e8'''.split()
P=np.array([[int(h[i:i+2],16) for i in (0,2,4)] for h in PAL],float)
def lab(c):
    c=c/255; c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); M=np.array([[.4122,.5363,.0514],[.2119,.6807,.1074],[.0883,.2817,.6300]]); l=np.cbrt(c@M.T); N=np.array([[.2105,.7936,-.0041],[1.978,-2.4286,.4506],[.0259,.7828,-.8087]]); return l@N.T
PL=lab(P); B=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
def quant(im,dither=.012,nogreen=False,sat=1.15,con=1.06,alpha=.5):
    a=np.asarray(im.convert('RGBA')).astype(float); al=a[...,3]/255; rgb=a[...,:3]; h,w=al.shape
    g=rgb.mean(-1,keepdims=True); rgb=np.clip((g+(rgb-g)*sat-110)*con+110,0,255)
    L=lab(rgb.reshape(-1,3)).reshape(h,w,3); L[...,0]+=np.tile(B,(h//4+1,w//4+1))[:h,:w]*dither
    o=np.zeros((h,w),int); F=L.reshape(-1,3); W=np.array([1,1.6,1.6])
    bad=np.zeros(len(PAL)); 
    if nogreen: bad[-8:]=9
    for i in range(0,len(F),20000): o.reshape(-1)[i:i+20000]=((((F[i:i+20000,None]-PL[None])*W)**2).sum(-1)+bad).argmin(1)
    for _ in range(2):  # tidy: a lone pixel takes its neighbours' colour
        q=np.pad(o,1,mode='edge'); n=np.stack([q[:-2,1:-1],q[2:,1:-1],q[1:-1,:-2],q[1:-1,2:]]); same=(n==o[None]).sum(0)
        for k in range(4):
            c=(n==n[k][None]).sum(0); f=(same==0)&(c>=2); o[f]=n[k][f]; same[f]=4
    r=np.dstack([P[o],np.where(al>alpha,255,0)]).astype('uint8'); r[r[...,3]==0]=0; return Image.fromarray(r)
def outline(im,c=(4,6,15,255)):
    a=np.array(im); m=a[...,3]>0; n=np.zeros_like(m); n[1:]|=m[:-1]; n[:-1]|=m[1:]; n[:,1:]|=m[:,:-1]; n[:,:-1]|=m[:,1:]; a[n&~m]=c; return Image.fromarray(a)
if __name__=='__main__':
    for f in sys.argv[2:]: quant(Image.open(f)).save(f.replace('/out/',sys.argv[1]))
