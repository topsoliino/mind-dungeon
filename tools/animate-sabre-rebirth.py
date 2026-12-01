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
rig_code=source_text.split('\n# CACHE_RIG_END\n',1)[0]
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
 ('walk','Laufen',1.14,True,[('right_contact',0),('left_contact',.57)]),
 ('slash','Säbelhieb',1.05,False,[('impact',.43)]),
 ('double_slash','Säbeldoppelhieb',1.58,False,[('impact_1',.43),('impact_2',.98)]),
 ('dash_slash','Dash + Hieb',1.23,False,[('dash_start',.26),('impact',.59)]),
 ('spin_slash','Drehung + Hieb',1.40,False,[('impact',.76)]),
 ('hit','Treffer erleiden',.70,False,[('hit',.10)]),
 ('hit_ground','Treffer + zu Boden',1.65,False,[('hit',.12),('ground_contact',.90)]),
 ('run','Rennen',.76,True,[('right_contact',0),('right_takeoff',.2964),('left_contact',.38),('left_takeoff',.6764)]),
 ('backstep','Rückwärtssprung',1.04,False,[('takeoff',.24),('landing',.63)]),
 ('death','Sterben + Auseinanderfallen',2.55,False,[('hit',.12),('collapse',.78),('settle',2.35)])
]
def sample_dir(keys,t):
    # Spherical interpolation keeps the blade's length and silhouette stable
    # instead of passing through a nearly zero vector on opposing key poses.
    if t<=keys[0][0]:return V(keys[0][1]).normalized()
    for (a,x),(b,y) in zip(keys,keys[1:]):
        if t<=b:
            x,y=V(x).normalized(),V(y).normalized()
            u=smoothstep((t-a)/(b-a))
            return Quaternion().slerp(x.rotation_difference(y),u)@x
    return V(keys[-1][1]).normalized()
def segment_frame(name,a,b,base,normal):
    # Consistent hinge plane prevents bone/armour roll flipping at extension.
    d=(V(b)-V(a)).normalized()
    r=(tails[name]-heads[name]).normalized()
    def basis(v,n):
        n=(V(n)-v*v.dot(V(n))).normalized()
        return Matrix((v,n,v.cross(n))).transposed().to_quaternion()
    q=basis(d,normal)@basis(r,V((1,0,0))).inverted()
    setworld(name,a,q)
def sole_clearance(side,pitch):
    # Rest boot sole extends forward to -0.20 and back to +0.06.
    # Rotate its support points about the ankle, then keep the lowest on floor.
    a=heads['foot.'+side]
    q=rot(pitch,0,0)
    return max(0.,max(- (a+q@(V((a.x,y,.007))-a)).z for y in (-.20,.06)))
def hermite(a,b,ma,mb,u):
    return (2*u**3-3*u*u+1)*a+(u**3-2*u*u+u)*ma+(-2*u**3+3*u*u)*b+(u**3-u*u)*mb
def gait(t,duration,run,side):
    phase=(t/duration+(0 if side=='R' else .5))%1.
    stance=.39 if run else .62
    # Longer posterior excursion than anterior reach: land beneath the
    # advancing torso, then continue extending behind the hip.
    front=-.355 if run else -.25
    rear=.435 if run else .285
    if phase<stance:
        u=phase/stance
        y=front+(rear-front)*u
        pitch=sample([(0,-.15 if run else -.12),(.18,0),(.55,0),(.78,.20),(1,.50 if run else .30)],u)
        z=0.0
    else:
        u=(phase-stance)/(1-stance)
        # Keep extending rearward just after toe-off, then pull the knee
        # through. The ankle follows an asymmetric recovery arc.
        v=(rear-front)*(1-stance)/stance
        y=hermite(rear,front,v,v,u) if run else hermite(rear,front,v*.68,v*.66,u)
        z=(.29 if run else .125)*sin(pi*u)**(2 if run else 1.55)*(1.12-.24*u)
        pitch=sample([(0,.50 if run else .30),(.24,.65 if run else .36),(.55,.12),(.83,-.22),(1,-.15 if run else -.12)],u)
    return y,z,pitch
def gait_flight(t,duration):
    ph=(t/duration)% .5
    if ph<=.39:return 0.
    u=(ph-.39)/.11
    return .075*sin(pi*u)**2
# Two authored axes define the weapon orientation; no arbitrary shortest-arc
# roll. The cutting edge has a consistent azimuth, with explicit wrist roll.
def blade_orientation(direction,roll):
    d=V(direction).normalized()
    original=(tails['weapon']-heads['weapon']).normalized()
    def frame(v,angle):
        edge=v.cross(V((0,0,1)))
        if edge.length<1e-5:edge=v.cross(V((0,1,0)))
        edge=Q(v,angle)@edge.normalized()
        return Matrix((edge,v,edge.cross(v))).transposed().to_quaternion()
    return frame(d,roll)@frame(original,0).inverted()
def neutral(t):
    a=2*pi*t/3.2
    return dict(pos=(0,0,0),yaw=0,drop=.047+.012*cos(a),lean=.115+.018*sin(a),
      twist=.045*sin(a),hip_yaw=-.025*sin(a),hip_roll=.015*sin(a),hip_pitch=.04,
      shift=(.024*sin(a),.012,0),shoulder_yaw=.048*sin(a),shoulder_roll=.018*cos(a),
      wrist=(-.40,-.12,1.015+.018*sin(a)),blade=(-.44,-.54,-.54),blade_roll=.07,
      left=(.39,.025,1.045-.014*sin(a)),feet={'R':(-.17,-.16,.105,0),'L':(.17,.14,.105,0)},jaw=.04,
      locomotion=False,arm_swing=0.,phase=0.)
