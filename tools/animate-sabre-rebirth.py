"""V4 approved model -> separate animation study, no live-game changes.
Blender background, run from repository root. Coordinates: -Y forward, Z up.
All keyframes are authored in seconds and baked at 30 Hz; cloth uses a
position-based damped spring solver with capsule collisions, not cloth FEM.
"""
import bpy, math, json, random, gzip, hashlib, os
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion, Euler
from math import sin, cos, pi, sqrt
V=Vector
ROOT=Path.cwd()
src=ROOT/'beta/art/sabre-rebirth/sabre-skeleton.blend'
out=ROOT/'beta/art/sabre-animation'
out.mkdir(parents=True,exist_ok=True)
assert json.loads((src.parent/'manifest.json').read_text())['revision']==4
import time, ast
cache=Path(os.environ.get('SABRE_CACHE_DIR',str(ROOT/'.sabre-cache'))).resolve()
cache.mkdir(parents=True,exist_ok=True)
source_text=Path(__file__).read_text()
model_sha=hashlib.sha256(src.read_bytes()).hexdigest()
# Hash the complete preparation code; changes to animation profiles do not invalidate the mesh.
rig_code=source_text.split('# CACHE_RIG_END')[0]
rig_key=hashlib.sha256((model_sha+bpy.app.version_string+rig_code).encode()).hexdigest()[:24]
rig_path=cache/('rig-'+rig_key+'.blend')
def active(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def smoothstep(t):
    t=max(0.,min(1.,t));return t*t*(3-2*t)
if rig_path.exists():
    print('CACHE HIT rig',rig_key,flush=True)
    bpy.ops.wm.open_mainfile(filepath=str(rig_path))
    scene=bpy.context.scene
    rig=next(o for o in scene.objects if o.type=='ARMATURE')
    merged=[o for o in scene.objects if o.type=='MESH' and o.get('review_group')]
    assert len(merged)==4
else:
    print('CACHE MISS rig',rig_key,flush=True)
    bpy.ops.wm.open_mainfile(filepath=str(src))
    bpy.context.preferences.filepaths.save_version=0
    scene=bpy.context.scene
    scene.render.fps=30
    rig=next(o for o in scene.objects if o.type=='ARMATURE')
    rig.name='Sabre V4 | deformation rig'
    rig.hide_set(False);rig.hide_render=False;rig.show_in_front=True
    objects=[o for o in scene.objects if o.type=='MESH' and o.get('rig_target')]
    assert len(objects)>700
    # Preserve exact original bone geometry. Additional control/secondary bones are
    # generated on the copy, and all actions are ultimately baked to deform bones.
    bpy.ops.object.select_all(action='DESELECT')
    rig.select_set(True);bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb=rig.data.edit_bones
    # Jaw hinge should be at the actual condyles, not the chin.
    jaw=eb['jaw'];jaw.head=(0,.018,1.688);jaw.tail=(0,-.077,1.63)
    # Separate pronation/supination helpers; each atlas forearm bone remains rigid.
    for side in ('R','L'):
        p=eb['forearm.'+side]
        b=eb.new('radius.roll.'+side);b.head=p.head;b.tail=p.tail;b.parent=p
        # Toe and hand controls are additional authoring guides, excluded from skin.
        for stem,parent in [('foot.ik','foot.'+side),('hand.ik','hand.'+side)]:
            q=eb[parent];b=eb.new('CTRL.'+stem+'.'+side);b.head=q.head;b.tail=q.head+V((0,0,.09));b.use_deform=False
    # Additional distal segments for hood and rear skirt.
    for name in ['hood.tail.L','hood.tail.R']+['skirt.back.%02d'%i for i in range(4)]:
        p=eb[name];b=eb.new(name+'.tip');b.head=p.tail;b.tail=p.tail+(p.tail-p.head)*.80;b.parent=p;b.use_connect=True
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in rig.data.bones:
        if b.name.startswith('CTRL.'):b.hide=True
    for p in rig.pose.bones:p.rotation_mode='QUATERNION'
    rest={b.name:b.matrix_local.copy() for b in rig.data.bones}
    heads={b.name:b.head_local.copy() for b in rig.data.bones}
    tails={b.name:b.tail_local.copy() for b in rig.data.bones}
    lengths={b.name:b.length for b in rig.data.bones}
    # Bind the 738 original pieces. Rigid bone/metal parts have 1 weight, textiles
    # get a continuous 2-segment skin. The skull already contains separate jaw
    # and cranium vertex groups; do not overwrite them.
    groups={}
    for o in objects:
        active(o)
        for m in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=m.name)
        target=o['rig_target'];source=o.get('source_structure','')
        if source.startswith(('left-radius','right-radius')):
            target='radius.roll.'+('L' if source.startswith('left') else 'R')
        if source=='unified-skull':
            assert o.vertex_groups.get('head') and o.vertex_groups.get('jaw')
        else:
            o.vertex_groups.clear()
            group=o.vertex_groups.new(name=target)
            tip=target+'.tip'
            iscloth=o.users_collection[0].name.startswith('03')
            if tip in rest and iscloth:
                g2=o.vertex_groups.new(name=tip)
                a,b=heads[target],heads[tip]
                axis=b-a;den=max(axis.length_squared,1e-8)
                for v in o.data.vertices:
                    world=o.matrix_world@v.co
                    t=smoothstep(((world-a).dot(axis)/den-.52)/.90)
                    if t<1:group.add([v.index],1-t,'REPLACE')
                    if t>0:g2.add([v.index],t,'REPLACE')
            else:group.add(list(range(len(o.data.vertices))),1.,'REPLACE')
        # Preserve separate material layer toggles while avoiding hundreds of draw calls.
        label=o.get('review_layer',o.users_collection[0].name)
        if label.startswith('04'):
            label='04 | Weapon' if target.startswith('weapon') else '02 | Armour'
        groups.setdefault(label[:2],[]).append(o)
    merged=[]
    for key,items in groups.items():
        active(items[0])
        for o in items:o.select_set(True)
        bpy.ops.object.join()
        o=bpy.context.object;o.name={'01':'Anatomy','02':'Armour and fittings','03':'Textiles','04':'Sabre'}[key]
        o['review_group']=o.name
        o.matrix_parent_inverse=rig.matrix_world.inverted()
        world=o.matrix_world.copy();o.parent=rig;o.matrix_world=world
        mod=o.modifiers.new('Anatomical deformation','ARMATURE');mod.object=rig;mod.use_vertex_groups=True;mod.show_viewport=False
        merged.append(o)
    # Remove unused imported atlas materials and images from the animation copy.
    bpy.ops.outliner.orphans_purge(do_local_ids=True,do_linked_ids=True,do_recursive=True)
    bpy.context.view_layer.update()
    for o in merged:
        assert all(v.groups for v in o.data.vertices),o.name
    print('Rig:',len(rest),'bones;',len(merged),'skinned layer meshes')
    bpy.ops.wm.save_as_mainfile(filepath=str(rig_path),compress=True)
