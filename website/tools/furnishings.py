"""Rebuild the original, metre-scale furnishings with Blender 4.3 in background mode.
blender --background --factory-startup --python tools/furnishings.py
"""
import bpy, math, random
from mathutils import Vector
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(24)
mat = {}
for name,col in dict(walnut='693F28', oak='AB7750', bronze='B29867', steel='848485',
    linen='F4EEE2', sand='CEB89F', rust='AE6238', ink='242425', slate='45474B',
    leaf='40553A', shoot='809165', white='FCFAF4',stone='E3DBCD',glow='FFD996',
    glass='27323A', olive='797B66', leather='814430',red='B3432F').items():
    m=mat[name]=bpy.data.materials.new(name)
    m.use_nodes=True
    node=m.node_tree.nodes['Principled BSDF']
    color=[(c/255)**2.2 for c in bytes.fromhex(col)]+[1]
    node.inputs['Base Color'].default_value=color
    node.inputs['Roughness'].default_value=.26 if name in ['bronze','glass','steel','white'] else .72
    node.inputs['Metallic'].default_value=.62 if name in ['bronze','steel'] else 0
    if name=='glow':
        node.inputs['Emission Color'].default_value=color
        node.inputs['Emission Strength'].default_value=2.8

# Work in x, depth and elevation. The exported GLB has a floor pivot and +Y up.
batch=[]
def piece(kind,xyz,dim,material,bevel=0,rot=(0,0,0)):
    if kind=='box': bpy.ops.mesh.primitive_cube_add(size=1)
    if kind=='oval': bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,radius=.5)
    if kind=='disk': bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=.5,depth=1)
    o=bpy.context.object
    o.data.materials.append(mat[material])
    o.scale=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('round','BEVEL')
        mod.width=bevel
        mod.segments=3
        mod.harden_normals=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if kind=='oval':
        for poly in o.data.polygons: poly.use_smooth=True
    o.location=(xyz[0],-xyz[1],xyz[2])
    o.rotation_euler=rot
    batch.append(o)
    return o