def profile(kind,t,duration):
    p=neutral(t if kind=='idle' else 0)
    if kind in ('walk','run'):
        run=kind=='run';phase=2*pi*t/duration
        ph=(t/duration)%.5
        # At contact the pelvis absorbs the load; extension drives the next
        # step. True unsupported flight in the run (22% of the stride cycle).
        # Run uses one continuous pelvis height curve; no independent root
        # pulse on the last 2-3 flight frames before each contact.
        flight=0.
        support=1 if (t/duration)%1<.5 else -1
        compress=sin(pi*min(1,ph/(.39 if run else .5)))**(2 if run else 1.65)
        swing=cos(phase-.22)
        p.update(pos=(0,0,flight),drop=(.055 if run else .031)+(.069 if run else .035)*compress,
                 lean=(.37 if run else .115)+(.042 if run else .020)*sin(2*phase-.4),
                 twist=(.24 if run else .155)*swing,hip_yaw=-(.22 if run else .13)*swing,
                 hip_roll=(.065 if run else .045)*sin(phase),hip_pitch=.12 if run else .045,
                 shift=((-.035 if run else -.040)*cos(phase-.9),-.075 if run else -.018,0),
                 shoulder_yaw=(.25 if run else .15)*cos(phase-.32),
                 shoulder_roll=-(.075 if run else .045)*sin(phase-.24),
                 locomotion=True,arm_swing=.91 if run else .50,phase=phase,
                 blade=(-.45,-.53,-.54) if not run else (-.50,.08,-.78),
                 blade_roll=.10+.09*sin(phase-.35))
        if run:
            # Equal 12-frame steps. Lowest pelvis shortly after contact,
            # highest near push-off, descending through the next contact.
            # The vertical trajectory is periodic and continuously differentiable.
            p['drop']=.091+.031*cos(4*pi*(t/duration-.115))
        for side in ('R','L'):
            y,z,pitch=gait(t,duration,run,side);p['feet'][side]=((-.135 if side=='R' else .135),y,.105+z,pitch)
    elif kind in ('slash','double_slash','dash_slash','spin_slash'):
        u=t/duration
        # Each tuple is a distinct pose, with more time on anticipation than
        # on the cutting arc. The hips lead, shoulders lag, hands follow.
        if kind=='slash':
            k=[(0,p['wrist']),( .17,(-.37,.015,1.12)),(.28,(-.53,.14,1.45)),(.35,(-.53,-.11,1.43)),(.43,(-.10,-.62,1.25)),(.51,(.30,-.46,1.07)),(.66,(.39,-.14,1.03)),(duration,p['wrist'])]
            d=[(0,p['blade']),(.17,(-.65,.18,-.34)),(.28,(-.82,.38,.28)),(.35,(-.77,-.61,.18)),(.395,(-.05,-1,.04)),(.43,(.68,-.73,-.12)),(.52,(.94,-.06,-.22)),(.66,(.75,.13,-.39)),(duration,p['blade'])]
            hip=[(0,0),(.20,-.35),(.28,-.48),(.38,.34),(.48,.57),(.67,.28),(duration,0)]
            chest=[(0,0),(.24,-.43),(.32,-.61),(.43,.54),(.54,.67),(.72,.30),(duration,0)]
            shifts=[(0,(0,.02,0)),(.30,(-.11,.15,0)),(.43,(.035,-.19,0)),(.56,(.10,-.18,0)),(duration,(0,.02,0))]
            drops=[(0,.035),(.30,.16),(.41,.075),(.56,.115),(duration,.035)]
            rolls=[(0,.10),(.30,-.35),(.36,-.22),(.43,.32),(.55,.48),(duration,.10)]
        elif kind=='double_slash':
            k=[(0,p['wrist']),(.28,(-.49,.06,1.46)),(.36,(-.46,-.07,1.44)),(.43,(-.03,-.56,1.25)),(.54,(.37,-.40,1.08)),(.68,(.41,-.09,1.20)),(.83,(.31,.03,1.42)),(.90,(.26,-.08,1.40)),(.98,(-.46,-.53,1.22)),(1.12,(-.47,-.15,1.03)),(duration,p['wrist'])]
            d=[(0,p['blade']),(.28,(-.83,.39,.33)),(.36,(-.72,-.70,.15)),(.395,(0,-1,.06)),(.43,(.65,-.76,.02)),(.54,(.94,.08,-.18)),(.68,(.97,.12,.02)),(.83,(.86,.34,.31)),(.93,(.71,-.70,.18)),(.955,(0,-1,.10)),(.98,(-.84,-.64,.02)),(1.12,(-.82,.10,-.30)),(duration,p['blade'])]
            hip=[(0,0),(.28,-.48),(.40,.42),(.53,.58),(.76,.38),(.88,-.25),(1.04,-.58),(duration,0)]
            chest=[(0,0),(.32,-.58),(.43,.48),(.56,.70),(.87,.57),(.98,-.53),(1.13,-.66),(duration,0)]
            shifts=[(0,(0,.02,0)),(.28,(-.075,.12,0)),(.45,(.085,-.18,0)),(.80,(.11,.065,0)),(1.02,(-.095,-.17,0)),(duration,(0,.02,0))]
            drops=[(0,.035),(.28,.155),(.43,.07),(.81,.145),(.98,.075),(1.12,.12),(duration,.035)]
            rolls=[(0,.1),(.30,-.35),(.43,.32),(.59,.48),(.86,.66),(.98,-.32),(1.12,-.45),(duration,.10)]
        elif kind=='dash_slash':
            k=[(0,p['wrist']),(.24,(-.43,.04,1.40)),(.42,(-.49,-.02,1.36)),(.53,(-.46,-.18,1.33)),(.59,(-.04,-.62,1.20)),(.71,(.35,-.38,1.06)),(duration,p['wrist'])]
            d=[(0,p['blade']),(.24,(-.8,.33,.32)),(.46,(-.86,-.25,.25)),(.53,(-.78,-.60,.15)),(.56,(0,-1,.08)),(.59,(.72,-.69,.02)),(.71,(.9,.13,-.24)),(duration,p['blade'])]
            hip=[(0,0),(.24,-.38),(.45,-.22),(.55,.33),(.67,.55),(duration,0)]
            chest=[(0,0),(.25,-.46),(.49,-.35),(.59,.46),(.73,.65),(duration,0)]
            shifts=[(0,(0,.02,0)),(.24,(-.05,.08,0)),(.50,(0,-.11,0)),(.65,(.06,-.16,0)),(duration,(0,.02,0))]
            drops=[(0,.035),(.24,.205),(.44,.07),(.61,.12),(.76,.19),(duration,.035)]
            rolls=[(0,.1),(.24,-.4),(.53,-.24),(.59,.32),(.76,.48),(duration,.1)]
            p['pos']=(0,sample([(0,0),(.24,.045),(.40,-.48),(.60,-1.35),(.76,-1.50),(duration,-1.50)],t),
                      .125*sin(pi*max(0,min(1,(t-.26)/.34)))**1.2)
            p['lean']=sample([(0,.10),(.24,.31),(.43,.49),(.61,.35),(.80,.17),(duration,.10)],t)
        else:
            k=[(0,p['wrist']),(.28,(-.48,.085,1.37)),(.48,(-.56,-.11,1.27)),(.69,(-.62,-.22,1.19)),(.76,(-.63,-.34,1.20)),(.92,(-.47,-.05,1.10)),(duration,p['wrist'])]
            d=[(0,p['blade']),(.28,(-.84,.32,.28)),(.48,(-.97,-.13,.12)),(.76,(-.94,-.35,.04)),(.92,(-.82,.12,-.23)),(duration,p['blade'])]
            hip=[(0,0),(.24,-.36),(.40,.18),(.73,.42),(.98,-.14),(duration,0)]
            chest=[(0,0),(.28,-.49),(.45,.06),(.76,.58),(.99,.22),(duration,0)]
            shifts=[(0,(0,.02,0)),(.26,(-.065,.07,0)),(.56,(0,-.065,0)),(.85,(.06,-.07,0)),(duration,(0,.02,0))]
            drops=[(0,.035),(.28,.17),(.49,.075),(.77,.08),(.98,.16),(duration,.035)]
            rolls=[(0,.1),(.28,-.30),(.55,.12),(.76,.37),(.98,.52),(duration,.1)]
            p['yaw']=sample([(0,0),(.25,-.64),(.39,-.30),(.58,1.62),(.76,3.86),(1.05,2*pi),(duration,2*pi)],t)
            p['lean']=sample([(0,.1),(.26,.17),(.6,.22),(.94,.16),(duration,.1)],t)
        p['wrist']=sample(k,t);p['blade']=sample_dir(d,t);p['blade_roll']=sample(rolls,t)
        p['hip_yaw']=sample(hip,t);p['twist']=sample(chest,t);p['shoulder_yaw']=p['twist']*.82
        p['shift']=sample(shifts,t);p['drop']=sample(drops,t)
        p['hip_roll']=-p['shift'][0]*.85;p['hip_pitch']=.07+.45*p['drop']
        if kind in ('slash','double_slash'):
            p['lean']=sample([(0,.10),(.28,.17),(.44,.29),(.68,.16),(duration,.10)],t)
        p['left']=sample([(0,p['left']),(.22,(.45,-.10,1.19)),(.42,(.55,.19,1.09)),(.63,(.49,.14,1.03)),(.82,(.43,.015,1.10)),(1,p['left'])],u)
        # Plant feet during loading, then visibly step through the strike.
        right_y=sample([(0,-.16),(.25,-.16),(.43,-.40),(.67,-.40),(1,-.16)],u)
        right_lift=.09*sin(pi*max(0,min(1,(u-.25)/.18)))+.065*sin(pi*max(0,min(1,(u-.70)/.30)))
        p['feet']['R']=(-.19,right_y,.105+right_lift,-.10*sin(pi*max(0,min(1,(u-.25)/.18))))
        p['feet']['L']=(.18,sample([(0,.14),(.38,.14),(.73,.26),(1,.14)],u),.105+.065*sin(pi*max(0,min(1,(u-.48)/.25))),0)
        if kind=='dash_slash':
            p['feet']['R']=(-.16,sample([(0,-.13),(.24,.15),(.47,-.40),(.68,-.37),(duration,-.13)],t),.105+.18*sin(pi*max(0,min(1,(t-.26)/.36))),0)
            p['feet']['L']=(.16,sample([(0,.13),(.24,.27),(.51,.43),(.78,-.03),(duration,.13)],t),.105+.15*sin(pi*max(0,min(1,(t-.43)/.38))),0)
        if kind=='spin_slash':
            # Pivot near the loaded right foot, the other leg steps around.
            pivot=V((-.15,-.09,.105))
            fixed=Q((0,0,1),-p['yaw'])@pivot
            rel=V((-.17,-.16,.105)).lerp(fixed,smoothstep(u/.20)*(1-smoothstep((u-.77)/.23)))
            p['feet']['R']=(rel.x,rel.y,.105,0)
            p['feet']['L']=(.20,sample([(0,.14),(.3,.24),(.65,-.25),(1,.14)],u),.105+.17*sin(pi*max(0,min(1,(u-.20)/.65))),0)
    elif kind=='hit':
        u=t/duration
        p['pos']=(0,sample([(0,0),(.12,.14),(.35,.27),(1,.22)],u),0)
        p['lean']=sample([(0,.1),(.13,-.51),(.30,.12),(.46,.26),(.72,.10),(1,.10)],u)
        p['twist']=sample([(0,0),(.19,-.38),(.52,.20),(1,0)],u)
        p['hip_yaw']=p['twist']*.55;p['shoulder_yaw']=p['twist']*.95
        p['drop']=sample([(0,.035),(.16,.095),(.36,.18),(.56,.105),(1,.035)],u);p['jaw']=.32*sin(pi*u)
        p['shift']=sample([(0,(0,.02,0)),(.21,(-.05,.12,0)),(.5,(.025,-.04,0)),(1,(0,.02,0))],u)
        p['wrist']=sample([(0,p['wrist']),(.2,(-.47,.07,1.27)),(.48,(-.36,-.25,1.16)),(1,p['wrist'])],u)
        p['blade_roll']=sample([(0,.1),(.20,-.26),(.6,.17),(1,.07)],u)
        p['left']=sample([(0,p['left']),(.16,(.51,-.08,1.22)),(.45,(.45,.12,1.04)),(1,p['left'])],u)
        p['feet']['L']=(.16,sample([(0,.13),(.21,.02),(.48,.30),(1,.14)],u),.105+.09*sin(pi*max(0,min(1,(u-.20)/.30))),0)
    elif kind in ('hit_ground','death'):
        u=t/duration if kind=='hit_ground' else min(1,t/1.05)
        p['pos']=(0,sample([(0,0),(.18,.15),(.55,.45),(1,.60)],u),0)
        p['drop']=sample([(0,.047),(.16,.06),(.36,.24),(.48,.57),(.56,.81),(.64,.775),(.76,.80),(1,.80)],u)
        p['lean']=sample([(0,.115),(.16,-.48),(.34,-.80),(.49,-1.46),(.57,-1.59),(.66,-1.48),(.77,-1.56),(1,-1.56)],u)
        p['twist']=sample([(0,0),(.20,-.26),(.60,-.33),(1,-.20)],u)
        p['hip_yaw']=p['twist']*.48;p['shoulder_yaw']=p['twist']*.9
        p['hip_pitch']=sample([(0,.04),(.2,-.18),(.45,-1.14),(.57,-1.44),(1,-1.43)],u)
        p['shift']=sample([(0,(0,.02,0)),(.40,(-.03,.12,0)),(1,(0,.10,0))],u)
        p['wrist']=sample([(0,p['wrist']),(.25,(-.49,.01,1.3)),(.63,(-.56,.19,.88)),(1,(-.42,.34,.66))],u)
        p['left']=sample([(0,p['left']),(.25,(.45,-.18,1.32)),(.7,(.52,.23,.7)),(1,(.4,.36,.66))],u)
        p['blade']=sample_dir([(0,p['blade']),(.25,(-.8,-.1,.22)),(.50,(-.94,.10,.03)),(1,(-1,.03,-.025))],u)
        p['blade_roll']=sample([(0,.1),(.4,-.48),(1,-.20)],u)
        p['feet']={'R':(-.19,sample([(0,-.16),(.35,-.24),(.58,-.64),(1,-.69)],u),.105,0),'L':(.20,sample([(0,.14),(.38,.18),(.60,-.55),(1,-.65)],u),.105,0)};p['jaw']=.2*sin(pi*u)
    elif kind=='backstep':
        u=t/duration
        air=max(0,min(1,(t-.24)/.39))
        p['pos']=(0,sample([(0,0),(.24,-.055),(.63,.74),(duration,.80)],t),.20*4*air*(1-air))
        p['drop']=sample([(0,.035),(.20,.23),(.27,.025),(.52,.035),(.66,.24),(.80,.105),(duration,.035)],t)
        p['lean']=sample([(0,.1),(.21,.25),(.46,-.18),(.69,.24),(duration,.10)],t)
        p['hip_pitch']=.08+.5*p['drop'];p['shift']=(0,sample([(0,.012),(.20,-.055),(.40,.025),(.63,.045),(.76,-.045),(duration,.012)],t),0)
        p['wrist']=sample([(0,p['wrist']),(.21,(-.35,-.12,1.16)),(.45,(-.35,-.28,1.25)),(.68,(-.32,-.21,1.08)),(duration,p['wrist'])],t)
        p['left']=sample([(0,p['left']),(.21,(.35,.08,1.05)),(.44,(.42,-.25,1.25)),(.68,(.32,-.10,1.1)),(duration,p['left'])],t)
        p['feet']['R']=(-.17,sample([(0,-.16),(.24,-.20),(.43,-.29),(.63,-.21),(duration,-.16)],t),.105+.10*sin(pi*air),0);p['feet']['L']=(.17,sample([(0,.14),(.24,.18),(.42,.37),(.63,.30),(duration,.14)],t),.105+.07*sin(pi*air),0)
    # Blend in/out of exactly the same ready pose for reusable attack and
    # reaction clips. Root motion stays intact (no teleport at the endpoint).
    if kind not in ('idle','walk','run','hit_ground','death'):
        ref=neutral(0)
        blend=min(smoothstep(t/.09),smoothstep((duration-t)/.12))
        for key in ('drop','lean','twist','hip_yaw','hip_roll','hip_pitch','shoulder_yaw','shoulder_roll','blade_roll','jaw'):
            p[key]=ref[key]+(p[key]-ref[key])*blend
        for key in ('shift','wrist','left'):
            p[key]=tuple(V(ref[key]).lerp(V(p[key]),blend))
        p['blade']=sample_dir([(0,ref['blade']),(1,p['blade'])],blend)
        for side in ('R','L'):
            p['feet'][side]=tuple(a+(b-a)*blend for a,b in zip(ref['feet'][side],p['feet'][side]))
    return p
