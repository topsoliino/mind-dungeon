"""Approved archer V4 -> motion review. Z up, -Y forward, metres.
No gameplay changes. All poses and spring-bone secondary motion baked at 30Hz.
"""
import bpy, math, json, gzip, hashlib, random, os, time
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion, Euler
from math import sin, cos, pi, sqrt
V=Vector
ROOT=Path.cwd()
src=ROOT/'beta/art/archer-rebirth/archer-skeleton.blend'
source_manifest=json.loads((src.parent/'manifest.json').read_text())
assert source_manifest['revision']==4 and source_manifest['bowSocket']['socketParent']=='hand.L'
assert source_manifest['glbSha256']=='21c14bef25d37023fc55d1f57b42cbf3d13de6786b755e97471de401a93777f6'
model_sha=hashlib.sha256(src.read_bytes()).hexdigest()
out=ROOT/'beta/art/archer-animation';out.mkdir(parents=True,exist_ok=True)
cache=Path(os.environ.get('ARCHER_CACHE_DIR',str(ROOT/'.archer-cache')));cache.mkdir(parents=True,exist_ok=True)
FPS=30
REVISION=3
CHANGED={'walk','run','quick_shot','rapid_fire','roll_shot','angled_shot','hit','hit_ground'}
PREVIOUS_REF='d8ffc41dbea1038fc4e564b0e2fcef7c27614399'
def smooth(t):
    t=max(0.,min(1.,t));return t*t*(3-2*t)
def lerp(a,b,u):return a+(b-a)*u
def Q(axis,a):return Quaternion(axis,a)
def rot(x=0,y=0,z=0):return Euler((x,y,z),'XYZ').to_quaternion()
def unit(v,fallback=(0,-1,0)):
    v=V(v);return v.normalized() if v.length>1e-8 else V(fallback)
