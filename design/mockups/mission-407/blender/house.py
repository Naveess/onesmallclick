# Q: the doll's house. The ship cut open: every upgrade is a room, and THRUST is the boiler.
from lib import *
wide=sys.argv[1]=='d'; W,H=(720,450) if wide else (195,422); part=sys.argv[2]
s=reset(W,H,64,'#3c5a8e',.5); F=(R(90),0,0); X=(0,R(90),0)
n=3 if wide else 2; cw,ch=1.5,(.96 if wide else .9); px=52 if wide else 55; HW=n*cw/2; D=1.1
shell=mat('shell','#c9d4ee',.4,.2); org=mat('org','#e8894a',.5); dk=mat('dk','#10172e',.7); st=mat('st','#8a9ac0',.4,.5); br=mat('br','#d99a1c',.3,.75); cop=mat('cop','#c8743e',.35,.5); wood=mat('wood','#8a4620',.8); win=mat('win','#ffd9a8',.3,emit='#ffb37a',es=2.2); wb=mat('wb','#b9e2ff',.3,emit='#8ccfff',es=2); wh=white(); grn=mat('grn','#3d9a4a',.9,noise=['#8ab85a'],nscale=6); bl=mat('bl','#25599f',.5); red=mat('red','#b5421f',.6); pur=mat('pur','#6b3a72',.8); cell=cellmat()
walls=['#3a2350','#1c3a6e','#4f2a5c','#25407c','#5a2c12','#1b2a6a','#34183c']
rows=3; z0=.95 # floor of the lowest row; the boiler room is underneath
def at(c,r): return (-HW+cw*(c+.5),z0+ch*r)
def room(c,r,col,light='#ffd9a8',e=18,span=1):
    x,z=at(c,r); x+=(span-1)*cw/2; w=cw*span; box(w-.06,.06,ch-.06,(x,D/2,z+ch/2),mat('wl'+col,col,.9),bevel=0); box(w-.06,D,.05,(x,0,z+.03),wood,bevel=.01); point((x,-.25,z+ch-.2),e,light,.15); cyl(.07,.05,(x,-.1,z+ch-.08),win,bevel=.01); return empty((x,0,z+.06))
