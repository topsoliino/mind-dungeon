"""Render Room Atelier joinery, furnishings and masonry in room-local metres.
Run blender -b -t 3 -P beta/room-editor/blender/atelier-joinery.py.
The native axes swap into the editor floor plane; camera framing is shared.
"""
import bpy
import math
from pathlib import Path
from mathutils import Vector

output = Path(__file__).resolve().parents[1] / 'assets' / 'joinery'
output.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 4
scene.cycles.use_denoising = False
scene.render.resolution_x = scene.render.resolution_y = 256
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 94
scene.world.color = (.23,.23,.23)
def look(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(5,5,5.72))
camera = bpy.context.object
look(camera,(0,0,.72))
camera.data.type='ORTHO'
scene.camera=camera
for position,power,color in [((2,-3,6),430,(1,.83,.62)),((-3,2,4),310,(.65,.78,1)),((3,4,3),170,(1,.88,.72))]:
    bpy.ops.object.light_add(type='AREA',location=position)
    lamp=bpy.context.object
    lamp.data.energy=power
    lamp.data.color=color
    lamp.data.shape='DISK'
    lamp.data.size=4
    look(lamp,(0,0,.45))
def material(name,color,grain=(4,4,4),metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    shader=nodes.get('Principled BSDF')
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=.65
    coords=nodes.new('ShaderNodeTexCoord')
    stretch=nodes.new('ShaderNodeVectorMath')
    stretch.operation='MULTIPLY'
    stretch.inputs[1].default_value=grain
    link(coords.outputs['Generated'],stretch.inputs[0])
    noise=nodes.new('ShaderNodeTexNoise')
    link(stretch.outputs[0],noise.inputs[0])
    ramp=nodes.new('ShaderNodeValToRGB')
    for el,k in zip(ramp.color_ramp.elements,(.35,1.35)):
        el.color=tuple(v*k for v in color)+(1,)
    link(noise.outputs['Fac'],ramp.inputs[0])
    link(ramp.outputs[0],shader.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.22
    bump.inputs['Distance'].default_value=.024
    link(noise.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],shader.inputs['Normal'])
    return m
oak=material('Quarter-sawn oak',(.17,.082,.038),(7,.5,4))
trim=material('Waxed edges',(.27,.148,.061),(7,.5,4))
iron=material('Iron',(.072,.081,.084),metal=.65)
brass=material('Old brass',(.36,.22,.07),metal=.65)
paper=material('Vellum',(.56,.42,.23))
stone=[material('Limestone '+str(i),(.19+i*.018,.19+i*.014,.17+i*.012)) for i in range(4)]
leather=[material('Binding '+str(i),c) for i,c in enumerate([(.19,.035,.025),(.045,.11,.08),(.081,.07,.13)])]
parts=[]
def finish(obj,mat):
    obj.data.materials.append(mat)
    bevel=obj.modifiers.new('Worn arris','BEVEL')
    bevel.width=.012
    bevel.segments=2
    obj.modifiers.new('Face normals','WEIGHTED_NORMAL')
    parts.append(obj)
def box(x,y,z,w,d,h,mat):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(y,x,z*.866))
    ob=bpy.context.object
    ob.dimensions=(d,w,h*.866)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    finish(ob,mat)
def pot(x,y,z,r,h,mat,top=None):
    bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=r,radius2=r if top is None else top,depth=h*.866,location=(y,x,(z+h/2)*.866))
    finish(bpy.context.object,mat)
def case(kind):
    wide=kind!='cupboard'
    w=1.75 if wide else 1.05
    box(0,-.22,.92,w,.08,1.76,oak)
    for x in (-1,1):
        box(x*(w/2-.055),0,.9,.11,.50,1.8,trim)
    for z in (.14,.68,1.21,1.76):
        box(0,0,z,w,.53,.085,trim)
        if z>1.3: continue
        if kind=='bookcase':
            for j in range(11):
                x=-.68+j*.128
                h=.26+.12*((j*7+int(z*100))%5)/4
                box(x,.08,z+.046+h/2,.095,.27,h,leather[j%3])
                for dz in (.06,h-.045):box(x,.219,z+.046+dz,.088,.012,.014,brass)
        elif kind=='supply-shelf':
            for j in range(4):
                x=-.6+j*.39
                pot(x,.03,z+.044,.11,.20,stone[j],.14)
                pot(x,.03,z+.244,.14,.035,oak)
    if kind=='cupboard':
        for side in (-1,1):
            x=side*.224
            box(x,.246,.94,.421,.072,1.49,oak)
            for z in (.57,1.28):box(x,.296,z,.31,.033,.54,trim)
            pot(x-side*.15,.305,.88,.035,.06,brass)
    box(0,0,1.85,w+.10,.60,.09,oak)
