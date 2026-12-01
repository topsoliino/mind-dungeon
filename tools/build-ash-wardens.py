"""Ash Wardens: editable Guardian-pipeline Blender character studies.
From the repository root:
  blender -b --factory-startup -t 4 --python-exit-code 1 -P tools/build-ash-wardens.py
Set ASH_WARDEN_PREVIEWS=1 for four actual orthographic renders per variant.
This is the modelling stage only; no live enemy or animation is registered.
"""
import importlib.util
import math
import os
from pathlib import Path
import random

import bpy
from mathutils import Vector as V, Matrix

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'beta/art/ash-warden'
OUT.mkdir(parents=True, exist_ok=True)
spec = importlib.util.spec_from_file_location('guardian_model', ROOT / 'tools/build-player-sprite-study.py')
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
VARIANTS = {'short': 1.10, 'medium': 1.52, 'long': 1.94, 'morningstar': 1.43}
# Guardian's highest original crest is 1.987 before its fitted() transform.
# Body height, excluding the held weapon, is 1.4x the original crest height.
SCALE = 1.4 * (1.427 + (1.987 - 1.49)*.96) / (1.427 + (2.075 - 1.49)*.96)

def create(variant, length):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    rng = random.Random(27011)
    m.design = m.model_joints()
    m.design['Horn'] = ((-.23,.035,1.04),(-.23,-.12,1.04),'Hips')
    m.design['Potion'] = ((.23,.035,1.04),(.23,.035,1.18),'Hips')
    m.rig, rest = m.create_rig(m.design)
    rig = m.rig
    rig.name = 'Ash Warden rig'
    rig['variant'] = variant
    rig['guardianRelativeHeight'] = 1.4
    rig['minimumDungeonLevel'] = 2
    rig['authoringStage'] = 'model and guard pose, no gameplay clips'
    def collection(name):
        c = bpy.data.collections.new(name)
        scene.collection.children.link(c)
        return c
    m.body = collection('01 · Blackened plate and padded body')
    weapon = collection('02 · '+variant+' weapon')
    props = collection('03 · Belt equipment – horn and fire tonic')
    m.weapon_collections = {'sword': weapon}
    studio = collection('04 · Preview studio')
    iron = m.material('Charcoal forged iron', '30343a', .57, .70)
    soot = m.material('Soot-black recessed steel', '181b20', .70, .52)
    edge = m.material('Worn exposed cold iron edges', '697079', .48, .68)
    dark = m.material('Compressed ash-stained gambeson', '19191c', .90)
    leather = m.material('Cracked dark leather', '322722', .83)
    bronze = m.material('Oxidized iron-bronze fittings', '61514a', .66, .53)
    ash = m.material('Dull ash abrasions', '49494b', .83, .20)
    black = m.material('Unlit helm openings', '08090b', .98)
    hornmat = m.material('Old smoke-stained animal horn', '695a49', .67)
    glass = m.material('Dark red fire tonic glass', '802b16', .32, .12)
    ember = m.material('Banked orange embers', 'ff6418', .37, .1)
    hot = m.material('Branding iron incandescent core', 'ffb53d', .30, .1)
    for mat, strength in ((ember, 2.0), (hot, 4.0), (glass, .23)):
        bs = mat.node_tree.nodes.get('Principled BSDF')
        bs.inputs.get('Emission Color', bs.inputs.get('Emission')).default_value = mat.diffuse_color
        bs.inputs['Emission Strength'].default_value = strength
    # Fine pitting is a Blender material detail; physical scratches and rims
    # below remain visible even in a renderer which ignores procedural nodes.
    for mat, scale, strength in ((iron, 125, .22),(soot, 95,.19),(leather, 72,.28)):
        nt = mat.node_tree
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 3
        bump = nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = strength
        bump.inputs['Distance'].default_value = .018
        nt.links.new(n.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], nt.nodes.get('Principled BSDF').inputs['Normal'])
    P, L, F = m.profile, m.limb, m.plate
    def rivet(name, p, bone, r=.012, mat=bronze):
        x,y,z = p
        return P(name,[(z-r,x,y,r*.5,r*.5),(z,x,y,r,r),(z+r,x,y,r*.5,r*.5)],[mat],bone,8)
    def ring(name, center, axis, radius, tube, mat, bone, collection=None):
        center,axis=V(center),V(axis).normalized()
        u=axis.cross(V((0,0,1)))
        if u.length < .01: u=axis.cross(V((1,0,0)))
        u.normalize(); v=axis.cross(u)
        verts=[]; faces=[]; n=16; k=8
        for i in range(n):
            radial=u*math.cos(math.tau*i/n)+v*math.sin(math.tau*i/n)
            for j in range(k):
                t=math.tau*j/k
                verts.append(center+radial*(radius+tube*math.cos(t))+axis*(tube*math.sin(t)))
        for i in range(n):
            for j in range(k):
                faces.append((i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k,i*k+(j+1)%k))
        return m.mesh(name,verts,faces,[mat],bone,.001,collection=collection)
    P('Heavy padded arming coat',[(.88,0,.01,.215,.145),(1.15,0,0,.248,.17),(1.43,0,.01,.28,.16),(1.51,0,.02,.15,.13)],[dark],'Chest',12)
    P('Black forged cuirass',[(1.05,0,.01,.205,.157),(1.16,0,0,.238,.174),(1.34,0,0,.275,.189),(1.45,0,.018,.29,.15),(1.50,0,.02,.167,.122)],[soot,iron,iron], 'Chest',12)
    for s in (-1,1):
        F('Raised angular breast panel '+str(s),[(s*.015,-.211,1.40),(s*.18,-.171,1.44),(s*.248,-.135,1.36),(s*.193,-.178,1.18),(s*.02,-.209,1.15)],.032,iron,'Chest',.009)
        F('Cold exposed breast seam '+str(s),[(s*.012,-.218,1.39),(s*.025,-.218,1.39),(s*.026,-.215,1.17),(s*.010,-.215,1.16)],.006,edge,'Chest',.002)
        for i in range(5):
            z=1.21+i*.046
            rivet('Cuirass seam rivet '+str(s)+' '+str(i),(s*(.185+.009*i),-.18+(.008*i),z),'Chest',.011)
        for i in range(5):
            x=s*rng.uniform(.06,.14); z=rng.uniform(1.23,1.37)
            F('Old plate gouge '+str(s)+' '+str(i),[(x,-.214,z),(x+s*.032,-.211,z+.017),(x+s*.027,-.211,z+.007)],.002,ash,'Chest',.001)
    P('Back reinforcement spine',[(1.10,0,.162,.055,.034),(1.40,0,.177,.068,.035),(1.48,0,.13,.05,.024)],[soot,iron,edge],'Chest',8)
    for i in range(4):
        z=.93+i*.047
        P('Overlapping articulated fauld %02d'%i,[(z,0,.01,.257-i*.012,.181-i*.006),(z+.057,0,.01,.244-i*.012,.167-i*.006)],[soot,iron,edge],'Hips',12)
    P('Thick utility belt',[(.999,0,0,.241,.179),(1.057,0,0,.239,.179)],[leather,bronze],'Hips',12)
    F('Forged belt clasp',[(-.045,-.192,1.055),(.045,-.192,1.055),(.041,-.192,1.008),(-.041,-.192,1.008)],.02,bronze,'Hips')
    P('Sealed layered gorget',[(1.448,0,.005,.158,.135),(1.51,0,.002,.148,.12),(1.56,0,.007,.117,.11)],[soot,iron,edge],'Chest',12)
    P('Pointed closed sallet',[(1.53,0,.01,.108,.11),(1.60,0,0,.156,.148),(1.72,0,.005,.167,.154),(1.82,0,.015,.151,.138),(1.94,0,.035,.092,.093),(2.075,0,.057,.003,.004)],[soot,iron,iron,soot,iron],'Head',16,phase=math.pi/16)
    F('Sealed angular face plate',[(-.135,-.137,1.79),(-.058,-.178,1.81),(0,-.196,1.78),(.058,-.178,1.81),(.135,-.137,1.79),(.121,-.153,1.62),(0,-.200,1.55),(-.121,-.153,1.62)],.032,iron,'Head',.009)
    F('Narrow black visor',[(-.117,-.167,1.753),(0,-.207,1.741),(.117,-.167,1.753),(.109,-.171,1.724),(0,-.211,1.716),(-.109,-.171,1.724)],.004,black,'Head',.002)
    F('Forged nasal ridge',[(-.014,-.212,1.738),(.014,-.212,1.738),(.023,-.219,1.61),(0,-.225,1.56),(-.023,-.219,1.61)],.008,edge,'Head',.003)
    for s in (-1,1):
        F('Raised brow '+str(s),[(0,-.212,1.765),(s*.128,-.158,1.781),(s*.122,-.169,1.752),(0,-.214,1.741)],.011,soot,'Head')
        for i in range(3):
            x=s*(.038+i*.025); y=-.197+i*.009
            F('Breathing slot '+str(s)+' '+str(i),[(x-.005,y,1.685),(x+.005,y,1.685),(x+.005,y-.002,1.647),(x-.005,y-.002,1.647)],.003,black,'Head',.001)
        rivet('Temple hinge '+str(s),(s*.144,-.07,1.715),'Head',.019)
    for side,s in m.SIDES:
        arm,fore,glove,pauldron,thigh,shin,boot=[a+'.'+side for a in ('Arm','Forearm','Glove','Pauldron','Thigh','Shin','Boot')]
        a,b,_=m.design[arm]; w=m.design[glove][0]
        hip,knee,_=m.design[thigh]; ankle=m.design[boot][0]
        L('Padded upper sleeve '+side,a,b,[(0,.105,.10),(.45,.095,.092),(1,.073,.075)],[dark,soot],arm,12)
        for i in range(3):
            z=1.30+i*.061
            P('Overlapping shoulder lame '+side+str(i),[(z,s*(.33-.012*i),0,.135,.125),(z+.075,s*(.32-.009*i),0,.149,.143)],[soot,iron,edge],pauldron,12)
        P('Swept pointed shoulder crown '+side,[(1.43,s*.30,0,.16,.145),(1.53,s*.34,.012,.137,.127),(1.61,s*.43,.018,.075,.075),(1.64,s*.51,.035,.006,.007)],[iron,soot,iron,edge],pauldron,10)
        L('Forged vambrace '+side,b,w,[(0,.088,.085),(.22,.112,.099),(.65,.080,.075),(1,.058,.06)],[soot,iron,edge],fore,12)
        P('Pointed elbow couter '+side,[(1.12,s*.37,.03,.095,.09),(1.17,s*.39,.04,.113,.11),(1.21,s*.48,.055,.06,.062),(1.22,s*.55,.08,.005,.005)],[iron,soot,edge],fore,10)
        x,y,z=w
        P('Closed articulated gauntlet '+side,[(z-.105,x,y-.02,.055,.054),(z-.075,x,y-.015,.071,.061),(z+.02,x,y,.066,.059),(z+.06,x,y,.069,.062)],[leather,iron,soot,edge],glove,12)
        for i in range(4):
            xx=x+(i-1.5)*.026
            F('Finger lame '+side+str(i),[(xx-.012,y-.065,z-.027),(xx+.012,y-.065,z-.027),(xx+.009,y-.066,z-.085),(xx-.009,y-.066,z-.085)],.008,iron,glove,.002)
        L('Padded thigh '+side,hip,knee,[(0,.123,.123),(.40,.117,.11),(1,.086,.084)],[dark,soot],thigh,12)
        L('Forged cuisse '+side,V(hip)+V((0,-.024,-.045)),V(knee)+V((0,-.02,.04)),[(0,.113,.107),(.4,.124,.116),(1,.084,.085)],[iron,soot,edge],thigh,12)
        for i in range(3):
            z=.85-i*.066
            F('Tasset '+side+str(i),[(s*.14-.102,-.166,z+.075),(s*.14+.102,-.166,z+.075),(s*.14+.091,-.177,z),(s*.14-.091,-.177,z)],.018,iron,thigh,.005)
        L('Black fitted greave '+side,knee,ankle,[(0,.089,.092),(.24,.113,.104),(.62,.085,.081),(1,.061,.068)],[soot,iron,edge],shin,12)
        x=s*.153
        F('Angular poleyn '+side,[(x-.101,-.134,.619),(x+.101,-.134,.619),(x+.098,-.16,.535),(x,-.208,.49),(x-.098,-.16,.535)],.027,iron,shin,.009)
        F('Greave central ridge '+side,[(x-.014,-.14,.47),(x+.015,-.14,.47),(x+.012,-.10,.17),(x-.01,-.10,.17)],.012,edge,shin,.003)
        x=s*.164
        P('Extended iron sabaton '+side,[(.014,x,-.105,.096,.222),(.055,x,-.106,.102,.226),(.115,x,-.055,.084,.148),(.178,x,.005,.073,.09)],[leather,iron,soot,edge],boot,12)
        # Actual tapered pointed toe, not a painted shape.
        L('Long pointed toe '+side,(x,-.10,.074),(x,-.392,.043),[(0,.10,.060),(.45,.076,.045),(.80,.038,.025),(1,.004,.006)],[iron,soot,edge],boot,10)
        for i in range(4):
            y=-.105-i*.046
            F('Articulated toe plate '+side+str(i),[(x-.072+i*.012,y,.123-i*.015),(x+.072-i*.012,y,.123-i*.015),(x+.062-i*.010,y-.032,.109-i*.015),(x-.062+i*.010,y-.032,.109-i*.015)],.009,edge,boot,.003)
    # Belt equipment has its own bones and can be relocated to the mouth.
    body=m.body; m.body=props
    horn=V(m.design['Horn'][0])
    path=[horn+V(p) for p in [(0,0,0),(-.075,.005,-.07),(-.16,.008,-.11),(-.245,.01,-.09),(-.30,.015,-.015)]]
    radii=[.024,.035,.052,.075,.094]
    # Continuous open horn with a real internal wall and no capped bell.
    verts=[]; faces=[]; n=16; count=len(path)
    for inner in (False,True):
        for i,p in enumerate(path):
            tangent=(path[min(count-1,i+1)]-path[max(0,i-1)]).normalized()
            u=tangent.cross(V((0,1,0))).normalized(); v=tangent.cross(u)
            r=radii[i]-(.008 if inner else 0)
            verts.extend(p+r*(u*math.cos(j*math.tau/n)+v*math.sin(j*math.tau/n)) for j in range(n))
    for k in (0,count*n):
        for i in range(count-1):
            for j in range(n):
                a=k+i*n+j; b=k+i*n+(j+1)%n
                face=(a,b,b+n,a+n)
                faces.append(tuple(reversed(face)) if k else face)
    for i in (0,count-1):
        for j in range(n):
            a=i*n+j; b=i*n+(j+1)%n
            faces.append((a,a+count*n,b+count*n,b))
    m.mesh('Continuous hollow signal horn',verts,faces,[hornmat],'Horn',.002,collection=props)
    tip=path[-1]; axis=(tip-path[-2]).normalized()
    ring('Hollow brass bell rim',tip,axis,.087,.013,bronze,'Horn',props)
    ring('Horn mouthpiece collar',path[0],path[1]-path[0],.025,.008,bronze,'Horn',props)
    px,py,pz=m.design['Potion'][0]
    P('Fire tonic flask',[(pz-.19,px,py,.043,.039),(pz-.16,px,py,.067,.053),(pz-.065,px,py,.064,.053),(pz-.035,px,py,.025,.024),(pz+.015,px,py,.024,.024)],[glass,glass,bronze],'Potion',12)
    P('Tonic cork',[(pz+.012,px,py,.026,.026),(pz+.047,px,py,.029,.029)],[leather],'Potion',10)
    ring('Flask carrying band',(px,py,pz-.12),(0,0,1),.061,.008,bronze,'Potion',props)
    m.body=body
    # Weapon model is authored around the right grip; the shaft axis is +Z.
    g=V(m.design['Grip.R'][0]); bottom=-length*.29; top=length*.71
    def rod(name,a,b,widths,mats,sides=12):
        a,b=g+V(a),g+V(b)
        axis=(b-a).normalized()
        u=axis.cross(V((0,1,0)))
        if u.length < .01: u=axis.cross(V((1,0,0)))
        u.normalize(); v=axis.cross(u)
        verts=[a.lerp(b,t)+u*rx*math.cos(i*math.tau/sides)+v*ry*math.sin(i*math.tau/sides)
               for t,rx,ry in widths for i in range(sides)]
        faces=[tuple(reversed(range(sides)))]
        indices=[0]
        for j in range(len(widths)-1):
            for i in range(sides):
                k=j*sides+i; n=j*sides+(i+1)%sides
                faces.append((k,n,n+sides,k+sides)); indices.append((i+j)%len(mats))
        faces.append(tuple(range(len(verts)-sides,len(verts)))); indices.append(len(mats)-1)
        return m.mesh(name,verts,faces,mats,'Grip.R',.003,indices,weapon)
    rod('Full-length forged weapon shaft',(0,0,bottom),(0,0,top),[(0,.038,.038),(.12,.034,.034),(.75,.032,.032),(1,.045,.045)],[soot,iron,iron])
    rod('Textured leather two-hand grip',(0,0,-.085),(0,0,.42),[(0,.046,.046),(.5,.043,.043),(1,.046,.046)],[leather],12)
    for i in range(12):
        ring('Grip wrap seam %02d'%i,g+V((0,0,-.07+i*.042)),(0,0,1),.043,.005,soot,'Grip.R',weapon)
    for z in (bottom+.035,-.095,.44,top-.10):
        ring('Forged shaft collar '+str(z),g+V((0,0,z)),(0,0,1),.048,.013,edge,'Grip.R',weapon)
    rod('Weighted pointed butt',(0,0,bottom-.06),(0,0,bottom+.04),[(0,.014,.014),(.5,.05,.05),(1,.041,.041)],[iron,edge])
    if variant != 'morningstar':
        for s in (-1,1):
            rod('Heated inset shaft rail '+str(s),(s*.029,0,.47),(s*.035,0,top-.04),[(0,.008,.008),(1,.009,.009)],[ember],8)
        rod('Branding head neck',(0,0,top-.05),(0,0,top+.085),[(0,.045,.045),(.5,.067,.067),(1,.071,.071)],[iron,ember,iron])
        # Crown sits perpendicular to the shaft; true open ring with a cruciform seal.
        c=g+V((0,0,top+.10))
        ring('Incandescent circular brand',c,(0,0,1),.119,.022,ember,'Grip.R',weapon)
        ring('Hot inner stamping edge',c+V((0,0,.018)),(0,0,1),.102,.010,hot,'Grip.R',weapon)
        for axis in (V((1,0,0)),V((0,1,0))):
            a=V((0,0,top+.116))-axis*.103; b=V((0,0,top+.116))+axis*.103
            rod('Cruciform hot stamp bar '+str(tuple(axis)),a,b,[(0,.017,.017),(1,.017,.017)],[hot],8)
    else:
        c=g+V((0,0,top+.06))
        m.body=weapon
        P('Faceted furnace morningstar core',[(c.z-.128,c.x,c.y,.055,.055),(c.z-.10,c.x,c.y,.112,.112),(c.z,c.x,c.y,.148,.148),(c.z+.10,c.x,c.y,.112,.112),(c.z+.145,c.x,c.y,.043,.043)],[soot,iron,ember,iron,edge],'Grip.R',12)
        m.body=body
        for i in range(8):
            angle=math.tau*i/8; d=V((math.cos(angle),math.sin(angle),0))
            base=V((0,0,top+.06))
            rod('Forged radial spike %d'%i,base+d*.106,base+d*.245,[(0,.049,.049),(.25,.041,.041),(1,.003,.003)],[soot,iron,edge],8)
            ring('Ember vent rim %d'%i,g+base+d*.143,d,.034,.007,ember,'Grip.R',weapon)
        for sign in (-1,1):
            for i in range(4):
                angle=math.tau*(i+.5)/4; d=V((math.cos(angle)*.65,math.sin(angle)*.65,sign*.76)).normalized()
                base=V((0,0,top+.06))
                rod('Crown spike %s %d'%(sign,i),base+d*.105,base+d*.215,[(0,.042,.042),(.35,.030,.030),(1,.003,.003)],[iron,edge],8)
        rod('Hot axial crown point',(0,0,top+.15),(0,0,top+.32),[(0,.055,.055),(.35,.045,.045),(1,.003,.003)],[iron,ember,edge],8)
    # Pose the unmodified Guardian joint hierarchy using the same two-link IK
    # principle as the existing skeleton builder. All parts stay editable.
    def orient(name, position, rot):
        anchor=rest[name][0]
        rig.pose.bones[name].matrix=Matrix.Translation(position)@rot.to_4x4()@Matrix.Translation(-anchor)@rig.data.bones[name].matrix_local
        bpy.context.view_layer.update()
    def point(name, a,b):
        forward=(rest[name][1]-rest[name][0]).normalized()
        orient(name,a,forward.rotation_difference(b-a).to_matrix())
    def solve(side, goal):
        upper='Arm.'+side; lower='Forearm.'+side
        a=rest[upper][0]; ab=(rest[upper][1]-a).length
        bc=(rest[lower][1]-rest[lower][0]).length
        delta=goal-a; axis=delta.normalized()
        dist=max(abs(ab-bc)+.001,min(ab+bc-.001,delta.length))
        bias=V((-.7 if side=='L' else .7,.25,-.6))
        normal=(bias-axis*axis.dot(bias)).normalized()
        along=(ab*ab-bc*bc+dist*dist)/(2*dist)
        elbow=a+axis*along+normal*math.sqrt(max(0,ab*ab-along*along))
        target=a+axis*dist
        point(upper,a,elbow); point(lower,elbow,target)
        return target
    direction=V((-.90,0,.44)).normalized()
    right=solve('R', V((.20,-.26,1.12)))
    # Left glove meets the same shaft rather than following an arbitrary hand.
    left=solve('L',right+direction*.35)
    assert (left-(right+direction*.35)).length < .035, 'Support hand cannot reach shaft'
    for side,target in (('R',right),('L',left)):
        orient('Glove.'+side,target,V((0,0,-1)).rotation_difference(-direction).to_matrix())
    orient('Grip.R',right,V((0,0,1)).rotation_difference(direction).to_matrix())
    rig.scale=(SCALE,)*3
    bpy.context.view_layer.update()
    # Rest skeleton and model remain independently inspectable. Default pose
    # is intentionally a guard, not an animation pretending to be final.
    for ob in list(m.body.objects)+list(weapon.objects)+list(props.objects):
        assert ob.parent == rig and ob.parent_bone in rig.data.bones, ob.name
    assert len(weapon.objects)>20 and len(m.body.objects)>65
    scene.render.fps=24
    scene.unit_settings.system='METRIC'
    scene.view_settings.view_transform='Standard'
    try: scene.view_settings.look='Medium High Contrast'
    except (TypeError, ValueError): pass
    scene.render.film_transparent=True
    scene.render.resolution_x=scene.render.resolution_y=640
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.world=bpy.data.worlds.new('Guardian studio ambient')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.27,.34,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35
    def light(name,pos,power,color,size):
        data=bpy.data.lights.new(name,'AREA'); data.energy=power; data.color=color; data.shape='DISK'; data.size=size
        ob=bpy.data.objects.new(name,data); studio.objects.link(ob); ob.location=pos
        ob.rotation_euler=(V((0,0,1.45))-ob.location).to_track_quat('-Z','Y').to_euler()
    light('Warm Guardian key',(-4,-5,7),1100,(1,.82,.65),4)
    light('Cold rim',(4,3,5),1350,(.58,.73,1),3)
    light('Soft fill',(3,-4,4),440,(.75,.82,1),4)
    camera_data=bpy.data.cameras.new('Isometric review camera'); camera_data.type='ORTHO'; camera_data.ortho_scale=4.8
    cam=bpy.data.objects.new('Isometric review camera',camera_data); studio.objects.link(cam); scene.camera=cam
    def view(angle):
        target=V((0,0,1.48)); cam.location=target+V((math.sin(angle)*7,-math.cos(angle)*7,5.1))
        cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
    view(math.pi/4)
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/('ash-warden-'+variant+'.blend')),compress=True)
    if os.environ.get('ASH_WARDEN_PREVIEWS')=='1':
        for i in range(4):
            view(math.pi/4+i*math.pi/2)
            scene.render.filepath=str(OUT/('ash-warden-'+variant+'-%d.png'%i))
            bpy.ops.render.render(write_still=True)
    print('ASH WARDEN MODEL', variant, len(body.objects), len(weapon.objects), len(props.objects), flush=True)

if __name__ == '__main__':
    for variant, length in VARIANTS.items():
        create(variant,length)
