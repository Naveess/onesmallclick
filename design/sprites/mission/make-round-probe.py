# OSC-1 from behind with its round gold body (drawn in code, from bigup's golds), its dish and its own panels. Also the big probe without its legs.
from PIL import Image
import math
D=__file__.rsplit('/',1)[0]+'/'
b=Image.open(D+'bigup.png').convert('RGBA'); bk=Image.open(D+'back-wide.png').convert('RGBA')
# golds, dark to light, taken from the big probe
from collections import Counter
c=Counter(p[:3] for p in b.crop((58,32,132,104)).getdata() if p[3]==255 and p[0]>p[2]+40 and p[0]>60)
g=sorted((k for k,n in c.most_common(40)),key=lambda q:q[0]*.3+q[1]*.6)
G=[g[int(i*(len(g)-1)/6)] for i in range(7)]; print(G)
W,H=252,160; cx,cy,R=126,92,65
S=Image.new('RGBA',(W,H)); B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]; OUT=(18,10,4,255)
# arms and panels: the big probe's own, 46px each
pl=b.crop((6,43,52,90)); pr=pl.transpose(Image.FLIP_LEFT_RIGHT)
px=S.load()
for side in (-1,1):
    for yy,col in ((-3,(18,10,4)),(-2,(200,204,212)),(-1,(238,243,255)),(0,(150,154,166)),(1,(18,10,4))):
        for i in range(60,82): px[cx+side*i-(side<0),cy+yy]=col+(255,)
S.alpha_composite(pl,(cx-80-46,cy-24)); S.alpha_composite(pr,(cx+80,cy-24))
for j in range(-R-1,R+2):
    for i in range(-R-1,R+2):
        d=math.hypot(i,j)
        if d>R+.6: continue
        if d>R-.6: px[cx+i,cy+j]=OUT; continue
        z=math.sqrt(max(0,R*R-d*d))/R; l=(-i*.5-j*.62)/R*.62+z*.5+.3
        t=max(0,min(5.99,l*6)); k=int(t)+(1 if (t%1)>(B[(j%4)*4+i%4]+.5)/16 else 0); k=max(0,min(6,k))
        a=math.degrees(math.atan2(j,i))%30; off=min(a,30-a)/57.3*d
        if off<.7: k=max(0,k-3)
        elif off<1.7 and a<15: k=min(6,k+1)
        if 57.4<d<58.6: k=max(0,k-3)
        px[cx+i,cy+j]=G[k]+(255,)
        if d<53.6: px[cx+i,cy+j]=(4,6,15,255)
dish=bk.crop((119,0,205,35)); S.alpha_composite(dish,(cx-43,0))
S.save(D+'round.png')
# the big probe with no legs and no plate, and a steel collar for the engine
n=b.copy(); q=n.load()
for y in range(n.height):
    for x in range(n.width):
        if y>67 and 52<x<138 and math.hypot(x-94.5,y-67.5)>38.2: q[x,y]=(0,0,0,0)
        if y>106 or (y>93 and not 66<x<124): q[x,y]=(0,0,0,0)
# what shows of the middle leg
for y in range(88,107):
    for x in range(91,99):
        if math.hypot(x-94.5,y-67.5)<37 and q[x,y][2]>60: q[x,y]=q[x-9,y] if q[x-9,y][3] else q[x,y]
for y in range(100,112):
    w=14+(y-100)//2
    for x in range(-w,w+1):
        e=abs(x)==w or y==111
        v=(18,10,4) if e or y in(100,) else (238,243,255) if -w*.5<x<-w*.25 else (186,191,203) if x<w*.3 else (120,125,140)
        if 0<=95+x<n.width: q[95+x,y]=v+(255,)
n.crop((0,0,188,112)).save(D+'bigfly.png')
s=Image.new('RGB',(1100,820),(20,20,60)); e=Image.open(D+'thrust-engine.png').convert('RGBA')
T=S.copy(); T.alpha_composite(e,(cx-52,cy-52)); T=T.resize((W*3,H*3),0); s.paste(T,(0,0),T); N=Image.open(D+'bigfly.png').resize((564,336),0); s.paste(N,(0,484),N); s.save(D+'see.png')
