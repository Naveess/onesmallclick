# J: a tiny world the crew lives on. THRUST is its heart, and the upgrades are its buildings.
from lib import *
wide=sys.argv[1]=='d'; W,H=(360,440) if wide else (195,290); mode=sys.argv[2]
s=reset(W,H,56,'#3c5a8e',.6)
WR=1.5; g=mat('grass','#1f6a3c',.95,noise=['#3d9a4a','#3d9a4a','#8ab85a'],nscale=2.6,bump=.25,bscale=7); rock=mat('rock','#4f2a5c',.95,noise=['#6b3a72','#34183c'],nscale=3,bump=.6,bscale=4)
st=mat('stl','#9aa8c6',.45,.35); dk=mat('dk','#10172e',.7); brs=mat('brs','#c8743e',.5); org=mat('org','#e8894a',.5); wh=white(); win=mat('win','#ffd9a8',.3,emit='#ffb37a',es=2.2); wb=mat('winb','#8ccfff',.3,emit='#8ccfff',es=1.6); tr=mat('trunk','#5a2c12',.9); lf=mat('leaf','#1f6a3c',.9,noise=['#3d9a4a'],nscale=5); lf2=mat('leaf2','#8ab85a',.9); cell=cellmat()
base=empty()
def at(a,y=0,sink=.03): # a frame standing on the rim at angle a from the top, clockwise
    q=R(a); return empty(((WR-sink)*math.sin(q),y,(WR-sink)*math.cos(q)),(0,q,0),base)
if mode!='crew':
    sph(WR,(0,0,0),g,base,seg=128)
    # the underside is bare rock, with engines
    u=sph(WR*1.0,(0,0,-.05),rock,base,seg=96,scale=(.985,.985,1.0)); u.location.z=-.16
    for a,sz in ((180,1),(146,.62),(214,.62)):
        e=at(a,-.05,.12); e.scale=(sz,)*3; cyl(.3,.24,(0,0,.1),dk,e); cyl(.34,.5,(0,0,.4),st,e,r2=.34*1.0,rot=(0,0,0)); cyl(.3,.42,(0,0,.52),st,e,r2=.5); tor(.49,.045,(0,0,.73),brs,e); cyl(.42,.03,(0,0,.735),wb,e,bevel=0)
    # the heart
    def face(o): o.rotation_euler=(R(90),0,0); return o
    tor(.98,.13,(0,-1.12,0),st,base,(R(90),0,0),seg=128); tor(.98,.05,(0,-1.25,0),brs,base,(R(90),0,0),seg=128); cyl(.95,.5,(0,-1.0,0),dk,base,(R(90),0,0),v=96)
    dy=.01 if mode=='press' else 0
    sph(.86 if not dy else .81,(0,-1.18+dy,0),mat('thr','#25599f',.35,emit='#25599f',es=.3),base,scale=(1,.42 if not dy else .45,1),seg=128); tor(.86 if not dy else .81,.03,(0,-1.2+dy,0),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1),base,(R(90),0,0),seg=128)
    # OSC-1 leads the way
    e=at(0,0,.0); cyl(.16,.12,(0,0,.05),st,e); cyl(.05,.3,(0,0,.2),st,e); probe(e,(0,0,.72),s=.34)
    # a home with lit windows
    e=at(-33,-.1); sph(.3,(0,0,.02),wh,e,scale=(1,1,.95)); tor(.3,.035,(0,0,.04),org,e); 
    for x in (-.13,.13): sph(.07,(x,-.25,.13),win,e,seg=16)
    box(.14,.1,.2,(0,-.27,.08),org,e,bevel=.02)
    e=at(-58,.05); cyl(.2,.42,(0,0,.18),wh,e); cyl(.24,.2,(0,0,.48),org,e,r2=.02); [box(.07,.05,.09,(x,-.19,z),win,e,bevel=.01) for x in (-.07,.07) for z in (.12,.28)]
    # the dish
    e=at(38,0); cyl(.05,.3,(0,0,.14),st,e); d=empty((0,0,.36),(R(40),R(28),0),e); sph(.26,(0,0,.1),wh,d,scale=(1,1,.42)); cyl(.02,.24,(0,0,.24),st,d); sph(.045,(0,0,.38),win,d,seg=12)
    # the megaphone (Crew chant)
    e=at(64,-.05); cyl(.04,.26,(0,0,.12),st,e); m=empty((0,0,.34),(0,R(60),0),e); cyl(.09,.44,(0,0,.06),org,m,r2=.24); tor(.24,.03,(0,0,.28),wh,m); cyl(.1,.12,(0,0,-.2),wh,m)
    # a solar sail
    e=at(-97,.05); e.scale=(.62,)*3; cyl(.035,.6,(0,0,.28),st,e); box(.62,.04,.5,(0,-.03,.62),wh,e,bevel=.02); [box(.17,.05,.2,((i-1)*.19,-.05,.62+(j-.5)*.23),cell,e,bevel=.005) for i in range(3) for j in range(2)]
    # cold-gas tanks and an ion drive
    e=at(92,0); [ (cyl(.085,.3,(x,0,.16),wh,e), sph(.085,(x,0,.31),org,e,seg=20)) for x in (-.2,0,.2)]
    e=at(118,0); cyl(.14,.3,(0,0,.1),st,e); cyl(.14,.16,(0,0,.33),brs,e,r2=.22); cyl(.17,.03,(0,0,.41),wb,e,bevel=0)
    # flag and trees
    e=at(18,.1); 
    for a,y,k in ((-17,.15,1),(-46,.3,.8),(-76,-.1,.95),(-80,.3,.8),(27,.3,.9),(50,.2,.8),(78,.15,1),(-116,0,.8),(104,.3,.8)):
        e=at(a,y); e.scale=(k,)*3; cyl(.035,.16,(0,0,.06),tr,e,bevel=0,v=12); cyl(.15,.24,(0,0,.22),lf,e,r2=.05,v=20); cyl(.11,.22,(0,0,.37),lf,e,r2=.0,v=20)
    for i in range(26):
        random.seed(i); a=random.uniform(-120,120); y=random.uniform(-.75,-.15); rr=math.sqrt(max(0,WR*WR-y*y)); q=R(a); o=sph(.045,(rr*math.sin(q),y,rr*math.cos(q)),lf2 if i%3 else win if i%2 else org,base,seg=10)