def active(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def sample(keys,t):
    if t<=keys[0][0]:return keys[0][1]
    for (a,x),(b,y) in zip(keys,keys[1:]):
        if t<=b:
            u=smooth((t-a)/(b-a))
            if isinstance(x,(tuple,list,Vector)):return V(x).lerp(V(y),u)
            return lerp(x,y,u)
    return keys[-1][1]
def blendq(a,b,u):
    if a.dot(b)<0:b=Quaternion(tuple(-v for v in b))
    return a.slerp(b,max(0.,min(1.,u)))
def frame(a,b):
    a=unit(a);b=unit(V(b)-a*a.dot(V(b)),(0,0,1))
    return Matrix((a,b,a.cross(b))).transposed()
G=V(source_manifest['bowSocket']['grip'])
S=unit(source_manifest['bowSocket']['staveAxis'])
N=unit(source_manifest['bowSocket']['stringUp'])
BRACE=source_manifest['bowSocket']['braceHeight']
LIMB=.815
def rest_bow(t):return G+S*(LIMB*t)+N*(.175*abs(t)**2.1)
def bow_section(sign,j):return 'bow.flex.%s.%d'%('upper' if sign>0 else 'lower',j)
# Cache the complete binding phase against the exact approved Blender master.
code=Path(__file__).read_text()
rig_key=hashlib.sha256((model_sha+bpy.app.version_string+code.split('# RIG_READY')[0]).encode()).hexdigest()[:24]
rig_path=cache/('rig-'+rig_key+'.blend')
meta_path=cache/('rig-'+rig_key+'.json')
if REVISION>=2:
    # The previous accepted master already contains the exact bound meshes, deform hierarchy and
    # original actions. Open that immutable published master directly:
    # library appends can rename datablocks on collision and lose the
    # identity of the action being preserved.
    import subprocess,tempfile
    old_manifest=json.loads(subprocess.check_output(['git','show',PREVIOUS_REF+':beta/art/archer-animation/manifest.json']))
    assert old_manifest['revision']==2 and old_manifest['modelSha256']==model_sha
    with tempfile.TemporaryDirectory() as tmp:
        old=Path(tmp)/'v2.blend'
        with old.open('wb') as stream:
            subprocess.run(['git','show',PREVIOUS_REF+':beta/art/archer-animation/archer-animated.blend'],stdout=stream,check=True)
        pinned_rig_sha=hashlib.sha256(old.read_bytes()).hexdigest()
        bpy.ops.wm.open_mainfile(filepath=str(old))
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    bind_meta=old_manifest['arrow']
    assert len(rig.data.bones)==old_manifest['rigBones']
    # NLA track IDs are the exported clip contract, not the datablock names
    # that Blender may uniquify on append. Capture the existing action objects.
    tracks={tr.name:tr.strips[0].action for tr in rig.animation_data.nla_tracks if len(tr.strips)==1}
    expected={c['id'] for c in old_manifest['clips']}
    assert set(tracks)==expected,('V2 track IDs',sorted(tracks),sorted(expected))
    assert len(set(tracks.values()))==len(expected)
    original_actions={n:a for n,a in tracks.items() if n not in CHANGED}
    rig.animation_data.action=None
    for tr in list(rig.animation_data.nla_tracks):rig.animation_data.nla_tracks.remove(tr)
    # Detach and delete obsolete actions only. The remaining seven original
    # action data blocks retain their exact keyframes, interpolation and markers.
    for action in list(bpy.data.actions):
        if action not in original_actions.values():bpy.data.actions.remove(action,do_unlink=True)
    for n,action in original_actions.items():
        action.name=n;action.use_fake_user=True
        assert action.name==n,(n,action.name)
    rig_key=hashlib.sha256((model_sha+pinned_rig_sha+bpy.app.version_string).encode()).hexdigest()[:24]
    print('OPENED EXACT V2 RIG',pinned_rig_sha,'PRESERVED',sorted(original_actions),flush=True)
elif rig_path.exists() and meta_path.exists():
    print('CACHE HIT rig',rig_key,flush=True)
    bpy.ops.wm.open_mainfile(filepath=str(rig_path));rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    bind_meta=json.loads(meta_path.read_text())
else:
    bpy.ops.wm.open_mainfile(filepath=str(src))
    bpy.context.preferences.filepaths.save_version=0
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    rig.name='Archer V4 | deformation rig';rig.hide_set(False);rig.hide_render=False;rig.show_in_front=True
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.get('rig_target')]
    assert len(objects)==source_manifest['meshParts'],len(objects)
    # Use one of the actual individually modelled quiver arrows, including
    # its original fletching. No duplicate floating shaft and no projectile mesh.
    shaft=next(o for o in objects if o.name.startswith('Quiver arrow 00 |'))
    vs=[shaft.matrix_world@v.co for v in shaft.data.vertices]
    qa=unit(V((-.24,.245,1.57))-V((.13,.205,.99)))
    low=min(v.dot(qa) for v in vs);high=max(v.dot(qa) for v in vs)
    tip=sum([v for v in vs if v.dot(qa)<low+.012],V((0,0,0)))/len([v for v in vs if v.dot(qa)<low+.012])
    tail=sum([v for v in vs if v.dot(qa)>high-.012],V((0,0,0)))/len([v for v in vs if v.dot(qa)>high-.012])
    # Select the three vanes and twelve ribs closest to the arrow's own
    # longitudinal line, with name order as tie breaker.
    def line_dist(o):
        pts=[o.matrix_world@v.co for v in o.data.vertices]
        c=sum(pts,V((0,0,0)))/len(pts);d=unit(tip-tail)
        return ((c-tail)-d*(c-tail).dot(d)).length
    # Blender creates the first three vane objects and first twelve ribs
    # during construction of shaft 00; the source order is deterministic.
    vanes=sorted([o for o in objects if o.name.startswith('Individual split feather vane')],key=lambda o:o.name)[:3]
    ribs=sorted([o for o in objects if o.name.startswith('Fletching vane rib')],key=lambda o:o.name)[:12]
    assert len(vanes)==3 and len(ribs)==12
    moving=[shaft]+vanes+ribs
    for o in moving:o['rig_target']='arrow.active'
    bind_meta={'arrowTail':list(tail),'arrowTip':list(tip),'arrowLength':(tail-tip).length,'arrowParts':len(moving)}
    active(rig);bpy.ops.object.mode_set(mode='EDIT');eb=rig.data.edit_bones
    def add(name,a,b,parent):
        q=eb.new(name);q.head=a;q.tail=b;q.parent=eb[parent];return q
    for sign in (-1,1):
        for j in range(4):add(bow_section(sign,j),rest_bow(sign*j/4),rest_bow(sign*(j+1)/4),'bow')
    add('arrow.active',tail,tip,'root')
    for side in ('R','L'):
        p=eb['forearm.'+side];add('radius.roll.'+side,p.head,p.tail,p.name)
        for stem,parent in [('foot.ik','foot.'+side),('hand.ik','hand.'+side)]:
            p=eb[parent];q=add('CTRL.'+stem+'.'+side,p.head,p.head+V((0,0,.08)),p.name);q.use_deform=False
    bpy.ops.object.mode_set(mode='OBJECT')
    heads={b.name:b.head_local.copy() for b in rig.data.bones}
    for b in rig.data.bones:
        if b.name.startswith('CTRL.'):b.hide=True
    for b in rig.pose.bones:b.rotation_mode='QUATERNION'
    groups={}
    for i,o in enumerate(objects):
        if i%200==0:print('BIND',i,len(objects),flush=True)
        active(o)
        for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
        target=o['rig_target'];source=o.get('source_structure','')
        if source.startswith(('left-radius','right-radius')):target='radius.roll.'+('L' if source.startswith('left') else 'R')
        label=o.get('review_layer',o.users_collection[0].name)
        if source=='unified-skull':
            assert o.vertex_groups.get('head') and o.vertex_groups.get('jaw')
        else:
            o.vertex_groups.clear()
            if target=='bow' and (o.name.startswith('Birch longbow |') or o.name.startswith('Linen reinforced nock')):
                allgroups={n:o.vertex_groups.new(name=n) for n in ['bow']+[bow_section(sign,j) for sign in (-1,1) for j in range(4)]}
                for v in o.data.vertices:
                    t=(o.matrix_world@v.co-G).dot(S)/LIMB;u=abs(t)
                    sign=1 if t>=0 else -1
                    # Keep the actual leather grip rigid. Blend only the
                    # stave and the nock wraps along the four limb sections.
                    if u<.12:allgroups['bow'].add([v.index],1.,'REPLACE');continue
                    k=min(3,max(0,int(u*4)));j=min(3,k+1)
                    blend=smooth((u*4-k-.72)/.28) if j!=k else 0
                    rigid=1-smooth((u-.12)/.12)
                    if rigid>0:allgroups['bow'].add([v.index],rigid,'REPLACE')
                    if (1-rigid)*(1-blend)>0:allgroups[bow_section(sign,k)].add([v.index],(1-rigid)*(1-blend),'REPLACE')
                    if (1-rigid)*blend>0:allgroups[bow_section(sign,j)].add([v.index],(1-rigid)*blend,'REPLACE')
            else:
                g=o.vertex_groups.new(name=target);tip=target+'.tip'
                if label.startswith('03') and tip in heads:
                    h=o.vertex_groups.new(name=tip);a,b=heads[target],heads[tip];d=b-a
                    for v in o.data.vertices:
                        w=smooth(((o.matrix_world@v.co-a).dot(d)/max(d.length_squared,1e-8)-.46)/.92)
                        if w<1:g.add([v.index],1-w,'REPLACE')
                        if w>0:h.add([v.index],w,'REPLACE')
                else:g.add(list(range(len(o.data.vertices))),1.,'REPLACE')
        key='Arrow' if target=='arrow.active' else 'Bow' if target.startswith('bow') else 'Quiver' if target=='quiver' else {'01':'Anatomy','03':'Textiles'}.get(label[:2],'Armour and fittings')
        groups.setdefault(key,[]).append(o)
    for name,items in groups.items():
        active(items[0])
        for o in items:o.select_set(True)
        bpy.ops.object.join();o=bpy.context.object;o.name=name;o['review_group']=name
        world=o.matrix_world.copy();o.parent=rig;o.matrix_world=world
        m=o.modifiers.new('Anatomical deformation','ARMATURE');m.object=rig;m.use_vertex_groups=True;m.show_viewport=False
        assert all(v.groups for v in o.data.vertices),name
    bpy.ops.outliner.orphans_purge(do_local_ids=True,do_linked_ids=True,do_recursive=True)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(rig_path),compress=True)
    meta_path.write_text(json.dumps(bind_meta))
# RIG_READY
scene=bpy.context.scene
bpy.context.preferences.filepaths.save_version=0;scene.render.fps=FPS
merged=[o for o in scene.objects if o.type=='MESH' and o.get('review_group')]
assert len(merged)==6
for o in merged:
    for m in o.modifiers:m.show_viewport=False
rest={b.name:b.matrix_local.copy() for b in rig.data.bones}
heads={b.name:b.head_local.copy() for b in rig.data.bones}
tails={b.name:b.tail_local.copy() for b in rig.data.bones}
lengths={b.name:b.length for b in rig.data.bones}
deform=[n for n in rest if not n.startswith('CTRL.')]
rig.animation_data_create()
ARROW_TAIL=V(bind_meta['arrowTail']);ARROW_TIP=V(bind_meta['arrowTip'])
PINCH=(V(source_manifest['handPose']['R']['fingertips'][0])+V(source_manifest['handPose']['R']['fingertips'][1]))*.5
def update():bpy.context.view_layer.update()
def head(n):return rig.pose.bones[n].head.copy()
def posed_q(n):return rig.pose.bones[n].matrix.to_quaternion()@rest[n].to_quaternion().inverted()
def setworld(n,h,q,scale=(1,1,1)):
    rig.pose.bones[n].matrix=Matrix.LocRotScale(V(h),q@rest[n].to_quaternion(),V(scale))