# CACHE_RIG_END
bpy.context.preferences.filepaths.save_version=0
scene.render.fps=30
rest={b.name:b.matrix_local.copy() for b in rig.data.bones}
heads={b.name:b.head_local.copy() for b in rig.data.bones}
tails={b.name:b.tail_local.copy() for b in rig.data.bones}
lengths={b.name:b.length for b in rig.data.bones}
for o in merged:
    for mod in o.modifiers:mod.show_viewport=False
def Q(axis,angle):return Quaternion(axis,angle)
def rot(x=0,y=0,z=0):return Euler((x,y,z),'XYZ').to_quaternion()
def matrix(name,head,q):
    return Matrix.Translation(head)@q.to_matrix().to_4x4()@rest[name].to_quaternion().to_matrix().to_4x4()
def setworld(name,head,q):
    rig.pose.bones[name].matrix=matrix(name,V(head),q)
def update():bpy.context.view_layer.update()
def direction_q(name,d,base=None):
    base=base or Quaternion()
    original=base@(tails[name]-heads[name])
    return original.normalized().rotation_difference(V(d).normalized())@base
def segment(name,a,b,base=None):
    setworld(name,a,direction_q(name,V(b)-V(a),base))
def head(name):return rig.pose.bones[name].head.copy()
def posed_q(name):return rig.pose.bones[name].matrix.to_quaternion()@rest[name].to_quaternion().inverted()
def solve(a,goal,l1,l2,pole):
    a,goal,pole=V(a),V(goal),V(pole)
    d=goal-a;dist=max(.0001,d.length);u=d/dist
    clamped=min(l1+l2-.001,max(abs(l1-l2)+.001,dist))
    proj=(l1*l1-l2*l2+clamped*clamped)/(2*clamped)
    h=sqrt(max(0,l1*l1-proj*proj))
    side=pole-a;side-=u*side.dot(u)
    if side.length<1e-5:side=V((1,0,0))-u*u.x
    return a+u*proj+side.normalized()*h,a+u*clamped