CR=(-24,-46,-68,-88,-108,12,28,51,79,105)
if mode=='crew':
    up=sys.argv[3]=='1'
    for i,a in enumerate(CR):
        y=-.42; rr=math.sqrt(WR*WR-y*y); q=R(a); h=.16 if up else 0
        e=empty(((rr+h-.02)*math.sin(q),y,(rr+h-.02)*math.cos(q)),(0,q,0),base); astro(e,rot=(0,0,R((i%3-1)*25)),s=.21,arms=(158,158) if up else (35,30),legs=22 if up else 8,trim=['#e8894a','#3474c4','#3d9a4a','#d99a1c'][i%4])
sun((48,0,-38),3.0,'#fff2e0',4); area((4,-3,-3),(0,0,-.5),130,3,'#a8b8ff'); area((-4,-4,1),(0,0,0),60,3,'#c9d4ee'); point((0,-1.0,-2.9),70,'#8ccfff',.4)
cam((0,-14,1.4),(0,0,.42),ortho=290/49.5)
print('POS',dict(c=project((0,-1.2,0)),r=project((.86,-1.2,0)),lamps=[project((.98*math.cos(R(90-i*30)),-1.28,.98*math.sin(R(90-i*30))))[:2] for i in range(12)],nz=[project(((WR+.62*k)*math.sin(R(a)),-.05,(WR+.62*k)*math.cos(R(a)))) for a,k in ((180,1),(146,.62),(214,.62))],crew=[project(((WR+.2)*math.sin(R(a)),-.42,(WR+.2)*math.cos(R(a))))[:2] for a in CR]),flush=True)
shot(f'world-{sys.argv[1]}-{mode}'+(sys.argv[3] if mode=='crew' else ''))
