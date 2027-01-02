# K: the trip as a pinball table. Earth at the flippers, Mars at the top.
from lib import *
wide=sys.argv[1]=='d'; mode=sys.argv[2]   # off | lit | flip
W,H=(720,450) if wide else (195,422)
s=reset(W,H,48,'#3c5a8e',.55)
lit=mode=='lit'
pf=mat('pf','#101c48',.95); pf2=mat('pf2','#1b2a6a',.95); pf3=mat('pf3','#34246e',.95); rail=mat('rail','#9aa8c6',.35,.4); rim=mat('rimp','#6b3a72',.5); rim2=mat('rim2','#34183c',.9); brs=mat('brs','#d99a1c',.4,.45); dk=mat('dk','#0b1228',.7); wh=white(); red=mat('red','#c8743e',.45); org=mat('org','#ffb37a',.45); blu=mat('blu','#3474c4',.4)
BW,BL=2.25,4.5  # half width, half length
def lamp(n,c,on,off): return mat(n,on if lit else off,.4,emit=on,es=1.5) if lit else mat(n,off,.45)
Lb=lamp('Lb','', '#8ccfff','#1f3c78'); Lo=lamp('Lo','','#ffb37a','#5a2c12'); Lw=lamp('Lw','','#eef3ff','#3c4a78')
# body
box(BW*2+.9,BL*2+1.0,.7,(0,0,-.55),rim2,bevel=.08); box(BW*2,BL*2,.1,(0,0,-.15),pf,bevel=0)
for d in (-1,1): box(.34,BL*2+.9,.75,(d*(BW+.2),0,-.02),rim,bevel=.08); box(.1,BL*2+.9,.06,(d*(BW+.2),0,.38),brs,bevel=.02)
box(BW*2+.75,.34,.75,(0,BL+.2,-.02),rim,bevel=.08); box(BW*2+.7,.1,.06,(0,BL+.2,.38),brs,bevel=.02)
# playfield art: swirls of purple and blue, painted stars
for (x,y,a,b,m) in ((-.7,2.4,1.5,1.3,pf3),(.9,.6,1.25,1.7,pf2),(-.9,-1.2,1.2,1.4,pf3),(0,2.9,1.6,1.1,pf2)): o=cyl(1,.01,(x,y,-.095+random.random()*.008),m,bevel=0); o.scale=(a,b,1)
random.seed(4)
for i in range(70): sph(.022 if i%4 else .04,(random.uniform(-2.1,2.1),random.uniform(-3,4.3),-.085),wh if i%3 else org,seg=8)
# the arch at the top and the lane guides
tube([(-BW+.05,1.6,.1),(-BW+.05,3.2,.1),(-1.5,4.25,.1),(0,4.45,.1),(1.5,4.25,.1),(BW-.05,3.2,.1),(BW-.05,1.6,.1)],.09,rail)
for d in (-1,1):
    tube([(d*(BW-.1),-1.2,.08),(d*(BW-.1),-2.3,.08),(d*1.25,-3.05,.08)],.08,rail,smooth=False)
    tube([(d*1.72,-1.0,.08),(d*1.72,-1.95,.08),(d*1.0,-2.5,.08),(d*1.72,-1.0,.08)][:4],.06,org,smooth=False); 
    o=box(.5,.5,.16,(d*1.5,-1.75,0),blu,bevel=.05,rot=(0,0,R(45))); o.scale=(.6,1.1,1)
    # flippers
    a=R(28 if mode=='flip' else -24); px=d*1.05; 
    f=empty((px,-2.95,.1),(0,0,-d*a if False else (a if d<0 else -a)))
    L=.86; c=cap((0,0,0),(-d*L,0,0),.17,org,f,.1); cyl(.1,.3,(0,0,.06),brs,f); cap((0,0,.12),(-d*L,0,.1),.09,wh,f,.05)
# Mars: the top target, a dome in a ring
tor(.95,.1,(.55,3.05,-.02),brs); cyl(.95,.06,(.55,3.05,-.08),dk,bevel=0); sph(.82,(.55,3.05,.08),mars_mat())
for i in range(12):
    a=R(i*30); sph(.07,(.55+1.16*math.cos(a),3.05+1.16*math.sin(a),-.05),Lo,seg=12)
# Earth, by the left flipper
tor(.42,.05,(-1.62,-.32,0),brs); sph(.36,(-1.62,-.32,.08),earth_mat())
# bumpers
B=[(-1.25,2.5,.42),(-.5,1.35,.42),(1.52,1.72,.4)]
for i,(x,y,r) in enumerate(B):
    cyl(r,.14,(x,y,-.02),dk,bevel=.03); cyl(r*.72,.36,(x,y,.14),wh,bevel=.02); cyl(r,.1,(x,y,.36),[red,blu,red][i],bevel=.04); cyl(r*.62,.06,(x,y,.43),[Lo,Lb,Lo][i],bevel=.02); tor(r*.98,.045,(x,y,.06),[Lo,Lb,Lo][i])