def sample(keys,t):
    if t<=keys[0][0]:return keys[0][1]
    for (a,x),(b,y) in zip(keys,keys[1:]):
        if t<=b:
            u=smoothstep((t-a)/(b-a))
            if isinstance(x,(tuple,list)):return tuple(v+(w-v)*u for v,w in zip(x,y))
            return x+(y-x)*u
    return keys[-1][1]
# Animation values: duration, loop, contact markers, motion profile.
CLIPS=[
 ('idle','Idle',3.2,True,[]),
 ('walk','Laufen',1.14,True,[]),
 ('slash','Säbelhieb',1.05,False,[('impact',.43)]),
 ('double_slash','Säbeldoppelhieb',1.58,False,[('impact_1',.43),('impact_2',.98)]),
 ('dash_slash','Dash + Hieb',1.23,False,[('dash_start',.26),('impact',.59)]),
 ('spin_slash','Drehung + Hieb',1.40,False,[('impact',.76)]),
 ('hit','Treffer erleiden',.70,False,[('hit',.10)]),
 ('hit_ground','Treffer + zu Boden',1.65,False,[('hit',.12),('ground_contact',.80)]),
 ('run','Rennen',.76,True,[]),
 ('backstep','Rückwärtssprung',1.04,False,[('takeoff',.24),('landing',.63)]),
 ('death','Sterben + Auseinanderfallen',2.55,False,[('hit',.12),('collapse',.78),('settle',2.35)])
]
def gait(t,duration,run,side):
    phase=(t/duration+(0 if side=='R' else .5))%1.
    stance=.60 if not run else .48
    stride=.43 if not run else .68
    if phase<stance:
        y=-stride/2+stride*phase/stance;z=0.;pitch=0.
    else:
        u=(phase-stance)/(1-stance);y=stride/2-stride*smoothstep(u)
        z=(.13 if not run else .22)*sin(pi*u);pitch=-.25*sin(2*pi*u)
    return y,z,pitch
# The weapon arc is driven by actual wrist and blade vectors, not by moving a
# free sword. Coordinates: right hand x negative, forward y negative.
def neutral(t):
    a=2*pi*t/3.2
    return dict(pos=(0,0,0),yaw=0,drop=.027+.008*cos(a),lean=.075+.012*sin(a),twist=.032*sin(a),
      wrist=(-.32,-.16,1.04+.012*sin(a)),blade=(-.38,-.65,-.42),
      left=(.32,-.09,1.12-.008*sin(a)),feet={'R':(-.15,-.095,.105,0),'L':(.15,.105,.105,0)},jaw=.05)