def run_support_at(t,duration):
    # Analytic, continuous support envelope. Do not abruptly drop a foot
    # from the support solver at z=.125; fade with swing height instead.
    p=profile('run',t%duration,duration)
    pelvis=V((0,0,.94-p['drop']))+V(p['shift'])
    q=rot(p['hip_pitch'],p['hip_roll'],p['hip_yaw'])
    terms=[]
    for side in ('R','L'):
        x,y,z,pitch=p['feet'][side]
        hip=pelvis+q@(heads['thigh.'+side]-heads['pelvis'])
        ankle=V((x,y,z+sole_clearance(side,pitch)))
        d=hip-ankle;L=lengths['thigh.'+side]+lengths['shin.'+side]-.006
        allowed=sqrt(max(.01,L*L-d.x*d.x-d.y*d.y))
        value=d.z-allowed
        # Smooth positive part with continuous support weights.
        positive=.5*(value+sqrt(value*value+.003**2))
        terms.append(positive*(1-smoothstep((z-.105)/.14)))
    # Smooth max and bounded response, with no discrete active-foot switch.
    a,b=terms
    return .075*math.tanh((.5*(a+b+sqrt((a-b)**2+.002**2)))/.075)
def run_support_smooth(t,duration):
    # Symmetric circular phase filter: identical at both loop endpoints,
    # no history dependency or lag on the first frame.
    return sum(w*run_support_at(t+i*duration/46,duration) for i,w in zip(range(-2,3),(1,4,6,4,1)))/16
