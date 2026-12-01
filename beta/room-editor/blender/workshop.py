"""Model and render the Room Atelier workshop collection with the joinery lighting rig."""
from pathlib import Path
import json
import math
import random
import runpy

root = Path(__file__).resolve().parents[1]
rig = runpy.run_path(str(root / 'blender/atelier-joinery.py'))
globals().update({k: v for k, v in rig.items() if not k.startswith('_')})
catalog = (root / 'catalog.js').read_text()
inventory = json.loads(catalog.split('const workshopModels=', 1)[1].split(';', 1)[0])
out = root / 'assets/workshop'
out.mkdir(exist_ok=True)
scene.cycles.samples = 8
cloth = material('Coarse flax',(.31,.245,.15),(11,12,1))
wool = material('Faded madder',(.27,.055,.039),(9,9,2))
moss = material('Damp olive moss',(.095,.14,.045))
clay = material('Salt-glazed pottery',(.28,.11,.056))
chalk = material('Salt and chalk',(.57,.53,.42))
water = material('Stagnant water',(.048,.105,.115),metal=.45)
tau = math.tau
rng = random.Random(37)

def rod(a,b,r,mat):
    def world(p): return Vector((p[1],p[0],p[2]*.866))
    start,end=world(a),world(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=r,depth=(end-start).length,location=(start+end)/2)
    obj=bpy.context.object
    obj.rotation_euler=(end-start).to_track_quat('Z','Y').to_euler()
    finish(obj,mat)

def ring(x,y,z,r,t,mat,axis='z'):
    angles={'z':(0,0,0),'x':(math.pi/2,0,0),'y':(0,math.pi/2,0)}
    bpy.ops.mesh.primitive_torus_add(major_segments=32,minor_segments=8,major_radius=r,minor_radius=t,
        location=(y,x,z*.866),rotation=angles[axis])
    finish(bpy.context.object,mat)

def blob(x,y,z,w,d,h,mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(y,x,z*.866))
    obj=bpy.context.object
    obj.scale=(d/2,w/2,h*.866/2)
    obj.rotation_euler.z=rng.uniform(-.25,.25)
    obj.data.materials.append(mat)
    parts.append(obj)

def rack(w,d,h,shelves):
    for x in (-w/2,w/2):
        for y in (-d/2,d/2):
            box(x,y,h/2,.085,.085,h,trim)
    for z in shelves:box(0,0,z,w+.10,d+.10,.08,oak)
    rod((-w/2,-d/2,.14),(w/2,-d/2,h-.05),.033,iron)

def book(x,y,z,w=.35,d=.23,cover=None):
    box(x,y,z+.035,w,d,.045,paper)
    for offset in (.008,.065):box(x,y,z+offset,w+.025,d+.035,.015,cover or leather[0])
    box(x,y-d/2,z+.034,w,.035,.075,cover or leather[0])

def sheet(x,y,z,w,d,mat,amp=.023,torn=False):
    verts=[];faces=[]
    for j in range(9):
        for i in range(15):
            u,v=i/14,j/8
            xx=x+(u-.5)*w
            yy=y+(v-.5)*d
            if torn and j in (0,8): yy+=rng.uniform(-.048,.048)
            zz=z+amp*(1+math.sin(5*u+8*v)*math.cos(10*u-2*v))
            verts.append((yy,xx,zz*.866))
            if i and j:
                a=j*15+i
                faces.append((a,a-1,a-16,a-15))
    mesh=bpy.data.meshes.new('Warp and weft')
    mesh.from_pydata(verts,[],faces);mesh.update()
    ob=bpy.data.objects.new('Folded textile',mesh)
    scene.collection.objects.link(ob);ob.data.materials.append(mat);parts.append(ob)
    ob.modifiers.new('Hem','SOLIDIFY').thickness=.009