def profile(kind,t,duration):
    p=neutral(t)
    if kind in ('walk','run'):
        run=kind=='run';phase=2*pi*t/duration
        p.update(drop=(.08 if run else .045)+(.045 if run else .022)*cos(2*phase),
                 lean=.19 if run else .09,twist=(.20 if run else .13)*sin(phase),
                 wrist=(-.31,-.13+.14*sin(phase),1.08+.035*cos(phase)),
                 blade=(-.32,-.72,-.34),left=(.31,-.13-.19*sin(phase),1.12+.05*cos(phase)))
        for side in ('R','L'):
            y,z,pitch=gait(t,duration,run,side);p['feet'][side]=((-.15 if side=='R' else .15),y,.105+z,pitch)
    elif kind in ('slash','double_slash','dash_slash','spin_slash'):
        # Wind-up, accelerating strike, brief follow-through, deliberate recovery.
        def attack(u,reverse=False):
            hand=sample([(0,(-.32,-.16,1.04)),(.25,(-.49,.04,1.51)),(.39,(-.47,-.15,1.45)),(.51,(.16,-.48,1.24)),(.65,(.39,-.18,1.10)),(1,(-.32,-.16,1.04))],u)
            blade=sample([(0,(-.38,-.65,-.42)),(.25,(-.85,.35,.40)),(.39,(-.65,-.65,.23)),(.51,(.80,-.62,.03)),(.65,(.88,.18,-.25)),(1,(-.38,-.65,-.42))],u)
            if reverse:
                hand=(-hand[0]-.10,hand[1],hand[2]);blade=(-blade[0],blade[1],blade[2])
            return hand,blade
        u=t/duration
        if kind=='double_slash':
            # Link first follow-through into second windup without neutral reset.
            keys=[(0,(-.32,-.16,1.04)),(.21,(-.49,.04,1.50)),(.43,(.18,-.47,1.28)),(.62,(.37,-.10,1.15)),(.79,(.27,.05,1.48)),(.98,(-.39,-.49,1.28)),(1.13,(-.46,-.13,1.08)),(duration,(-.32,-.16,1.04))]
            p['wrist']=sample(keys,t)
            p['blade']=sample([(0,p['blade']),(.21,(-.88,.35,.4)),(.43,(.82,-.6,0)),(.62,(.95,.1,-.15)),(.79,(.83,.38,.35)),(.98,(-.85,-.65,.02)),(1.13,(-.8,.12,-.32)),(duration,(-.38,-.65,-.42))],t)
            p['twist']=sample([(0,0),(.21,-.46),(.43,.58),(.79,.42),(.98,-.6),(duration,0)],t)
        else:
            p['wrist'],p['blade']=attack(u)
            p['twist']=sample([(0,0),(.24,-.48),(.47,.63),(.65,.39),(1,0)],u)
        p['drop']=sample([(0,.03),(.24,.13),(.47,.11),(.65,.07),(1,.03)],u)
        p['lean']=sample([(0,.08),(.24,-.04),(.48,.25),(.7,.14),(1,.08)],u)
        p['left']=sample([(0,(.32,-.09,1.12)),(.3,(.40,-.22,1.31)),(.52,(.43,.16,1.18)),(1,(.32,-.09,1.12))],u)
        p['feet']['R']=(-.17,sample([(0,-.095),(.24,-.095),(.48,-.35),(1,-.18)],u),.105+.065*sin(pi*min(1,max(0,(u-.24)/.24))),0)
        if kind=='dash_slash':
            p['pos']=(0,sample([(0,0),(.24,.05),(.58,-1.34),(.82,-1.48),(1,-1.48)],u),0)
            p['lean']+=.22*sin(pi*u);p['drop']+=.06*sin(pi*u)
            p['feet']['L']=(.16,sample([(0,.10),(.25,.23),(.50,.40),(.76,-.07),(1,.10)],u),.105+.12*sin(pi*min(1,max(0,(u-.48)/.28))),0)
        if kind=='spin_slash':
            p['yaw']=sample([(0,0),(.23,-.52),(.75,2*pi),(1,2*pi)],u)
            p['wrist']=sample([(0,(-.32,-.16,1.04)),(.30,(-.49,.02,1.38)),(.60,(-.52,-.14,1.20)),(.77,(-.46,-.17,1.18)),(1,(-.32,-.16,1.04))],u)
            p['blade']=sample([(0,p['blade']),(.30,(-.9,.2,.3)),(.60,(-1,-.2,.03)),(.77,(-.88,-.4,-.14)),(1,(-.38,-.65,-.42))],u)
            p['feet']['R']=(-.16,-.13,.105,0)
            p['feet']['L']=(.16,.11,.105+.11*sin(pi*u),0)
    elif kind=='hit':
        u=t/duration
        p['pos']=(0,sample([(0,0),(.17,.14),(.48,.21),(1,.14)],u),0)
        p['lean']=sample([(0,.075),(.17,-.37),(.43,.19),(1,.075)],u)
        p['twist']=sample([(0,0),(.2,-.25),(.5,.16),(1,0)],u)
        p['drop']=sample([(0,.03),(.20,.11),(.60,.075),(1,.03)],u);p['jaw']=.32*sin(pi*u)
        p['wrist']=sample([(0,p['wrist']),(.2,(-.48,.06,1.24)),(1,p['wrist'])],u)
    elif kind in ('hit_ground','death'):
        u=t/duration if kind=='hit_ground' else min(1,t/1.05)
        p['pos']=(0,sample([(0,0),(.18,.15),(.55,.45),(1,.60)],u),0)
        p['drop']=sample([(0,.03),(.16,.05),(.46,.29),(.72,.72),(1,.78)],u)
        p['lean']=sample([(0,.075),(.16,-.40),(.46,-.75),(.75,-1.23),(1,-1.48)],u)
        p['twist']=sample([(0,0),(.20,-.26),(.60,-.33),(1,-.20)],u)
        p['wrist']=sample([(0,p['wrist']),(.25,(-.49,.01,1.3)),(.63,(-.56,.19,.88)),(1,(-.42,.34,.66))],u)
        p['left']=sample([(0,p['left']),(.25,(.45,-.18,1.32)),(.7,(.52,.23,.7)),(1,(.4,.36,.66))],u)
        p['blade']=sample([(0,p['blade']),(.32,(-.8,.2,.3)),(1,(-.8,.1,-.04))],u)
        p['feet']={'R':(-.17,-.35,.105,0),'L':(.17,-.12,.105,0)};p['jaw']=.2*sin(pi*u)
    elif kind=='backstep':
        u=t/duration
        p['pos']=(0,sample([(0,0),(.23,-.035),(.62,.67),(1,.74)],u),.22*sin(pi*max(0,min(1,(u-.23)/.40))))
        p['drop']=sample([(0,.03),(.22,.19),(.40,.02),(.64,.19),(1,.03)],u)
        p['lean']=sample([(0,.075),(.22,.18),(.48,-.17),(.67,.14),(1,.075)],u)
        p['wrist']=sample([(0,p['wrist']),(.45,(-.35,-.28,1.22)),(1,p['wrist'])],u)
        p['feet']['R']=(-.16,-.10,.105+.09*sin(pi*u),0);p['feet']['L']=(.16,.09,.105+.06*sin(pi*u),0)
    return p
