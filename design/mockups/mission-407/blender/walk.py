# L: inside your own helmet, hands on the probe.
from lib import *
import bmesh
wide=sys.argv[1]=='d'; part=sys.argv[2]; pr=float(sys.argv[3]) if len(sys.argv)>3 else 0
W,H=(720,450) if wide else (195,422)
s=reset(W,H,48,'#3c5a8e',.55)
su=mat('suit','#d8dfee',.7); su2=mat('suit2','#bac3d6',.7); org=mat('org','#e8894a',.55); dk=mat('dk','#1b2a55',.7); st=mat('stl','#9aa8c6',.4,.4); gd=gold(); grip=mat('grip','#3c5a8e',.8)
X=1 if not wide else 1.5
def hand(d):
    """one big glove, palm on the hull, fingers up; d=-1 left"""
    parts=[]
    def c(a,b,r,r2=None): parts.extend(cap(a,b,r,su,None,r2))
    # palm
    parts.append(sph(.5,(0,0,0),su,scale=(.98,.5,1.0),seg=40)); parts.append(sph(.44,(0,-.03,-.3),su,scale=(.95,.62,.8),seg=40))
    for i,(x,l,an) in enumerate(((-.36,.62,13),(-.125,.76,4),(.115,.72,-4),(.34,.56,-14))):
        q=R(an); b=Vector((x,.0,.36)); m=b+Vector((-math.sin(q)*l*.55,-.06,l*.55)); t=m+Vector((-math.sin(q)*l*.5,.1,l*.5)); c(b,m,.135,.13); c(m,t,.13,.115)
    k=-1 if d>0 else 1   # thumbs point in, to THRUST
    c((k*.36,-.05,-.2),(k*.72,-.08,.06),.165,.15); c((k*.72,-.08,.06),(k*.86,.02,.34),.15,.125)
    c((0,-.1,-.45),(0,-.22,-.85),.37,.36)
    # one smooth skin
    dg=bpy.context.evaluated_depsgraph_get(); bm=bmesh.new()
    for o in parts:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); bm.from_mesh(me)
    me=bpy.data.meshes.new('hand'); bm.to_mesh(me); h=bpy.data.objects.new('hand',me); bpy.context.collection.objects.link(h)
    for o in parts: bpy.data.objects.remove(o)
    setmat(h,su); rm=h.modifiers.new('r','REMESH'); rm.mode='VOXEL'; rm.voxel_size=.028; rm.use_smooth_shade=True; sm=h.modifiers.new('s','SMOOTH'); sm.factor=.5; sm.iterations=5
    e=empty(); h.parent=e
    for i,(x,z) in enumerate(((-.43,.72),(-.15,.84),(.13,.81),(.42,.66))): tor(.145,.022,(x,-.055,z),grip,e,seg=24,mseg=6)   # knuckle bands
    tor(.44,.1,(0,-.2,-.82),org,e,rot=(R(12),0,0)); tor(.43,.06,(0,-.26,-1.0),st,e,rot=(R(12),0,0))
    cyl(.46,2.6,(0,-.62,-2.25),su,e,rot=(R(-14),0,0),r2=.41,bevel=0)
    for z in (-1.35,-1.75,-2.15): tor(.465,.035,(0,-.34-(-z-1.0)*.25,z),su2,e,rot=(R(12),0,0))
    if d<0:  # a little screen on the left cuff
        box(.52,.1,.36,(0.02,-.84,-1.42),dk,e,rot=(R(-12),0,0),bevel=.04); box(.42,.04,.26,(0.02,-.9,-1.42),mat('scr','#8ccfff',.4,emit='#4a8fe0',es=.9),e,rot=(R(-12),0,0),bevel=.01)
    else: box(.3,.06,.22,(0,-.84,-1.4),org,e,rot=(R(-12),0,0),bevel=.02)
    return e
