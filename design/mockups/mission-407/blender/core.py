# I: the engine room. THRUST is the star in the reactor. Four light levels.
from lib import *
from lib import _m
wide=sys.argv[1]=='d'; W,H=(720,450) if wide else (195,422)
s=reset(W,H,40,'#1b2a55',.35)
wall=mat('wall','#25335c',.7); wall2=mat('wall2','#1a2444',.7); rib=mat('rib','#5f7fb4',.45,.3); st=mat('stl','#9aa8c6',.45,.35); dk=mat('dk','#10172e',.7); flo=mat('floor','#1e2a50',.55,.1); org=mat('org','#c8743e',.5); brs=mat('brs','#d99a1c',.4,.5)
RW=5.2 if wide else 3.3; HT=3.3 if not wide else 2.9   # half width, half height of the hall
D=9
# floor with a walkway, lit edges
box(RW*2+2,D+6,.3,(0,0,-HT-.15),flo,bevel=0)
for i in range(-3,9): box(RW*2+2,.05,.04,(0,i*1.1-2,-HT+.01),dk,bevel=0)
for d in (-1,1): box(.12,D+6,.08,(d*1.9,0,-HT+.04),mat('edge','#25599f',.4,emit=['#3474c4','#8ccfff','#b9e2ff','#ffb37a'][int(sys.argv[2])],es=[.55,1.0,1.5,1.0][int(sys.argv[2])]),bevel=0)
# the far wall with a round window on space (left open)
import bmesh
def ringwall(ro,ri,y,m,cz):
    bm=bmesh.new(); n=96; a=[]; b=[]
    for i in range(n):
        t=2*math.pi*i/n; a.append(bm.verts.new((ri*math.cos(t),0,ri*math.sin(t)))); b.append(bm.verts.new((ro*math.cos(t),0,ro*math.sin(t))))
    for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    me=bpy.data.meshes.new('rw'); bm.to_mesh(me); o=bpy.data.objects.new('rw',me); bpy.context.collection.objects.link(o); o.location=(0,y,cz); setmat(o,m); return o
WZ=1.25 if not wide else .85; WR=2.35 if not wide else 2.25
ringwall(14,WR,4.2,wall,WZ); tor(WR,.2,(0,4.1,WZ),st,rot=(R(90),0,0),seg=128); tor(WR+.45,.08,(0,4.05,WZ),brs,rot=(R(90),0,0),seg=128)
for i in range(16):
    a=2*math.pi*i/16; cyl(.1,.2,((WR+.0)*math.cos(a),3.86,WZ+(WR+.0)*math.sin(a)),brs,rot=(R(90),0,0),v=6,bevel=.01,smooth=False)
# wall panels
for d in (-1,1):
    for k in range(3):
        for j in range(4):
            box(.9,.08,1.1,(d*(WR+1.25+k*1.05),4.1,-HT+.9+j*1.35),wall2 if (k+j)%2 else wall,bevel=.04)
# ribs down the hall, side pipes, hanging lights
for i,y in enumerate((3.0,.4,-2.2)):
    lineA=mat('lineA','#25599f',.4,emit=['#3474c4','#8ccfff','#b9e2ff','#ffb37a'][int(sys.argv[2])],es=[.55,1.0,1.5,1.0][int(sys.argv[2])]); pts=[(-RW,y,-HT),(-RW,y,HT*.35),(-RW*.72,y,HT*1.0),(0,y,HT*1.18),(RW*.72,y,HT*1.0),(RW,y,HT*.35),(RW,y,-HT)]
    tube(pts,.2,rib,smooth=False); tube([(p[0]*.95,p[1]-.12,p[2]*.95) for p in pts[1:-1]],.05,lineA,smooth=False)
    for d in (-1,1): box(.5,.6,.5,(d*RW,y,-HT+.25),dk)
for d in (-1,1):
    box(.3,D+6,HT*3,(d*(RW+.35),0,0),wall,bevel=0)
    for k,(z,rr,m) in enumerate(((-HT+.75,.2,org),(-HT+1.3,.14,st),(-HT+1.65,.1,brs))): tube([(d*(RW-.05),-6,z),(d*(RW-.05),4,z)],rr,m,smooth=False)