def jug(x,y,z,r,mat=clay):
    pot(x,y,z,r*.65,r*.75,mat,r)
    pot(x,y,z+r*.75,r,r*.75,mat,r*.52)
    ring(x,y,z+r*1.52,r*.52,r*.09,mat)
    pot(x,y,z+r*1.49,r*.39,.006,iron)
    ring(x+r*.86,y,z+r*.89,r*.36,r*.08,mat,'y')

def bed(double):
    heights=(.36,1.22) if double else (.32,)
    rack(1.81,.69,heights[-1]+.23,heights)
    for z in heights:
        blob(0,0,z+.11,1.81,.71,.22,cloth)
        sheet(-.22,0,z+.19,1.20,.70,wool,.04,True)
        blob(.66,0,z+.21,.38,.55,.18,paper)
        for y in (-.34,.34):box(0,y,z+.04,1.88,.07,.16,oak)
    if double:
        for x in (.39,.71):rod((x,.45,0),(x,.36,1.40),.033,trim)
        for z in (.22,.48,.74,1):rod((.39,.42,z),(.71,.42,z),.027,trim)

def utility(kind):
    if kind=='footlocker':
        box(0,0,.24,.92,.50,.40,oak);box(0,0,.47,.97,.55,.09,trim)
        for x in (-.34,.34):
            box(x,0,.525,.073,.53,.018,iron)
            box(x,.253,.25,.073,.02,.4,iron)
            for z in (.1,.39):rod((x,.261,z),(x,.275,z),.019,brass)
        box(0,.274,.36,.13,.025,.13,brass)
    elif kind=='screen':
        for i in range(3):
            x=(i-1)*.52;y=.12 if i==1 else 0
            for xx in (x-.24,x+.24):box(xx,y,.8,.046,.048,1.60,trim)
            box(x,y,.88,.44,.038,1.28,cloth)
            for z in (.26,1.51):box(x,y,z,.49,.07,.055,oak)
            box(x,y+.031,1.07,.15,.014,.23,wool)
            box(x,y,.035,.065,.40,.07,iron)
    elif kind=='boot-bench':
        rack(1.26,.39,.45,[.15,.45])
        for x in (-.38,-.13,.14):
            blob(x,.065,.21,.17,.26,.12,leather[0]);pot(x,-.02,.21,.074,.17,leather[0])
    elif kind=='lectern':
        box(0,0,.06,.69,.52,.11,oak);box(0,0,.55,.17,.18,1,trim)
        angle=-.31
        box(0,0,1.08,.82,.59,.075,oak);parts[-1].rotation_euler.y=angle
        for x in (-.16,.16):book(x,.034,1.11,.29,.26)
        for j in range(9):ring(.33,.04,1.15-j*.035,.024,.006,iron,'x' if j%2 else 'y')
    elif kind=='map-rack':
        rack(1.10,.42,1.52,[.1])
        box(0,0,.95,.89,.032,.91,paper)
        for z in (.68,.85,1.02,1.19):
            for col in range(5):box(-.32+col*.15,.021,z,.075,.005,.009,trim)
        for z in (.47,1.43):rod((-.50,0,z),(.50,0,z),.041,trim)
        for j in range(8):
            x=-.37+j*.09
            rod((x,.03,.87+.12*math.sin(j)),(x+.09,.03,.87+.12*math.sin(j+1)),.008,leather[0])
    elif kind=='scroll-cabinet':
        rack(1.18,.4,1.51,[.18,.59,1.0,1.44])
        for x in (-.22,.22):box(x,0,.82,.04,.45,1.29,oak)
        for i in range(3):
            for j in range(6):
                x=(j-2.5)*.177;z=.30+i*.41
                rod((x,-.15,z),(x,.20,z),.06,paper)
                ring(x,.207,z,.043,.007,trim,'y')
    elif kind=='copy-press':
        rack(.77,.43,.50,[.43])
        for x in (-.34,.34):box(x,0,.85,.11,.17,.84,trim)
        box(0,0,1.24,.81,.19,.12,oak)
        rod((0,0,.66),(0,0,1.43),.062,iron)
        for j in range(8):ring(0,0,.86+j*.045,.066,.013,brass)
        rod((-.30,0,1.39),(.30,0,1.39),.035,trim)
        box(0,0,.68,.57,.40,.08,oak);book(0,0,.48)
    elif kind=='document-cart':
        rack(.89,.46,.77,[.26,.72])
        for x in (-.40,.40):
            for y in (-.28,.28):ring(x,y,.15,.13,.035,iron,'y')
        for j in range(4):book(-.22,0,.76+j*.075,cover=leather[j%3])
        book(.23,0,.30)
    elif kind=='grindstone':
        rack(.72,.42,.52,[.18]);rod((0,-.32,.67),(0,.40,.67),.055,iron)
        rod((0,-.13,.67),(0,.13,.67),.38,stone[1])
        rod((0,.4,.67),(.19,.4,.82),.028,iron);rod((.19,.4,.82),(.19,.56,.82),.04,trim)
    elif kind=='anvil':
        pot(0,0,0,.25,.45,oak,.22);ring(0,0,.28,.24,.023,iron)
        box(0,0,.48,.50,.38,.075,iron);box(0,0,.61,.31,.23,.23,iron)
        box(.05,0,.76,.62,.32,.115,iron)
        for i in range(5):box(-.30-i*.057,0,.75+i*.009,.091,.26-i*.047,.10-i*.015,iron)
    elif kind=='sawhorse':
        for x in (-.48,.48):
            for sign in (-1,1):rod((x,.31*sign,0),(x,-.18*sign,.74),.063,oak)
        rod((-.76,0,.62),(.76,0,.62),.135,trim)
        rod((-.69,0,.29),(.69,0,.29),.045,oak)
    elif kind=='rope-winch':
        rack(.97,.49,.83,[.12])
        rod((-.55,0,.64),(.66,0,.64),.106,oak)
        for j in range(15):ring(-.30+j*.044,0,.64,.17,.027,cloth,'x')
        for x in (-.38,.38):ring(x,0,.64,.22,.043,iron,'x')
        rod((.65,0,.64),(.65,.19,.86),.033,iron)
        rod((.65,.19,.86),(.84,.19,.86),.046,trim)
    elif kind=='tool-board':
        rack(1.12,.39,1.30,[.16]);box(0,-.13,.82,1.10,.08,.82,oak)
        for j in range(4):
            x=-.39+j*.25
            rod((x,-.06,.55),(x,-.06,1.02),.026,trim)
            if j%2:box(x,-.06,1.04,.20,.09,.08,iron)
            else:ring(x,-.06,1.04,.065,.016,iron,'y')
    elif kind=='water-butt':
        pot(0,0,.04,.32,.50,oak,.39);pot(0,0,.54,.39,.49,oak,.32)
        for z,r in [(.14,.34),(.47,.39),(.69,.37),(.98,.33)]:ring(0,0,z,r,.026,iron)
        pot(0,0,1.04,.32,.026,trim);rod((0,.27,.25),(0,.51,.25),.041,brass)
        rod((0,.47,.22),(0,.47,.34),.023,brass)
    elif kind=='wash-tub':
        pot(0,0,.03,.36,.38,oak,.50);pot(0,0,.414,.472,.009,water)
        for z,r in ((.09,.38),(.37,.49)):ring(0,0,z,r,.021,iron)
        box(.16,-.05,.53,.31,.095,.46,trim)
        for j in range(7):box(.16,.011,.41+j*.04,.26,.025,.013,iron)
    elif kind=='salt-bin':
        rack(.98,.46,.61,[.15])
        for y in (-.25,.25):box(0,y,.34,1.07,.055,.41,oak)
        for x in (-.49,.49):box(x,0,.34,.06,.53,.41,trim)
        for j in range(15):blob(rng.uniform(-.40,.38),rng.uniform(-.15,.15),.47,.22,.17,.12,chalk)
        rod((.23,0,.47),(.47,.05,.70),.022,trim)
    elif kind=='jar-rack':
        rack(1.13,.41,1.32,[.11,.70,1.26])
        for z in (.16,.75):
            for j in range(3):jug((j-1)*.32,.015,z,.125,clay if j!=1 else leather[1])
    elif kind=='grain-scale':
        box(0,0,.08,.71,.47,.14,trim);pot(0,0,.15,.09,1.01,brass,.05)
        rod((-.52,0,1.15),(.52,0,1.15),.032,iron)
        for x in (-.43,.43):
            for a in range(3):
                rod((x,0,1.14),(x+.19*math.cos(tau*a/3),.19*math.sin(tau*a/3),.62),.009,brass)
            pot(x,0,.55,.085,.075,brass,.20)

