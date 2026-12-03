"""Original clay mascots for the fraction book. Run with Blender 4.3+.
blender -b -t 6 -P art/render_book_characters.py -- /tmp/frac-char-render
Transparent images use a straight-on orthographic camera, with the mouth left
blank for the web player's talking mouth. X=0, Z=.18 is the mouth anchor.
"""
from math import cos, sin, pi, atan2, sqrt
from pathlib import Path
import random
import sys

import bpy
from mathutils import Vector

target = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
which = [int(x) for x in sys.argv[sys.argv.index('--')+2:]] or list(range(9))
target.mkdir(parents=True, exist_ok=True)

def lin(n):
    return n/12.92 if n < .04045 else ((n+.055)/1.055)**2.4

def rgba(hexval):
    h=hexval.strip('#')
    return [lin(int(h[i:i+2],16)/255) for i in [0,2,4]]+[1]

def material(name, color, rough=.58, texture=None):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.diffuse_color=rgba(color)
    ns=m.node_tree.nodes; L=m.node_tree.links
    bs=ns.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=rgba(color)
    bs.inputs['Roughness'].default_value=rough
    if texture:
        scale, strength, distance=texture
        bs.inputs['Roughness'].default_value=.83
        bs.inputs['Sheen Weight'].default_value=.22
        coord=ns.new('ShaderNodeTexCoord')
        separate=ns.new('ShaderNodeSeparateXYZ')
        L.new(coord.outputs['Generated'],separate.inputs[0])
        def mathnode(op,a,b=None):
            n=ns.new('ShaderNodeMath');n.operation=op
            for i,v in enumerate((a,b)):
                if v is not None:
                    if isinstance(v,(int,float)): n.inputs[i].default_value=v
                    else: L.new(v,n.inputs[i])
            return n.outputs[0]
        def grade(a, lo, hi, start, end):
            n=ns.new('ShaderNodeMapRange');n.clamp=True;n.interpolation_type='SMOOTHSTEP'
            L.new(a,n.inputs['Value'])
            for k,v in [('From Min',lo),('From Max',hi),('To Min',start),('To Max',end)]:
                n.inputs[k].default_value=v
            return n.outputs[0]
        z=mathnode('MULTIPLY',separate.outputs['Z'],20)
        row=mathnode('FLOOR',z)
        v=mathnode('FRACT',z)
        stagger=mathnode('MULTIPLY',mathnode('MODULO',row,2),.5)
        u=mathnode('FRACT',mathnode('ADD',mathnode('MULTIPLY',separate.outputs['X'],24),stagger))
        u=mathnode('ABSOLUTE',mathnode('SUBTRACT',u,.5))
        ridge=mathnode('ADD',mathnode('MULTIPLY',u,1.18),.20)
        dist=mathnode('ABSOLUTE',mathnode('SUBTRACT',v,ridge))
        loop=mathnode('MULTIPLY',grade(dist,.002,.185,1,0),grade(u,.36,.50,1,.13))
        fiber=ns.new('ShaderNodeTexNoise')
        fiber.inputs['Scale'].default_value=scale*3
        fiber.inputs['Roughness'].default_value=.72
        L.new(coord.outputs['Generated'],fiber.inputs['Vector'])
        fluff=mathnode('ADD',loop,mathnode('MULTIPLY',fiber.outputs['Fac'],.21))
        tint=ns.new('ShaderNodeMixRGB'); tint.blend_type='MIX'
        tint.inputs[1].default_value=[c*.65 for c in rgba(color)[:3]]+[1]
        tint.inputs[2].default_value=[c*.93+.024 for c in rgba(color)[:3]]+[1]
        L.new(fluff,tint.inputs[0]);L.new(tint.outputs[0],bs.inputs['Base Color'])
        bump=ns.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.66
        bump.inputs['Distance'].default_value=.041
        L.new(fluff,bump.inputs['Height'])
        L.new(bump.outputs['Normal'],bs.inputs['Normal'])
    return m

def smooth(o, m):
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
    return o

def orb(at, radii, m, turn=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, location=at)
    o=bpy.context.object
    o.scale=radii
    o.rotation_euler.y=turn
    return smooth(o,m)

def capsule(a,b,r,m):
    delta=Vector(b)-Vector(a)
    pos=(Vector(a)+Vector(b))*.5
    o=orb(pos,(r,r,delta.length*.5+r*.72),m)
    o.rotation_euler=delta.to_track_quat('Z','Y').to_euler()
    return o

