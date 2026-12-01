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

    elif kind=='sail-loom':
        rack(1.46,.52,1.58,[.13])
        for z in (.52,1.47):rod((-.66,0,z),(.66,0,z),.065,trim)
        for j in range(25):
            x=-.60+j*.05
            rod((x,0,.54),(x,0,1.47),.009,cloth)
        sheet(0,.15,.57,1.19,.44,cloth,.026,True)
        rod((-.46,.08,.91),(.44,.09,.96),.029,oak)
    elif kind=='drying-frame':
        rack(1.42,.47,1.45,[.12])
        for x in (-.48,0,.48):
            rod((x,-.21,1.40),(x,.21,1.40),.032,trim)
            for side in (-1,1):
                box(x,side*.12,1.12,.32,.034,.56,cloth if x else wool)
                box(x,side*.14,.96,.32,.012,.038,trim)
    elif kind=='eel-pot':
        for j in range(7):ring(-.54+j*.18,0,.31,.29-abs(3-j)*.035,.018,trim,'x')
        for j in range(14):
            a=tau*j/14
            for sign in (-1,1):
                rod((0,.29*math.cos(a),.31+.29*math.sin(a)),(sign*.54,.185*math.cos(a),.31+.185*math.sin(a)),.013,oak)
        ring(.36,0,.31,.079,.023,cloth,'x')
    elif kind=='candle-form':
        rack(1.05,.48,.84,[.16,.83])
        for i in range(5):
            for j in range(2):
                x=-.38+i*.19;y=(j-.5)*.24
                pot(x,y,.88,.055,.23,brass)
                pot(x,y,1.11,.046,.026,paper)
                rod((x,y,1.13),(x+.008,y,1.18),.006,iron)
        box(0,.27,.54,.42,.04,.18,oak)
    elif kind=='watch-bell':
        rack(1.23,.56,1.61,[.10])
        rod((-.60,0,1.53),(.60,0,1.53),.063,iron)
        pot(0,0,.80,.36,.15,brass,.25);pot(0,0,.95,.25,.38,brass,.14)
        ring(0,0,.81,.35,.027,brass);rod((0,0,1.28),(0,0,1.54),.048,iron)
        blob(0,0,.75,.10,.10,.13,iron)
        rod((.49,0,1.51),(.46,.13,.47),.018,cloth)
    elif kind=='quay-capstan':
        box(0,0,.065,1.04,.96,.13,oak)
        pot(0,0,.14,.37,.45,oak,.26);pot(0,0,.59,.26,.23,trim,.38)
        for j in range(5):ring(0,0,.23+j*.058,.34-j*.011,.024,cloth)
        for j in range(3):
            a=j*math.pi/3;u=.74*math.cos(a);v=.74*math.sin(a)
            rod((-u,-v,.76),(u,v,.76),.039,oak)
        pot(0,0,.80,.21,.08,iron)
    elif kind=='well-pump':
        box(0,0,.08,.76,.64,.16,stone[2])
        pot(0,0,.15,.135,1.1,iron,.105)
        for z in (.22,.73,1.15):ring(0,0,z,.138,.022,brass)
        rod((0,0,.89),(0,.33,.89),.061,iron);rod((0,.33,.90),(0,.33,.78),.061,iron)
        rod((0,0,1.23),(.47,0,1.08),.035,brass)
        rod((.47,0,1.08),(.57,0,.83),.049,trim)
    elif kind=='salt-kiln':
        for j in range(5):
            for k in range(12):
                a=tau*(k+(j%2)*.5)/12
                if j<2 and math.sin(a)>.76:continue
                box(.46*math.cos(a),.46*math.sin(a),.1+j*.16,.23,.17,.15,stone[(j+k)%4])
                parts[-1].rotation_euler.z=-a
        pot(0,0,.81,.48,.28,clay,.23);pot(0,0,1.09,.23,.20,clay,.19)
        ring(0,0,1.30,.19,.031,iron)
    elif kind=='pigeon-loft':
        rack(.93,.46,1.59,[.15,.66,1.09,1.52])
        box(0,-.21,1.1,.94,.06,.86,oak)
        for z in (.86,1.30):
            for x in (-.29,0,.29):
                box(x,.09,z,.26,.065,.37,trim);rod((x,.13,z),(x,.14,z),.079,iron)
                rod((x,.13,z-.13),(x,.28,z-.13),.025,oak)
        for side in (-1,1):
            box(side*.245,0,1.68,.56,.63,.055,oak);parts[-1].rotation_euler.x=.28*side
    elif kind=='riddle-sieve':
        rack(1.03,.58,.84,[.19])
        for y in (-.28,.28):box(0,y,.82,1.1,.075,.19,trim)
        for x in (-.5,.5):box(x,0,.82,.07,.56,.19,trim)
        for j in range(13):
            x=-.45+j*.075;rod((x,-.265,.79),(x,.265,.79),.009,iron)
        for j in range(7):
            y=-.225+j*.075;rod((-.49,y,.80),(.49,y,.80),.009,iron)
        for j in range(5):blob(-.26+rng.random()*.2,-.12+rng.random()*.19,.84,.095,.073,.06,stone[j%4])

    elif kind=='armillary':
        pot(0,0,0,.32,.16,stone[1]);pot(0,0,.13,.12,.65,brass,.07)
        for axis in ('x','y','z'):ring(0,0,1.08,.38,.023,brass,axis)
        blob(0,0,1.08,.18,.18,.18,clay)
        rod((-.22,-.13,.77),(.22,.13,1.39),.016,iron)
    elif kind=='chart-drum':
        rack(1.28,.48,.83,[.13]);rod((-.74,0,.78),(.74,0,.78),.17,paper)
        for x in (-.68,.68):ring(x,0,.78,.20,.033,brass,'x')
        for j in range(10):rod((-.58+j*.12,.164,.76),(-.52+j*.12,.165,.80),.009,trim)
    elif kind=='diving-helm':
        box(0,0,.3,.60,.48,.6,oak);pot(0,0,.62,.32,.13,brass,.24)
        blob(0,0,.96,.53,.52,.57,brass);rod((0,.19,.96),(0,.27,.96),.137,iron)
        ring(0,.27,.96,.14,.026,brass,'y')
        for x in (-.07,0,.07):rod((x,.28,.86),(x,.28,1.06),.011,brass)
    elif kind=='brine-still':
        pot(-.18,0,0,.32,.58,clay,.4);pot(-.18,0,.58,.41,.30,brass,.075)
        rod((-.18,0,.89),(.45,0,.73),.04,brass);jug(.43,0,.01,.17)
        for j in range(5):ring(.43,0,.39+j*.06,.10,.018,brass)
    elif kind=='tide-clock':
        box(0,0,.06,.6,.51,.12,trim);box(0,0,.83,.44,.28,1.5,oak)
        rod((0,.12,1.31),(0,.19,1.31),.26,brass);rod((0,.19,1.31),(0,.20,1.31),.21,paper)
        rod((0,.216,1.31),(.09,.216,1.42),.016,iron)
        rod((0,.16,.41),(0,.16,1.02),.014,brass);blob(0,.16,.42,.18,.05,.18,brass)
    elif kind=='potter-wheel':
        for x in (-.30,.30):box(x,0,.32,.14,.55,.63,oak)
        pot(0,0,.16,.43,.09,trim);pot(0,0,.24,.065,.51,iron);pot(0,0,.74,.36,.065,oak)
        jug(.02,0,.81,.14)
    elif kind=='brazier-tripod':
        for j in range(3):
            a=tau*j/3;rod((.39*math.cos(a),.39*math.sin(a),0),(.22*math.cos(a),.22*math.sin(a),.79),.038,iron)
        pot(0,0,.67,.12,.25,iron,.38);ring(0,0,.93,.38,.026,brass)
        for j in range(11):blob(rng.uniform(-.22,.22),rng.uniform(-.14,.14),.93,.11,.09,.07,stone[0])
    elif kind=='net-reel':
        rack(1.28,.52,.86,[.17]);rod((-.66,0,.81),(.66,0,.81),.14,oak)
        for j in range(16):ring(-.50+j*.065,0,.81,.21,.019,cloth,'x')
        for j in range(12):
            a=tau*j/12;rod((-.52,.21*math.cos(a),.81+.21*math.sin(a)),(.52,.21*math.cos(a+.6),.81+.21*math.sin(a+.6)),.015,cloth)
    elif kind=='herb-dryer':
        rack(1.20,.50,1.51,[.12,1.46])
        for j in range(7):
            x=-.48+j*.16;rod((x,0,1.44),(x,.04,1.05),.014,cloth)
            for k in range(3):blob(x+.05*math.sin(k),.035*k,.99+k*.07,.15,.13,.23,moss)
    elif kind=='archive-globe':
        pot(0,0,0,.30,.13,trim);pot(0,0,.13,.09,.57,oak)
        blob(0,0,1.02,.68,.68,.68,paper);ring(0,0,1.02,.38,.026,brass,'x')
        for z,r in [(.89,.30),(1.04,.34),(1.16,.30)]:ring(0,0,z,r,.009,trim)