CZ=-1.02 if not wide else -1.05
K=.84 if not wide else .9
if part=='hull':
    HR=3.15 if not wide else 3.3; hc=(0,2.95-3.6+HR,CZ-.35)
    sph(HR,hc,mat('hull','#c98a12',.5,.35,bump=.1,bscale=9),seg=160)
    sm=mat('seam','#6b3d01',.6)
    for a in range(0,180,30): tor(HR+.004,.022,hc,sm,rot=(R(90),0,R(a)),seg=160,mseg=6)
    for z in (-1.6,1.45): tor(math.sqrt(HR*HR-z*z)+.004,.022,(hc[0],hc[1],hc[2]+z),sm,seg=160,mseg=6)
    # collar for THRUST
    yy=hc[1]-HR
    cyl(1.42*K,.3,(0,yy+.1,CZ),st,rot=(R(90),0,0),bevel=.05,v=128); cyl(1.28*K,.3,(0,yy+.0,CZ),dk,rot=(R(90),0,0),bevel=.02,v=128)
    for i in range(16): a=2*math.pi*i/16; sph(.05,(1.35*K*math.cos(a),yy-.07,CZ+1.35*K*math.sin(a)),gd,seg=10)
    dp=pr*.1; S_=.96-.05*pr; sph(.93*K*S_,(0,yy-.12+dp,CZ),mat('thr','#25599f',.35,emit='#25599f',es=.3),scale=(1,.4,1),seg=128); tor(.93*K*S_,.03,(0,yy-.14+dp,CZ),mat('thrl','#b9e2ff',.3,emit='#8ccfff',es=1),rot=(R(90),0,0),seg=128)
    # grab rails for the hands
    for d in (-1,1):
        xx=d*(1.95 if wide else 1.62); tube([(xx,yy+.62,CZ-.75),(xx,yy+.3,CZ-.75),(xx,yy+.3,CZ+.85),(xx,yy+.62,CZ+.85)],.07,org,smooth=False)
    # dish on the top, panels out to the sides
    cyl(.1,.6,(0,2.6,CZ-.35+HR+.1),st); sph(.62,(0,2.6,CZ-.35+HR+.45),white(),scale=(1,1,.4)); 
    for d in (-1,1):
        cyl(.09,2.2,(d*4.3,2.9,CZ+1.0),st,rot=(0,R(90),0)); box(3.2,.1,2.1,(d*6.4,2.9,CZ+1.0),white(),bevel=.02)
        for i in range(4):
            for j in range(2): box(.68,.14,.9,(d*6.4+(i-1.5)*.77,2.9,CZ+1.0+(j-.5)*1.0),cellmat(),bevel=0)
    print('POS',dict(c=project((0,yy-.15,CZ)),r=project((1.28,yy-.15,CZ))),flush=True) if s.camera else None
elif part=='hands':
    for d in (-1,1):
        h=hand(d); h.scale=(.9 if wide else .84,)*3; h.location=(d*(1.75 if wide else 1.36),-.95+.0+pr*.16,CZ-.42+pr*.10); h.rotation_euler=(R(-6-pr*5),R(d*-14),R(d*8))
elif part=='visor':
    n=96; pts=[]; ex=.55
    hw,hh=(2.66,1.66) if wide else (.9,1.9)
    for i in range(n):
        t=2*math.pi*i/n; c_,s_=math.cos(t),math.sin(t); pts.append((hw*math.copysign(abs(c_)**ex,c_),-5,hh*math.copysign(abs(s_)**ex,s_)))
    k=.11 if wide else .06
    tube(pts,k,mat('vis','#25335c',.45),cyclic=True,res=3); tube([(p[0]*.93 if wide else p[0]*.9,-4.9,p[2]*(.9 if wide else .945)) for p in pts],k*.22,org,cyclic=True,res=3)
    o=[(p[0]*1.6,-5.05,p[2]*1.45) for p in pts]; bm=bmesh.new(); a=[bm.verts.new((p[0],p[1],p[2])) for p in pts]; b=[bm.verts.new(p) for p in o]
    for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    me=bpy.data.meshes.new('v'); bm.to_mesh(me); q=bpy.data.objects.new('v',me); bpy.context.collection.objects.link(q); setmat(q,mat('visin','#10172e',.8))
sun((42,0,-30),2.6,'#fff2e0',5); area((3,-4,-4),(0,0,-1),200,3,'#4a8fe0'); area((-3,-5,3),(0,0,-1),90,3,'#c9d4ee')
cam((0,-10.5,0),(0,0,0),lens=(62 if wide else 54))
if part=='hull': yy=2.95-3.6; print('POS',dict(c=project((0,yy-.15,CZ)),r=project((.93*K,yy-.15,CZ)),lamps=[project((1.1*K*math.cos(R(90-i*30)),yy-.16,CZ+1.1*K*math.sin(R(90-i*30))))[:2] for i in range(12)],top=project((0,3,CZ-.35+HR))[:2]),flush=True)
shot(f'walk-{sys.argv[1]}-{part}'+(str(int(pr*2)) if part=='hands' or pr else ''))