def extrude(points, y, depth, bevel, m):
    n=len(points)
    vs=[(x,y+offset,z) for offset in (-depth/2,depth/2) for x,z in points]
    faces=[tuple(range(n)),tuple(reversed(range(n,n*2)))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    data=bpy.data.meshes.new('Soft beveled clay')
    data.from_pydata(vs,[],faces); data.update()
    o=bpy.data.objects.new('Clay volume',data); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    be=o.modifiers.new('Rounded edges','BEVEL'); be.width=bevel; be.segments=5; be.use_clamp_overlap=False
    wn=o.modifiers.new('Soft normals','WEIGHTED_NORMAL');wn.keep_sharp=True
    return smooth(o,m)

def transform(pts, scale=1, dx=0, dz=0, tilt=0):
    return [(dx+scale*(x*cos(tilt)-z*sin(tilt)),dz+scale*(x*sin(tilt)+z*cos(tilt))) for x,z in pts]

def light(name, loc, power, color, size):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;data.color=color
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector((0,0,.3))-o.location).to_track_quat('-Z','Y').to_euler()

def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.render.engine='CYCLES';s.cycles.device='CPU'
    s.cycles.samples=52;s.cycles.use_denoising=False;s.cycles.adaptive_threshold=.055
    s.cycles.max_bounces=4
    s.render.resolution_x=480;s.render.resolution_y=480;s.render.resolution_percentage=100
    s.render.film_transparent=True
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    s.world=bpy.data.worlds.new('Soft studio');s.world.use_nodes=True
    s.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.52,.60,1)
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.3
    light('Warm softbox',(-3.1,-4.0,5.4),470,(1,.90,.78),4)
    light('Cool bounce',(3.1,-2.7,1.9),140,(.85,.92,1),3.5)
    light('Sunlit rim',(1.8,2.3,3.6),410,(1,.86,.62),2.4)
    cp=bpy.data.cameras.new('Portrait orthographic');cp.type='ORTHO';cp.ortho_scale=3.65
    cam=bpy.data.objects.new('Portrait camera',cp);s.collection.objects.link(cam)
    cam.location=(0,-8,.32);cam.rotation_euler=(pi/2,0,0);s.camera=cam
    return s

palettes=[
    ('f39c28','a84c25','f9d26c'),('e49345','a74536','ffe091'),
    ('5a9fa0','326370','cbe6cd'),('b54967','762b4e','f6beaf'),
    ('e4895a','a53f48','ffc377'),('7f9448','5a5429','e0bb77'),
    ('588378','314f5f','a0d0bf'),('6f70aa','463f76','dfb0cf'),
    ('de7851','9e3b36','ffd07d')
]
round_poly=[(cos(i*pi/12)*.94,.35+sin(i*pi/12)*.85) for i in range(24)]
slice_poly=[(-.88,1.00),(-.64,1.20),(-.28,1.29),(.15,1.27),(.61,1.14),(.86,.95),(.48,.10),(.08,-.63),(-.10,-.67),(-.43,-.07)]
patch_poly=[(0,1.40),(.88,.57),(.86,.15),(.05,-.60),(-.09,-.64),(-.91,.12),(-.87,.56)]
bar_poly=[(-.98,.69),(-.82,.80),(.77,.79),(.98,.65),(.98,.04),(.81,-.10),(-.87,-.10),(-.98,.05)]

