"""Rat motion V3: heavier, compliant tail from the published V2 rig.
Only tail rotation curves change; V2 coat, skinning, other motion and timings remain exact.
Ground clearance is a centerline/radius approximation, not mesh collision simulation.
"""
import bpy, math, json, gzip, hashlib, struct, os
from pathlib import Path
from mathutils import Vector, Quaternion, Matrix
from math import sin, cos, pi
ROOT=Path.cwd()
src=Path(os.environ['RAT_V2_BLEND'])
old=json.loads(Path(os.environ['RAT_V2_MANIFEST']).read_text())
assert old['revision']==2 and old['modelRevision']==3
assert old['modelSha256']==hashlib.sha256((ROOT/'beta/art/rat-rebirth/rat-model.blend').read_bytes()).hexdigest()
out=ROOT/'beta/art/rat-animation';out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(src))
scene=bpy.context.scene
rig=next(o for o in scene.objects if o.type=='ARMATURE')
parts=[o for o in scene.objects if o.type=='MESH' and 'rig_target' in o]
assert len(rig.data.bones)==69 and len(parts)==old['boundMeshes']
names=['tail.%02d'%i for i in range(12)]
rest={n:rig.data.bones[n].matrix_local.to_quaternion() for n in names+['pelvis']}
direction={n:(rig.data.bones[n].tail_local-rig.data.bones[n].head_local).normalized() for n in names}
length={n:rig.data.bones[n].length for n in names}
def smooth(x):
    x=max(0.,min(1.,x));return x*x*(3-2*x)
def diff(a,b):
    return a.rotation_difference(b)
def angle(a,b):return math.degrees(a.angle(b))
def signature(action):
    # Compare exact non-tail keyframes, including handles and interpolation.
    h=hashlib.sha256()
    for c in action.fcurves:
        if any(c.data_path.startswith('pose.bones["'+n+'"]') for n in names):continue
        h.update(repr((c.data_path,c.array_index,[(tuple(p.co),tuple(p.handle_left),tuple(p.handle_right),p.interpolation) for p in c.keyframe_points])).encode())
    return h.hexdigest()
# Preserve the existing V2 coat without editing any material or weight.
assert len(old['fur']['materialRevision'])>=7
total_length=sum(length.values())
tail_base=rig.data.bones[names[0]].head_local.copy()
pelvis_rest=rig.data.bones['pelvis'].matrix_local.copy()
def bone_basis(action,name,frame):
    b=rig.pose.bones[name]
    def values(prop,default):
        path=b.path_from_id(prop)
        return [f.evaluate(frame) if (f:=action.fcurves.find(path,index=i)) else v for i,v in enumerate(default)]
    return Matrix.LocRotScale(Vector(values('location',(0,0,0))),Quaternion(values('rotation_quaternion',(1,0,0,0))).normalized(),Vector(values('scale',(1,1,1))))
def pelvis_delta(action,frame):
    root_rest=rig.data.bones['root'].matrix_local
    root_pose=root_rest@bone_basis(action,'root',frame)
    pose=root_pose@root_rest.inverted()@pelvis_rest@bone_basis(action,'pelvis',frame)
    return pose@pelvis_rest.inverted()
def neutral(kind,u,delta=None):
    # A heavier tail hangs towards a low, gently curved distal section.
    # Tangents are generated from a descending arc, not from an arbitrary
    # blend with the original tightly curled rest shape.
    envelope=sin(pi*u)**2
    sway={'walk':.21,'run':.32,'backward':.16,'strafe':.27}.get(kind,.08 if kind=='idle' else .12)
    lift={'walk':.075,'run':.12,'backward':.065,'strafe':.09}.get(kind,.03)
    if kind in ('jump','jump_bite','back_jump'):lift=.20
    # Lag increases towards the tip, with decreasing effective stiffness.
    # Smooth window makes first/last pose and its authored velocity common.
    absolute={};local={};previous='pelvis';arc=0.;p=tail_base.copy()
    world=delta if delta is not None else Matrix.Identity(4)
    world_q=world.to_quaternion()
    for i,n in enumerate(names):
        l=length[n];a=arc/total_length;b=(arc+l)/total_length;s=(a+b)*.5
        # A continuous gravity sag curve: .188m at the base down to ~.018m.
        # It flattens near the floor instead of continuing down into it.
        z=lambda x:.018+(tail_base.z-.018)*(1-x)**3.0
        dz=(z(b)-z(a))/l
        phase=2*pi*u-.45-2.6*s
        flex=(.20+.80*s)**1.35
        yaw=-.10-.34*s+sway*flex*sin(phase)*envelope
        if kind=='strafe':yaw+=.12*flex*sin(pi*u)*envelope
        if kind=='backward':yaw-=.08*flex*sin(pi*u)*envelope
        # Vertical travelling wave follows locomotion/landing, tip lags base.
        dz+=lift*flex*sin(2*phase-.35)*envelope
        if kind in ('jump','jump_bite','back_jump'):
            dz+=.13*flex*sin(pi*u)*envelope
        if kind=='hit':dz+=.10*flex*sin(3*pi*u)*envelope
        dz=max(-.68,min(.30,dz))
        horiz=math.sqrt(max(0,1-dz*dz))
        d=Vector((sin(yaw)*horiz,cos(yaw)*horiz,dz))
        # Account for the animated pelvis pitch and vertical lift. Project
        # the candidate endpoint above a tapered radius + 4mm floor margin.
        # Preserve the horizontal bearing and bone length; no translation
        # or stretch is introduced. This is a soft contact approximation.
        wp=world@p;wd=world_q@d
        radius=.035*(1-b)**1.15+.003
        minimum=(radius+.004-wp.z)/l
        if wd.z<minimum:
            nz=min(.98,max(-.98,minimum))
            flat=Vector((wd.x,wd.y,0))
            if flat.length<1e-8:flat=Vector((0,1,0))
            flat.normalize()
            wd=flat*math.sqrt(1-nz*nz)+Vector((0,0,nz))
            d=world_q.inverted()@wd
        d.normalize();p+=d*l;arc+=l
        absolute[n]=diff(direction[n],d)@rest[n]
        pq=absolute[previous] if previous in absolute else rest[previous]
        relative=rest[previous].inverted()@rest[n]
        local[n]=(pq@relative).inverted()@absolute[n]
        previous=n
    return local
