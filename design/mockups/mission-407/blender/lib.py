import bpy, math, random, sys, os, time
from mathutils import Vector, Matrix, Euler
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','out')+'/'
R=math.radians
def hexc(h,a=1):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4) for c in v)+(a,)
def reset(w,h,samples=48,world='#0e1a40',ws=.35,transparent=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
    s.render.engine='CYCLES'; c=s.cycles; c.samples=samples; c.use_denoising=True; c.max_bounces=5; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=4; c.filter_width=.9
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.film_transparent=transparent; s.render.image_settings.color_mode='RGBA'; s.render.use_persistent_data=True
    s.view_settings.view_transform='Standard'; s.render.threads_mode='AUTO'
    wd=bpy.data.worlds.new('w'); s.world=wd; 
    try: wd.use_nodes=True
    except Exception: pass
    bg=wd.node_tree.nodes.get('Background') or wd.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=hexc(world); bg.inputs[1].default_value=ws
    return s
_m={}
def clear_mats(): _m.clear()
def mat(name,col='#888888',rough=.5,metal=0,emit=None,es=1,bump=0,bscale=8,noise=None,nscale=4,coat=0,alpha=1,trans=0):
    """a plain material; noise=(col2) mixes two colours by noise"""
    if name in _m: return _m[name]
    m=bpy.data.materials.new(name); 
    try: m.use_nodes=True
    except Exception: pass
    nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=hexc(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat
    if trans: b.inputs['Transmission Weight'].default_value=trans
    if alpha<1: b.inputs['Alpha'].default_value=alpha
    if emit: b.inputs['Emission Color'].default_value=hexc(emit); b.inputs['Emission Strength'].default_value=es
    else: b.inputs['Emission Strength'].default_value=0
    if noise or bump:
        tc=nt.nodes.new('ShaderNodeTexCoord')
        if noise:
            n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=nscale; n.inputs['Detail'].default_value=5; nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
            r=nt.nodes.new('ShaderNodeValToRGB'); cs=[col]+list(noise); e=r.color_ramp.elements; e[0].position=.35; e[0].color=hexc(cs[0]); e[1].position=.68; e[1].color=hexc(cs[-1])
            for i,cc in enumerate(cs[1:-1]): q=e.new(.35+.33*(i+1)/(len(cs)-1)); q.color=hexc(cc)
            nt.links.new(n.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],b.inputs['Base Color'])
        if bump:
            n2=nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=bscale; n2.inputs['Detail'].default_value=6; nt.links.new(tc.outputs['Object'],n2.inputs['Vector'])
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.1; nt.links.new(n2.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    _m[name]=m; return m
def setmat(o,m):
    o.data.materials.clear(); o.data.materials.append(m); return o
def fin(m=None,smooth=True,parent=None,bevel=0,name=None):
    o=bpy.context.object
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=R(40); 
        w=o.modifiers.new('wn','WEIGHTED_NORMAL'); w.keep_sharp=False
    if m: setmat(o,m)
    if parent: o.parent=parent
    if name: o.name=name
    return o
def empty(loc=(0,0,0),rot=(0,0,0),parent=None,scale=1):
    o=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(scale,)*3
    if parent: o.parent=parent
    return o
def sph(r,loc,m,parent=None,scale=(1,1,1),seg=64,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r,location=loc,rotation=rot); o=fin(m,True,parent); o.scale=scale; return o
def cyl(r,h,loc,m,parent=None,rot=(0,0,0),v=64,bevel=.02,r2=None,smooth=True):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=h,location=loc,rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r2,depth=h,location=loc,rotation=rot)
    return fin(m,smooth,parent,bevel)
def box(sx,sy,sz,loc,m,parent=None,rot=(0,0,0),bevel=.03):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.context.view_layer.update()
    for v in o.data.vertices: v.co=Vector((v.co.x*sx,v.co.y*sy,v.co.z*sz))
    o.scale=(1,1,1); return fin(m,True,parent,bevel)
def tor(R1,r,loc,m,parent=None,rot=(0,0,0),seg=96,mseg=16):
    bpy.ops.mesh.primitive_torus_add(major_radius=R1,minor_radius=r,major_segments=seg,minor_segments=mseg,location=loc,rotation=rot); return fin(m,True,parent)
def tube(pts,r,m,parent=None,cyclic=False,res=6,taper=None,smooth=True):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; c.resolution_u=res; c.use_fill_caps=True
    sp=c.splines.new('NURBS' if smooth and len(pts)>2 else 'POLY'); sp.points.add(len(pts)-1)
    for i,p in enumerate(pts): sp.points[i].co=(*p,1); sp.points[i].radius=taper[i] if taper else 1
    sp.use_cyclic_u=cyclic
    if sp.type=='NURBS': sp.use_endpoint_u=True; sp.order_u=min(4,len(pts))
    o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m)
    if parent: o.parent=parent
    return o