# Evaluate body in armature/world coordinates. Two-bone analytic IK uses a
# forward knee pole and separate elbow pole. Poses are baked for browser export.
def body(kind,t,duration):
    p=profile(kind,t,duration)
    for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
    yaw=Q((0,0,1),p['yaw']);pos=V(p['pos'])
    def transform(v):return pos+yaw@V(v)
    setworld('root',pos,yaw);update()
    pelvisq=yaw@rot(p['hip_pitch'],p['hip_roll'],p['hip_yaw'])
    pelvis=transform(V((0,0,.94-p['drop']))+V(p['shift']))
    # Avoid unreachable support targets: lower the pelvis just enough to
    # preserve leg length and floor contact without flattening the stride.
    if p['locomotion'] and kind!='run':
        correction=0.
        for side in ('R','L'):
            x,y,z,pitch=p['feet'][side]
            if z>.125:continue
            hip=pelvis+pelvisq@(heads['thigh.'+side]-heads['pelvis'])
            ankle=transform((x,y,z+sole_clearance(side,pitch)))
            d=hip-ankle;L=lengths['thigh.'+side]+lengths['shin.'+side]-.006
            allowed=sqrt(max(.01,L*L-d.x*d.x-d.y*d.y))
            correction=max(correction,d.z-allowed)
        pelvis.z-=min(.075,max(0.,correction))
    setworld('pelvis',pelvis,pelvisq);update()
    for name,frac in [('spine.01',.24),('spine.02',.58),('chest',1.)]:
        q=yaw@rot(p['hip_pitch']*(1-frac)+p['lean']*frac,p['hip_roll']*(1-frac)-p['shoulder_roll']*frac,p['hip_yaw']*(1-frac)+p['twist']*frac)
        setworld(name,head(name),q);update()
    for name,frac in [('neck',.55),('head',.30)]:
        ground=(kind in ('hit_ground','death'))
        follow=frac+(1-frac)*smoothstep((-p['lean']-.5)/.9) if ground else frac
        setworld(name,head(name),yaw@rot(p['lean']*follow,.012*sin(p['phase'] if p['locomotion'] else 2*pi*t/duration),p['twist']*.14));update()
    rig.pose.bones['jaw'].rotation_quaternion=Q((1,0,0),p['jaw'])
    # Feet remain grounded during stance; extension from hip to ankle drives
    # propulsion and the planted support leg receives the body's load.
    for side in ('R','L'):
        thigh='thigh.'+side;shin='shin.'+side;foot='foot.'+side
        x,y,z,pitch=p['feet'][side];a=head(thigh)
        goal=transform((x,y,z+sole_clearance(side,pitch)));pole=transform((x*1.04,-.76,.46))
        k,e=solve(a,goal,lengths[thigh],lengths[shin],pole)
        segment_frame(thigh,a,k,yaw,yaw@V((1,0,0)));update();segment_frame(shin,k,e,yaw,yaw@V((1,0,0)));update()
        setworld(foot,e,yaw@rot(pitch,0,(-.055 if side=='R' else .055) if p['locomotion'] else 0));update()
        setworld('toe.'+side,head('toe.'+side),yaw@rot(max(0,-pitch*.5),0,0));update()
    for side,goal in [('R',p['wrist']),('L',p['left'])]:
        sig=-1 if side=='R' else 1
        scap='scapula.'+side;upper='upper_arm.'+side;fore='forearm.'+side;hand='hand.'+side
        # Scapular protraction/retraction is tied to the swing, rather than a
        # hand position floating in root space. The left arm counterbalances.
        swing=(-sig)*p['arm_swing']*cos(p['phase']-.28)
        scapq=yaw@rot(p['lean']*.78+.12*swing,p['shoulder_roll']+sig*.035*sin(p['phase']),p['shoulder_yaw']+sig*.12*swing)
        setworld(scap,head(scap),scapq);update()
        a=head(upper)
        if p['locomotion']:
            # Shoulder is the primary driver. A single sagittal-plane hinge
            # prevents the permanently bent, disconnected V2 forearm pose.
            running=kind=='run'
            angle=swing+(.15 if running else .045)
            abduction=.15 if side=='R' else .075
            upper_dir=yaw@V((sig*abduction,sin(angle),-cos(angle))).normalized()
            e=a+upper_dir*lengths[upper]
            # Nearly straight at the posterior extreme; gentle flexion as
            # momentum reverses and the hand is pulled forward.
            forward=max(0.,-cos(p['phase']-.28)*(-sig))
            if running:forward=smoothstep(forward)
            bend=(.10 if running else .12)+(.19 if running else .16)*forward
            delayed=.032*sin(p['phase']-.52)*(-sig)
            fore_angle=angle-bend+delayed
            fore_dir=yaw@V((sig*abduction*.82,sin(fore_angle),-cos(fore_angle))).normalized()
            w=e+fore_dir*lengths[fore]
            segment(upper,a,e,yaw);update();segment(fore,e,w,yaw);update()
        else:
            target=transform((goal[0],goal[1],goal[2]-p['drop']*.60))
            if kind in ('hit_ground','death'):
                u=t/duration if kind=='hit_ground' else min(1,t/1.05)
                brace=smoothstep((u-.35)/.42)
                target=target.lerp(V((a.x+sig*.37,a.y+.15,max(.085,a.z-.13))),brace)
            # Avoid flared elbows and excessively folded forearms. Restrict
            # the minimum reach and place the bend pole down/back/outward.
            ray=target-a
            min_reach=(lengths[upper]+lengths[fore])*(.76 if kind in ('idle','hit','backstep') else .61)
            if ray.length<min_reach:
                ray=ray.normalized() if ray.length>1e-6 else yaw@V((sig*.14,0,-1))
                target=a+ray*min_reach
            pole=a+yaw@V((sig*.16,.23,-.38))
            e,w=solve(a,target,lengths[upper],lengths[fore],pole)
            segment(upper,a,e,yaw);update();segment(fore,e,w,yaw);update()
        # The unrotated wrist follows the forearm's rest-relative orientation.
        # Add blade aiming only inside a bounded wrist range, keeping the
        # hand/grip rigidly attached and avoiding extreme wrist kinks.
        natural=posed_q(fore)
        if side=='R':
            desired=V(p['blade'])
            if p['locomotion']:
                desired=rot(.58*swing,0,.11*swing)@desired
            aim=yaw@blade_orientation(desired,p['blade_roll'])
            if natural.dot(aim)<0:aim=Quaternion(tuple(-v for v in aim))
            # Forearm pronation/supination handles axial roll, leaving wrist
            # flexion to the hand joint. The sword remains rigid to the palm.
            axis=(w-e).normalized()
            delta=aim@natural.inverted()
            axial=V((delta.x,delta.y,delta.z)).dot(axis)
            twist=2*math.atan2(axial,delta.w)
            twist=(twist+pi)%(2*pi)-pi
            twist=max(-.90,min(.90,twist))
            natural=Q(axis,twist)@natural
            setworld(fore,e,natural);update()
            if natural.dot(aim)<0:aim=Quaternion(tuple(-v for v in aim))
            angle=natural.rotation_difference(aim).angle
            limit=math.radians(34 if p['locomotion'] else 70)
            q=natural.slerp(aim,min(1.,limit/max(angle,1e-6)))
            # Test the curved blade against a torso capsule. Choose a small
            # outward wrist adjustment only if it improves clearance.
            if kind not in ('hit_ground','death','run'):
                grip=heads['weapon'];d=(tails['weapon']-grip).normalized();edge=d.cross(V((0,0,1))).normalized()
                pts=[grip+d*(.105+.69*i/7)+edge*(.205*(i/7)**2)-heads[hand] for i in range(8)]
                a0,b0=head('pelvis'),head('neck')
                def clearance(orient):
                    return min((w+orient@v-closest(w+orient@v,a0,b0)).length for v in pts)
                best=clearance(q)
                if best<.19:
                    for turn in (-.18,.18,-.34,.34):
                        candidate=Q(yaw@V((0,0,1)),turn)@q
                        if natural.rotation_difference(candidate).angle>limit+.001:continue
                        c=clearance(candidate)
                        if c>best+.005:best=c;q=candidate
            if kind=='run':
                # Continuous outward carry replaces the greedy per-frame
                # candidate selection (which could jump by 10-20 degrees).
                # Keep the adjustment small and inside the wrist envelope.
                grip=heads['weapon'];d=(tails['weapon']-grip).normalized();edge=d.cross(V((0,0,1))).normalized()
                pts=[grip+d*(.105+.69*i/7)+edge*(.205*(i/7)**2)-heads[hand] for i in range(8)]
                a0,b0=head('pelvis'),head('neck')
                clear=min((w+q@v-closest(w+q@v,a0,b0)).length for v in pts)
                amount=.18*smoothstep((.22-clear)/.14)
                candidate=Q(yaw@V((0,0,1)),-amount)@q
                if natural.dot(candidate)<0:candidate=Quaternion(tuple(-v for v in candidate))
                ca=natural.rotation_difference(candidate).angle
                q=natural.slerp(candidate,min(1.,limit/max(ca,1e-6)))
            setworld(hand,w,q)
        else:setworld(hand,w,natural)
        # Weapon is rigidly attached to the palm; all grip fingers retain
        # the same curl throughout attacks and locomotion.
        for digit in range(5):
            for j in range(2 if digit==0 else 3):
                n='finger.%d.%d.%s'%(digit,j,side)
                rig.pose.bones[n].rotation_quaternion=Q((1,0,0),(.24 if side=='R' else .045+.035*(.5+.5*sin(p['phase'] if p['locomotion'] else 2*pi*t/duration)))*(1+j*.28))
        rig.pose.bones['radius.roll.'+side].rotation_quaternion=Q((0,1,0),p['blade_roll']*.40 if side=='R' else .06*sin(p['phase'] if p['locomotion'] else 2*pi*t/duration)*sig)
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
            for j in range(5):
                h=dt/5
                v+=(goal-p)*(48 if n.endswith('.tip') else 82)*h+V((0,0,-1.3))*h
                v*=math.exp((-7.5 if n.endswith('.tip') else -10)*h);p+=v*h
                for it in range(4):
                    d=p-a
                    if d.length<1e-7:d=goal-a
                    # Restrict reversal so cloth cannot wrap through its own attachment.
                    if d.normalized().dot((goal-a).normalized())<.38:d=d.normalized()+(goal-a).normalized()*.9
                    p=a+d.normalized()*L
                    for x,y,r in capsules:p=project_capsule(p,x,y,r)
                    p.z=max(.045,p.z)
                d=p-a
                if d.length>1e-7:p=a+d.normalized()*L
            v-= (p-a).normalized()*v.dot((p-a).normalized())
            self.state[n]=(p.copy(),v.copy())
            segment(n,a,p,posed_q(n));update()