def make(id):
    s=scene(); rng=random.Random(124+id)
    a,b,c=palettes[id]
    main=material('Base clay',a,.57,(45,.20,.036))
    side=material('Baked side',b,.6,(37,.24,.037))
    trim=material('Edge flange',c,.55,(36,.20,.024))
    white=material('Cream white','fff7e7',.33)
    iris=material('Brown iris','5b3029',.32)
    pupil=material('Pupil','211c2b',.26)
    blush=material('Warm blush','dc7967',.66)
    olive=material('Olive leaf','617a43',.52)
    darkgreen=material('Deep leaf','435e37',.56)
    crimson=material('Tatreez thread','9e314b',.7)

    bar=id==2
    pie=id in (1,4)
    patch=id in (3,7)
    sphere=id in (0,6)
    sy=-.54 if sphere else -.39
    # Hand-built tablet, fruit, bread and embroidery volumes.
    if sphere:
        if id==6:
            orb((.55,.22,.48),(.79,.4,.83),side,-.16)
            for i in range(18):
                t=2*pi*i/18
                orb((.55+.71*cos(t),-.07,.48+.75*sin(t)),(.025,.027,.025),trim)
        orb((0,0,.36),(.91,.59,.86),main,-.09)
        if id==0:
            capsule((.02,-.02,1.11),(.02,.03,1.32),.07,darkgreen)
            orb((.31,-.04,1.33),(.37,.10,.12),olive,-.35)
            orb((-.25,-.02,1.28),(.29,.075,.097),darkgreen,.29)
            capsule((.04,-.14,1.28),(.54,-.10,1.41),.013,trim)
    elif bar:
        extrude(transform(bar_poly,1,.055,-.045),.025,.47,.11,side)
        extrude(bar_poly,-.16,.44,.12,main)
        capsule((-.62,-.40,.64),(.58,-.40,.64),.033,trim)
        for x in [-.82,.82]:
            orb((x,-.31,.57),(.074,.045,.08),trim)
    else:
        poly=slice_poly if pie else patch_poly if patch else round_poly
        extrude(transform(poly,1,.10,-.045,-.06),.12,.59,.105,side)
        extrude(poly,-.079,.49,.105,trim if pie else main)
        if pie:
            capsule((-.64,-.33,1.00),(-.20,-.38,1.12),.135,main)
            capsule((-.20,-.38,1.12),(.29,-.38,1.10),.135,main)
            capsule((.29,-.38,1.10),(.66,-.32,.93),.135,main)
            for x,z in [(-.5,.79),(.47,.71),(.04,.93),(.07,-.27),(-.24,.06),(.28,.06)]:
                orb((x,-.33,z),(.074,.039,.058),side,.26)
                orb((x-.016,-.36,z+.017),(.02,.01,.018),main)
        if patch:
            for a0,a1 in zip(poly,poly[1:]+poly[:1]):
                vx,vz=a1[0]-a0[0],a1[1]-a0[1]
                count=max(2,int(sqrt(vx*vx+vz*vz)*8))
                for j in range(1,count):
                    x=(a0[0]+vx*j/count)*.84; z=.33+(a0[1]+vz*j/count-.33)*.84
                    capsule((x-.026,-.326,z-.031),(x+.026,-.326,z+.028),.012,trim)
                    capsule((x-.026,-.32,z+.029),(x+.026,-.32,z-.03),.010,trim)
            for n in range(3):
                x=(n-1)*.115
                capsule((x-.03,-.331,.93),(x+.03,-.331,.99),.017,trim)
                capsule((x-.03,-.331,.99),(x+.03,-.331,.93),.017,trim)
        if id in (5,8):
            for i in range(60 if id==5 else 26):
                t=rng.uniform(0,2*pi); radius=rng.uniform(.71,.85)
                x,z=radius*cos(t),.35+radius*sin(t)*.86
                dotm=(trim,olive,side)[i%3] if id==5 else (crimson,trim,side)[i%3]
                dot=.025 if id==5 else .041
                orb((x,-.303,z),(dot,.022,dot*.8),dotm,t)
            if id==8:
                for x in (-.44,.44):
                    for j in range(3):
                        capsule((x+j*.035,-.331,.79+j*.032),(x+.04+j*.035,-.33,.80+j*.033),.012,trim)

    face_y=sy-.005
    # Gloves and rounded shoes, a different silhouette from one chapter to the next.
    for side_sign in (-1,1):
        waving=(side_sign==(-1 if id%2==0 else 1))
        ax=side_sign*(.79 if not pie else .48)
        elbow=(side_sign*1.05,-.07,.37 if waving else .15)
        hand=(side_sign*1.26,-.13,.72 if waving else .04)
        capsule((ax,.01,.39),elbow,.103,side)
        capsule(elbow,hand,.095,main)
        orb(hand,(.142,.13,.165),trim,side_sign*-.26)
        orb((hand[0]-side_sign*.11,hand[1]-.03,hand[2]+.02),(.069,.074,.083),trim)
        foot_x=side_sign*(.35 if not bar else .53)
        start_z=.01 if bar else -.41
        end_z=-.82 if not bar else -.65
        capsule((side_sign*.32,.03,start_z),(foot_x,.01,end_z+.15),.113,side)
        orb((foot_x+side_sign*.074,-.18,end_z),(.24,.33,.14),side,side_sign*.065)
        orb((foot_x+side_sign*.085,-.33,end_z+.015),(.19,.18,.109),main)
    # Raised eyes and cheek impressions. The interactive SVG adds the speaking mouth.
    for side_sign in (-1,1):
        x=side_sign*.229; z=.465 if bar else .47
        orb((x,face_y+.031,z),(.138,.092,.164),side)
        orb((x,face_y-.033,z+.016),(.123,.087,.146),white)
        orb((x+.023,face_y-.112,z+.006),(.076,.032,.097),iris)
        orb((x+.031,face_y-.137,z+.005),(.049,.018,.067),pupil)
        orb((x+.011,face_y-.152,z+.042),(.024,.010,.025),white)
        if not pie:
            orb((side_sign*.386,face_y+.052,.27),(.079,.038,.037),blush,-side_sign*.08)
    s.render.filepath=str(target/f'character-{id}.png')
    bpy.ops.render.render(write_still=True)

for i in which: make(i)
