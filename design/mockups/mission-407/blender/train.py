# M: the night train. THRUST is the engine's great driving wheel.
from lib import *
wide=sys.argv[1]=='d'; W,H=(720,450) if wide else (195,422); part=sys.argv[2]
s=reset(W,H,56,'#3c5a8e',.55); px=62 if wide else 55 # px a unit
bl=mat('bl','#1c3a6e',.35,.35,coat=.4); bl2=mat('bl2','#25599f',.35,.3); br=mat('br','#d99a1c',.3,.75); cop=mat('cop','#c8743e',.35,.5); dk=mat('dk','#10172e',.6); st=mat('st','#9aa8c6',.4,.5); wh=white(); org=mat('org','#c8501f',.5); wood=mat('wood','#5a2c12',.8)
win=mat('win','#ffd9a8',.3,emit='#ffb37a',es=2.4); wb=mat('wb','#b9e2ff',.3,emit='#8ccfff',es=2); pur=mat('pur','#4f2a5c',.5)
F=(R(90),0,0); X=(0,R(90),0)
def wheel(r,x,z,y=-.75,spokes=8,a0=0,hub=.2,rim=.1,w=None):
    e=empty((x,y,z),(0,R(a0),0)); tor(r-rim,rim,(0,0,0),w or org,e,F,seg=96); tor(r-rim*.4,rim*.42,(0,-.05,0),st,e,F,seg=96)
    for i in range(spokes): q=R(i*360/spokes); cap((0,0,0),((r-rim)*math.sin(q),0,(r-rim)*math.cos(q)),.05,w or org,e)
    cyl(hub,.2,(0,-.05,0),br,e,F); return e
if part.startswith('wheel'):
    a=int(part[5:])*9 # ten spokes: four steps make one
    wheel(1.32,0,0,spokes=10,a0=a,hub=.3,rim=.12)
    for i in range(10): q=R(i*36+a+18); sph(.05,(1.2*math.sin(q),-.88,1.2*math.cos(q)),br,seg=12)
elif part in('hub','hub1'):
    k=.95 if part=='hub1' else 1
    tor(.72,.07,(0,-1,0),br,None,F,seg=128); cyl(.7,.2,(0,-.95,0),dk,None,F,v=96)
    sph(.66*k,(0,-1.02,0),mat('thr','#25599f',.35,emit='#25599f',es=.3),scale=(1,.35,1),seg=128); tor(.66*k,.025,(0,-1.05,0),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1),None,F,seg=128)