def segment(n,a,b,base=None,stretch=False):
    base=base or Quaternion();d=V(b)-V(a);old=base@(tails[n]-heads[n])
    q=unit(old).rotation_difference(unit(d))@base
    setworld(n,a,q,(1,d.length/max(lengths[n],1e-7),1) if stretch else (1,1,1))
def solve(a,goal,l1,l2,pole):
    a,goal,pole=V(a),V(goal),V(pole)
    d=goal-a;dist=max(.0001,d.length);u=unit(d)
    reach=min(l1+l2-.001,max(abs(l1-l2)+.001,dist))
    proj=(l1*l1-l2*l2+reach*reach)/(2*reach)
    side=pole-a;side-=u*side.dot(u)
    if side.length<1e-6:side=V((1,0,0))-u*u.x
    if side.length<1e-6:side=V((0,1,0))-u*u.y
    return a+u*proj+unit(side)*sqrt(max(0,l1*l1-proj*proj)),a+u*reach
def limb(n,a,b,base,normal):
    # Stable hinge roll, avoiding shortest-arc flips around a straight leg.
    old=unit(tails[n]-heads[n]);new=unit(V(b)-V(a))
    q=(frame(new,normal)@frame(old,(1,0,0)).transposed()).to_quaternion()
    setworld(n,a,q)
def worldpoint(n,p):
    return rig.pose.bones[n].matrix@rest[n].inverted()@V(p)
def bow_orientation(stave,string):
    return (frame(stave,string)@frame(S,N).transposed()).to_quaternion()
def gait(t,duration,run,side):
    phase=(t/duration+(0 if side=='R' else .5))%1
    stance=.40 if run else .62
    front=-.31 if run else -.23;rear=.38 if run else .25
    if phase<stance:
        u=phase/stance;return front+(rear-front)*u,0,sample([(0,-.10),(.18,0),(.66,0),(1,.42 if run else .25)],u)
    u=(phase-stance)/(1-stance);v=(rear-front)*(1-stance)/stance
    y=(2*u**3-3*u*u+1)*rear+(u**3-2*u*u+u)*v+(-2*u**3+3*u*u)*front+(u**3-u*u)*v
    return y,(.25 if run else .12)*sin(pi*u)**2,sample([(0,.42 if run else .25),(.40,.30),(.8,-.13),(1,-.10)],u)
def foot_height(side,pitch):
    a=heads['foot.'+side];q=rot(pitch,0,0)
    return -min((q@(V((a.x,y,.003))-a)).z for y in (-.215,.064))+.003
# All times are frame-exact. Shot releases are the single gameplay trigger;
# the review arrow disappears on that frame (no flight animation).
def ev(name,f,**extra):return {'name':name,'time':f/FPS,'frame':f,**extra}
CLIPS=[
 ('idle','Idle',96,True,[]),
 ('walk','Laufen',36,True,[ev('right_contact',0),ev('left_contact',18)]),
 ('run','Rennen',24,True,[ev('right_contact',0),ev('left_contact',12)]),
 ('quick_shot','Schnellschuss aus dem Lauf',57,False,[ev('quiver_take',10),ev('nock',20),ev('aim_hold',29),ev('release',43,aimYawDeg=0,drawFraction=.58),ev('recover',57)]),
 ('kneel','Scharfschützenpose einnehmen',36,False,[ev('knee_contact',25),ev('aim_ready',34)]),
 ('rapid_fire','Scharfschützenpose: Dreiersalve',135,False,[ev(n,f,**extra) for k in range(3) for n,f,extra in [('quiver_take',k*44+7,{}),('nock',k*44+16,{}),('aim_hold',k*44+24,{}),('release',k*44+35,{'aimYawDeg':0,'drawFraction':.80,'shotIndex':k+1})]]),
 ('back_roll','Rückwärtsrolle',36,False,[ev('roll_start',6),ev('ground_contact',18),ev('recover',34)]),
 ('roll_shot','Rückwärtsrolle + Schnellschuss',93,False,[ev('roll_start',6),ev('ground_contact',18),ev('quiver_take',46),ev('nock',56),ev('aim_hold',65),ev('release',79,aimYawDeg=0,drawFraction=.58)]),
 ('angled_shot','Geneigter 45°-Schuss aus dem Knien',62,False,[ev('quiver_take',10),ev('nock',21),ev('aim_hold',31),ev('release',48,aimYawDeg=45,bowCantDeg=22,drawFraction=.85)]),
 ('hit','Trefferreaktion',21,False,[ev('impact',3)]),
 ('hit_ground','Treffer + zu Boden fallen',60,False,[ev('impact',3),ev('ground_contact',30),ev('settled',51)]),
 ('death','Tod + Zerfall',78,False,[ev('impact',3),ev('separate',29),ev('settled',74)])
]
def idle_pose(t=0):
    return {'pos':V((0,0,0)),'drop':.025,'lean':.025,'twist':0.,'hip_yaw':0.,'roll':0.,'rollblend':0.,'kneel':0.,'feet':{'R':V((-.155,-.025,0,)),'L':V((.155,.035,0))},'pitch':{'R':0.,'L':0.},'grip':V((.39,-.055,.90)),'bowS':V((0,-1,.10)).normalized(),'bowN':V((0,.10,1)).normalized(),'right':V((-.38,-.045,.92)),'right_mode':'free','draw':0.,'aim':0.,'cant':0.,'arrow':'stock','arrow_u':0.,'jaw':0.}
def locomotion(p,t,d,run,weight=1):
    phase=2*pi*t/d;u=weight
    p['drop']=lerp(p['drop'],.097+.030*cos(2*phase-.7) if run else .046+.018*cos(2*phase),u)
    p['lean']=lerp(p['lean'],.30+.035*sin(2*phase) if run else .095+.02*sin(2*phase),u)
    p['twist']=u*.11*sin(phase);p['hip_yaw']=-u*.10*sin(phase)
    for side in ('R','L'):
        y,z,pitch=gait(t,d,run,side);sig=-1 if side=='R' else 1
        p['feet'][side]=p['feet'][side].lerp(V((sig*.155,y,z)),u);p['pitch'][side]=pitch*u
    # Use the actual opposite-foot displacement, not two arms driven by
    # the same oscillator. Shoulders lead, nearly straight elbows follow.
    p['gaitArms']={}
    for side,opposite in [('R','L'),('L','R')]:
        y,_,_=gait(t,d,run,opposite)
        # Negative Y is forward. Opposite foot forward => this arm forward.
        sw=max(-1.,min(1.,y/(.38 if run else .28)))
        p['gaitArms'][side]=(u*sw,u,run)
    p['twist']=u*.10*(p['gaitArms']['L'][0]-p['gaitArms']['R'][0])
    p['hip_yaw']=-p['twist']*.65