def cap(a,b,r,m,parent=None,r2=None):
    """capsule from a to b"""
    a,b=Vector(a),Vector(b); o=tube([a,b],r,m,parent,smooth=False,taper=[1,(r2 or r)/r]); s1=sph(r,a,m,parent,seg=24); s2=sph(r2 or r,b,m,parent,seg=24); return [o,s1,s2]
def area(loc,target,e,size,col='#ffffff',parent=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=size; l.color=hexc(col)[:3]; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def point(loc,e,col='#ffffff',r=.1):
    l=bpy.data.lights.new('p','POINT'); l.energy=e; l.shadow_soft_size=r; l.color=hexc(col)[:3]; o=bpy.data.objects.new('p',l); bpy.context.collection.objects.link(o); o.location=loc; return o
def sun(rot,e,col='#ffffff',ang=2):
    l=bpy.data.lights.new('s','SUN'); l.energy=e; l.angle=R(ang); l.color=hexc(col)[:3]; o=bpy.data.objects.new('s',l); bpy.context.collection.objects.link(o); o.rotation_euler=[R(a) for a in rot]; return o
def cam(loc,target,lens=50,ortho=None,shift=(0,0),roll=0):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc
    q=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y'); o.rotation_euler=q.to_euler(); 
    if roll: o.rotation_euler.rotate_axis('Z',R(roll))
    c.lens=lens; c.sensor_fit='VERTICAL'; c.sensor_height=36
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    c.shift_x,c.shift_y=shift; bpy.context.scene.camera=o; return o
def shot(name):
    s=bpy.context.scene; s.render.filepath=OUT+name+'.png'; t=time.time(); bpy.ops.render.render(write_still=True); print('shot',name,round(time.time()-t,1),flush=True)
def project(p):
    """logical pixel of a world point"""
    from bpy_extras.object_utils import world_to_camera_view as w
    s=bpy.context.scene; bpy.context.view_layer.update(); v=w(s,s.camera,Vector(p)); return round(v.x*s.render.resolution_x,1),round((1-v.y)*s.render.resolution_y,1),round(v.z,2)
# ---------- shared models
def mars_mat(name='mars',cap_=True):
    if name in _m: return _m[name]
    m=mat(name,'#8a2f1c',.9,noise=['#b5421f','#e0622c','#f08a4a'],nscale=2.2,bump=.5,bscale=5)
    nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); old=b.inputs['Base Color'].links[0].from_socket
    tc=next(n for n in nt.nodes if n.type=='TEX_COORD')
    # craters: voronoi rims, in colour and bump
    v=nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=2.6; v.inputs['Randomness'].default_value=1; nt.links.new(tc.outputs['Object'],v.inputs['Vector'])
    r=nt.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.25,.25,.25,1); e[1].position=.34; e[1].color=(1,1,1,1); q=e.new(.2); q.color=(.35,.35,.35,1); q=e.new(.26); q.color=(1.3,1.3,1.3,1)
    nt.links.new(v.outputs['Distance'],r.inputs[0])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.65; nt.links.new(old,mx.inputs[6]); nt.links.new(r.outputs[0],mx.inputs[7]); out=mx.outputs[2]
    if cap_:
        sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'],sx.inputs[0]); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=6; nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        a=nt.nodes.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.06; nt.links.new(n.outputs[0],a.inputs[0]); nt.links.new(sx.outputs[2],a.inputs[2])
        g=nt.nodes.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.985; nt.links.new(a.outputs[0],g.inputs[0])
        m2=nt.nodes.new('ShaderNodeMix'); m2.data_type='RGBA'; nt.links.new(g.outputs[0],m2.inputs[0]); nt.links.new(out,m2.inputs[6]); m2.inputs[7].default_value=hexc('#eef3ff'); out=m2.outputs[2]
    nt.links.new(out,b.inputs['Base Color']); return m