# Death separates rigid anatomical groups with deterministic ballistic motion.
# Lower legs, arms, skull, ribs and gear follow the main pieces, then settle.
death_roots=['head','chest','spine.02','spine.01','pelvis','upper_arm.R','upper_arm.L','forearm.R','forearm.L','hand.R','hand.L','thigh.R','thigh.L','shin.R','shin.L','foot.R','foot.L','weapon']
# Applying child world transforms before their parents doubled the movement
# in V3. Always solve in topological order, independent of list order.
def depth(n):
    d=0;b=rig.data.bones[n].parent
    while b:d+=1;b=b.parent
    return d
death_roots.sort(key=depth)
def death_support(n,mat):
    # Conservative capsule / blade support points for the settling rigid parts.
    b=rest[n];inv=b.inverted();h=heads[n];tail=tails[n]
    pts=[h,tail]
    radius=.04
    if n=='head':pts=[h+V((0,0,.09)),h+V((0,-.06,-.05))];radius=.085
    elif n=='chest':pts=[h,tail,h+V((0,-.09,0)),h+V((.15,0,0)),h+V((-.15,0,0))];radius=.075
    elif n=='pelvis':pts=[h,h+V((.15,0,0)),h+V((-.15,0,0))];radius=.065
    elif n=='weapon':
        d=(tail-h).normalized();side=d.cross(V((0,0,1))).normalized()
        pts=[h-d*.09]+[h+d*(.105+.69*i/8)+side*(.205*(i/8)**2) for i in range(9)]
        radius=.018
    elif n.startswith('foot.'):pts=[h,V((h.x,-.20,.025)),V((h.x,.06,.025))];radius=.02
    return min((mat@(inv@v)).z for v in pts)-radius
