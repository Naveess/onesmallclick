# H: a clockwork solar system. The Sun is THRUST.
from lib import *
from PIL import Image
wide=sys.argv[1]=='d'; frames=int(sys.argv[2]) if len(sys.argv)>2 else 1
W,H=(720,450) if wide else (195,422)
s=reset(W,H,64,'#5f7fb4',.55)
br=mat('brass','#c07f08',.42,.55); brl=mat('brassl','#e8b020',.36,.55); wood=mat('navy','#12204c',.75); wood2=mat('navy2','#1c2c62',.75); dk=dark(); st=steel()
def gear(r,n,z,h,m,loc=(0,0),inner=0,tooth=.09,a0=0):
    import bmesh
    bm=bmesh.new(); k=[]
    for i in range(n):
        for f,rr in ((0,r),(.28,r),(.38,r+tooth),(.9,r+tooth)):
            a=2*math.pi*(i+f)/n+a0; k.append(bm.verts.new((rr*math.cos(a),rr*math.sin(a),0)))
    if inner:
        q=[bm.verts.new((inner*math.cos(2*math.pi*i/len(k)+a0),inner*math.sin(2*math.pi*i/len(k)+a0),0)) for i in range(len(k))]
        for i in range(len(k)): bm.faces.new((k[i],k[(i+1)%len(k)],q[(i+1)%len(k)],q[i]))
    else: bm.faces.new(k)
    g=bmesh.ops.extrude_face_region(bm,geom=list(bm.faces)); bmesh.ops.translate(bm,verts=[v for v in g['geom'] if isinstance(v,bmesh.types.BMVert)],vec=(0,0,h)); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new('g'); bm.to_mesh(me); o=bpy.data.objects.new('g',me); bpy.context.collection.objects.link(o); o.location=(*loc,z); setmat(o,m); b=o.modifiers.new('b','BEVEL'); b.width=.012; b.segments=2; return o
# the table
cyl(4.3,.5,(0,0,-.45),wood,bevel=.06,v=160); cyl(4.34,.1,(0,0,-.3),br,bevel=.03,v=160)
big=gear(4.42,96,-.62,.16,br,inner=3.9,tooth=.15)
for rr,hh,mm in ((4.0,.012,wood2),(2.9,.02,wood),(2.0,.028,wood2)): cyl(rr,hh,(0,0,-.2+hh/2),mm,bevel=0,v=160)
for r in (1.72,2.35,3.35,4.05): tor(r,.022 if r<4 else .05,(0,0,-.195),brl,seg=160,mseg=8)
for i in range(72):
    a=i*R(5); l=.16 if i%6==0 else .08; box(l,.022,.02,((4.02-l/2-.06)*math.cos(a),(4.02-l/2-.06)*math.sin(a),-.195),brl,rot=(0,0,a),bevel=0)
for a,r,n in ((200,2.78,18),(20,2.78,18)):   # open wells with the works showing
    pass
g1=[]
for (x,y,r,n,d) in ((-2.05,2.15,.7,20,1),(-.98,2.75,.42,12,-1),(-2.95,1.0,.44,12,-1)):
    cyl(r+.2,.03,(x,y,-.2),dk,bevel=.0); tor(r+.2,.035,(x,y,-.17),brl,mseg=8); o=gear(r-.02,n,-.19,.08,brl,(x,y),inner=r*.55,tooth=.09); g1.append((o,n,d)); cyl(.09,.14,(x,y,-.13),st); 
    for k in range(4): 
        b=box(r*.62,.06,.05,(r*.31*math.cos(k*math.pi/2),r*.31*math.sin(k*math.pi/2),.04),brl,o,rot=(0,0,k*math.pi/2),bevel=.0)
# Sun: a brass sunburst round a blue dome
for i in range(24):
    a=2*math.pi*i/24+R(7.5); l=.34 if i%2 else .17; import bmesh
    bm=bmesh.new(); w=.17 if i%2 else .13; vs=[bm.verts.new(v) for v in ((0,-w,0),(l,0,0),(0,w,0),(0,0,.16))]
    for f in ((0,1,3),(1,2,3),(2,0,3),(0,2,1)): bm.faces.new([vs[q] for q in f])
    me=bpy.data.meshes.new('r'); bm.to_mesh(me); o=bpy.data.objects.new('r',me); bpy.context.collection.objects.link(o); o.location=(1.4*math.cos(a),1.4*math.sin(a),-.16); o.rotation_euler=(0,0,a); setmat(o,brl)