# Evaluate body in armature/world coordinates. Two-bone analytic IK uses a
# forward knee pole and separate elbow pole. Poses are baked for browser export.
def body(kind,t,duration):
    p=profile(kind,t,duration)
    for b in rig.pose.bones:b.matrix_basis.identity()
    yaw=Q((0,0,1),p['yaw']);pos=V(p['pos'])
    def transform(v):return pos+yaw@V(v)
    setworld('root',pos,yaw);update()
    pelvisq=yaw@rot(p['lean']*.34,0,p['twist']*-.28)
    pelvis=transform((.009*sin(t*4),0,.94-p['drop']))
    setworld('pelvis',pelvis,pelvisq);update()
    for name,frac in [('spine.01',.24),('spine.02',.58),('chest',1.)]:
        q=yaw@rot(p['lean']*frac,0,p['twist']*frac)
        setworld(name,head(name),q);update()
    for name,frac in [('neck',.55),('head',.30)]:
        setworld(name,head(name),yaw@rot(p['lean']*frac,.03*sin(t*3),p['twist']*.26));update()
    rig.pose.bones['jaw'].rotation_quaternion=Q((1,0,0),p['jaw'])
    # feet in ground space, independently of torso lean
    for side in ('R','L'):
        thigh='thigh.'+side;shin='shin.'+side;foot='foot.'+side
        x,y,z,pitch=p['feet'][side];a=head(thigh)
        goal=transform((x,y,z));pole=transform((x,-.75,.48))
        k,e=solve(a,goal,lengths[thigh],lengths[shin],pole)
        segment(thigh,a,k,yaw);update();segment(shin,k,e,yaw);update()
        setworld(foot,e,yaw@rot(pitch,0,0));update()
        setworld('toe.'+side,head('toe.'+side),yaw@rot(max(0,-pitch*.5),0,0));update()
    # arms follow chest; IK with outward/back elbow pole. Keep wrist orientation
    # matched to the blade so the weapon remains parented to the right hand.
    for side,goal in [('R',p['wrist']),('L',p['left'])]:
        sig=-1 if side=='R' else 1
        scap='scapula.'+side;upper='upper_arm.'+side;fore='forearm.'+side;hand='hand.'+side
        setworld(scap,head(scap),yaw@rot(p['lean']*.65,0,p['twist']*.76));update()
        a=head(upper)
        target=transform((goal[0],goal[1],goal[2]-p['drop']*.60))
        if kind in ('hit_ground','death'):
            # Grounded upper body falls rearward, arms remain with shoulder.
            target=a+yaw@V((sig*.32,.20,-.14))
        pole=transform((sig*.70,.22,1.13-p['drop']))
        e,w=solve(a,target,lengths[upper],lengths[fore],pole)
        segment(upper,a,e,yaw);update();segment(fore,e,w,yaw);update()
        if side=='R':
            base=yaw
            original=base@(tails['weapon']-heads['weapon'])
            desired=yaw@V(p['blade']).normalized()
            q=original.normalized().rotation_difference(desired)@base
            setworld(hand,w,q)
        else:setworld(hand,w,direction_q(hand,w-e,yaw))
        # Local finger curl; finger bone axes are prepared in the V4 model.
        for digit in range(5):
            for j in range(2 if digit==0 else 3):
                n='finger.%d.%d.%s'%(digit,j,side)
                rig.pose.bones[n].rotation_quaternion=Q((1,0,0),(.22 if side=='R' else .10)*(1+j*.35))
        rig.pose.bones['radius.roll.'+side].rotation_quaternion=Q((0,1,0),.09*sin(t*6)*sig)
        update()
    return p