def refurbish(kind):
    if kind=='footlocker':
        for x in (-.48,.48):ring(x,0,.30,.085,.014,iron,'x')
        ring(0,.29,.30,.052,.013,brass,'y')
    elif kind=='screen':
        for x in (-.26,.26):
            for z in (.40,1.30):pot(x,.05,z,.032,.12,brass)
        for j in range(8):box(.02+j*.015,.148,1.02,.007,.01,.065,paper)
    elif kind=='boot-bench':
        for x in (-.38,-.13,.14):
            ring(x,-.02,.38,.073,.012,trim);box(x,.08,.28,.042,.024,.055,brass)
    elif kind=='map-rack':
        for x,y,z in [(-.22,.034,.93),(.18,.034,1.04),(.33,.034,1.12)]:
            blob(x,y,z,.052,.018,.052,brass)
        rod((.27,.05,.48),(.27,.05,.30),.01,cloth);pot(.27,.05,.21,.035,.09,iron)
    elif kind=='document-cart':
        for x in (-.40,.40):
            rod((x,-.30,.15),(x,.30,.15),.026,iron)
            for y in (-.28,.28):
                for j in range(3):
                    a=j*math.pi/3;rod((x-.12*math.cos(a),y,.15-.12*math.sin(a)),(x+.12*math.cos(a),y,.15+.12*math.sin(a)),.015,trim)
        rod((.42,-.19,.67),(.59,-.19,.97),.032,iron);rod((.59,-.19,.97),(.59,.22,.97),.037,trim)
    elif kind=='grindstone':
        box(0,.23,.49,.59,.22,.09,iron);jug(-.30,0,.21,.09)
        for y in (-.16,.16):rod((0,y,.67),(0,y*1.1,.67),.081,brass)
    elif kind=='anvil':
        rod((.16,.17,.46),(.34,.20,.13),.025,iron);ring(0,0,.14,.25,.021,iron)
        rod((-.12,.04,.84),(.17,.05,.84),.025,trim);box(-.14,.04,.86,.10,.18,.09,iron)
    elif kind=='sawhorse':
        for x in (-.48,.48):
            for j in range(3):ring(x+j*.027,0,.62,.14,.013,cloth,'x')
        for r in (.05,.10):ring(.767,0,.62,r,.008,oak,'x')
    elif kind=='salt-bin':
        for x in (-.4,.4):
            box(x,.284,.34,.052,.022,.42,iron)
            for z in (.18,.49):blob(x,.30,z,.027,.02,.027,brass)
        pot(.25,0,.49,.063,.029,iron,.091)
    elif kind=='tool-board':
        for y in (.16,.25):box(0,y,.22,.91,.06,.12,trim)
        for j in range(5):rod((-.36+j*.09,.18,.19),(-.36+j*.09,.18,.39+j*.018),.019,iron)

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

# Optional comma-separated names for an incremental bake.
import os
selected=set(filter(None,os.environ.get('ATELIER_MODELS','').split(',')))
for name,label,w,d,h in inventory:
    if selected and name not in selected:continue
    rng.seed(name)
    if name.startswith('floor-'):debris(name[6:])
    elif name in ('straw-cot','bunk'):bed(name=='bunk')
    else:
        utility(name)
        refurbish(name)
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