# the route: inlaid lamps from Earth to Mars, past six stops
import bisect
K=[(-1.62,-.32),(-1.3,.55),(-.2,.45),(.55,-.35),(1.5,-.3),(1.72,.55),(.55,1.45),(-.15,2.15),(.0,2.55)]
K=[(-1.25,-.55),(-.55,-1.15),(.45,-1.15),(1.15,-.55),(.75,.15),(-.3,.3),(-1.25,.65),(-1.3,1.55),(-.55,2.05),(.05,2.25)]
def cr(p0,p1,p2,p3,t): return tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3) for a,b,c,d in zip(p0,p1,p2,p3))
P=[]; Q=[K[0]]+K+[K[-1]]
for i in range(len(K)-1):
    for t in range(24): P.append(cr(Q[i],Q[i+1],Q[i+2],Q[i+3],t/24))
ds=[0]
for a,b in zip(P,P[1:]): ds.append(ds[-1]+math.dist(a,b))
N=40; RT=[]
for i in range(N+1):
    d=ds[-1]*i/N; k=min(len(P)-1,bisect.bisect(ds,d)); RT.append(P[k])
st=[int(N*f) for f in (.06,.14,.25,.5,.75,.896)]
for i,(x,y) in enumerate(RT):
    if i in st: cyl(.13,.05,(x,y,-.08),Lo,bevel=.01,v=24); tor(.15,.025,(x,y,-.07),brs,seg=24,mseg=6)
    else: cyl(.058,.04,(x,y,-.08),Lb,bevel=.0,v=16)
# the apron and THRUST
box(BW*2,1.35,.3,(0,-4.0,0),rim2,bevel=.05); cyl(.98,.34,(0,-3.98,.06),rail,bevel=.06,v=96); tor(.9,.06,(0,-3.98,.24),brs,seg=96); cyl(.84,.1,(0,-3.98,.22),dk,v=96)
LP=[(.93*math.cos(R(90-i*30)),-3.98+.93*math.sin(R(90-i*30)),.3) for i in range(12)]
dz=-.07 if mode=='flip' else 0; sph(.8,(0,-3.98,.16+dz),mat('thr','#25599f',.35,emit='#25599f',es=.3),scale=(1,1,.42),seg=96); tor(.8,.025,(0,-3.98,.22+dz),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1),seg=96)
for d,m in ((-1,Lo),(1,Lb)): cyl(.36,.14,(d*1.62,-4.0,.18),rail,bevel=.03); sph(.28,(d*1.62,-4.0,.2),org if d<0 else mat('vb','#8ccfff',.4),scale=(1,1,.5))
if wide:  # the backbox
    box(BW*2+2.6,.4,3.2,(0,BL+.9,1.5),rim2,bevel=.1); box(BW*2+2.3,.1,2.8,(0,BL+.68,1.55),dk,bevel=.03); box(BW*2+2.6,.5,.12,(0,BL+.85,3.15),brs,bevel=.03)
    for d in (-1,1):
        for k in range(6): sph(.1,(d*(BW+1.02),BL+.6,.45+k*.46),Lo,seg=12)
sun((32,10,-25),2.5,'#fff2e0',6); area((-4,-4,6),(0,0,0),170,4,'#c9d4ee'); area((3,6,5),(0,2,0),110,3,'#c58bd0')
if lit: point((.55,3.05,1.3),60,'#ffb37a',.4); point((0,-.4,1.2),40,'#8ccfff',.5)
if wide: cam((0,-9.6,8.6),(0,.15,-.1),lens=50)
else: cam((0,-8.4,13.6),(0,-.1,0),lens=48.5)
print('POS',dict(c=project((0,-3.98,.35)),r=project((.8,-3.98,.25)),rt=[project((x,y,-.05))[:2] for x,y in RT],st=st,lamps=[project(p)[:2] for p in LP],bump=[project((x,y,.4))[:2] for x,y,_ in B],mars=project((.55,3.05,.4)),marsr=project((1.37,3.05,.1)),ping=project((-1.62,-4,.3))[:2],vote=project((1.62,-4,.3))[:2],box=[project((-BW-1.15,BL+.6,2.95))[:2],project((BW+1.15,BL+.6,.2))[:2]]),flush=True)
shot(f'pin-{sys.argv[1]}-{mode}')