def box(x,z,y,w,d,h,m,rad=0,tilt=0):return piece('box',(x,z,y),(w,d,h),m,rad,(tilt,0,0))
def oval(x,z,y,w,d,h,m,tilt=0):return piece('oval',(x,z,y),(w,d,h),m,0,(tilt,0,0))
def disk(x,z,y,w,h,m):return piece('disk',(x,z,y),(w,w,h),m)
def tube(a,b,width,m):
    v=Vector((b[0]-a[0],a[1]-b[1],b[2]-a[2]))
    o=piece('disk',tuple((x+y)/2 for x,y in zip(a,b)),(width,width,v.length),m)
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
def save(name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in batch:o.select_set(True)
    bpy.context.view_layer.objects.active=batch[0]
    bpy.ops.object.join()
    o=bpy.context.object
    o.name=name
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    batch.clear()

# Padded bed, channelled upholstered back, throw, fitted lamps and nightstands.
box(0,0,.19,1.72,2.06,.34,'walnut',.06)
box(0,0,.415,1.68,2.04,.24,'linen',.095)
box(0,.26,.535,1.84,1.69,.185,'linen',.09)
for i in range(7):box((i-3)*.27,-1.029,.75,.268,.134,1.38,'sand',.04)
for sign in [-1,1]:
    for i in range(2):
        box(.43*sign,-.78+i*.18,.74-i*.07,.79,.24,.48,'linen' if i==0 else 'sand',.112,.27)
    box(.27*sign,-.39,.687,.46,.18,.42,'olive',.08,.32)
    x=sign*1.14
    box(x,-.79,.29,.42,.45,.52,'walnut',.024)
    box(x,-.555,.345,.405,.025,.29,'oak',.009)
    disk(x,-.79,.568,.21,.03,'bronze')
    disk(x,-.79,.72,.025,.3,'bronze')
    oval(x,-.79,.9,.255,.255,.255,'glow')
box(0,.65,.64,1.875,.57,.06,'rust',.026)
for x in [-.913,.913]:box(x,.65,.48,.059,.57,.33,'rust',.024)
for i in range(4):box(0,.76+.039*i,.675,1.86,.01,.005,'sand')
save('bed')

# Bent wood dining chair and table place settings.
for i in [-1,1]:
    for j in [-1,1]:
        tube((i*.222,j*.216,.018),(i*.174,j*.176,.45),.034,'walnut')
box(0,0,.46,.47,.48,.108,'sand',.051)
for x in [-.192,.192]:tube((x,-.19,.41),(x,-.238,.82),.035,'walnut')
box(0,-.235,.75,.48,.076,.29,'olive',.037,-.09)
save('chair')
box(0,0,.758,1.75,.9,.084,'oak',.032)
for x in [-.56,.56]:
    box(x,0,.37,.123,.69,.74,'walnut',.04)
    for z in [-.27,.27]:
        for r,h in [(.228,.807),(.16,.824)]:disk(x,z,h,r,.014,'white')
        box(x+.145,z,.807,.012,.19,.012,'bronze')
for z in [-.27,.27]:disk(0,z,.813,.21,.022,'white')
oval(0,0,.927,.156,.156,.27,'olive')
save('table')

# Floor plant with individual stems and tapered leaves.
disk(0,0,.182,.39,.364,'sand')
disk(0,0,.36,.34,.023,'walnut')
for i in range(16):
    a=i*2.399
    r=.23+random.random()*.1
    h=.56+random.random()*.81
    x,z=r*math.cos(a),r*math.sin(a)
    tube((0,0,.36),(x,z,h),.011,'leaf')
    l=oval(x,z,h,.123,.05,.345,'leaf' if i%3 else 'shoot')
    l.rotation_euler=(0,.98,-a)
save('plant')

# Bathroom pedestal, cistern and oval porcelain basin.
box(0,-.22,.55,.41,.19,.6,'white',.061)
oval(0,.02,.22,.34,.48,.43,'white')
oval(0,.052,.37,.42,.58,.17,'white')
oval(0,.052,.447,.39,.55,.042,'stone')
disk(0,-.225,.856,.06,.008,'steel')
save('wc')
box(0,0,.52,.73,.43,.53,'oak',.02)
box(0,0,.79,.79,.48,.052,'stone',.014)
oval(0,.03,.86,.46,.328,.14,'white')
tube((0,-.17,.81),(0,-.17,1.05),.027,'bronze')
tube((0,-.17,1.05),(0,-.04,1.05),.025,'bronze')
box(0,-.205,1.49,.62,.042,.845,'bronze',.02)
box(0,-.177,1.49,.588,.018,.804,'steel',.007)
save('basin')
box(0,0,.44,.60,.615,.88,'white',.024)
for z,r,m in [(.313,.46,'steel'),(.333,.36,'glass'),(.346,.275,'slate')]:
    tube((0,z,.425),(0,z+.022,.425),r,m)
box(.135,.31,.79,.23,.027,.079,'ink')
save('washer')

# Exercise bike.
for x in [-.43,.43]:
    tube((x,-.31,.06),(x,.31,.06),.08,'ink')
box(0,0,.106,.94,.125,.1,'slate',.028)
for x,r in [(.333,.422),(-.094,.31)]:
    tube((x,-.086,.324),(x,.086,.324),r,'ink')
    tube((x,-.092,.324),(x,.092,.324),r*.77,'slate')
    tube((x,-.102,.324),(x,.102,.324),r*.27,'bronze')
tube((-.12,0,.155),(-.26,0,.932),.081,'ink')
tube((-.196,0,.6),(.29,0,.692),.095,'slate')
tube((.36,0,.116),(.24,0,1.145),.065,'ink')
oval(-.256,0,.967,.32,.23,.114,'ink')
tube((.236,-.242,1.15),(.236,.242,1.15),.045,'slate')
for s in [-1,1]:
    tube((.236,s*.235,1.15),(.446,s*.232,1.29),.054,'ink')
    box(-.09+s*.158,s*.151,.323,.18,.124,.04,'bronze',.019)
save('bike')

# Parked vehicle for context. Low poly, no logos.
box(0,0,.635,1.765,4.21,.783,'slate',.268)
box(0,-.202,1.01,1.59,2.83,.824,'glass',.365)
box(0,-.238,1.388,1.36,1.88,.089,'slate',.044)
for s in [-1,1]:
    for t in [-1,1]:
        tube((s*.714,t*1.285,.34),(s*.92,t*1.285,.34),.66,'ink')
        tube((s*.91,t*1.285,.34),(s*.93,t*1.285,.34),.407,'steel')
        box(s*.537,t*2.05,.707,.446,.085,.104,'white' if t>0 else 'red',.041)
    box(s*.786,-.194,1.11,.05,.096,.515,'ink')
    oval(s*.944,.8,1.085,.242,.18,.112,'slate')
save('car')
path=Path(__file__).resolve().parents[1]/'public/assets/lumina/models/tour.glb'
bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_animations=False,
                          export_cameras=False,export_lights=False, export_texcoords=False)