def kneel_pose(p,k):
    p['kneel']=k;p['drop']=lerp(p['drop'],.415,k);p['lean']=lerp(p['lean'],.13,k);p['twist']=-.58*k;p['hip_yaw']=-.16*k
    p['feet']['R']=p['feet']['R'].lerp(V((-.16,.36,.025)),k);p['pitch']['R']=.70*k
    p['feet']['L']=p['feet']['L'].lerp(V((.18,-.34,0)),k)
    p['grip']=p['grip'].lerp(V((.14,-.47,.96)),k)
    p['bowS']=unit(p['bowS'].lerp(V((0,0,1)),k));p['bowN']=unit(p['bowN'].lerp(V((0,1,0)),k))
    p['right']=p['right'].lerp(V((-.14,-.10,.95)),k)
    p['nockOffset']=.045*k
    p['shootExtend']=.52*k;p['shootAlign']=k;p['headYaw']=0.
    p['twist']=lerp(p['twist'],-1.17,k)
def firing(p,f,start,take,nock,release,end,strength,angle=0,cant=0,kn=0,hold=None):
    hold=hold if hold is not None else release-12
    p['gaitArms']={}
    p['aimHolding']=hold<=f<release
    # The approved character reference calls for a long bow-side silhouette,
    # a shoulder-height draw and a rearward draw elbow held through release.
    u=smooth((f-start)/max(1,take-start))
    ready=.52 if kn else 0.
    align=sample([(start,ready),(take,.42 if not kn else .78),(nock,1),(release+2,1),(end,ready)],f)
    if kn:align=max(.80,align)
    raisebow=sample([(start,.83 if kn else 0),(take,.55 if kn else .32),(nock,1),(release+2,1),(end,.83 if kn else 0)],f)
    yaw=math.radians(angle)*sample([(start,0),(nock,1),(release+2,1),(end,0)],f)
    F=Q((0,0,1),yaw)@V((0,-1,0));B=-F
    stave=Q(F,math.radians(cant)*raisebow)@V((0,0,1))
    p['aim']=yaw;p['cant']=math.radians(cant)*raisebow
    p['bowS']=unit(p['bowS'].lerp(stave,raisebow));p['bowN']=unit(p['bowN'].lerp(B,raisebow))
    p['grip']=p['grip'].lerp(V((.15,0,1.32-.35*kn))+F*.50,raisebow)
    p['twist']=lerp(p['twist'],-1.17+yaw,align);p['hip_yaw']=lerp(p['hip_yaw'],-.18+yaw*.25,align)
    p['lean']=lerp(p['lean'],.035,align);p['headYaw']=yaw
    p['shootAlign']=align
    # Lower the reach while the arrow approaches the string; complete
    # extension together with the draw, then hold the silhouette steady.
    p['shootExtend']=sample([(start,ready),(take,.12 if not kn else .30),(nock,.28),(hold,1),(release+2,1),(end,ready)],f)
    p['draw']=sample([(start,0),(nock,0),(hold,strength),(release-1,strength),(release,0),(release+2,-.055),(release+5,.018),(min(end,release+8),0),(end,0)],f)
    p['nockOffset']=.045*raisebow
    p['holdDraw']=strength;p['releaseFollow']=smooth((f-release)/2)
    if f<take:
        p['right_mode']='reach';p['arrow_u']=u
    elif f<nock:
        p['right_mode']='extract';p['arrow_u']=smooth((f-take)/max(1,nock-take));p['arrow']='held'
    elif f<release:
        p['right_mode']='nock';p['arrow']='held';p['arrow_u']=1.
    else:
        p['right_mode']='release';p['arrow']='hidden';p['arrow_u']=smooth((f-release)/max(1,end-release))
def rolling(p,f):
    p['pos'].y=sample([(0,0),(6,.04),(16,.64),(25,1.28),(36,1.55)],f)
    p['drop']=sample([(0,.08),(5,.29),(11,.56),(22,.55),(30,.23),(36,.025)],f)
    p['roll']=-2*pi*sample([(0,0),(5,0),(12,.25),(21,.67),(30,1),(36,1)],f)
    tuck=sample([(0,0),(6,.65),(12,1),(23,1),(32,0),(36,0)],f);p['rollblend']=tuck
    for side in ('R','L'):
        sig=-1 if side=='R' else 1;p['feet'][side]=p['feet'][side].lerp(V((sig*.14,-.19,.25)),tuck)
        p['pitch'][side]=.45*tuck
    # Crosswise carry during somersault; no long limb pointing down into floor.
    p['grip']=p['grip'].lerp(V((.24,-.18,.97-p['drop']*.7)),tuck)
    p['bowS']=unit(p['bowS'].lerp(V((1,0,0)),tuck));p['bowN']=unit(p['bowN'].lerp(V((0,-1,0)),tuck))
    p['right']=p['right'].lerp(V((-.16,-.18,1.02-p['drop']*.7)),tuck)