def accessory(kind):
    if kind=='ledger':
        for x,angle in [(-.115,-8),(.115,8)]:
            box(x,0,.027,.235,.32,.045,leather[0])
            box(x,0,.061,.215,.30,.029,paper)
            for n in range(6):box(x,.10-n*.038,.078,.14,.006,.003,oak)
    elif kind=='inkset':
        box(0,0,.02,.37,.19,.04,trim)
        for x in (-.09,.09):
            pot(x,0,.04,.063,.10,iron,.052)
            pot(x,0,.14,.038,.045,brass)
    else:
        pot(0,0,0,.105,.15,brass,.135)
        pot(0,0,.15,.135,.018,trim)
        pot(0,0,.169,.112,.006,oak)
        bpy.ops.mesh.primitive_torus_add(major_radius=.066,minor_radius=.017,location=(0,.13,.083),rotation=(0,math.pi/2,0))
        finish(bpy.context.object,brass)
def masonry(kind,w,d,e):
    wood=kind in ('wood-stage','raised-walkway')
    def slab(x,y,base,top,width,depth,index):
        box(x,y,(base+top)/2,width-.008,depth-.008,top-base,oak if wood else stone[index%4])
    if kind=='sunken-floor':
        # The interior is below the rim. Tall retaining courses meet the dry lip.
        slab(0,0,-.60,-.55,w,d,2)
        for side in (-1,1):slab(side*w*.455,0,-.55,.015,w*.09,d,1)
        slab(0,-d*.46,-.55,.015,w*.82,d*.08,3)
    else:
        top=e
        for row in range(4):
            n=5 if wood else 2+row%2
            for j in range(n):
                slab((j+.5-n/2)*w/n,-d/2+(row+.5)*d*.66/4,top-.10 if wood else -.01,top,w/n,d*.66/4,row+j)
        if wood:
            for x in (-w*.41,w*.41):
                box(x,-d*.17,e-.16,.16,d*.66,.16,trim)
                for y in (-d*.4,d*.08):
                    box(x,y,(e-.18)/2,.17,.17,e-.18,oak)
                    box(x,y,.065,.185,.185,.07,iron)
    for i in range(4):
        top=e*(i+.5)/4
        y=d*(.5-(i+.5)*.34/4)
        slab(0,y,min(0,e)-.06,top,w*.68,d*.34/4,i)
def ceiling(kind):
    box(0,0,0,2.4,.22,.24,oak)
    # A shallow patch of ceiling decking, with joists seated on stone corbels.
    for j in range(7 if kind=='oak-beam' else 5):
        box(-.99+j*.33,-.03,.15,.315,.59,.075,oak if j%2 else trim)
    for x in (-.98,.98):
        box(x,-.15,-.17,.23,.31,.18,stone[1])
        box(x,-.19,-.30,.19,.20,.12,stone[2])
        box(x,0,-.013,.11,.25,.26,iron)
        brace_x=x*.82
        box(brace_x,0,-.16,.52,.15,.14,trim)
        parts[-1].rotation_euler.x=math.copysign(.48,x)
        pot(x,0,.12,.038,.025,brass)
    if kind=='broken-beam':
        for i in range(4):
            box(.91+i*.065,0,-.19-i*.035,.039,.14,.41-i*.05,trim)
            parts[-1].rotation_euler.x=.29+i*.1
models={'bookcase':4,'supply-shelf':4,'cupboard':4,'ledger':1,'inkset':1,'tankard':1,'oak-beam':4,'broken-beam':4,
        'stone-dais':4,'wood-stage':4,'raised-walkway':4,'sunken-floor':4}
if __name__ == '__main__':
    for kind,frame in models.items():
        if kind in ('bookcase','supply-shelf','cupboard'):case(kind)
        elif kind in ('ledger','inkset','tankard'):accessory(kind)
        elif kind.endswith('beam'):ceiling(kind)
        else:
            w,d,e={'stone-dais':(1.8,1.85,.55),'wood-stage':(1.76,1.72,.55),'raised-walkway':(2.16,1.5,.74),'sunken-floor':(1.84,1.72,-.55)}[kind]
            masonry(kind,w,d,e)
        pivot=bpy.data.objects.new('Turntable',None)
        scene.collection.objects.link(pivot)
        for ob in parts:ob.parent=pivot
        camera.data.ortho_scale=frame
        camera.location.z=5.72 if frame==4 else 5.18
        look(camera,(0,0,.72 if frame==4 else .18))
        for rot in range(0,360,90):
            pivot.rotation_euler.z=-math.radians(rot)
            scene.render.filepath=str(output/f'{kind}-{rot}.webp')
            bpy.ops.render.render(write_still=True)
        for ob in parts+[pivot]:bpy.data.objects.remove(ob,do_unlink=True)
        parts.clear()