def earth_mat():
    if 'earth' in _m: return _m['earth']
    m=mat('earth','#1a4fa0',.45,noise=['#2a78d0','#2a78d0','#3d9a4a','#8ab85a'],nscale=1.6); return m
def gold(): return mat('gold','#d99a1c',.34,.85,bump=.25,bscale=14)
def steel(): return mat('steel','#aab2c4',.35,.8)
def dark(): return mat('dark','#141a30',.5,.5)
def white(): return mat('white','#e6ebf6',.45)
def cellmat(): return mat('cells','#2440a8',.25,.3,emit='#2440a8',es=.25)
def probe(parent=None,loc=(0,0,0),rot=(0,0,0),s=1,engine=True):
    """OSC-1, 2 units across the body, nose up +Z, face towards -Y"""
    e=empty(loc,rot,parent,s); g=gold(); st=steel(); wh=white(); dk=dark(); seam=mat('seam','#7a4a08',.5,.6)
    sph(1,(0,0,0),g,e)
    for a in range(0,180,45): tor(1.005,.018,(0,0,0),seam,e,(R(90),0,R(a)),mseg=6)
    for z in (-.5,.45): tor(math.sqrt(1-z*z)+.006,.018,(0,0,z),seam,e,mseg=6)
    tor(.3,.07,(0,-.95,-.05),st,e,(R(90),0,0)); sph(.26,(0,-.93,-.05),mat('port','#3fb4f0',.1,emit='#3fb4f0',es=.8),e)
    cyl(.08,.5,(0,0,1.2),st,e); cyl(.34,.24,(0,0,1.5),wh,e,r2=.02,rot=(R(180),0,0)) 
    sph(.52,(0,0,1.98),wh,e,scale=(1,1,.45)); sph(.06,(0,-.1,2.3),st,e)
    for d in (-1,1):
        cyl(.07,.7,(d*1.25,0,0),st,e,(0,R(90),0))
        box(1.5,.1,1.15,(d*2.3,0,0),wh,e,bevel=.03)
        for i in range(3):
            for j in range(2): box(.42,.14,.47,(d*2.3+(i-1)*.47,0,(j-.5)*.54),cellmat(),e,bevel=.01)
    if engine:
        cyl(.3,.2,(0,0,-1.05),dk,e); cyl(.55,.5,(0,0,-1.35),st,e,r2=.28); cyl(.45,.06,(0,0,-1.6),mat('hotblue','#8ccfff',.4,emit='#8ccfff',es=6),e)
    return e
def astro(parent=None,loc=(0,0,0),rot=(0,0,0),s=1,arms=(150,150),suit='#e6ebf6',trim='#e8894a',legs=8,back=False,visor=True):
    """a chunky astronaut, feet at 0, about 2.2 tall, faces -Y. arms: degrees from hanging down"""
    e=empty(loc,rot,parent,s); w=mat('suit'+suit,suit,.6); t=mat('trim'+trim,trim,.5); d=mat('boot','#3c5a8e',.5)
    sph(.42,(0,0,.95),w,e,scale=(1,.85,1.05),seg=32); sph(.52,(0,0,1.65),w,e,seg=32)
    if visor: sph(.43,(0,-.17,1.67),mat('visor','#152a66',.08,.2,coat=1),e,scale=(1,.9,.85),seg=32); tor(.4,.05,(0,-.22,1.67),t,e,(R(90),0,0),seg=32,mseg=8)
    box(.62,.34,.75,(0,.42,1.02),mat('pack','#a8b6d6',.5),e,bevel=.08); box(.3,.1,.18,(0,-.37,1.0),t,e,bevel=.03)
    for d2,a in ((-1,arms[0]),(1,arms[1])):
        q=R(a); sh=Vector((d2*.38,0,1.18)); el=sh+Vector((d2*math.sin(q)*.34+d2*.06,-.05,-math.cos(q)*.34)); ha=el+Vector((d2*math.sin(q)*.25,-.1,-math.cos(q)*.3))
        cap(sh,el,.15,w,e); cap(el,ha,.14,w,e); sph(.17,ha,d,e,seg=20); 
        cap(sh+(el-sh)*.9,sh+(el-sh)*1.05,.16,t,e)
        h=Vector((d2*.18,0,.62)); f=h+Vector((d2*math.sin(R(legs))*.45,0,-.45)); cap(h,f,.17,w,e); sph(.2,f+Vector((0,-.08,-.03)),d,e,scale=(1,1.35,.8),seg=20)
    return e