def debris(kind):
    if kind=='rubble':
        for j in range(19):
            x,y=rng.uniform(-.35,.35),rng.uniform(-.20,.20)
            size=rng.uniform(.09,.28)*(1.12-.8*abs(x))
            blob(x,y,size*.22,size,size*.71,size*.43,stone[j%4])
        box(-.23,-.09,.075,.32,.15,.13,stone[1]);parts[-1].rotation_euler.z=.22
    elif kind=='bones':
        blob(-.20,.06,.10,.245,.18,.17,paper)
        for x in (-.26,-.17):blob(x,.133,.107,.053,.024,.048,iron)
        box(-.21,.137,.060,.094,.035,.034,paper)
        for j in range(4):
            x,y=rng.uniform(-.12,.21),rng.uniform(-.17,.09)
            end=(x+.17,y+.09*(-1)**j,.038)
            rod((x,y,.04),end,.019,paper)
            for xx,yy,zz in ((x,y,.04),end):blob(xx,yy,zz,.059,.046,.048,paper)
    elif kind=='rug':
        sheet(0,0,.007,.81,.48,wool,.007,True)
        for y in (-.184,.184):
            for j in range(15):
                x=-.36+j*.049
                rod((x,y,.03),(x+.025,y+.019,.03),.005,paper)
                rod((x+.025,y+.019,.03),(x+.049,y,.03),.005,paper)
        for j in range(16):
            y=rng.uniform(-.21,.21)
            rod((.39,y,.014),(.43+rng.random()*.04,y+.015,.008),.006,cloth)
    elif kind=='chains':
        for j in range(14):
            x=-.36+j*.051;y=.13*math.sin(j*.37)
            ring(x,y,.031,.034,.009,iron,'y' if j%2 else 'z')
        ring(.34,-.16,.028,.074,.013,brass)
        box(.28,-.12,.032,.052,.054,.039,iron)
    elif kind=='wood':
        for j in range(5):
            x,y=rng.uniform(-.13,.14),-.16+j*.07
            box(x,y,.030+j*.009,.44+rng.random()*.22,.072,.036,oak if j%2 else trim)
            parts[-1].rotation_euler.z=rng.uniform(-.51,.51)
        for x in (-.18,.18):
            for n in range(4):rod((x,-.12+n*.02,.047),(x+.07,-.12+n*.02,.053),.007,trim)
        for j in range(3):rod((-.1+j*.14,-.07,.06),(-.11+j*.14,-.07,.122),.009,iron)
    elif kind=='moss':
        for j in range(32):
            x,y=rng.uniform(-.33,.31),rng.uniform(-.16,.16)
            blob(x,y,.015,rng.uniform(.07,.16),.09,.034,moss)
        for x,y in [(-.12,.12),(.02,.09),(.22,-.13)]:
            pot(x,y,.01,.014,.069,cloth);blob(x,y,.086,.084,.082,.043,clay)
        for j in range(6):rod((-.32+j*.1,-.12+.05*math.sin(j),.02),(-.22+j*.1,-.12+.05*math.sin(j+1),.02),.012,oak)
    elif kind=='scrolls':
        book(-.16,-.05,.006,.29,.21,leather[1]);sheet(.13,.01,.015,.29,.29,paper,.011,True)
        for y in (-.13,.15):rod((.01,y,.052),(.28,y,.052),.037,paper)
        for j in range(6):box(.125,.075-j*.024,.041,.14-.01*(j%3),.005,.004,oak)
        blob(.23,-.057,.05,.04,.04,.011,leather[0])
    elif kind=='puddles':
        # Irregular continuous shoreline, broken highlight and embedded gravel.
        def shore(x,y,w,d):
            verts=[(y,x,.006)]
            for j in range(32):
                a=tau*j/32;r=.87+.11*math.sin(3*a+.4)+.065*math.cos(5*a)
                verts.append((y+d*r*math.sin(a),x+w*r*math.cos(a),.006))
            mesh=bpy.data.meshes.new('Wet shoreline');mesh.from_pydata(verts,[],[(0,1+(j+1)%32,1+j) for j in range(32)])
            ob=bpy.data.objects.new('Pooled water',mesh);scene.collection.objects.link(ob);ob.data.materials.append(water);parts.append(ob)
        shore(-.07,0,.33,.23);shore(.27,.14,.08,.048)
        for ox,oy,r in [(-.12,.03,.067),(-.12,.03,.039),(.12,-.015,.034)]:
            for j in range(9):
                a=.32+j*.20;b=a+.20
                rod((ox+r*math.cos(a),oy+r*math.sin(a),.008),
                    (ox+r*math.cos(b),oy+r*math.sin(b),.008),.0025,stone[3])
        for j in range(5):blob(.12+j*.026,-.10,.009,.025,.014,.012,stone[2])
    elif kind=='pottery':
        jug(-.18,-.045,.007,.12,clay)
        for j in range(9):
            x,y=rng.uniform(.01,.32),rng.uniform(-.18,.18)
            bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.059,radius2=.054,depth=.014,location=(y,x,.017))
            ob=bpy.context.object;ob.rotation_euler=(.18,rng.uniform(-.3,.3),j*.75);finish(ob,clay if j%3 else leather[1])
    elif kind=='cloth':
        for x,y in [(-.17,.02),(.12,-.05)]:
            blob(x,y,.097,.34,.26,.18,cloth);blob(x+.12,y,.12,.075,.071,.15,cloth)
            ring(x+.12,y,.142,.036,.009,trim)
        sheet(-.07,.13,.037,.39,.19,wool,.018,True)