else:
    UP=empty((0,0,0))
    # the engine, facing right, its driving wheel at 0,0
    cyl(.62,2.15,(.38,0,1.30),bl,None,X,v=96); [tor(.625,.035,(x,0,1.30),br,None,X) for x in (-.3,.35,1.0)]
    cyl(.66,.34,(1.45,0,1.30),dk,None,X); cyl(.5,.08,(1.64,0,1.30),st,None,X); cyl(.07,.1,(1.7,0,1.30),br,None,X)
    cyl(.2,.5,(1.3,0,2.12),dk); cyl(.2,.34,(1.3,0,2.47),dk,r2=.36); tor(.36,.05,(1.3,0,2.65),br); cyl(.3,.03,(1.3,0,2.65),wb,bevel=0)
    sph(.24,(.72,0,1.92),br,scale=(1,1,.85)); cyl(.24,.1,(.72,0,1.87),br)
    cyl(.15,.16,(1.6,-.1,2.04),br,None,X); sph(.13,(1.69,-.1,2.04),win,scale=(.5,1,1))
    # cab, with the driver leaning out
    bx=-1.3; box(.9,1.3,.95,(bx,0,1.04),org,bevel=.05); [box(.1,1.3,.75,(bx+d,0,1.82),org,bevel=.03) for d in (-.4,.4)]; box(1.12,1.55,.12,(bx,0,2.25),dk,bevel=.05); box(.72,.1,.6,(bx,.5,1.82),win); box(.7,.06,.5,(bx,-.66,1.04),mat('pan','#8a2f1c',.5)); tor(.15,.025,(bx,-.7,1.04),br,None,F)
    astro(loc=(bx,-.25,1.04),rot=(0,0,R(35)),s=.5,arms=(30,145),trim='#3474c4')
    # frame, cylinder, small wheels, cowcatcher
    box(3.5,.9,.2,(.1,0,.1),dk,bevel=.03); cyl(.24,.5,(1.6,-.62,-.38),bl2,None,X); tor(.24,.03,(1.35,-.62,-.38),br,None,X); tor(.24,.03,(1.85,-.62,-.38),br,None,X)
    for x in (-1.72,1.72): wheel(.42,x,-.9,hub=.1,rim=.07,y=-.55)
    for x in (-1.72,1.72): box(.42,.6,.95,(x,.1,-.42),dk,bevel=.05)
    box(1.0,1.2,.6,(-1.3,0,.32),mat('pan2','#8a2f1c',.5),bevel=.04)
    for i in range(5): cap((1.85,-.5+i*.1,-.3),(2.25,-.62+i*.1,-1.2),.04,br)
    box(.2,.9,.4,(1.85,0,-.1),org)
    # OSC-1 rides on top, strapped down
    probe(None,(-.02,0,2.58),(0,0,0),.38); [cap((d*.28,-.3,2.35),(d*.42,-.5,1.85),.025,br) for d in(-1,1)]
    # coaches, each an upgrade
    def coach(x,c,kind):
        box(2.3,1.3,.2,(x,0,-.1),dk); [wheel(.42,x+d,-.9,hub=.1,rim=.07,y=-.6) for d in(-.75,.75)]; box(2.0,.7,.5,(x,.1,-.42),dk,bevel=.05); cap((x+1.15,0,-.1),(x+1.45,0,-.1),.06,st)
        if kind=='crew':
            box(2.2,1.3,1.15,(x,0,.55),c,bevel=.06); cyl(.72,2.3,(x,0,1.02),dk,None,X); box(2.2,1.34,.08,(x,0,.2),br,bevel=.01)
            box(2.2,.1,.5,(x,-1.3,.2),c,bevel=.03); box(2.2,.06,.06,(x,-1.36,.43),br,bevel=.01)
            for i in range(3): box(.58,.06,.6,(x-.7+i*.7,-.66,.74),win,bevel=.05); astro(loc=(x-.7+i*.7,-.86,-.02),s=.44,arms=(150,40) if i%2 else(40,150),trim=['#e8894a','#3d9a4a','#d99a1c'][i])
        if kind=='tank': cyl(.52,1.95,(x,0,.62),wh,None,X); [sph(.52,(x+d*.97,0,.62),wh,scale=(.5,1,1)) for d in(-1,1)]; [tor(.53,.04,(x+d*.5,0,.62),org,None,X) for d in(-1,0,1)]; cyl(.14,.2,(x,0,1.2),br)
        if kind=='sail':
            box(2.1,1.2,.1,(x,0,.05),wood); cyl(.05,1.6,(x,0,.8),st); q=empty((x,-.1,1.15),(0,R(-8),0)); box(1.9,.06,1.25,(0,0,0),wh,q); [box(.4,.08,.54,((i-1.5)*.45,-.02,(j-.5)*.6),cellmat(),q,bevel=.01) for i in range(4) for j in range(2)]
    coach(-3.25,pur,'crew')
    if wide: coach(-5.85,bl2,'tank')
sun((52,0,38),2.7,'#fff2e0',4); area((-3,-5,-2),(0,0,0),170,3,'#a8b8ff'); area((2,-6,3),(0,0,.5),140,3,'#c9d4ee'); point((2.6,-1.4,1.7),40,'#ffb37a',.2)
cx,cz=(.1,1.1) if not wide else (-.9,.75)
if part[:3] in('whe','hub'): s.render.resolution_x=s.render.resolution_y=int(px*2.9); cam((0,-20,0),(0,0,0),ortho=int(px*2.9)/px)
else:
    cam((cx,-20,cz),(cx,0,cz),ortho=H/px); print('POS',dict(c=project((0,-1,0))[:2],px=px,stack=project((1.3,0,2.68))[:2],front=project((2.2,0,-1.3))[:2],lamp=project((1.75,-.1,2.04))[:2],rail=project((0,0,-1.32))[1]),flush=True)
shot(f'train-{sys.argv[1]}-{part}')
