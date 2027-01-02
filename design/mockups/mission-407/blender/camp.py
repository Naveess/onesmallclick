# O: the campfire. The crew sits round a blue fire on an asteroid, and its sparks carry OSC-1 up.
from lib import *
wide=sys.argv[1]=='d'; W,H=(720,450) if wide else (195,422); L=int(sys.argv[2]) # how high the fire burns
s=reset(W,H,64,'#25407c',[.34,.34,.3,.28][L]); 
gr=mat('gr','#3a2350',.95,noise=['#4f2a5c','#6b3a72'],nscale=1.5,bump=.7,bscale=2.4); rk=mat('rk','#3c4a74',.9,noise=['#5a6a98'],nscale=3,bump=.5,bscale=5); dk=mat('dk','#10172e',.8); wood=mat('wood','#5a2c12',.85,noise=['#8a4620'],nscale=6); br=mat('br','#d99a1c',.35,.7); wh=white(); org=mat('org','#c8501f',.7); org2=mat('org2','#e8894a',.7); win=mat('win','#ffd9a8',.3,emit='#ffb37a',es=2.4); st=mat('st','#9aa8c6',.4,.5); bl=mat('blu','#3474c4',.7)
# the ground: a rolling piece of asteroid
bpy.ops.mesh.primitive_grid_add(x_subdivisions=160,y_subdivisions=160,size=40,location=(0,8,0)); g=fin(gr)
from mathutils import noise as N
for v in g.data.vertices:
    x,y=v.co.x,v.co.y+8; d=math.hypot(x,y); f=min(1,max(0,(d-3.6)/4)); v.co.z=f*(N.noise(Vector((x*.28,y*.28,3)))*.9+.15)+N.noise(Vector((x*1.1,y*1.1,0)))*.07-max(0,d-7)**2*.016
    for cx,cy,r in ((-4.6,3.6,1.1),(5.4,4.8,1.5),(3.4,-1.9,.6),(-3.1,-2.2,.5)):
        q=math.hypot(x-cx,y-cy)/r
        if q<1.5: v.co.z+=(-.35*(1-q*q) if q<1 else .16*math.sin((q-1)/.5*math.pi))*min(1,r)
# the fire: stones, and THRUST
for i in range(15):
    a=i/15*6.283; random.seed(i); o=sph(.25,(1.34*math.cos(a),1.34*math.sin(a),.1),rk,seg=20,scale=(random.uniform(.9,1.25),random.uniform(.8,1.1),random.uniform(.75,1.05)),rot=(0,0,a))
cyl(1.22,.1,(0,0,.06),dk,v=96); tor(1.08,.06,(0,0,.14),br,seg=128)
k=.95 if len(sys.argv)>3 else 1
sph(1.0*k,(0,0,.12),mat('thr','#25599f',.35,emit='#25599f',es=.35),scale=(1,1,.3),seg=128); tor(1.0*k,.03,(0,0,.17),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1),seg=128)
# the crew round it, on logs and crates
def sitter(a,r,trim,arms=(40,40),s=.62,seat='log',turn=0):
    q=R(a); x,y=r*math.sin(q),r*math.cos(q); rot=-q+R(turn); e=empty((x,y,0),(0,0,rot))
    if seat=='log': cyl(.24,1.0,(0,.05,.2),wood,e,(0,R(90),0)); [cyl(.19,.02,(d*.505,.05,.2),org2,e,(0,R(90),0),bevel=0) for d in(-1,1)]
    else: box(.62,.55,.46,(0,.08,.23),bl,e,bevel=.05); box(.64,.57,.07,(0,.08,.3),wh,e,bevel=.02)
    f=astro(e,loc=(0,0,.1),s=s,arms=arms,trim=trim,legs=6); [cap((d*.12,-.05,.42),(d*.17,-.42,.4),.11,mat('suit#e6ebf6'),e) and cap((d*.17,-.42,.4),(d*.17,-.46,.12),.1,mat('suit#e6ebf6'),e) for d in(-1,1)]; return e
C=[(-32,2.5,'#e8894a',(40,70),'log'),(4,2.75,'#3474c4',(150,150),'crate'),(38,2.5,'#3d9a4a',(70,40),'log')]
if wide: C=[(-78,2.9,'#d99a1c',(40,120),'crate'),(-44,2.7,'#e8894a',(40,70),'log'),(-12,2.8,'#3474c4',(150,150),'log'),(20,2.8,'#c58bd0',(60,40),'crate'),(50,2.7,'#3d9a4a',(70,40),'log'),(80,2.9,'#8ccfff',(120,40),'log')]
for a,r,t,ar,se in C: sitter(a,r,t,ar,seat=se)
# camp: a tent, a lamp on a pole, a little telescope, a flag
def tent(x,y,k,c):
    e=empty((x,y,.05),(0,0,R(-20 if x<0 else 24)),None,k); sph(1,(0,0,0),c,e,scale=(1,1,.95)); [tor(1.01,.035,(0,0,0),wh,e,(R(90),0,R(a)),mseg=8) for a in(0,60,120)]; sph(.44,(0,-.8,.1),win,e,scale=(.8,.5,1)); tor(1,.07,(0,0,.03),wh,e)
tent(-3.6 if wide else -1.95,4.9 if wide else 4.6,1.25 if wide else 1.0,org)
if wide: tent(5.1,5.8,1.15,bl)
px,py=(2.9,4.6) if wide else (1.75,4.3); cap((px,py,0),(px,py,2.3),.05,st); cap((px,py,2.25),(px-.4,py-.1,2.25),.035,st); sph(.16,(px-.42,py-.1,2.05),win,seg=20); box(.02,.02,.1,(px,py,2.3),st); box(.6,.03,.36,(px+.34,py,2.1),org2,bevel=.01)
# light: the moonlight is cool, the fire does the rest
sun((58,0,-50),[.75,.7,.55,.5][L],'#a8b8ff',3)
fc=['#8ccfff','#8ccfff','#b9e2ff','#ffb37a'][L]; point((0,-.1,1.3),[170,420,700,820][L],fc,.5); point((0,-1.6,.9),[14,30,40,46][L],fc,.3); area((0,-8,5),(0,0,0),[90,90,80,80][L],4,'#8a9adf')
if wide: cam((0,-9.6,6.0),(0,1.0,.55),lens=60)
else: cam((0,-10.4,7.2),(0,1.5,.55),lens=52)
top=max(project((0,y,0))[1] for y in(9,10)); q=[project((math.cos(R(90-i*30))*1.34,math.sin(R(90-i*30))*1.34,.3))[:2] for i in range(12)]
print('POS',dict(c=project((0,0,.2))[:2],rx=project((1,0,.2))[:2],ty=project((0,1,.2))[:2],by=project((0,-1,.2))[:2],lamps=q,hor=project((0,11,0))[:2],heads=[project((r*math.sin(R(a)),r*math.cos(R(a)),1.25))[:2] for a,r,*_ in C],lamp=project((px-.42,py-.1,2.05))[:2]),flush=True)
shot(f'camp-{sys.argv[1]}-{L}'+('press' if k<1 else ''))