floor_names=['rubble','bones','rug','chains','wood','moss','scrolls','puddles','pottery','cloth']
import re
for name in floor_names:
    block=catalog.split("'floor-"+name+"':{",1)[1]
    w,d,h=map(float,re.search(r'footprint:\{w:([.\d]+),h:([.\d]+)\},height:([.\d]+)',block).groups())
    inventory.append(('floor-'+name,name,w,d,h))

for name,label,w,d,h in inventory:
    rng.seed(name)
    if name.startswith('floor-'):debris(name[6:])
    elif name in ('straw-cot','bunk'):bed(name=='bunk')
    else:utility(name)
    assert parts,name
    bpy.context.view_layer.update()
    corners=[ob.matrix_world @ Vector(corner) for ob in parts for corner in ob.bound_box]
    low=Vector([min(p[k] for p in corners) for k in range(3)])
    high=Vector([max(p[k] for p in corners) for k in range(3)])
    size=high-low
    pivot=bpy.data.objects.new(name,None);scene.collection.objects.link(pivot)
    for ob in parts:
        ob.parent=pivot;ob.location-=Vector(((low.x+high.x)/2,(low.y+high.y)/2,low.z))
    pivot.scale=(d/size.x,w/size.y,h*.866/size.z)
    frame=1.65 if name.startswith('floor-') else 4
    camera.data.ortho_scale=frame
    camera.location.z=5+frame*.18;look(camera,(0,0,frame*.18))
    for rot in range(0,360,90):
        pivot.rotation_euler.z=-math.radians(rot)
        scene.render.filepath=str(out/f'{name}-{rot}.webp')
        bpy.ops.render.render(write_still=True)
    for ob in parts+[pivot]:bpy.data.objects.remove(ob,do_unlink=True)
    parts.clear()