if part!='crew':
    top=z0+rows*ch; bot=-1.5
    for r in range(rows+1): box(n*cw+.1,D+.1,.08,(0,0,z0+r*ch),shell,bevel=.02)
    for r in range(rows):
        for c in range(1,n):
            if not(r==rows-1): box(.07,D,ch,(-HW+c*cw,0,z0+(r+.5)*ch),shell,bevel=.01)
    for d in(-1,1):
        box(.16,D+.2,top-bot,(d*(HW+.06),0,(top+bot)/2),shell,bevel=.05); box(.18,D+.22,.14,(d*(HW+.06),0,z0),org,bevel=.03)
        # fins and side pods
        for i in range(3): box(.1,.5,.9-i*.22,(d*(HW+.2+i*.16),0,bot+.3-i*.16),org if i<2 else st,bevel=.03)
        for r in range(rows): tor(.0 if 0 else .13,.03,(d*(HW+.15),-.2,z0+(r+.5)*ch),br,None,X,seg=24)
    # the nose, with OSC-1 on its tip
    nz=.42 if not wide else .45; pxx=0 if wide else .74
    c0=cyl(HW+.14,nz,(0,.05,top+nz/2+.04),shell,r2=.9 if not wide else 1.3,v=96); c0.scale=(1,.55,1); o=cyl(HW+.18,.12,(0,.05,top+.06),org,v=96); o.scale=(1,.55,1)
    for x in(-.5,0,.5): tor(.11,.03,(x,-.72 if not wide else -1.2,top+.25),br,None,(R(80),0,0),seg=32); sph(.1,(x,-.7 if not wide else -1.19,top+.25),win,scale=(1,.3,1),seg=24)
    cyl(.24,.12,(pxx*.6,0,top+nz+.04),st); cyl(.06,.3,(pxx,0,top+nz-(0 if wide else .2)),st); probe(None,(pxx,0 if wide else -1.3,top+nz+(.38 if wide else .16)),s=.27 if wide else .26,engine=False)
    # rooms: bridge across the top
    e=room(0,2,walls[1],'#b9e2ff',22,n); tor(.34,.05,(0,.5,.48),br,e,F); sph(.33,(0,.52,.48),mat('sky','#081128',.3),e,scale=(1,.1,1)); sph(.15,(.06,.45,.5),mars_mat(),e)
    for x in((-1.55,-.85,.85,1.55) if wide else(-.95,.95)): box(.5,.3,.34,(x,.25,.17),st,e,bevel=.04); box(.42,.05,.24,(x,.12,.48),wb,e,bevel=.02)
    # garden
    e=room(0,1,walls[5],'#b9e2ff',16); [(box(1.1,.26,.1,(0,.3,z),wood,e,bevel=.02),[sph(.1,(x,.28,z+.13),grn,e,seg=14) for x in(-.42,-.2,.02,.24,.44)],[sph(.04,(x,.2,z+.19),red if i%2 else win,e,seg=10) for i,x in enumerate((-.4,-.1,.2,.42))]) for z in(.12,.46)]
    # bunks
    e=room(1,1,walls[2],'#ffb37a',14); [(box(1.0,.4,.08,(.08,.25,z),wood,e),box(.95,.38,.1,(.08,.25,z+.08),c,e,bevel=.04),sph(.1,(-.3,.2,z+.19),wh,e,scale=(1.3,1,.7),seg=16)) for z,c in((.1,bl),(.48,org))]; [cap((.6,.05,0),(.6,.05,.95),.025,st,e)]
    # workshop (jets), galley, gym, lab
    e=room(0,0,walls[4],'#ffd9a8',16); box(1.0,.3,.06,(0,.25,.4),wood,e); [box(.07,.25,.4,(x,.25,.2),wood,e) for x in(-.42,.42)]; cyl(.1,.34,(-.15,.2,.53),st,e,X); cyl(.07,.12,(.1,.2,.53),cop,e,X,r2=.14); [cap((-.4+i*.2,.48,.58),(-.4+i*.2,.48,.74),.025,st if i%2 else org,e) for i in range(5)]
    e=room(1,0,walls[3],'#ffd9a8',16); cyl(.28,.05,(-.1,0,.4),wh,e); cyl(.05,.4,(-.1,0,.2),st,e); cyl(.06,.1,(-.18,-.05,.47),org,e); box(.4,.3,.8,(.48,.3,.4),wh,e); box(.3,.05,.3,(.48,.14,.56),bl,e); sph(.03,(.36,.12,.3),win,e,seg=8)
    if wide:
        e=room(2,1,walls[0],'#b9e2ff',16); cyl(.05,.5,(0,.2,.25),st,e); q=empty((0,.15,.55),(0,R(-35),0),e); cyl(.1,.6,(0,0,.05),br,q,r2=.14); cyl(.15,.06,(0,0,.38),wh,q); sph(.14,(.5,.35,.6),earth_mat(),e); box(.3,.2,.45,(.5,.35,.22),wood,e)
        e=room(2,0,walls[6],'#8ccfff',16); [(cyl(.15,.62,(x,.25,.36),wh,e),sph(.15,(x,.25,.67),org,e,seg=24),tor(.155,.02,(x,.25,.4),bl,e)) for x in(-.4,0,.4)]
    # the boiler room
    box(n*cw,.06,z0-bot,(0,D/2,(z0+bot)/2),mat('bw','#141a3a',.9),bevel=0); box(n*cw+.2,D+.1,.12,(0,0,bot),shell,bevel=.03)
    for d in(-1,1):
        for i in range(3 if wide else 1): x=d*(1.25+i*.28+(0 if wide else .02)); tube([(x,.3,bot),(x,.3,.2),(x-d*.1,.3,.7),(x-d*.1,.3,z0)],.07,[cop,bl,st][i]); tor(.1,.03,(x,.22,-.5+i*.3),br,None,(0,0,0),seg=24)
    cz=-.3; tor(1.0,.13,(0,-.6,cz),st,None,F,seg=128); tor(1.0,.05,(0,-.73,cz),cop,None,F,seg=128); cyl(.97,.5,(0,-.45,cz),dk,None,F,v=96); k=.95 if part=='press' else 1
    sph(.86*k,(0,-.66,cz),mat('thr','#25599f',.35,emit='#25599f',es=.3),scale=(1,.4,1),seg=128); tor(.86*k,.03,(0,-.69,cz),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1),None,F,seg=128)
    for x in((-1.3,0,1.3) if wide else(-.8,.8)): cyl(.3,.2,(x,0,bot-.14),dk); cyl(.46,.44,(x,0,bot-.42),st,r2=.28); tor(.46,.045,(x,0,bot-.63),cop); cyl(.38,.03,(x,0,bot-.63),wb,bevel=0)
CR=[(-.45,2,'#3474c4'),(.45,2,'#e8894a'),(-.55-(cw/2 if not wide else cw)+.35,1,'#3d9a4a'),(-.2-(cw/2 if not wide else cw),0,'#d99a1c'),((cw/2 if not wide else 0)+.18,0,'#c58bd0')]+([(1.15,2,'#3d9a4a'),(cw-.3,1,'#3474c4'),(cw+.2,0,'#e8894a'),(.1,1,'#e8894a')] if wide else [(cw/2+.2,1,'#e8894a')])
if part=='crew':
    up=sys.argv[3]=='1'
    for i,(x,r,t) in enumerate(CR): astro(loc=(x,-.3,z0+ch*r+.07+(.13 if up and not(r==0) or up and 1 else 0)),rot=(0,0,R((i*53)%70-35)),s=.33,arms=(158,158) if up else [(35,30),(30,80),(75,35)][i%3],trim=t)
sun((52,0,-34),1.9,'#fff2e0',4); area((-3,-8,2),(0,0,1),190,3,'#c9d4ee'); area((4,-7,-2),(0,0,0),130,3,'#a8b8ff'); point((0,-1.6,-.3),16,'#8ccfff',.3)
cz=1.5 if wide else 1.68; cam((0,-26,cz),(0,0,cz),ortho=H/px)
print('POS',dict(c=project((0,-.66,-.3))[:2],r=project((.86,-.66,-.3))[:2],nz=[project((x,0,-2.15))[:2] for x in((-1.3,0,1.3) if wide else(-.8,.8))],lamps=[project((math.cos(R(90-i*30)),-.75,-.3+math.sin(R(90-i*30))))[:2] for i in range(12)],crew=[project((x,0,z0+ch*r+.45))[:2] for x,r,_ in CR],rooms=[project((-HW+cw*c,0,z0+ch*(r+1)))[:2] for r in range(rows) for c in range(n)],cw=round(cw*px,1),ch=round(ch*px,1)),flush=True)
shot(f'house-{sys.argv[1]}-{part}'+(sys.argv[3] if part=='crew' else ''))