def profile(kind,f,end):
    t=f/FPS;p=idle_pose(t)
    if kind=='idle':
        phase=2*pi*f/end;p['drop']+=.008*sin(phase);p['lean']+=.012*sin(phase);p['grip'].z+=.009*sin(phase);p['right'].y+=.012*sin(phase)
    elif kind in ('walk','run'):locomotion(p,t,end/FPS,kind=='run')
    elif kind=='quick_shot':
        # A moving entry followed by a brief planted aiming beat.
        move=sample([(0,1),(16,.85),(29,0),(43,0),(57,.85)],f)
        locomotion(p,t,1.20,False,move)
        p['pos'].y=sample([(0,0),(19,-.60),(29,-.82),(43,-.82),(57,-1.12)],f)
        firing(p,f,0,10,20,43,57,.58,hold=29)
    elif kind=='kneel':kneel_pose(p,smooth(f/30))
    elif kind=='rapid_fire':
        kneel_pose(p,1);k=min(2,int(f//44));start=k*44
        firing(p,f,start,start+7,start+16,start+35,start+44,.80,kn=1,hold=start+24)
    elif kind=='angled_shot':
        kneel_pose(p,1);firing(p,f,0,10,21,48,62,.85,45,22,1,hold=31)
    elif kind in ('back_roll','roll_shot'):
        if f<=36:rolling(p,f)
        else:
            p['pos'].y=1.55;firing(p,f,36,46,56,79,93,.58,hold=65)
    elif kind=='hit':
        # Sharp first-frame recoil, asymmetrical shoulder snap, then settle.
        p['lean']=sample([(0,.025),(2,-.12),(4,-.49),(7,-.34),(12,.14),(16,-.05),(21,.025)],f)
        p['drop']=sample([(0,.025),(4,.16),(9,.19),(15,.045),(21,.025)],f)
        p['twist']=sample([(0,0),(4,.48),(8,.25),(13,-.17),(21,0)],f)
        p['hip_yaw']=p['twist']*.30
        p['pos'].y=sample([(0,0),(3,.035),(8,.19),(14,.22),(21,.22)],f)
        impact=sample([(0,0),(4,1),(10,.6),(21,0)],f)
        p['grip']+=V((.09,.22,.07))*impact;p['right']+=V((-.17,.13,.16))*impact;p['jaw']=.32*impact
    elif kind=='hit_ground':
        # A whole-body fall: recoil, knees buckle, hips descend, torso
        # rotates as a rigid chain, back strikes the floor, then settles.
        p['drop']=sample([(0,.025),(4,.14),(12,.34),(21,.58),(30,.72),(34,.695),(43,.72),(60,.72)],f)
        p['roll']=sample([(0,0),(4,-.12),(12,-.50),(21,-1.05),(30,-pi/2),(34,-1.49),(43,-pi/2),(60,-pi/2)],f)
        p['lean']=sample([(0,.025),(4,-.24),(12,-.13),(22,.06),(30,0),(34,.045),(43,0),(60,0)],f)
        p['twist']=sample([(0,0),(5,.34),(15,.18),(30,0),(60,0)],f)
        p['pos'].y=sample([(0,0),(5,.10),(15,.38),(30,.66),(60,.69)],f)
        p['fallBlend']=smooth((f-9)/21);p['fallSide']=-1.05*p['fallBlend'];p['jaw']=.30*sample([(0,0),(4,1),(25,.8),(43,.2)],f)
        p['feet']['R']=V((-.16,-.18,.0));p['feet']['L']=V((.16,-.28,0.))
        p['grip']=V((.49,.08,.91-p['drop']*.60));p['right']=V((-.47,.12,.92-p['drop']*.60))
    elif kind in ('hit_ground','death'):
        f=min(f,29 if kind=='death' else end)
        p['drop']=sample([(0,.025),(4,.15),(13,.40),(28,.78),(34,.74),(51,.79)],f)
        p['lean']=sample([(0,.025),(4,-.24),(13,-.65),(28,-1.47),(34,-1.33),(51,-1.48)],f)
        p['hip_yaw']=.12*smooth(f/28);p['pos'].y=.57*smooth(f/28)
        p['grip']=V((.49,.08,.91-p['drop']*.60));p['bowS']=unit((.20,-1,.02));p['bowN']=unit((0,0,1))
        p['right']=V((-.47,.12,.92-p['drop']*.60))
        p['feet']['R']=V((-.19,-.25,0));p['feet']['L']=V((.20,-.35,0));p['jaw']=.25*smooth(f/9)
    return p
def body(kind,f,end):
    p=profile(kind,f,end)
    for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
    pos=p['pos'];setworld('root',pos,Quaternion());update()
    pelvis=pos+V((0,0,.94-p['drop']))
    tumble=Q((0,1,0),p.get('fallSide',0.))@Q((1,0,0),p['roll'])
    def transform(v):return pelvis+tumble@(pos+V(v)-pelvis)
    def orient(q):return tumble@q
    pq=orient(rot(p['lean']*.32,0,p['hip_yaw']))
    setworld('pelvis',pelvis,pq);update()
    for n,w in [('spine.01',.25),('spine.02',.60),('chest',1.)]:
        q=orient(rot(lerp(p['lean']*.32,p['lean'],w),0,lerp(p['hip_yaw'],p['twist'],w)))
        setworld(n,head(n),q);update()
    for n,w in [('neck',.66),('head',.38)]:
        follow=1 if kind in ('hit_ground','death') else w
        # Head tracks the target, independent of the side-on shoulder line.
        hy=lerp(p['twist']*.65+p['aim']*.25,p.get('headYaw',0.),p.get('shootAlign',0.))
        setworld(n,head(n),orient(rot(p['lean']*follow,0,hy)));update()
    rig.pose.bones['jaw'].rotation_quaternion=Q((1,0,0),p['jaw'])
    # Feet use analytic two-bone IK and actual sole support. For kneeling,
    # progressively place the rear knee close to the floor.
    for side in ('R','L'):
        th='thigh.'+side;sh='shin.'+side;ft='foot.'+side
        v=p['feet'][side].copy();pitch=p['pitch'][side]
        v.z+=foot_height(side,pitch)
        a=head(th);goal=transform(v);pole=transform((v.x,-.75,.36))
        knee,ankle=solve(a,goal,lengths[th],lengths[sh],pole)
        if side=='R' and p['kneel']>0:
            k=unit(transform((-.14,-.065,.070))-a)*lengths[th]+a
            e=k+unit(transform((-.16,.38,.14))-k)*lengths[sh]
            knee=knee.lerp(k,p['kneel']);knee=a+unit(knee-a)*lengths[th]
            ankle=knee+unit(ankle.lerp(e,p['kneel'])-knee)*lengths[sh]
        if p.get('fallBlend',0.)>0:
            k=p['fallBlend'];sig=-1 if side=='R' else 1
            floorGoal=pos+V((sig*.17,-.76 if side=='R' else -.79,.105))
            floorPole=pos+V((sig*.18,-.34,.40))
            knee,ankle=solve(a,goal.lerp(floorGoal,k),lengths[th],lengths[sh],pole.lerp(floorPole,k))
        limb(th,a,knee,tumble,tumble@V((1,0,0)));update()
        limb(sh,knee,ankle,tumble,tumble@V((1,0,0)));update()
        setworld(ft,ankle,orient(rot(pitch,0,-.04 if side=='R' else .04)));update()
    # Left hand is always rigidly coupled to the same approved bow socket.
    # Aim using two orthogonal axes; no independent bow teleport or mirroring.
    bq=tumble@bow_orientation(p['bowS'],p['bowN'])
    if p.get('fallBlend',0.)>0:
        bq=blendq(bq,bow_orientation(V((0,-1,0)),V((0,0,1))),p['fallBlend'])
    desired_grip=transform(p['grip'])
    desired_wrist=desired_grip-bq@(G-heads['hand.L'])
    def arm(side,target,hq):
        scap='scapula.'+side;up='upper_arm.'+side;fore='forearm.'+side;hand='hand.'+side;sig=-1 if side=='R' else 1
        chestq=posed_q('chest')
        setworld(scap,head(scap),chestq@rot(.02,0,sig*.06));update()
        a=head(up)
        pole=transform((sig*.51,.17,1.11-p['drop']*.65))
        aimF=tumble@(Q((0,0,1),p['aim'])@V((0,-1,0)))
        aimB=-aimF
        aimSide=tumble@(Q((0,0,1),p['aim'])@V((-1,0,0)))
        ext=p.get('shootExtend',0.)
        align=p.get('shootAlign',0.)
        if side=='L' and align>0:
            # World-space target from the actual shoulder, not a fixed
            # coordinate that leaves a permanently bent elbow.
            reach=lengths[up]+lengths[fore]-.0013
            # Blend the wrist from the original carry into the aimed line.
            near=reach*(.42+.58*ext)
            # Keep the entire nock line outside the anterior chest plane.
            # The bow remains rigidly held and points in the authored direction.
            chestForward=posed_q('chest')@V((0,-1,0))
            frontSide=unit(chestForward-aimF*chestForward.dot(aimF),aimSide)
            lateral=.225-(a-head('chest')).dot(frontSide)-(bq@(G-heads['hand.L'])).dot(frontSide)
            lateral=max(-near*.55,min(near*.64,lateral))
            aimed=a+aimF*sqrt(max(.001,near*near-lateral*lateral))+frontSide*lateral
            target=V(target).lerp(aimed,align)
            pole=a+V((0,0,-.45))+aimSide*.05
        elif side=='R' and p['right_mode'] in ('nock','release'):
            # Preserve a rearward elbow arc through the tension and release.
            # The hand is constrained by the animated string landmark.
            rearPole=a+aimB*.65+aimSide*.21+V((0,0,.055))
            pole=pole.lerp(rearPole,align)
        if p.get('fallBlend',0.)>0:
            k=p['fallBlend'];target=V(target).lerp(pos+V((sig*.58,.35,.13)),k)
            pole=pole.lerp(pos+V((sig*.51,.20,.26)),k)
        if side in p.get('gaitArms',{}):
            sw,k,running=p['gaitArms'][side]
            # Shoulder-led motion. Both arms stay long, with only a mild
            # elbow bend rather than an artificial 90-degree swing.
            angle=(.66 if running else .39)*sw
            d=unit((sig*.13,sin(angle),-cos(angle)))
            bend=(.17 if running else .105)+.08*max(0.,-sw)
            fd=unit((sig*.115,sin(angle-bend),-cos(angle-bend)))
            e=a+d*lengths[up];w=e+fd*lengths[fore]
            segment(up,a,e,Quaternion());update();segment(fore,e,w,Quaternion());update()
            # Preserve approved palm-to-body orientation and bow socket.
            hq=posed_q(fore)@rot(.018,0,0)
        else:
            e,w=solve(a,target,lengths[up],lengths[fore],pole)
            segment(up,a,e,chestq);update();segment(fore,e,w,chestq);update()
        setworld(hand,w,hq);update()
        return w
    arm('L',desired_wrist,bq)
    grip=worldpoint('hand.L',G)
    # The bow orientation follows the actual swinging wrist.
    bq=posed_q('hand.L')
    assert (grip-head('bow')).length<.001,('Bow grip',grip,head('bow'))
    # Bend segmented limbs while maintaining a constant string length.
    # The draw value changes the string nock distance. Reconstruct the
    # endpoints and adjust tip span from the constant half-string length.
    draw=p['draw'];amount=max(0.,draw)
    # Longer visual draw follows the extended character limb. Flex is an
    # art-directed deformation, not a physical bow simulation.
    brace=BRACE+.66*draw
    tipN=BRACE+.32*amount
    half=abs((heads['bowstring.upper']-heads['bowstring.nock']).dot(S))
    tipS=sqrt(max(.20,half*half-(brace-tipN)**2))
    bowS=bq@S;bowN=bq@N
    def bent(t):
        u=abs(t);sign=1 if t>=0 else -1
        # The original nock lies at t=.981. At zero draw the original
        # stave is recovered exactly, retaining all approved grip geometry.
        axial=LIMB*u+(tipS-half)*(u/.981)**2.2
        n=.175*u**2.1+(tipN-BRACE)*(u/.981)**2.2
        return grip+bowS*(sign*axial)+bowN*n
    for sign in (-1,1):
        for j in range(4):
            n=bow_section(sign,j)
            a=bent(sign*j/4);b=bent(sign*(j+1)/4)
            segment(n,a,b,bq,True)
        update()
    nock=grip+bowN*brace+bowS*p.get('nockOffset',0.)
    lo=bent(-.981);hi=bent(.981)
    segment('bowstring.lower',lo,nock,bq,True);segment('bowstring.upper',hi,nock,bq,True)
    setworld('bowstring.nock',nock,bq);update()
    # Fetch the actual arrow from the quiver through the right-hand pinch.
    # Quiver follows chest; its tail point is recomputed every frame.
    stock_tail=worldpoint('quiver',ARROW_TAIL);stock_tip=worldpoint('quiver',ARROW_TIP)
    stock_dir=unit(stock_tip-stock_tail);rq0=posed_q('chest')
    mode=p['right_mode'];u=p['arrow_u'];rq=rq0
    free=transform(p['right']);target=free
    aim_dir=unit(grip+bowS*p.get('nockOffset',0.)-nock)
    # Orient right hand to face the string; orient extraction along the
    # quiver axis first, then move toward the nocking position.
    rqaim=bq
    rqreach=tumble@rot(-2.10,.14,-.20)
    extraction=stock_tail-stock_dir*.24
    chestQ=posed_q('chest');front=chestQ@V((0,-1,0));right=chestQ@V((-1,0,0));C=head('chest')
    shoulder=head('upper_arm.R')
    # Soft exterior corridor, using a chest-local elliptical volume. Keep
    # the extraction and recovery wrist outside the ribs; do not move the
    # nock independently from the bow while the arrow is attached.
    def outside(v):
        local=chestQ.inverted()@(V(v)-C)
        if -.22<local.z<.27:
            r=sqrt((local.x/.225)**2+(local.y/.195)**2)
            if r<1:
                if r<.001:local.y=-.195
                else:local.x/=r;local.y/=r
                return C+chestQ@local
        return V(v)
    if mode=='reach':
        rq=blendq(rq0,rqreach,u)
        origin=free+rq0@(PINCH-heads['hand.R'])
        pinch=sample([(0,origin),(.45,shoulder+right*.23+V((0,0,.03))),(.80,stock_tail+right*.11+V((0,0,.11))),(1,stock_tail)],u)
        target=outside(pinch-rq@(PINCH-heads['hand.R']))
    elif mode=='extract':
        rq=blendq(rqreach,rqaim,u)
        # Pass above shoulder on withdrawal, not straight through skull.
        pinch=sample([(0,stock_tail),(.32,extraction),(.63,shoulder+right*.18+front*.18+V((0,0,.15))),(.83,nock+front*.09+V((0,0,.045))),(1,nock)],u)
        target=outside(pinch-rq@(PINCH-heads['hand.R']))
    elif mode=='nock':
        rq=rqaim;target=nock-rq@(PINCH-heads['hand.R'])
    elif mode=='release':
        rq=blendq(rqaim,rq0,u)
        # String snaps forward, but the draw hand must not snap forward
        # with it. Hold the pre-release anchor, then follow through.
        anchor=grip+bowN*(BRACE+.66*p.get('holdDraw',0.))+bowS*p.get('nockOffset',0.)
        follow=anchor+bowN*.045*p.get('releaseFollow',0.)
        target=outside((follow-rqaim@(PINCH-heads['hand.R'])).lerp(free,u))
    arm('R',target,rq)
    actual=worldpoint('hand.R',PINCH)
    # If the arm reach is clamped, keep the arrow on the actual fingers
    # during extraction; at nock the string contact is authoritative.
    state=p['arrow'];arrow_tail=stock_tail;adir=stock_dir;scale=1.
    if state=='held':
        arrow_tail=nock if mode=='nock' else actual
        adir=unit(stock_dir.lerp(aim_dir,u)) if mode=='extract' else aim_dir
    elif state=='hidden':
        arrow_tail=actual;adir=aim_dir;scale=.00001
    aq=unit(ARROW_TIP-ARROW_TAIL).rotation_difference(adir)
    setworld('arrow.active',arrow_tail,aq,(scale,scale,scale));update()
    upper=unit(head('forearm.L')-head('upper_arm.L'));lower=unit(head('hand.L')-head('forearm.L'))
    elbowAngle=180-math.degrees(math.acos(max(-1.,min(1.,upper.dot(lower)))))
    rearAxis=tumble@(Q((0,0,1),p['aim'])@V((0,1,0)))
    elbowRear=(head('forearm.R')-head('chest')).dot(rearAxis)
    rightUp=unit(head('forearm.R')-head('upper_arm.R'));rightLow=unit(head('hand.R')-head('forearm.R'))
    rightElbow=180-math.degrees(math.acos(max(-1.,min(1.,rightUp.dot(rightLow)))))
    def clearance_ratio(v):
        local=chestQ.inverted()@(V(v)-C)
        return sqrt((local.x/.225)**2+(local.y/.195)**2) if -.22<local.z<.27 else 2.
    chestClearance=clearance_ratio(actual)
    forearmClearance=min(clearance_ratio(head('forearm.R').lerp(head('hand.R'),i/8)) for i in range(9))
    p['audit']={'aimHolding':p.get('aimHolding',False),'draw':draw,'chestClearanceRatio':chestClearance,'forearmClearanceRatio':forearmClearance,'leftArmSwingY':head('hand.L').y-head('upper_arm.L').y,'rightArmSwingY':head('hand.R').y-head('upper_arm.R').y,'leftFootY':head('foot.L').y-pos.y,'rightFootY':head('foot.R').y-pos.y,'rightElbowAngleDeg':rightElbow,'pelvisZ':head('pelvis').z,'chestZ':head('chest').z,'headZ':head('head').z,'torsoVerticalM':abs(head('head').z-head('pelvis').z),'bowElbowAngleDeg':elbowAngle,'drawElbowRearM':elbowRear,'gripError':(head('bow')-grip).length,'nockHandError':(actual-nock).length if mode=='nock' else 0.,'stringLength':(nock-lo).length+(nock-hi).length,'arrowVisible':state=='held','arrowHidden':state=='hidden','root':list(pos),'kneeZ':head('shin.R').z}
    return p
# Damped world-space spring bones with capsule and floor constraints. Long
# robe layers, embroidery and hems share their existing two-segment weights.
cloth_names=sorted([n for n in rest if n.startswith(('cape.','robe.'))],key=lambda n:(n.count('.'),n))
def closest(p,a,b):
    d=b-a;return a+d*max(0,min(1,(p-a).dot(d)/max(d.length_squared,1e-9)))
def project_capsule(p,a,b,r):
    c=closest(p,a,b);v=p-c
    return c+unit(v,(0,1,0))*r if v.length<r else p
class Cloth:
    def __init__(self):self.state={}
    def step(self):
        caps=[(head('pelvis'),head('chest'),.185),(head('chest'),head('neck'),.15)]
        for side in ('R','L'):
            caps.extend([(head('thigh.'+side),head('shin.'+side),.073),(head('shin.'+side),head('foot.'+side),.057),(head('upper_arm.'+side),head('forearm.'+side),.058)])
        for n in cloth_names:
            b=rig.pose.bones[n];a=b.head.copy();goal=b.tail.copy();L=lengths[n]
            p,v=self.state.get(n,(goal.copy(),V((0,0,0))))
            for _ in range(5):
                h=1/(FPS*5);v+=(goal-p)*(46 if n.endswith('.tip') else 76)*h+V((0,0,-1.6))*h
                v*=math.exp((-7.5 if n.endswith('.tip') else -10)*h);p+=v*h
                for it in range(4):
                    d=unit(p-a,goal-a)
                    if d.dot(unit(goal-a))<.32:d=unit(d+unit(goal-a)*.85)
                    p=a+d*L
                    for x,y,r in caps:p=project_capsule(p,x,y,r)
                    p.z=max(.035,p.z)
                p=a+unit(p-a,goal-a)*L
            v-=unit(p-a)*v.dot(unit(p-a))
            self.state[n]=(p.copy(),v.copy());segment(n,a,p,posed_q(n));update()
# Deterministic disarticulation on death, independent of the live game.
death_names=['head','chest','spine.02','spine.01','pelvis','upper_arm.R','upper_arm.L','forearm.R','forearm.L','hand.R','hand.L','thigh.R','thigh.L','shin.R','shin.L','foot.R','foot.L','bow','quiver']
def depth(n):
    b=rig.data.bones[n];d=0
    while b.parent:d+=1;b=b.parent
    return d
death_names.sort(key=depth)
def death_setup():
    rng=random.Random(631);data={}
    for n in death_names:
        h=head(n);q=posed_q(n)
        d=V((rng.uniform(-.26,.26),rng.uniform(-.24,.24),0))
        turn=Q(unit((rng.uniform(-1,1),rng.uniform(-1,1),.3)),rng.uniform(-1.5,1.5))
        data[n]=(h,q,d,turn)
    return data
def scatter(f,data):
    u=max(0,(f-29)/49);s=1-math.exp(-4*u)
    for n in death_names:
        h,q,d,turn=data[n]
        target=h+d*s;target.z=lerp(h.z,.08 if n!='head' else .15,s)+.10*sin(pi*min(1,u*2))*math.exp(-3*u)
        aim=blendq(q,turn@q,s)
        # Approximate ground support for the rigid bone/weapon; retain
        # a collision-aware final visual rather than floating bone centres.
        pts=[target+aim@(tails[n]-heads[n]),target]
        target.z+=max(0,.035-min(v.z for v in pts))
        setworld(n,target,aim);update()
manifest={'stage':'animation-review','modelRevision':4,'revision':REVISION,'versionLabel':'V3 – Bewegung, Zielhaltung und Bodensturz','preservedClips':[],'changedClips':sorted(CHANGED),'fps':FPS,'modelSha256':model_sha,'modelGLBSha256':source_manifest['glbSha256'],'rigBones':len(rest),'skinnedMeshes':len(merged),'cloth':'damped spring-bone solver, capsule and ground proxies, five substeps; not full cloth FEM','bow':'eight flex segments, dynamic two-part string, exact grip socket','arrow':bind_meta,'clips':[]}
actions=[]
# The exact original actions were retained while opening the pinned V2 rig.
preserved=[c[0] for c in CLIPS if c[0] not in CHANGED]
assert set(original_actions)==set(preserved),(sorted(original_actions),preserved)
old_clips={c['id']:c for c in old_manifest['clips']}
for kind,label,end,loop,events in CLIPS:
    if kind not in CHANGED:
        action=original_actions[kind];action.use_fake_user=True
        actions.append(action);manifest['clips'].append(old_clips[kind]);manifest['preservedClips'].append(kind)
        print('PRESERVED EXACT V2 ACTION',kind,flush=True);continue
    started=time.monotonic();action=bpy.data.actions.new(kind);action.use_fake_user=True
    rig.animation_data.action=None
    samples={n:[] for n in deform};audits=[];first={};previous={};cloth=Cloth();death_data=None
    key=hashlib.sha256((rig_key+hashlib.sha256(code.encode()).hexdigest()+kind).encode()).hexdigest()[:24]
    cpath=cache/('clip-'+key+'.json.gz')
    if cpath.exists():
        pack=json.loads(gzip.decompress(cpath.read_bytes()));samples=pack['samples'];audits=pack['audit']
        assert len(audits)==end+1 and all(len(v)==end+1 for v in samples.values())
        print('CACHE HIT',kind,flush=True)
    else:
        if loop:
            for i in range(end*2):body(kind,i%end,end);cloth.step()
        for f in range(end+1):
            if kind=='death' and f>=29:
                p=body(kind,29,end)
                if death_data is None:cloth.step();death_data=death_setup()
                scatter(f,death_data);cloth.step()
            else:p=body(kind,f,end);cloth.step()
            audits.append(p['audit'])
            for n in deform:
                b=rig.pose.bones[n]
                if f==0:first[n]=(b.location.copy(),b.rotation_quaternion.copy(),b.scale.copy())
                if loop and f==end:b.location,b.rotation_quaternion,b.scale=first[n]
                q=b.rotation_quaternion.copy()
                if n in previous and q.dot(previous[n])<0:q=Quaternion(tuple(-x for x in q))
                previous[n]=q.copy();samples[n].append(list(b.location)+list(q)+list(b.scale))
            if f%15==0:print('SAMPLE',kind,f,end,flush=True)
        cpath.write_bytes(gzip.compress(json.dumps({'samples':samples,'audit':audits},separators=(',',':'),allow_nan=False).encode(),compresslevel=5,mtime=0))
    assert max(a['gripError'] for a in audits)<.001
    for e in events:
        if e['name']=='release':
            assert audits[e['frame']]['arrowHidden'] and audits[e['frame']-1]['arrowVisible'],(kind,e)
    for n in deform:
        rows=samples[n];bone=rig.pose.bones[n]
        for prop,offset,width in [('location',0,3),('rotation_quaternion',3,4),('scale',7,3)]:
            for k in range(width):
                fc=action.fcurves.new(bone.path_from_id(prop),index=k,action_group=n)
                fc.keyframe_points.add(end+1)
                fc.keyframe_points.foreach_set('co',[v for i,row in enumerate(rows) for v in (float(i+1),row[offset+k])])
                for pt in fc.keyframe_points:pt.interpolation='LINEAR'
                fc.update()
    for e in events:action.pose_markers.new(e['name']+'_'+str(e['frame'])).frame=e['frame']+1
    actions.append(action)
    visible=[i for i,a in enumerate(audits) if a['arrowVisible']]
    clip={'id':kind,'label':label,'duration':end/FPS,'loop':loop,'frames':end+1,'events':events,'rootMotion':[[i/FPS,*a['root']] for i,a in enumerate(audits)],'audit':{'maxGripErrorM':max(a['gripError'] for a in audits),'maxNockHandErrorM':max(a['nockHandError'] for a in audits),'stringLengthRangeM':[min(a['stringLength'] for a in audits),max(a['stringLength'] for a in audits)],'minimumRightKneeZ':min(a['kneeZ'] for a in audits),'heldArrowFrames':visible}}
    release_checks=[]
    for e in events:
        if e['name']!='release':continue
        f=e['frame'];hold_start=f-1
        while hold_start>0 and audits[hold_start-1]['aimHolding']:hold_start-=1
        held=audits[hold_start:f];window=held+audits[f:f+1]
        check={'frame':f,'minBowElbowAngleDeg':min(a['bowElbowAngleDeg'] for a in window),'minDrawElbowRearM':min(a['drawElbowRearM'] for a in window),'maxPreReleaseNockErrorM':max(a['nockHandError'] for a in held),'aimHoldFrames':len(held),'minDrawHandChestClearanceRatio':min(a['chestClearanceRatio'] for a in held),'minDrawForearmChestClearanceRatio':min(a['forearmClearanceRatio'] for a in held)}
        print('RELEASE POSE AUDIT',kind,json.dumps(check),flush=True)
        release_checks.append(check)
    clip['audit']['releasePoseChecks']=release_checks
    if kind in ('walk','run'):
        def corr(a,b):
            x=[r[a] for r in audits[:-1]];y=[r[b] for r in audits[:-1]];mx=sum(x)/len(x);my=sum(y)/len(y)
            return sum((u-mx)*(v-my) for u,v in zip(x,y))/max(1e-8,sqrt(sum((u-mx)**2 for u in x)*sum((v-my)**2 for v in y)))
        clip['audit']['gait']={'rightArmLeftLegCorrelation':corr('rightArmSwingY','leftFootY'),'leftArmRightLegCorrelation':corr('leftArmSwingY','rightFootY'),'minRightElbowDeg':min(a['rightElbowAngleDeg'] for a in audits),'minLeftElbowDeg':min(a['bowElbowAngleDeg'] for a in audits)}
    if kind=='hit_ground':clip['audit']['floorEndPose']={k:audits[-1][k] for k in ('pelvisZ','chestZ','headZ','torsoVerticalM')}
    manifest['clips'].append(clip)
    print('BAKED',kind,end+1,'frames',round(time.monotonic()-started,2),clip['audit'],flush=True)
for action in actions:
    track=rig.animation_data.nla_tracks.new();track.name=action.name;strip=track.strips.new(action.name,1,action);strip.name=action.name;track.mute=True
scene.frame_start=1;scene.frame_end=CLIPS[0][2]+1
rig.animation_data.action=actions[0]
for o in merged:
    for m in o.modifiers:m.show_viewport=True
scene.frame_set(1);scene['review_stage']='Archer animation only; no live integration'
scene['cloth_solver']=manifest['cloth']
bpy.ops.wm.save_as_mainfile(filepath=str(out/'archer-animated.blend'),compress=True)
rig.animation_data.action=None
for track in rig.animation_data.nla_tracks:track.mute=False
active(rig)
for o in merged:o.select_set(True)
opts=dict(filepath=str(out/'archer-animated.glb'),export_format='GLB',use_selection=True,export_animations=True,export_skins=True,export_extras=True,export_frame_range=False,export_force_sampling=True)
props=bpy.ops.export_scene.gltf.get_rna_type().properties
if 'export_animation_mode' in props:opts['export_animation_mode']='NLA_TRACKS'
elif 'export_nla_strips' in props:opts['export_nla_strips']=True
bpy.ops.export_scene.gltf(**opts)
raw=(out/'archer-animated.glb').read_bytes()
(out/'archer-animated.glb.gz').write_bytes(gzip.compress(raw,compresslevel=6,mtime=0))
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))
(out/'ANATOMY-LICENSE.txt').write_bytes((src.parent/'ANATOMY-LICENSE.txt').read_bytes())
print('ANIMATION EXPORT',len(raw),len(manifest['clips']),flush=True)
