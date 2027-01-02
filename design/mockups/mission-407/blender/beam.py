# N: one beam. The whole crew on the night side of Earth lights up OSC-1's sail. THRUST is the lens.
from lib import *
wide=sys.argv[1]=='d'; W,H=(720,450) if wide else (195,422); part=sys.argv[2]
s=reset(W,H,56,'#25407c',.35); F=(R(90),0,0); px=86 if wide else 62
st=mat('st','#9aa8c6',.35,.6); dk=mat('dk','#10172e',.6); br=mat('br','#d99a1c',.3,.75); cop=mat('cop','#c8743e',.35,.5); wh=white(); win=mat('win','#ffd9a8',.3,emit='#ffb37a',es=2.6); wb=mat('wb','#b9e2ff',.3,emit='#8ccfff',es=2.5)
if part=='sail':
    # OSC-1 under a great bright sail
    s.render.resolution_x,s.render.resolution_y=(150,150) if wide else (104,104); foil=mat('foil','#8ccfff',.3,.1,noise=['#b9e2ff','#eef3ff'],nscale=.7,emit='#4a8fe0',es=.45); seam=mat('sm','#7fb0e6',.4)
    e=empty((0,0,0),(R(8),0,0)); cyl(2.0,.06,(0,.9,1.1),foil,e,F,v=6,smooth=False); [cap((0,.84,1.1),(1.98*math.sin(R(a*60+30)),.84,1.1+1.98*math.cos(R(a*60+30))),.03,seam,e) for a in range(6)]; tor(1.05,.025,(0,.84,1.1),seam,e,F,seg=6,mseg=6)
    probe(e,(0,-.3,-1.15),s=.72,engine=False); [cap((d*.5,-.1,-.5),(d*1.0,.8,.2),.02,st,e) for d in(-1,1)]
    area((0,-2,-6),(0,0,0),260,3,'#8ccfff'); sun((50,0,-30),2.2,'#fff2e0'); cam((0,-15,-1.2),(0,0,.1),ortho=5.6); shot(f'beam-{sys.argv[1]}-sail'); sys.exit()
# Earth at night: its edge sweeps across, towns alight
ER=5.4 if wide else 2.9; ez=-ER-(.05 if wide else -.15); ey=3.2
m=mat('night','#0a2450',.55,noise=['#0f3268','#143c78','#1c5a58','#245a3c'],nscale=(.9 if wide else 1.5)); E=sph(ER,(0,ey,ez),m,seg=160,rot=(R(20),R(10),R(50)))
atm=[sph(ER*(1+(.006 if wide else .012)*i),(0,ey+.6,ez),mat(f'atm{i}',c,1,emit=c,es=e),seg=160) for i,(c,e) in enumerate((('#8ccfff',1.4),('#4a8fe0',1),('#25599f',.8)),1)]
def on(a,b): # a across, b towards us
    a,b=R(a),R(b); return Vector((ER*math.sin(a)*math.cos(b),ey-ER*math.sin(b),ez+ER*math.cos(a)*math.cos(b)))
random.seed(5)
for c in range(64 if wide else 46):
    a0,b0=random.uniform(-44,44),random.uniform(2,62)
    for i in range(random.randint(6,18)): sph(random.choice((.012,.016,.024))*(1.25 if wide else 1),on(a0+random.gauss(0,2.2),b0+random.gauss(0,1.8)),win if random.random()<.8 else wb,seg=8)
# the other lenses round the world
TW=(-46,-34,-22,-11,12,23,35,47) if wide else (-38,-25,-13,14,26,39)
for i,a in enumerate(TW):
    p=on(a,4+(i%3)*3); e=empty(p,(0,R(a),0)); k=.8 if wide else .62; e.scale=(k,)*3; cyl(.16,.14,(0,0,.05),dk,e); sph(.15,(0,0,.13),wh,e,seg=24); cyl(.05,.14,(0,0,.3),st,e); sph(.06,(0,0,.38),wb,e,seg=16)
# our lens, up close
LZ=-1.62 if wide else -1.42; y=-3.2; 
cyl(1.02,.5,(0,y+.3,LZ),dk,None,F,v=96); tor(.98,.12,(0,y,LZ),st,None,F,seg=128); tor(.98,.045,(0,y-.13,LZ),cop,None,F,seg=128)
for i in range(3): # stacked focusing rings above it
    k=.5-i*.13; z=LZ+1.12+i*.2; tor(k,.06,(0,y+.3,z),br,None,(R(14),0,0)); cyl(k*.8,.03,(0,y+.3,z),wb,None,(R(14),0,0),bevel=0)
for d in(-1,1):
    cap((d*.5,y+.3,LZ+.95),(d*.26,y+.3,LZ+1.62),.045,st); cap((d*.95,y+.3,LZ-.35),(d*1.5,y+.6,LZ-1.25),.11,st); cap((d*.7,y+.4,LZ-.7),(d*.85,y+.6,LZ-1.4),.11,st)
k=.95 if part=='press' else 1
sph(.86*k,(0,y-.05,LZ),mat('thr','#25599f',.35,emit='#25599f',es=.3),scale=(1,.4,1),seg=128); tor(.86*k,.03,(0,y-.08,LZ),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1),None,F,seg=128)
sun((62,0,-35),1.5,'#fff2e0',4); area((0,-6,3),(0,0,-1),110,3,'#a8b8ff'); point((0,y-.3,LZ+2.3),35,'#8ccfff',.3)
cz=-.4 if wide else .2; cam((0,-20,cz),(0,0,cz),ortho=H/px)
print('POS',dict(c=project((0,y,LZ))[:2],r=project((.86,y,LZ))[:2],top=project((0,y,LZ+1.62))[:2],tw=[project(on(a,4+(i%3)*3)+Vector((math.sin(R(a)),0,math.cos(R(a))))*.38*(.8 if wide else .62))[:2] for i,a in enumerate(TW)],lamps=[project((.98*math.cos(R(90-i*30)),y-.14,LZ+.98*math.sin(R(90-i*30))))[:2] for i in range(12)]),flush=True)
shot(f'beam-{sys.argv[1]}-{part}')