def death_setup():
    rng=random.Random(938)
    data={}
    for n in death_roots:
        mat=rig.pose.bones[n].matrix.copy()
        q=mat.to_quaternion()
        # horizontal spread and a final rotation. Pose origin stays above floor.
        vel=V((rng.uniform(-.26,.26),rng.uniform(-.25,.24),0))
        if n=='weapon':vel=V((-.38,.14,0))
        elif n=='head':vel=V((.15,.22,0))
        axis=V((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))).normalized()
        data[n]=(mat,vel,axis,rng.uniform(.8,2.4))
    return data
def scatter(t,data):
    u=max(0,t-.86)
    for n in death_roots:
        mat,vel,axis,angle=data[n];p=mat.translation.copy()
        q0=mat.to_quaternion()
        localdir=(rest[n].to_quaternion().inverted()@(tails[n]-heads[n])).normalized()
        d=q0@localdir;flat=V((d.x,d.y,0))
        if flat.length<1e-5:flat=V((axis.x,axis.y,0))
        if flat.length<1e-5:flat=V((1,0,0))
        target=Q((0,0,1),angle*.30)@d.rotation_difference(flat.normalized())@q0
        q=q0.slerp(target,smoothstep(u/(.60 if n=='weapon' else .43+.055*depth(n))))
        p+=vel*(1-math.exp(-3.2*u))
        p.z-=4.2*u*u
        m=Matrix.Translation(p)@q.to_matrix().to_4x4()
        floor=death_support(n,m)
        if floor<.012:
            p.z+=.012-floor
            # Small damped rebound, then settle completely.
            p.z+=.027*max(0,sin((u-.20)*15))*math.exp(-4*u) if u<.95 else 0
        rig.pose.bones[n].matrix=Matrix.Translation(p)@q.to_matrix().to_4x4();update()