# Damped position-based secondary motion, in world space with capsule collision.
cloth_names=[n for n in rest if n.startswith(('cape.','skirt.','hood.tail.','weapon.ribbon'))]
cloth_names.sort(key=lambda n:(n.count('.'),n))
def closest(p,a,b):
    d=b-a;return a+d*max(0,min(1,(p-a).dot(d)/max(d.length_squared,1e-9)))
def project_capsule(p,a,b,r):
    c=closest(p,a,b);v=p-c
    if v.length<r:
        if v.length<1e-6:v=V((0,1,0))
        return c+v.normalized()*r
    return p
class Cloth:
    def __init__(self):self.state={}
    def step(self,dt=1/30):
        capsules=[(head('pelvis'),head('chest'),.185),(head('chest'),head('neck'),.16),
          (head('thigh.R'),head('shin.R'),.074),(head('thigh.L'),head('shin.L'),.074),
          (head('shin.R'),head('foot.R'),.065),(head('shin.L'),head('foot.L'),.065),
          (head('upper_arm.R'),head('forearm.R'),.065),(head('upper_arm.L'),head('forearm.L'),.065)]
        for n in cloth_names:
            b=rig.pose.bones[n];a=b.head.copy();goal=b.tail.copy();L=lengths[n]
            if n not in self.state:self.state[n]=(goal.copy(),V((0,0,0)))
            p,v=self.state[n]
            # Inertial spring: cloth lags moving attachment points and settles.
            for j in range(4):
                h=dt/4
                v+=(goal-p)*(54 if n.endswith('.tip') else 76)*h+V((0,0,-1.3))*h
                v*=math.exp(-8*h);p+=v*h
                for it in range(3):
                    d=p-a
                    if d.length<1e-7:d=goal-a
                    # Restrict reversal so cloth cannot wrap through its own attachment.
                    if d.normalized().dot((goal-a).normalized())<.38:d=d.normalized()+(goal-a).normalized()*.9
                    p=a+d.normalized()*L
                    for x,y,r in capsules:p=project_capsule(p,x,y,r)
                    p.z=max(.028,p.z)
                d=p-a
                if d.length>1e-7:p=a+d.normalized()*L
            self.state[n]=(p.copy(),v.copy())
            segment(n,a,p,posed_q(n));update()