# balconies for the crew
BZ=-.35 if not wide else -.45
for d in ((-1,1) if wide else ()):
    x0=RW-1.25 if not wide else RW-1.9; bw=1.5 if not wide else 2.3; cx=d*(RW-bw/2+.1)
    box(bw,4.6,.16,(cx,1.2,BZ),st,bevel=.03); box(.1,4.6,.1,(d*(RW-bw+.15),1.2,BZ+.72),brs,bevel=.02)
    for k in range(7): cyl(.035,.7,(d*(RW-bw+.15),-1.0+k*.75,BZ+.38),st,bevel=0,v=12)
    box(.14,4.6,.06,(d*(RW-bw+.1),1.2,BZ-.06),mat('edge'),bevel=0)
GZ=WZ-WR-.25; box(WR*2+2.2,1.1,.16,(0,3.3,GZ),st,bevel=.03); box(WR*2+2.2,.1,.07,(0,2.72,GZ-.02),mat('edge'),bevel=0)
# the reactor: a base, a crown, and two claws round the star
RZ=-HT+1.55 if not wide else -HT+1.5; RY=-2.6; RR=1.0 if not wide else 1.05
cyl(1.35,.35,(0,RY,-HT+.17),dk,bevel=.06); cyl(1.15,.25,(0,RY,-HT+.42),st,bevel=.05); tor(1.0,.07,(0,RY,-HT+.57),brs)
ring=tor(RR+.2,.13,(0,RY,RZ),st,rot=(R(90),0,0),seg=128); tor(RR+.2,.05,(0,RY-.12,RZ),brs,rot=(R(90),0,0),seg=128)
L=[]
for i in range(12):
    a=R(90-i*30); p=((RR+.2)*math.cos(a),RY-.1,RZ+(RR+.2)*math.sin(a)); b=box(.26,.3,.34,p,dk,rot=(0,-a+R(90),0),bevel=.04); L.append((p[0],p[1]-.17,p[2]))
for a in (45,135,225,315):
    q=R(a); cap(((RR+.3)*math.cos(q),RY,RZ+(RR+.3)*math.sin(q)),((RR+1.0)*math.cos(q),RY+.3,RZ+(RR+1.0)*math.sin(q)),.12,rib)
    if a<180:
        tube([((RR+1.0)*math.cos(q),RY+.3,RZ+(RR+1.0)*math.sin(q)),((RR+1.3)*math.cos(q)*1.1,RY+.9,RZ+2.0),(RW*.7*(1 if a<90 else -1),RY+1.6,HT*1.1)],.1,org)
# the star itself
lv=int(sys.argv[2]); C=['#4a8fe0','#8ccfff','#b9e2ff','#ffb37a'][lv]; E=[90,260,560,620][lv]
sph(RR*.98,(0,RY,RZ),mat('star','#25599f',.5,emit='#25599f' ,es=.5),seg=96)
point((0,RY-.9,RZ+.2),E*.35,C,.5); point((0,RY+1.6,RZ+1.2),E,C,.8)
area((0,-7,6),(0,0,0),330,5,'#c9d4ee'); area((-3,3.0,5),(0,0,-2),60,2,'#ffb37a')
if wide: cam((0,-12.2,.35),(0,0,-.05),lens=58)
else: cam((0,-12.6,.5),(0,0,.1),lens=46)
r0=project((0,RY,RZ)); print('POS',dict(star=r0,rim=project((RR+.2,RY,RZ)),sr=project((RR*.98,RY,RZ)),win=project((0,4.1,WZ)),winr=project((WR-.15,4.1,WZ)),lamps=[project(p)[:2] for p in L],gal=[project((-1.9+k*.63,3.2,GZ+.08)) for k in range(7)],gh=project((0,3.2,GZ+1.2)),crew=[project((d*(RW-.75-(.0 if not wide else k%2*.7)),-.6+k*.95,BZ+.1)) for d in (-1,1) for k in range(4)]),flush=True)
shot(f'core-{sys.argv[1]}-{lv}')
