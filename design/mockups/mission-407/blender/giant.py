# P: the giant. A friendly robot carries OSC-1 to Mars, and THRUST is its heart.
from lib import *
wide=sys.argv[1]=='d'; W,H=(720,450) if wide else (195,422); part=sys.argv[2]
s=reset(W,H,60,'#3c5a8e',.5); F=(R(90),0,0); X=(0,R(90),0); px=42 if not wide else 58
wh=mat('wh','#c9d4ee',.4,.2); bl=mat('bl','#25599f',.38,.3); nv=mat('nv','#1c3a6e',.4,.3); dk=mat('dk','#10172e',.6); org=mat('org','#e8894a',.42,.15); cop=mat('cop','#c8743e',.35,.5); st=mat('st','#8a9ac0',.38,.55); br=mat('br','#d99a1c',.3,.75); wb=mat('wb','#b9e2ff',.3,emit='#8ccfff',es=2.5); win=mat('win','#ffd9a8',.3,emit='#ffb37a',es=2.4)
press=part=='press'
def bolt(x,y,z): sph(.045,(x,y,z),br,seg=12)
def limb(a,b,r1,r2,m): a,b=Vector(a),Vector(b); cap(a,b,r1,m,None,r2)
def bands(a,b,r,n,m):
    a,b=Vector(a),Vector(b); q=(b-a).to_track_quat('Z','Y').to_euler()
    for i in range(n): o=tor(r,.07,a+(b-a)*((i+.5)/n),m); o.rotation_euler=q
if part!='crew':
    # chest
    sph(1.5,(0,0,0),wh,scale=(1.12,.78,1.0),seg=96); tor(1.3,.09,(0,-.05,.0),bl,None,(R(90),0,0),seg=96).scale=(1.16,1.0,1)
    tor(1.0,.13,(0,-1.0,-.02),st,None,F,seg=128); tor(1.0,.05,(0,-1.13,-.02),cop,None,F,seg=128); cyl(.97,.4,(0,-.9,-.02),dk,None,F,v=96)
    k=.95 if press else 1; sph(.86*k,(0,-1.06,-.02),mat('thr','#25599f',.35,emit='#25599f',es=.3),scale=(1,.4,1),seg=128); tor(.86*k,.03,(0,-1.09,-.02),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1),None,F,seg=128)
    for d in(-1,1): box(.36,.2,.12,(d*.62,-.85,1.08),org,None,(0,R(d*26),0),bevel=.04)
    # neck and head
    cyl(.36,.4,(0,0,1.55),dk); [tor(.37,.05,(0,0,1.47+i*.11),st) for i in range(3)]
    hz=2.42; sph(1,(0,0,hz),wh,scale=(1.02,.82,.8),seg=96); tor(.8,.07,(0,-.3,hz),bl,None,F,seg=96).scale=(1.02,.78,1)
    sph(.82,(0,-.2,hz),mat('face','#081128',.95),scale=(1.0,.82,.77),seg=96)
    for d in(-1,1): cyl(.26,.26,(d*1.0,0,hz),org,None,X); cyl(.17,.34,(d*1.05,0,hz),st,None,X)
    cyl(.05,.34,(0,0,hz+.92),st); sph(.13,(0,0,hz+1.14),win,seg=24); cyl(.18,.12,(0,0,hz+.79),org)
    # the raised arm holds OSC-1; the other is a fist on the hip
    S1=Vector((1.72,0,.72)); E1=Vector((2.5,-.1,1.35)) if wide else Vector((2.08,-.2,1.6)); H1=Vector((2.35,-.3,2.45)) if wide else Vector((1.3,-.5,2.85))
    S2=Vector((-1.72,0,.72)); E2=Vector((-2.35,0,-.3)) if wide else Vector((-1.86,-.1,-.55)); H2=Vector((-1.75,-.5,-1.15)) if wide else Vector((-1.58,-.5,-1.55))
    for S,E,A in((S1,E1,H1),(S2,E2,H2)):
        sph(.52,S,org,seg=48); tor(.52,.06,S,wh,None,(0,R(90),0)); bands(S,E,.25,5,dk); limb(S,E,.22,.22,st); sph(.33,E,org,seg=40); limb(E,E+(A-E)*.78,.34,.44,wh); q=(A-E).to_track_quat('Z','Y').to_euler(); o=tor(.44,.07,E+(A-E)*.8,bl); o.rotation_euler=q
        o=box(.62,.5,.5,A,nv,bevel=.14); o.rotation_euler=q
    u=(H1-E1).normalized(); q=u.to_track_quat('Z','Y').to_euler(); hnd=empty(H1,q)
    for i in range(4): cap((-.28+i*.19,-.2,.2),(-.34+i*.225,-.3,.52),.085,org,hnd)
    cap((.3,.1,.1),(.46,-.1,.36),.1,org,hnd)
    for i in range(4): sph(.1,H2+Vector((-.24+i*.16,-.28,-.06)),org,seg=20)
    P=H1+Vector((.05,-.1,  .8 if wide else .68)); probe(None,P,(0,R(6),0),.44 if wide else .37,engine=False)
    # hips, legs and rocket feet
    cyl(.72,.4,(0,0,-1.55),dk); tor(.74,.08,(0,0,-1.5),st); sph(.85,(0,0,-1.95),nv,scale=(1,.75,.6))
    for d in(-1,1):
        h=Vector((d*.55,0,-2.1)); k_=Vector((d*.78,-.15,-3.1)); f=Vector((d*.86,.1,-4.1)); bands(h,k_,.26,4,dk); limb(h,k_,.23,.23,st); sph(.36,k_,org,seg=40); limb(k_,f,.38,.5,wh); cyl(.52,.34,f+Vector((0,0,-.2)),bl,r2=.44,rot=(R(180),0,0)); cyl(.62,.4,f+Vector((0,0,-.55)),st,r2=.42); tor(.62,.05,f+Vector((0,0,-.74)),cop); cyl(.52,.04,f+Vector((0,0,-.74)),wb,bevel=0)
CR=[(-1.72,1.2),(1.5 if wide else 1.62,1.2),(-.62,3.1)]
if part=='crew':
    up=sys.argv[3]=='1'
    for i,(x,z) in enumerate(CR): astro(loc=(x,-.1,z+(.12 if up else 0)),rot=(0,0,R(-20+i*20)),s=.36,arms=(158,158) if up else (30,140) if i==1 else (35,30),trim=['#e8894a','#3d9a4a','#d99a1c'][i])
sun((50,0,-36),2.8,'#fff2e0',4); area((5,-5,-2),(0,0,0),260,3,'#a8b8ff'); area((-4,-7,3),(0,0,1),200,3,'#c9d4ee'); point((0,-2.2,-4.6),120,'#8ccfff',.4); point((0,-2.6,0),40,'#8ccfff',.4)
cz=1.15 if wide else 1.25; cam((0,-26,cz),(0,0,cz),ortho=H/px)
print('POS',dict(c=project((0,-1.1,-.02))[:2],r=project((.86,-1.1,-.02))[:2],face=project((0,-1,2.42))[:2],px=px,ft=[project((d*.86,.1,-4.88))[:2] for d in(-1,1)],lamps=[project((math.cos(R(90-i*30)),-1.15,-.02+math.sin(R(90-i*30))))[:2] for i in range(12)],crew=[project((x,0,z+.4))[:2] for x,z in CR],ant=project((0,0,3.56))[:2]),flush=True)
shot(f'giant-{sys.argv[1]}-{part}'+(sys.argv[3] if part=='crew' else ''))