# Death separates rigid anatomical groups with deterministic ballistic motion.
# Lower legs, arms, skull, ribs and gear follow the main pieces, then settle.
death_roots=['head','chest','spine.02','spine.01','pelvis','upper_arm.R','upper_arm.L','forearm.R','forearm.L','hand.R','hand.L','thigh.R','thigh.L','shin.R','shin.L','foot.R','foot.L','weapon']
def death_setup():
    rng=random.Random(938)
    data={}
    for n in death_roots:
        mat=rig.pose.bones[n].matrix.copy()
        q=mat.to_quaternion()
        # horizontal spread and a final rotation. Pose origin stays above floor.
        vel=V((rng.uniform(-.45,.45),rng.uniform(-.36,.40),0))
        if n=='weapon':vel=V((-.62,.22,0))
        axis=V((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))).normalized()
        data[n]=(mat,vel,axis,rng.uniform(.8,2.4))
    return data
def scatter(t,data):
    u=max(0,t-.86)
    for n in death_roots:
        mat,vel,axis,angle=data[n];p=mat.translation.copy()
        q=Q(axis,angle*smoothstep(u/.68))@mat.to_quaternion()
        p+=vel*(1-math.exp(-3*u))
        p.z=max(.08 if n=='head' else .045,p.z-3.1*u*u)
        rig.pose.bones[n].matrix=Matrix.Translation(p)@q.to_matrix().to_4x4();update()
# Bake keyframes on each pose bone; all clips independent and loop boundaries
# match. NLA tracks export separately to named GLB animations.
rig.animation_data_create()
manifest={'stage':'animation-review','modelRevision':4,'revision':1,'fps':30,'modelSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'cloth':'damped spring-bone solver with capsule proxies; baked at 30 Hz','clips':[],'rigBones':len(rest),'skinnedMeshes':len(merged)}
# Cache actual sampled transforms independently for each clip. Hash the shared
# solver and only the applicable profile branch; changing a slash does not
# require recomputing idle, gait, hit or death. Cache misses rebuild normally.
def clip_fingerprint(kind,duration,loop):
    tree=ast.parse(source_text)
    names={'neutral','gait','sample','profile'}
    profile_node=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='profile')
    branch=next(n for n in profile_node.body if isinstance(n,ast.If))
    branch_index={'walk':0,'run':0,'slash':1,'double_slash':1,'dash_slash':1,'spin_slash':1,
                  'hit':2,'hit_ground':3,'death':3,'backstep':4}.get(kind,-1)
    selected=[]
    for i in range(5):
        if i==branch_index:
            selected=[ast.dump(branch.test,include_attributes=False)]+[ast.dump(n,include_attributes=False) for n in branch.body]
            break
        if not branch.orelse or not isinstance(branch.orelse[0],ast.If):break
        branch=branch.orelse[0]
    common=[ast.dump(n,include_attributes=False) for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ('neutral','gait','sample')]
    common+= [ast.dump(n,include_attributes=False) for n in profile_node.body if not isinstance(n,ast.If)]
    solver=source_text.split('# Evaluate body in armature/world coordinates.')[1].split('# Bake keyframes on each pose bone;')[0]
    helpers=source_text.split('def Q(axis,angle):')[1].split('# Animation values:')[0]
    # Hash sampling implementation and rig too. Manual version bump is not needed.
    bake=source_text.split('actions=[]')[1].split('for action in actions:')[0]
    return hashlib.sha256(json.dumps([rig_key,kind,duration,loop,selected,common,solver,helpers,bake],sort_keys=True).encode()).hexdigest()[:24]