def special_mix(kind,u):
    if kind=='death':return smooth(u/.28)
    if kind=='tail_sweep':return smooth(u/.23)*(1-smooth((u-.76)/.24))
    return 0.
def tail_shape(qs):
    orient=rest['pelvis'];p=Vector((0,0,0));dirs=[]
    previous='pelvis'
    for n in names:
        orient=orient@(rest[previous].inverted()@rest[n])@qs[n]
        d=orient@Vector((0,1,0));dirs.append(d.normalized());p+=d*length[n]
        previous=n
    return {'rearwardRatio':p.y/sum(length.values()),'chordRatio':p.length/sum(length.values()),'tipZ':tail_base.z+p.z,'tipX':tail_base.x+p.x,'maxBendDeg':max(angle(a,b) for a,b in zip(dirs,dirs[1:]))}
def qangle(a,b):return math.degrees(2*math.acos(min(1.,abs(a.normalized().dot(b.normalized())))))
def tail_curves(action,n):
    path=rig.pose.bones[n].path_from_id('rotation_quaternion')
    fs=[action.fcurves.find(path,index=i) for i in range(4)]
    assert all(fs),(action.name,n)
    return fs
neutral_q=neutral('idle',0.)
audits={}
for c in old['clips']:
    kind=c['id'];action=bpy.data.actions[kind];end=c['frames']-1
    before=signature(action)
    curves={n:tail_curves(action,n) for n in names}
    original={n:[Quaternion([f.evaluate(i+1) for f in curves[n]]).normalized() for i in range(end+1)] for n in names}
    samples={n:[] for n in names};shapes=[];old_shapes=[]
    for i in range(end+1):
        u=i/end
        # Exact common boundary; contact correction applies within the clip.
        delta=pelvis_delta(action,i+1)
        q=neutral(kind,u,delta if 0<i<end else None);mix=special_mix(kind,u)
        for n in names:
            oq=original[n][i]
            if q[n].dot(oq)<0:oq=Quaternion(tuple(-v for v in oq))
            q[n]=q[n].slerp(oq,mix).normalized()
            if i and q[n].dot(samples[n][-1])<0:q[n]=Quaternion(tuple(-v for v in q[n]))
            samples[n].append(q[n].copy())
        shapes.append(tail_shape(q))
        old_shapes.append(tail_shape({n:original[n][i] for n in names}))
    for n in names:
        for k,f in enumerate(curves[n]):
            pts=f.keyframe_points
            # Reuse actual existing curves and frame positions.
            assert len(pts)==end+1,(kind,n,len(pts),end+1)
            for i,p in enumerate(pts):
                assert abs(p.co.x-(i+1))<1e-4
                p.co.y=samples[n][i][k];p.interpolation='LINEAR'
            f.update()
    assert signature(action)==before,kind
    start=max(qangle(samples[n][0],neutral_q[n]) for n in names)
    finish=max(qangle(samples[n][-1],neutral_q[n]) for n in names)
    assert start<.1 and (kind=='death' or finish<.1),(kind,start,finish)
    if c['loop']:
        assert max(qangle(samples[n][0],samples[n][-1]) for n in names)<.1, ('Loop closure',kind)
        print('LOOP CLOSED',kind,flush=True)
    avg=lambda k,rows:sum(r[k] for r in rows)/len(rows)
    if kind not in ('death','tail_sweep'):
        assert min(r['rearwardRatio'] for r in shapes)>.70,(kind,shapes)
        assert min(r['chordRatio'] for r in shapes)>.76,(kind,shapes)
        # Compare actual neutral height to V2; not just a changed parameter.
        assert shapes[0]['tipZ']<old_shapes[0]['tipZ']-.015,(kind,shapes[0],old_shapes[0])
        if kind in ('walk','run','backward','strafe'):
            assert max(r['tipX'] for r in shapes)-min(r['tipX'] for r in shapes)>.035,(kind,shapes)
            assert max(r['tipZ'] for r in shapes)-min(r['tipZ'] for r in shapes)>.01,(kind,shapes)
    else:
        for i in range(end+1):
            if special_mix(kind,i/end)>.999999:
                assert max(qangle(samples[n][i],original[n][i]) for n in names)<.1,(kind,i)
        if kind=='death':
            assert max(qangle(samples[n][-1],original[n][-1]) for n in names)<.1
    audit={'nonTailCurvesUnchanged':True,'startNeutralErrorDeg':start,'endNeutralErrorDeg':finish,'rearwardRatioV2':avg('rearwardRatio',old_shapes),'rearwardRatioV3':avg('rearwardRatio',shapes),'neutralTipHeightV2M':old_shapes[0]['tipZ'],'neutralTipHeightV3M':shapes[0]['tipZ'],'tipLateralTravelM':max(r['tipX'] for r in shapes)-min(r['tipX'] for r in shapes),'tipVerticalTravelM':max(r['tipZ'] for r in shapes)-min(r['tipZ'] for r in shapes),'minChordRatio':min(r['chordRatio'] for r in shapes),'peakJointBendDeg':max(r['maxBendDeg'] for r in shapes),'specialMidPosePreserved':kind in ('death','tail_sweep')}
    c['tailAudit']=audit;audits[kind]=audit
    print('TAIL REVISION',kind,audit,flush=True)
