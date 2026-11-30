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
# Distinct starter blades; all use the existing rear grip axis.
g=group('rapier')
blade(.97,.022)
rod('Rapier leather grip',(0,0,-.13),(0,0,.14),.022,.025,wrap)
rod('Rapier pommel',(0,0,-.19),(0,0,-.13),.025,.035,bronze)
for k in [-1,1]:
 rod('Rapier quillon',(0,0,.14),(k*.11,0,.17),.014,.009,bronze)
 rod('Swept knuckle bow',(k*.10,0,.17),(k*.065,0,-.11),.014,.011,bronze)
g=group('blade')
blade(.78,.062)
rod('Pilgrim leather grip',(0,0,-.15),(0,0,.14),.026,.026,wrap)
rod('Pilgrim bronze pommel',(0,0,-.22),(0,0,-.15),.026,.045,bronze)
for k in [-1,1]:
 rod('Gilded crossguard',(0,0,.14),(k*.14,0,.20),.028,.013,bronze)
g=group('staff');rod('Ash shaft',(0,0,-.55),(0,0,.84),.022,.036,wood)
for k in [-1,1]:rod('Crown',(0,0,.75),(.082*k,0,.98),.026,.008,bronze)
rod('Crystal foot',(0,0,.82),(0,0,.97),.008,.075,gem);rod('Crystal point',(0,0,.97),(0,0,1.12),.075,.001,gem)
g=group('bow')
for k in [-1,1]:
 pts=[(0,0,0),(0,0,k*.12),(.055,0,k*.36),(.16,0,k*.56),(.14,0,k*.65)]
 for i in range(4):rod('Recurve limb',pts[i],pts[i+1],.029-i*.005,.024-i*.005,wood if i else wrap)
g=group('nockedArrow');rod('Arrow shaft',(0,0,0),(0,-.67,0),.009,.009,wood);rod('Broadhead',(0,-.64,0),(0,-.74,0),.029,.001,steel)
# Polearms are genuine 3D meshes, centred at the rear hand; +Z is shaft axis.
iron=material('Weathered iron',(.29,.32,.34),.75)
darksteel=material('Crypt forged steel',(.12,.10,.19),.82)
edge=material('Honed cutting edge',(.66,.69,.70),.75)
g=group('spear')
rod('Tapered ash shaft',(0,0,-.55),(0,0,1.08),.024,.018,wood)
rod('Rear leather grip',(0,0,-.16),(0,0,.17),.029,.029,wrap)
rod('Front binding',(0,0,.35),(0,0,.62),.026,.025,wrap)
rod('Socket',(0,0,.99),(0,0,1.16),.037,.048,iron)
rod('Butt ferrule',(0,0,-.58),(0,0,-.49),.028,.027,bronze)
# Four diamond-shaped sections yield a pointed, sharpened leaf profile.
blade_rings=[(1.11,.029),(1.19,.065),(1.30,.047),(1.44,.001)]
verts=[p for z,w in blade_rings for p in [(w,0,z),(0,.018,z),(-w,0,z),(0,-.018,z)]]
faces=[(i*4+k,i*4+(k+1)%4,(i+1)*4+(k+1)%4,(i+1)*4+k) for i in range(3) for k in range(4)]
faces += [(3,2,1,0),(12,13,14,15)]
mesh=bpy.data.meshes.new('Leaf spearhead');mesh.from_pydata(verts,[],faces);mesh.update()
obj=bpy.data.objects.new('Forged leaf spearhead',mesh);bpy.context.collection.objects.link(obj);obj.parent=g;mesh.materials.append(steel)
for ident,scale,material in [('farm-scythe',.92,iron),('dark-scythe',1.,darksteel),('great-scythe',1.14,steel)]:
 g=group(ident)
 # A subtle bent haft plus two distinct grip wraps, never a sword substitution.
 rod('Lower haft',(0,0,-.61*scale),(0,0,.23*scale),.028*scale,.025*scale,wood)
 rod('Upper haft',(0,0,.23*scale),(.035*scale,0,1.00*scale),.025*scale,.022*scale,wood)
 for z in [-.04,.39]:
  x=max(0,z-.23)*.035/.77*scale
  rod('Leather hand binding',(x,0,(z-.11)*scale),(x,0,(z+.11)*scale),.033*scale,.031*scale,wrap)
 rod('Blade socket',(.035*scale,0,.86*scale),(.035*scale,0,1.04*scale),.043*scale,.039*scale,bronze)
 # Cross-sections from heel to hooked tip, with a forged spine and acute edge.
 sections=[(.035,1.00,.15),(.20,1.04,.19),(.40,1.02,.16),(.60,.92,.13),(.77,.74,.075),(.83,.56,.001)]
 if ident=='great-scythe': sections=[(x*1.14,z,w*1.22) for x,z,w in sections]
 vertices=[]
 for x,z,w in sections:
  vertices += [(x*scale,0,z*scale),(x*scale,.023*scale,(z-w*.34)*scale),(x*scale,0,(z-w)*scale),(x*scale,-.023*scale,(z-w*.34)*scale)]
 faces=[(i*4+k,i*4+(k+1)%4,(i+1)*4+(k+1)%4,(i+1)*4+k) for i in range(len(sections)-1) for k in range(4)]
 faces += [(3,2,1,0),tuple(range(len(vertices)-4,len(vertices)))]
 mesh=bpy.data.meshes.new(ident+' blade cross sections');mesh.from_pydata(vertices,[],faces);mesh.update()
 obj=bpy.data.objects.new(ident+' forged curved blade',mesh);bpy.context.collection.objects.link(obj);obj.parent=g
 mesh.materials.append(material);mesh.materials.append(edge)
 for face in mesh.polygons:
  face.material_index=1 if face.index%4 in (1,2) else 0

from pathlib import Path
out=Path(__file__).resolve().parents[1]/'beta/art/player-study/guardian-armory.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB')