actions=[]
deform_names=[b.name for b in rig.pose.bones if not b.name.startswith('CTRL.')]
for kind,label,duration,loop,events in CLIPS:
    started=time.monotonic()
    action=bpy.data.actions.new(kind);action.use_fake_user=True
    count=round(duration*30)+1
    key=clip_fingerprint(kind,duration,loop)
    path=cache/('clip-'+kind+'-'+key+'.json.gz')
    if path.exists():
        print('CACHE HIT clip',kind,flush=True)
        samples=json.loads(gzip.decompress(path.read_bytes()))
        assert set(samples)==set(deform_names) and all(len(v)==count for v in samples.values())
    else:
        print('CACHE MISS clip',kind,flush=True)
        cloth=Cloth();death_data=None;first={};previous={}
        samples={name:[] for name in deform_names}
        # No action is active during sampling, so no F-curve evaluation or insertion
        # on each frame. Pose evaluation only, then bulk-write curves once.
        rig.animation_data.action=None
        if loop:
            for i in range(count):
                body(kind,i/(count-1)*duration,duration);cloth.step()
        for f in range(count):
            t=f/(count-1)*duration
            if kind=='death' and t>=.86:
                if death_data is None:body(kind,.86,duration);cloth.step();death_data=death_setup()
                body(kind,.86,duration);scatter(t,death_data);cloth.step()
            else:body(kind,t,duration);cloth.step()
            for name in deform_names:
                b=rig.pose.bones[name]
                if loop and f==count-1:
                    b.location,b.rotation_quaternion,b.scale=first[name]
                elif f==0:first[name]=(b.location.copy(),b.rotation_quaternion.copy(),b.scale.copy())
                q=b.rotation_quaternion.copy()
                if name in previous and q.dot(previous[name])<0:q=Quaternion(tuple(-v for v in q))
                previous[name]=q.copy()
                samples[name].append(list(b.location)+list(q)+list(b.scale))
            if f%15==0:print('SAMPLE',kind,f+1,'/',count,flush=True)
        path.write_bytes(gzip.compress(json.dumps(samples,separators=(',',':'),allow_nan=False).encode(),compresslevel=5,mtime=0))
    # Blender 4.3 uses legacy action curves. Allocate points in bulk to avoid
    # millions of individual insertions and repeated dependency graph updates.
    for name in deform_names:
        frames=samples[name];bone=rig.pose.bones[name]
        for prop,offset,width in [('location',0,3),('rotation_quaternion',3,4),('scale',7,3)]:
            data_path=bone.path_from_id(prop)
            for axis in range(width):
                fc=action.fcurves.new(data_path,index=axis,action_group=name)
                fc.keyframe_points.add(count)
                coords=[v for i,row in enumerate(frames) for v in (float(i+1),row[offset+axis])]
                fc.keyframe_points.foreach_set('co',coords)
                for k in fc.keyframe_points:k.interpolation='LINEAR'
                fc.update()
    for name,sec in events:action.pose_markers.new(name).frame=round(sec*30)+1
    actions.append(action)
    manifest['clips'].append({'id':kind,'label':label,'duration':(count-1)/30,'loop':loop,'frames':count,'events':[{'name':n,'time':v} for n,v in events]})
    print('BAKED',kind,count,'frames',round(time.monotonic()-started,2),'seconds',flush=True)
for action in actions:
    track=rig.animation_data.nla_tracks.new();track.name=action.name
    strip=track.strips.new(action.name,1,action);strip.name=action.name
    track.mute=True
# Keep first clip active in Blender; export NLA tracks from independent strips.
scene.frame_start=1;scene.frame_end=round(CLIPS[0][2]*30)+1
rig.animation_data.action=actions[0]
for o in merged:
    for mod in o.modifiers:mod.show_viewport=True
scene.frame_set(1)
scene['review_stage']='Animation review only; not live gameplay'
scene['cloth_solver']='Damped position-based springs with capsule proxies; no full cloth FEM.'
# Save with compression, never overwrite approved model.
bpy.ops.wm.save_as_mainfile(filepath=str(out/'sabre-animated.blend'),compress=True)
rig.animation_data.action=None
for track in rig.animation_data.nla_tracks:track.mute=False
active(rig)
for o in merged:o.select_set(True)
opts=dict(filepath=str(out/'sabre-animated.glb'),export_format='GLB',use_selection=True,export_animations=True,export_skins=True,export_extras=True,export_frame_range=False,export_force_sampling=True)
props=bpy.ops.export_scene.gltf.get_rna_type().properties
if 'export_animation_mode' in props:opts['export_animation_mode']='NLA_TRACKS'
elif 'export_nla_strips' in props:opts['export_nla_strips']=True
bpy.ops.export_scene.gltf(**opts)
# The browser consumes the lossless gzip copy; retain uncompressed only in CI until validated.
raw=(out/'sabre-animated.glb').read_bytes()
(out/'sabre-animated.glb.gz').write_bytes(gzip.compress(raw,compresslevel=6,mtime=0))
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
(out/'ANATOMY-LICENSE.txt').write_bytes((src.parent/'ANATOMY-LICENSE.txt').read_bytes())
print('ANIMATION EXPORT',len(raw),len(manifest['clips']),flush=True)