# Preserve original V2 rig except tail rotations.
old['revision']=3;old['versionLabel']='V3 – schwerer, weicher Schwanz'
old['previousRevision']=2
old['previousBlendSha256']=hashlib.sha256(src.read_bytes()).hexdigest()
old['tail']={'method':'gravity sag arc, progressive delayed travelling wave, approximate floor clearance, shared neutral boundaries, exact V2 special pose plateaus','neutralEndpoint':True,'runtimeCrossfadeSeconds':.18,'deathRetainsFinalPose':True,'tailSweepRetainsMidPose':True,'audits':audits}
scene['review_stage']='Rat motion V3: compliant gravity sag tail, V2 coat unchanged'
rig.animation_data.action=bpy.data.actions['idle']
for t in rig.animation_data.nla_tracks:t.mute=True
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'rat-animated.blend'),compress=True)
rig.animation_data.action=None
for t in rig.animation_data.nla_tracks:t.mute=False
bpy.ops.object.select_all(action='DESELECT');rig.hide_set(False);rig.select_set(True);bpy.context.view_layer.objects.active=rig
for o in parts:o.select_set(True)
opts=dict(filepath=str(out/'rat-animated.glb'),export_format='GLB',use_selection=True,export_animations=True,export_skins=True,export_extras=True,export_frame_range=False,export_force_sampling=True)
props=bpy.ops.export_scene.gltf.get_rna_type().properties
if 'export_animation_mode' in props:opts['export_animation_mode']='NLA_TRACKS'
elif 'export_nla_strips' in props:opts['export_nla_strips']=True
bpy.ops.export_scene.gltf(**opts)
raw=(out/'rat-animated.glb').read_bytes()
assert raw[:4]==b'glTF';n,k=struct.unpack_from('<II',raw,12);doc=json.loads(raw[20:20+n])
assert set(a['name'] for a in doc['animations'])=={c['id'] for c in old['clips']}
assert max(len(s['joints']) for s in doc['skins'])>=69
packed=gzip.compress(raw,compresslevel=5,mtime=0)
old['glbSha256']=hashlib.sha256(raw).hexdigest();old['compressedBytes']=len(packed);old['chunks']=[]
for f in out.glob('rat-animated.glb.gz*'):f.unlink()
for i,offset in enumerate(range(0,len(packed),80_000_000)):
    name='rat-animated.glb.gz' if len(packed)<=80_000_000 else 'rat-animated.glb.gz.part%02d'%i
    (out/name).write_bytes(packed[offset:offset+80_000_000]);old['chunks'].append(name)
old['blendPublished']=(out/'rat-animated.blend').stat().st_size<95_000_000
(out/'manifest.json').write_text(json.dumps(old,indent=2));(out/'rat-animated.glb').unlink()
print('RAT V3 EXPORTED',len(raw),len(packed),flush=True)