# Bake keyframes on each pose bone; all clips independent and loop boundaries
# match. NLA tracks export separately to named GLB animations.
rig.animation_data_create()
ANIMATION_REVISION=8
# Revision 8 is an exact surgical rollback; future revisions use the regular
# generator but always append the pinned V4 run unless explicitly changed.
manifest={'stage':'animation-review','modelRevision':4,'revision':ANIMATION_REVISION,'versionLabel':'V5.3 – V4-Rennen','changedClips':['run'],'runSourceRevision':4,'fps':30,'modelSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'cloth':'damped spring-bone solver with capsule proxies; baked at 30 Hz','clips':[],'rigBones':len(rest),'skinnedMeshes':len(merged)}
# Cache actual sampled transforms independently for each clip. Hash the shared
# solver and only the applicable profile branch; changing a slash does not
# require recomputing idle, gait, hit or death. Cache misses rebuild normally.
def clip_fingerprint(kind,duration,loop):
    tree=ast.parse(source_text)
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
    common=[ast.dump(n,include_attributes=False) for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ('neutral','gait','gait_flight','blade_orientation','sample','sample_dir','segment_frame','sole_clearance','hermite')]
    common+= [ast.dump(n,include_attributes=False) for n in profile_node.body if not isinstance(n,ast.If)]
    solver=source_text.split('# Evaluate body in armature/world coordinates.')[1].split('# Bake keyframes on each pose bone;')[0]
    helpers=source_text.split('def Q(axis,angle):')[1].split('# Animation values:')[0]
    # Hash sampling implementation and rig too. Manual version bump is not needed.
    bake=source_text.split('\nactions=[]\n',1)[1].split('\nfor action in actions:',1)[0]
    return hashlib.sha256(json.dumps([rig_key,kind,duration,loop,selected,common,solver,helpers,bake],sort_keys=True).encode()).hexdigest()[:24]
actions=[]
deform_names=[b.name for b in rig.pose.bones if not b.name.startswith('CTRL.')]
for kind,label,duration,loop,events in CLIPS:
    started=time.monotonic()
    if kind=='run':
        import subprocess,tempfile
        ref='b9d39a1573053510e8eaf5fc48323e51bf80801d'
        with tempfile.TemporaryDirectory() as tmp:
            archive=Path(tmp)/'v4.blend'
            with open(archive,'wb') as stream:
                subprocess.run(['git','show',ref+':beta/art/sabre-animation/sabre-animated.blend'],stdout=stream,check=True)
            with bpy.data.libraries.load(str(archive),link=False) as (source,dest):
                assert 'run' in source.actions
                dest.actions=['run']
            action=dest.actions[0]
            assert action and action.name=='run' and tuple(action.frame_range)==(1.,24.)
        action.use_fake_user=True
        actions.append(action)
        original=json.loads((out/'motion-v4/manifest.json').read_text())
        assert original['animationRevision']==4
        manifest['clips'].append(next(c for c in original['clips'] if c['id']=='run'))
        print('PINNED V4 RUN (original action, including cloth)',flush=True)
        continue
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
            for i in range((count-1)*3 if kind=='run' else count):
                body(kind,((i%(count-1)) if kind=='run' else i)/(count-1)*duration,duration);cloth.step()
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
    if kind=='run':
        # Regression evidence: exact cycle closure and angular/translation
        # step statistics across the seam, including the cloth chains.
        report={}
        for name in ('pelvis','chest','upper_arm.R','forearm.R','hand.R','thigh.R','shin.R','foot.R','thigh.L','shin.L','foot.L'):
            frames=samples[name]
            loc=[V(v[:3]) for v in frames];qs=[Quaternion(v[3:7]).normalized() for v in frames]
            assert (loc[0]-loc[-1]).length<1e-6 and abs(qs[0].dot(qs[-1]))>1-1e-6,name
            angular=[math.degrees(2*math.acos(min(1.,abs(a.dot(b))))) for a,b in zip(qs,qs[1:])]
            translation=[(b-a).length for a,b in zip(loc,loc[1:])]
            report[name]={'maxAngularStepDeg':round(max(angular),3),'seamAngularStepDeg':round(angular[-1],3),'maxTranslationStepM':round(max(translation),5),'seamTranslationStepM':round(translation[-1],5)}
        # The analytic support and foot path must join continuously.
        eps=duration/100000
        for side in ('R','L'):
            f0=gait(0,duration,True,side);f1=gait(duration,duration,True,side)
            assert max(abs(a-b) for a,b in zip(f0,f1))<1e-6
            # At toe-off and contact, horizontal foot velocity must agree.
            offset=0 if side=='R' else .5
            for phase in (0,.39):
                tt=(phase-offset)*duration
                y0=gait(tt,duration,True,side)[0]
                left=(y0-gait(tt-eps,duration,True,side)[0])/eps
                right=(gait(tt+eps,duration,True,side)[0]-y0)/eps
                assert abs(left-right)<.015,(side,phase,left,right)
        assert abs(run_support_smooth(0,duration)-run_support_smooth(duration,duration))<1e-6
        # Reconstruct the exported world-space root/pelvis transforms from
        # sampled local channels; a matching first/last frame alone is not
        # sufficient. Bound vertical velocity and frame-to-frame acceleration
        # throughout both contacts and every other frame of the cycle.
        def sample_world(name,i):
            bone=rig.data.bones[name]
            row=samples[name][i]
            basis=Matrix.LocRotScale(V(row[:3]),Quaternion(row[3:7]),V(row[7:10]))
            if bone.parent and bone.parent.name in samples:
                return sample_world(bone.parent.name,i)@rest[bone.parent.name].inverted()@rest[name]@basis
            return rest[name]@basis
        heights=[sample_world('pelvis',i).translation.z for i in range(count)]
        root_heights=[sample_world('root',i).translation.z for i in range(count)]
        steps=[b-a for a,b in zip(heights,heights[1:])]
        accelerations=[abs(steps[i]-steps[i-1]) for i in range(len(steps))]
        assert max(root_heights)-min(root_heights)<1e-5,root_heights
        assert max(abs(v) for v in steps)<.019,steps
        assert max(accelerations)<.012,accelerations
        assert abs(heights[0]-heights[-1])<1e-6
        assert count==25 and abs(duration/2-.4)<1e-8
        contact=12
        assert heights[contact+1]<heights[contact] and heights[contact]<heights[contact-1],heights[contact-2:contact+3]
        manifest['runContinuity']=report
        manifest['runVerticalAudit']={'fps':30,'rootHeightRangeM':round(max(root_heights)-min(root_heights),6),'pelvisHeightsM':[round(v,5) for v in heights],'maxHeightStepM':round(max(abs(v) for v in steps),6),'maxStepChangeM':round(max(accelerations),6),'leftContactFrame':contact+1,'leftContactHeightsM':[round(v,5) for v in heights[contact-2:contact+3]]}
        print('RUN VERTICAL AUDIT',json.dumps(manifest['runVerticalAudit']),flush=True)
        print('RUN CONTINUITY',json.dumps(report),flush=True)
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
