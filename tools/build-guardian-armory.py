import bpy, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,color,metal):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.metallic=metal;m.roughness=.32;return m
steel=material('Moon steel',(.49,.63,.74),.8);bronze=material('Antique bronze',(.49,.27,.09),.74);wood=material('Dark yew',(.16,.067,.029),.05);wrap=material('Ox blood leather',(.19,.035,.028),.1);gem=material('Violet quartz',(.59,.20,.91),.48)
def group(name):
 g=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(g);return g
def rod(name,a,b,r1,r2,m):
 v=Vector(b)-Vector(a);bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=r1,radius2=r2,depth=v.length,location=(Vector(a)+Vector(b))/2)
 o=bpy.context.object;o.name=name;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();o.parent=g;o.data.materials.append(m)
def blade(length,width):
 rings=[(.14,width*.54),(.23,width),(.14+length*.77,width*.72),(.14+length,.001)]
 vs=[v for z,w in rings for v in [(w,0,z),(0,.018,z),(-w,0,z),(0,-.018,z)]]
 fs=[(i*4+k,i*4+(k+1)%4,(i+1)*4+(k+1)%4,(i+1)*4+k) for i in range(3) for k in range(4)]
 mesh=bpy.data.meshes.new('Diamond section');mesh.from_pydata(vs,[],fs);mesh.update();o=bpy.data.objects.new('Tapered steel',mesh);bpy.context.collection.objects.link(o);o.parent=g;mesh.materials.append(steel)
for name,length,w in [('greatsword',1.24,.078),('dagger',.35,.046)]:
 g=group(name);h=.28 if name=='greatsword' else .12
 blade(length,w);rod('Binding',(0,0,-h),(0,0,.14),.026,.027,wrap);rod('Pommel',(0,0,-h-.07),(0,0,-h),.021,.044,bronze)
 for k in [-1,1]:rod('Swept quillon',(0,0,.14),(k*w*2.6,0,.19),.029,.012,bronze)
g=group('staff');rod('Ash shaft',(0,0,-.55),(0,0,.84),.022,.036,wood)
for k in [-1,1]:rod('Crown',(0,0,.75),(.082*k,0,.98),.026,.008,bronze)
rod('Crystal foot',(0,0,.82),(0,0,.97),.008,.075,gem);rod('Crystal point',(0,0,.97),(0,0,1.12),.075,.001,gem)
g=group('bow')
for k in [-1,1]:
 pts=[(0,0,0),(0,0,k*.12),(.055,0,k*.36),(.16,0,k*.56),(.14,0,k*.65)]
 for i in range(4):rod('Recurve limb',pts[i],pts[i+1],.029-i*.005,.024-i*.005,wood if i else wrap)
g=group('nockedArrow');rod('Arrow shaft',(0,0,0),(0,-.67,0),.009,.009,wood);rod('Broadhead',(0,-.64,0),(0,-.74,0),.029,.001,steel)
bpy.ops.export_scene.gltf(filepath='//guardian-armory.glb',export_format='GLB')