cyl(1.44,.36,(0,0,-.03),br,bevel=.07,v=128); tor(1.33,.08,(0,0,.17),brl,seg=128); cyl(1.26,.1,(0,0,.17),dk,v=96)
for i in range(12):
    a=R(90-i*30); sph(.055,(1.33*math.cos(a),1.33*math.sin(a),.24),mat('lampoff','#3a2414',.4),seg=12)
dome=empty((0,0,.1)); sph(1.18,(0,0,0),mat('thr','#25599f',.35,0,emit='#25599f',es=.3),dome,scale=(1,1,.42),seg=128); tor(1.18,.035,(0,0,.06),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1.0),dome,seg=128)
# arms and planets
def arm(a,r,pz,pr): 
    x,y=r*math.cos(R(a)),r*math.sin(R(a)); tube([(math.cos(R(a))*1.4,math.sin(R(a))*1.4,-.05),(x*.97,y*.97,-.05)],.07,brl,smooth=False); cyl(.13,.12,(x,y,-.1),br,bevel=.02); cyl(.035,pz,(x,y,pz/2-.1),brl,bevel=0); tor(.11,.03,(x,y,pz-pr-.02),brl,mseg=8); return (x,y,pz)
EA,MA=(231,64) if not wide else (205,36)
P={'merc':arm(172,1.95,.34,.12),'venus':arm(8 if not wide else 352,2.0,.5,.2)}
sph(.13,P['merc'],mat('merc','#9aa3b8',.8)); sph(.22,P['venus'],mat('ven','#e8b070',.6,noise=['#ffd9a8'],nscale=3))
P['earth']=arm(EA,2.35,.75,.42); P['mars']=arm(MA,3.35,1.25,.72)
em=sph(.42,P['earth'],earth_mat()); mm=sph(.72,P['mars'],mars_mat())
sph(.11,(P['earth'][0]-.5,P['earth'][1]+.1,P['earth'][2]+.25),mat('moon','#bac3d6',.8))
# the crew's path between them: a glowing inlay, done part bright, the rest dotted
pts=[]
a0,a1=EA-360 if EA>MA+180 else EA,MA
a0=EA-360; 
for i in range(61):
    t=i/60; a=R(a0+(a1-a0)*t); r=2.35+(3.35-2.35)*(t*t*(3-2*t)); pts.append((r*math.cos(a),r*math.sin(a),-.18))
blue=mat('path','#4a8fe0',.5,emit='#4a8fe0',es=1.0); dim=mat('pathd','#3c5a8e',.4,emit='#3474c4',es=.5)
k=int(60*.463); tube(pts[:k+1],.06,blue,smooth=False)
for i in range(k+2,61,2): sph(.045,pts[i],dim,seg=12)
for f in (.25,.5,.75,.896): q=pts[int(60*f)]; cyl(.11,.05,(q[0],q[1],-.17),blue if f<.463 else mat('nx','#ffb37a',.3,emit='#e8894a',es=.7) if f==.5 else dim,bevel=.01)
q=pts[k]; cyl(.17,.06,(q[0],q[1],-.16),brl); cyl(.03,.5,(q[0],q[1],.05),brl,bevel=0); probe(None,(q[0],q[1],.62),(R(-8),R(28),R(8)),.15)
sun((38,8,-35),2.4,'#fff0dc',6); area((-5,-3,5),(0,0,0),260,3,'#7fb0e6'); area((4,5,3.5),(0,0,0),90,2.5,'#ffb37a'); point((0,0,1.9),45,'#8ccfff',.5)
if wide: cam((-.35,-10.4,8.3),(-.35,-.25,.2),lens=56)
else: cam((.28,-10.0,12.2),(.28,1.15,0),lens=54)
pj={k:project(v) for k,v in dict(P,sun=(0,0,.3),probe=(q[0],q[1],.75)).items()}; pj['dome']=[project((1.18,0,.16)),project((0,-1.18,.16)),project((0,1.18,.16))]; pj['path']=[project(v)[:2] for v in pts]; pj['k']=k; pj['lamps']=[project((1.33*math.cos(R(90-i*30)),1.33*math.sin(R(90-i*30)),.27))[:2] for i in range(12)]; pj['mr']=project((P['mars'][0]+.72,P['mars'][1],P['mars'][2])); print('POS',pj,flush=True)
if len(sys.argv)>3: dome.location.z=.07; dome.scale=(.95,.95,.95); shot(f'orrery-{sys.argv[1]}-press'); sys.exit()
for f in range(frames):
    big.rotation_euler.z=2*math.pi/96*f/max(1,frames)
    for o,n,d in g1: o.rotation_euler.z=d*2*math.pi/n*f/max(1,frames)
    shot(f"orrery-{sys.argv[1]}-{f}")
